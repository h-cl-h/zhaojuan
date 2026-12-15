const L=require('../src/core'),T=require('../src/assistant')
const ollama=require('../server/ollama.cjs')
;(async()=>{
 const list=JSON.parse(await ollama.run('models',''))
 const model=process.argv[2]||(list.length===1?list[0].name:null)
 if(!model)throw Error('请指定已安装的本地模型名。')
 console.log('Ollama',model)
 const db=L.build([{id:'1',title:'初见',body:'林雨今年十五岁。林雨坐在第三排靠窗。林雨的生日是三月四日。'}],[])
 const s='老师重新安排了座位。林雨坐在第二排靠窗。\n一年后，林雨今年十六岁。\n林雨的生日是五月六日。'
 const results=L.check(s,db)
 console.log('rules',results.conflicts.map(x=>[x.now.key,x.hint]))
 for(const x of results.conflicts){
  const p=T.localRequest(x,L.paragraphs({body:s}),model)
  const body=await ollama.run('review',JSON.stringify(p))
  console.log(x.now.key,T.parseResult(body,p))
 }
})()
