'use strict'
const os=require('node:os'),path=require('node:path')
function dataDir(platform=process.platform,home=os.homedir(),env=process.env){
  if(platform==='darwin')return path.join(home,'Library','Application Support','ZhaoJuan')
  if(platform==='win32')return path.win32.join(env.APPDATA||path.win32.join(home,'AppData','Roaming'),'ZhaoJuan')
  return path.join(env.XDG_DATA_HOME||path.join(home,'.local','share'),'ZhaoJuan')
}
module.exports=dataDir
