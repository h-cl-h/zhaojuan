'use strict'
const {execFile}=require('node:child_process')
const {randomUUID}=require('node:crypto')
const path=require('node:path'),fs=require('node:fs/promises')
const {chatURL}=require('./cloud.cjs')
const service='cn.zhaojuan.LocalNovel.api'
const validID=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
const fail='无法访问系统凭据，请解锁后重试，或在模型设置中重新填写 API Key。'
const missing='未找到已保存的密钥，请在模型设置中重新填写 API Key。'

// Secret input is piped to stdin. Never pass it in process arguments, logs or error messages.
function execute(file,args,input='',absent){
  return new Promise((resolve,reject)=>{
    const child=execFile(file,args,{encoding:'utf8',windowsHide:true,timeout:45000},(err,out,stderr)=>{
      if(!err)return resolve(out.trim())
      if(absent!==undefined&&err.code===absent&&!stderr.trim())return resolve('')
      if(file==='/usr/bin/security'&&err.code===44&&absent===44)return resolve('')
      reject(Error(err.code==='ENOENT'&&file==='secret-tool'?'请安装 libsecret 的 secret-tool 并解锁系统密钥环。':fail))
    })
    child.stdin.on('error',()=>{})
    child.stdin.end(input)
  })
}

function systemStore(dir){
  if(process.platform==='darwin'){
    const security='/usr/bin/security'
    const args=id=>['-s',service,'-a',id]
    return {
      async add(id,value){
        // Interactive security reads the base64 record from stdin. Verify the write.
        const command='add-generic-password -s '+service+' -a '+id+' -w '+value+'\n'
        // The interactive security command uses a 4 KiB line buffer and can silently truncate.
        if(command.length>=4095)throw Error('密钥或地址过长，请使用照卷 Mac 应用保存这套配置。')
        await execute(security,['-i'],command)
        if(await this.read(id)!==value){
          await this.remove(id)
          throw Error(fail)
        }
      },
      read:id=>execute(security,['find-generic-password',...args(id),'-w'],'',44),
      remove:id=>execute(security,['delete-generic-password',...args(id)],'',44)
    }
  }
  if(process.platform==='win32'){
    const root=path.join(dir,'api-keys')
    const shell=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
    function dpapi(method,value){
      const cmd="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; "+
        '$v=[Convert]::FromBase64String([Console]::In.ReadToEnd()); '+
        '$r=[Security.Cryptography.ProtectedData]::'+method+'($v,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); '+
        '[Console]::Write([Convert]::ToBase64String($r))'
      return execute(shell,['-NoProfile','-NonInteractive','-Command',cmd],value)
    }
    return {
      async add(id,value){
        const data=await dpapi('Protect',value)
        if(!data)throw Error(fail)
        await fs.mkdir(root,{recursive:true,mode:0o700})
        await fs.writeFile(path.join(root,id),data,{mode:0o600,flag:'wx'})
      },
      async read(id){
        const data=await fs.readFile(path.join(root,id),'utf8').catch(e=>{if(e.code==='ENOENT')return '';throw e})
        return data?dpapi('Unprotect',data):''
      },
      remove:id=>fs.rm(path.join(root,id),{force:true})
    }
  }
  const attrs=id=>['service',service,'account',id]
  return {
    add:(id,value)=>execute('secret-tool',['store','--label=照卷 API',...attrs(id)],value),
    read:id=>execute('secret-tool',['lookup',...attrs(id)],'',1),
    remove:id=>execute('secret-tool',['clear',...attrs(id)],'',1)
  }
}

// Only the review backend can read a stored key, and only for its original provider and URL.
function credentials(dir,store=systemStore(dir)){
  return {
    async create(text){
      if(text.length>16000)throw Error('密钥配置过长。')
      const {provider,base,key}=JSON.parse(text)
      if(typeof base!=='string'||base.length>1600||typeof key!=='string'||!/^[!-~]{1,4096}$/.test(key))throw Error('请检查接口地址和 API Key。')
      chatURL(provider,base)
      if(provider==='deepseek'&&base!=='https://api.deepseek.com')throw Error('DeepSeek 地址无效。')
      const id=randomUUID()
      await store.add(id,Buffer.from(JSON.stringify({provider,base,key})).toString('base64'))
      return id
    },
    async resolve(id,provider,base){
      if(!validID(id))throw Error(missing)
      const record=await store.read(id)
      if(!record)throw Error(missing)
      let entry
      try{entry=JSON.parse(Buffer.from(record,'base64').toString())}catch{throw Error(fail)}
      if(entry.provider!==provider||entry.base!==base)throw Error('服务地址已变更，请重新填写 API Key。')
      return entry.key
    },
    async remove(id){
      if(!validID(id))throw Error('密钥编号无效。')
      await store.remove(id)
      return true
    }
  }
}
module.exports={credentials}
