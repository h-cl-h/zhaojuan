// Immutable, read-only website. Sites enforces the site owner's access policy for every path.
const html=/*APP*/
const downloads=/*DOWNLOADS*/
const favicon=/*ICON*/
const files=/*FILES*/

function response(request,body,type,status=200,extra={}){
  return new Response(request.method==='HEAD'?null:body,{status,headers:{
    'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow',
    'Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
    ...extra
  }})
}
export default {
  fetch(request){
    if(!['GET','HEAD'].includes(request.method))return response(request,'Method not allowed','text/plain',405,{Allow:'GET, HEAD'})
    const route=new URL(request.url).pathname
    if(route==='/'||route==='/index.html')return response(request,html,'text/html; charset=utf-8')
    if(route==='/downloads'||route==='/downloads/')return response(request,downloads,'text/html; charset=utf-8')
    if(route==='/favicon.svg'||route==='/favicon.ico')return response(request,favicon,'image/svg+xml')
    if(Object.hasOwn(files,route)){
      const file=files[route]
      const data=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0))
      return response(request,data,file.type,200,{'Content-Disposition':'attachment; filename="'+file.name+'"','Content-Length':String(data.length)})
    }
    return response(request,'页面不存在。请返回照卷首页。','text/plain; charset=utf-8',404)
  }
}
