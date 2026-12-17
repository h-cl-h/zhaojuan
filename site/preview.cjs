'use strict'
// Preview only the packaged website on this computer. Never serve the source archive.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawn}=require('node:child_process')
const routes=new Map([
  ['/','index.html'],['/index.html','index.html'],['/downloads','downloads/index.html'],
  ['/downloads/','downloads/index.html'],['/downloads/index.html','downloads/index.html'],
  ['/favicon.svg','favicon.svg'],['/favicon.ico','favicon.svg']
])
for(const suffix of ['plugin.zip','marketplace.zip','desktop.zip','offline.html','mac.dmg']){
  const name='files/zhaojuan-'+suffix
  routes.set('/'+name,name)
}
const port=Number(process.env.ZJ_PREVIEW_PORT||17823)
const server=http.createServer((request,response)=>{
  const headers={'Cache-Control':'private, no-store','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'}
  const end=code=>{response.writeHead(code,headers);response.end()}
  if(request.headers.host!=='127.0.0.1:'+server.address().port)return end(403)
  if(!['GET','HEAD'].includes(request.method))return end(405)
  const name=routes.get(request.url.split('?')[0])
  if(!name)return end(404)
  const file=path.join(__dirname,'public',name)
  if(!fs.existsSync(file))return end(404)
  if(name.startsWith('files/')){
    headers['Content-Type']=name.endsWith('.zip')?'application/zip':name.endsWith('.dmg')?'application/x-apple-diskimage':'application/octet-stream'
    headers['Content-Disposition']='attachment; filename="'+path.basename(name)+'"'
  }else headers['Content-Type']=name.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8'
  headers['Content-Length']=fs.statSync(file).size
  response.writeHead(200,headers)
  if(request.method==='HEAD')response.end()
  else fs.createReadStream(file).on('error',()=>response.destroy()).pipe(response)
})
server.on('error',err=>{
  console.error(err.code==='EADDRINUSE'?'预览端口已占用。请先关闭之前的预览窗口。':'预览服务无法启动。')
  process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/'
  console.log('照卷网站本机预览  '+url+'\n仅供本机使用。按 Ctrl+C 结束。')
  if(!process.argv.includes('--no-open')){
    const [bin,...args]=process.platform==='win32'?['rundll32.exe','url.dll,FileProtocolHandler',url]:[process.platform==='darwin'?'open':'xdg-open',url]
    spawn(bin,args,{stdio:'ignore',windowsHide:true}).on('error',()=>{})
  }
})
