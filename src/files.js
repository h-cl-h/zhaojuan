// 本地文件读写，浏览器使用 IndexedDB，Mac 版通过 WebKit 消息原子写入。
const Files=(()=>{
  const mac=window.webkit?.messageHandlers?.vault
  const session=window.ZJ_SESSION
  const desktop=Boolean(mac||session)
  const hosted=typeof WebModels!=='undefined'&&!desktop
  let version,baseline
  async function bridge(action,data=''){
    if(mac){
      const response=await mac.postMessage({action,data,rev:version||''})
      if(action==='load'||action==='save'){
        version=response.rev
        return response.result
      }
      return response
    }
    if(hosted)return WebModels.request(action,data)
    if(!session)throw Error('请从本机启动程序打开照卷。')
    let response
    try{
      response=await fetch('/bridge',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-ZJ-Session':session},
        body:JSON.stringify({action,data,rev:version})})
    }catch{throw Error('照卷本机服务已断开，请先导出当前作品。')}
    const body=await response.json()
    if(!response.ok)throw Error(body.error||'无法访问本机服务，请先导出备份再重新打开。')
    if(body.rev)version=body.rev
    return body.result
  }
  let database
  function db(){
    return database ||= new Promise((resolve,reject)=>{
      const req=indexedDB.open('zhaojuan-library',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('state')
      req.onerror=()=>reject(req.error)
      req.onsuccess=()=>resolve(req.result)
    })
  }
  // A poll never advances the save token until the caller accepts the new state.
  async function changes(){
    const since=version
    const update=await bridge('changes')
    if(!update||since!==version)return null
    return {data:JSON.parse(update.raw),before:()=>JSON.parse(baseline),accept:()=>{version=update.rev;baseline=update.raw}}
  }
  async function load(){
    if(desktop){baseline=await bridge('load');return JSON.parse(baseline)}
    const d=await db()
    return new Promise((ok,no)=>{
      const tx=d.transaction('state'),store=tx.objectStore('state')
      const req=store.get('library'),rev=store.get('revision')
      tx.oncomplete=()=>{version=rev.result;ok(req.result??null)}
      tx.onabort=()=>no(tx.error)
    })
  }
  async function save(library){
    if(desktop){
      const raw=JSON.stringify(library)
      const saved=await bridge('save',raw)
      baseline=raw
      return saved
    }
    const d=await db()
    return new Promise((ok,no)=>{
      const tx=d.transaction('state','readwrite')
      const store=tx.objectStore('state'),rev=store.get('revision'),next=crypto.randomUUID()
      let conflict=false
      rev.onsuccess=()=>{
        if(rev.result!==version){conflict=true;tx.abort();return}
        store.put(library,'library')
        store.put(next,'revision')
      }
      tx.oncomplete=()=>{version=next;ok(true)}
      tx.onabort=()=>no(conflict?Error('其他标签页已修改书库。请先备份本页作品，再刷新页面。'):tx.error)
    })
  }
  async function exportFile(name,text){
    name=name.replace(/[\\/:*?"<>|]/g,'_')
    if(mac)return mac.postMessage({action:'export',name,data:text})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}))
    a.download=name
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    return true
  }
  async function copy(text){
    if(mac)return mac.postMessage({action:'copy',data:text})
    try{await navigator.clipboard.writeText(text)}catch{
      const box=document.createElement('textarea')
      document.body.append(box);box.value=text;box.select()
      const ok=document.execCommand('copy');box.remove()
      if(!ok)throw Error('复制失败，请在预览区手动选中复制。')
    }
  }
  async function word(buf){
    const view=new DataView(buf),i16=p=>view.getUint16(p,true),i32=p=>view.getUint32(p,true)
    let e=buf.byteLength-22
    for(;e>=Math.max(0,buf.byteLength-65557);e--)if(i32(e)===0x06054b50)break
    if(e<0||i32(e)!==0x06054b50)throw Error('Word 文件格式无效，或已加密。')
    let p=i32(e+16)
    for(let i=0;i<i16(e+10);i++){
      if(i32(p)!==0x02014b50)break
      const len=i16(p+28),path=new TextDecoder().decode(new Uint8Array(buf,p+46,len))
      if(path==='word/document.xml'){
        const method=i16(p+10),local=i32(p+42),start=local+30+i16(local+26)+i16(local+28)
        if(i32(p+24)>90000000)throw Error('文件过大，请拆分后导入。')
        const blob=new Blob([buf.slice(start,start+i32(p+20))])
        let xml
        if(method===0)xml=await blob.text()
        else if(method===8){
          const stream=blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))
          xml=await new Response(stream).text()
        }else throw Error('请将 Word 另存为 UTF-8 文本后重试。')
        const doc=new DOMParser().parseFromString(xml,'application/xml')
        const ps=Array.from(doc.getElementsByTagNameNS('*','p'))
        if(!ps.length)throw Error('Word 中未找到正文，请另存为 TXT。')
        return ps.map(el=>Array.from(el.getElementsByTagNameNS('*','t'),n=>n.textContent).join('')).join('\n')
      }
      p+=46+len+i16(p+30)+i16(p+32)
    }
    throw Error('无法读取 Word 正文。')
  }
  async function read(file){
    if(file.size>32000000)throw Error('单个文件请控制在 32 MB 内。')
    if(!/\.(txt|md|markdown|docx)$/i.test(file.name))throw Error('请选择 TXT、Markdown 或 DOCX 文件。')
    const buf=await file.arrayBuffer()
    let text
    if(/\.docx$/i.test(file.name))text=await word(buf)
    else{
      const b=new Uint8Array(buf,0,Math.min(2,buf.byteLength))
      const enc=b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':'utf-8'
      try{text=new TextDecoder(enc,{fatal:true}).decode(buf)}catch{text=new TextDecoder('gb18030').decode(buf)}
    }
    text=Lens.clean(text)
    if(!text.trim()||text.includes('\0'))throw Error(file.name+' 没有可读的正文。')
    return {title:file.name.replace(/\.[^.]+$/,''),body:text}
  }
  return {mac:!!mac,desktop,hosted,canReview:desktop||hosted,bridge,load,changes,save,exportFile,copy,read}
})()
