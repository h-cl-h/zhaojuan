'use strict'
// Run from a clean checkout. Only committed, reviewed files are packaged for download.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
process.chdir(path.join(__dirname,'..'))
const withMac=process.argv.includes('--with-mac')
const read=file=>fs.readFileSync(file,'utf8')
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024})
if(git('status','--porcelain','--untracked-files=no').length)throw Error('请先提交要发布的变更。')
const version=require('../release.cjs')()
const fileList=git('ls-files','-z').toString().split('\0').filter(Boolean)
if(fileList.some(f=>/(^|\/)(\.env.*|\.release|\.DS_Store|library\.json|previous\.json|inbox|api-keys|.*\.app|.*\.key|.*\.pem|.*\.zip|.*照卷备份.*\.json|发布到GitHub\.command)(\/|$)/i.test(f)))throw Error('发布文件中含有本机资料。')
const zip=(prefix,files,extra={})=>git('archive','--format=zip','--prefix='+prefix+'/',
  ...Object.entries(extra).map(([name,text])=>'--add-virtual-file='+prefix+'/'+name+':'+text),
  'HEAD','--',...files)
// The upload endpoint expects one plugin at the ZIP root. The CLI installs a separate marketplace.
const plugin=git('archive','--format=zip','--add-virtual-file=LICENSE:'+read('LICENSE'),
  'HEAD:integration/plugins/zhaojuan','--','.codex-plugin/plugin.json','.mcp.json','skills',
  'server.cjs','data-dir.cjs','edit.cjs','core.js','assistant.js')
const marketplace=zip('zhaojuan-marketplace',['integration','LICENSE'],{
  '插件安装.md':read('docs/插件安装.md'),'ChatGPT 接入与试用.md':read('docs/ChatGPT 接入与试用.md')
})
const desktop=zip('zhaojuan',['start.cjs','server','启动照卷.command','启动照卷.cmd','照卷.html','integration','LICENSE',
  'docs/使用说明.md','docs/插件安装.md','docs/ChatGPT 接入与试用.md'],{'README.md':read('site/launcher.md').replaceAll('](../docs/','](docs/')})
const offline=fs.readFileSync('照卷.html')
const dmg=withMac?fs.readFileSync('dist/zhaojuan-mac.dmg'):null
if(dmg&&dmg.toString('ascii',dmg.length-512,dmg.length-508)!=='koly')throw Error('无效的 Mac 安装包。')
const files={}
const assets=[
  ['plugin.zip','zhaojuan-plugin-'+version+'.zip',plugin,'application/zip'],
  ['marketplace.zip','zhaojuan-marketplace-'+version+'.zip',marketplace,'application/zip'],
  ['desktop.zip','zhaojuan-local-'+version+'.zip',desktop,'application/zip'],
  ['offline.html','zhaojuan-offline-'+version+'.html',offline,'application/octet-stream']
]
if(dmg)assets.push(['mac.dmg','zhaojuan-mac-'+version+'.dmg',dmg,'application/x-apple-diskimage'])
const output=(name,data)=>{
  const dest=path.join('dist/public',name)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.writeFileSync(dest,data)
}
for(const [suffix,name,buffer,type] of assets){
  const route='/files/zhaojuan-'+suffix
  files[route]={name,type,data:buffer.toString('base64')}
  output(route,buffer)
  console.log(name,buffer.length,createHash('sha256').update(buffer).digest('hex'))
}
const size=buf=>buf.length>=1048576?(buf.length/1048576).toFixed(1)+' MB':Math.ceil(buf.length/1024)+' KB'
const downloads=read('site/downloads.html').replace('<!--SCENE-->',()=>read('src/scene.svg'))
  .replace(/<!--MAC-START-->([\s\S]*?)<!--MAC-END-->/g,(_,section)=>dmg?section:'')
  .replace('{{MAC_SIZE}}',dmg?size(dmg):'')
  .replaceAll('{{VERSION}}',version).replace('{{PLUGIN_VERSION}}',version)
  .replace('{{PLUGIN_SIZE}}',size(plugin)).replace('{{DESKTOP_SIZE}}',size(desktop)).replace('{{OFFLINE_SIZE}}',size(offline))
const cloud=read('server/cloud.cjs').replace('Buffer.byteLength(text)','new TextEncoder().encode(text).length').replace('module.exports=','return ')
const models=read('server/ollama.cjs').split('function localModels(data)')[1].split('function validateRequest')[0]
const scripts='const WebCloud=(()=>{\n'+cloud+'\n})();\nfunction localModels(data)'+models+'\n'+read('site/browser.js')
const app=offline.toString().replace('<!--HOSTED-->',()=>'<script>\n'+scripts+'\n</script>')
  .replace("connect-src 'none'","connect-src https: http://127.0.0.1:11434")
  .replace('img-src data:',"img-src 'self' data:")
  .replace('<title>','<link rel="icon" href="/favicon.svg"><meta name="referrer" content="no-referrer"><title>')
const icon=read('src/app.js').match(/const logo='([^']+)'/)[1].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
output('index.html',app)
output('downloads/index.html',downloads)
output('favicon.svg',icon)
if(!dmg)fs.rmSync('dist/public/files/zhaojuan-mac.dmg',{force:true})
const marks={APP:app,DOWNLOADS:downloads,ICON:icon,FILES:files}
const worker=read('site/worker.mjs').replace(/\/\*(APP|DOWNLOADS|ICON|FILES)\*\//g,(_,k)=>JSON.stringify(marks[k])+';')
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.writeFileSync('dist/server/index.js',worker)
fs.writeFileSync('dist/.openai/hosting.json',JSON.stringify({d1:null,r2:null}))
console.log('Website',git('rev-parse','HEAD').toString().trim())
