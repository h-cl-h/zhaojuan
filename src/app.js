'use strict'
const $=s=>document.querySelector(s), L=Lens
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
  home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  magic:'M10 3q0 8-8 9 8 0 8 9 0-9 8-9-8-1-8-9zM19 2v6m-3-3h6m-2 11v5m-3-2.5h6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  check:'M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M9 3v3h6V3H9M8 13l3 3 10-10',
  files:'M7 2h10l4 4v12H7zM16 2v5h5M3 6v16h14M11 11h6m-6 3h4',
  cards:'M4 3h16v18H4zM8 3v18m4-13h4m-4 5h4',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0zm-2 5.5 5 5',
  pack:'M12 3 2 8l10 5 10-5-10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
  plus:'M12 5v14M5 12h14',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',arrow:'M4 12h16m-6-6 6 6-6 6',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',download:'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
  backup:'M3 7h18V3H3zM5 7v14h14V7m-9 5h4',file:'M5 2v20h14V8l-6-6H5zM13 2v6h6M9 13h6m-6 4h5',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1',
  close:'M6 6l12 12M6 18 18 6',alert:'M12 3Q11 3 10 5L2 19q0 2 2 2h16q2 0 2-2L14 5q-1-2-2-2zm0 6v5m0 3v.2',
  tick:'M4 12l5 5L20 6',more:'M5 12h.1m7 0h.1m7 0h.1',edit:'M15 5l4 4M4 20l5-1L21 7l-4-4L5 15z',
  del:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  copy:'M8 8h13v13H8zM4 16H3V3h13v1',pin:'M15 3l6 6-3 1-5 5-1 5-8-8 5-1 5-5zM4 20l4-4',
  menu:'M3 6h18M3 12h18M3 18h18',undo:'M3 5v6h6M3 11a9 9 0 1 1 2 7',go:'M5 19 19 5M7 5h12v12',
  locate:'M2 12h5m10 0h5M12 2v5m0 10v5m8-10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 12v.1',
  archive:'M3 7h18V3H3zM5 7v14h14V7m-7 3v7m-3-3 3 3 3-3'
}
const icon=(k,z=17)=>k?'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+z+'" height="'+z+'" fill="none" stroke="currentColor" stroke-width="'+(k==='more'?4:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>':''
const logo='<svg viewBox="0 0 44 44" width="43" height="43"><rect width="44" height="44" rx="12" fill="#225d4c"/><circle fill="#efbf7d" cx="22" cy="13.5" r="4.6"/><g fill="none" stroke="#fffef0" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M9 16q8 0 13 7 5-7 13-7v13q-8 0-13 5-5-5-13-5zM22 23v11"/><path d="M13 21q3 0 6 4m6 0q3-4 6-4"/></g></svg>'
const btn=(action,label,ico='',cls='secondary',data='',hint='',z=16)=>`<button type="button" class="${cls}" data-act="${action}" data-v="${esc(data)}" ${hint?'title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':''}>${icon(ico,z)}${label}</button>`
const ib=(a,i,t,d='')=>btn(a,'',i,'icon',d,t,17)
const empty=(i,title,desc,action='')=>`<div class="empty"><div class="symbol">${icon(i,24)}</div><strong>${title}</strong><p>${desc}</p>${action}</div>`
const input=(id,label,placeholder='',value='',limit=100)=>`<label class="form">${label}<input id="${id}" maxlength="${limit}" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`
const searchbox=(id,ph,v='')=>`<div class="search">${icon('search')}<input type="search" id="${id}" placeholder="${ph}" aria-label="${ph}" value="${esc(v)}"></div>`
const tab=(action,id,label,n,active,extra='')=>btn(action,label+(n==null?'':'<span class="num">'+n+'</span>'),'','tab '+extra+(active===id?' active':''),id)
const format=n=>n.toLocaleString('zh-CN')
const blankDraft=()=>({id:'draft',title:'',body:'',ignored:[]})
const project=(name,demo=false)=>({id:L.uid(),name,demo,chapters:[],cards:[],draft:blankDraft(),pins:[],plan:'',limit:2000})
function demoBook(){
  const b=project('潮汐来信',true)
  b.notes='船票背面缺的最后一个字，和守塔人有关。\n\n这一章先别拆信，让脚步声打断他们。'
  const chapters=[
    ['第一章　海风转向','九月的第一个清晨，白塔镇的雾一直漫到校门口。\n沈知夏今年十六岁，第一次穿上临海中学的校服。\n沈知夏坐在第三排靠窗。推开那扇绿色的木窗，就能看见海岬上的白塔。\n她从书包里掏出一张褪色的船票，悄悄夹进了新课本。'],
    ['第二章　旧邮局','白塔镇只有一家邮局，木门上挂着歪斜的铜铃。\n林屿的父亲是一名船长，常年跑远洋。每到一个陌生的港口，他都会给儿子寄一张明信片。\n林屿把最后一张明信片翻过来，邮戳上印着三年前的日期。'],
    ['第三章　玻璃瓶里的夏天','沈知夏的同桌是林屿。两个人第一次说话，是为了借一支铅笔。\n午后，他们沿着防波堤走到灯塔脚下。沙滩上躺着一只玻璃瓶，瓶口封了蜡。\n信纸上只有一行字：等潮水退去，到旧邮局来。'],
    ['第四章　灯塔守夜人','守塔的阿婆记得每一艘归港的船，却不肯提那场大雾。\n林屿把船票举到灯下，背面竟有一行浅浅的铅笔字。\n“看清楚了吗？”沈知夏问。\n“还差最后一个字。”'],
    ['第五章　没有邮戳的信','一整夜，雨点敲着铁皮屋顶，像有人在门外发电报。\n沈知夏的生日是六月十二日。可是寄到她手中的生日贺卡，却落款在了深秋。\n天亮前，林屿发来一条消息：“等我，先别拆第二封信。”']
  ]
  b.chapters=chapters.map(([title,body])=>({id:L.uid(),title,body,ignored:[]}))
  b.cards=[['沈知夏','学校','临海中学',['知夏']],['林屿','年龄','十七岁',[]],['旧邮局','颜色','灰蓝色',[]],['白塔镇','设定','临海的小镇，入秋以后常有浓雾。',[]],['船票','伏笔','背面的铅笔字还差最后一个字没有认出来。',[]]].map(([name,key,value,aliases])=>({id:L.uid(),name,key,value,aliases}))
  b.draft.title='第六章　迟到的回信'
  b.draft.body='雨停了。窗外的海面铺开一层薄金，远处的灯塔在晨雾里忽明忽暗。\n\n沈知夏坐在第二排靠窗，手指沿着信封的折痕慢慢滑过。窗台上还积着昨夜的雨水。\n\n“你怎么知道这封信是给我的？”她问。\n\n林屿没有回答。他从书包里摸出那张旧船票，轻轻压在信封上。\n\n林屿的父亲是一名医生，每次离开白塔镇，都会给他留下一张明信片。只有这一次，信封上什么也没写。\n\n沈知夏的生日是七月十二日。她记得很清楚，那天也是这样一个雨后的清晨。\n\n走廊尽头传来脚步声。两人对视了一眼，谁也没有伸手去拆那封信。'
  return b
}
let library,b,view='editor',chapter='draft',idx,allIndex,analysis,reportTab='issues',references=[],font=17,cardMode='manual',query='',importList=[],timer,dirty=false,failed=false,locked=false,noticeTimer,undoInfo,saveChain=Promise.resolve(),revision=0,needsConfirmation=false
const active=()=>b.chapters.find(c=>c.id===chapter)||b.draft
const chaptersBefore=()=>chapter==='draft'?b.chapters:b.chapters.slice(0,b.chapters.indexOf(active()))
const all=()=>allIndex ||= L.build(b.chapters,b.cards)
function updateSubtitle(){
  $('#subtitle').textContent='前文 '+chaptersBefore().length+' 章 · '+b.cards.length+' 条已确认设定'
}
const invalidate=()=>{idx=allIndex=null;analysis=null;updateSubtitle()}
const notify=(msg)=>{clearTimeout(noticeTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');noticeTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200)}
const showError=e=>{
  const msg=e.message||String(e)
  if($('#dialog').open&&$('#modalError'))$('#modalError').textContent=msg
  else notify(msg)
}
function status(){
  const s=failed?'保存失败，请立即备份':dirty?'正在保存':Files.desktop?'已保存到本机':'已保存到浏览器'
  if($('#homeStatus')){
    const text=failed||dirty?s:Files.desktop?'书稿保存在本机':'书稿保存在当前浏览器'
    const access=Files.desktop&&b?.share?' · 插件'+(b.share===3?'自主读写':b.share===2?'可投递':'只读'):''
    $('#homeStatus').innerHTML=icon(failed?'alert':'lock',14)+text+access
  }
  if($('#saveState'))$('#saveState').innerHTML=icon(failed?'alert':dirty?'more':'tick',14)+s
  if($('#local'))$('#local').innerHTML=icon(failed?'alert':'lock',13)+(failed?s:Files.hosted?(library&&isCloud()?'浏览器存储 · API 按需调用':'书稿仅存此浏览器'):Files.desktop&&b?.share?'插件访问 · '+(b.share===3?'自主读写':b.share===2?'可投递':'只读'):library&&isCloud()?'本机存储 · API 按需调用':'本机存储 · 离线运行')
}
function save(contentChanged=true){
  if(locked)return
  if(contentChanged)needsConfirmation=true
  revision++;dirty=true;status()
  clearTimeout(timer)
  timer=setTimeout(flush,300)
}
// Only merge an external plugin edit if all locally changed fields are disjoint.
// A conflicting chapter or another window's unrelated library update keeps the stale-save guard.
function mergePlugin(update){
  const base=update.before(),remote=update.data
  if(!base||!remote||base.active!==remote.active)return false
  const i=base.books.findIndex(book=>book.id===base.active)
  const before=base.books[i],after=remote.books[i],local=library.books.find(book=>book.id===base.active)
  if(!local||before?.share!==3||after?.id!==local.id||before.pluginStamp===after.pluginStamp)return false
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  base.books[i]=after
  if(!same(base,remote))return false
  const fields=Object.keys(after).filter(k=>!same(before[k],after[k]))
  for(const key of fields){
    if(!same(before[key],local[key])&&!same(local[key],after[key]))return false
  }
  for(const key of fields)local[key]=after[key]
  update.accept()
  if(local===b)redrawBook()
  return true
}
async function persistLibrary(){
  for(let retry=0;;retry++){
    try{return await Files.save(library)}
    catch(error){
      if(!Files.desktop||retry>=3)throw error
      if(String(error).includes('书库正在保存')){
        await new Promise(done=>setTimeout(done,120))
        continue
      }
      if(!String(error).includes('另一窗口')&&!String(error).includes('另一个窗口'))throw error
      const update=await Files.changes()
      if(!update||!mergePlugin(update))throw error
    }
  }
}
function flush(){
  clearTimeout(timer)
  if(!dirty||locked)return saveChain
  const rev=revision
  saveChain=saveChain.then(persistLibrary).then(()=>{
    if(rev===revision){dirty=failed=false;status()}
    return true
   }).catch(err=>{failed=true;status();notify(err?.message||'本机保存失败，请用「备份」导出当前作品。');return false})
  return saveChain
}
window.safeClose=async()=>{
  if(settingsWrite)try{await settingsWrite}catch{return false}
  if(locked||!b||!library)return false
  if(dirty&&!await flush())return false
  if(dirty||failed||settingsWrite)return false
  needsConfirmation=false
  return true
}
async function saveNow(){
  const button=$('#saveNow')
  if(!button||button.disabled)return
  button.disabled=true
  try{
    if(await window.safeClose())notify(Files.desktop?'作品已保存到本机':'作品已保存到当前浏览器')
    else if(!failed)notify('还有更改未保存，请稍后再试。')
  }finally{button.disabled=false}
}
window.addEventListener('pagehide',flush)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
// Browsers provide their own leave dialog. Keep it armed after autosave until explicit confirmation.
if(!Files.mac)window.addEventListener('beforeunload',e=>{
  if(!needsConfirmation&&!dirty&&!failed&&!settingsWrite)return
  flush()
  e.preventDefault()
  e.returnValue=''
})
function modal(title,body,footer='',focus=''){
  const d=$('#dialog')
  d.innerHTML=`<div class="titlebar"><h2>${esc(title)}</h2>${ib('close','close','关闭')}</div><div class="stack dialogbody">${body}</div><div id="modalError" role="alert"></div>${footer?'<div class="foot">'+footer+'</div>':''}`
  if(!d.open)d.showModal()
  d.scrollTop=0
  if(focus)$(focus)?.focus()
}
const closeModal=()=>{const d=$('#dialog');d.close();d.replaceChildren()}
const submit=(act,text,v='')=>btn('close','取消','','ghost')+btn(act,text,'','primary',v)
const header=(...args)=>Desk.header(...args)
function sidebar(){
  const scroll=$('.chapters')?.scrollTop||0
  $('#side').innerHTML=`<div class="brand">${logo}<div><b>照卷</b><small>小说写作助手</small></div></div>
  <button class="project" data-act="projects">${icon('book',18)}<span class="clip grow">${esc(b.name)}</span>${b.demo?'<span class="badge">示例</span>':''}${icon('down',15)}</button>
  <nav>${[['editor','正文写作','edit'],['compose','AI 写作','magic'],['review','全书核对','files'],['cards','设定集','cards'],['timeline','时间线','time'],['search','检索前文','search'],['pack','续写资料','pack'],['ai','协作与提案','inbox']].map(([id,title,i])=>btn('view',title,i,'nav '+(view===id&&(id!=='editor'||chapter==='draft')?'active':''),id,'',18)).join('')}${Files.hosted?`<a class="nav downloadNav" href="/downloads" target="_blank" rel="noopener">${icon('download',18)}插件与下载${icon('go',13)}</a>`:''}</nav>
  <div class="between dir"><span>前文章节 · ${b.chapters.length}</span>${btn('import','导入','upload','link','','导入前文',14)}</div>
  <div class="chapters">${b.chapters.map(c=>btn('chapter','<span class="clip">'+esc(c.title||'未命名章节')+'</span>','file','chapter '+(view==='editor'&&chapter===c.id?'active':''),c.id,c.title,15)).join('')||'<p class="muted">导入已有章节，或将核对好的新稿收录到这里。</p>'}</div>
  <div class="bottom">${btn('new','新建作品','plus')}<div class="row">${btn('backup','备份','backup','ghost')}${btn('help','帮助','help','ghost')}</div><div class="row local" id="local"></div></div>`
  $('.chapters').scrollTop=scroll
  status()
}
const toolViews={review:reviewPage,cards,search:searchPage,pack:packPage,timeline:timelinePage,ai:aiPage}
function go(next='editor',cid='draft'){
  Desk.closeDrawer();closeModal()
  StartPage.hide()
  Desk.changeBook()
  view=next
  if(view==='editor'){
    chapter=cid
    StartPage.remember()
    idx=null;analysis=null;reportTab='issues';undoInfo=null
    sidebar();editor();Desk.editPage()
  }else{
    toolViews[view]()
  }
}
function editor(){
  updateSubtitle()
  const c=active(),draft=chapter==='draft'
  $('#actions').innerHTML=btn('restoreDesk','<span>恢复默认窗口</span>','reset','ghost','','恢复默认窗口')+btn('models','模型设置','sliders','secondary mobileHide')+btn('showWin','AI 写作','magic','secondary','compose')+btn('check','开始核对 <kbd>⌘ ↵</kbd>','check','primary','','核对当前正文（⌘ / Ctrl + 回车）',18)
  Desk.box('editor').querySelector('.winExtra').innerHTML=`<div class="row grow"><span class="pill">${draft?'草稿':'前文'}</span><input id="title" maxlength="160" placeholder="输入章节标题" aria-label="章节标题"></div>
    <div class="tools">${btn('sceneDate',esc(c.date||'故事日期'),'time','ghost storyDate','','设置本章故事日期',14)}<button id="font" class="icon" data-act="font" title="调整正文字号" aria-label="调整正文字号">Aa</button>${draft?ib('readDraft','upload','从文件载入新稿'):ib('chapterEdit','more','管理本章')}</div>`
  Desk.content('editor').innerHTML=`<div class="editorArea"><div id="mirror" aria-hidden="true"></div><textarea id="draft" aria-label="小说正文" spellcheck="false" placeholder="在这里开始写作，或粘贴已有的文稿。"></textarea></div>
    <div class="foot"><div class="meta"><span id="count"></span><span class="dot">·</span><span id="saveState" class="meta"></span></div>
      <div class="row">${ib('showWin','note','灵感便签','notes')}${draft?btn('archive','收录为前文','archive','link'):btn('toDraft','返回草稿','edit','link')}</div></div>`
  Desk.box('report').querySelector('.winExtra').innerHTML='<div id="tabs" class="tabs"></div>'
  Desk.content('report').innerHTML='<div id="results" class="scroller"></div>'
  $('#title').value=c.title
  $('#draft').value=c.body
  $('#title').oninput=e=>{c.title=e.target.value;if(!draft)allIndex=null;sidebar();save()}
  $('#draft').onscroll=sync
  $('#draft').oninput=()=>{undoInfo=null;edited()}
  Cowrite.mount();wordcount();status()
  if(c.body.trim())run()
  else showReport()
}
const wordcount=()=>$('#count').textContent=format(L.count(active().body))+' 字'
function edited(){
  const c=active()
  c.body=$('#draft').value
  if(chapter!=='draft')allIndex=null
  if(analysis){analysis=null;reportTab='issues';showReport()}
  wordcount();Cowrite.contextLabel();save()
}
function sync(){if($('#mirror'))$('#mirror').scrollTop=$('#draft').scrollTop}
function run(){
  const text=active().body
  if(!text.trim()){analysis=null;showReport();return}
  idx ||= chapter==='draft'&&!active().date?all():L.build(chaptersBefore(),b.cards,active().date)
  analysis=L.check(text,idx,active())
  references=L.related(text,idx)
  reportTab='issues';showReport()
}
function marked(t,values){
  const terms=[...new Set(values.filter(Boolean))].sort((a,b)=>b.length-a.length)
  if(!terms.length)return esc(t)
  const re=new RegExp('('+terms.map(L.escapeRe).join('|')+')','ig')
  return t.split(re).map((s,i)=>i%2?'<mark>'+esc(s)+'</mark>':esc(s)).join('')
}
function showReport(){
  const body=active().body,ignore=active().ignored,issues=analysis?.conflicts||[]
  const open=issues.filter(x=>!ignore.includes(x.id)),ignored=issues.filter(x=>ignore.includes(x.id))
  $('#tabs').innerHTML=tab('tab','issues','待核对',analysis?open.length:null,reportTab,'warn')+tab('tab','related','相关前文',analysis?references.length:null,reportTab)+tab('tab','ignored','已忽略',analysis?ignored.length:null,reportTab)
  let pos=0,mirror=''
  for(const x of open){
    if(x.now.start<pos)continue
    mirror+=esc(body.slice(pos,x.now.start))+'<mark>'+esc(x.now.value)+'</mark>'
    pos=x.now.end
  }
  $('#mirror').innerHTML=open.length?mirror+esc(body.slice(pos))+'\n':''
  sync()
  const r=$('#results')
  if(!analysis){
    r.innerHTML=!b.chapters.length&&!b.cards.length?empty('book','先让照卷读一读你的故事','导入前文章节或添加已确认的设定，核对时就有了可以参照的依据。',btn('import','导入前文','upload')+btn('newCard','添加设定','plus','link')):
      empty('check',body.trim()?'正文有更新':'等待新稿',body.trim()?'重新核对，查看当前稿件的疑点与相关原文。':'粘贴或输入正文后，点击「开始核对」。',body.trim()?btn('check','重新核对','check'):'')
    return
  }
  const list=reportTab==='ignored'?ignored:open
  let content=''
  if(undoInfo)content+='<div class="between subtle">已采用前文写法'+btn('undo','撤销','undo','link')+'</div>'
  if(reportTab==='related'){
    content+=references.map((p,i)=>quote(p,i)).join('')||empty('search','没有匹配的前文','可以到「检索前文」用人物、物品或地点查找。',btn('view','检索前文','search','link','search'))
  }else if(list.length){
    content+=list.map(x=>{
      const f=x.now,old=x.old,id=x.id
      const source=old.event?'已确认变化 · '+old.row.title:old.row?old.row.title+' · 第'+old.row.no+'段':'设定集 · '+old.name
      return `<article class="issue ${x.hint?.type==='likely'?'likely':''}"><div class="between topline"><h3 class="row">${icon(x.hint?.type==='likely'?'time':'alert',16)}<span class="clip">${esc(f.name)} · ${esc(f.key)}</span></h3>
      ${btn('ignore',reportTab==='ignored'?'恢复提示':'忽略','','ghost',id)}</div>
      <div class="compare"><span class="label">本稿</span><b class="newval">${esc(f.value)}</b><span class="label">${old.event?'变化记录':old.row?(old.row.cid==='@'?'本章前段':'前文'):'设定'}</span><b class="oldval">${esc(old.value)}</b></div>
      ${hintBar(x)}
      ${x.via?btn('via','另见 '+esc(x.via.row.title)+' · 第'+x.via.row.no+'段','book','source',id,'查看另一处依据',14):''}
      <div class="between origin">${btn('source','<span class="clip">'+esc(source)+'</span>','book','source',id,'查看依据',14)}
      ${btn('locate','定位','','link',id)}${reportTab==='ignored'||x.inferred?'':btn('fix',old.event?'采用记录':old.row?'采用前文':'采用设定','','link',id)}</div></article>`
    }).join('')
    content+='<div class="footnote">年龄变化、转述或回忆也可能造成差异，请结合原文判断。</div>'
  }else if(reportTab==='ignored')content=empty('tick','还没有忽略的疑点','忽略仅针对本次出现的内容，可在这里恢复。')
  else{
    const n=analysis.facts.length
    content+=empty('check',n?'未发现其他明确差异':'尚未识别到可比对的属性','识别到 '+n+' 处属性描述。规则可能遗漏隐含信息、时间变化和复杂关系，请继续查看相关前文。',btn('tab','查看相关前文','book','link','related'))
  }
  r.innerHTML='<div class="cards">'+content+'</div>'
  r.scrollTop=0
}
function locate(f){
  Desk.raise('editor')
  const el=$('#draft'),full=el.value
  el.focus()
  el.setSelectionRange(f.start,f.end)
  const temp=$('#mirror').cloneNode(false)
  temp.style.cssText='height:auto;bottom:auto;visibility:hidden;overflow:hidden;padding-bottom:0'
  temp.textContent=full.slice(0,f.end)
  el.parentNode.append(temp)
  el.scrollTop=Math.max(0,temp.offsetHeight-el.clientHeight*.43)
  temp.remove();sync()
}
function quote(p,i){
  const pin=b.pins.includes(L.rowID(p)),text=p.text
  let snip=text
  if(text.length>215){
    const found=p.hits.map(v=>text.toLowerCase().indexOf(v.toLowerCase())).filter(n=>n>=0)
    const from=Math.max(0,Math.min(...found,160)-55)
    snip=(from?'…':'')+text.slice(from,from+200)+(text.length>from+200?'…':'')
  }
  return `<article class="quote"><div class="between">${btn('passage','<span class="clip">'+esc(p.title)+' · 第'+p.no+'段</span>','book','link source',i)}${btn('pin','','pin','icon '+(pin?'pinned':''),i,pin?'移出续写资料':'加入续写资料')}</div><p>${marked(snip,p.hits)}</p><div class="between"><span class="muted">${pin?'已加入续写资料':''}</span>${btn('passage','查看上下文','go','link',i,'',13)}</div></article>`
}
function evidence(f,row,width){
  const r=L.focusRange(f,row,width)
  return r?esc(r.before)+'<mark>'+esc(r.value)+'</mark>'+esc(r.after):''
}
function showPassage(row,hits=[],focus){
  const exact=focus&&evidence(focus,row,row.text.length)
  if(row.cid==='@'){closeModal();locate(exact?focus:{start:row.start,end:row.start+row.text.length});return}
  const c=b.chapters.find(c=>c.id===row.cid)
  if(!c)throw Error('章节已变更，请重新查询。')
  const lines=L.paragraphs(c)
  modal(c.title+' · 第'+row.no+'段',
    (lines[row.no-2]?'<div class="neighbor">'+esc(lines[row.no-2].text)+'</div>':'')+'<div class="passage">'+(exact||marked(row.text,hits))+'</div>'+(lines[row.no]?'<div class="neighbor">'+esc(lines[row.no].text)+'</div>':''),
    btn('close','返回','','ghost')+btn('jump','打开本章','file','primary',c.id+','+(exact?focus.start:row.start)+','+(exact?focus.value.length:row.text.length)))
  if(exact)$('#dialog .passage mark')?.scrollIntoView({block:'center'})
}


function reviewPage(query=''){
  const {items:list,draft,attributes}=NovelTools.scan(b)
  const count=b.chapters.length+(draft?1:0)
  const scope=b.chapters.length+' 章'+(draft?'和当前草稿':'')
  const affected=new Set(list.map(x=>x.cid))
  header('全书核对','按章节顺序离线核对',btn('import','导入前文','upload')+btn('reviewAll','一键核对所有章节','check','primary'))
  Desk.content('review').innerHTML=`<div class="panel"><div class="row bar"><strong>待核对 ${list.length} 处 · 涉及 ${affected.size} 章</strong>${searchbox('reviewQuery','筛选章名、人物、属性或细节')}</div>
    <div class="scroller wide stack"><div class="subtle">已离线核对 ${scope}，对照 ${b.cards.length} 条设定。已按故事日期和生效段落处理变化。点击「去核对」定位原文。</div>
    ${list.some(x=>x.detail)?'<div>'+btn('filterDetails','细节疑点 '+list.filter(x=>x.detail).length+' 处','search','link')+'</div>':''}
    <div id="reviewList" class="stack"></div></div></div>`
  let visible=200
  const draw=()=>{
    const q=$('#reviewQuery').value.toLowerCase().trim()
    const found=list.filter(x=>[x.title,x.now.name,x.now.key,x.now.value,x.old.value,x.inferred?'隐含疑点':'',x.detail?'细节':''].join(' ').toLowerCase().includes(q))
    $('#reviewList').innerHTML=found.slice(0,visible).map(x=>{
      const source=x.old.event?'已确认变化 · '+x.old.row.title:x.old.row?x.old.row.title+' · 第'+x.old.row.no+'段':'已确认设定'
      return `<article class="bookIssue"><div class="between"><h3 class="row">${icon('alert',16)}${esc(x.now.name)} · ${esc(x.now.key)}</h3>
        ${btn('reviewOpen','去核对','arrow','link',x.cid+','+x.id)}</div>
        ${x.hint?'<span class="muted">'+esc(x.hint.text)+'</span>':''}<div class="row wrap reviewDetail"><span>${esc(x.title)} · 第${x.row.no}段</span><b class="newval">${esc(x.now.value)}</b>
        <span class="dot">／</span><span>${esc(source)}</span><b class="oldval">${esc(x.old.value)}</b></div>
        ${x.detail?'<div class="reviewDetail">本句　'+evidence(x.now,x.row,42)+'<br>前文　'+evidence(x.old,x.old.row,42)+(x.via?'<br>另见　'+evidence(x.via,x.via.row,42):'')+'</div>':''}</article>`
    }).join('')+(found.length>visible?'<button type="button" id="moreReview" class="secondary">显示更多（剩余 '+(found.length-visible)+' 处）</button>':'')||
    empty('check',!count?'还没有正文':q?'没有匹配项':'暂未发现需要处理的差异',!count?'导入已有章节或写下草稿即可核对。':'共提取 '+attributes+' 处属性描述。复杂情节和时间线还需要你复查。',!count?btn('import','导入前文','upload'):'')
    if($('#moreReview'))$('#moreReview').onclick=()=>{visible+=200;draw()}
  }
  $('#reviewQuery').value=query
  $('#reviewQuery').oninput=()=>{visible=200;draw()}
  draw()
  return count?'已重新核对 '+scope+'，待核对 '+list.length+' 处':'请先导入章节或写下草稿'
}

let visibleCards=[],pinnedRows=[]
function cards(){
  header('设定集','确认人物、家庭关系、物品与故事规则',btn('newCard','添加设定','plus','primary'))
  Desk.content('cards').innerHTML=`<div class="panel"><div class="row bar"><div class="tabs" id="cardTabs"></div>${searchbox('filter','查找人物、别名或内容')}</div><div class="scroller wide stack"><div id="cardTip" class="subtle"></div><div id="factGrid"></div></div></div>`
  $('#filter').oninput=showCards
  showCards()
}
function showCards(){
  const found=all().history
  $('#cardTabs').innerHTML=tab('cardMode','manual','已确认',b.cards.length,cardMode)+tab('cardMode','auto','从前文提取',found.length,cardMode)
  $('#cardTip').textContent=cardMode==='manual'?'核对时优先使用已确认的设定。别名可帮助识别同一人物，剧情、伏笔和备注会用于整理续写资料。':'这些是规则从前文提取的候选信息，可能误认人物或描述。确认后将用于全书，随时间变化的属性可保留在原文中。'
  const q=$('#filter').value.trim().toLowerCase()
  visibleCards=(cardMode==='manual'?b.cards:found).filter(f=>[f.name,f.key,f.value,f.row?.title,...(f.aliases||[])].join(' ').toLowerCase().includes(q))
  const grid=$('#factGrid')
  grid.innerHTML=visibleCards.slice(0,300).map((f,i)=>{
    const same=b.cards.find(g=>g.name===f.name&&g.key===f.key)
    return `<article class="fact"><div class="row"><h3>${esc(f.name)}</h3><span class="pill">${esc(f.key)}</span><small>${esc(f.kind||L.category(f.key))}</small><div class="tools">${f.row?'':ib('editCard','edit','编辑设定',i)+ib('dropCard','del','删除设定',i)}</div></div>
    <p>${esc(f.value)}</p>${f.row?'<div class="between origin">'+btn('cardSource','<span class="clip">'+esc(f.row.title)+' · 第'+f.row.no+'段</span>','book','source',i)+(!same?btn('editCard','确认','plus','link',i):btn('editCard',same.value===f.value?'已确认':'比较设定','','link',i))+'</div>':f.aliases.length?'<div class="meta">别名　'+esc(f.aliases.join('、'))+'</div>':''}</article>`
  }).join('')||empty('cards',q?'没有匹配项':cardMode==='manual'?'添加第一条设定':'还没有提取结果',q?'试着换个关键词。':'例如「沈知夏 / 座位 / 第三排靠窗」。也可以手动记录线索与人物关系。',btn('newCard','添加设定','plus'))
  if(visibleCards.length>300)grid.insertAdjacentHTML('beforeend','<p class="muted">当前显示前 300 条，请输入关键词缩小范围。</p>')
}
function cardForm(f={}){
  const same=b.cards.find(g=>g.name===f.name&&g.key===f.key)
  const aliases=b.cards.find(g=>g.name===f.name)?.aliases||[]
  modal(same?'编辑设定':'添加设定',
    '<div class="row wrap">'+input('entity','人物或事物','例如　沈知夏',f.name,48)+
    '<label class="form">属性<input list="keys" id="key" maxlength="36" placeholder="选择或输入属性" value="'+esc(f.key)+'"></label></div>'+
    '<datalist id="keys">'+['年龄','身高','生日','班级','座位','同桌','父亲','母亲','父亲的职业','母亲的职业','学校','血型','职业','发色','瞳色','颜色','备注','伏笔','剧情','规则'].map(k=>'<option>'+k+'</option>').join('')+'</datalist>'+
    (f.row&&same?'<div class="subtle">当前已确认　'+esc(same.value)+'<br>保存会更新这条设定。</div>':'')+
    '<label class="form">内容<textarea rows="3" maxlength="6000" id="val" placeholder="例如　第三排靠窗">'+esc(f.value)+'</textarea></label>'+
    kindField(f.kind||L.category(f.key||''))+input('aliases','别名（选填，同一人物共用）','用逗号分隔，如 知夏，小夏',aliases.join('，'),250)+
    '<small>短属性便于核对，例如“沈知夏的座右铭是知行合一”。长段说明请用「备注」「伏笔」「剧情」或「规则」，供续写时参考。</small>',submit('saveCard','保存设定',same?.id||''),f.name?'#val':'#entity')
  $('#key').onchange=()=>{$('#factKind').value=L.category($('#key').value.trim())}
  $('#entity').onchange=()=>{
    const existing=b.cards.find(g=>g.name===$('#entity').value.trim())
    if(existing)$('#aliases').value=existing.aliases.join('，')
  }
}
function saveCard(id){
  const name=$('#entity').value.trim(),key=L.normKey($('#key').value.trim()),value=$('#val').value.trim()
  if(!name||!key||!value)throw Error('请填写人物或事物、属性和内容。')
  if(b.cards.some(f=>f.id!==id&&f.name===name&&f.key===key))throw Error('已有同一对象的这条属性，请编辑已有设定。')
  const aliases=[...new Set($('#aliases').value.split(/[，,、\n]+/).map(t=>t.trim()).filter(t=>t&&t!==name))]
  if(b.cards.some(f=>f.id!==id&&f.name!==name&&[f.name,...f.aliases].some(n=>[name,...aliases].includes(n))))throw Error('名称或别名与其他对象重复，请检查。')
  const f={id:id||L.uid(),name,key,value,aliases,kind:$('#factKind').value}
  if(id)b.cards[b.cards.findIndex(g=>g.id===id)]=f
  else b.cards.push(f)
  for(const g of b.cards)if(g.name===name)g.aliases=aliases
  invalidate();save();closeModal()
  if(view==='cards'){cardMode='manual';cards();run()}else go(view,chapter)
  notify('已保存设定')
}
function searchPage(){
  header('检索前文','按原文查找，点击出处可查看上下文',btn('view','续写资料','pack','secondary','pack'))
  Desk.content('search').innerHTML=`<div class="panel"><div class="row bar">${searchbox('query','输入人名、地点或原句，空格分隔多个关键词',query)}<select id="scope" aria-label="检索章节"><option value="">全部章节</option>${b.chapters.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title.slice(0,22))+'</option>').join('')}</select></div><div class="scroller wide"><div class="between"><span class="muted" id="total"></span><span class="muted">点图钉加入续写资料</span></div><div class="stack" style="margin-top:15px" id="hits"></div></div></div>`
  $('#query').oninput=()=>{query=$('#query').value;doSearch()}
  $('#scope').onchange=doSearch
  $('#query').focus();doSearch()
}
let pageSize=50,searchRefs=[]
function doSearch(){
  const scope=$('#scope').value
  searchRefs=L.search(query,all()).filter(p=>!scope||p.cid===scope)
  pageSize=50
  $('#total').textContent='共找到 '+format(searchRefs.length)+' 个段落'
  drawHits()
}
function drawHits(start=0){
  const hits=$('#hits'),area=hits.parentElement,top=start?area.scrollTop:0
  const html=searchRefs.slice(start,pageSize).map((p,i)=>quote(p,start+i)).join('')+
    (searchRefs.length>pageSize?btn('moreResults','继续加载','down','link'):'')
  if(start){
    hits.querySelector('[data-act=moreResults]')?.remove()
    hits.insertAdjacentHTML('beforeend',html)
  }else hits.innerHTML=html||empty('search',b.chapters.length?'没有匹配的段落':'先导入前文','可检索已收录的章节正文。',b.chapters.length?'':btn('import','导入前文','upload'))
  area.scrollTop=top
}
function packPage(){
  header('续写资料','整理一份能直接发给 AI 的背景资料',btn('copy','复制资料','copy','primary'))
  Desk.content('pack').innerHTML=`<div class="panel packOptions"><div class="titlebar"><h2>选取内容</h2></div><div class="scroller stack wide">
    <label class="form">本次写作要求或关键词<textarea id="plan" rows="4" placeholder="例如　沈知夏回到旧邮局，揭开船票的秘密。保持第三人称。">${esc(b.plan)}</textarea></label>
    <label class="form">字数上限<input id="limit" type="number" min="300" max="50000" step="100" value="${b.limit}"><small>300 至 50,000 个字符，包含标点和换行。与模型的 token 数不同。</small></label>
    <label class="check"><input type="checkbox" id="useDraft" ${b.draft.body.trim()?'checked':''}>把当前新稿作为上文结尾</label>
    <div class="sep"></div><div class="between"><strong>指定原文 · <span id="pinCount"></span></strong>${btn('view','去检索','plus','link','search')}</div>
    <div class="pinList"></div>
    <div class="subtle">会根据写作要求和上文选取已确认设定、结尾及相关段落。复制前请核对取舍，特别是仍有疑点的新稿。</div></div></div>
    <div class="panel"><div class="titlebar"><h2>资料预览</h2><span class="meta" id="packCount"></span></div>
    <div class="meter"><i id="meter"></i></div><div class="scroller" id="packText" tabindex="0"></div><div class="foot"><span class="muted" id="packTip"></span>${btn('exportPack','导出 TXT','download','link')}</div></div>`
  let pending
  for(const id of ['#plan','#limit','#useDraft'])$(id).oninput=()=>{
    b.plan=$('#plan').value;b.limit=Math.min(50000,Math.max(300,Math.floor(+$('#limit').value||300)))
    save();clearTimeout(pending);pending=setTimeout(()=>{if($('#packText'))preview()},220)
  }
  $('#limit').onchange=()=>{$('#limit').value=b.limit}
  refreshPack()
}
function refreshPack(){
  if(!$('#pinCount'))return
  pinnedRows=all().rows.filter(r=>b.pins.includes(L.rowID(r)))
  $('#pinCount').textContent=pinnedRows.length
  $('.pinList').innerHTML=pinnedRows.map((r,i)=>'<div class="row"><span class="clip grow" title="'+esc(r.text)+'">'+esc(r.text)+'</span>'+ib('unpin','close','移除段落',i)+'</div>').join('')||'<small>到「检索前文」点图钉，优先带上重要片段。</small>'
  preview()
}
function syncPins(){
  for(const [root,rows] of [['#hits',searchRefs],['#results',references]]){
    for(const button of document.querySelectorAll(root+' [data-act=pin]')){
      const i=+button.dataset.v,row=rows[i]
      if(row&&button.classList.contains('pinned')!==b.pins.includes(L.rowID(row)))
        button.closest('.quote').outerHTML=quote(row,i)
    }
  }
  refreshPack()
}
function preview(){
  const use=$('#useDraft').checked
  const db=use&&b.draft.date&&b.draft.body.trim()?L.build(b.chapters,b.cards,b.draft.date):all()
  const info=NovelTools.context(b,{plan:b.plan,limit:b.limit,includeDraft:use},db)
  $('#packText').textContent=info.text
  $('#packCount').textContent=format(info.used)+' / '+format(b.limit)+' 字符'
  $('#meter').style.width=100*info.used/b.limit+'%'
  $('#packTip').textContent='引用 '+info.count+' 段原文'+(info.cut?' · 已按上限节选':'')
  return info.text
}
function importForm(asNew=false){
  importList=[]
  const name=asNew?input('importName','作品名','选择文件后自动填写，可修改','',70):''
  const hint=asNew?'将创建独立作品，已有作品不会被改动。':'将追加到《'+esc(b.name)+'》末尾。原有章节和新稿会保留。'
  modal(asNew?'导入书稿':'导入前文',name+`<button class="drop" data-act="choose" id="drop">${icon('upload',23)}选择或拖入文件<small>TXT、Markdown、DOCX · 可多选</small></button>
  <div id="selected" class="muted" hidden></div>
  ${input('importTitle','也可以粘贴正文','未分章时使用的标题')}
  <textarea rows="5" id="paste" placeholder="第一章　海风转向&#10;在这里粘贴已有的章节……" aria-label="粘贴前文"></textarea>
  <label class="check"><input type="checkbox" checked id="auto">按独立的章节标题自动分章</label>
  <div id="summary" class="subtle">${hint}</div><div id="pre" class="preview"></div>`,submit('doImport','确认导入'))
  for(const id of ['#paste','#importTitle','#auto'])$(id).oninput=previewImport
  const drop=$('#drop')
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
  drop.ondragleave=()=>drop.classList.remove('over')
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');readImport(e.dataTransfer.files).catch(showError)}
}
async function readImport(files){
  if(!files.length)return
  const target=$('#selected')
  if(!target)return
  target.hidden=false;target.textContent='正在读取…'
  try{
    const items=[]
    for(const f of [...files].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true})))items.push(await Files.read(f))
    if(target!==$('#selected'))return
    importList=items
    const name=$('#importName')
    if(name&&!name.value.trim())name.value=items[0].title.slice(0,70)
    target.textContent=items.map(f=>f.title).join('、')
    $('#modalError').textContent=''
    previewImport()
  }catch(e){
    if(target!==$('#selected'))return
    target.textContent='读取失败，请重新选择。';importList=[];previewImport();throw e
  }
}
function previewImport(){
  const asNew=!!$('#importName'),prior=asNew?[]:b.chapters
  const imported=[...importList,{title:$('#importTitle').value.trim()||'第'+(prior.length+1)+'章',body:$('#paste').value}].flatMap(f=>L.split(f.body,f.title,$('#auto').checked))
  const seen=new Set(prior.map(c=>c.body.trim()))
  const out=imported.filter(c=>{if(!c.body.trim()||seen.has(c.body.trim()))return false;seen.add(c.body.trim());return true})
  const skip=imported.length-out.length
  $('#summary').textContent=(asNew?'将创建独立作品，导入 ':'准备追加 ')+out.length+' 章，共 '+format(out.reduce((n,c)=>n+L.count(c.body),0))+' 字'+(skip?'，跳过 '+skip+' 个空章或完全重复的章节':'')
  $('#pre').innerHTML=out.slice(0,100).map(c=>'<div class="row"><span class="grow clip">'+esc(c.title)+'</span><span class="muted">'+format(L.count(c.body))+' 字</span></div>').join('')+(out.length>100?'仅预览前 100 章':'')
  return out
}
function projects(){
  modal('我的作品',library.books.map(g=>`<div class="between"><div class="grow"><strong class="clip">${esc(g.name)} ${g.demo?'· 示例':''}</strong><small>${g.chapters.length} 章 · ${g.cards.length} 条设定</small></div>${g===b?'<span class="pill">当前作品</span>':btn('switch','打开','','secondary',g.id)}${ib('rename','edit','重命名',g.id)}${library.books.length>1?ib('deleteBook','del','删除作品',g.id):''}</div>`).join(''),btn('restore','从备份导入','backup','link')+btn('new','新建作品','plus','primary'))
}
function use(book,cid=StartPage.position(book)){
  b=book;library.active=b.id;save();query='';cardMode='manual';invalidate();go('editor',cid)
}
function backup(){
  modal('备份与恢复','<p>当前作品《'+esc(b.name)+'》有 '+b.chapters.length+' 章前文、'+b.cards.length+' 条已确认设定。JSON 备份还保留新稿、忽略记录、便签、写作对话和未发送的要求。</p>'+
    btn('exportBook','导出当前作品备份（JSON）','download')+btn('manuscript','导出前文与新稿（TXT）','file')+'<div class="sep"></div>'+btn('restore','从 JSON 备份导入为新作品','backup')+
    '<small>备份为明文，请保存在安全的位置。'+(Files.desktop?'数据保存在本机的用户数据目录中。跨电脑迁移请导出 JSON，再在另一台电脑上恢复。':'清除浏览器数据、更换浏览器或文件位置，可能导致无法读取先前存档。建议定期备份。')+'</small>')
}
function restoreBook(raw){
  const data=JSON.parse(raw)
  if(data.format!=='zhaojuan-1'||!data.book)throw Error('请选择照卷导出的作品备份。')
  const v=data.book,str=s=>typeof s==='string',strings=a=>Array.isArray(a)&&a.every(str)
  const unpack=c=>{
    if(!str(c.title)||!str(c.body)||!strings(c.ignored))throw Error('章节内容无效。')
    return {id:L.uid(),title:c.title,body:L.clean(c.body),ignored:[],date:L.validDate(c.date)?c.date:'',changes:(c.changes||[]).map(L.eventOf)}
  }
  if(!str(v.name)||!Array.isArray(v.chapters)||!Array.isArray(v.cards)||!strings(v.pins))throw Error('作品备份不完整。')
  const book=project(v.name+'（恢复）')
  book.draft={...unpack(v.draft),id:'draft'}
  book.chapters=v.chapters.map(unpack)
  book.cards=v.cards.map(f=>{
    if(![f.name,f.key,f.value].every(s=>str(s)&&s.trim())||!strings(f.aliases))throw Error('设定内容无效。')
    return {id:L.uid(),name:f.name,key:f.key,value:f.value,aliases:f.aliases.filter(Boolean),kind:L.categories.includes(f.kind)?f.kind:L.category(f.key)}
  })
  // 文件内部标识只需在同一作品中唯一。保留合法标识，使引用和忽略记录仍然可用。
  const old=[...v.chapters,...v.cards],ids=old.map(r=>r.id)
  if(new Set(ids).size===ids.length&&ids.every(x=>str(x)&&/^[a-f\d-]{36}$/.test(x))){
    ;[...book.chapters,...book.cards].forEach((r,i)=>{r.id=ids[i]})
    book.chapters.forEach((r,i)=>r.ignored=v.chapters[i].ignored)
    book.draft.ignored=v.draft.ignored
    book.pins=v.pins
  }
  if(v.previousDraft)book.previousDraft={...unpack(v.previousDraft),id:'draft'}
  book.notes=str(v.notes)?v.notes:''
  Cowrite.restore(book,v)
  book.plan=str(v.plan)?v.plan:''
  book.limit=Number.isInteger(v.limit)&&v.limit>=300&&v.limit<=50000?v.limit:2000
  library.books.push(book);use(book);notify('已恢复为独立作品')
}
function help(){
  const website=Files.mac?btn('openWebsite',esc(SITE_URL),'go','websiteLink'):`<a class="websiteLink" target="_blank" rel="noopener noreferrer" href="${SITE_URL}">${esc(SITE_URL)}${icon('go',14)}</a>`
  modal('使用照卷 '+APP_VERSION,`<section class="localModel helpSite"><div class="between"><h3>照卷开源项目</h3>${btn('copyWebsite','复制网址','copy','link')}</div>
  ${website}
  <small>在项目仓库查看使用说明，下载最新版安装包与插件。浏览器与桌面书库分开保存，可通过 JSON 备份迁移作品。</small>
  ${Files.hosted?'<a class="webBtn" href="/downloads" target="_blank" rel="noopener">插件与下载</a>':''}</section>
  <h3>写作窗口</h3><p>拖动窗口标题栏可以自由摆放，拉动边缘或角落调整大小。双击标题栏放大或还原，拖动两栏之间的缝隙可同时调节宽度，按住 Option 或 Alt 拖动标题栏可暂时关闭吸附。点左上角按钮可收起或展开侧边栏。点顶部「恢复默认窗口」即可关闭浮窗并恢复默认布局，当前章节、便签和 AI 写作内容都会保留。Mac 版也可从「窗口」菜单操作。</p>
  <h3>AI 写作</h3><p>在「模型设置」选好本机 Ollama 或保存的 API，点击左侧「AI 写作」，就能在右栏续写、构思或提问。润色前请选中正文。点向上箭头预览并确认发送，选用满意的回复后才会写入正文。点「返回核对」可继续查前文。便签和写作对话随作品保存及备份。</p>
  <h3>第一次使用</h3><p>从开始页新建作品、导入书稿或恢复备份。点击作品可回到上次打开的章节，点编辑器左上角的小房子返回开始页。在开始页导入会创建独立作品，在编辑器中「导入前文」会追加到当前作品。手稿较长时，建议先整理成独立的章节标题，例如“第三章 海边”。单击章名可以编辑、调整顺序，核对时只对照排在它前面的章节。</p>
  <h3>哪些信息可以自动核对？</h3><p>规则适合主语明确的描述，例如“林屿身高一米七”“沈知夏的父亲是医生”“知夏坐在第三排靠窗”。在设定集给人物登记别名，能减少漏报。优先采用生效的时间线变化，其次参考已确认设定和前文。</p>
  <h3>「隐含疑点」是什么意思？</h3><p>例如前文说海岛从来不下雪，后文却提到在岛上堆雪人。照卷会离线对照地点、人物和动作，标出可能缺少解释的地方。点击出处查看前文，点「定位」查看本句。如果已有合理解释，可以点「忽略」。这类疑点不会提供一键替换。</p><p>在全书核对中点「细节疑点」，可以单看身体标记、物件字样、交接、相对方位和专名写法。两处方位合起来才有疑点时，点「另见」可查第二处依据。再次点击筛选按钮可看全部。</p>
  <h3>遇到变化怎么办？</h3><p>点击出处查看相邻段落。「定位」会选中原句中的值，「采用前文」只替换该处文字。换座、转职等点「记为变化」，指定生效的章节和段落。临时变化只在当章生效。回忆、角色说谎等可忽略单次差异。未提示不代表情节一致。</p>
  <h3>手动协作与插件</h3><p>到「检索前文」搜索原文，把关键段落用图钉加入资料。打开「续写资料」，写下下一幕要求并选取字符上限，预览后再复制给你使用的 AI。在顶部「模型设置」里选择本机 Ollama、DeepSeek 或兼容接口。开始核对只用离线规则。使用 API 复核前可预览待发送的原文。「全书核对」可一键核对所有章节和非空草稿。桌面版「协作与提案」选「自主读写」后，支持本机插件的 ChatGPT 对话可直接改稿、收录章节、维护设定并保存。可在同一窗口撤回最近的插件修改。</p>
  <h3>保存与备份</h3><p>正文、已确认的变化和忽略记录会自动保存。点左上角「保存」或按 ⌘S / Ctrl+S 可以立即保存。点击核对后看到的临时报告可重新生成。</p><p>${Files.desktop?'作品保存在本机书库。':'作品保存在当前浏览器。清除网站数据可能丢失书稿，换浏览器或换电脑不会自动同步。'}建议每次大修前导出 JSON 备份，恢复时会创建一部独立作品。</p>`,btn('close','知道了','','primary'))
}
function chapterDialog(){
  const c=active(),i=b.chapters.indexOf(c)
  modal('管理章节','<h3>'+esc(c.title)+'</h3><div class="subtle">当前排在第 '+(i+1)+' 章。调整顺序会改变核对时可见的前文范围。</div>'+
  '<div class="row">'+(i>0?btn('move','向前移一章','up','secondary','-1'):'')+(i<b.chapters.length-1?btn('move','向后移一章','down','secondary','1'):'')+'</div>'+btn('removeChapter','删除本章','del','danger'))
}
function chooseFile(draft){
  const input=$('#files')
  input.multiple=!draft
  input.value=''
  input.onchange=async()=>{
    try{
      if(!input.files.length)return
      if(!draft)return await readImport(input.files)
      const f=await Files.read(input.files[0])
      if(hasDraftContent(b.draft)){
        modal('替换当前新稿？','<p>载入《'+esc(f.title)+'》将替换当前草稿。</p><p>'+draftNotice+'</p>',submit('loadDraft','替换新稿'))
        $('[data-act="loadDraft"]').onclick=()=>loadDraft(f)
      }else loadDraft(f)
    }catch(e){showError(e)}
  }
  input.click()
}
const draftNotice='新稿会从空白 AI 对话开始。原稿、对话和未发送的写作要求可在「协作与提案」中点「交换当前稿和替换前的草稿」找回。只保留上一份，若要保留更早的草稿，请先备份作品。'
function hasDraftContent(d){
  return !!(d.body.trim()||d.title?.trim()||d.date||d.changes?.length||d.writing?.prompt?.trim()||d.writing?.turns?.length)
}
function replaceDraft(fields){
  if(hasDraftContent(b.draft)){
    b.previousDraft=b.draft
    const list=$('#mailList')
    if(list&&!$('[data-act=restorePrevious]'))list.insertAdjacentHTML('afterend',restoreDraftButton())
  }
  b.draft={...blankDraft(),...fields}
}
function loadDraft(f){
  replaceDraft({title:f.title,body:f.body});save();go()
}
async function action(a,v){
  const c=active(),x=analysis?.conflicts.find(x=>x.id===v)
  const target=library.books.find(g=>g.id===v)
  switch(a){
    case 'saveNow':await saveNow();break
    case 'home':
      if(!StartPage.visible()&&(!dirty||await flush()))StartPage.show()
      break
    case 'homeOpen':StartPage.open(target);break
    case 'homeImport':importForm(true);break
    case 'menu':if(!StartPage.visible())Desk.toggleSide();break
    case 'close':closeModal();break
    case 'restoreDesk':if(!StartPage.visible())Desk.reset();break
    case 'showReport':Desk.raise('report');break
    case 'showWin':if(v==='compose')Desk.editPage(v);else Desk.raise(v);break
    case 'closeWin':Desk.hide(v);break
    case 'maxWin':Desk.maximize(v);break
    case 'view':{
      closeModal()
      if(v==='editor'){
        Desk.raise('report')
        if(chapter!=='draft')go()
        else Desk.editPage()
      }else if(v==='compose')Desk.editPage(v)
      else go(v)
      break
    }
    case 'toDraft':go();break
    case 'chapter':go('editor',v);break
    case 'filterDetails':{const field=$('#reviewQuery');field.value=field.value==='细节'?'':'细节';field.oninput();break}
    case 'reviewAll':notify(reviewPage($('#reviewQuery')?.value||''));break
    case 'reviewOpen':{
      const [id,key]=v.split(',')
      go('editor',id)
      Desk.raise('report')
      const match=analysis?.conflicts.find(x=>x.id===key)
      if(match){
        locate(match.now)
        $('#results [data-v="'+key+'"]')?.closest('article')?.scrollIntoView({block:'nearest'})
      }
      break
    }
    case 'check':Desk.editPage('report');run();if(!active().body.trim())$('#draft').focus();break
    case 'tab':reportTab=v;showReport();break
    case 'font':font=font===21?15:font+2;document.documentElement.style.setProperty('--fs',font+'px');sync();break
    case 'via':if(x?.via)showPassage(x.via.row,[x.via.value],x.via);break
    case 'source':if(x.old.event)showChange(x.old);else if(x.old.row)showPassage(x.old.row,[x.old.value],x.old);else cardForm(x.old);break
    case 'locate':locate(x.now);break
    case 'ignore':c.ignored=c.ignored.includes(v)?c.ignored.filter(id=>id!==v):[...c.ignored,v];save();showReport();break
    case 'fix':{
      if(x.inferred)throw Error('请结合上下文自行修改这处叙述。')
      const f=x.now
      if(c.body.slice(f.start,f.end)!==f.value)throw Error('正文已变更，请重新核对。')
      undoInfo={body:c.body,start:f.start,end:f.end}
      let value=x.old.value
      if((f.key==='颜色'||f.key==='毛色')&&/^[黑白黄灰橘棕褐]色?$/.test(value)){
        if(/色$/.test(f.value))value=value[0]+'色'
        else if(/^[猫狗]/.test(c.body.slice(f.end).trimStart()))value=value[0]
      }
      $('#draft').setRangeText(value,f.start,f.end,'select')
      edited();run();locate({start:f.start,end:f.start+value.length});break
    }
    case 'undo':{
      const last=undoInfo;undoInfo=null;$('#draft').value=last.body;edited();run();locate(last);break
    }
    case 'pin':{
      const key=L.rowID((view==='search'?searchRefs:references)[+v])
      b.pins=b.pins.includes(key)?b.pins.filter(k=>k!==key):[...b.pins,key]
      save();syncPins();break
    }
    case 'unpin':{
      b.pins=b.pins.filter(k=>k!==L.rowID(pinnedRows[+v]));save()
      syncPins();break
    }
    case 'passage':{const item=(view==='search'?searchRefs:references)[+v];showPassage(item,item.hits);break}
    case 'jump':{
      const [cid,start,len]=v.split(',');go('editor',cid);locate({start:+start,end:+start+ +len});break
    }
    case 'moreResults':{const start=pageSize;pageSize+=50;drawHits(start);break}
    case 'import':importForm(StartPage.visible());break
    case 'choose':chooseFile(false);break
    case 'readDraft':chooseFile(true);break
    case 'doImport':{
      const chapters=previewImport()
      if(!chapters.length)throw Error('请先加入有正文且不重复的章节。')
      const name=$('#importName')
      const book=name?project(name.value.trim()||'未命名作品'):b
      for(const f of chapters)book.chapters.push({...f,id:L.uid(),ignored:[]})
      if(name){
        library.books.push(book)
        use(book,book.chapters[0].id)
      }else{invalidate();save();go()}
      notify('已导入 '+chapters.length+' 章前文');break
    }
    case 'archive':{
      if(!c.body.trim())throw Error('请先输入新稿。')
      const same=b.chapters.find(g=>g.body.trim()===c.body.trim())
      if(same)throw Error('与《'+same.title+'》正文重复，未收录。')
      if(!analysis)run()
      const n=analysis.conflicts.filter(m=>!c.ignored.includes(m.id)).length
      modal('收录为前文',input('archiveTitle','章节标题','',c.title.trim()||'第'+(b.chapters.length+1)+'章',160)+'<p>收录后会保留本章，并为下一章打开空白新稿。</p>'+(n?'<div class="subtle">仍有 '+n+' 处疑似冲突，收录后也可继续核对。</div>':''),submit('commit','确认收录'))
      break
    }
    case 'commit':{
      const title=$('#archiveTitle').value.trim()
      if(!title)throw Error('请填写章节标题。')
      c.id=L.uid();c.title=title;b.chapters.push(c);b.draft=blankDraft();invalidate();save();go();notify('已收录，可在目录打开本章');break
    }
    case 'chapterEdit':chapterDialog();break
    case 'move':{
      const i=b.chapters.indexOf(c)
      b.chapters.splice(i,1);b.chapters.splice(i+Number(v),0,c);invalidate();save();go('editor',c.id);break
    }
    case 'removeChapter':modal('删除本章？','<p>将删除《'+esc(c.title)+'》的全文及其引用。此操作无法撤销。</p>',submit('confirmChapter','确认删除'));break
    case 'confirmChapter':b.chapters=b.chapters.filter(g=>g!==c);b.pins=b.pins.filter(id=>!id.startsWith(c.id+':'));invalidate();save();go();break
    case 'cardMode':cardMode=v;showCards();break
    case 'newCard':cardForm();break
    case 'editCard':cardForm(visibleCards[+v]);break
    case 'cardSource':showPassage(visibleCards[+v].row,[visibleCards[+v].value]);break
    case 'saveCard':saveCard(v);break
    case 'dropCard':{
      const f=visibleCards[+v]
      modal('删除设定？','<p>将移除「'+esc(f.name)+' · '+esc(f.key)+'」。前文原句会保留。</p>',submit('deleteCard','确认删除',f.id));break
    }
    case 'deleteCard':b.cards=b.cards.filter(g=>g.id!==v);save();invalidate();closeModal();cards();run();break
    case 'copy':await Files.copy(preview());notify('已复制，可粘贴到 AI 对话中');break
    case 'exportPack':await Files.exportFile(b.name+'-续写资料.txt',preview());break
    case 'new':modal('新建作品',input('projectName','作品名','输入小说名称','',70)+'<p>每部作品有各自的章节、设定和新稿。创建后可从目录导入前文。</p>',submit('create','创建作品'),'#projectName');break
    case 'create':case 'setName':{
      const name=$('#projectName').value.trim()
      if(!name)throw Error('请填写作品名。')
      if(a==='create'){const book=project(name);library.books.push(book);use(book)}
      else{target.name=name;save();sidebar();projects()}
      break
    }
    case 'projects':projects();break
    case 'switch':use(target);break
    case 'rename':modal('重命名作品',input('projectName','作品名','',target.name,70),submit('setName','保存',v),'#projectName');break
    case 'deleteBook':modal('删除作品？','<p>将永久删除《'+esc(target.name)+'》的全部内容。请先确认已备份。</p>'+input('confirmName','输入作品名确认删除','', '',200),submit('deleteConfirmed','永久删除',v));break
    case 'deleteConfirmed':if($('#confirmName').value!==target.name)throw Error('作品名不匹配。');library.books=library.books.filter(g=>g!==target);use(b===target?library.books[0]:b);break
    case 'backup':backup();break
    case 'exportBook':if(await Files.exportFile(b.name+'-照卷备份.json',JSON.stringify({format:'zhaojuan-1',book:{...b,pluginEdits:undefined,pluginStamp:undefined}},null,2)))closeModal();break
    case 'manuscript':if(await Files.exportFile(b.name+'.txt',[...b.chapters,b.draft].filter(g=>g.body.trim()).map(g=>g.title+'\n\n'+g.body).join('\n\n')))closeModal();break
    case 'restore':$('#restore').value='';$('#restore').click();break
    case 'help':help();break
    case 'openWebsite':if(Files.mac)await Files.bridge('openWebsite');break
    case 'copyWebsite':await Files.copy(SITE_URL);$('#dialog [data-act="copyWebsite"]').textContent='已复制';break
    default: if(a.startsWith('co_')||a==='notePrompt')await Cowrite.action(a,v);else await extraAction(a,v,x)
  }
}
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-act]')
  if(!control)return
  const {act,v}=control.dataset
  if(act!=='menu')Desk.closeDrawer()
  action(act,v).catch(showError)
})
$('#restore').onchange=async e=>{
  const file=e.target.files[0]
  if(file)try{restoreBook(await file.text())}catch(error){showError(error)}
}
$('#dialog').addEventListener('cancel',e=>{if(settingsWrite)e.preventDefault();else $('#dialog').replaceChildren()})

