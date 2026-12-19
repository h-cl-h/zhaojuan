// 单独执行 node tests/long-details.cjs <本地简体文本或章节 JSON>，不联网，不输出书稿。
// 每次都交付完整章节给正式的全书核对入口。坐标和答案仅在跑完后用于比对。
'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),{scan}=require('../src/assistant')
function prepare(source){
  if(source.trimStart().startsWith('['))return JSON.parse(source)
  const body=source.split('*** END OF')[0].replace(/\r/g,'')
  const heads=[...body.matchAll(/^第[一二三四五六七八九十百零〇]+回.*$/gm)]
  const seen=new Set()
  const unique=heads.filter(m=>{
    const key=m[0].split('回')[0]
    if(seen.has(key))return false
    seen.add(key)
    return true
  })
  return unique.map((m,i)=>{
    const rows=[]
    for(const line of body.slice(m.index+m[0].length,unique[i+1]?.index).replace(/．/g,'。').split('\n')){
      if(!line.replace(/[-\s]/g,''))continue
      if(!rows.length||/^\s/.test(line))rows.push('')
      rows[rows.length-1]+=line.trim()
    }
    return {title:m[0].trim(),body:rows.join('\n')}
  })
}
// 末句的方括号表示对照版和改动版的唯一差别。中途安排归还、同名物件不同部位等干扰。
const cases=[
 ['手臂',[[2,'茶烟散尽，言秋左臂上留着一线旧伤痕。'],[44,'言秋右腕系着两根红绳。']],109,'直到这时我才看清言秋[左|右]胳膊上的淡疤。'],
 ['眼角',[[6,'灯花爆了一声，谷兰右眼角那颗痣越发分明。'],[27,'谷禾左眼角也有颗痣。']],113,'她扯了扯袖子，只见谷兰[右|左]眼角的小痣上粘着一点粉。'],
 ['反向叙述',[[3,'小舟左眉梢有道伤疤。']],96,'那道旧疤斜穿过小舟的[左|右]眉梢。'],
 ['背面刻文',[[9,'闻莺拿出那块听泉牌，背面刻了个“歇”字。'],[65,'那块听泉牌，正面刻了个“息”字。']],118,'那个孩子趁乱捡起听泉牌，反面的“[歇|息]”字快磨平了。'],
 ['绣字',[[15,'春荇接过那条烟罗巾，角落绣着“兰汀”。']],86,'灯下，那条烟罗巾角上的“兰[汀|亭]”二字已经褪色。'],
 ['两次交接',[[5,'临走前，云容将那柄双燕匙递给竹音。'],[59,'客散了，竹音把双燕匙转交给了竹青保管。']],115,'等人都散了，竹[青|音]从衣袋里取出了双燕匙。'],
 ['交还',[[7,'小沅将那张鹤纹帖送给小满。'],[62,'隔日，小满又把鹤纹帖还给小沅。']],101,'等到无人时，小[沅|满]从袖子里抽出了那张鹤纹帖。'],
 ['隐去物名',[[17,'阿七把七弦琴交给阿九保管。']],97,'阿[九|七]回屋调了调那七根弦。'],
 ['间接东西',[[4,'风雨亭在古渡东面。'],[63,'老茶寮就在风雨亭的东边。']],119,'船未靠岸，众人便望向古渡[东|西]边的老茶寮。'],
 ['反向南北',[[12,'墨坊在松林的南侧。'],[43,'松林北边是钟楼。']],99,'他几步就走到墨坊[北|南]侧的钟楼。'],
 ['空间路线',[[11,'朱雀台在惜春坊北面。']],108,'车马从惜春坊笔直往[北|南]，停在朱雀台下。'],
 ['书名',[[14,'那人正看《浮舟夜谈》。'],[26,'书肆没有《浮舟夜谈》。'],[35,'他让人去借《浮舟夜谈》。']],105,'压在枕头下的那本《浮舟夜[谈|谭]》只剩半部。'],
 ['设施',[[8,'竹风楼没有暗门。']],104,'天色已晚，她推开竹风楼的[侧|暗]门走了出去。'],
 ['降雪',[[10,'青岚岛从来不下雪。'],[25,'小时候她在青岚岛用白沙堆雪人。']],93,'临行前她又记起童年在青[山|岚]岛打雪仗的情形。'],
 ['到访',[[13,'秋实从未去过遥川。']],107,'秋实记起小时候住在[望|遥]川的那几年。']
]
// 补测组在首轮修订完成后编写。和第一组使用相同的底本、计分规则与不同的随机段落。
const followup=[
 ['身体标记',[[4,'封签已经揭开了，乔宁左脚踝边的胎记露出一角。'],[30,'他给乔安右脚踝上的胎记敷了层粉。']],117,'从水里出来时，我看见乔宁的[左|右]脚腕上隐约露出一块胎记。'],
 ['侧面字样',[[21,'茶房收起那把百花扇，侧面印着“逢春”。']],87,'等他重新展开时，百花扇侧面的“逢[春|秋]”二字倒映在镜子里。'],
 ['物件交接',[[5,'杜音把梨木梳交给杜青收好。'],[41,'杜青亲手将那把梨木梳递给了杜心。']],118,'正要出门时，杜[心|音]从荷包里摸出那把梨木梳。'],
 ['地点关系',[[11,'盐仓南侧是茶市。'],[36,'铜铺坐落在茶市南边。']],104,'天黑了，他走进盐仓[南|北]面的铜铺。'],
 ['改写方位',[[24,'灯塔在小港的西边。']],93,'本地人都知道，从小港往[西|东]不用转弯便到灯塔。'],
 ['物件缺失',[[6,'小春园里从来没有水井。']],101,'月头，他又拿着麻绳下到小春园里的[地|水]井。'],
 ['非惯用角度',[[9,'舒游自幼不识字。']],95,'舒[齐|游]接过告示，逐字念出上面的内容。'],
 ['称呼混用',[[19,'沈暮云放下信，抬手擦了擦左眼角的旧疤。']],116,'丫头总叫她暮云姐姐，暮云姐姐[左|右]眼角的疤是小时候摔的。'],
 ['时间含义',[[8,'亭西的铜钟每逢单日才敲。']],105,'二月十[一|二]那天，亭西的铜钟照例响过三声。'],
 ['书名',[[16,'她见过《闲云归岫图》。'],[32,'墙上悬着《闲云归岫图》。'],[50,'他依样描了一幅《闲云归岫图》。']],110,'他把《闲云[归|回]岫图》卷了起来。']
]
const variants=['潇湘馆香','怡红院虹','荣国府郭','宁国府帼','蘅芜苑梧','大观园关','稻香村乡','紫菱洲凌','梨香院乡','栊翠庵萃','沁芳桥方','铁槛寺楹','水月庵悦','沁芳亭方','林黛玉代','王熙凤希','薛宝钗保','贾宝玉保','史湘云香','贾探春叹']
function experiment(data,second=false){
  assert.equal(data.length,120,'请先确认已完整拆分为 120 回')
  const base=data.map(({title,body},i)=>({id:'c'+(i+1),title,body,ignored:[],changes:[]}))
  const trials={},copy=()=>structuredClone(base)
  let seed=second?31977:24264
  const choose=arr=>arr[(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%arr.length]
  const control=copy(),altered=copy(),targets=[]
  function embed(n,a,b=a){
    const original=control[n-1].body
    const places=[...original.matchAll(/。(?![”」\n])/g)].filter(m=>m.index>120&&m.index<original.length-120)
    const at=choose(places).index+1
    for(const [list,t] of [[control,a],[altered,b]]){
      assert.equal(list[n-1].body,original)
      list[n-1].body=original.slice(0,at)+t+original.slice(at)
    }
    return at
  }
  for(const [label,facts,n,line] of second?followup:cases){
    for(const [ch,text] of facts)embed(ch,text)
    const m=line.match(/\[(.)\|(.)\]/)
    const at=embed(n,line.replace(m[0],m[1]),line.replace(m[0],m[2]))
    const sources=facts.map(([i])=>'c'+i)
    targets.push({label,n,index:at+m.index,sources:/间接东西|反向南北|地点关系/.test(label)?sources:[/两次交接|交还|书名|物件交接/.test(label)?sources.at(-1):sources[0]]})
  }
  const natural=copy(),words=[],skipped=[]
  for(const value of second?[]:variants){
    const word=value.slice(0,3),replacement=word[0]+value[3]+word[2]
    const hits=[],prior=[]
    for(const [i,ch] of base.entries()){
      for(const m of ch.body.matchAll(new RegExp(word,'g'))){
        if(prior.length>=3&&prior[0]!==prior.at(-1))hits.push({n:i+1,index:m.index+1})
        prior.push(i)
      }
    }
    if(!hits.length){skipped.push(word);continue}
    const {n,index}=choose(hits),ch=natural[n-1]
    ch.body=ch.body.slice(0,index)+value[3]+ch.body.slice(index+1)
    words.push({label:word,n,index,word,replacement})
  }
  for(const [kind,chapters,answers] of [['原文',base,[]],['对照',control,[]],['情节',altered,targets],['专名',natural,words]]){
    if(second&&kind==='专名')continue
    const started=Date.now(),list=scan({chapters,cards:[],draft:{body:''}}).items
    const found=new Set()
    const results=answers.map(t=>{
      const match=list.find(x=>x.cid==='c'+t.n&&x.now.start<=t.index&&x.now.end>t.index&&
        (t.word?x.old.value===t.word&&x.now.value===t.replacement:t.sources.every(id=>[x.old.row.cid,x.via?.row.cid].includes(id))))
      if(match)found.add(match)
      return {...t,hit:!!match,para:match?.row.no}
    })
    trials[kind]={ms:Date.now()-started,alerts:list.length,hits:found.size,total:answers.length,results,extra:list.filter(x=>!found.has(x)).map(x=>[x.cid,x.now.key,x.now.start])}
  }
  return {length:base.reduce((n,c)=>n+c.body.length,0),skipped,trials,altered}
}
if(require.main===module){
  const {altered,...result}=experiment(prepare(fs.readFileSync(process.argv[2],'utf8')),process.argv.includes('--second'))
  console.log(JSON.stringify(result,null,2))
}
module.exports={experiment,prepare}
