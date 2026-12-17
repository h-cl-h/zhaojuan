'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawnSync}=require('node:child_process')
const dataDir=require('../integration/plugins/zhaojuan/data-dir.cjs')
const T=require('../src/assistant.js')
const plugin=path.resolve(process.env.ZJ_PLUGIN||'integration/plugins/zhaojuan')
const config=JSON.parse(fs.readFileSync(path.join(plugin,'.mcp.json'))).mcpServers.zhaojuan
function fixture(t){
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'zj-auto-'))
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
  const env={...process.env,HOME:home,USERPROFILE:home,APPDATA:home,XDG_DATA_HOME:home}
  const dir=dataDir(process.platform,home,env),file=path.join(dir,'library.json')
  fs.mkdirSync(dir,{recursive:true})
  const save=o=>fs.writeFileSync(file,JSON.stringify(o)),load=()=>JSON.parse(fs.readFileSync(file))
  const chapter=(id,body)=>({id,title:id,body,ignored:[]})
  const book={id:'a',name:'第一部',share:3,notes:'作者的笔记',cards:[],pins:[],draft:chapter('draft','放学了。'),
    chapters:[chapter('c1','林雨坐在第三排靠窗。'),chapter('c2','林雨坐在第二排靠窗。')]}
  const other={...structuredClone(book),id:'b',name:'另一部未选中的作品',notes:'隔离测试'}
  save({version:1,active:'a',books:[book,other],apiProfiles:[{id:'不应输出的配置'}]})
  function call(name,args={},error){
    const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})+'\n'
    const proc=spawnSync(config.command,config.args,{input,env,encoding:'utf8',cwd:path.resolve(plugin,config.cwd)})
    assert.equal(proc.status,0,proc.stderr)
    const result=JSON.parse(proc.stdout).result
    const text=result.content[0].text
    assert.doesNotMatch(text,/不应输出的配置|隔离测试/)
    if(error){
      assert.ok(result.isError,text)
      assert.match(text,error)
      return
    }
    assert.ok(!result.isError,text)
    return JSON.parse(text)
  }
  return {call,save,load,book,other,dir}
}
test('插件拒绝越权、串书、过期版本、并发写和无效请求',t=>{
  const {call,save,load,dir,book}=fixture(t)
  const {revision}=call('novel_overview'),args={revision,op:'append',chapter:0,text:'他走了。'}
  const original=load()
  for(const share of [0,1,2]){
    const obj=structuredClone(original)
    obj.books[0].share=share
    save(obj)
    call('novel_write',args,share?/自主读写/:/授权/)
    call('novel_record',{revision,op:'notes',text:'不应成功'},share?/自主读写/:/授权/)
    call('novel_undo',{revision},share?/自主读写/:/授权/)
    if(share)assert.equal(call('novel_overview').revision,undefined)
    assert.deepEqual(load(),obj)
  }
  save({...original,active:'b'})
  call('novel_write',args,/版本/)
  save(original)
  dataDir.withWriter(dir,()=>call('novel_write',args,/正在保存/))
  call('novel_write',{...args,share:3},/不支持/)
  call('novel_write',{...args,date:'2025-02-30'},/无效/)
  call('novel_write',{...args,chapter:100},/章号/)
  call('novel_write',{...args,op:'replace',original:'不存在'},/不唯一/)
  assert.throws(()=>T.run(book,'novel_write',args),/未知工具/)
  assert.deepEqual(load(),original)
  assert.equal(call('novel_write',args).saved,true)
  call('novel_write',args,/版本/)
  const latest=load()
  latest.books[0].draft.body+='本地有更新'
  save(latest)
  const now=call('novel_overview')
  assert.equal(now.canUndo,false)
  call('novel_undo',{revision:now.revision},/无法安全撤回/)
  assert.deepEqual(load(),latest)
})
test('查稿、设置资料、改正文、记录合理变化、收录、重排、撤回均即时生效',t=>{
  const {call,load,book,other}=fixture(t)
  let {revision,scope}=call('novel_overview')
  assert.equal(scope,'自主读写')
  function write(tool,op,args={}){
    const out=call('novel_'+tool,{revision,...(op?{op}:{}),...args})
    assert.equal(out.saved,true)
    assert.notEqual(revision,out.revision)
    revision=out.revision
  }
  const review=call('novel_review')
  assert.equal(review.chapters,2)
  assert.equal(review.total,1)
  const issue=review.items[0].issue
  write('record','ignore',{chapter:2,issue})
  assert.equal(call('novel_review').total,0)
  write('record','restore',{chapter:2,issue})
  assert.equal(call('novel_review').total,1)
  write('record','event',{chapter:2,para:1,name:'林雨',key:'座位',value:'第二排靠窗',note:'老师换座'})
  assert.equal(call('novel_review').total,0)
  write('record','pin',{chapter:2,para:1})
  write('write','set',{chapter:2,text:'老师重新排座。\n林雨坐在第二排靠窗。'})
  assert.equal(call('novel_materials',{section:'events'}).items[0].para,2)
  assert.equal(call('novel_materials',{section:'pins'}).items[0].para,2)
  write('record','card',{name:'林雨',key:'学校',value:'一中',aliases:'小雨'})
  assert.ok(call('novel_state',{name:'小雨'}).confirmed.some(f=>f.value==='一中'))
  write('record','notes',{text:'新想法'})
  assert.equal(call('novel_materials',{section:'notes'}).text,'新想法')
  write('write','append',{chapter:0,text:'起风了。'})
  write('write','replace',{chapter:0,original:'起风了。',text:'风停了。'})
  assert.equal(call('novel_read',{chapter:0}).paragraphs[1].text,'风停了。')
  write('write','archive',{title:'第三章',date:'2026-11-01'})
  assert.equal(call('novel_read',{chapter:0}).total,0)
  assert.equal(call('novel_read',{chapter:3}).title,'第三章')
  write('write','create',{title:'第四章',text:'学校的钟响了。'})
  write('write','move',{chapter:4,to:3})
  assert.equal(call('novel_read',{chapter:3}).title,'第四章')
  write('undo');write('undo');write('undo')
  const data=load()
  assert.equal(data.books[0].chapters.length,book.chapters.length)
  assert.equal(data.books[0].draft.body,'放学了。\n风停了。')
  assert.deepEqual(data.books[1],other)
  assert.equal(data.apiProfiles[0].id,'不应输出的配置')
})
