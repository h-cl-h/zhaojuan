'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const L=require('../src/core'),T=require('../src/assistant')
const chapter=(body,i=1,date='')=>({body,id:'c'+i,title:'第'+i+'章',date,ignored:[]})
const check=(before,after)=>L.check(after,L.build([chapter(before)],[])).conflicts.filter(x=>x.inferred)
const cases=[
 ['海岛从来不下雪。','她又回忆起童年在海岛堆雪人的日子。','海岛','降雪'],
 ['这座海岛从未下过雪。','后来回到海岛，她还记得和父亲一起堆过的雪人。','海岛','降雪'],
 ['青屿岛上终年无雪。','在青屿岛的童年里，孩子们常打雪仗。','青屿岛','降雪'],
 ['南湾镇从没下过雪。','旧照片里，南湾镇的屋顶覆盖着厚厚的积雪。','南湾镇','降雪'],
 ['青石村至今没有通电。','回到青石村，林青按亮了客厅的电灯。','青石村','供电'],
 ['松溪镇从来没有通火车。','林青在松溪镇登上了开往南方的列车。','松溪镇','铁路'],
 ['林青从小就不会游泳。','林青一头扎进河里，一口气游到了对岸。','林青','游泳'],
 ['程野是个文盲。','程野独自读完了那封家书。','程野','识字'],
 ['阿澄自幼双目失明。','阿澄一眼就认出了远处招牌上的小字。','阿澄','视力'],
 ['陆沉天生失聪。','陆沉听出了门外熟悉的脚步声。','陆沉','听力'],
 ['林晚是家里的独生女。','林晚的亲哥哥替她签了字。','林晚','兄弟姐妹'],
 ['顾川在事故中失去了左手。','顾川用左手握紧了杯子。','顾川','左手'],
 ['林青从未坐过飞机。','林青想起小时候，每次起飞前她总要系好安全带。','林青','乘机经历'],
 ['老宅没有地窖。','她提着灯走进了老宅的地窖。','老宅','地窖'],
 ['这家旅店里没有电梯。','回到旅店，他又坐电梯上楼了。','旅店','电梯'],
 ['听潮楼没有暗格。','他在听潮楼的墙边摸索许久，终于打开了暗格。','听潮楼','暗格'],
 ['阿绣从来没弹过琵琶。','阿绣回想起儿时弹琵琶的那段时光。','阿绣','过往经历'],
 ['周明从未修过钟表。','周明想起年轻时替街坊修过的钟表。','周明','过往经历']
]
for(const [a,b,name,key] of cases)test('隐含疑点 '+a+' → '+b,()=>{
 const issues=check(a,b)
 assert.equal(issues.length,1)
 const x=issues[0]
 assert.deepEqual([x.now.name,x.now.key],[name,key])
 assert.equal(b.slice(x.now.start,x.now.end),x.now.value)
 assert.equal(a.slice(x.old.start,x.old.end),x.old.value)
 assert.ok(x.hint.text.includes('隐含疑点'))
})
const snow='海岛从来不下雪。'
for(const s of ['她在北山堆雪人。','她在另一座海岛上堆雪人。','她离开海岛，去北方堆雪人。','海岛上没有人堆过雪人。','要是海岛下雪，她一定去堆雪人。','她梦见自己在海岛上堆雪人。','她在海岛上用棉花堆雪人。','她想在海岛堆雪人。','海岛上能堆雪人吗？','他们给海岛运来一车雪，孩子们在海岛上堆雪人。','海岛启用了造雪机。她在海岛上堆了个雪人。','海岛上卖的明信片印着孩子们堆雪人的画面。','海岛的孩子在北山打雪仗。','她在海岛没堆成雪人。'])
 test('排除 '+s,()=>assert.deepEqual(check(snow,s),[]))
