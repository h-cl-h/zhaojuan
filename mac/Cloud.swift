import Foundation

struct CloudError: LocalizedError {
    let message:String
    var errorDescription:String? { message }
    init(_ message:String){self.message=message}
}
func chatURL(_ address:String) throws -> URL {
        var base=address
        while base.hasSuffix("/"){base.removeLast()}
        if !base.hasSuffix("/chat/completions"){base+="/chat/completions"}
        guard let url=URL(string:base),let host=url.host,!host.isEmpty,url.user==nil,url.password==nil,url.query==nil,url.fragment==nil,
              url.scheme=="https" || (url.scheme=="http" && host=="127.0.0.1") else{throw CloudError("请输入不含参数的 HTTPS 地址。")}
        return url
}
extension App {
    func cloudReview(_ text:String) async throws -> String {
        let data=Data(text.utf8)
        guard data.count<100000,
              let req=try JSONSerialization.jsonObject(with:data) as? [String:Any],
              let provider=req["provider"] as? String,
              ["deepseek","compatible"].contains(provider),
              let payload=req["payload"] as? [String:Any],
              payload["stream"] as? Bool == false,
              (payload["messages"] as? [Any])?.count==2 else{throw CloudError("请检查模型参数和 API Key。")}
        let base=provider=="deepseek" ? "https://api.deepseek.com" : (req["base"] as? String ?? "")
        let url=try chatURL(base)
        let key:String
        if let typed=req["key"] as? String,!typed.isEmpty{key=typed}
        else{key=try reviewKeys.resolve(req["keyId"] as? String ?? "",provider:provider,base:base)}
        guard !key.isEmpty,key.count<=4096,key.utf8.allSatisfy({ (33...126).contains($0) }) else{throw CloudError("请检查 API Key。")}
        let config=URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies=false
        config.timeoutIntervalForRequest=120
        config.urlCache=nil
        let client=URLSession(configuration:config,delegate:NoRedirect(),delegateQueue:nil)
        defer{client.invalidateAndCancel()}
        var call=URLRequest(url:url)
        call.httpMethod="POST"
        call.setValue("application/json",forHTTPHeaderField:"Content-Type")
        call.setValue("Bearer "+key,forHTTPHeaderField:"Authorization")
        call.httpBody=try JSONSerialization.data(withJSONObject:payload)
        let pair:(Data,URLResponse)
        do{pair=try await client.data(for:call)}
        catch{throw CloudError("无法连接模型服务，请检查地址和网络。")}
        let code=(pair.1 as? HTTPURLResponse)?.statusCode ?? 0
        let errors=[400:"模型或参数不受支持",401:"密钥无效",402:"余额不足",403:"没有访问权限",404:"接口或模型不存在",422:"参数不受支持",429:"请求过于频繁或额度不足"]
        if code != 200{throw CloudError("接口返回 \(code)，"+(errors[code] ?? "请稍后重试")+"。")}
        guard let obj=try? JSONSerialization.jsonObject(with:pair.0) as? [String:Any],
              let choices=obj["choices"] as? [[String:Any]],let msg=choices.first?["message"] as? [String:Any],
              let result=msg["content"] as? String,!result.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty else{
            throw CloudError("模型返回内容为空，请检查模型和输出格式。")
        }
        if key.count>=8 && result.contains(key){throw CloudError("接口返回了敏感内容，已拒绝显示。")}
        return result
    }
}
