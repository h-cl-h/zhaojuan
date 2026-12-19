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
