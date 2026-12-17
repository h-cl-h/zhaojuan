'use strict'
const fs=require('node:fs'),path=require('node:path')

// Release labels are shared by the Mac app, HTML, plugin and downloads.
// Only validate the current checkout. Historical packages are immutable.
function releaseVersion(root=__dirname){
  const read=file=>fs.readFileSync(path.join(root,file),'utf8')
  const app=read('mac/Info.plist').match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]*)<\/string>/)?.[1]
  const plugin=JSON.parse(read('integration/plugins/zhaojuan/.codex-plugin/plugin.json')).version
  const valid=/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
  for(const [name,v] of [['应用',app],['插件',plugin]]){
    if(typeof v!=='string'||!valid.test(v))throw Error(name+'版本号须为无前导零的三段式数字，例如 3.0.1。')
  }
  if(app!==plugin)throw Error('应用和插件的版本号不一致，请检查 Info.plist 和 plugin.json。')
  return app
}
module.exports=releaseVersion
