import Foundation
import WebKit

private struct ReviewError: LocalizedError {
    let message:String
    var errorDescription:String? { message }
    init(_ text:String){ message=text }
}
final class NoRedirect:NSObject, URLSessionTaskDelegate {
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,newRequest request:URLRequest,completionHandler:@escaping (URLRequest?)->Void){
        completionHandler(nil)
    }
}

extension App {
    func handleMail(_ action:String,_ value:String)throws->Any {
        let inbox=directory.appendingPathComponent("inbox",isDirectory:true)
        if !FileManager.default.fileExists(atPath:inbox.path){return action=="inbox" ? "[]" as Any : true as Any}
        if action=="consume" {
            guard UUID(uuidString:value) != nil else {throw ReviewError("无效的提案编号。")}
            let url=inbox.appendingPathComponent(value+".json")
            if FileManager.default.fileExists(atPath:url.path){try FileManager.default.removeItem(at:url)}
            return true
        }
        var items=[[String:Any]]()
        for file in try FileManager.default.contentsOfDirectory(at:inbox,includingPropertiesForKeys:[.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey]) {
            let id=file.deletingPathExtension().lastPathComponent
            guard file.pathExtension=="json",UUID(uuidString:id) != nil,
                  let info=try? file.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey]),
                  info.isRegularFile==true,info.isSymbolicLink != true,(info.fileSize ?? 0)<500000,
                  let data=try? Data(contentsOf:file),
                  var entry=try? JSONSerialization.jsonObject(with:data) as? [String:Any],
                  entry["id"] as? String == id,entry["book"] as? String == value else {continue}
            entry["external"]=true
            items.append(entry)
        }
        items.sort{($0["created"] as? Double ?? 0) > ($1["created"] as? Double ?? 0)}
        return String(decoding:try JSONSerialization.data(withJSONObject:items),as:UTF8.self)
    }
    // Dedicated loopback-only, cloud-disabled process. No proxy or redirects.
    func review(_ text:String,listOnly:Bool) async throws -> String {
        guard reviewer==nil else{throw ReviewError("请等待正在进行的本机复核。")}
        let body=Data(text.utf8)
        var model=""
        if !listOnly {
            guard body.count<100000,let request=try JSONSerialization.jsonObject(with:body) as? [String:Any],
                  let name=request["model"] as? String,!name.isEmpty else{throw ReviewError("请先选择复核模型。")}
            model=name
        }
        let paths=["/Applications/Ollama.app/Contents/Resources/ollama",
          FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Applications/Ollama.app/Contents/Resources/ollama").path,
          "/opt/homebrew/bin/ollama","/usr/local/bin/ollama"]
        guard let binary=paths.first(where:{FileManager.default.isExecutableFile(atPath:$0)}) else{throw ReviewError("未找到 Ollama。安装后可以使用本机复核。")}
        let local="127.0.0.1:\(Int.random(in:18000...48000))"
        let process=Process()
        var env=ProcessInfo.processInfo.environment
        env["OLLAMA_HOST"]=local
        env["OLLAMA_NO_CLOUD"]="1"
        env["OLLAMA_KEEP_ALIVE"]="0"
        env["OLLAMA_NOPRUNE"]="1"
        for key in Array(env.keys) where ["HTTP_PROXY","HTTPS_PROXY","ALL_PROXY","OLLAMA_ORIGINS"].contains(key.uppercased()){env.removeValue(forKey:key)}
        process.environment=env
        process.executableURL=URL(fileURLWithPath:binary)
        process.arguments=["serve"]
        process.standardOutput=FileHandle.nullDevice
        process.standardError=FileHandle.nullDevice
        try process.run()
        reviewer=process
        let conf=URLSessionConfiguration.ephemeral
        conf.connectionProxyDictionary=[:]
        conf.timeoutIntervalForRequest=140
        let session=URLSession(configuration:conf,delegate:NoRedirect(),delegateQueue:nil)
        defer {
            session.invalidateAndCancel()
            if process.isRunning{process.terminate()}
            reviewer=nil
        }
        var ready=false
        for _ in 0..<60 {
            try await Task.sleep(nanoseconds:200_000_000)
            if !process.isRunning{break}
            var modelsReq=URLRequest(url:URL(string:"http://\(local)/api/tags")!)
            modelsReq.timeoutInterval=1
            if let (data,_)=try? await session.data(for:modelsReq),
               let obj=try? JSONSerialization.jsonObject(with:data) as? [String:Any],
               let models=obj["models"] as? [[String:Any]] {
                let installed:[[String:Any]]=models.compactMap { entry in
                    guard let name=entry["name"] as? String,!name.isEmpty,
                        entry["remote_model"]==nil,entry["remote_host"]==nil,
                        name.range(of:"[:-]cloud($|:)",options:[.regularExpression,.caseInsensitive])==nil else{return nil}
                    if let caps=entry["capabilities"] as? [String],!caps.isEmpty,!caps.contains("completion"){return nil}
                    return ["name":name,"size":entry["size"] as? NSNumber ?? 0]
                }
                if listOnly{return String(decoding:try JSONSerialization.data(withJSONObject:installed),as:UTF8.self)}
                guard installed.contains(where:{$0["name"] as? String==model}) else{throw ReviewError("所选模型已不在本机，请到「模型设置」重新选择。")}
                ready=true;break
            }
        }
        guard ready,process.isRunning else {throw ReviewError("无法启动本机复核服务，普通核对不受影响。")}
        var call=URLRequest(url:URL(string:"http://\(local)/api/chat")!)
        call.httpMethod="POST"
        call.httpBody=body
        call.setValue("application/json",forHTTPHeaderField:"Content-Type")
        let (data,response)=try await session.data(for:call)
        guard (response as? HTTPURLResponse)?.statusCode==200,
              let obj=try JSONSerialization.jsonObject(with:data) as? [String:Any],
              let answer=obj["message"] as? [String:Any],
              let result=answer["content"] as? String else{throw ReviewError("本机复核没有返回有效结果，请检查内存和模型。")}
        return result
    }
    func applicationWillTerminate(_ notification:Notification){
        if let proc=reviewer,proc.isRunning{proc.terminate()}
    }
}