for(const [a,b] of [
 ['海岛很少下雪。','她在海岛堆雪人。'],['海岛今天没下雪。','她回忆童年在海岛堆雪人。'],
 ['传说海岛从来不下雪。','她在海岛堆雪人。'],['如果海岛从来不下雪就好了。','她在海岛堆雪人。'],
 ['林青不会游泳。','林雨一口气游到了对岸。'],['林青不会游泳。','林青看着林雨游到了对岸。'],
 ['林青不会游泳。','林青学会了游泳。\n林青游到了对岸。'],
 ['程野不识字。','程野请妹妹读完了那封信。'],['林晚是独生女。','林晚的表哥来看她。'],
 ['林晚是独生女。','林晚亲哥哥的脸颊。'],['陆沉失聪了。','失聪前，陆沉听到了脚步声。'],
 ['顾川失去了左手。','顾川用左手的假肢握紧了杯子。'],['老宅没有地窖。','她走进了邻居家的地窖。'],
 ['青石村不通电。','青石村后来接通了电网。\n林青在青石村打开了电灯。'],
 ['阿绣从没弹过琵琶。','阿绣第一次弹琵琶。'],['林青从未坐过飞机。','林青第一次登机，系好了安全带。']
])test('不同对象或可解释 '+b,()=>assert.deepEqual(check(a,b),[]))
test('别名、设定卡、同章引用、跨章时间与规则隔离',()=>{
 const cards=[{id:'a',name:'青屿岛',aliases:['青屿'],key:'规则',value:'从来不下雪'}]
 const db=L.build([],cards)
 assert.equal(L.check('他在青屿堆雪人。',db).conflicts[0].old.id,'a')
 const same=L.check('海岛从来不下雪。\n回忆里她在海岛堆雪人。',L.build([],[])).conflicts[0]
 assert.equal(same.old.row.cid,'@')
 assert.equal(same.row.no,2)
 const dated=L.build([chapter('青石村没有通电。',1,'2025-01-01')],[])
 assert.equal(L.check('青石村的孩子打开了电灯。',dated,{date:'2020-03-01'}).conflicts.length,0)
 assert.equal(L.check('青石村的孩子打开了电灯。',dated).conflicts.length,1)
 L.check('青石村接通了电网。',dated)
 assert.equal(L.check('青石村的孩子打开了电灯。',dated).conflicts.length,1)
})
test('全书、单章和工具调用提供相同依据，忽略记录不被重查复活',()=>{
 const chapters=[chapter('开场。'),chapter('海风很热。\n'+snow,2),...Array.from({length:201},(_,i)=>chapter('潮水退了。',i+3))]
 const draft=chapter('她拆开信封。\n回忆里她小时候曾在海岛堆过雪人。林青的生日是五月三日。',204)
 chapters[0].body='林青的生日是九月七日。'
 const book={chapters,draft,cards:[]}
 const list=T.scan(book).items
 assert.equal(list.length,2)
 const [x,y]=list
 assert.equal(x.old.row.title,'第2章');assert.equal(x.old.row.no,2)
 assert.equal(y.now.key,'生日')
 assert.deepEqual(L.check(draft.body,L.build(chapters,[])).conflicts.map(i=>i.id),list.map(i=>i.id))
 assert.match(T.run(book,'novel_check',{chapter:0}).items[0].assessment,/隐含疑点/)
 draft.ignored=[x.id]
 assert.equal(T.run(book,'novel_review',{}).total,1)
})

