const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{once}=require('node:events')
const dataDir=require('../integration/plugins/zhaojuan/data-dir.cjs')
const {storage,createServer}=require('../start.cjs')
const {chatURL,review}=require('../server/cloud.cjs')
const {localModels}=require('../server/ollama.cjs')
function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zhaojuan-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  return dir
}
test('本机服务与插件共用各系统的用户目录',()=>{
  assert.equal(dataDir('win32','C:\\test',{}),'C:\\test\\AppData\\Roaming\\ZhaoJuan')
  assert.equal(dataDir('win32','C:\\test',{APPDATA:'D:\\Profiles'}),'D:\\Profiles\\ZhaoJuan')
  if(process.platform!=='win32'){
    assert.equal(dataDir('darwin','/test',{}),'/test/Library/Application Support/ZhaoJuan')
    assert.equal(dataDir('linux','/test',{}),'/test/.local/share/ZhaoJuan')
    assert.equal(dataDir('linux','/test',{XDG_DATA_HOME:'/data'}),'/data/ZhaoJuan')
  }
})
test('拒绝过期窗口写入，保存旧版本',t=>{
  const dir=temp(t),store=storage(dir)
  const first=store('load'),a=JSON.stringify({version:1,books:[{name:'初稿'}]})
  const newer=store('save',a,first.rev)
  assert.throws(()=>store('save',a,first.rev),/另一个窗口/)
  assert.throws(()=>store('save','{}',newer.rev),/格式/)
  store('save',a.replace('初','二'),newer.rev)
  assert.equal(fs.readFileSync(path.join(dir,'previous.json'),'utf8'),a)
  assert.match(store('load').result,/二稿/)
})
test('本机接口要求正确的来源和会话标识',async t=>{
  const srv=createServer({dir:temp(t)})
  srv.listen(0,'127.0.0.1')
  await once(srv,'listening')
  t.after(()=>srv.close())
  const origin='http://127.0.0.1:'+srv.address().port
  const page=await (await fetch(origin)).text()
  const secret=page.match(/window.ZJ_SESSION="([0-9a-f]{64})"/)[1]
  const post=(originHeader,token)=>fetch(origin+'/bridge',{method:'POST',headers:{'content-type':'application/json',origin:originHeader,'x-zj-session':token},body:JSON.stringify({action:'load',data:''})})
  assert.equal((await post(origin,'')).status,403)
  assert.equal((await post('https://example.org',secret)).status,403)
  assert.equal((await post(origin,secret)).status,200)
  assert.equal((await fetch(origin+'/library.json')).status,403)
})
test('本机模型选项排除云端及明确不支持对话的条目',()=>{
  assert.deepEqual(localModels({models:[{name:'a',size:5},{name:'b:cloud'},{name:'c',remote_host:'remote'},{name:'d',remote_model:'abc'},{name:'e',capabilities:['embedding']}]}),[{name:'a',size:5}])
})
const payload={model:'deepseek-flash',stream:false,messages:[{role:'system',content:'json'},{role:'user',content:'测试'}]}
const key='test-key-for-fixture'
const body=JSON.stringify({provider:'deepseek',base:'https://ignored.invalid',key,payload})
test('DeepSeek 固定官方域名，用请求头鉴权，只读取最终回答',async()=>{
  const out=await review(body,async(url,init)=>{
    assert.equal(url,'https://api.deepseek.com/chat/completions')
    assert.equal(init.headers.Authorization,'Bearer '+key)
    assert.deepEqual(JSON.parse(init.body),payload)
    assert.equal(init.redirect,'error')
    return Response.json({choices:[{message:{reasoning_content:'推理',content:'结果'}}]})
  })
  assert.equal(out,'结果')
})
test('兼容 API 地址处理与错误提示不泄露凭据',async()=>{
  for(const url of ['http://example.com','https://foo:bar@example.com/','https://example.com?key=abc','https://example.com/#test','invalid']){
    assert.throws(()=>chatURL('compatible',url))
  }
  for(const end of ['/','/chat/completions','/chat/completions/'])assert.equal(chatURL('compatible','https://example.org/v1'+end),'https://example.org/v1/chat/completions')
  await assert.rejects(review(body,async()=>new Response(key,{status:401})),e=>e.message.includes('401')&&!e.message.includes(key))
  await assert.rejects(review(body,async()=>{throw Error(key)}),e=>!e.message.includes(key))
  await assert.rejects(review(body,async()=>Response.json({choices:[{message:{content:''}}]})),/内容为空/)
})

test('保存的密钥可在重开后调用，绑定原服务，不返回明文',async t=>{
  const dir=temp(t),{credentials}=require('../server/credentials.cjs'),data=new Map()
  const store={add:(id,v)=>data.set(id,v),read:id=>data.get(id),remove:id=>data.delete(id)}
  const keys=credentials(dir,store)
  const values={provider:'compatible',base:'https://example.org/v1',key}
  const id=await keys.create(JSON.stringify(values))
  const other=await keys.create(JSON.stringify({...values,key:'other-fixture'}))
  assert.notEqual(id,other)
  assert.ok(!id.includes(key))
  const restarted=credentials(dir,store)
  let calls=0
  const send=async(url,init)=>{
    calls++
    assert.equal(url,'https://example.org/v1/chat/completions')
    assert.equal(init.headers.Authorization,'Bearer '+key)
    assert.ok(!init.body.includes(key))
    return Response.json({choices:[{message:{content:'返回'}}]})
  }
  const call=overrides=>review(JSON.stringify({provider:values.provider,base:values.base,keyId:id,payload,...overrides}),send,restarted.resolve)
  assert.equal(await call({}),'返回')
  await assert.rejects(call({base:'https://different.example.org'}),/地址已变更/)
  await assert.rejects(call({provider:'deepseek'}),/地址已变更/)
  await assert.rejects(call({keyId:'../bad-id'}),/未找到/)
  await restarted.remove(id)
  await assert.rejects(call({}),/未找到/)
  assert.equal(await restarted.resolve(other,values.provider,values.base),'other-fixture')
  assert.equal(calls,1)
})
test('拒绝错误的密钥参数和敏感返回',async t=>{
  const keys=require('../server/credentials.cjs').credentials(temp(t),{add:()=>assert.fail('unexpected store')})
  for(const x of [{key:''},{key:'value\nbad'},{key:'a'.repeat(4097)},{base:'http://example.org'},{provider:'other'}]){
    await assert.rejects(keys.create(JSON.stringify({provider:'compatible',base:'https://example.org',key,...x})))
  }
  await assert.rejects(review(body,async()=>Response.json({choices:[{message:{content:key}}]})),/敏感内容/)
})
