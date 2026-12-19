import AppKit
import WebKit
import CryptoKit
import UniformTypeIdentifiers

@MainActor
final class App: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandlerWithReply, NSWindowDelegate {
    let test = CommandLine.arguments.contains("--smoke-test")
    let bridgeID=UUID(uuidString:ProcessInfo.processInfo.environment["ZJ_SMOKE_MCP"] ?? "")
    lazy var directory: URL = {
        if test,let key=bridgeID {
            return FileManager.default.temporaryDirectory.appendingPathComponent("ZhaoJuanBridge-"+key.uuidString).appendingPathComponent("Library/Application Support/ZhaoJuan")
        }
        if test { return FileManager.default.temporaryDirectory.appendingPathComponent("ZhaoJuanTest-"+UUID().uuidString) }
        return FileManager.default.urls(for: .applicationSupportDirectory, in:.userDomainMask)[0].appendingPathComponent("ZhaoJuan")
    }()
    lazy var reviewKeys = ReviewKeys(test:test)
    var reviewer:Process?
    var store: URL { directory.appendingPathComponent("library.json") }
    var window: NSWindow!
    var web: WKWebView!
    var pendingQuit = false
    var loaded = false
    var testPhase = ProcessInfo.processInfo.environment["ZJ_SMOKE_PHASE"] == "resume" ? 1 : 0
    var latestBackup = Date.distantPast
    var initialFileRead = false
    var checkedStamp = ""
    var checkedRev = ""
    func digest(_ bytes:Data) -> String { Data(SHA256.hash(data:bytes)).base64EncodedString() }
    func lockWriter() throws -> URL {
        let fm=FileManager.default, lock=directory.appendingPathComponent(".writer")
        if let date=(try? fm.attributesOfItem(atPath:lock.path))?[.modificationDate] as? Date,
           Date().timeIntervalSince(date)>300 {
            _ = rmdir(lock.path)
        }
        try fm.createDirectory(at:lock,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        return lock
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        func section(_ name:String) -> NSMenu {
            let item = NSMenuItem(title:name,action:nil,keyEquivalent:"")
            let submenu = NSMenu(title:name)
            item.submenu = submenu
            menu.addItem(item)
            return submenu
        }
        let app = section("照卷")
        app.addItem(withTitle:"关于照卷", action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent:"")
        app.addItem(.separator())
        app.addItem(withTitle:"隐藏照卷",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(withTitle:"退出照卷",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let file = section("作品")
        file.addItem(withTitle:"返回开始页",action:#selector(startPage),keyEquivalent:"").target = self
        file.addItem(withTitle:"新建作品",action:#selector(newBook),keyEquivalent:"n").target = self
        file.addItem(withTitle:"导入前文…",action:#selector(importBook),keyEquivalent:"o").target = self
        file.addItem(withTitle:"保存作品",action:#selector(saveWork),keyEquivalent:"s").target = self
        let backupItem=file.addItem(withTitle:"备份与恢复…",action:#selector(backup),keyEquivalent:"s")
        backupItem.target = self
        backupItem.keyEquivalentModifierMask = [.command,.shift]
        file.addItem(.separator())
        file.addItem(withTitle:"关闭窗口",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let edit = section("编辑")
        for (label,selector,key) in [("撤销","undo:","z"),("重做","redo:","Z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a")] {
            edit.addItem(withTitle:label,action:NSSelectorFromString(selector),keyEquivalent:key)
        }
        let win = section("窗口")
        win.addItem(withTitle:"最小化",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:"缩放",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        win.addItem(.separator())
        win.addItem(withTitle:"恢复默认窗口",action:#selector(restoreWindows),keyEquivalent:"").target = self
        let sidebar = win.addItem(withTitle:"显示或隐藏侧边栏",action:#selector(toggleSidebar),keyEquivalent:"s")
        sidebar.target = self
        sidebar.keyEquivalentModifierMask = [.control,.command]
        NSApp.mainMenu = menu
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.addScriptMessageHandler(self, contentWorld:.page, name:"vault")
        web = WKWebView(frame:.zero,configuration:config)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.allowsBackForwardNavigationGestures = false
        let size = NSScreen.main?.visibleFrame.size ?? NSSize(width:1280,height:850)
        let frame = NSRect(x:0,y:0,width:min(1460,size.width*0.93),height:min(965,size.height*0.91))
        window = NSWindow(contentRect:frame,styleMask:[.titled,.closable,.miniaturizable,.resizable,.fullSizeContentView],backing:.buffered,defer:false)
        window.styleMask.remove(.fullSizeContentView)
        window.title = "照卷 · 小说写作助手"
        window.titlebarAppearsTransparent = true
        window.backgroundColor = NSColor(red:0.984,green:0.981,blue:0.967,alpha:1)
        window.contentView = web
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width:880,height:600)
        window.delegate = self
        window.center()
        if !test {
            window.setFrameAutosaveName("MainWindow")
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps:true)
        } else {
            DispatchQueue.main.asyncAfter(deadline:.now()+240) { self.fail("WebKit smoke test timed out") }
        }
        guard let url = Bundle.main.url(forResource:"index",withExtension:"html") else { fail("No interface resource") }
        web.loadFileURL(url,allowingReadAccessTo:url)
    }
    func command(_ name: String) {
        web.evaluateJavaScript("if(!document.querySelector('dialog').open)action('\(name)')\nvoid 0")
    }
    @objc func startPage() { command("home") }
    @objc func newBook() { command("new") }
    @objc func importBook() { command("import") }
    @objc func saveWork() { command("saveNow") }
    @objc func backup() { command("backup") }
    @objc func restoreWindows() { command("restoreDesk") }
    @objc func toggleSidebar() { command("menu") }

    func userContentController(_ userContentController:WKUserContentController, didReceive message:WKScriptMessage, replyHandler:@escaping (Any?,String?)->Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let body=message.body as? [String:Any], let action=body["action"] as? String else {
            replyHandler(nil,"无法识别的请求。");return
        }
        let data = body["data"] as? String
        do {
            switch action {
            case "load":
                try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
                let raw=FileManager.default.fileExists(atPath:store.path) ? try String(contentsOf:store,encoding:.utf8) : "null"
                initialFileRead = true
                replyHandler(["result":raw,"rev":digest(Data(raw.utf8))],nil)
            case "changes":
                guard initialFileRead,let rev=body["rev"] as? String else {replyHandler(nil,nil);return}
                let attrs=try FileManager.default.attributesOfItem(atPath:store.path)
                let stamp=[.systemFileNumber,.size,.modificationDate].map { String(describing:attrs[$0]) }.joined(separator:"/")
                if checkedRev==rev && stamp==checkedStamp {replyHandler(nil,nil);return}
                let bytes=try Data(contentsOf:store)
                checkedRev=digest(bytes)
                checkedStamp=stamp
                if rev==checkedRev {replyHandler(nil,nil);return}
                replyHandler(["raw":String(decoding:bytes,as:UTF8.self),"rev":checkedRev],nil)
            case "save":
                guard initialFileRead,let text=data, text.hasPrefix("{") else {replyHandler(nil,"存档异常。");return}
                let lock:URL
                do {lock=try lockWriter()}catch {replyHandler(nil,"书库正在保存，请稍后重试。");return}
                defer {_ = rmdir(lock.path)}
                let live=FileManager.default.fileExists(atPath:store.path) ? try Data(contentsOf:store) : Data("null".utf8)
                guard body["rev"] as? String==digest(live) else{replyHandler(nil,"书库在另一窗口有修改，请先备份再重新打开。");return}
                if Date().timeIntervalSince(latestBackup)>600,FileManager.default.fileExists(atPath:store.path) {
                    let old=try Data(contentsOf:store)
                    try old.write(to:directory.appendingPathComponent("previous.json"),options:.atomic)
                    latestBackup=Date()
                }
                try Data(text.utf8).write(to:store,options:.atomic)
                replyHandler(["result":true,"rev":digest(Data(text.utf8))],nil)
            case "inbox","consume":
                replyHandler(try handleMail(action,data ?? ""),nil)
            case "keyCreate":
                replyHandler(try reviewKeys.create(data ?? ""),nil)
            case "keyRemove":
                try reviewKeys.remove(data ?? "")
                replyHandler(true,nil)
            case "cloudReview":
                Task { @MainActor in
                    do {replyHandler(try await cloudReview(data ?? ""),nil)}
                    catch {replyHandler(nil,error.localizedDescription)}
                }
            case "review","models":
                Task { @MainActor in
                    do {replyHandler(try await review(data ?? "",listOnly:action=="models"),nil)}
                    catch {replyHandler(nil,error.localizedDescription)}
                }
            case "openWebsite":
                guard let url=URL(string:"https://github.com/h-cl-h/zhaojuan"),NSWorkspace.shared.open(url) else {
                    replyHandler(nil,"请复制网址并在浏览器打开。");return
                }
                replyHandler(true,nil)
            case "copy":
                guard let text=data else {replyHandler(nil,"没有可复制内容。");return}
                NSPasteboard.general.clearContents()
                if NSPasteboard.general.setString(text,forType:.string) {replyHandler(true,nil)}
                else {replyHandler(nil,"无法写入剪贴板。")}
            case "export":
                guard let text=data,let name=body["name"] as? String else {replyHandler(nil,"没有可导出内容。");return}
                let panel=NSSavePanel()
                panel.nameFieldStringValue=name
                panel.allowedContentTypes=name.hasSuffix(".json") ? [.json] : [.plainText]
                panel.beginSheetModal(for:window) { response in
                    guard response == .OK,let url=panel.url else {replyHandler(false,nil);return}
                    do {try Data(text.utf8).write(to:url,options:.atomic);replyHandler(true,nil)}
                    catch {replyHandler(nil,error.localizedDescription)}
                }
            default:replyHandler(nil,"未知的文件操作。")
            }
        } catch {replyHandler(nil,error.localizedDescription)}
    }
    func webView(_ webView:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping ([URL]?)->Void) {
        let panel=NSOpenPanel()
        panel.canChooseDirectories=false
        panel.allowsMultipleSelection=parameters.allowsMultipleSelection
        panel.allowedContentTypes=["txt","md","markdown","docx","json"].compactMap{UTType(filenameExtension:$0)}
        panel.beginSheetModal(for:window){response in completionHandler(response == .OK ? panel.urls:nil)}
    }
    func webView(_ webView:WKWebView,decidePolicyFor navigationAction:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void) {
        guard let url=navigationAction.request.url,url.isFileURL,url.standardizedFileURL==Bundle.main.url(forResource:"index",withExtension:"html")?.standardizedFileURL else {
            decisionHandler(.cancel);return
        }
        decisionHandler(.allow)
    }
    func windowShouldClose(_ sender:NSWindow)->Bool {
        NSApp.terminate(nil)
        return false
    }
    func quitAlert() -> NSAlert {
        let alert=NSAlert()
        alert.messageText="退出照卷前要保存吗？"
        alert.informativeText="已自动保存的内容会保留。直接退出可能丢失尚未保存的更改。"
        alert.addButton(withTitle:"保存并退出")
        alert.addButton(withTitle:"取消").keyEquivalent="\u{1b}"
        alert.addButton(withTitle:"直接退出").hasDestructiveAction=true
        return alert
    }
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply {
        if !loaded || test {return .terminateNow}
        if pendingQuit {return .terminateLater}
        switch quitAlert().runModal() {
        case .alertFirstButtonReturn: break
        case .alertThirdButtonReturn: return .terminateNow
        default: return .terminateCancel
        }
        pendingQuit=true
        web.callAsyncJavaScript("return await window.safeClose()",arguments:[:],in:nil,in:.page) { result in
            var ok=false
            if case .success(let value)=result {ok=(value as? Bool)==true}
            if !ok {
                let alert=NSAlert()
                alert.messageText="尚未确认保存成功"
                alert.informativeText="建议先返回照卷，导出作品备份后再退出。"
                alert.addButton(withTitle:"返回")
                alert.addButton(withTitle:"仍然退出")
                ok=alert.runModal() == .alertSecondButtonReturn
            }
            self.pendingQuit=false
            sender.reply(toApplicationShouldTerminate:ok)
        }
        return .terminateLater
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if test {fail("Web process terminated")}
        loaded=false
        webView.reload()
    }
    func fail(_ msg:String)->Never {
        FileHandle.standardError.write(Data((msg+"\n").utf8))
        exit(1)
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!) {
        loaded=true
        guard test else {return}
        guard quitAlert().buttons.map(\.title)==["保存并退出","取消","直接退出"]
        else {fail("Missing quit controls")}
        guard NSApp.mainMenu?.items.compactMap({$0.submenu}).first(where:{$0.title=="作品"})?.item(withTitle:"保存作品")?.keyEquivalent=="s"
        else {fail("Missing save shortcut")}
        let probe="""
        const opening='#startPage [data-act=homeOpen]'
        for(let i=0;i<100&&!document.querySelector(opening);i++) await new Promise(r=>setTimeout(r,40))
        if(!document.querySelector(opening)||document.querySelector('#draft'))throw Error('Missing start page: '+document.body.innerText)
        document.querySelector(opening).click()
        if(!document.querySelector('#draft'))throw Error(document.body.innerText)
        if(!Files.mac)throw Error('Mac bridge missing')
        if(phase===0){
          help()
          if(!document.querySelector('.websiteLink')?.textContent.includes('https://github.com/h-cl-h/zhaojuan'))throw Error('Missing website')
          closeModal()
          if(document.querySelectorAll('.issue').length!==3) throw Error('Unexpected report')
          await action('fix',analysis.conflicts[0].id)
          const x=analysis.conflicts[0]
          changeForm(active(),{...x.now,para:x.row.no})
          await action('saveChange')
          if(document.querySelectorAll('.issue').length!==1)throw Error('Event failed')
          go('search')
          searchRefs=Array.from({length:205},(_,i)=>({cid:'page-'+i,title:'第'+(i+1)+'章',no:1,text:'蓝信封'+i,hits:['蓝信封']}))
          drawHits()
          const hits=document.querySelector('#hits'),area=hits.parentElement
          for(const n of [50,100,150,200]){
            area.scrollTop=area.scrollHeight
            const before=area.scrollTop
            await action('moreResults')
            await new Promise(resolve=>setTimeout(resolve,50))
            if(!before||Math.abs(area.scrollTop-before)>1||hits.querySelectorAll('.quote').length!==Math.min(n+50,205))
              throw Error('Search position at '+n+': '+before+' -> '+area.scrollTop)
          }
          if(hits.querySelector('[data-act=moreResults]'))throw Error('Extra page')
          await action('closeWin','search')
          if(modelTest){
            await modelDialog()
            const first=document.querySelector('#modelSelect').available[0]
            if(!first)throw Error('No local model')
            document.querySelector('#modelSelect').value=first.name
            await testModel()
            const status=document.querySelector('#testStatus').textContent
            if(!status.includes('连接成功'))throw Error(status)
            await saveModel()
            if(library.reviewModel!==first.name)throw Error('Model not saved')
          }
          if(apiPort){
            await modelDialog()
            document.querySelector('#provider').value='compatible'
            await renderProvider()
            document.querySelector('#baseURL').value='http://127.0.0.1:'+apiPort+'/v1'
            document.querySelector('#remoteModel').value='test-chat'
            document.querySelector('#apiKey').value='fixture-only'
            await saveModel()
            if(!activeAPI()||JSON.stringify(library).includes('fixture-only'))throw Error('Credential persistence failed')
          }
          if(bridgeTest){b.share=2;save()}
          await action('saveNow')
          if(dirty||!document.querySelector('#toast').textContent.includes('已保存到本机'))throw Error('Manual save failed')
          if(!await window.safeClose())throw Error('Save failed')
        }else{
          if(document.querySelectorAll('.issue').length!==1)throw Error('Read-back failed')
          if(modelTest&&!library.reviewModel)throw Error('Model preference lost')
          if(apiPort){
            const remote=activeAPI()
            if(!remote||remote.key)throw Error('Missing saved API')
            try{
              const result=await reviewOne(analysis.conflicts[0],L.paragraphs(active()),remote.name,remote)
              if(!result.cloud||result.reason!=='测试返回')throw Error('API bridge failed')
              const original=active().body
              await action('view','compose')
              await action('co_example','continue')
              await action('co_preview')
              if(!document.querySelector('[data-act="co_send"]'))throw Error('Missing writing confirmation')
              await action('co_send')
              if(!document.querySelector('.turn')?.textContent.includes('钟声从海雾深处传来。')||active().body!==original)throw Error('Writing reply failed')
              await action('co_append','0')
              if(!active().body.endsWith('钟声从海雾深处传来。'))throw Error('Writing append failed')
              await action('co_undo')
              if(active().body!==original)throw Error('Writing undo failed')
              await action('showReport')
            }finally{await removeProfile(remote.id)}
            if(activeAPI()||profiles().length)throw Error('Credential removal failed')
          }
          go('ai')
          if(!document.querySelector('#share'))throw Error('AI panel missing')
          if(bridgeTest){
            for(let i=0;i<160&&!mail.length;i++){await new Promise(r=>setTimeout(r,125));await loadMail()}
            if(!mail[0]||mail[0].payload.text!=='桥接测试正文。')throw Error('Plugin delivery failed')
            await action('previewMail','0')
            await action('adoptMail')
            if(b.draft.body!=='桥接测试正文。'||!b.previousDraft)throw Error('Adopt failed')
            if(JSON.parse(await native('inbox',b.id)).length)throw Error('Inbox not consumed')
            await action('restorePrevious')
            if(!await window.safeClose())throw Error('Restore failed')
            go('ai')
            const share=document.querySelector('#share')
            share.value='3'
            await share.onchange({target:share})
            for(let i=0;i<100&&!b.pluginEdits?.length;i++)await new Promise(r=>setTimeout(r,120))
            if(!document.querySelector('#draft').value.endsWith('来自本机插件的续写。'))throw Error('Plugin sync failed')
            if(!document.querySelector('[data-act="undoPlugin"]'))throw Error('Plugin undo missing')
            await action('undoPlugin')
            if(!await window.safeClose()||b.pluginEdits.length)throw Error('Plugin undo failed')
            go('review')
            await action('reviewAll')
            if(!document.querySelector('#reviewList .bookIssue'))throw Error('Full review failed')
          }
          go('timeline')
          if(!document.querySelector('.eventLine'))throw Error('Timeline missing')
          go('pack')
          if(!preview().includes('已确认设定'))throw Error('Context generation failed')
        }
        return true
        """
        web.callAsyncJavaScript(probe,arguments:["apiPort":Int(ProcessInfo.processInfo.environment["ZJ_SMOKE_PORT"] ?? "") ?? 0,"phase":testPhase,"bridgeTest":bridgeID != nil,"modelTest":CommandLine.arguments.contains("--test-model")],in:nil,in:.page) { result in
            switch result {
            case .failure(let error): self.fail("WebKit: \(error)")
            case .success:
                if self.testPhase==0 {
                    if self.bridgeID != nil && ProcessInfo.processInfo.environment["ZJ_SMOKE_PHASE"] == "save" {exit(0)}
                    self.testPhase=1
                    self.web.reload()
                }else{
                    if self.bridgeID==nil {try? FileManager.default.removeItem(at:self.directory)}
                    print("PASS: macOS WebKit, save, event timeline, reload, AI and context. Model requested:",CommandLine.arguments.contains("--test-model"))
                    exit(0)
                }
            }
        }
    }
}
@main
struct Entry {
    @MainActor static func main() {
        let delegate=App()
        let app=NSApplication.shared
        app.delegate=delegate
        app.setActivationPolicy(delegate.test ? .accessory : .regular)
        withExtendedLifetime(delegate) { app.run() }
    }
}
