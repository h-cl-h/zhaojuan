'use strict'
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {randomBytes,createHash}=require('node:crypto'),{spawn}=require('node:child_process')
const model=require('./server/ollama.cjs')
const dataDir=require('./integration/plugins/zhaojuan/data-dir.cjs')
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const uuid=/^[a-f0-9-]{36}$/i
const maxBytes=150*1024*1024
function storage(dir){
  const file=path.join(dir,'library.json'),inbox=path.join(dir,'inbox')
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  const read=()=>fs.existsSync(file)?fs.readFileSync(file,'utf8'):'null'
  const atomic=(name,body)=>{
    const tmp=path.join(dir,'.'+randomBytes(12).toString('hex'))
    try{fs.writeFileSync(tmp,body,{mode:0o600,flag:'wx'});fs.renameSync(tmp,path.join(dir,name))}
    finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
  }
  let lastBackup=0,checked,checkedRev
  return function(action,data,rev){
    if(action==='load'){
      const raw=read()
      return {result:raw,rev:hash(raw)}
    }
    if(action==='changes'){
      const st=fs.statSync(file,{bigint:true,throwIfNoEntry:false})
      const stamp=st&&[st.ino,st.size,st.mtimeNs].join(':')
      if(checked===stamp&&rev===checkedRev)return {result:null}
      const raw=read(),next=hash(raw)
      checked=stamp;checkedRev=next
      return {result:next===rev?null:{raw,rev:next}}
    }
    if(action==='save')return dataDir.withWriter(dir,()=>{
      const prev=read()
      if(!rev||hash(prev)!==rev)throw Error('另一个窗口修改了书库。请先导出当前作品备份，再刷新页面。')
      const obj=JSON.parse(data)
      if(obj?.version!==1||!Array.isArray(obj.books)||!obj.books.length)throw Error('书库格式无效。')
      if(prev!=='null'&&Date.now()-lastBackup>600000){atomic('previous.json',prev);lastBackup=Date.now()}
      atomic('library.json',data)
      return {result:true,rev:hash(data)}
    })
    if(action==='inbox'){
      const entries=[]
      if(fs.existsSync(inbox))for(const f of fs.readdirSync(inbox,{withFileTypes:true})){
        if(!f.isFile()||!f.name.endsWith('.json')||!uuid.test(f.name.slice(0,-5)))continue
        try{
          const p=path.join(inbox,f.name)
          if(fs.statSync(p).size>=500000)continue
          const item=JSON.parse(fs.readFileSync(p,'utf8'))
          if(item.id+'.json'===f.name&&item.book===data)entries.push({...item,external:true})
        }catch{}
      }
      return {result:JSON.stringify(entries.sort((a,b)=>b.created-a.created))}
    }
    if(action==='consume'&&uuid.test(data)){
      fs.rmSync(path.join(inbox,data+'.json'),{force:true})
      return {result:true}
    }
    throw Error('不支持的本机操作。')
  }
}
function createServer({dir=dataDir(),run=model.run,keyStore}={}){
  const keys=require('./server/credentials.cjs').credentials(dir,keyStore)
  const secret=randomBytes(32).toString('hex'),store=storage(dir)
  const source=fs.readFileSync(path.join(__dirname,'照卷.html'),'utf8')
  const html=source.replace("connect-src 'none'","connect-src 'self'").replace('<!--PORTABLE-->','<script>window.ZJ_SESSION="'+secret+'"</script>')
  const srv=http.createServer(async(req,res)=>{
    const host='127.0.0.1:'+srv.address().port
    const send=(code,body,type='application/json')=>{
      res.writeHead(code,{'content-type':type+'; charset=utf-8','cache-control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"frame-ancestors 'none'",'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'})
      res.end(body)
    }
    if(req.headers.host!==host)return send(403,'{}')
    if(req.method==='GET'&&req.url==='/')return send(200,html,'text/html')
    if(req.method==='GET'&&req.url==='/favicon.ico')return send(204,'')
    if(req.method!=='POST'||req.url!=='/bridge'||req.headers.origin!=='http://'+host||req.headers['x-zj-session']!==secret||req.headers['content-type']!=='application/json')return send(403,'{}')
    try{
      const chunks=[]
      let length=0
      for await(const chunk of req){
        length+=chunk.length
        if(length>maxBytes)return send(413,JSON.stringify({error:'数据量超出本地服务限制，请分开导入。'}))
        chunks.push(chunk)
      }
      const {action,data,rev}=JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if(typeof data!=='string')throw Error('请求数据无效。')
      let result
      if(action==='cloudReview')result={result:await require('./server/cloud.cjs').review(data,fetch,keys.resolve)}
      else if(action==='keyCreate')result={result:await keys.create(data)}
      else if(action==='keyRemove')result={result:await keys.remove(data)}
      else if(action==='review'||action==='models')result={result:await run(action,data)}
      else result=store(action,data,rev)
      send(200,JSON.stringify(result))
    }catch(e){send(400,JSON.stringify({error:e.code?'本机操作失败，请检查存储权限或模型状态。':e.message}))}
  })
  return srv
}
if(require.main===module){
  if(Number(process.versions.node.split('.')[0])<20)throw Error('请安装 Node.js 20 或更新版本。')
  const srv=createServer()
  const stop=()=>{model.stop();srv.close();process.exit(0)}
  process.on('SIGINT',stop);process.on('SIGTERM',stop);process.on('exit',model.stop)
  srv.listen(0,'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+srv.address().port+'/'
    console.log('照卷已启动。请在此电脑的浏览器打开 '+url+'\n写作时请保留这个窗口，退出时按 Ctrl+C。')
    if(!process.argv.includes('--no-open')){
      const [cmd,...args]=process.platform==='win32'?['rundll32.exe','url.dll,FileProtocolHandler',url]:[process.platform==='darwin'?'open':'xdg-open',url]
      spawn(cmd,args,{stdio:'ignore',windowsHide:true}).on('error',()=>{})
    }
  })
}
module.exports={createServer,storage}
