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
