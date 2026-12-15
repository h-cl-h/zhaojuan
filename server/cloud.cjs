'use strict'
// Never return stored credentials or raw server errors to the browser.
function chatURL(provider,base){
  if(provider==='deepseek')return 'https://api.deepseek.com/chat/completions'
  if(provider!=='compatible')throw Error('未知接口类型。')
  let url
  try{url=new URL(base)}catch{throw Error('请填写完整的 API 基础地址。')}
  if((url.protocol!=='https:'&&!(url.protocol==='http:'&&url.hostname==='127.0.0.1'))||url.username||url.password||url.search||url.hash)throw Error('请使用不含密钥和参数的 HTTPS 地址。')
  url.pathname=url.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions'
  return url.href
}
async function review(text,send=fetch,resolveKey){
  if(typeof text!=='string'||Buffer.byteLength(text)>100000)throw Error('复核材料过长。')
  const {provider,base,keyId,key:typed,payload}=JSON.parse(text)
  const url=chatURL(provider,base)
  const key=typed||await resolveKey?.(keyId,provider,base)
  if(!key||typeof key!=='string'||/[\s\r\n]/.test(key)||key.length>4096)throw Error('请在模型设置中填写有效的 API Key。')
  if(!payload?.model||payload.stream!==false||payload.messages?.length!==2)throw Error('无效的模型请求。')
  let res
  try{
    res=await send(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},
      body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(120000)})
  }catch{throw Error('无法连接模型服务，请检查地址或网络。已阻止重定向。')}
  const errors={400:'模型或参数不受支持',401:'密钥无效',402:'账户余额不足',403:'没有访问权限',404:'接口地址或模型不存在',422:'参数不受支持',429:'请求过于频繁或额度不足'}
  if(!res.ok)throw Error('接口返回 '+res.status+'，'+(errors[res.status]||'请稍后重试')+'。')
  let content
  try{content=(await res.json()).choices[0].message.content}catch{}
  if(typeof content!=='string'||!content.trim())throw Error('模型返回内容为空，请检查模型和输出格式。')
  if(key.length>=8&&content.includes(key))throw Error('接口返回了敏感内容，已拒绝显示。')
  return content
}
module.exports={chatURL,review}