document.addEventListener('keydown',e=>{
  if(e.isComposing)return
  if(e.ctrlKey!==e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='s'){
    e.preventDefault()
    if(!e.repeat&&!$('#dialog').open)saveNow().catch(showError)
    return
  }
  if($('#dialog').open){
    if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type==='text'){
      const ok=$('#dialog .foot .primary')
      if(ok&&ok.dataset.act!=='deleteConfirmed'){e.preventDefault();ok.click()}
    }
    return
  }
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&e.target.id==='draft'){e.preventDefault();Desk.raise('report');run()}
})
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>e.preventDefault())
function redrawBook(){
  if(StartPage.visible()){
    StartPage.refresh()
    if(!$('#draft'))return
  }
  const focus=document.activeElement,position=focus?.selectionStart,scroll=$('#draft').scrollTop
  invalidate();undoInfo=null
  if(chapter!=='draft'&&active()===b.draft)chapter='draft'
  $('#notes').value=b.notes||''
  sidebar();editor();Desk.refreshTools(toolViews)
  const next=focus?.id&&document.getElementById(focus.id)
  if(next&&next.closest('.window')===Desk.box(Desk.top)){
    next.focus({preventScroll:true})
    if(position!=null)next.setSelectionRange(position,focus.selectionEnd)
  }
  $('#draft').scrollTop=scroll
  sync()
}
let polling=false
function canSync(){
  return Files.desktop&&b?.share===3&&!locked&&!dirty&&!failed&&!settingsWrite&&!modelBusy&&!Cowrite.busy&&!$('#dialog').open
}
async function syncPlugin(){
  if(polling||!canSync())return
  polling=true
  const rev=revision,current=b
  try{
    const update=await Files.changes()
    if(!update||rev!==revision||current!==b||!canSync())return
    const saved=update.data
    if(saved?.version!==1||saved.active!==b.id)return
    const book=saved.books.find(book=>book.id===b.id)
    if(!book||book.pluginStamp===b.pluginStamp)return
    // Preserve the book object used by the desktop. Rebind the editor to the updated chapter.
    update.accept()
    for(const key of Object.keys(b))if(!Object.hasOwn(book,key))delete b[key]
    Object.assign(b,book)
    saved.books[saved.books.indexOf(book)]=b
    library=saved
    redrawBook()
    notify('已同步照卷插件的修改')
  }finally{polling=false}
}
async function init(){
  try{
    library=await Files.load()
    if(!library){const demo=demoBook();library={version:1,active:demo.id,books:[demo]};save(false)}
    if(library.version!==1||!Array.isArray(library.books)||!library.books.length)throw Error('存档格式无法识别。')
    b=library.books.find(g=>g.id===library.active)||library.books[0]
    if(Files.desktop)setInterval(()=>syncPlugin().catch(showError),1500)
    $('#saveNow').disabled=false
    $('#homeButton').innerHTML=icon('home',18)
    chapter=StartPage.position(b)
    library.resume??={book:b.id,chapter}
    StartPage.show()
  }catch(e){
    locked=true;clearTimeout(timer)
    $('#startPage').hidden=true;$('#app').hidden=false
    $('#app').innerHTML=empty('alert','无法读取本机存档','已暂停写入以保护已有数据。请检查存储权限后重新打开。<br>'+esc(e.message||e))
  }
}
init()
