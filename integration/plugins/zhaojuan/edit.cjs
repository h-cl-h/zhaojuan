'use strict'
// These tools run only in the local MCP process. Pasted JSON cannot invoke them.
const {createHash,randomUUID}=require('node:crypto')
const T=require('./assistant.js'),L=require('./core.js')
const str=(description,maxLength=200)=>({type:'string',description,minLength:1,maxLength})
const num=(description,minimum=1)=>({type:'integer',description,minimum,maximum:1000000})
const choice=(description,...values)=>({type:'string',description,enum:values,maxLength:64})
const chapter=num('章号，0 为当前草稿',0)
const revision=str('novel_overview 或上次写入返回的 revision，作品有更新时重新读取',64)
const text=str('正文或便签原文',100000)
const {name,key,value,kind,note,para,date}=T.definitions.find(t=>t.name==='novel_propose').inputSchema.properties
function tool(name,description,properties,required,write=true){
  return {name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
    annotations:{readOnlyHint:!write,destructiveHint:write,idempotentHint:!write,openWorldHint:false}}
}
const definitions=[
  tool('novel_materials','分页查看设定集、时间线、便签、计划或钉住的段落。事件可按章号筛选。',{
    section:choice('资料类型','cards','events','notes','plan','pins'),chapter,start:num('从第几条或第几个字符开始')
  },['section'],false),
  tool('novel_write','自主读写时直接保存。append 在章末另起段，replace 仅替换唯一匹配的原文，set 写全文，metadata 改标题或日期，create 追加新章，archive 收录草稿，move 调整章序。除 create、archive 外需指定 chapter。',{
    revision,op:choice('操作','append','replace','set','metadata','create','archive','move'),chapter,text,
    original:str('replace 必须传入完整且唯一的原文',100000),title:str('章节标题',160),date,to:num('移动到第几章')
  },['revision','op']),
  tool('novel_record','自主读写时直接保存资料。card 按 name、key 更新设定，event 在 chapter、para 记录变化，notes / plan 用 text 更新，pin / unpin 指定章节和段号，ignore / restore 用核对结果的 issue 标记单处差异。',{
    revision,op:choice('操作','card','event','notes','plan','pin','unpin','ignore','restore','removeEvent','removeCard'),
    chapter,para,name,key,value,kind,note,text,aliases:str('逗号分隔的别名',250),id:str('移除时指定 materials 返回的记录 id',80),issue:str('核对结果中的 issue',64)
  },['revision','op']),
  tool('novel_undo','撤回当前作品最近一次插件修改，若作者另行编辑了相关内容则拒绝撤回。',{revision},['revision'])
]
function version(b){
  return createHash('sha256').update(JSON.stringify(b)).digest('hex')
}
function pick(b,n){
  const c=n===0?b.draft:b.chapters[n-1]
  if(!c)throw Error('请指定有效章号，草稿为 0。')
  return c
}
function materials(b,{section,chapter,start=1}){
  let rows
  if(section==='notes'||section==='plan'){
    const body=b[section]||''
    return {total:body.length,text:body.slice(start-1,start+3999)}
  }
  if(section==='cards')rows=b.cards.map(({id,name,key,value,kind,aliases})=>({id,name,key,value,kind,aliases}))
  if(section==='events'){
    const list=chapter==null?[b.draft,...b.chapters]:[pick(b,chapter)]
    rows=list.flatMap((c,i)=>(c.changes||[]).map(({id,name,key,value,kind,para,note})=>
      ({chapter:chapter??i,title:c.title,date:c.date,id,name,key,value,kind,para,note})))
  }
  if(section==='pins'){
    const pins=new Set(b.pins)
    rows=b.chapters.flatMap((c,i)=>L.paragraphs(c).filter(r=>pins.has(L.rowID(r))).map(r=>({chapter:i+1,para:r.no,text:r.text.slice(0,600)})))
  }
  return {total:rows.length,items:rows.slice(start-1,start+11)}
}
function opFields(a,required,optional=[]){
  for(const k of required)if(!Object.hasOwn(a,k))throw Error('缺少参数 '+k)
  const allowed=new Set(['op','revision',...required,...optional])
  for(const k of Object.keys(a))if(!allowed.has(k))throw Error('此操作不支持参数 '+k)
}
function edit(b,a,watch){
  const meta=['title','date'],n=a.chapter
  const setMeta=c=>{
    if(a.title)c.title=a.title.trim()
    if(a.date)c.date=a.date
  }
  if(a.op==='create'||a.op==='archive'){
    opFields(a,a.op==='create'?['title','text']:[],meta)
    const c=a.op==='create'?{body:L.clean(a.text),ignored:[]}:b.draft
    if(!c.body.trim())throw Error('草稿为空，无法收录。')
    watch(b.chapters.length+1)
    if(a.op==='archive'){
      watch(0)
      b.draft={id:'draft',title:'',body:'',ignored:[]}
    }
    setMeta(c)
    c.id=randomUUID()
    c.title ||= '第'+(b.chapters.length+1)+'章'
    b.chapters.push(c)
    return (a.op==='create'?'新增':'收录')+'第 '+b.chapters.length+' 章'
  }
  const c=pick(b,n)
  if(a.op==='move'){
    opFields(a,['chapter','to'])
    if(!n||a.to>b.chapters.length)throw Error('请提供前文中的有效章号。')
    watch('order')
    b.chapters.splice(n-1,1)
    b.chapters.splice(a.to-1,0,c)
    return '移动第 '+n+' 章到第 '+a.to+' 章'
  }
  const label=n?'第 '+n+' 章':'草稿'
  watch(n)
  if(a.op==='metadata'){
    opFields(a,['chapter'],meta)
    if(!a.title&&!a.date)throw Error('请提供标题或故事日期。')
    setMeta(c)
    return '更新'+label+'信息'
  }
  opFields(a,['chapter','text',...(a.op==='replace'?['original']:[])],meta)
  const text=L.clean(a.text)
  let next=text
  if(a.op==='append')next=c.body+(c.body.trim()&&!c.body.endsWith('\n')?'\n':'')+text
  if(a.op==='replace'){
    const original=L.clean(a.original),at=c.body.indexOf(original)
    if(at<0||at!==c.body.lastIndexOf(original))throw Error('原文不存在或不唯一，请重新读取并提供更长的原文。')
    next=c.body.slice(0,at)+text+c.body.slice(at+original.length)
  }
  // A paragraph insertion must not silently move a confirmed event to a different scene.
  const before=L.paragraphs(c),after=L.paragraphs({...c,body:next})
  const mapRow=row=>{
    if(!row)return
    if(before.length===after.length||a.op==='append')return after[row.no-1]
    const hits=after.filter(r=>r.text===row.text)
    if(hits.length===1)return hits[0]
  }
  for(const e of c.changes||[]){
    const row=mapRow(before[e.para-1])
    if(!row)throw Error('无法定位第 '+e.para+' 段的时间线变化，请先核对事件或分段修改。')
    e.para=row.no
  }
  if(n&&b.pins.some(id=>id.startsWith(c.id+':'))){
    const rows=new Map(before.map(r=>[L.rowID(r),r]))
    watch('pins')
    b.pins=b.pins.map(id=>{
      if(!rows.has(id))return id
      const row=mapRow(rows.get(id))
      if(!row)throw Error('无法定位已钉住的原文，请先取消该图钉或分段修改。')
      return L.rowID(row)
    })
  }
  c.body=next
  setMeta(c)
  return (a.op==='append'?'续写':'修改')+label
}
function record(b,a,watch){
  const n=a.chapter
  if(a.op==='notes'||a.op==='plan'){
    opFields(a,['text'])
    watch(a.op)
    b[a.op]=L.clean(a.text)
    return a.op==='notes'?'更新灵感便签':'更新写作计划'
  }
  if(a.op==='card'){
    opFields(a,['name','key','value'],['kind','aliases'])
    const {name,key,value}=L.eventOf(a)
    const found=b.cards.find(f=>f.name===name&&f.key===key)
    const aliases=a.aliases?[...new Set(a.aliases.split(/[,，、\n]+/).map(t=>t.trim()).filter(t=>t&&t!==name))]:b.cards.find(f=>f.name===name)?.aliases||[]
    if(b.cards.some(f=>f.name!==name&&[f.name,...f.aliases].some(t=>[name,...aliases].includes(t))))throw Error('名称或别名与其他对象重复。')
    watch('cards')
    const card={name,key,value,aliases,kind:a.kind||found?.kind||L.category(key)}
    if(found)Object.assign(found,card)
    else b.cards.push({id:randomUUID(),...card})
    for(const f of b.cards)if(f.name===name)f.aliases=aliases
    return '更新设定 · '+name+' · '+key
  }
  if(a.op==='removeCard'||a.op==='removeEvent'){
    const card=a.op==='removeCard'
    opFields(a,card?['id']:['chapter','id'])
    const list=card?b.cards:pick(b,n).changes
    const index=list?.findIndex(f=>f.id===a.id)??-1
    if(index<0)throw Error('未找到指定记录。')
    watch(card?'cards':n)
    list.splice(index,1)
    return card?'移除设定':'移除时间线变化'
  }
  const c=pick(b,n)
  if(a.op==='ignore'||a.op==='restore'){
    opFields(a,['chapter','issue'])
    const db=L.build(n?b.chapters.slice(0,n-1):b.chapters,b.cards,c.date)
    if(!L.check(c.body,db,c).conflicts.some(x=>x.id===a.issue))throw Error('未找到对应疑点，请重新核对。')
    watch(n)
    c.ignored=c.ignored.filter(id=>id!==a.issue)
    if(a.op==='ignore')c.ignored.push(a.issue)
    return a.op==='ignore'?'忽略一处疑点':'恢复一处疑点'
  }
  const row=L.paragraphs(c)[a.para-1]
  if(!row)throw Error('请指定有效段号。')
  if(a.op==='event'){
    opFields(a,['chapter','para','name','key','value'],['kind','note'])
    watch(n)
    const e=L.eventOf(a)
    c.changes=(c.changes||[]).filter(f=>f.name!==e.name||f.key!==e.key||f.para!==e.para)
    c.changes.push(e)
    c.changes.sort((a,b)=>a.para-b.para)
    return '记录变化 · '+e.name+' · '+e.key
  }
  opFields(a,['chapter','para'])
  if(!n)throw Error('仅可钉住前文段落。')
  watch('pins')
  const id=L.rowID(row)
  b.pins=b.pins.filter(v=>v!==id)
  if(a.op==='pin')b.pins.push(id)
  return a.op==='pin'?'钉住原文':'取消图钉'
}
function apply(b,tool,a){
  if(b.share!==3)throw Error('此作品未开启自主读写，无法直接修改。')
  T.validate(tool.inputSchema,a)
  if(version(b)!==a.revision)throw Error('作品或版本已变化。请重新查看 novel_overview，确认作品并重读相关内容后再修改。')
  if(tool.name==='novel_undo')return T.undo(b)
  const parts=[]
  const watch=target=>parts.push({target,before:structuredClone(T.readTarget(b,target))})
  const label=(tool.name==='novel_write'?edit:record)(b,a,watch)
  for(const p of parts)p.after=T.fingerprint(T.readTarget(b,p.target))
  if(parts.every(p=>p.after===T.fingerprint(p.before)))throw Error('内容没有变化。')
  b.pluginStamp=randomUUID()
  const entry={label,when:Date.now(),parts}
  const history=[entry,...(b.pluginEdits||[]).slice(0,9)]
  let size=0
  b.pluginEdits=history.filter((item,i)=>{
    size+=JSON.stringify(item).length
    return i===0||size<=2000000
  })
  return label
}
module.exports={definitions,version,apply,materials}
