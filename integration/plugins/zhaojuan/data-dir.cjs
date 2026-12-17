'use strict'
const os=require('node:os'),path=require('node:path')
function dataDir(platform=process.platform,home=os.homedir(),env=process.env){
  if(platform==='darwin')return path.join(home,'Library','Application Support','ZhaoJuan')
  if(platform==='win32')return path.win32.join(env.APPDATA||path.win32.join(home,'AppData','Roaming'),'ZhaoJuan')
  return path.join(env.XDG_DATA_HOME||path.join(home,'.local','share'),'ZhaoJuan')
}
// A shared lock covers the read/compare/rename sequence in both desktop runtimes and MCP.
dataDir.withWriter=(dir,fn)=>{
  const fs=require('node:fs'),lock=path.join(dir,'.writer')
  try{fs.mkdirSync(lock,{mode:0o700})}catch(e){
    if(e.code!=='EEXIST')throw e
    if(Date.now()-fs.statSync(lock).mtimeMs<300000)throw Error('书库正在保存，请稍后重试。')
    fs.rmdirSync(lock)
    fs.mkdirSync(lock,{mode:0o700})
  }
  try{return fn()}finally{fs.rmdirSync(lock)}
}
module.exports=dataDir
