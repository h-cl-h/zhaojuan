'use strict'
// The editor stays mounted while research windows are opened and moved.
const Desk=(()=>{
  const base=['editor','report','compose','notes']
  const labels={
    notes:['灵感便签','note'],editor:['正文','pen'],compose:['AI 写作','magic'],report:['核对','check'],
    cards:['设定集','cards'],timeline:['时间线','time'],search:['检索前文','search'],
    pack:['续写资料','pack'],review:['全书核对','files'],ai:['协作与提案','inbox']
  }
  const tools=['cards','timeline','search','pack','review','ai']
  const box=id=>document.getElementById('win-'+id)
  const content=id=>box(id).querySelector('.paneBody')
  const clamp=(a,l,h)=>Math.max(l,Math.min(a,h))
  const gap=()=>innerWidth>1190?20:14
  const mobile=()=>innerWidth<=770
  const drawer=matchMedia('(max-width:1010px)')
  const defaultRatio=.55
  const isTool=id=>tools.includes(id)
  let ratio=defaultRatio,collapsed=false,top='editor',zoom='',z=3,book=null,layout={},right='report',drag=null
  function frame(id){
    const [title,i]=labels[id],el=document.createElement('section')
    const core=id==='editor'||id==='report'
    el.className='window panel '+(isTool(id)?'utility':id)
    el.id='win-'+id;el.dataset.win=id;el.setAttribute('aria-label',title)
    el.innerHTML='<div class="winHead titlebar">'+(core?'':'<h2 class="row">'+icon(i,17)+title+'</h2>')+
      '<div class="winExtra"></div><div class="winActions">'+btn('maxWin','','expand','icon',id,'放大'+title,16)+
      (core?'':btn('closeWin','','close','icon',id,'关闭'+title,16))+'</div></div><div class="paneBody"></div>'+
      ['n','s','w','e','sw','se','nw','ne'].map(d=>'<i class="handle '+d+'" data-edge="'+d+'"></i>').join('')
    $('#work').append(el)
    el.addEventListener('pointerdown',e=>start(e,id))
    el.addEventListener('focusin',()=>{if(top!==id&&!el.hidden)raise(id)})
    el.querySelector('.winHead').ondblclick=e=>{if(!e.target.closest('button,input,select,a'))maximize(id)}
    return el
  }
  function init(){
    Object.assign(icons,{
      fold:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4 0v16m7.5-11-3 3 3 3',
      unfold:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4 0v16m4.5-11 3 3-3 3',
      expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
      shrink:'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5',
      note:'M5 3h14a2 2 0 0 1 2 2v9l-7 7H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm9 18v-5a2 2 0 0 1 2-2h5M7 8h9m-9 4h5',
      pen:'M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15l-1 5Zm10-14 4 4M3 22h18',
      spark:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Zm9-2v6m-3-3h6m-3 12v5m-2.5-2.5h5',
      inbox:'M3 13l3-9h12l3 9v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1 3h6l1-3h5',
      sliders:'M3 6h6m4 0h8M3 18h9m4 0h5M3 12h11m4 0h3M9 4v4m7 2v4m-2 2v4',
      send:'M12 20V4m-7 7 7-7 7 7',
      reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',talk:'M20 15a3 3 0 0 1-3 3H9l-6 3V7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3Z',
      bulb:'M9 18h6m-5 3h4M8 15C8 13 5 12 5 8a7 7 0 1 1 14 0c0 4-3 5-3 7Z'
    })
    base.forEach(frame)
    box('notes').hidden=box('compose').hidden=true
    box('notes').querySelector('.winExtra').innerHTML=btn('notePrompt','带入写作','spark','link')
    box('compose').querySelector('.winExtra').innerHTML=btn('showReport','返回核对','check','link')
    const bar=document.createElement('div')
    bar.className='splitter';bar.title='拖动调节两栏宽度，双击还原'
    bar.onpointerdown=e=>{
      if(e.button!==0)return
      drag={split:true,key:e.pointerId,x:e.clientX,y:e.clientY}
      bar.setPointerCapture(e.pointerId);e.preventDefault()
    }
    bar.ondblclick=()=>{ratio=defaultRatio;draw();remember()}
    $('#work').append(bar)
    new ResizeObserver(draw).observe($('#work'))
    window.addEventListener('resize',draw)
    drawer.addEventListener('change',()=>syncSide())
    document.addEventListener('pointermove',move)
    for(const event of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(event,end)
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||$('#dialog').open||e.isComposing||StartPage.visible())return
      if(!$('#shade').hidden){closeDrawer();$('#menu').focus();return}
      if(zoom)maximize(zoom)
      else if(isTool(top)||top==='notes')hide(top)
    })
  }
  function remember(){
    library.desktop={ratio,layout,collapsed}
    save(false)
  }
  // Keep the temporary drawer independent of the saved desktop preference.
  function syncSide(open=false){
    const visible=drawer.matches?open:!collapsed
    $('#side').hidden=!visible
    $('#shade').hidden=!drawer.matches||!open
    const button=$('#menu')
    button.title=visible?'收起侧边栏':'展开侧边栏'
    button.setAttribute('aria-label',button.title)
    button.setAttribute('aria-expanded',String(visible))
    button.innerHTML=icon(drawer.matches?'menu':visible?'fold':'unfold',20)
  }
  function closeDrawer(){
    if(!$('#shade').hidden)syncSide()
  }
  function toggleSide(){
    if(drawer.matches){
      syncSide($('#side').hidden)
      if(!$('#side').hidden)$('#side .project')?.focus()
      else $('#menu').focus()
      return
    }
    collapsed=!collapsed
    syncSide();remember()
  }
  function changeBook(){
    if(book===b)return
    if(!book){
      init()
      const saved=library.desktop||{}
      layout=saved.layout||{};ratio=saved.ratio||defaultRatio
      collapsed=saved.collapsed===true
      syncSide()
    }
    book=b;top='editor';zoom='';right='report';notesOpen=false
    for(const id of tools)box(id)?.remove()
    box('notes').hidden=box('compose').hidden=true
    content('notes').innerHTML='<textarea id="notes" aria-label="灵感便签" placeholder="写下一个念头，随作品自动保存…"></textarea>'
    $('#notes').value=b.notes||''
    $('#notes').oninput=()=>{b.notes=$('#notes').value;save()}
    draw()
  }
  function bounds(id,[x,y,w,h]){
    const W=$('#work').clientWidth,H=$('#work').clientHeight
    const width=Math.min(W,Math.max(id==='notes'?230:id==='editor'?330:310,w))
    const height=Math.min(H,Math.max(id==='notes'?160:240,h))
    return [clamp(x,0,W-width),clamp(y,0,H-height),width,height]
  }
  function draw(){
    const W=$('#work').clientWidth,H=$('#work').clientHeight
    if(!W||!H)return
    const small=mobile(),g=gap(),left=clamp((W-g)*ratio,330,W-310-g)
    for(const el of document.querySelectorAll('#work>.window')){
      const id=el.dataset.win,full=zoom===id
      if(id!=='notes')el.hidden=small?id!==top:!!zoom&&!full||(['report','compose'].includes(id)&&id!==right)
      else el.hidden=small?id!==top:!notesOpen||!!zoom&&!full
      const i=tools.indexOf(id),wide=['pack','ai'].includes(id)
      let rect=id==='editor'?[0,0,left,H]:[left+g,0,W-left-g,H]
      if(i!==-1){
        const w=Math.min(W*.93,wide?970:720),h=Math.min(H*.94,740)
        rect=[(W-w)/2+14*(i-2),(H-h)/2+9*(i%3-1),w,h]
      }
      if(id==='notes')rect=[W*.1,H*.5,Math.min(400,W*.5),H*.43]
      if(layout[id])rect=layout[id].map((n,i)=>n*(i%2?H:W))
      const [x,y,w,h]=full||small?[0,0,W,H]:bounds(id,rect)
      Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
      el.classList.toggle('zoom',full)
      const button=el.querySelector('[data-act=maxWin]')
      if(button.dataset.zoom!==String(full)){
        button.innerHTML=icon(full?'shrink':'expand',15);button.dataset.zoom=String(full)
        button.title=(full?'还原':'放大')+labels[id][0];button.setAttribute('aria-label',button.title)
      }
    }
    const writing=small?top==='compose':!box('compose').hidden
    const current=isTool(top)?top:writing?'compose':'editor'
    const quick=$('#actions [data-act=showWin]')
    if(quick){
      const target=small&&top!=='editor'?'editor':'compose'
      if(quick.dataset.v!==target){
        quick.dataset.v=target
        quick.innerHTML=target==='editor'?icon('pen',16)+'返回正文':icon('magic',16)+'AI 写作'
      }
    }
    for(const item of document.querySelectorAll('#side .nav[data-v]'))item.classList.toggle('active',item.dataset.v===current&&(current!=='editor'||chapter==='draft'))
    $('#work').classList.toggle('quiet',box('report').hidden)
    const bar=$('.splitter')
    bar.hidden=!!zoom||small||!!layout.editor||!!layout[right]
    Object.assign(bar.style,{left:left+'px',width:g+'px'})
    $('#heading').textContent=small&&top==='report'?'核对':small&&top!=='editor'?labels[top][0]:chapter==='draft'?'正文写作':'章节编辑'
    sync()
  }
  let notesOpen=false
  function raise(id){
    if(!box(id))return
    if(id==='compose'||id==='report')right=id
    if(id==='notes')notesOpen=true
    top=id;view=isTool(id)?id:'editor'
    if(zoom&&zoom!==id)zoom=''
    box(id).style.zIndex=++z
    draw()
  }
  function hide(id){
    if(isTool(id))box(id)?.remove()
    if(id==='notes')notesOpen=false
    if(id==='compose')right='report'
    zoom='';raise('editor')
  }
  function maximize(id){zoom=zoom===id?'':id;raise(id)}
  function reset(){
    drag=null;zoom='';layout={};ratio=defaultRatio;collapsed=false
    right='report';notesOpen=false
    syncSide()
    // Keep the current editor, notes and conversation mounted, including unsent text.
    editPage()
    remember();notify('已恢复默认窗口')
  }
  let refreshing=false
  function refreshTools(render){
    const current=view
    refreshing=true
    try{
      for(const id of tools)if(box(id)){view=id;render[id]()}
    }finally{view=current;refreshing=false;draw()}
  }
  function header(title,hint,buttons){
    const el=box(view)||frame(view)
    el.querySelector('h2').textContent=title;el.querySelector('h2').title=hint
    el.querySelector('.winExtra').innerHTML=buttons
    if(!refreshing)raise(view)
  }
  function start(e,id){
    if(e.button!==0)return
    const grip=e.target.closest('[data-edge]'),head=e.target.closest('.winHead')
    if(id!==top)raise(id)
    if((!grip&&(!head||e.target.closest('button,a,input,select')))||zoom||mobile())return
    e.preventDefault()
    const el=box(id)
    drag={id,el,key:e.pointerId,x:e.clientX,y:e.clientY,rect:[el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight],side:grip?.dataset.edge||''}
    e.target.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(!drag||drag.key!==e.pointerId)return
    const {id,side,rect}=drag,dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<4)return
    drag.moved=true
    const W=$('#work').clientWidth,H=$('#work').clientHeight
    if(drag.split){
      const area=$('#work').getBoundingClientRect()
      ratio=clamp(e.clientX-area.left,330,W-310-gap())/(W-gap())
      draw();return
    }
    let [x,y,w,h]=rect
    if(!side&&h>=H-1&&Math.abs(dy)>8)h=Math.max(220,Math.floor(H*.83))
    const min=bounds(id,[0,0,0,0])
    let l=x,t=y,r=x+w,bottom=y+h
    if(side.includes('w'))l=clamp(x+dx,0,r-min[2])
    if(side.includes('e'))r=clamp(r+dx,x+min[2],W)
    if(side.includes('n'))t=clamp(y+dy,0,bottom-min[3])
    if(side.includes('s'))bottom=clamp(bottom+dy,y+min[3],H)
    const target=bounds(id,side?[l,t,r-l,bottom-t]:[x+dx,y+dy,w,h])
    // Snap to the desktop and adjacent panel edges. Hold Alt to move freely.
    if(!side&&!e.altKey){
      const g=gap()
      const xs=[0,W-w],ys=[0,H-h]
      for(const el of document.querySelectorAll('.window:not([hidden])')){
        if(el===drag.el)continue
        const l=el.offsetLeft,t=el.offsetTop,r=l+el.offsetWidth,b=t+el.offsetHeight
        xs.push(l,r-w,r+g,l-w-g)
        ys.push(t,b-h,b+g,t-h-g)
      }
      for(const [i,points,max] of [[0,xs,W-w],[1,ys,H-h]]){
        const match=points.filter(a=>a>=0&&a<=max&&Math.abs(a-target[i])<=8).sort((a,b)=>Math.abs(a-target[i])-Math.abs(b-target[i]))[0]
        if(match!=null)target[i]=match
      }
    }
    layout[id]=target.map((n,i)=>n/(i%2?H:W))
    draw()
  }
  function end(e){if(drag?.key===e.pointerId){if(drag.moved)remember();drag=null}}
  function editPage(id='editor'){
    for(const id of tools)if(box(id)&&!layout[id])box(id).remove()
    raise(id)
  }
  return {changeBook,content,header,refreshTools,draw,raise,hide,reset,toggleSide,closeDrawer,maximize,editPage,box,mobile,
    get top(){return top},get zoom(){return zoom}}
})()