// 第二组使用改写、多人物、代词和场景切换。
const variations=[
['海岛从来不下雪。',['她回想起小时候在岛上堆雪人的事。','她又想起海岛的那个冬日。那时她和小姨在那儿堆了一个雪人。','海岛上，她记得的只有冬天的那场大雪。','那年她回到海岛。小伙伴们玩起了打雪仗的游戏。','林青回到海岛，想起童年常和同学在这里堆雪人。','十岁那年，海岛的雪下了一整夜。','回忆里，海岛曾落过一场大雪。'],['她回忆起童年在海岛没能堆雪人的遗憾。','离开海岛后，他们在哈尔滨一起堆雪人。','他在海岛听说孩子们在北京堆雪人。','她回到海岛。第二年冬天在故乡堆雪人。','海岛上，孩子们说要去堆雪人。','他问海岛的朋友：“你小时候堆过雪人吗？”','她在海岛的客厅，脑海里浮现了哈尔滨街头堆雪人的画面。','海岛上堆的雪人是用白沙做的。','在海岛堆雪人只是他的幻想。','海岛上从来都没有下过雪。','她回想起在海岛堆雪人的梦。','他在海岛上给女儿讲了一个堆雪人的故事。','朋友送给她一张在海岛堆雪人的合成照。']],
['这座海岛从来都不下雪。',['她回忆起童年在海岛堆雪人。'],[]],
['岛上从来不下雪。',['小时候我们常在这座岛上堆雪人。'],[]],
['苍鹭岛有个古老的规矩，这里从不下雪。',['她在苍鹭岛打雪仗。'],[]],
['林青从小不识字。',['林青拆开信封，默默把信从头到尾读了一遍。','林青接过信。他读完了信。'],['林青站在边上，林雨读完了信。','林青站在边上，听她读完了信。','林青听妹妹读完了信。','林青的弟弟读完了家书。','林青的同桌替他读完了信。']],
['林青是独生女。',['林青的亲妹妹进门了。','林青父母又谈到她的亲哥哥。'],['林青认了个干哥哥。','林青望着小雨的亲哥哥。','林青抱住了小雨的亲哥哥。']],
['老宅没有阁楼。',['她回到老宅，顺着旧木梯爬上了阁楼。'],['她从老宅的照片里找不到阁楼。','老宅不是没有阁楼。','她在老宅外，走进另一栋房子的阁楼。']],
['周远不会游泳。',['周远纵身一跃，奋力游向岸边。'],['周远曾经不会游泳。后来周远学会了游泳。周远游到了对岸。','周远的朋友一口气游到了对岸。','周远站在岸边，林青游向对岸。']],
['林雨从来没下过围棋。',['林雨回忆起当年和祖父下围棋的日子。'],['林雨终于学着下围棋。']],
['林青的左手早在事故中就被截掉了。',['林青伸出左手握住门把。'],[]],
['南城一年到头从不下雪。',['她回想起小时候在南城打雪仗的日子。'],[]],
['北河镇自古以来就不曾下过雪。',['她回想起小时候在北河镇打雪仗的日子。'],[]],
]
for(const [before,yes,no] of variations){
  for(const text of [...yes,...no])test('语境 '+text,()=>{
    assert.equal(check(before,text).length,yes.includes(text)?1:0)
  })
}
test('不把别处的雪、传闻、童话或计划当实景，也不跨人物承接动作',()=>{
 for(const text of ['她想起小时候在青岛上学时打雪仗。','海岛上有人说，如果明天下雪，我们就去堆雪人。','他站在海岛上，望着远方北山的积雪。','海岛上没有积雪。','海岛上几乎不下雪。','海岛上很少下雪。','海岛的孩子们在外地堆了个雪人。','海岛上，她读完了关于打雪仗的童话。'])
   assert.equal(check(snow,text).length,0,text)
 assert.equal(check('林青不会游泳。','林青看着周明，他已经游到了对岸。').length,0)
 assert.equal(check('林青不会游泳。','林青跟着教练学会了游泳。后来，林青游到了对岸。').length,0)
})
test('显式写清地点和人物时，按各自状态和别名核对',()=>{
 const db=L.build([chapter('海岛从来不下雪。望月岛从来不下雪。林青不会游泳。')],[{name:'林青',key:'年龄',value:'十六岁',aliases:['小青']}])
 const x=L.check('从前在望月岛，每年大家都打雪仗。小青奋力游到了对岸。',db)
 assert.deepEqual(x.conflicts.map(x=>x.now.name),['望月岛','林青'])
})
test('地点经历可由童年生活推断，不把目的地、别人的行程或第一次旅行算成往事',()=>{
 const a='林青从来没去过南塘。'
 assert.equal(check(a,'林青回想起小时候在南塘河边放风筝的日子。').length,1)
 assert.equal(check('林青从未到过临海镇。','林青记起儿时住在临海镇的老房子。').length,1)
 for(const text of ['林青第一次来到南塘。','林青小时候想去南塘。','林青回忆起小时候住在北庄。','林青回忆起弟弟曾经在南塘生活。','林青回想起那年在南塘路买的衣服。'])
  assert.equal(check(a,text).length,0,text)
})
test('设定中的备注不移花接木，省略地名时须有清晰的上文',()=>{
 const db=L.build([],[{name:'东平村',key:'备注',value:'北山村一直没有通电',aliases:[]}])
 assert.equal(L.check('东平村的孩子打开了电灯。',db).conflicts.length,0)
 assert.equal(check(snow,'从海岛去了长白山，孩子们打雪仗。').length,0)
 assert.equal(check(snow,'在海岛上，我看见远处雪山的积雪。').length,0)
})
test('明确的时间线从指定段落解除限制，倒叙仍按原时间核对',()=>{
 const old=chapter('林青不会游泳。',1,'2020-01-01')
 const scene=chapter('林青奋力游到对岸。\n林青游到了对岸。',2,'2022-01-01')
 scene.changes=[{id:'event',name:'林青',key:'游泳',value:'已学会游泳',kind:'可变',para:2}]
 const db=L.build([old,scene],[])
 assert.deepEqual(db.reviews.map(x=>x.row.no),[1])
 assert.deepEqual(L.check(scene.body,L.build([old],[]),scene).conflicts.map(x=>x.row.no),[1])
 assert.equal(L.check('林青游到对岸。',db,{date:'2023-01-01'}).conflicts.length,0)
 assert.equal(L.check('林青游到对岸。',db,{date:'2021-01-01'}).conflicts.length,1)
})
test('同一章内多次核对不修改索引，出现不同限制时各保留一条证据',()=>{
 const db=L.build([chapter('林青不识字。海岛从来不下雪。')],[])
 for(let i=0;i<2;i++){
   const r=L.check('林青回想起童年在海岛打雪仗的日子。林青打开信封，独自读完了那封信。',db)
   assert.deepEqual(r.conflicts.map(x=>x.now.name),['海岛','林青'])
 }
})
for(const a of ['这座岛从来不下雪。','整座海岛从来不下雪。','这片海岛终年温暖，从来没有下过雪。','这座岛从不下雪。'])
 test('岛屿限定词及省略主语 '+a,()=>assert.equal(check(a,'她回想起小时候在岛上堆雪人的事。').length,1))
