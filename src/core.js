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
