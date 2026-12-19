'use strict'
const native=Files.bridge
let selectedEvent,modelBusy=false,mail=[],chosenMail=null
function kindField(kind){
  return '<label class="form">属性类型<select id="factKind">'+L.categories.map(k=>'<option '+(k===kind?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'
}
function hintBar(x){
  const ai=x.ai
  return `<div class="hintbox">
  ${x.hint?'<div class="assessment '+x.hint.type+'">'+esc(x.hint.text)+'</div>':''}
  ${ai?'<div class="assessment localReview"><strong>'+(ai.cloud?'API 复核':'本机模型')+' · '+esc(ai.verdict)+'</strong>'+ (ai.model?' <small>'+esc(ai.model)+'</small>':'')+'<br>'+esc(ai.reason)+(ai.evidence?'<br>“'+esc(ai.evidence)+'”':'')+'</div>':''}
  <div class="row">${x.inferred?'':btn('record','记为变化','time','link',x.id,'从本段起确认新状态',14)}
  ${Files.canReview?btn('reason',x.busy?'复核中…':isCloud()?'API 复核':modelPreference()==='off'?'模型设置':'本地复核','magic','ghost',x.id,isCloud()?'预览将发送的片段':'使用本机 Ollama 对照当前段落和前文依据',14):''}</div></div>`
}
function sceneDialog(c){
  const n=b.chapters.indexOf(c)
  modal('故事日期','<h3>'+esc(c.title||'新稿')+'</h3><label class="form">本章发生的日期<input type="date" id="day" value="'+esc(c.date||'')+'"></label>'+
    '<p>倒叙时填较早日期，就能排除已写但尚未发生的变化。未设置日期的章节按目录顺序核对。</p>',btn('clearDay','清除日期','','ghost')+submit('setDay','保存日期',n))
}
function showChange(f){
  modal('已确认的变化','<h3>'+esc(f.name)+' · '+esc(f.key)+'</h3><div class="subtle">'+esc(f.value)+'</div><p>'+esc(f.note||'未填写原因')+'</p><small>'+esc(f.row.title)+' · 第'+f.para+'段起　'+esc(f.date||'未标日期')+'</small>',btn('close','返回','','ghost')+btn('view','查看时间线','time','primary','timeline'))
}
const chaptersWithDraft=()=>[...b.chapters,b.draft]
const labelOf=c=>(c===b.draft?'新稿 · ':'')+(c.title||'未命名')
function changeForm(c,item={},editing=false){
  const cs=chaptersWithDraft()
  selectedEvent=editing?{c,id:item.id}:null
  const n=cs.indexOf(c)
  modal(editing?'编辑变化':'确认剧情变化',`<label class="form">生效章节<select id="targetChapter">${cs.map((g,i)=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+esc(labelOf(g))+'</option>').join('')}</select></label>
    <div class="row">${input('evName','人物或事物','例如 林屿',item.name,48)}${input('evKey','属性','例如 座位',item.key,36)}</div>
    ${input('evValue','变化后的内容','例如 第二排靠窗',item.value,512)}
    <div class="row">${kindField(item.kind||L.category(item.key||''))}<label class="form">从第几段生效<input id="evPara" type="number" min="1" value="${Number(item.para)||1}"></label></div>
    ${input('evNote','事件或原因（选填）','例如 新学期重新排座位',item.note,500)}
    <div class="subtle" id="eventInfo"></div>`,submit('saveChange',editing?'保存变化':'确认并记录'))
  const caption=()=>{
    const target=cs[+$('#targetChapter').value]
    $('#eventInfo').textContent=(target.date||'未设置日期')+' · 本章共 '+L.paragraphs(target).length+' 段。'+($('#factKind').value==='临时'?'仅在这一章生效。':'延续到下一次已确认的同属性变化。')+'早期章节保留原有记录。'
  }
  $('#evKey').onchange=()=>{$('#factKind').value=L.category($('#evKey').value.trim());caption()}
  $('#targetChapter').onchange=$('#factKind').onchange=caption
  caption()
}
function storeEvent(c,raw){
  const e=L.eventOf(raw)
  e.name=b.cards.find(f=>f.aliases.includes(e.name))?.name||e.name
  if(!L.paragraphs(c)[e.para-1])throw Error('起始段不存在，请先检查段落。')
  if((c.changes||[]).some(f=>f.id!==e.id&&f.name===e.name&&f.key===e.key&&e.para===f.para))throw Error('此段已有同一属性的变化，请编辑已有记录。')
  c.changes=[...(c.changes||[]).filter(f=>f.id!==e.id),e].sort((a,b)=>a.para-b.para)
}
function timelinePage(){
  const cs=chaptersWithDraft()
  header('时间线','查看人物状态，记录剧情中的合理变化',btn('changeNew','记录变化','plus','primary'))
  Desk.content('timeline').innerHTML=`<div class="panel">
  <div class="row bar">${searchbox('eventQuery','查章名、人物、变化或原文')}<select id="timelineOrder"><option>章节顺序</option><option>故事日期</option></select>
  <label class="check"><input type="checkbox" id="includeAuto">显示自动提取</label></div>
  <div class="scroller wide stack"><div class="subtle">点击日期可标记故事时间。已确认变化从指定段落起生效，临时状态只影响当章。未标日期时沿用章节顺序。</div>
  <div id="eventList" class="stack"></div></div></div>`
  const draw=()=>{
    const q=$('#eventQuery').value.trim().toLowerCase(),auto=$('#includeAuto').checked
    const rows=cs.map((c,i)=>({c,i}))
    if($('#timelineOrder').selectedIndex)rows.sort((a,b)=>(a.c.date||'9999').localeCompare(b.c.date||'9999'))
    const facts=new Map()
    if(auto){
      for(const f of all().history){
        const id=f.row.cid
        if(!facts.has(id))facts.set(id,[])
        facts.get(id).push(f)
      }
    }
    const html=rows.map(({c,i})=>{
      const match=(...s)=>s.join(' ').toLowerCase().includes(q)
      const byChapter=match(labelOf(c),c.date)
      const changes=(c.changes||[]).filter(f=>byChapter||match(f.name,f.key,f.value,f.note))
      const extracted=(facts.get(c.id)||[]).filter(f=>byChapter||match(f.name,f.key,f.value))
      if(!byChapter&&!changes.length&&!extracted.length&&!match(c.body))return ''
      return `<article class="timeCard">
      <div class="between"><div class="row grow">${btn('editDate',esc(c.date||'添加日期'),'time','ghost dayButton',i)}<b class="clip">${esc(labelOf(c))}</b></div>
      <div class="tools">${ib('changeFor','plus','记录变化',i)}${ib('chapter','go','打开章节',c.id)}</div></div>
      ${changes.map(f=>`<div class="eventLine"><div class="between"><div class="grow"><span class="pill">${esc(f.kind)}</span> <strong>${esc(f.name)} · ${esc(f.key)}</strong>　${esc(f.value)}</div>
      <div class="tools">${ib('eventEdit','edit','编辑变化',i+','+f.id)}${ib('eventDel','del','移除变化',i+','+f.id)}</div></div>
      <small>第${f.para}段起 ${f.para>L.paragraphs(c).length?'（段落已不存在，记录暂停生效）':''} ${esc(f.note)}</small></div>`).join('')}
      ${extracted.slice(0,30).map(f=>'<div class="eventLine muted">候选 · 第'+f.row.no+'段　'+esc(f.name)+' · '+esc(f.key)+'　'+esc(f.value)+'</div>').join('')}</article>`
    }).join('')
    $('#eventList').innerHTML=html||empty('time','没有匹配的记录','可以切换显示自动提取的属性。')
  }
  $('#eventQuery').oninput=$('#timelineOrder').onchange=$('#includeAuto').onchange=draw;draw()
}
function pluginPanel(){
  const direct=b.share===3
  return `<label class="form">本机插件对《${esc(b.name)}》的权限<select id="share">
      <option value="0">关闭访问</option>
      <option value="1">只读 · 查阅和核对</option>
      <option value="2">允许查询并投递提案</option>
      <option value="3">自主读写 · 直接修改并保存</option>
    </select></label>
    <div class="subtle">${direct?'已允许插件直接修改这部作品。无需逐条确认，最近的修改可在右侧撤回。':'选择「自主读写」后，ChatGPT 可以直接续写、改稿、收录章节、核对全书、维护设定和时间线。'}</div>
    <h3>在 ChatGPT 中使用</h3>
    <p>在支持本机插件的新对话中选择 <b>@照卷</b>，直接说出写作要求。${direct?'例如「接着草稿写下一幕，核对前文后直接保存。」':'直接保存请使用下载页提供的新版照卷本机插件。'}</p>
    <small>只开放当前作品。退出照卷后授权仍有效，可随时选择「关闭访问」。查询结果会进入调用插件的对话。插件无需照卷里的 API 密钥。</small>`
}
function editHistory(){
  const edits=b.pluginEdits||[]
  if(!edits.length&&b.share!==3)return ''
  return `<section class="pluginHistory stack">
    <div class="between"><h3>插件修改记录</h3>${NovelTools.canUndo(b)?btn('undoPlugin','撤回上次修改','undo','link'):''}</div>
    ${edits.length?edits.map(item=>`<div class="between"><span>${esc(item.label)}</span><small>${new Date(item.when).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small></div>`).join(''):'<small>直接保存的内容会显示在这里，最多保留最近 10 次修改。</small>'}
    ${edits.length&&!NovelTools.canUndo(b)?'<small>相关内容已另行编辑，为保护新稿无法直接撤回。</small>':''}
    </section><div class="sep"></div>`
}
const restoreDraftButton=()=>btn('restorePrevious','交换当前稿和替换前的草稿','undo','ghost')
function aiPage(){
  header('协作与提案','设置当前作品的插件权限，查看直接修改和提案',btn('sample','复制试用提问','copy','primary'))
  Desk.content('ai').innerHTML=`<div class="panel"><div class="titlebar"><h2>连接 ChatGPT</h2><span class="pill">${Files.desktop?(['未开放','只读','可投递','自主读写'][b.share||0]):Files.hosted?'浏览器版':'独立网页版'}</span></div>
    <div class="scroller wide stack">
    ${Files.desktop?pluginPanel():Files.hosted?`<h3>在桌面端使用照卷插件</h3><p>本机插件仅连接桌面书库，开启「自主读写」可直接改稿。请先导出当前作品的 JSON 备份，再在桌面版中恢复，按作品开启访问权限。</p><div class="row wrap"><a class="webBtn" href="/downloads" target="_blank" rel="noopener">${icon('download')} 下载插件与桌面版</a>${btn('backup','备份作品','backup')}</div>`:'<p>独立 HTML 版使用浏览器存档。要用本机模型或插件，请从启动程序打开，再导入作品备份。</p>'}
    ${modelCard()}
    <div class="sep"></div>
    <details ${Files.desktop?'':'open'}><summary>没有本机插件时，手动传递请求</summary>
    <p>把说明复制给 ChatGPT。它需要查书时会给出一条 JSON 请求。把请求粘贴到这里，预览结果，再决定是否复制给它。</p>
    <div class="row wrap">${btn('guide','复制协作说明','copy')}${btn('request','粘贴请求','arrow')}</div></details>
    </div></div>
    <div class="panel"><div class="titlebar"><h2>${b.share===3?'修改与提案':'提案收件箱'}</h2>${btn('refreshMail','刷新','undo','link')}</div>
      <div class="scroller wide stack">${editHistory()}<div id="mailList" class="stack"></div>${b.previousDraft?restoreDraftButton():''}</div>
    </div>`
  if(Files.desktop){
    $('#share').value=String(b.share||0)
    $('#share').onchange=async e=>{
      b.share=Number(e.target.value);save()
      if(await flush()&&view==='ai'){aiPage();notify(b.share?'已保存本作品的访问设置':'已关闭本作品的插件访问')}
    }
  }
  loadMail().catch(showError)
}
async function loadMail(){
  const current=b,container=$('#mailList')
  if(!container)return
  const external=Files.desktop?JSON.parse(await native('inbox',b.id)):[]
  if(current!==b||container!==$('#mailList'))return
  mail=[...(b.mail||[]),...external].filter(m=>m.book===b.id&&m.payload&&!(b.handled||[]).includes(m.id))
  renderMail(container)
}
function renderMail(container){
  container.innerHTML=mail.map((m,i)=>{
    const f=m.payload
    return `<article class="fact"><div class="between"><span class="pill">${f.type==='event'?'剧情变化':f.type==='draft'?'候选新稿':'设定'}</span><small>${new Date(m.created).toLocaleString('zh-CN')}</small></div>
    <p>${esc(String(f.title||[f.name,f.key,f.value].join(' · ')).slice(0,160))}</p>
    <div class="between">${btn('dropMail','拒绝','','ghost',i)}${btn('previewMail','查看提案','arrow','link',i)}</div></article>`
  }).join('')||empty('magic','还没有待确认的提案','收到的草稿、设定和剧情变化会出现在这里。处理前不会改动原稿。')
}
function requestModal(){
  modal('执行一条照卷请求',`<textarea rows="5" id="toolRequest" aria-label="照卷请求" placeholder='{"tool":"novel_overview","args":{}}'></textarea>
    <div class="row">${btn('requestExample','填入示例','','link')}${btn('executeRequest','在本机运行','check','secondary')}</div>
    <textarea id="toolOut" rows="9" readonly aria-label="请求结果" placeholder="结果只会显示在这里"></textarea>`,btn('close','关闭','','ghost')+btn('copyResult','复制结果','copy','primary'))
}
async function finishMail(m){
  b.mail=(b.mail||[]).filter(e=>e.id!==m.id)
  b.handled=[...(b.handled||[]),m.id]
  invalidate();save()
  if(!await flush())throw Error('未能保存处理结果，请先备份。')
  mail=mail.filter(item=>item.id!==m.id)
  if($('#mailList'))renderMail($('#mailList'))
  if(Files.desktop&&m.external)await native('consume',m.id)
  closeModal()
}
function showProposal(m){
  const p=m.payload
  chosenMail=m
  const body=p.type==='draft'?'<b>'+esc(p.title||'新稿')+'</b><div class="passage">'+esc(p.text)+'</div><small>采用后会替换新稿。'+draftNotice+'</small>':
    '<h3>'+esc(p.name)+' · '+esc(p.key)+'</h3><div class="passage">'+esc(p.value)+'</div><p>'+esc(p.note)+'</p><small>'+(p.type==='event'?esc(p.chapterTitle||'新稿')+' · 第'+(Number(p.para)||1)+'段起':'仅可新增设定，不会覆盖已有内容。')+'</small>'
  modal('审阅提案',body,submit('adoptMail',p.type==='draft'?'替换新稿并核对':'确认采用'))
}
async function extraAction(a,v,x){
  const cs=chaptersWithDraft()
  switch(a){
    case 'sceneDate':sceneDialog(active());break
    case 'editDate':sceneDialog(cs[+v]);break
    case 'clearDay':$('#day').value='';break
    case 'setDay':{
      const c=b.chapters[+v]||b.draft,d=$('#day').value
      if(d&&!L.validDate(d))throw Error('请填写有效日期。')
      c.date=d;invalidate();save();go(view,chapter);if(view!=='editor')run();break
    }
    case 'record':if(x.inferred)return;changeForm(active(),{...x.now,kind:x.old.kind||L.category(x.now.key),para:x.row.no,note:x.ai?.evidence||''});break
    case 'changeNew':changeForm(b.draft.body.trim()?b.draft:b.chapters.at(-1)||b.draft);break
    case 'changeFor':changeForm(cs[+v]);break
    case 'eventEdit':case 'eventDel':case 'eventRemove':{
      const [n,id]=v.split(','),c=cs[+n],f=c.changes.find(e=>e.id===id)
      if(a==='eventEdit')changeForm(c,f,true)
      else if(a==='eventDel')modal('移除这次变化？','<p>后续核对将回到上一次记录。原文会保留。</p>',submit('eventRemove','移除记录',v))
      else{c.changes=c.changes.filter(g=>g.id!==id);save();invalidate();go('timeline');run()}
      break
    }
    case 'saveChange':{
      const c=cs[+$('#targetChapter').value]
      storeEvent(c,{id:selectedEvent?.id,name:$('#evName').value,key:$('#evKey').value,value:$('#evValue').value,note:$('#evNote').value,para:+$('#evPara').value,kind:$('#factKind').value})
      if(selectedEvent&&selectedEvent.c!==c)selectedEvent.c.changes=selectedEvent.c.changes.filter(f=>f.id!==selectedEvent.id)
      save();invalidate();go(view,chapter);if(view!=='editor')run();notify('已加入时间线，原文保持不变');break
    }
    case 'models':await modelDialog();break
    case 'modelScan':await scanModels();break
    case 'modelTest':await testModel();break
    case 'modelSave':await changeSettings(saveModel);break
    case 'profileNew':newProfile();break
    case 'profileDelete':removeProfileDialog();break
    case 'profileRemove':await changeSettings(()=>removeProfile(v));break
    case 'sendReview':case 'reason':{
      if(!x)throw Error('稿件已变更，请重新核对。')
      if(a==='reason'&&isCloud())return previewRemote(x)
      if(a==='sendReview'){
        if(!isCloud()||!$('#dialog').open||!matchesPreview(x))throw Error('请重新选择复核内容。')
        closeModal()
      }
      if(!Files.canReview||modelPreference()==='off'){await modelDialog();break}
      if(modelBusy)throw Error('正在复核另一处，请稍候。')
      const report=analysis,area=$('#results'),pos=area.scrollTop
      const redraw=()=>{if(report===analysis){showReport();area.scrollTop=pos}}
      modelBusy=x.busy=true;redraw()
      try{
        const rows=L.paragraphs(active())
        const remote=a==='sendReview'?activeAPI():null
        const name=remote?remote.name:await selectModelName(modelPreference())
        if(report!==analysis)return
        x.ai=await reviewOne(x,rows,name,remote)
      }catch(err){x.ai={cloud:a==='sendReview',verdict:'未完成',reason:err.message||String(err)}}
      finally{modelBusy=x.busy=false;redraw()}
      break
    }
    case 'undoPlugin':{
      const message=NovelTools.undo(b)
      save();redrawBook()
      if(await flush())notify(message)
      break
    }
    case 'sample':await Files.copy(b.share===3?'请用照卷查看当前作品和设定，接着草稿写下一幕，核对全书后直接保存。告诉我改了哪几处，还有什么疑点。':'请用照卷检查当前作品的新稿。逐条列出有依据的变化、疑似冲突和证据不足的内容，引用章名和段号。先不要改稿。');notify('已复制试用提问');break
    case 'guide':await Files.copy(NovelTools.guide);notify('已复制协作说明');break
    case 'request':requestModal();break
    case 'requestExample':$('#toolRequest').value=JSON.stringify({tool:'novel_overview',args:{}});break
    case 'executeRequest':{
      $('#modalError').textContent='';$('#toolOut').value=''
      const raw=$('#toolRequest').value.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')
      const msg=JSON.parse(raw),out=NovelTools.run(b,msg.tool,msg.args)
      if(msg.tool==='novel_propose'){
        const m={id:L.uid(),created:Date.now(),book:b.id,payload:out}
        b.mail=[...(b.mail||[]),m];save();closeModal();await loadMail();showProposal(m)
      }else $('#toolOut').value=JSON.stringify(out,null,2)
      break
    }
    case 'copyResult':if(!$('#toolOut').value)throw Error('请先运行请求。');await Files.copy($('#toolOut').value);closeModal();notify('结果已复制');break
    case 'refreshMail':await loadMail();break
    case 'previewMail':showProposal(mail[+v]);break
    case 'dropMail':await finishMail(mail[+v]);await loadMail();break
    case 'restorePrevious':{
      const old=b.draft;b.draft=b.previousDraft;b.previousDraft=old;save();go();break
    }
    case 'adoptMail':{
      const m=chosenMail,p=m.payload
      if(m.book!==b.id||b.handled?.includes(m.id))throw Error('当前作品已变化，或提案已经处理。')
      const {chapterId,chapterTitle,...args}=p
      if(args.type==='event'){
        const c=cs.find(g=>g.id===chapterId)
        if(!c||c.title!==chapterTitle)throw Error('章节已变更，请重新提交。')
        args.chapter=c===b.draft?0:b.chapters.indexOf(c)+1
      }
      NovelTools.run(b,'novel_propose',args)
      if(p.type==='draft'){
        replaceDraft({title:p.title||'',body:L.clean(p.text),date:p.date||''})
        if(chapter==='draft'){invalidate();sidebar();editor()}
      }else if(p.type==='event'){
        storeEvent(cs.find(g=>g.id===chapterId),{name:p.name,key:p.key,value:p.value,kind:p.kind,para:p.para,note:p.note})
      }else{
        const f=L.eventOf(p),name=b.cards.find(g=>g.aliases.includes(f.name))?.name||f.name
        if(b.cards.some(g=>g.name===name&&g.key===f.key))throw Error('该属性已有设定，请到设定集手动比较和修改。')
        b.cards.push({id:L.uid(),name,key:f.key,value:f.value,kind:f.kind,aliases:b.cards.find(g=>g.name===name)?.aliases||[]})
      }
      await finishMail(m)
      go(p.type==='draft'?'editor':p.type==='card'?'cards':'timeline')
      if(p.type!=='draft')run()
      notify('已采用提案');break
    }
  }
}
window.addEventListener('focus',()=>{if(view==='ai'&&!$('#dialog').open)loadMail().catch(showError)})