test('岛屿指代有歧义时保守处理，明确点名时仍可判断',()=>{
 const a='海岛从来不下雪。望月岛从来不下雪。'
 assert.equal(check(a,'他在岛上堆了个雪人。').length,0)
 assert.equal(check(a,'他在海岛堆了个雪人。').length,1)
 assert.equal(check('如果这片海岛终年温暖，从来不下雪。','她回忆起在海岛堆雪人。').length,0)
})
test('习惯性否定并不代表动作永远不可能，避免把过去和当前倒置',()=>{
 for(const text of ['失去左手前，顾川用左手握住杯子。','顾川在失去左手之前用左手握住杯子。'])
   assert.equal(check('顾川失去了左手。',text).length,0,text)
 assert.equal(check('陆沉失聪了。','陆沉回忆起失聪之前听过的歌声。').length,0)
})
test('临时的停电与长期缺少供电分开，邻近的自备电源能解释用电',()=>{
 const none='远山村一直没有电。'
 assert.equal(check(none,'远山村的孩子按亮了电灯。').length,1)
 assert.equal(check(none,'远山村有了发电机。孩子们在远山村打开了电灯。').length,0)
 assert.equal(check('远山村昨晚停电了。','清早，远山村的孩子按亮了电灯。').length,0)
})
test('真实活动与否定或出行意愿分开，未声称不可能的天气不触发',()=>{
 for(const phrase of ['海岛冬天也会下雪。','海岛从来不是不下雪。','海岛上并非从来不下雪。','海岛今年不下雪。'])
   assert.equal(check(phrase,'林青曾在海岛打雪仗。').length,0)
 for(const body of ['孩子们真想在海岛堆个雪人。','如果能在海岛堆雪人就好了。','在海岛她从没打过雪仗。'])
   assert.equal(check(snow,body).length,0,body)
})
