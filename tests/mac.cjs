const {randomUUID}=require('node:crypto')
const {spawn,spawnSync}=require('node:child_process')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict')
const uuid=randomUUID().toUpperCase()
const home=path.join(os.tmpdir(),'ZhaoJuanBridge-'+uuid)
const plugin=path.resolve(process.env.ZJ_PLUGIN||'integration/plugins/zhaojuan')
const app=process.env.ZJ_APP||'./照卷.app/Contents/MacOS/ZhaoJuan'
const lib=path.join(home,'Library/Application Support/ZhaoJuan/library.json')
fs.mkdirSync(home,{mode:0o700})
const api=require('node:http').createServer(async(req,res)=>{
  assert.equal(req.url,'/v1/chat/completions')
  assert.equal(req.headers.authorization,'Bearer fixture-only')
  let data=''
  for await(const part of req)data+=part
  const payload=JSON.parse(data)
  assert.equal(payload.model,'test-chat')
  assert.ok(!data.includes('fixture-only'))
  apiCalled=true
  const writing=payload.messages[1].content.includes('写作要求')
  if(writing)writingCalled=true
  const content=writing?'钟声从海雾深处传来。':JSON.stringify({verdict:'证据不足',reason:'测试返回',evidence:''})
  res.writeHead(200,{'Content-Type':'application/json'})
  res.end(JSON.stringify({choices:[{message:{content}}]}))
})
let apiCalled=false,writingCalled=false
function phase(phase){
  return new Promise((resolve,reject)=>{
    const env={...process.env,ZJ_SMOKE_MCP:uuid,ZJ_SMOKE_PORT:String(api.address().port),ZJ_SMOKE_PHASE:phase}
    const mac=spawn(app,['--smoke-test',...process.argv.slice(2)],{env,stdio:'inherit'})
    mac.on('error',reject)
    mac.on('close',code=>code===0?resolve():reject(Error('macOS test failed during '+phase)))
  })
}
async function check(){
  await phase('save')
  const data=fs.readFileSync(lib,'utf8'),state=JSON.parse(data)
  assert.equal(state.books[0].share,2)
  assert.ok(!data.includes('fixture-only'))
  assert.ok(state.apiProfileId)
  const msg={id:1,jsonrpc:'2.0',method:'tools/call',params:{name:'novel_propose',arguments:{type:'draft',text:'桥接测试正文。'}}}
  const config=JSON.parse(fs.readFileSync(path.join(plugin,'.mcp.json'))).mcpServers.zhaojuan
  const result=spawnSync(config.command,config.args,{input:JSON.stringify(msg)+'\n',encoding:'utf8',env:{...process.env,HOME:home},cwd:path.resolve(plugin,config.cwd)})
  assert.equal(result.status,0,result.stderr)
  assert.equal(JSON.parse(JSON.parse(result.stdout).result.content[0].text).pending,true)
  const resume=phase('resume')
  // Let WebKit switch the fixture to autonomous mode; write through the same stdio plugin while open.
  for(let i=0;i<150&&JSON.parse(fs.readFileSync(lib)).books[0].share!==3;i++)await new Promise(r=>setTimeout(r,100))
  const call=(name,args={})=>{
    const input=JSON.stringify({...msg,params:{name,arguments:args}})+'\n'
    const p=spawnSync(config.command,config.args,{input,encoding:'utf8',env:{...process.env,HOME:home},cwd:path.resolve(plugin,config.cwd)})
    const result=JSON.parse(p.stdout).result
    assert.ok(!result.isError,result.content[0].text)
    return JSON.parse(result.content[0].text)
  }
  const {revision}=call('novel_overview')
  assert.equal(call('novel_write',{revision,op:'append',chapter:0,text:'来自本机插件的续写。'}).saved,true)
  await resume
  assert.ok(apiCalled&&writingCalled)
  assert.equal(spawnSync('/usr/bin/security',['find-generic-password','-a',state.apiProfileId,'-s','cn.zhaojuan.LocalNovel.api.test'],{stdio:'ignore'}).status,44)
  console.log('PASS: saved API credential after full app restart, mock request and Keychain deletion')
  const b=JSON.parse(fs.readFileSync(lib)).books[0]
  assert.equal(b.previousDraft.body,'桥接测试正文。')
  assert.equal(b.draft.changes.length,1)
  assert.equal(b.pluginEdits.length,0)
  assert.ok(!b.draft.body.includes('来自本机插件的续写。'))
  console.log('PASS: MCP -> temporary Mac inbox -> apply -> restore -> direct write -> live sync -> undo')
}
api.listen(0,'127.0.0.1',()=>{
  check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
    api.close()
    if(fs.existsSync(lib)){
      for(const p of JSON.parse(fs.readFileSync(lib)).apiProfiles||[]){
        spawnSync('/usr/bin/security',['delete-generic-password','-a',p.id,'-s','cn.zhaojuan.LocalNovel.api.test'],{stdio:'ignore'})
      }
    }
    fs.rmSync(home,{recursive:true,force:true})
  })
})
