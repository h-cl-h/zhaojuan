// 细节只作为待查证据。逐章更新索引，试读一段草稿时绝不回写前文。
const StoryDetails=(()=>{
  const create=()=>({prefixes:new Map(),places:new Map(),facts:new Map(),counts:new Map(),patterns:new Map()})
  const imagined=/如果|若是|倘若|要是|假如|假装|好像|仿佛|以为|似乎|听说|据说|传闻|也许|可能|做梦|梦[里见中到]|想象|打算|计划|并非|不是|并未|未曾|并无|没有|没能|不曾|看错|认错|[？?]/
  const another=/另[一有]|另一|第二[枚只把件本]|仿制|仿造|赝品|复制|新买|新做|换了|换成|重刻|重绣|重新|改刻|改名|更名|新建|新修|原名/
  const bodyMarks=/([左右])([耳眉]垂|眉[梢尾]|眉毛|眼角|眼[皮睑]|手腕|脚腕|脚踝|手背|手心|小臂|胳膊|肩膀|膝盖|脸颊|耳|腕|臂|肩|颊|腿|肘|掌|踝|膝)([^，,。！？；\n]{0,12}?)(痣|疤痕|疤|胎记|伤痕|酒窝)/g
  const reversedMark=/(疤痕|疤|胎记|伤痕|痣)(?:斜斜|斜|正)?(?:横过|穿过|划过|落在|横在|长在|留在)([一-龥]{2,4}?)的?([左右])([耳眉]垂|眉[梢尾]|眉毛|眼角|眼[皮睑]|手腕|脚腕|脚踝|手背|手心|小臂|胳膊|肩膀|膝盖|脸颊|耳|腕|臂|肩|颊|腿|肘|掌|踝|膝)/g
  const parts={腕:'手腕',眉尾:'眉梢',脚腕:'脚踝',踝:'脚踝',胳膊:'臂',肩膀:'肩',颊:'脸颊',膝:'膝盖',掌:'手心'}
  const sameMark={疤痕:'疤',伤痕:'疤'}
  const personal=/^(?:他|她|我们|他们|自己|有人|只见|手里|那个|大家|两人|那人|一人|这人|一只|对方|转身|忽然|伸出|点了点|看着|老爷|那边|夫人|丫头|一个|那只|一把|床边|另外|悄悄|从前|看了)$/
  function person(prefix,lex){
    const s=prefix.replace(/的$/,'').replace(/^.*(?:看着|望向|望着|看见|瞥见|只见|注意到|发现|落在|抬眼看|望见|想起|打量|盯着|看清|看向|擦过|拂过|摸到|照在|看了看|抚过|伸手摸了摸|看了眼|露出|：“|[“「：:])/, '')
    if(lex.aliases.has(s))return lex.aliases.get(s)
    if(!/^[一-龥]{2,4}$/.test(s)||personal.test(s)||/[他她我你这那把被了有从在和与又上向将让着给用伸过]/.test(s))return ''
    return s
  }
  // 把被刻、绣、印在物件上的短字样与普通对白分开。部位也是比对条件。
  function inscription(text,previous){
    const m=text.match(/((?:正面|背面|反面|侧面|内侧|外侧|印底|底部|角上|角落|封面|封底|锁扣|搭扣|边角|上面|上|里))((?:还|仍然|依稀|只)?(?:刻|绣|印|镌|写)着?了?(?:一?个|一行|的)?|的)[“「『《"]([一-龥A-Za-z0-9]{1,12})[”」』》"]/)
    if(!m||m[2]==='的'&&!/字|落款|题名/.test(text.slice(m.index+m[0].length)))return
    let head=text.slice(0,m.index).replace(/的$/,'')
    if(!head){
      if(!previous||another.test(previous)||imagined.test(previous))return
      head=previous
    }
    const object=head.split(/(?:[那这一][只把枚块本条面张件柄方个座串根支幅盏扇封对顶包]|拿起|收起|拿出|握着|接过|取出|翻开|发现|那是|把|将|水里的|低头看|看着|落在|手里的|捡起)/).pop().replace(/^(?:旧时的|原来的|那|这)/,'').replace(/(?:又?落[回到在]|递[过去给]|交给|放[在到回]|搁[在回]|送到|还给|塞进|压在|揣进|摆到|挂在).*$/,'')
    if(!/^[一-龥]{2,7}$/.test(object)||/[他的她我你在有着了也说]/.test(object)||personal.test(object))return
    const site=({上面:'上',反面:'背面',角落:'角上'})[m[1]]||m[1]
    return {object,key:site+'字样',value:m[3],offset:m.index+m[0].lastIndexOf(m[3])}
  }
  const transfer=/^([一-龥]{2,4}?)(?:又|便|曾|已|已经|亲手|悄悄)?(?:把|将)(?:那|这)?(?:一?[枚件把只本封块张串柄方支条根盏]|一份)?([一-龥]{2,8}?)(转交|交还|归还|交|递|还|送|托付|转送)给了?([一-龥]{2,4}?)(?=保管|收好|代管|保存|带走|收着|拿着|暂存|带回|[”」]|$)/
  const pickup=/^([一-龥]{2,4}?)(?:又|便|却|仍|随即|顺手|悄悄|小心地)?(?:从|自)(?:自己的?|随身的?)?(?:袖|怀|口袋|衣袋|内袋|兜|包袱|背包|包|掌心|腰间|荷包|书包)(?:中|里|内|底|深处|子里|口)?(?:又|缓缓|悄悄|小心地)?(?:掏出|摸出|拿出|抽出|取出|翻出)了?(?:那|这)?(?:一?[枚件把只本封块张串柄方支条根盏]|一份)?([一-龥]{2,8}?)(?=递给|交给|放在|搁在|轻轻|[”」]|$)/
  const ordinary=/^(?:东西|银子|银两|书信|钥匙|银票|名片|手帕|帕子|荷包|茶杯|茶碗|手机|手表|怀表|纸条|信封|铜钱|铜板|钞票|钱包|那封信|小刀|衣服|戒指|照片|玉佩|簪子)$|的|另|拓本|画像|仿品|样子|复制品|模型|代替/
  // 从不同章节反复出现的专名建立“遮去一个字”的索引。只有一个相近写法时才提示。
  const sites=/([一-龥]{2}[院府阁斋轩园馆殿坊巷堂榭庄苑庵寺桥楼亭驿坞寨祠宫港洲堡镇村城塔街])/g
  const badStem=/[我你他她这那几到往在的了把一二三四五六七八九十来去有着于回出从是又个说人们两至见被但得其向自住上进下内外各与之过因只当让看没不也同将走东西南北左右前后里新小老门家才]/
  // 仅在此前有角色动作或称呼证据的三字姓名中比对，避开常见职衔、称谓和地名。
  const surnames=/(?=([赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛范彭郎鲁韦昌马苗凤花方俞任袁柳唐罗薛雷贺倪汤滕殷毕郝邬安常于傅皮卞齐康伍余元顾孟平黄穆萧尹姚汪祁毛禹狄米贝明臧计伏成戴宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季麻强贾路江童颜郭林钟徐邱骆高夏蔡田胡霍虞万程管卢莫房解丁邓洪包左石崔龚陆叶白岳黎温易乔史梅邵段龙][一-龥]{2}))/g
  const nonName=/[的了人你她我它他说这那在有去来进到着与也又不还个时就道把是被们上想要家从往给见过问向里对着将得下作如等都叫看让因当要儿么为]|太太|大爷|大娘|姨妈|舅妈|姑妈|表妹|哥哥|姐姐|妹妹|弟弟|叔叔|小姐|先生|老太|夫妇|姨娘|丫头|老爷|大哥|大姐|姑娘|师傅|大夫|公子|王子|奶奶|王爷|[楼馆院村巷庄园府镇城阁寺堂街桥坊庵门头子娘爷妈便笑一忙带亦自先走听喝叹请而又身处们再]$/
  function forms(label,mode){
    const result=[]
    const skip=mode==='书名'?0:1
    for(let i=skip;i<label.length-skip;i++)result.push(mode+':'+label.slice(0,i)+'*'+label.slice(i+1))
    return result
  }
  // 同一条轴上 A -> B -> C 才推断 C 相对 A 的方向。只走两步，出处可以逐段核实。
  const reverse={东:'西',西:'东',南:'北',北:'南'}
  function direction(text,previous){
    // 只拿明确说一路直行、紧接着写明终点的两分句作依据，保留前一句方向字的坐标。
    if(previous&&!imagined.test(previous)&&!another.test(previous)){
      const route=previous.match(/从([一-龥]{2,6}?)(?:径直|笔直|一直|一路)(?:向|往|朝)([东西南北])(?:而行|直走|走|行驶|走去)?$/)
      const end=route&&text.match(/^(?:就|便|一直)?(?:停在|停到了|抵达|走到了|到了|来到|走到|直到)([一-龥]{2,6}?)(?:门口|前|下|旁|里|了)?$/)
      if(end)return {a:route[1],b:end[1],value:route[2],offset:previous.lastIndexOf(route[2]),previous:true}
    }
    if(!/[东西南北][边侧面方]/.test(text))return
    let m=text.match(/^([一-龥]{2,6}?)(坐落在|位于|就在|在|迁到了?|搬到了?)([一-龥]{2,6}?)的?([东西南北][边侧面方])(?=了|[”」]|$)/)
    if(m)return {a:m[3],b:m[1],value:m[4],offset:m[0].lastIndexOf(m[4]),moved:/搬|迁/.test(m[2])}
    m=text.match(/(?:^|望向|看向|朝着|走进|走向|前往|绕过|到|在|往|去|是|从|经过|路过)((?:(?!望向|看向|朝着|走进|走向|前往|绕过|到|在|往|去|是|从|经过|路过)[一-龥]){2,6}?)的?([东西南北][边侧面方])(?:是|有座|有间|就是|的)([一-龥]{2,6}?)(?=去|来|已|还|旁|里|前|后|门口|[”」]|$)/)
    if(m)return {a:m[1],b:m[3],value:m[2],offset:m.index+m[0].indexOf(m[2],m[0].indexOf(m[1])+m[1].length)}
  }
  function geography(db,lex,date,report){
    // 修改只作用于当前章的边，单章试算后可直接丢弃。
    const graph=new Map(db.places)
    const edges=n=>graph.get(n)||[]
    const remove=(a,b)=>graph.set(a,edges(a).filter(e=>e.to!==b))
    const usable=(n,dir)=>edges(n).filter(e=>e.dir===dir&&(!date||!e.fact.date||e.fact.date<=date))
    function read(text,at,previous,lastAt){
      const d=direction(text,previous)
      if(!d||[d.a,d.b].some(n=>/[我你他她它们这那在有到是个的又从往把了着]|另一|一座/.test(n)))return
      const a=lex.aliases.get(d.a)||d.a,b=lex.aliases.get(d.b)||d.b
      if(a===b)return
      const dir=d.value[0],back=reverse[dir]
      const fact=(d.previous?lastAt:at)(a+'与'+b,'相对方位',d.value,d.offset)
      if(d.moved){
        for(const e of edges(b))remove(e.to,b)
        graph.delete(b)
      }
      for(const edge of usable(a,back)){
        const second=edge.to===b?null:usable(edge.to,back).find(e=>e.to===b)
        if(edge.to!==b&&!second)continue
        const way=second?a+'、'+edge.to+'、'+b:a+'、'+b
        report(fact,edge.fact,'按前文往'+back+'依次是'+way+'。这里却写在'+dir+'边，请核对方位或是否迁址。',second?.fact)
        return
      }
      if(date&&edges(a).some(e=>e.to===b&&e.fact.date>date))return
      const add=(from,to,dir)=>{
        remove(from,to)
        graph.set(from,[...edges(from),{to,dir,fact}])
      }
      add(a,b,dir);add(b,a,back)
    }
    return {read,graph}
  }
  function scan(db,rows,c,lex,hash,commit){
    const result=[],local=new Map(),names=new Map(),reported=new Set()
    const date=c.date||''
    const prefixes=new Map()
    const map=geography(db,lex,date,report)
    const refer=item=>item&&item.row.cid===c.id?{...item,row:{...item.row,cid:'@',title:'本章'}}:item
    function report(now,old,why,via){
      const {row}=now
      const key=[now.name,now.key,row.no,now.start].join('|')
      if(reported.has(key))return
      reported.add(key)
      const source=refer(old)
      via=refer(via)
      const id=hash(['detail',key,now.value,now.start-row.start,source.row.cid,source.row.no,old.value,via?.row.cid,via?.row.no,via?.value,row.text].join('|'))
      result.push({id,detail:true,inferred:true,now,old:source,via,row,hint:{type:'inferred',text:'隐含疑点 · 细节 · '+why}})
    }
    function fact(now,why,mode='compare'){
      const k=now.name+'\0'+now.key
      let old=local.get(k)||db.facts.get(k)
      while(date&&old?.date>date)old=old.previous
      if(old&&mode!=='give'&&old.canonical!==now.canonical){
        if(mode!=='take'||old.holders.has(now.canonical))report(now,old,why)
        // 未确认的孤立偏差不应反过来给后续原写法反复报警。
        return
      }
      if(mode==='take')return
      if(mode==='give')now.holders=new Set([...(old?.holders||[]),now.sender,now.canonical])
      local.set(k,now)
    }
    function named(now,context,actor=false){
      const {key:mode,value}=now,k=mode+'\0'+value
      const seen=names.get(k)||db.counts.get(k)
      if(!seen&&!another.test(context)&&!imagined.test(context)&&!lex.aliases.has(value)){
        const options=new Set()
        for(const pattern of forms(value,mode)){
          const other=db.patterns.get(pattern)
          if(other)for(const match of other)options.add(match)
        }
        if(options.size===1){
          const match=db.counts.get(options.values().next().value)
          // 书写到后面，原先的三字组合可能已显示出“二字姓名 + 动作”的特征。
          if(mode==='人名'&&match.count*2<db.prefixes.get(match.last.value.slice(0,2)))return
          if(match&&(!date||!match.last.date||match.last.date<=date)){
            const old=match.last
            report({...now,name:old.value},old,'前文已有 '+match.count+' 处写作「'+old.value+'」，这里相差一个字。请核对是否为同一'+(mode==='地名'?'地点':mode==='人名'?'人物':'作品')+'。')
          }
        }
      }
      names.set(k,{actor:actor||seen?.actor,count:(seen?.count||0)+1,first:seen?.first||now.row.cid,last:now})
    }
    for(const row of rows){
      let previous='',lastAt
      for(const part of row.text.matchAll(/[^，,。！？；!?;]+[，,。！？；!?;]?/g)){
        const raw=part[0],text=raw.replace(/[，,。！？；!?;]$/,'').trim()
        if(!text)continue
        const start=row.start+part.index+raw.indexOf(text)
        const at=(name,key,value,pos,canonical=value)=>({name,key,value,canonical,start:start+pos,end:start+pos+value.length,row,date})
        if(!imagined.test(text)&&!another.test(text)){
          map.read(text,at,previous,lastAt)
          if(/[痣疤痕胎窝]/.test(text)&&!/(?:又多|新添|还有|新伤|新疤|两侧|两边|两只|各有|另一|有两|新长|刚添|新落|多了|两颗)/.test(text)){
            for(const m of text.matchAll(reversedMark)){
              const name=person(m[2],lex)
              if(!name)continue
              const location=parts[m[4]]||m[4],mark=sameMark[m[1]]||m[1]
              fact(at(name,location+mark+'的位置',m[3]+m[4],m.index+m[0].length-m[4].length-1,m[3]),'两处写到的身体标记在不同侧。请对照是否为同一处'+mark+'。')
            }
            for(const m of text.matchAll(bodyMarks)){
              const name=person(text.slice(0,m.index),lex)
              if(!name||/[他她的]朋友|没有|另|左右|[左右]手|[左右]耳/.test(m[3]))continue
              const location=parts[m[2]]||m[2],mark=sameMark[m[4]]||m[4]
              fact(at(name,location+mark+'的位置',m[1]+m[2],m.index,m[1]),'两处写到的身体标记在不同侧。请对照是否为同一处'+mark+'。')
            }
          }
          if(/[“「『《"]/.test(text)){
            const m=inscription(text,previous)
            if(m)fact(at(m.object,m.key,m.value,m.offset),'同名物件相同部位的字样发生了变化。请核对是否换物或重新刻写。')
          }
          if(text.includes('给')){
            const m=text.match(transfer)
            if(m&&m[2].length>=3&&!ordinary.test(m[2])){
              const sender=person(m[1],lex),receiver=person(m[4],lex)
              if(sender&&receiver&&sender!==receiver){
                const e=at(m[2],'物件去向',m[4],m[0].lastIndexOf(m[4]),receiver)
                fact({...e,sender},'','give')
              }
            }
          }
          if(text.includes('出')){
            const m=text.match(pickup)
            if(m&&!ordinary.test(m[2])){
              const name=person(m[1],lex)
              if(name)fact(at(m[2],'物件去向',m[1],0,name),'最后一次交接后，先前持有人又取出了这件物品。请核对是否已经归还或另有一件。','take')
            }
          }
        }
        for(const m of text.matchAll(/《([^《》\n]{3,16})》/g))named(at(m[1],'书名',m[1],m.index+1),text)
        for(const m of text.matchAll(sites)){
          if(badStem.test(m[1].slice(0,2))||m[1][0]===m[1][1]||/^(?:大约|大概|大半|大都|大多|大管)|花园$/.test(m[1]))continue
          named(at(m[1],'地名',m[1],m.index),text)
        }
        for(const m of text.matchAll(surnames)){
          // 前两字单独就频繁出现，末字很可能属于下一个词（如“小张笑道”）。
          const prefix=m[1].slice(0,2)
          prefixes.set(prefix,(prefixes.get(prefix)??db.prefixes.get(prefix)??0)+1)
          if(nonName.test(m[1]))continue
          const right=text.slice(m.index+3),left=text.slice(0,m.index)
          const actor=/^(?:便|就|却|又|正|忙|也|只|笑|冷笑|忽然)?(?:道|说|叫|问|答|听|见|笑|点头|摇头|起身|站|走|伸手|回头|进来|看|叹)/.test(right)||/(?:名叫|学名|大名|名为|人称|唤作|只见|看见|望着|喊道|告诉|遇见)$/.test(left)
          named(at(m[1],'人名',m[1],m.index),text,actor)
        }
        lastAt=at
        previous=/[，,]$/.test(raw)?text:''
      }
    }
    if(commit){
      db.places=map.graph
      for(const [k,count] of prefixes)db.prefixes.set(k,count)
      for(const [k,v] of local){
        const old=db.facts.get(k)
        if(!old?.date||!date||old.date<=date)db.facts.set(k,{...v,previous:old})
      }
      for(const [k,entry] of names){
        db.counts.set(k,entry)
        if(entry.last.key==='人名'){
          const total=db.prefixes.get(entry.last.value.slice(0,2))
          if(entry.count*2<total||!entry.actor)continue
        }
        if(entry.count<3||entry.first===entry.last.row.cid)continue
        for(const p of forms(entry.last.value,entry.last.key)){
          if(!db.patterns.has(p))db.patterns.set(p,new Set())
          db.patterns.get(p).add(k)
        }
      }
    }
    return result
  }
  return {create,scan}
})()
if(typeof module!=='undefined')module.exports=StoryDetails

// 叙述中的限制与动作前提。只生成供作者复查的证据，不把推论写进人物或时间线。
const Continuity=(()=>{
  const rules=[
    {key:'降雪',place:true,
      deny:/(?:从来|向来|历来|从|一直|终年|常年|全年|一年四季|冬天也|连冬天都|自古以来|有史以来)(?:都|也|就)?(?:不曾|从未|未曾|从不|没有|没|不|未|不会)(?:下过?一场雪|下过?雪|降过?雪|飘过?雪)|(?:终年|常年|全年|四季|自古)无雪|从来没有过?积雪/,
      use:/堆(?:起了?|过|了|着)?(?:一[个只座]|个|好几个)?(?:大|小)?的?雪人|打(?:过|起了?|了)?雪仗|滚(?:起了?|了|过)?雪球|积雪|(?:一场|那场|这场)(?:大|暴|初)?雪|雪下了|雪花(?:飘|落|纷飞)|下(?:起了?|了|过)?(?:一场)?(?:大|小|暴)?雪/,
      except:/人造雪|人工[降造]雪|造雪|假雪|棉花|泡沫|塑料|沙子|白沙|沙堆|合成照|合成的|修图|室内滑雪|(?:运|搬|带|寄).{0,9}雪|雪.{0,6}运来|明信片|画中|画面|模型|比喻/,
      why:'这些活动或景象通常需要雪。请核对当时的地点、天气或雪的来源。'},
    {key:'供电',place:true,deny:/(?:从来|至今|一直|还|尚|从)?(?:没[有]?|未曾|未|不)(?:通过?电|接[通过入]+电网|有电力供应)|(?:一直|至今|仍然|还|从来)没有电(?:力)?$/,
      use:/(?:按|打|拧|拉|开)(?:开|亮|响)?了?.{0,7}(?:电灯|吊灯|日光灯|空调|电视机)|插上.{0,5}电源|电风扇.{0,5}转了起来/,
      change:/通了电|通上了?电|接通了?电网|接入了?电网|恢复了?供电/,except:/发电机|太阳能|蓄电池|自备电源|电池|停电前/,
      why:'这些设备需要供电。请核对通电时间或独立电源。'},
    {key:'铁路',place:true,deny:/(?:从来|至今|一直|还|尚|从)?(?:没[有]?|未曾|未|不)(?:通[过]?火车|通[过]?铁路|有铁路)/,
      use:/(?:登上|搭上|坐上|赶上|走下|跳下)了?.{0,10}(?:列车|火车|高铁)|火车驶入.{0,5}站台/,change:/通了火车|通上了?火车|铁路.{0,4}(?:建成|通车)/,
      why:'在当地上下火车通常需要铁路。请核对车站所在地和通车时间。'},
    {key:'游泳',deny:/(?:从小|自幼|一直|根本)?(?:就)?(?:不会游泳|不懂水性|不识水性|是个?旱鸭子)/,
      use:/游(?:了|到|向|过|回|到了|过了|回了|向了).{0,6}(?:对岸|岸边|河心|深水区|江心|河面)|横渡(?:了)?.{0,5}(?:河|湖|海)|(?:蛙泳|自由泳|仰泳|蝶泳).{0,5}游/,
      change:/学会了?游泳|学会了?泅水|练会了?游泳/,except:/救生圈|救生衣|游泳圈|救生艇|划船|乘船|拖着|被人救/,
      why:'这段动作需要一定的游泳能力。请核对是否学过游泳或借助了浮具。'},
    {key:'识字',deny:/(?:从小|自幼|一直)?(?:就)?(?:不识字|目不识丁|一个字也不认识|是个?文盲|不认得字)/,
      use:/(?:信|家书|纸条|字条|书信|日记)(?:从头到尾|逐字逐句|一字不漏地?)?读了?(?:一遍|两遍|几遍)|(?:读完|读懂|念完|念出|读出|朗读|逐字念|逐字读)了?.{0,10}(?:信|书|纸条|报纸|告示|字条|日记|文字|内容)/,
      change:/学会了?识字|学会了?读书|已经识字|认得字了/,except:/代读|听书|读屏|语音|念给|读给.{0,5}听的|背诵/,
      why:'独立阅读需要识字。请核对学习经历或是否有人代读。'},
    {key:'视力',deny:/(?:天生|自幼|从小|生来|自从小就)?(?:双目|双眼|两眼)?(?:失明了?|全盲|看不见东西|是个?盲人)/,
      use:/一眼.{0,5}(?:认出|辨认|看出|看清|瞥见)|(?:看清|看见|看到了?|辨认出)了?.{0,8}(?:小字|字迹|颜色|眼神|表情|背影|招牌|脸色)/,
      change:/重见光明|恢复了?视力|复明了?/,except:/失明(?:以|之)?前|盲文|读屏|视力恢复/,
      why:'这里通过视觉分辨了细节。请核对场景时间、视力或辅助方式。'},
    {key:'听力',deny:/(?:天生|自幼|从小|生来)?(?:双耳|两耳)?(?:失聪了?|全聋|听不见任何声音|是个?聋子)/,
      use:/(?:听见|听到|听出|听清|听懂|循着)了?.{0,9}(?:声|耳语|低语|悄悄话|旋律)/,
      change:/恢复了?听力|重新听得见/,except:/失聪(?:以|之)?前|助听器|人工耳蜗|唇语|读唇|震动|振动/,
      why:'这里靠声音识别信息。请核对发生时间、听力或助听设备。'},
    {key:'兄弟姐妹',deny:/(?:是|作为)(?:家里|家中)?的?(?:一[个名]|个)?独生[子女]|没有兄弟姐妹/,
      use:/的(?:亲生|同父同母的?|亲)(?:哥哥|弟弟|姐姐|妹妹|哥|姐|弟|妹)/,except:/认的|结拜|义妹|收养|继兄|继妹|堂哥|表哥/,
      why:'独生子女的描述与亲生手足可能冲突。请核对称谓、亲缘与出生时间。'},
    ...['左','右'].map(side=>({key:side+'手',
      deny:new RegExp('(?:在事故中|小时候|在战场上)?(?:失去了?|被截去|被砍掉了?|没有)'+side+'手|的?'+side+'手(?:早在事故中|在事故中|早年|小时候)?(?:就|已经)?被(?:截掉|截去|砍掉|切除)了?'),
      use:new RegExp('(?:用|伸出|抬起|举起)了?'+side+'手(?:.{0,4}(?:握|抓|拿|接|拧|写|端|推|拉|擦|递|按|捏|提|摸|挥))?'),
      except:/假肢|义肢|机械手|假手|失去[左右]手(?:以|之)?前|截肢(?:以|之)?前|出事前|事故前/,why:'动作使用了前文提及失去的手。请核对左右、场景时间或义肢设定。'})),
    {key:'乘机经历',deny:/(?:从来|从|生平|一辈子|至今)(?:没[有]?|未曾|未)(?:坐|乘坐|搭乘)过?飞机/,
      use:/(?:每次|每回).{0,5}(?:起飞|登机|乘机)|(?:坐|搭乘|乘坐)过?飞机|登机口|登上了?飞机|舷窗外/,
      past:true,why:'这段往事暗示曾乘机。请核对是否早于前文所说的首次乘机。'}
  ]
  const uncertain=/如果|假如|要是|倘若|万一|假设|梦见|梦到|梦里|梦中|做梦|幻想|想象|仿佛|好像|传闻|传说|据说|听说|谎称|以为|似乎|也许|可能|故事里|小说里|电影里|游戏里|并非|并不是|的梦|做了个梦|的故事|的童话|的小说|的电影|的传说|合成照片/
  const unreal=/从没|未曾|没有|没能|并未|不曾|不能|不会|不敢|没法|没在|无法|不可能|不想|没$|不$|未$|想要|想在|想去|想$|愿望|希望|计划|打算|准备|差点|差一点|险些|拒绝|试图|很少|几乎不|不常|想过|说要|约好|禁止|别让|别去|不许|没机会|还没|从未/
  const past=/回忆|回想|想起|记得|记忆|童年|小时候|儿时|曾经|当年|那年|那时候|年轻时|那时|从前|过去|多年前|头几年|每次|每回/
  const escape=s=>s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')
  // 名词和动作直接从前文抽取，后文无需出现「存在」或重复「从未」。
  function restriction(text){
    for(const rule of rules){
      const match=text.match(rule.deny)
      if(match)return {rule,match}
    }
    let m=text.match(/(?:从未|从来没[有]?|从没[有]?)([一-龥]{1,2})过([一-龥]{2,6})$/)
    if(m){
      const [,verb,object]=m
      if(/^(去|到|来|踏足|去往)$/.test(verb)){
        return {match:m,rule:{key:'到访经历',topic:'到访'+object,past:true,
          use:new RegExp('(?:住在|生活在|回到|来到|在|去过|到过)'+escape(object)+'(?!路|街道|大街|大道|车站|饭店|餐厅|宾馆)'),
          why:'前文说没有去过「'+object+'」，回忆却把人物放在了那里。请核对人物、地点和先后顺序。'}}
      }
      return {match:m,rule:{key:'过往经历',topic:verb+object,past:true,
        use:new RegExp(escape(verb)+'(?:过|着|了)?的?'+escape(object)),
        why:'前文否认这段经历，后文却提及类似往事。请核对是否为同一人物和同一件事。'}}
    }
    m=text.match(/(?:从来|一直|根本|至今|从)?(?:没有|未设|没设|不设|从未有过)(?:任何|一[扇个座口部间条])?([一-龥]{2,5})$/)
    if(m&&!/[的在过着了是否能很可会看见听想说去来把被让]/.test(m[1])){
      const key=m[1],noun=escape(key)
      return {match:m,rule:{key,place:true,topic:'缺少'+key,
        use:new RegExp('(?:打开|推开|拉开|关上|走进|进了|走出|爬上|爬下|钻进|下到|沿着|躲进|藏进|坐上|乘坐|搭乘|坐|使用|透过|穿过|跨过|经过|登上|点燃|敲响|锁上|推着|走过|踏上).{0,10}?'+noun),
        change:new RegExp('(?:建成|装上|新建|安装|增设|加装|修好|修建|挖出|添置|买了).{0,7}'+noun),
        why:'前文说这里没有「'+key+'」，后面的动作却用到了它。请核对地点或后来增设的经过。'}}
    }
  }
  function subject(prefix,place,lex){
    let name=prefix.replace(/^.*(?:说起|介绍说|记得|听说|原来|听闻|写道|提到|知道|发现|当年|那时|后来|其实|如今|小时候|从前|但是|然而|说|写|：|[“「])/,'')
      .replace(/(?:一直|至今|一年到头|从小|自幼|那年|天生|生来|当时|就|也|还|是个|冬天|连冬天|已经|在事故中|从出生起)+$/,'')
    if(place)name=name.replace(/^(?:在|整座|整个|整片|这座|这家|这片|这所|这个|这栋|这幢|这条|那座|那家|那片|那所|那个|那栋|那幢|那条)+/,'').replace(/(.{2,})(?:上|里|内)$/,'$1')
    if(place&&name==='岛')name='海岛'
    if(lex.aliases.has(name))return lex.aliases.get(name)
    return /^[一-龥A-Za-z·]{2,9}$/.test(name)&&!/[没不但或让被与和]/.test(name)&&!/^(?:他们|大家|她们|所有人|从来|这里|那里|曾经|当时|有人|要是|自己)$/.test(name)?name:''
  }
  function declaration(text,lex,card,previous=''){
    const found=restriction(text)
    if(!found)return
    const {match:m,rule}=found
    let prefix=text.slice(0,m.index)
    if(rule.place&&!card&&/^(这里|那里|这儿|那儿|当地)?$/.test(prefix)){
      const location=previous.match(/(?:^|回到|来到|在)([一-龥]{1,6}?(?:岛|镇|村|城|山|庄|楼|旅店|老宅))(?=[上里有的，]|终年|常年|一年四季|气候|$)/)
      if(!location)return
      prefix=location[1]
    }
    const explicit=subject(prefix,rule.place,lex)
    if(card&&explicit&&explicit!==card.name)return
    const name=card?.name||explicit
    if(!name)return
    return {rule,name,id:name+'\0'+(rule.topic||rule.key),value:m[0],pos:m.index}
  }
  function seed(cards,lex){
    const index=new Map()
    for(const card of cards){
      if(['备注','剧情','伏笔','人物关系'].includes(card.key))continue
      const text=card.value.trim().replace(/[。！；]$/,'')
      const d=declaration(text,lex,card)
      if(d&&!uncertain.test(text))index.set(d.id,{...d,old:card,date:''})
    }
    return index
  }
  function involves(entry,clause,previous,hit,aliases,active){
    const {name,rule}=entry
    const before=clause.slice(0,hit.index),where=rule.topic?.startsWith('缺少')?before+hit[0]:before
    if(rule.place&&/另一[栋幢座家间个条片处]|别处的|远方的|远处.{0,6}的|邻居家|隔壁的/.test(where))return false
    const forms=aliases.get(name)||[name]
    if(rule.place&&name.endsWith('岛')&&!where.includes(name)&&/(?:^|在|回到|这座|那座)岛上/.test(where)){
      // 只有一个候选岛屿，才把「岛上」当作回指。
      if(/离开|另一|别的/.test(where))return false
      for(const other of active.values())if(other.rule.place&&other.name!==name&&other.name.endsWith('岛'))return false
      return true
    }
    for(const form of forms){
      let at=where.lastIndexOf(form)
      if(at>=0){
        const left=where.slice(0,at),right=where.slice(at+form.length)
        if(/另一个|另一座|别的|离开|离开了|远离|告别|不是|不像/.test(left.slice(-4)))continue
        if(rule.key==='到访经历'&&/弟弟|妹妹|哥哥|姐姐|父母|父亲|母亲|同事|朋友|同学|别人/.test(right))continue
        if(rule.place){
          if(/^(?:以外|之外|附近的另|外的|外面|外$)/.test(right)||/(?:在|去了|来到|到达|前往|离开|另一|外地|远方)[一-龥]{0,12}$/.test(right))continue
        }else if(rule.key==='兄弟姐妹'){
          if(right&&!/(?:谈到|回忆起|说起)[他她]$/.test(right))continue
        }else if(/看见|看到|看着|望着|目送|发现|听见|听[一-龥]{1,5}$|目睹|告诉|让|请|帮|教[会给]|陪着|替他|替她|说过|要求|问|的(?:姐姐|哥哥|朋友|弟弟|妹妹|同学|母亲|父亲|同桌|老师|邻居|亲人|同事)/.test(right))continue
        return true
      }
      at=previous.lastIndexOf(form)
      if(at<0||/离开|前往|告别|另一个|另一座|去了|去往/.test(previous.slice(Math.max(0,at-4))))continue
      if(rule.place){
        if(/远处|远方|雪山|另一|别处|隔壁|邻居/.test(where)||/在(?!这里|那里|此地|那儿|这儿|当地)|去|到|离开|另一|隔壁|邻居|别处|外地|北方|南方|远方|远处|别的/.test(before))continue
        return true
      }
      if(/看见|看到|看着|目送|望着|告诉|目睹|听见|请|陪着|让/.test(previous.slice(at+form.length)))continue
      if(/^(?:他|她|自己|一口气|奋力|用力|拼命|径直|默默|认真|又|还|竟|却|每次|每回|当时|那时|然后|随后|随即|终于|便|就|转身|接着|常常|独自|用[左右]手)/.test(clause)||!before)return true
    }
    return false
  }
  function scan(index,rows,c,lex,hash,commit){
    const found=[],emitted=new Set(),local=new Map(),forms=new Map()
    for(const [alias,name] of lex.aliases)if(alias!==name){
      if(!forms.has(name))forms.set(name,[name])
      forms.get(name).push(alias)
    }
    const active=new Map(),date=c.date||''
    for(const [id,head] of index){
      let entry=head
      while(entry&&date&&entry.date>date)entry=entry.previous
      if(entry&&!entry.closed)active.set(id,entry)
    }
    const changes=[...(c.changes||[])].sort((a,b)=>a.para-b.para)
    let previous='',carry='',next=0
    for(const row of rows){
      // 作者确认的变化从记录段落生效。只接受同一对象、同一属性的明确解除语句。
      while(next<changes.length&&changes[next].para<=row.no){
        const e=changes[next++]
        if(e.kind==='临时'||e.kind==='认知'||unreal.test(e.value))continue
        for(const [id,{rule,name}] of active){
          if(e.name===name&&e.key===rule.key&&(rule.change?.test(e.value)||/^(?:已)?(?:会|能|有|已通电|可以|恢复正常|开始下雪)$/.test(e.value))){
            active.delete(id);local.set(id,{date,closed:true})
          }
        }
      }
      for(const part of row.text.matchAll(/[^，,。！？；!?;]+[，,。！？；!?;]?/g)){
        const raw=part[0],text=raw.replace(/[，,。！？；!?;]$/,'').trim()
        if(!text)continue
        const start=row.start+part.index+raw.indexOf(text)
        const context=previous.slice(-68)+'，'+text
        const hypothetical=uncertain.test(carry+text)||/[？?]$/.test(raw)
        const d=!hypothetical&&restrictionCue.test(text)&&declaration(text,lex,null,previous)
        if(!hypothetical)for(const [id,entry] of active){
          const {rule,name,old}=entry
          if(d?.id===id)continue
          // 不扫描与本句和上一个分句都无关的人物，避免长篇反复执行每条动作表达式。
          if(!text.includes(name)&&!previous.includes(name)&&!forms.has(name)&&!(name.endsWith('岛')&&text.includes('岛上')))continue
          const change=rule.change&&text.match(rule.change)
          if(change&&!unreal.test(text.slice(0,change.index))&&involves(entry,text,previous,change,forms,active)){
            active.delete(id);local.set(id,{date,closed:true});continue
          }
          const hit=text.match(rule.use)
          if(!hit||rule.except?.test(context)||unreal.test(carry+text.slice(0,hit.index)))continue
          if(rule.past&&(!past.test(context)||/第一次|首次|初次/.test(text)&&!past.test(previous+text.slice(0,hit.index))))continue
          if(!involves(entry,text,previous,hit,forms,active))continue
          const once=id+'\0'+row.no
          if(emitted.has(once))continue
          emitted.add(once)
          // 如果地点紧挨动作，将两者一起定位，避免只选中动作而漏掉关键地名。
          const offset=rule.place&&text.slice(0,hit.index).endsWith(name)?hit.index-name.length:hit.index
          const now={name,key:rule.key,value:text.slice(offset,hit.index+hit[0].length),start:start+offset,end:start+hit.index+hit[0].length}
          const source=local.has(id)?{...old,row:{...old.row,cid:'@',title:'本章'}}:old
          const issue=hash(['implicit',id,source.row?.cid||source.id,source.row?.no,source.value,row.no,row.text,now.start-row.start].join('|'))
          found.push({id:issue,inferred:true,now,old:source,row,hint:{type:'inferred',text:'隐含疑点 · '+rule.why}})
        }
        if(d){
          const old={name:d.name,key:d.rule.key,value:d.value,start:start+d.pos,end:start+d.pos+d.value.length,row}
          const entry={...d,old,date}
          active.set(d.id,entry);local.set(d.id,entry)
        }
        previous=text
        carry=/[，,]$/.test(raw)&&!d?(carry+text).slice(-64):''
      }
    }
    // 单章试算不回写索引。全书按章节收集，同时保留早期记录供倒叙查询。
    if(commit)for(const [id,entry] of local){
      const head=index.get(id)
      if(!date||!head?.date||head.date<=date)index.set(id,{...entry,previous:head})
    }
    return found
  }
  const restrictionCue=/没|未|无|不|旱鸭子|文盲|目不识丁|失明|失聪|全盲|全聋|盲人|聋子|独生|失去|截去|砍掉|截掉|切除/
  return {seed,scan}
})()
if(typeof module!=='undefined')module.exports=Continuity

/* 照卷 · 离线文本处理。所有偏移均以原文的 UTF-16 位置计，供编辑器直接定位。 */
const Lens = (() => {
  const details=typeof StoryDetails==='undefined'?require('./details.js'):StoryDetails
  const continuity=typeof Continuity==='undefined'?require('./inference.js'):Continuity
  const uid = () => crypto.randomUUID()
  const clean = t => t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const count = t => t.replace(/\s/g,'').length
  const valueKey = (s,k) => s + '\0' + k
  function split(raw,title='未命名章节',auto=true){
    const s=clean(raw).trim()
    if(!s) return []
    if(!auto) return [{title,body:s}]
    const hd=/^[ \t　]*(?:#{1,6}[ \t]*)?(?:(?:正文[ 　]*)?第[ \t　]*[〇零一二两三四五六七八九十百千万0-9０-９]+[ \t　]*[章回节卷篇]|序章|楔子|尾声|后记|番外(?:[〇零一二两三四五六七八九十0-9０-９]+)?|chapter[ \t]+\d+)(?:[ \t　:：.、·—-][^\n]{0,64}|[^，。！？；、“”\n\s]{0,24})?[ \t　]*$/gim
    const heads=[...s.matchAll(hd)]
    if(!heads.length) return [{title,body:s}]
    const out=[], pre=s.slice(0,heads[0].index).trim()
    if(pre) out.push({title:title+' · 卷首',body:pre})
    heads.forEach((h,i)=>{
      const body=s.slice(h.index+h[0].length,heads[i+1]?.index??s.length).trim()
      out.push({title:h[0].trim().replace(/^#+\s*/,''),body})
    })
    return out
  }
  const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  const N='[0-9０-９零〇一二两三四五六七八九十百]+'
  function num(s){
    s=s.normalize('NFKC').replace(/两/g,'二').replace(/〇/g,'零')
    let n=0,tmp=''
    for(const c of s){
      const d='零一二三四五六七八九'.indexOf(c)
      if(c==='百'||c==='十'){n+=Number(tmp||1)*(c==='百'?100:10);tmp=''}
      else tmp+=d<0?c:d
    }
    return n+Number(tmp)
  }
  const normKey=k=>({__proto__:null,'年纪':'年龄','身高为':'身高','座次':'座位','爸爸':'父亲','妈妈':'母亲','头发颜色':'发色','眼睛颜色':'瞳色','血型为':'血型','左撇子':'惯用手','父亲职业':'父亲的职业','母亲职业':'母亲的职业','爸爸的职业':'父亲的职业','妈妈的职业':'母亲的职业'}[k]||k).replace(/^爸爸/,'父亲').replace(/^妈妈/,'母亲')
  function normalize(k,v){
    v=v.normalize('NFKC').replace(/\s/g,'').toLowerCase()
    if(k==='身高'){
      const metric=v.match(/^(.+?)米([零一二三四五六七八九\d]{1,2})$/)
      if(metric)return ''+(num(metric[1])*100+num(metric[2])*(metric[2].length===1?10:1))
      if(/^\d(\.\d+)?(米|m)$/.test(v))return String(Math.round(100*parseFloat(v)))
      v=v.replace(/(厘米|公分|cm)$/,'')
    }
    if(k==='年龄')v=v.replace(/周?岁$/,'')
    if(k==='座位')v=v.replace(/第|个|座位?|位置|号|列|的|靠|边|排的/g,'').replace(/行/g,'排').replace(/组/g,'排')
    if(k==='血型')v=v.toUpperCase().replace(/型血?$/,'')
    if(/色$/.test(k))v=v.replace(/色$/,'')
    if(k==='惯用手')v=v.replace(/撇子|手|利手/g,'')
    if(['年龄','身高','班级','年级','生日','座位','体重','学号','楼层','房间号'].includes(k))
      return v.replace(new RegExp(N,'g'),s=>String(num(s))).replace(/日$/,'号').replace(/[()]/g,'')
    return v
  }
  const colors='(?:深|浅|暗|淡|亮|酒|墨|天|海|藏|银|米|灰|焦糖|玫瑰|橘|湛|蔚|湖|纯|鹅|雪|宝|火|金|粉|棕|咖啡|栗|琥珀)?(?:红|黄|蓝|绿|白|黑|紫|橙|灰|棕|褐|粉|青|金|银|橘|栗|咖啡|琥珀)色'
  const jobs='(?:外科|内科|儿科|牙科|语文|数学|英语|高中|小学|中学|大学|物理|化学|历史|音乐|美术|体育|退休|急诊科|急诊|钢琴|小提琴|建筑|摄影|软件)?(?:医生|大夫|护士|教师|老师|教授|作家|厨师|船长|渔民|律师|警察|司机|程序员|记者|编辑|设计师|摄影师|画家|店主|商人|工程师|建筑师|运动员|演员|歌手|飞行员|校长|钢琴家|消防员|邮递员|兽医|花艺师|学生|工人|海员|水手|会计|军人|音乐家|公务员|翻译|法官|店员|老板)'
  const seat='(?:第?'+N+'(?:排|行|组)(?:的)?(?:第?'+N+'(?:列|号|座|个(?:座位|位置)?)|[靠临]?(?:窗|门|走廊|过道)(?:边)?)?|[靠临](?:窗|门|走廊|过道)(?:边)?)'
  const link='(?:是|为|有|叫做|名叫|叫|[:：]|写着|填着|写的是|只有|已有|刚满|满了|才|已满|刚|约|只)?'
  const person='[一-龥]{2,4}?(?=，|。|、|！|？|；|[\\s”]|$)'
  const attributes=[
    ['身高','(?:的)?(?:身高|个子|身高只有|高)?'+link+'('+N+'(?:\\.[0-9０-９]+)?(?:厘米|公分|cm|米[0-9０-９零一二三四五六七八九]{0,2}|m\\b))'],
    ['年龄','(?:的)?(?:年龄|年纪|今年|那年|当时|如今|现在|已经|才|年仅|年满|年方|刚过|刚刚)?'+link+'('+N+'周?岁)'],
    ['座位','(?:的)?(?:座位|位置|一直|依然|仍然|仍|总是|就|又|正|还)?(?:坐在|坐到了|坐到|坐回了|坐回|坐|在|是|位于|搬到|换到|[:：])('+seat+')'],
    ['生日','(?:的)?(?:生日|出生日期)'+link+'(?:在)?((?:'+N+'年)?'+N+'月'+N+'[日号])'],
    ['血型','(?:的)?血型'+link+'((?:AB|A|B|O)(?:型血?)?)(?![a-z])'],
    ['血型','(?:的)?'+link+'((?:AB|A|B|O)型血?)'],
    ['班级','(?:的)?(?:班级|就读于|在|来自|是|转到|转入|读|分在|上)?'+link+'((?:(?:初|高|大)'+N+'|'+N+'年级)?[（(]?'+N+'[）)]?班)'],
    ['体重','(?:的)?体重'+link+'('+N+'(?:公斤|千克|kg|斤))'],
    ['惯用手','(?:的)?(?:惯用手|习惯用)'+link+'([左右](?:手|撇子|利手))'],
    ['惯用手','(?:是个|是)?([左右](?:撇子|利手))'],
    ['发色','(?:的)?(?:头发|发色|长发|短发|有一头|留着一头|有着一头)'+link+'('+colors+')'],
    ['瞳色','(?:的)?(?:眼睛|眼眸|瞳色|瞳孔|眸子|虹膜)'+link+'('+colors+')'],
    ['颜色','(?:是|为)(?:一只|一条)?([黑白黄灰橘棕褐])(?=[猫狗](?:[，,、”]|$))'],
    ['颜色','(?:的)?(?:颜色|毛色|外壳|表面|通体|原本|依然|一直)?(?:是|为|呈|[:：]|刷成|涂成|是个|是一把|是一只|是一辆|是一枚|是一条)('+colors+')'],
    ['职业','(?:的)?(?:职业|工作)?(?:是|当|做|担任|成了|是个|是名|是一名|是一位|是一个|[:：])('+jobs+')'],
    ...['父亲','爸爸','母亲','妈妈','哥哥','姐姐','弟弟','妹妹','爷爷','奶奶','外婆','外公'].map(r=>
      [normKey(r)+'的职业','(?:的)?'+r+'(?:的职业|的工作)?(?:是|当|做|担任|成了|是个|是名|是一名|是一位|是一个|[:：])('+jobs+')']),
    ...['父亲','爸爸','母亲','妈妈','哥哥','姐姐','弟弟','妹妹','同桌','班主任','好友','室友'].map(r=>
      [normKey(r),'(?:的)?'+r+'(?:的名字是|叫做|叫|名叫|是|为|[:：])('+person+')']),
    ...['学校','住址','出生地','家乡','籍贯','故乡','绰号','小名','姓氏','学号','房间号','星座','国籍','专业','楼层','性别','品种'].map(k=>[k,'(?:的)?'+k+link+'([一-龥a-z0-9０-９-]{1,14})(?=，|。|！|？|；|[\\s”]|$)'])
  ]
  // 以属性作为锚点向前寻找主语，已登记的名称与别名优先。
  const bySubject=attributes.map(([k,p])=>[k,new RegExp('^'+p,'i')])
  const implicit=attributes.map(([k,p])=>[k,new RegExp(p,'ig')])
  const jobCue=new RegExp(jobs)
  const cues=/色|猫|狗|血型|身高|岁|米|cm|体重|[坐排班型]|生日|出生|发色|瞳色|眼[睛眸]|头发|颜色|爸|妈|母亲|父亲|哥哥|妹妹|姐姐|弟弟|奶奶|外婆|外公|爷爷|同桌|室友|好友|学校|故乡|籍贯|住址|家乡|学号|房间号|星座|国籍|楼层|性别|品种|专业|绰号|小名|姓氏|撇子|惯用手|[:：]/i
  function subject(prefix){
    const s=prefix.replace(/(?:的|现在|今年|当时|那年|已经|如今|才|刚满|年仅|仍然|刚刚|一直|还是|只有|还是个|刚好|不过|大约|大概|依旧|还|总是|刚|是|在|就)+$/g,'')
    const match=s.match(/[一-龥a-zA-Z·]{2,18}$/)
    if(!match)return ''
    const name=match[0].split(/(?:记得|说起|听说|原来|认识|看见|看到|发现|知道|叫做|叫|名叫|据说|那时|当年|这时|去年|今天|后来|班里|班上|开学时|转学生|新来的|只有|同学|男孩|女孩|学生|姓名|关于|那天|此时|其实|可是|但是|直到|然而|的)/).pop()
    if(/^(cm|kg|mm|ml|AB|年方|今年方|父亲|母亲|爸爸|妈妈|姐姐|哥哥|弟弟|妹妹|同桌|老师|名字|眼睛|头发|颜色|毛色|发色|瞳色|职业|外壳|职位|班主任|左手|右手)$/i.test(name))return ''
    if(name.length<2||name.length>6||/^(?:我们|她们|他们|自己|大家|当时|那年|那时|今年|身高|年龄|座位|此时|一个|那天|今天|昨天|去年|他|她|我|你|这个|那位|身旁|身边|教室|窗外|身形|那是|今年|那张|他的|她的|已经|只有|正好|刚满|大概|那个|座位在|现在|不到|还有|甚至|平时|大约|生日|那一年|当时的|如今|这是|这年|这孩子|差不多|那时候|那一年)$/.test(name)||/[有是了着过在没不也就和与或但比到从让把被这那都又很要将仍正能正再给才只往向]/.test(name))return ''
    return name
  }
  function lexicon(cards){
    const aliases=new Map(), custom=new Map()
    for(const f of cards){
      for(const n of [f.name,...(f.aliases||[])])aliases.set(n,f.name)
      if(!custom.has(f.name))custom.set(f.name,new Set())
      if(!['备注','剧情','伏笔','规则','人物关系','设定'].includes(f.key))custom.get(f.name).add(f.key)
    }
    return {aliases,custom}
  }
  function extract(t,lex=lexicon([])){
    const facts=[],seen=new Set()
    const names=[...lex.aliases.keys()].filter(Boolean).sort((a,b)=>b.length-a.length)
    const named=names.length?new RegExp(names.map(escapeRe).join('|'),'g'):null
    const customPatterns=new Map()
    for(const [name,keys] of lex.custom){
      const pats=[]
      for(const k of keys)if(!bySubject.some(([a])=>a===k))
        pats.push([k,new RegExp('^(?:的)?'+escapeRe(k)+'(?:是|为|叫|[:：]|叫做|名叫|在)([^，。！？、；：”“\\s]{1,24})(?=[，。！？；”\\s]|$)')])
      customPatterns.set(name,pats)
    }
    let prior='',priorPet=false
    for(const sent of t.matchAll(/[^。！？；\n]+/g)){
      const raw=sent[0],base=facts.length
      let s=raw,offsets=null
      if(/[ \t　]/.test(raw)){
        offsets=[]
        s=raw.replace(/[^]/g,(c,i)=>{if(c.trim()){offsets.push(i);return c}return ''})
      }
      const absolute=i=>sent.index+(offsets?offsets[i]:i)
      const mentions=named?[...s.matchAll(named)]:[]
      const put=(name,k,m,at)=>{
        const pos=at+m[0].lastIndexOf(m[1]),start=absolute(pos),end=absolute(pos+m[1].length-1)+1
        const value=t.slice(start,end)
        // 已登记的「毛色」沿用原属性，避免与手动设定、时间线重复提示。
        const keys=lex.custom.get(name)
        if(k==='颜色'&&keys?.has('毛色')&&!keys.has('颜色'))k='毛色'
        const id=start+'|'+k
        if(!name||seen.has(id)|| !value|| /^(?:不是|不叫|并非|不在|没有|未知|不详|待定|未定)/.test(value))return
        if(/(?:不|并非|没|不是|不到|接近|超过|将近|约|好像|似乎|差不多|如果|仿佛|猜测|大概|要是|难道|假如|听说)/.test(s.slice(Math.max(0,at-4),pos)))return
        if(k==='身高'&&!(+normalize(k,value)>24&&+normalize(k,value)<310))return
        if(k==='班级'&&/(?:我们|他们|她们|大家|一共|总共|合计|共有|共是)/.test(name))return
        if(k==='年龄'&&!(+normalize(k,value)<1000))return
        if((k==='父亲'||k==='母亲'||k==='同桌'||k==='班主任'||k==='室友'||k==='好友'||/^(哥哥|姐姐|弟弟|妹妹)$/.test(k)) && (new RegExp('^(?:一名|一个|一位|个|名|位)?'+jobs+'$').test(value)||/^[一他她我你个]|[的了在]/.test(value)))return
        if(k==='座位' && !/(?:排|组|行|列|窗|门|过道|走廊)/.test(value))return
        if(k==='职业'&&/(?:父亲|母亲|妈妈|爸爸|哥哥|姐姐|妹妹|弟弟|奶奶|爷爷|外婆|外公)(?:的职业)?$/.test(s.slice(0,at)))return
        if(k==='颜色'&&/(?:眼睛|瞳色|眸子|眼眸|头发|发色|长发|短发|瞳孔|虹膜)$/.test(s.slice(0,at)))return
        facts.push({name,key:k,value,start,end})
        seen.add(id)
      }
      function scan(name,pos){
        const a=s.slice(pos,pos+72)
        const leading=a.match(/^[ \t　]*(?:[，,（(][ \t　]*)?/)[0].length
        const tail=a.slice(leading)
        for(const [k,re] of [...bySubject,...(customPatterns.get(name)||[])]){
          const m=tail.match(re)
          if(m)put(name,k,m,pos+leading)
        }
      }
      for(const m of mentions)scan(lex.aliases.get(m[0]),m.index+m[0].length)
      // 颜色在名字之前时，只取有命名线索、常见昵称或已登记名称的猫狗。
      // 传入截至颜色的片段，避免「白狗小白」把名字里的白作为修改位置。
      if(/[猫狗]/.test(s)){
        const pet=(name,match,at)=>{
          if(/(?:想|希望|计划|准备|打算|如果|假如|听说|不准|不能|不愿|不想|没能)$/.test(s.slice(0,at)))return
          put(lex.aliases.get(name)||subject(name),'颜色',match,at)
        }
        for(const m of s.matchAll(/(^|[，,、]|(?:养[了着的]?|有)(?:一?[只条])?)([黑白黄灰橘棕褐]色?)(?:的)?[猫狗]([，,]?(?:名字叫|名叫|名为|叫做|叫))?([一-龥]{2,4})(?=[，,、”]|$)/g)){
          const name=m[4]
          if(!m[3]&&!lex.aliases.has(name)&&!(/^(?:[小大阿][一-龥]|([一-龥])\1)$/.test(name)))continue
          pet(name,[m[1]+m[2],m[2]],m.index)
        }
        for(const m of s.matchAll(/(养[了着]?(?:一只|一条)?(?:名叫|叫做|叫)([一-龥]{2,4})的)([黑白黄灰橘棕褐]色?)(?=的?[猫狗](?:[，,、”]|$))/g))
          pet(m[2],[m[0],m[3]],m.index)
      }
      // 代词仅承接紧邻的单一已知主语
      if(prior&&!mentions.length&&(!priorPet||s.startsWith('它'))&&/^\s*[他她它](?!们)/.test(s))scan(prior,s.search(/[他她它]/)+1)
      if(cues.test(s)||jobCue.test(s)){
        // 同一分句中的省略主语，例如“林雨，女，十五岁，身高一米六三”。
        const lead=s.match(/^([一-龥·]{2,5})[，,](?:[男女][，,])?(?=身高|年龄|今年|生日|血型|体重|[0-9零一二三四五六七八九十])/)
        if(lead){
          const name=lex.aliases.get(lead[1])||subject(lead[1])
          if(name)scan(name,lead[0].length)
        }
        for(const [k,re] of implicit){
          for(const m of s.matchAll(re)){
            if(/[，,、]/.test(s[m.index-1]||'')&&/[，,、]/.test(s.slice(0,m.index-1)))continue
            const prefix=s.slice(0,m.index).replace(/[（(，, \t　]+$/,'')
            if(!prefix||mentions.some(n=>n.index+n[0].length===prefix.length||n.index<m.index&&n.index+n[0].length>m.index))continue
            const n=subject(prefix)
            if(n)put(lex.aliases.get(n)||n,k,m,m.index)
          }
        }
        for(const m of s.matchAll(/(?:^|[，,、\s“])([一-龥a-zA-Z·]{2,6})的([一-龥]{1,8})[：:]\s*([^，。、；！？\s”]{1,24})/g)){
          if(/^(?:[一-龥]{0,3}(?:说|笑|答|问|喊|哭|叫|叹|骂|应|言|嚷|吩咐)道?|道|话|声音|回答)$/.test(m[2]))continue
          const n=lex.aliases.get(m[1])||m[1]
          put(n,normKey(m[2]),[m[0],m[3]],m.index)
        }
      }
      for(let i=base;i<facts.length;i++){
        const f=facts[i]
        const end=offsets?offsets.indexOf(f.end-sent.index-1)+1:f.end-sent.index
        const next=s.slice(end).match(/^(?:[，,、]|的?[（(])(?:他|她)?(?=今年|现年|年龄|年纪|身高|体重|血型|生日|坐在|座位|同桌|父亲|母亲|爸爸|妈妈|哥哥|姐姐|妹妹|弟弟|眼睛|瞳色|头发|发色|班级|学校|家乡|[0-9零一二三四五六七八九十])/)
        if(next)scan(f.name,end+next[0].length)
      }
      const subjects=new Set([...mentions.map(m=>lex.aliases.get(m[0])),...facts.slice(base).map(f=>f.name)])
      prior=subjects.size===1?[...subjects][0]:''
      priorPet=!!prior&&((/[猫狗]|毛色/.test(s)&&facts.slice(base).some(f=>f.key==='颜色'||f.key==='毛色'))||
        priorPet&&s.startsWith('它'))
    }
    return facts.sort((a,b)=>a.start-b.start)
  }
  function paragraphs(ch){
    const out=[]
    for(const m of ch.body.matchAll(/[^\n]+/g)){
      if(!m[0].trim())continue
      const start=m.index+m[0].search(/\S/)
      const line=m[0].trim(),no=out.length+1
      out.push({cid:ch.id,title:ch.title,no,start,text:line})
    }
    return out
  }
  function locate(rows,index){
    let l=0,r=rows.length-1
    while(l<r){const m=Math.ceil((l+r)/2);if(rows[m].start<=index)l=m;else r=m-1}
    return rows[l]
  }
  const categories=['固定','可变','临时','认知']
  function category(key){
    if(/^(生日|出生日期|出生地|血型|籍贯|故乡|生父|生母|性别)$/.test(key))return '固定'
    if(/(知道|认识|掌握|获悉|秘密|所知|记忆|认知)/.test(key))return '认知'
    if(/(衣着|穿着|所在|携带|伤势|情绪|状态)/.test(key))return '临时'
    return '可变'
  }
  function validDate(d){
    if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d))return false
    const iso=new Date(d+'T00:00:00Z')
    return Number.isFinite(+iso)&&iso.toISOString().startsWith(d+'T')
  }
  // 已确认的变化属于章节和段落。倒叙章节仅可使用此前出现、且故事日期不晚于本章的状态。
  function eventOf(raw){
    if(!raw||!['name','key','value'].every(k=>typeof raw[k]==='string'&&raw[k].trim()))throw Error('请填写对象、属性和变化后的内容。')
    const f={name:raw.name.trim(),key:normKey(raw.key.trim()),value:raw.value.trim()}
    if(typeof f.key!=='string'||f.name.length>48||f.key.length>36||f.value.length>512)throw Error('事件内容过长或属性无效。')
    const para=raw.para??1
    if(!Number.isInteger(para)||para<1||para>1000000)throw Error('请填写有效的起始段号。')
    return {...f,para,kind:categories.includes(raw.kind)?raw.kind:category(f.key),note:String(raw.note||'').slice(0,500),id:typeof raw.id==='string'&&/^[a-f0-9-]{36}$/.test(raw.id)?raw.id:uid()}
  }
  function reason(f,old,lines,row,date,latest){
    const k=f.key,kind=old.kind||category(k)
    if(kind==='固定')return {type:'fixed',text:'固定属性有差异，建议核实人物和原文。'}
    const before=row.text.slice(0,Math.max(0,f.start-row.start))
    const context=((lines[row.no-2]?.text||'')+'。'+before).slice(-95)
    if(/回忆起|记忆里|梦里|梦中|想当年|回到那年|回想起|那时候|多年前|小时候/.test(context))
      return {type:'uncertain',text:'可能是回忆或梦境，请按场景发生时间核对。'}
    if(/没有|并未|没能|取消|打算|正要|准备|假如|如果|要是|计划|差点|尚未|未曾|拒绝|并不|并非|不是|听说|据说|传闻|也许|可能|似乎/.test(context))return null
    if(k==='年龄'){
      const delta=Number(normalize(k,f.value))-Number(normalize(k,old.value))
      const gap=context.match(/([零一二两三四五六七八九十百0-9０-９]+)年(?:以|之)?后/)
      if(delta>0&&gap&&num(gap[1])===delta&&(!date||!old.date||Math.abs((Date.parse(date)-Date.parse(old.date))/86400000-delta*365.25)<60))return {type:'likely',text:'文中经过了'+delta+'年，年龄增幅吻合。'}
      if(delta===1&&/过完(?:了)?生日|刚过(?:了)?生日|刚满|生日当天|过了(?:一次)?生日/.test(context))
        return {type:'likely',text:'附近提到生日，年龄恰好增加一岁。'}
      if(validDate(old.date)&&validDate(date)&&date>old.date){
        const day=latest.get(valueKey(f.name,'生日'))?.value?.match(new RegExp('('+N+')月('+N+')[日号]'))
        const yearDiff=Number(date.slice(0,4))-Number(old.date.slice(0,4))
        if(day){
          const md=String(num(day[1])).padStart(2,'0')+'-'+String(num(day[2])).padStart(2,'0')
          if(validDate('2000-'+md)&&delta===yearDiff+(date.slice(5)>=md?1:0)-(old.date.slice(5)>=md?1:0))
            return {type:'likely',text:'两章之间经过生日，年龄变化与日期相符。'}
        }else if(date.slice(5)===old.date.slice(5)&&delta===yearDiff)
          return {type:'likely',text:'两章相隔整整'+yearDiff+'年，年龄变化相符。'}
      }
      return {type:'uncertain',text:'缺少与年龄差相符的时间依据，请检查生日或时间跨度。'}
    }
    // A nearby change about a different named character is not evidence for this one.
    const other=context.match(/(?:给|替|让|把|为)([一-龥]{2,4}?)(?:重新|调座|换座|换了座|换了同桌|调到)/)
    if(other&&other[1]!==f.name&&!f.name.endsWith(other[1]))return {type:'uncertain',text:'附近提到的人物可能不同，请检查变化对象。'}
    const cues=[
      [/座位|同桌/,/调(?:了|整了?)?座(?:位)?|重新(?:安排|调整|分配|排)(?:了)?座位|换(?:了|过|完)?座位|换(?:了|过)?同桌|换到|挪到|调到/,'附近有调整座位的描述'],
      [/职业|工作/,/转行|改行|换了工作|离职后|辞职后|退休后|入职了/,'附近有工作变动的描述'],
      [/班级|学校/,/转学|转班|分班|升入|转入/,'附近有转学或分班的描述'],
      [/发色/,/染发|染了头发|把头发染|重新染|刚染/,'附近有染发的描述'],
      [/家乡|住址|住所/,/搬家|搬到|迁居|搬进/,'附近有迁居的描述']
    ]
    for(const [key,re,msg] of cues)if(key.test(k)&&re.test(context))
      return {type:'likely',text:msg+'，请确认变化对象和起点。'}
    return null
  }
  function addEventNames(lex,events=[]){
    for(const e of events){
      lex.aliases.set(e.name,e.name)
      if(!lex.custom.has(e.name))lex.custom.set(e.name,new Set())
      lex.custom.get(e.name).add(e.key)
    }
  }
  function build(chapters,cards,asOf=''){
    const lex=lexicon(cards),manual=new Map(cards.map(f=>[valueKey(f.name,f.key),f]))
    const db={details:details.create(),constraints:continuity.seed(cards,lex),latest:new Map(manual),manual,history:[],rows:[],lex,cards,reviews:[],track:new Map(),events:[]}
    const record=item=>{
      const k=valueKey(item.name,item.key)
      if(!db.track.has(k))db.track.set(k,[])
      db.track.get(k).push(item)
      if(item.kind==='临时')return
      const previous=db.latest.get(k)
      if(!item.event&&(manual.has(k)||previous?.event))return
      if(previous?.date&&item.date&&item.date<previous.date&&!!item.event===!!previous.event)return
      db.latest.set(k,item)
    }
    for(const c of chapters){
      const lines=paragraphs(c),day=c.date||''
      if(asOf&&day&&day>asOf)continue
      for(const p of lines)db.rows.push(p)
      addEventNames(lex,c.changes)
      const facts=extract(c.body,lex)
      const found=compare(facts,db,lines,c,lex,true)
      for(const x of found.conflicts)db.reviews.push({...x,cid:c.id,title:c.title})
      for(const f of facts){
        const item={...f,row:locate(lines,f.start),date:day}
        db.history.push(item)
        const transient=(c.changes||[]).some(e=>e.kind==='临时'&&e.name===item.name&&e.key===item.key&&e.para<=item.row.no)
        if(!transient)record(item)
        lex.aliases.set(f.name,f.name)
      }
      for(const e of [...(c.changes||[])].sort((a,b)=>a.para-b.para)){
        const row=lines[e.para-1]
        if(!row)continue
        const item={...e,event:true,row,date:day}
        db.events.push(item);record(item)
      }
    }
    if(asOf)for(const k of db.track.keys()){
      const f=atDate(db,k,asOf)
      if(f)db.latest.set(k,f)
    }
    return db
  }
  function atDate(db,k,date){
    if(!date)return db.latest.get(k)
    let current=db.manual.get(k)
    for(const item of db.track.get(k)||[]){
      if(item.date>date||item.kind==='临时')continue
      if(!item.event&&(current?.event||db.manual.has(k)))continue
      if(!current||item.event&&!current.event||!current.date||!item.date||current.date<=item.date)current=item
    }
    return current
  }
  function hash(s){
    let h=2166136261
    for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
    return (h>>>0).toString(36)
  }
  function check(t,db,c={}){
    const lex={aliases:new Map(db.lex.aliases),custom:new Map([...db.lex.custom].map(([n,keys])=>[n,new Set(keys)]))}
    addEventNames(lex,c.changes)
    return compare(extract(t,lex),db,paragraphs({id:'@',title:'本章',body:t}),c,lex,false)
  }
  function compare(fs,db,lines,c,lex,commit){
    const conflicts=[],local=new Map(),cache=new Map(),applied=new Map()
    const changes=[...(c.changes||[])].sort((a,b)=>a.para-b.para)
    let ix=0
    for(const f of fs){
      const k=valueKey(f.name,f.key),row=locate(lines,f.start)
      while(ix<changes.length&&changes[ix].para<=row.no){
        const e=changes[ix++],key=valueKey(e.name,e.key)
        applied.set(key,{...e,event:true,date:c.date,row:{...lines[e.para-1],cid:'@',title:'本章'}})
        local.delete(key)
      }
      if(!cache.has(k))cache.set(k,atDate(db,k,c.date))
      const ref=applied.get(k)||cache.get(k),earlier=local.get(k)
      const old=ref&&(ref.event||db.manual.has(k)||normalize(f.key,ref.value)!==normalize(f.key,f.value))?ref:earlier
      if(old&&normalize(f.key,old.value)!==normalize(f.key,f.value)){
        const id=hash([row.no,k,old.value,old.row?.cid||old.id,f.value,row.text,f.start-row.start].join('|'))
        const refs=c.date&&f.key==='年龄'?{get:key=>atDate(db,key,c.date)}:db.latest
        conflicts.push({id,now:f,old,row,hint:reason(f,old,lines,row,c.date,refs)})
      }
      local.set(k,{...f,row:{...row,cid:'@',title:'本章'}})
    }
    for(const issue of continuity.scan(db.constraints,lines,c,lex,hash,commit))conflicts.push(issue)
    for(const issue of details.scan(db.details,lines,c,lex,hash,commit))conflicts.push(issue)
    conflicts.sort((a,b)=>a.now.start-b.now.start)
    return {facts:fs,conflicts}
  }
  function effectiveCards(db,changes=[]){
    const map=new Map(db.cards.map(f=>[valueKey(f.name,f.key),f]))
    for(const f of [...db.latest.values()].filter(f=>f.event).concat(changes)){
      const key=valueKey(f.name,f.key)
      map.set(key,{...f,aliases:map.get(key)?.aliases||[],event:true})
    }
    return [...map.values()]
  }

  function grams(s){
    const list=[]
    for(const [t] of s.toLowerCase().matchAll(/[\u3400-\u9fff]+|[a-z0-9]+/g)){
      if(/[a-z0-9]/.test(t)||t.length===1){list.push(t);continue}
      for(let j=0;j<t.length-1;j++)list.push(t.slice(j,j+2))
    }
    return list
  }
  // 逆文档频率降低常见词的权重。用整段原文作为检索结果。
  function related(query,db,limit=15,priority=''){
    if(!query.trim()||!db.rows.length)return []
    const q=query.toLowerCase(),ct=new Map(),preferred=new Set(grams(priority))
    const terms=new Set(grams(q.length>15000?q.slice(0,5000)+q.slice(-10000):q))
    const focus=new Set()
    for(const [n,full] of db.lex.aliases){
      if(query.includes(n))focus.add(full)
      if(priority.includes(n))for(const g of grams(full))preferred.add(g)
    }
    const names=[...db.lex.aliases].filter(([,full])=>focus.has(full)).map(([n])=>n)
    const re=names.length?new RegExp(names.map(escapeRe).join('|'),'g'):null
    const candidates=[]
    for(const p of db.rows){
      const keys=new Set()
      for(const g of grams(p.text))if(terms.has(g))keys.add(g)
      const mentioned=re?new Set(p.text.match(re)||[]):new Set()
      if(!keys.size&&!mentioned.size)continue
      for(const g of keys)ct.set(g,(ct.get(g)||0)+1)
      candidates.push({p,keys,mentioned})
    }
    const scores=[]
    for(const {p,keys,mentioned} of candidates){
      const rank=g=>Math.log(1+(db.rows.length+.5)/(ct.get(g)+.5))
      const hits=[...keys].sort((a,b)=>rank(b)-rank(a))
      const score=(mentioned.size*6+hits.reduce((s,g)=>s+rank(g)*(preferred.has(g)?6:1),0))/(1+Math.sqrt(p.text.length/150))
      if(mentioned.size||score>1.6||q.length<8)
        scores.push({...p,score,hits:[...new Set([...mentioned,...hits])].slice(0,6)})
    }
    return scores.sort((a,b)=>b.score-a.score).slice(0,limit)
  }
  function search(s,db){
    const terms=s.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const keys=terms.map(t=>{
      const full=db.lex.aliases.get(t)
      return full?[...db.lex.aliases].filter(([,v])=>v===full).map(([k])=>k):[t]
    })
    return db.rows.filter(r=>keys.every(list=>list.some(w=>r.text.toLowerCase().includes(w.toLowerCase()))))
      .map(p=>({...p,hits:keys.flat()}))
  }
  const rowID=r=>r.cid+':'+hash(r.text)+':'+r.no
  function pack({db,changes=[],query='',plan='',pins=[],limit=2000,tail='',story=''}){
    const max=Math.max(1,Math.floor(limit)),included=new Set(),parts=[]
    let used=0,cut=false
    // Unicode code points, with room for line endings and the source in each section
    function add(text,partial=false,fromEnd=false){
      const sep=parts.length?'\n\n':'',room=max-used-sep.length
      const chars=Array.from(text)
      if(chars.length>room){
        cut=true
        if(!partial||room<30)return false
        text=fromEnd?'…'+chars.slice(1-room).join(''):chars.slice(0,room-1).join('')+'…'
      }
      parts.push(text);used+=Array.from(text).length+sep.length
      return true
    }
    add('请依据以下资料'+(story?'续写《'+story+'》':'续写小说')+'。尊重已确认设定，保持叙事视角和人物语气。若资料冲突，请先指出疑点。',true)
    if(plan.trim())add('【本次写作要求】\n'+plan.trim(),true)
    const focus=new Map()
    for(const [n,full] of db.lex.aliases){
      if(plan.includes(n))focus.set(full,2)
      else if(query.includes(n)&&!focus.has(full))focus.set(full,1)
    }
    const byFocus=(a,b)=>(focus.get(b.name)||0)-(focus.get(a.name)||0)
    const cards=effectiveCards(db,changes).sort(byFocus)
    const pinned=pins.length?db.rows.filter(r=>pins.includes(rowID(r))):[]
    const putRow=(r,manual=false)=>{
      if(included.has(r.text))return
      if(add('【'+(manual?'指定原文 · ':'')+r.title+' / 第'+r.no+'段】\n'+r.text,manual))included.add(r.text)
    }
    for(const r of pinned)putRow(r,true)
    if(cards.length){
      const arr=cards.map(f=>f.name+(f.aliases?.length?'（又称'+f.aliases.join('、')+'）':'')+' · '+f.key+'：'+f.value+(f.event?'（'+(f.date||'剧情变化')+(f.note?'，'+f.note:'')+'）':''))
      const budget=Math.min(Math.max(160,Math.floor((max-used)*.45)),max-used-3)
      const block=['【已确认设定】']
      let size=block[0].length
      for(const f of arr){
        if(size+1+f.length<=budget){block.push(f);size+=1+f.length}else cut=true
      }
      if(block.length>1)add(block.join('\n'))
    }
    // 仅引用原句，不把自动识别的候选当作已确认设定。
    const identified=[...db.latest.values()].filter(f=>f.row&&focus.get(f.name)===2)
    const reserved=(max-used)*.38
    let selected=0
    for(const f of identified){
      if(f.row.text.length+f.row.title.length+16+selected<=reserved){
        const before=used
        putRow(f.row)
        selected+=used-before
      }
    }
    let ending=''
    if(tail.trim()){
      const end=Array.from(tail.trim()),n=Math.min(Math.floor((max-used)*.55),1500)
      if(n>16){
        if(end.length>n)cut=true
        ending=end.slice(-n).join('')
        add('【上文结尾】\n'+(end.length>n?'…':'')+ending)
      }
    }
    const suggest=related(plan+' '+query,db,24,plan)
    for(const r of suggest)if(!ending.includes(r.text))putRow(r)
    return {text:parts.join('\n\n'),used,cut,count:included.size}
  }
  // 保留精确偏移。即使同一段内这个字反复出现，也只标出实际证据所在的那一次。
  function focusRange(f,row=f?.row,width=350){
    if(!row||!f?.value)return
    const pos=f.start-row.start,end=f.end-row.start
    if(!(pos>=0&&end>pos&&row.text.slice(pos,end)===f.value))return
    const a=Math.max(0,Math.min(pos-Math.floor((width-f.value.length)/2),row.text.length-width))
    const b=Math.min(row.text.length,a+width)
    return {before:(a?'…':'')+row.text.slice(a,pos),value:f.value,after:row.text.slice(end,b)+(b<row.text.length?'…':'')}
  }
  return {focusRange,category,categories,eventOf,validDate,effectiveCards,uid,count,clean,split,normalize,normKey,extract,paragraphs,locate,build,check,related,search,pack,hash,rowID,valueKey,escapeRe}
})()
if(typeof module!=='undefined')module.exports=Lens
