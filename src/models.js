'use strict'
// Only non-secret metadata and an opaque credential ID belong in the library.
const CLOUD_LABELS={deepseek:'DeepSeek',compatible:'OpenAI 兼容接口'}
function profiles(){return Array.isArray(library.apiProfiles)?library.apiProfiles:[]}
function profileById(id){return id&&profiles().find(p=>p.id===id)||null}
function activeAPI(){
  const p=profileById(library.apiProfileId)
  return p&&p.type===provider()&&p.base===library.remoteBase&&p.name===library.remoteModel?p:null
}
function selectedAPI(){return profileById($('#apiProfile')?.value)}
function provider(){return Object.hasOwn(CLOUD_LABELS,library.provider)?library.provider:'ollama'}
function isCloud(){return provider()!=='ollama'}
function modelPreference(){return library.reviewModel||(Files.hosted?'off':'auto')}
function modelLabel(name){
  if(isCloud())return (activeAPI()?.label||CLOUD_LABELS[provider()])+' · '+library.remoteModel
  return name==='off'?'只用离线规则':name==='auto'?'自动选择唯一的本机模型':name
}
function modelCard(){
  const hint=!Files.canReview?'要使用模型，请从本机启动程序打开。':
    isCloud()?activeAPI()?'已在本机保存，API 复核前可以预览原文。':'请在模型设置中补充并保存 API Key。':
    modelPreference()==='off'?'已停用模型复核，已有 API 配置仍保留。':'写作、复核和测试时按需调用本机 Ollama。'
  return `<section class="localModel"><div class="between"><h3 class="row">${icon('magic')} 写作和复核模型</h3>${btn('models','模型设置','','secondary')}</div>
    <div class="modelName">${esc(Files.canReview?modelLabel(modelPreference()):'仅离线规则')}</div>
    <small>「开始核对」始终使用离线规则。${hint}</small></section>`
}
async function modelList(){
  const rows=JSON.parse(await Files.bridge('models'))
  if(!Array.isArray(rows))throw Error('无法解析本机模型列表。')
  return rows.filter(m=>m&&typeof m.name==='string'&&m.name&&!['auto','off'].includes(m.name))
}
async function selectModelName(saved,available){
  if(saved==='off')throw Error('已关闭模型，请到「模型设置」开启。')
  if(saved!=='auto'&&!available)return saved
  const list=available||await modelList()
  if(!list.length)throw Error('未发现本机对话模型，请先用 Ollama 下载。')
  if(saved==='auto'){
    if(list.length!==1)throw Error('发现多个模型，请在「模型设置」中指定一个。')
    return list[0].name
  }
  if(!list.some(m=>m.name===saved))throw Error('原模型已不可用，请在「模型设置」中重新选择。')
  return saved
}
function remoteOptions(){
  const type=$('#provider').value
  let base='https://api.deepseek.com'
  if(type==='compatible'){
    let url
    try{url=new URL($('#baseURL').value.trim())}catch{throw Error('请输入完整接口地址。')}
    if((url.protocol!=='https:'&&!(url.protocol==='http:'&&url.hostname==='127.0.0.1'))||url.username||url.password||url.search||url.hash)throw Error('请使用不含密钥或参数的 HTTPS 地址。')
    if(Files.hosted&&url.protocol!=='https:')throw Error('网页版的自定义 API 需要 HTTPS 地址。')
    base=url.href.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')
  }
  const name=$('#remoteModel').value.trim(),key=$('#apiKey').value.trim()
  const current=selectedAPI()
  let label=$('#profileName').value.trim()
  if(!label){
    const title=type==='deepseek'?'DeepSeek':new URL(base).host
    label=title
    for(let n=2;profiles().some(p=>p.id!==current?.id&&p.label===label);n++)label=title+' '+n
  }
  if(!name||/\s/.test(name))throw Error('请填写模型 ID，不能包含空格。')
  if(!key&&(!current||current.type!==type||current.base!==base))throw Error(current?'服务地址已变更，请重新填写 API Key。':'请输入该接口的 API Key。')
  if(/[^!-~]/.test(key))throw Error('请检查 API Key 格式。')
  if(key.length>=8&&[base,name,label].some(s=>s.includes(key)))throw Error('请勿把 API Key 写入名称、模型 ID 或地址。')
  return {type,base,name,label,...(key?{key}:{id:current.id})}
}
function requestFor(x,rows,name,remote){
  const body=NovelTools.localRequest(x,rows,name)
  if(remote){
    const messages=body.messages
    messages[0].content+=' 仅返回一个 json 对象。例如 {"verdict":"证据不足","reason":"无法确认时间跨度","evidence":""}。'
    const payload={model:name,messages,stream:false}
    if(remote.type==='deepseek')Object.assign(payload,{response_format:{type:'json_object'},thinking:{type:'disabled'},max_tokens:600})
    return {action:'cloudReview',data:JSON.stringify({provider:remote.type,base:remote.base,keyId:remote.id,key:remote.key,payload}),body}
  }
  return {action:'review',data:JSON.stringify(body),body}
}
async function reviewOne(x,rows,model,remote){
  const req=requestFor(x,rows,model,remote)
  const raw=await Files.bridge(req.action,req.data)
  try{
    const value=raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')
    return {...NovelTools.parseResult(value,req.body),model,cloud:!!remote}
  }catch{throw Error('模型未返回有效的结构化判断。请换一个支持 JSON 的对话模型。')}
}
function matchesPreview(x){
  const preview=$('.requestPreview'),remote=activeAPI()
  if(!preview||!remote||preview.dataset.profile!==remote.id)return false
  const req=requestFor(x,L.paragraphs(active()),remote.name,remote)
  return preview.textContent===JSON.stringify(JSON.parse(req.data).payload,null,2)
}
function previewRemote(x){
  const remote=activeAPI()
  if(!remote)return modelDialog()
  const rows=L.paragraphs(active()),name=remote.name
  const request=requestFor(x,rows,name,remote)
  const cited=JSON.parse(request.body.messages[1].content)
  const excerpt=[cited.difference.excerpt,cited.difference.basis,...cited.nearby]
  modal('确认发送这处差异',`<div class="subtle">配置　${esc(remote.label)}<br>目标服务　${esc(library.remoteBase)}<br>模型　${esc(name)}<br>调用可能计费。以下原文、章名、段号、属性与核对要求会交给服务商。</div>
    <h3>${esc(x.now.name)} · ${esc(x.now.key)}　${esc(x.old.value)} → ${esc(x.now.value)}</h3>
    <div class="passage">${esc([...new Set(excerpt)].join('\n\n'))}</div>
    <details><summary>查看完整请求内容（不含密钥）</summary><pre class="requestPreview" data-profile="${esc(remote.id)}">${esc(JSON.stringify(JSON.parse(request.data).payload,null,2))}</pre></details>`,
    submit('sendReview','发送并复核',x.id))
}
function modelDialog(){
  if(!Files.canReview){
    modal('模型设置','<p>当前是独立 HTML 版，可直接使用离线规则。若要接入 Ollama 或 DeepSeek，请使用 Mac 应用，或解压完整项目后运行本机启动程序。</p><div class="subtle">安装 Node.js 20 或更高版本。Windows 双击「启动照卷.cmd」，macOS 双击「启动照卷.command」，Linux 运行 node start.cjs。<br><br>切换前请先导出 JSON 作品备份，在新版本里恢复。</div>',btn('close','知道了','','primary'))
    return
  }
  const saved=profiles()
  modal('模型设置',`<div class="apiPicker">
      <label class="form">已保存的 API<select id="apiProfile" ${saved.length?'':'disabled'}>
        <option value="">${saved.length?'选择一套配置':'暂无已保存的配置'}</option>
        ${saved.map(p=>`<option value="${esc(p.id)}">${esc(p.label)} · ${esc(p.name)}${p.id===activeAPI()?.id?'（使用中）':''}</option>`).join('')}
      </select></label>
      ${btn('profileNew','新增 API','plus','secondary')}
      ${btn('profileDelete','删除','','ghost danger')}
    </div>
    <label class="form">模型来源<select id="provider">
      <option value="ollama">Ollama · 本机模型</option>
      <option value="deepseek">DeepSeek · 官方 API</option>
      <option value="compatible">OpenAI 兼容接口 · 自定义地址</option>
      <option value="off">只用离线规则</option>
    </select></label>
    <div class="stack" id="modelFields"></div>
    <div class="stack localModel" id="testBlock"><div class="between"><b>用虚构片段试运行</b>${btn('modelTest','测试模型','magic','secondary')}</div>
    <small id="testHint"></small><div id="testStatus" role="status" hidden></div></div>
    <small>「开始核对」使用离线规则，不消耗 API 额度。AI 写作和复核使用所选模型，云端请求在预览确认后发送。</small>`,submit('modelSave','保存设置'))
  const choice=$('#provider'),picker=$('#apiProfile')
  choice.value=isCloud()?provider():modelPreference()==='off'?'off':'ollama'
  picker.value=activeAPI()?.id||''
  choice.onchange=()=>{picker.value='';renderProvider()}
  picker.onchange=()=>{
    const p=selectedAPI()
    if(p)choice.value=p.type
    else if(!Object.hasOwn(CLOUD_LABELS,choice.value))choice.value='deepseek'
    renderProvider()
  }
  return renderProvider(isCloud()&&!activeAPI())
}
function newProfile(){
  $('#apiProfile').value=''
  if(!Object.hasOwn(CLOUD_LABELS,$('#provider').value))$('#provider').value='deepseek'
  renderProvider()
  $('#profileName').focus()
}
async function renderProvider(legacy=false){
  const mode=$('#provider').value,area=$('#modelFields'),selected=selectedAPI()
  const api=Object.hasOwn(CLOUD_LABELS,mode)
  $('#testBlock').hidden=mode==='off';$('#testStatus').hidden=true;$('#modalError').textContent=''
  $('[data-act="profileDelete"]').hidden=!selected
  $('[data-act="modelSave"]').textContent=api?'保存并使用':'保存设置'
  if(profiles().length)$('#apiProfile').options[0].text=api?'新配置':'选择一套配置'
  area.oninput=null
  toggleControls(false)
  if(mode==='off'){
    area.innerHTML='<p>关闭模型复核。已保存的 API 和密钥会保留，可随时切回。</p>'
  }else if(mode==='ollama'){
    area.innerHTML=`<label class="form">复核模型<select id="modelSelect" disabled><option>正在读取…</option></select></label>
    <div class="between"><span class="muted" id="modelStatus" role="status"></span>${btn('modelScan','刷新列表','undo','ghost')}</div>
    <small>只列出本机已下载的模型。需要更多选择时，先在 Ollama 下载对话模型，再刷新列表。</small>`
    $('#testHint').textContent='仅使用虚构的换座片段，不读取作品。首次加载模型可能较慢。'
    if(Files.hosted){
      area.querySelector('small').textContent='连接本机 127.0.0.1:11434。Ollama 需允许来源 '+location.origin+'，仅选择本地模型。若浏览器阻止访问，可使用桌面版。'
      $('#modelSelect').replaceChildren(new Option('点击「连接本机」读取模型','auto'))
      $('[data-act="modelScan"]').textContent='连接本机'
      $('[data-act="modelTest"]').disabled=$('[data-act="modelSave"]').disabled=true
      return
    }
    return scanModels()
  }else{
    const official=mode==='deepseek'
    const name=selected?.name||(legacy&&library.remoteModel)||(official?'deepseek-flash':'')
    const base=selected?.base||(legacy&&library.remoteBase)||''
    area.innerHTML=`
      ${official?'<small>官方地址　https://api.deepseek.com</small>':input('baseURL','API 基础地址','https://api.example.com/v1',base,512)}
      <div class="row profileFields">
        ${input('profileName','配置名称','例如 日常校对',selected?.label||'',60)}
        <label class="form">模型 ID<input id="remoteModel" value="${esc(name)}" placeholder="服务商提供的模型 ID" maxlength="180" list="modelIDs"></label>
      </div>
      <datalist id="modelIDs">${official?'<option value="deepseek-flash"></option><option value="deepseek-v4-pro"></option>':''}</datalist>
      <label class="form">API Key<input type="password" id="apiKey" autocomplete="new-password" spellcheck="false" maxlength="4096" placeholder="${selected?'已保存，留空沿用，填写可替换':'输入 API Key'}"></label>
      <small id="keyHelp">${legacy?'旧版本未保存密钥，请补填一次。':''}${Files.hosted?'密钥加密保存在此浏览器，使用本机账号的其他人也可能调用，请勿在公用设备保存。请求由浏览器直连服务商，需支持跨域访问。':'密钥保存在本机'+(Files.mac?'钥匙串':'的系统凭据存储中')+'，重开后可直接使用。'}作品备份不含 API 配置。</small>`
    $('#testHint').textContent='测试只发送虚构片段，不包含你的小说。服务商可能计费。'
    area.oninput=()=>{
      $('#testStatus').hidden=true;$('#modalError').textContent=''
      if(selected&&!official){
        const edited=$('#baseURL').value.trim().replace(/\/+$/,'')!==selected.base
        $('#apiKey').placeholder=edited?'地址变更，请重新填写密钥':'已保存，留空沿用，填写可替换'
      }
    }
  }
}
function toggleControls(busy){
  for(const control of document.querySelectorAll('#modelSelect,#remoteModel,#profileName,#baseURL,#apiKey,[data-act="modelScan"],[data-act="modelTest"],[data-act="modelSave"]'))control.disabled=busy
}
function lockSettings(busy){
  toggleControls(busy)
  $('#provider').disabled=busy
  $('#apiProfile').disabled=busy||!profiles().length
  $('[data-act="profileNew"]').disabled=busy
  $('[data-act="profileDelete"]').disabled=busy
}
function showModelSummary(){
  const box=$('#modelSelect'),list=box.available
  const missing=box.value!=='auto'&&!list.some(m=>m.name===box.value)
  const status=missing?'原模型已不在本机，需重新选择':box.problem?box.problem:
    box.value==='auto'&&list.length>1?'有多个模型，请手动选择':list.length===1?'已发现 '+list[0].name:'可选本机模型 '+list.length+' 个'
  $('#modelStatus').textContent=status
  $('[data-act="modelTest"]').disabled=missing||!list.length||(box.value==='auto'&&list.length!==1)
  $('[data-act="modelSave"]').disabled=missing||box.value==='auto'&&list.length>1
  $('#testStatus').hidden=true;$('#modalError').textContent=''
}
async function scanModels(){
  const box=$('#modelSelect'),saved=box.available?box.value:modelPreference()==='off'?'auto':modelPreference()
  toggleControls(true)
  $('#modelStatus').textContent='正在读取本机模型列表…'
  let list=[],problem=''
  try{
    list=await modelList()
    if(!list.length)problem='尚未下载可用的本机对话模型。'
  }catch(e){problem=e.message||String(e)}
  if($('#modelSelect')!==box)return
  box.available=list;box.problem=problem
  box.replaceChildren(new Option('自动选择（仅有一个模型时）','auto'))
  for(const m of list){
    const size=m.size?' · '+(Number(m.size)/1e9).toFixed(1)+' GB':''
    box.add(new Option(m.name+size,m.name))
  }
  if(![...box.options].some(o=>o.value===saved))box.add(new Option(saved+'（不可用）',saved))
  box.value=saved
  box.onchange=showModelSummary
  toggleControls(false);showModelSummary()
}
async function testModel(){
  if(modelBusy)throw Error('模型复核正在运行，请稍后再试。')
  const el=$('#testStatus'),box=$('#modelSelect'),choice=$('#provider')
  modelBusy=true;lockSettings(true)
  el.hidden=false;el.textContent='正在测试模型…'
  try{
    const api=box?null:remoteOptions()
    const name=api?api.name:await selectModelName(box.value,box.available)
    const text='老师重新安排了座位。林雨坐在第二排靠窗。'
    const db=L.build([{title:'开学',id:'1',body:'林雨坐在第三排靠窗。'}],[])
    const reply=await reviewOne(L.check(text,db).conflicts[0],L.paragraphs({body:text}),name,api)
    el.textContent='连接成功 · '+name+'　'+reply.verdict+'。'+reply.reason
  }catch(e){el.textContent='未通过 · '+(e.message||e)}
  finally{modelBusy=false;if(choice===$('#provider'))lockSettings(false)}
}
let settingsWrite=null
async function changeSettings(write){
  if(settingsWrite)return
  const controls=[...document.querySelectorAll('#dialog [data-act="close"],#dialog [data-act="profileRemove"],#dialog [data-act="models"]')]
  controls.forEach(c=>c.disabled=true)
  try{
    settingsWrite=write()
    await settingsWrite
  }finally{
    settingsWrite=null
    controls.forEach(c=>c.disabled=false)
  }
}
function removeProfileDialog(){
  const p=selectedAPI()
  if(!p)return
  const active=p.id===activeAPI()?.id
  modal('删除 API 配置',`<p>删除「${esc(p.label)}」和对应的本机密钥？${active?'这套配置正在使用，删除后将切回离线规则。':''}其他配置和作品不受影响。</p>`,
    btn('models','取消','','ghost')+btn('profileRemove','确认删除','','danger',p.id))
}
const inactive={provider:'ollama',apiProfileId:undefined,remoteBase:undefined,remoteModel:undefined}
async function commitSettings(changes){
  const before=Object.fromEntries(Object.keys(changes).map(k=>[k,library[k]]))
  Object.assign(library,changes)
  save(false)
  if(!await flush()){
    Object.assign(library,before)
    status()
    throw Error('保存失败。请检查本机存储，若其他窗口修改了书库，请先备份再重新打开。')
  }
}
function settingsDone(message){
  Cowrite.contextLabel()
  closeModal()
  if(view==='ai')aiPage()
  if(analysis)showReport()
  notify(message)
}
async function saveModel(){
  const choice=$('#provider'),box=$('#modelSelect')
  if(!choice||choice.disabled||box?.disabled||$('[data-act="modelSave"]').disabled)return
  const mode=choice.value,isAPI=Object.hasOwn(CLOUD_LABELS,mode)
  const remote=isAPI?remoteOptions():null,old=selectedAPI()
  if(remote&&profiles().some(p=>p.id!==old?.id&&p.label===remote.label))throw Error('该配置名称已存在，请换个名称。')
  lockSettings(true)
  try{
    let retired
    if(remote){
      const {type,base,key,name,label}=remote
      // Create a new credential before changing any references. Never serialize a raw key to the library.
      const id=key?await Files.bridge('keyCreate',JSON.stringify({provider:type,base,key})):remote.id
      const profile={id,type,base,name,label}
      const list=old?profiles().map(p=>p.id===old.id?profile:p):[...profiles(),profile]
      try{
        await commitSettings({apiProfiles:list,apiProfileId:id,reviewModel:'auto',provider:type,remoteBase:base,remoteModel:name})
      }catch(e){
        if(key)await Files.bridge('keyRemove',id)
        throw e
      }
      if(old&&old.id!==id)retired=old.id
    }else{
      await commitSettings({...inactive,reviewModel:mode==='off'?'off':box.value})
    }
    if(retired)try{await Files.bridge('keyRemove',retired)}catch{
      settingsDone('新配置已保存，但旧密钥未能从系统凭据中移除。')
      return
    }
    settingsDone(remote?'已保存并启用「'+remote.label+'」':'模型设置已保存')
  }finally{if($('#provider')===choice)lockSettings(false)}
}
async function removeProfile(id){
  const p=profileById(id)
  if(!p)return
  const list=profiles(),current=activeAPI()?.id===id
  const previous={apiProfiles:list,provider:library.provider,apiProfileId:library.apiProfileId,
    remoteBase:library.remoteBase,remoteModel:library.remoteModel,reviewModel:library.reviewModel}
  await commitSettings({apiProfiles:list.filter(row=>row.id!==id),...(current?{...inactive,reviewModel:'off'}:{})})
  try{await Files.bridge('keyRemove',id)}
  catch(e){await commitSettings(previous);throw e}
  settingsDone(current?'已删除配置并切回离线规则':'已删除配置和本机密钥')
}
