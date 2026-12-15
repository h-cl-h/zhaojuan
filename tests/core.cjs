const test=require('node:test')
const assert=require('node:assert/strict')
const L=require('../src/core')
const ch=(body,i=0)=>({id:'c'+i,title:'第'+(i+1)+'章',body})
const card=(name,key,value,aliases=[])=>({id:'id'+name+key,name,key,value,aliases})
const tags=t=>L.extract(t).map(f=>[f.name,f.key,f.value])
test('识别常见中文、英文和 Markdown 章节，保留卷首原文',()=>{
  const text='书名\r\n# 第一章 海\r\n某日。\r\n第2章 回信\r\n后来。\r\nChapter 3\r\n结束。'
  assert.deepEqual(L.split(text,'小说').map(x=>x.body),['书名','某日。','后来。','结束。'])
  assert.equal(L.split(text,'小说',false).length,1)
  assert.equal(L.split('没有标题的文字。','小说')[0].title,'小说')
})
test('句内连续属性与单位，保留原文索引',()=>{
  const s='   林雨，女，十五岁，身高 163 厘米，生日是 3月 5日。'
  const f=L.extract(s)
  assert.deepEqual(f.map(x=>[x.name,x.key]),[['林雨','年龄'],['林雨','身高'],['林雨','生日']])
  for(const x of f)assert.equal(s.slice(x.start,x.end),x.value)
  const db=L.build([ch(s)],[])
  assert.equal(L.check('林雨今年15岁，身高一米六三，生日是三月五号。',db).conflicts.length,0)
  assert.equal(L.check('林雨今年16岁，身高1.65米，生日是三月八号。',db).conflicts.length,3)
})
test('中文数字、座位、人物别名及父母职业',()=>{
  const db=L.build([ch('周远坐在第三排第二列。\n周远的爸爸是医生。')],[card('周远','年龄','17岁',['小远'])])
  const r=L.check('小远坐在第3排第2列。小远的父亲是一名船长。小远今年十八岁。',db)
  assert.deepEqual(r.conflicts.map(x=>[x.now.key,x.old.value]),[['父亲的职业','医生'],['年龄','17岁']])
  assert.equal(r.conflicts[0].old.row.no,2)
  assert.equal(L.check('小远的父亲不是老师。小远坐在第3排第2列。',db).conflicts.length,0)
})
test('全书检查沿时间顺序，每章与单独打开时结果一致',()=>{
  const cs=['沈知夏身高一米六。','沈知夏身高160厘米。','沈知夏身高1.65米。','沈知夏身高一米六五。沈知夏身高一米六四。'].map(ch)
  const db=L.build(cs,[])
  assert.equal(db.reviews.length,2)
  assert.equal(db.reviews[0].cid,'c2')
  for(let i=0;i<cs.length;i++){
    const report=L.check(cs[i].body,L.build(cs.slice(0,i),[]))
    assert.deepEqual(report.conflicts.map(x=>x.id),db.reviews.filter(x=>x.cid===cs[i].id).map(x=>x.id))
  }
  const canon=L.build(cs,[card('沈知夏','身高','160厘米')])
  assert.equal(canon.latest.get(L.valueKey('沈知夏','身高')).value,'160厘米')
})
test('同章对照、家庭信息、职业、颜色和自定义设定',()=>{
  const r=L.check('林雨今年十五岁。林雨今年十六岁。',L.build([],[]))
  assert.equal(r.conflicts[0].old.row.cid,'@')
  assert.deepEqual(tags('沈清的母亲叫陈云。沈清的父亲是一名律师。'),[['沈清','母亲','陈云'],['沈清','父亲的职业','律师']])
  assert.deepEqual(tags('林晚是个老师。林晚的眼睛是蓝色。'),[['林晚','职业','老师'],['林晚','瞳色','蓝色']])
  const db=L.build([],[card('林晚','座右铭','山高路远'),card('怀表','颜色','蓝色')])
  assert.equal(L.check('林晚的座右铭是知行合一。怀表是红色的。',db).conflicts.length,2)
})
test('关键词检索、指定原文、字符上限',()=>{
  const db=L.build([ch('周远的背包里有一枚银币。\n小远坐在海边等人。\n海风吹来。')],[card('周远','备注','入夜前必须回去。',['小远'])])
  assert.equal(L.search('周远 海边',db).length,1)
  assert.equal(L.search('银币',db)[0].no,1)
  assert.ok(L.related('银币',db).length)
  const params={db,plan:'写海边一幕',pins:[L.rowID(db.rows[0])],tail:'明月升起。'}
  const p=L.pack({...params,limit:900})
  assert.ok(p.text.includes('指定原文')&&p.text.includes('银币'))
  for(const limit of [300,500,1000,4500]){
    const out=L.pack({...params,limit,tail:'夜🌙'.repeat(3500)})
    assert.ok(out.used<=limit)
    assert.equal(Array.from(out.text).length,out.used)
  }
})
test('长篇导入、最后一章与首章的信息匹配',()=>{
  const cs=Array.from({length:240},(_,i)=>ch((i===0?'苏宁的母亲叫张敏。\n':'')+'小径向远处延伸，山头笼罩着薄雾。晚风拂过，院子里一片寂静。\n'.repeat(150),i))
  const db=L.build(cs,[])
  const matches=L.check('苏宁的母亲叫宋佳。',db).conflicts
  assert.equal(matches[0].old.row.cid,'c0')
  assert.equal(matches[0].old.value,'张敏')
  assert.equal(L.search('张敏',db).length,1)
})
test('优先带入点名人物的早期信息，同时保留来源',()=>{
  const db=L.build([ch('苏宁的母亲叫张敏。'),ch('顾晓今年十七岁。',1)],[])
  const info=L.pack({db,plan:'写苏宁回家和母亲重逢的一幕',query:'顾晓',tail:'顾晓很早就到了。'.repeat(60),limit:480})
  assert.match(info.text,/第1章 \/ 第1段/)
  assert.match(info.text,/张敏/)
  assert.ok(info.used<=480)
})
