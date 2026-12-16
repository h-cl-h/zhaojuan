'use strict'
// Run one isolated, loopback-only Ollama instance for each operation.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawn}=require('node:child_process')
const net=require('node:net')
const {setTimeout:wait}=require('node:timers/promises')
const {once}=require('node:events')
function binary(){
  const files={
    darwin:['/Applications/Ollama.app/Contents/Resources/ollama',path.join(os.homedir(),'Applications/Ollama.app/Contents/Resources/ollama'),'/opt/homebrew/bin/ollama','/usr/local/bin/ollama'],
    win32:[path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'AppData','Local'),'Programs','Ollama','ollama.exe')]
  }
  const cmd=process.platform==='win32'?'ollama.exe':'ollama'
  const paths=(process.env.PATH||'').split(path.delimiter).filter(s=>path.isAbsolute(s)).map(s=>path.join(s,cmd))
  return [...(files[process.platform]||[]),...paths].find(p=>fs.existsSync(p))
}
const noModels='没有找到本机对话模型。请先用 Ollama 下载模型，再刷新列表。'
function localModels(data){
  return (data.models||[]).filter(m=>m&&typeof m.name==='string'&&m.name.length&&m.name.length<240&&!m.remote_model&&!m.remote_host&&!/(?:[:\-]cloud)(?:$|:)/i.test(m.name)&&!(m.capabilities?.length&&!m.capabilities.includes('completion')))
    .map(m=>({name:m.name,size:Number(m.size)||0}))
}
function validateRequest(text){
  if(typeof text!=='string'||Buffer.byteLength(text)>100000)throw Error('复核材料过长。')
  const req=JSON.parse(text)
  if(!req||typeof req.model!=='string'||!req.model||!Array.isArray(req.messages)||req.messages.length!==2||!req.messages.every(m=>typeof m.content==='string'))throw Error('复核请求无效。')
  return req
}
async function chatWith(endpoint,action,text){
  const tags=await fetch(endpoint+'/api/tags',{redirect:'error',signal:AbortSignal.timeout(5000)})
  if(!tags.ok)throw Error('未能读取本地模型。')
  const models=localModels(await tags.json())
  if(action==='models')return JSON.stringify(models)
  if(!models.length)throw Error(noModels)
  const req=validateRequest(text)
  if(!models.some(m=>m.name===req.model))throw Error('所选模型已不在本机，请在「模型设置」中重新选择。')
  const options=req.format?{temperature:0,num_ctx:4096,num_predict:450}:{temperature:0.72,num_ctx:8192,num_predict:1100}
  const safe={model:req.model,stream:false,keep_alive:0,options,
    messages:req.messages.map((m,i)=>({role:i?'user':'system',content:m.content})),format:req.format}
  const reply=await fetch(endpoint+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(safe),signal:AbortSignal.timeout(180000),redirect:'error'})
  if(!reply.ok)throw Error('模型未完成复核，请检查可用内存，或更换支持结构化输出的对话模型。')
  const result=(await reply.json()).message?.content
  if(typeof result!=='string'||!result)throw Error('模型没有返回可用内容。')
  return result
}
let current=null
function stop(){
  if(current?.child&&current.child.exitCode===null)current.child.kill()
}
async function run(action,text){
  if(current)throw Error('请等待之前的模型操作完成。')
  const cmd=binary()
  if(!cmd)throw Error('没有找到 Ollama。安装后重启照卷即可使用本机复核。')
  const state=current={}
  try{
    const reserve=net.createServer()
    reserve.listen(0,'127.0.0.1')
    await once(reserve,'listening')
    const host='127.0.0.1:'+reserve.address().port
    await new Promise(resolve=>reserve.close(resolve))
    const env={...process.env,OLLAMA_HOST:host,OLLAMA_NO_CLOUD:'1',OLLAMA_NOPRUNE:'1',OLLAMA_KEEP_ALIVE:'0'}
    for(const k of Object.keys(env))if(/^(https?_proxy|all_proxy|ollama_origins)$/i.test(k))delete env[k]
    const child=state.child=spawn(cmd,['serve'],{env,windowsHide:true,stdio:'ignore'})
    let failed=false
    child.on('error',()=>{failed=true})
    const endpoint='http://'+host
    for(let n=0;n<70;n++){
      await wait(180)
      if(failed||child.exitCode!==null||child.signalCode)break
      let alive=false
      try{const r=await fetch(endpoint+'/api/version',{redirect:'error',signal:AbortSignal.timeout(800)});alive=r.ok&&!!(await r.json()).version}catch{}
      if(alive&&child.exitCode===null)return await chatWith(endpoint,action,text)
    }
    throw Error('无法启动本地 Ollama，请检查安装和运行权限。')
  }finally{stop();current=null}
}
module.exports={run,stop,chatWith,localModels,binary}
