const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawnSync}=require('node:child_process')
const L=require('../src/core'),T=require('../src/assistant')
test('上传安装需要三段式插件版本，须与照卷应用一致',()=>{
  const folder=path.resolve(process.env.ZJ_PLUGIN||'integration/plugins/zhaojuan')
  const {version}=JSON.parse(fs.readFileSync(path.join(folder,'.codex-plugin/plugin.json'),'utf8'))
  assert.equal(version,require('../release.cjs')())
  assert.equal(typeof version,'string')
  assert.match(version,/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/)
})
test('只校验当前版本，拒绝缺段、前导零和应用插件版本不一致',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'zj-version-'))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const dir=path.join(root,'integration/plugins/zhaojuan/.codex-plugin')
  fs.mkdirSync(dir,{recursive:true})
  fs.mkdirSync(path.join(root,'mac'))
  const release=(app,plugin)=>{
    fs.writeFileSync(path.join(root,'mac/Info.plist'),'<key>CFBundleShortVersionString</key><string>'+app+'</string>')
    fs.writeFileSync(path.join(dir,'plugin.json'),JSON.stringify({version:plugin}))
    return require('../release.cjs')(root)
  }
  for(const v of ['3.01','3.1','3.01.0','3.0.01','3.0.1.0','v3.0.1']){
    assert.throws(()=>release(v,'3.0.1'),/三段式/)
    assert.throws(()=>release('3.0.1',v),/三段式/)
  }
  assert.throws(()=>release('3.0.1','3.0.2'),/不一致/)
  assert.equal(release('3.10.2','3.10.2'),'3.10.2')
})
const card={id:'card',name:'林雨',key:'座位',value:'第三排靠窗',aliases:['小雨'],kind:'可变'}
const event=L.eventOf({name:'林雨',key:'座位',value:'第二排靠窗',para:2,note:'老师重新排座位'})
const book={id:'p',name:'测试',draft:{id:'draft',title:'新稿',body:'林雨坐在第二排靠窗。',ignored:[]},pins:[],cards:[card],chapters:[
 {id:'c1',title:'开学',date:'2025-09-01',body:'小雨坐在第三排靠窗。林雨今年十五岁。林雨的生日是九月七日。',ignored:[]},
 {id:'c2',title:'换座',date:'2025-09-15',body:'林雨坐在第三排靠窗。\n老师重新排座位，林雨坐在第二排靠窗。',ignored:[],changes:[event]},
 {id:'c3',title:'回忆',date:'2025-09-03',body:'林雨坐在第三排靠窗。',ignored:[]},
]}
test('变化从指定段落生效，倒叙按故事日期取值，已确认设定保留',()=>{
  const db=L.build(book.chapters,book.cards)
  assert.equal(db.reviews.length,0)
  assert.equal(db.events.length,1)
  assert.equal(L.check('小雨坐在第二排靠窗。',db).conflicts.length,0)
  assert.equal(L.check('林雨坐在第三排靠窗。',db).conflicts[0].old.value,'第二排靠窗')
  assert.equal(L.check('林雨坐在第三排靠窗。',db,{date:'2025-09-06'}).conflicts.length,0)
  assert.equal(L.check('林雨坐在第三排靠窗。',db,{date:'2025-09-30'}).conflicts.length,1)
  assert.equal(card.value,'第三排靠窗')
  assert.equal(T.run(book,'novel_state',{name:'小雨',date:'2025-09-03'}).confirmed[0].value,'第三排靠窗')
  assert.equal(T.run(book,'novel_state',{name:'小雨'}).confirmed[0].value,'第二排靠窗')
  assert.equal(T.run(book,'novel_check',{chapter:2}).unresolved,0)
  assert.match(T.run(book,'novel_context',{plan:'写林雨的座位'}).text,/座位：第二排靠窗/)
})
test('临时事件不覆盖后续；没有原段落时事件暂停',()=>{
  for(const change of [{...event,kind:'临时'},{...event,para:9}]){
    const db=L.build([{...book.chapters[1],changes:[change]}],book.cards)
    assert.equal(db.latest.get(L.valueKey('林雨','座位')).value,'第三排靠窗')
  }
})
test('有线索、缺依据和固定冲突分别标记，不自动通过',()=>{
  const db=L.build(book.chapters.slice(0,1),book.cards)
  function hint(s,date){return L.check(s,db,{date}).conflicts[0].hint?.type}
  assert.equal(hint('老师重新安排了座位，林雨坐在第二排靠窗。'),'likely')
  assert.notEqual(hint('老师没有重新安排座位。林雨坐在第二排靠窗。'),'likely')
  assert.equal(hint('老师给方浩换了座位。林雨坐在第二排靠窗。'),'uncertain')
  assert.equal(hint('一年后，林雨今年十六岁。'),'likely')
  assert.equal(hint('一年后，林雨今年十八岁。'),'uncertain')
  assert.equal(hint('林雨今年十六岁。','2025-09-08'),'likely')
  assert.equal(hint('林雨的生日是五月六日。'),'fixed')
})
test('模型解释需要原文证据，插件不返回未授权的未来章节',()=>{
  const db=L.build(book.chapters,book.cards),s='林雨坐在第三排靠窗。'
  const req=T.localRequest(L.check(s,db).conflicts[0],L.paragraphs({body:s}))
  assert.equal(T.parseResult(JSON.stringify({verdict:'有依据',reason:'是的',evidence:'换了座位'}),req).verdict,'证据不足')
  assert.equal(T.run(book,'novel_search',{query:'林雨',through:1}).total,1)
  assert.throws(()=>T.run(book,'novel_read',{chapter:5}))
  assert.throws(()=>T.run(book,'novel_state',{name:'林雨',date:'2026-02-29'}))
  assert.throws(()=>T.run(book,'novel_check',{path:'/tmp'}))
})
test('插件实机协议，访问开关、只读、搜索、状态、核对和投递均在临时书库运行',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zhao-mcp-'))
  const env={...process.env,HOME:tmp,USERPROFILE:tmp,APPDATA:tmp,XDG_DATA_HOME:tmp}
  const dir=require('../integration/plugins/zhaojuan/data-dir.cjs')(process.platform,tmp,env)
  const plugin=path.resolve(process.env.ZJ_PLUGIN||'integration/plugins/zhaojuan')
  const config=JSON.parse(fs.readFileSync(path.join(plugin,'.mcp.json'))).mcpServers.zhaojuan
  const file=path.join(dir,'library.json')
  fs.mkdirSync(dir,{recursive:true})
  const rows=[['initialize',{protocolVersion:'2025-06-18'}],['tools/list'],...[['novel_overview',{}],['novel_search',{query:'林雨'}],['novel_state',{name:'林雨'}],['novel_read',{chapter:2}],['novel_check',{text:'林雨坐在第五排靠窗。'}],['novel_review',{}],['novel_context',{plan:'下一章'}],['novel_propose',{type:'draft',text:'待确认的草稿'}]].map(([name,args])=>['tools/call',{name,arguments:args}])]
  try{
    for(const share of [0,1,2]){
      const original=JSON.stringify({active:'p',books:[{...book,share}]})
      fs.writeFileSync(file,original)
      const input=rows.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
      const r=spawnSync(config.command,config.args,{input,env,encoding:'utf8',cwd:path.resolve(plugin,config.cwd)})
      assert.equal(r.status,0,r.stderr)
      const res=r.stdout.trim().split('\n').map(line=>JSON.parse(line).result)
      assert.equal(res[0].serverInfo.version,JSON.parse(fs.readFileSync(path.join(plugin,'.codex-plugin/plugin.json'))).version)
      assert.deepEqual(res[1].tools.map(t=>t.name),[...T.definitions.map(t=>t.name),'novel_materials','novel_write','novel_record','novel_undo'])
      assert.equal(res.length,rows.length)
      for(const m of res.slice(2,-1))assert.equal(!!m.isError,!share,m.content[0].text)
      assert.equal(!!res.at(-1).isError,share!==2)
      if(share)assert.equal(JSON.parse(res[6].content[0].text).unresolved,1)
      assert.equal(fs.readFileSync(file,'utf8'),original)
      if(share<2)assert.equal(fs.existsSync(path.join(dir,'inbox')),false)
      else assert.equal(fs.readdirSync(path.join(dir,'inbox')).length,1)
    }
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
})
