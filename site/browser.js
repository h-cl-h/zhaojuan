'use strict'
// Included only in the hosted build. All book storage and model calls stay in the browser.
const WebModels=(()=>{
  const encoder=new TextEncoder()
  const endpoint='http://127.0.0.1:11434'
  const database=new Promise((resolve,reject)=>{
    const req=indexedDB.open('zhaojuan-web-credentials',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('credentials')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(Error('浏览器无法打开凭据存储。'))
  })
  async function run(operation,id,entry){
    const db=await database
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('credentials',operation==='get'?'readonly':'readwrite')
      const store=tx.objectStore('credentials')
      const req=operation==='add'?store.add(entry,id):store[operation](id)
      tx.oncomplete=()=>resolve(req.result)
      tx.onabort=()=>reject(Error('浏览器凭据存储不可用，请检查站点权限和可用空间。'))
    })
  }
  const params=(iv,id,provider,base)=>({name:'AES-GCM',iv,additionalData:encoder.encode(JSON.stringify([id,provider,base]))})
  async function create(text){
    const {key,provider,base}=JSON.parse(text)
    WebCloud.chatURL(provider,base)
    const id=crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12))
    const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    const data=await crypto.subtle.encrypt(params(iv,id,provider,base),aes,encoder.encode(key))
    await run('add',id,{aes,iv,data})
    return id
  }
  async function resolveKey(id,provider,base){
    const entry=await run('get',id)
    if(!entry)throw Error('未找到本浏览器中的密钥，请在模型设置中补填。')
    try{
      const bytes=await crypto.subtle.decrypt(params(entry.iv,id,provider,base),entry.aes,entry.data)
      return new TextDecoder().decode(bytes)
    }catch{throw Error('接口地址变更或凭据不可用，请重新填写密钥。')}
  }
  const direct=(url,init)=>fetch(url,{...init,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
  async function local(route,body){
    try{
      const res=await direct(endpoint+route,{method:body?'POST':'GET',signal:AbortSignal.timeout(body?180000:7500),
        ...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})})
      if(!res.ok)throw Error()
      return await res.json()
    }catch{throw Error('浏览器无法访问本机 Ollama。请检查服务、浏览器本地网络权限和允许的来源，或使用桌面版。')}
  }
  async function request(action,text){
    if(action==='keyCreate')return create(text)
    if(action==='keyRemove'){await run('delete',text);return true}
    if(action==='cloudReview'){
      try{return await WebCloud.review(text,direct,resolveKey)}
      catch(e){
        if(e.message.includes('无法连接模型服务'))throw Error('浏览器连接失败。请检查网络、服务地址和跨域权限。若服务不接受网页直连，请使用桌面版。')
        throw e
      }
    }
    if(action==='models'||action==='review'){
      const installed=localModels(await local('/api/tags'))
      if(action==='models')return JSON.stringify(installed)
      const body=JSON.parse(text)
      if(!installed.some(m=>m.name===body.model))throw Error('该模型不在本机，请重新选择。')
      const result=await local('/api/chat',body)
      return result.message?.content||''
    }
    throw Error('该功能需要桌面版。')
  }
  return {request}
})()
