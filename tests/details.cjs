'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const L=require('../src/core'),T=require('../src/assistant')
const chapter=(body,i=0)=>({id:'story-'+i,title:'第'+(i+1)+'章',body,ignored:[],changes:[]})
const notes=(list,cards=[])=>L.build(list.map(chapter),cards).reviews.filter(x=>x.detail)
const pairs=[
  ['耳后的痣','店门口风大，秋棠左耳垂下那颗痣被发丝遮住了。','她递过竹篾。秋棠右耳垂下的小痣露了出来。','秋棠','右耳垂','左耳垂'],
  ['腕上的旧伤','清河的右腕上留着一道旧疤。','袖口往上缩了半寸，清河左手腕那道伤疤硌在桌沿。','清河','左手腕','右腕'],
  ['眉梢的伤痕','窗边，沈玉左眉尾有一道浅疤。','他没看钟，只看见沈玉右眉梢那条疤随着笑意抬了起来。','沈玉','右眉梢','左眉尾'],
  ['刻字','她收起那枚鱼尾印，印底刻着一个“桐”字。','那枚鱼尾印又落回桌面，印底的“梧”字沾了朱泥。','鱼尾印','梧','桐'],
  ['缝边绣字','阿锦拿起那只素绢荷包，角上绣了个「穗」字。','她把素绢荷包递过来，角上的「稷」字已经磨得发白。','素绢荷包','稷','穗'],
  ['刻在物件上的短语','没有灯，只有那把松纹锁上刻着“听潮”。','倒映在水里的松纹锁上刻着“闻潮”，字都歪了。','松纹锁','闻潮','听潮'],
  ['物件转交','谢棠把那枚青雀符交给了闻舟保管。','趁人说话，谢棠从袖中摸出了那枚青雀符。','青雀符','谢棠','闻舟']
]
for(const [label,first,last,name,now,old] of pairs)test(label+'，保留原文与位置',()=>{
  const list=[first,'半盏茶凉了。',last],r=notes(list)
  assert.equal(r.length,1)
  const x=r[0]
  assert.ok(x.inferred)
  assert.deepEqual([x.now.name,x.now.value,x.old.value],[name,now,old])
  assert.equal(last.slice(x.now.start,x.now.end),now)
  assert.equal(first.slice(x.old.start,x.old.end),old)
  assert.equal(x.old.row.cid,'story-0')
})
test('不把他人的痣或同一个人的不同特征当成同一处',()=>{
 const first='秋棠左耳垂下那颗痣被发丝遮住了。'
 for(const line of ['秋棠抬手把头发别到右耳后。','春绫右耳垂下也有颗痣。','她摸了摸秋棠右耳垂的耳环。','秋棠右耳垂下有道新疤。','秋棠两边耳垂都有痣。','秋棠右耳垂下又多了一颗痣。','她梦见秋棠右耳垂下那颗痣不见了。','秋棠右耳垂下根本没有痣。','秋棠右耳垂下还有一颗痣。','秋棠左耳垂下的小痣露了出来。'])
   assert.deepEqual(notes([first,line]),[],line)
})
test('同名异物、正反面、重刻、引用和换物要分开',()=>{
 const first=pairs[3][1]
 for(const line of ['另一枚鱼尾印，印底刻着一个“梧”字。','那枚鱼尾印，侧面刻着“梧”字。','他换了一枚鱼尾印，印底刻着“梧”字。',
  '那枚鱼尾印，印底重新刻着“梧”字。','她收起那枚鱼尾印。有人说了个“梧”字。','她收起那枚鱼尾印，印底刻着“桐”字。'])
   assert.deepEqual(notes([first,line]),[],line)
})
test('追踪两次交接，用最近的收件人和章段作依据；已归还、借用他物或否定不报',()=>{
 const list=[pairs[6][1],'等驿卒走远，闻舟又把青雀符转交给陆宁。']
 const r=notes([...list,'天光未亮。\n闻舟自怀里取出青雀符。'])
 assert.equal(r.length,1)
 assert.equal(r[0].old.row.cid,'story-1')
 assert.equal(r[0].old.value,'陆宁')
 assert.equal(r[0].row.no,2)
 for(const line of ['陆宁从怀中取出青雀符。','闻舟没有取出青雀符。','闻舟从怀中取出另一枚青雀符。','闻舟看着陆宁取出青雀符。','闻舟从怀中取出青雀符的拓本。'])
  assert.deepEqual(notes([...list,line]),[],line)
 assert.deepEqual(notes([...list,'陆宁把青雀符还给了谢棠。',pairs[6][2]]),[])
})
test('同一名称跨章反复出现后，发现一个字的偏差，不能用后文给前文定性',()=>{
 const a=['她转进了落桐巷。','落桐巷有个卖豆腐的。','从落桐巷出来，天还没亮。']
 const b='他们穿过落梧巷，停在桥头。'
 const r=notes([...a,b])
 assert.equal(r.length,1)
 assert.deepEqual([r[0].old.value,r[0].now.value],['落桐巷','落梧巷'])
 assert.deepEqual(notes([a[0],b]),[])
 assert.deepEqual(notes([b,...a]),[])
 assert.deepEqual(notes([...a,'隔壁新修的另一条落梧巷也通车了。']),[])
 assert.deepEqual(notes([...a,b],[{id:'e',name:'落桐巷',key:'备注',value:'同一地点',aliases:['落梧巷']}]),[])
})
test('专名不限于固定地名表，比较作者自己起的书名和题名',()=>{
 const a=['翻开《南浦织云录》。','《南浦织云录》的最后一页撕掉了。','他还在找《南浦织云录》。']
 const r=notes([...a,'架上只剩一本《南浦织雪录》。'])
 assert.equal(r.length,1)
 assert.equal(r[0].now.value,'南浦织雪录')
})
test('全文与单章结果、别名、忽略记录、临时试算和时间顺序',()=>{
 const cards=[{id:'i',name:'秋棠',aliases:['阿棠'],key:'备注',value:'旧识'}]
 const chapters=[chapter(pairs[0][1])],draft=chapter('阿棠右耳垂下那颗痣隐隐可见。',1)
 const db=L.build(chapters,cards),book={chapters,draft,cards}
 const list=T.scan(book).items
 assert.equal(list.length,1)
 assert.equal(list[0].now.name,'秋棠')
 for(let i=0;i<3;i++)assert.deepEqual(L.check(draft.body,db,draft).conflicts.map(x=>x.id),list.map(x=>x.id))
 draft.ignored.push(list[0].id)
 assert.equal(T.run(book,'novel_review',{}).total,0)
 draft.ignored=[]
 chapters[0].date='2025-01-01';draft.date='2024-10-01'
 assert.equal(T.scan(book).items.length,0)
})
test('对白、年龄修饰语、轮班和左右部位不可互相冒充人物属性',()=>{
 const list=['悄悄的笑道：“你慢点。”她年方五岁。阿明左手腕有道疤。','悄悄的笑道：“天快亮了。”年方十六岁。阿明右手腕露了出来。']
 assert.equal(L.build(list.map(chapter),[]).reviews.length,0)
 for(const s of ['年方五岁。','我们共是两班，一班四个。','悄悄的笑道：“走吧。”','周瑞家的道：“回去了。”','就说我的话：不用等我。'])
   assert.deepEqual(L.extract(s),[],s)
 assert.equal(L.extract('钟明的座右铭：知行合一。')[0].value,'知行合一')
 assert.equal(L.extract('钟明的惯用手是左手。')[0].key,'惯用手')
})
test('孤立的写法不会取代稳定的前文，避免后面反向提醒',()=>{
 const [_,a,b]=pairs[0]
 assert.equal(notes([a,b,a]).length,1)
 assert.equal(notes([a,b,a])[0].old.row.cid,'story-0')
})
test('普通处所和带动词的两字地名不按专名处理',()=>{
 for(const [a,b] of [['书房里','厨房里'],['见贾府','进贾府'],['们两府','们甄府']])assert.deepEqual(notes([a,a,a,b]),[])
 assert.equal(L.extract('周宁的电话：12345678。')[0].value,'12345678')
})
test('已交还时不再追问，不同人手里的同名印章也不能串在一起',()=>{
 assert.deepEqual(notes(['阿棠的鱼尾印上刻着“山”。','青玉的鱼尾印上刻着“海”。']),[])
})
test('间接方位跨章串联，两段证据缺一不可，反向表述等价',()=>{
 const a='太阳刚刚升起。药铺在戏楼东边。',b='旧书局坐落在药铺的东侧。'
 const tail='天还早，他正往戏楼西边的旧书局去。'
 const hits=notes([a,b,tail])
 assert.equal(hits.length,1)
 const x=hits[0]
 assert.equal(tail.slice(x.now.start,x.now.end),'西边')
 assert.match(x.hint.text,/戏楼.*药铺.*旧书局/)
 assert.deepEqual(new Set([x.old.row.cid,x.via.row.cid]),new Set(['story-0','story-1']))
 for(const text of ['他正往戏楼东边的旧书局去。','戏楼在旧书局西边。','他梦见戏楼西边的旧书局。','他正往戏楼西边的旧银楼去。','旧书局搬到了戏楼西侧。','旧书局在戏楼北边。'])
  assert.deepEqual(notes([a,b,text]),[],text)
 assert.deepEqual(notes([a,tail]),[])
 assert.deepEqual(notes([b,tail]),[])
 assert.deepEqual(notes([a,'旧书局坐落在药铺北边。',tail]),[])
 assert.deepEqual(notes([a,b,'旧书局搬到了戏楼西侧。',tail]),[])
})
test('直接方位也可反向核对，试算不回写，不跨时空',()=>{
 const a=chapter('白塔北边是竹林。'),tail=chapter('竹林北侧的白塔已蒙了灰。',1)
 const db=L.build([a],[])
 assert.equal(L.check(tail.body,db,tail).conflicts.length,1)
 assert.deepEqual(L.check('竹林南侧的白塔已蒙了灰。',db,tail).conflicts,[])
 a.date='2025-01-01';tail.date='2022-01-01'
 assert.equal(L.build([a,tail],[]).reviews.length,0)
})
test('倒装的眉尾旧伤、跨分句的笔直行程和视线中的相对位置',()=>{
 const a='温梨右眉梢有一条伤疤。'
 assert.equal(notes([a,'那条旧疤斜穿过温梨的左眉尾。']).length,1)
 const b='望楼位于驿馆的东边。'
 assert.equal(notes([b,'马车从驿馆一路往西，停在望楼前。']).length,1)
 assert.equal(notes([b,'大家都望向驿馆西边的望楼。']).length,1)
 for(const text of ['他从驿馆一路往东，停在望楼前。','他从驿馆往西，绕了一圈才停在望楼前。','他从驿馆一路往西。马车停在望楼前。','他从驿馆一路往西，停在另一个望楼前。','若是从驿馆一路往西，停在望楼前。'])
   assert.deepEqual(notes([b,text]),[],text)
})
test('常见姓氏起头且反复作为人名使用的称呼，不能把称谓和普通词当人名',()=>{
 const a=['周明川说罢便走了。','林子里只剩下周明川。','只有周明川还在等。']
 const r=notes([...a,'那人托周鸣川还书。'])
 assert.equal(r.length,1)
 assert.equal(r[0].now.key,'人名')
 assert.deepEqual(notes([...a,'那人托周鸣川还书。'],[{name:'周明川',key:'备注',value:'别名',aliases:['周鸣川']}]),[])
 for(const [line,diff] of [['王夫人问起昨夜的事。','王家人问起昨夜的事。'],['周围的树都落了叶。','周边的树都落了叶。'],['陈家村有水。','陈庄村有水。']]){
  const r=notes([line,line,line,diff]);assert.equal(r.filter(x=>x.now.key==='人名').length,0)
 }
})
test('同句明确地点与其动作同时高亮',()=>{
 const a=chapter('闻风岛常年不下雪。'),b=chapter('他想起了小时候在闻风岛滚雪球的事。',1)
 const [x]=L.build([a,b],[]).reviews
 assert.equal(x.now.value,'闻风岛滚雪球')
 assert.equal(b.body.slice(x.now.start,x.now.end),x.now.value)
})
test('超长段落的工具摘要覆盖实际疑点和两处依据',()=>{
 const padding='树影落了满街。'.repeat(190)
 const chapters=['钟楼在石桥的南边。','书院位于钟楼南侧。','他走到石桥北侧的书院。'].map((s,i)=>chapter(padding+s+padding,i))
 const [r]=T.run({chapters,cards:[],draft:{body:''}},'novel_review',{}).items
 assert.match(r.excerpt,/石桥北侧的书院/)
 assert.match(r.basis,/钟楼在石桥/)
 assert.match(r.via.basis,/书院位于钟楼/)
 assert.equal(r.via.source.chapter,'第2章')
 assert.ok(r.excerpt.length<=352)
})
