'use strict'
const StartPage=(()=>{
  const visible=()=>!$('#startPage').hidden
  // 兼容旧书库的单个断点。阅读位置独立于作品，避免更改插件的作品修订号。
  function position(book){
    const last=library.resume?.book===book.id?library.resume:library.recent?.find(r=>r.book===book.id)
    return last&&book.chapters.some(c=>c.id===last.chapter)?last.chapter:'draft'
  }
  function remember(){
    const last=library.resume
    if(last?.book===b.id&&last.chapter===chapter)return
    if(last&&last.book!==b.id){
      const ids=new Set(library.books.map(g=>g.id))
      const previous=[last,...(library.recent||[])]
      library.recent=previous.filter(r=>r.book!==b.id&&ids.has(r.book))
    }
    library.resume={book:b.id,chapter}
    save(false)
  }
  function show(){
    Desk.closeDrawer()
    const root=$('#startPage')
    $('#app').hidden=true
    root.replaceChildren($('#startTemplate').content.cloneNode(true))
    root.hidden=false
    root.scrollTop=0
    $('#homeLogo').innerHTML=logo+'照卷'
    $('#homeLinks').innerHTML=(Files.hosted?'<a href="/downloads" target="_blank" rel="noopener">'+icon('download',16)+'插件与下载</a>':'')+btn('help','使用帮助','help','ghost')
    $('#homeActions').innerHTML=btn('new','新建作品','plus','primary')+btn('homeImport','导入书稿','upload')+btn('restore','恢复备份','backup')
    $('#homeFind').innerHTML=searchbox('homeSearch','搜索作品')
    $('#homeVersion').textContent='照卷 '+APP_VERSION
    status()
    refresh()
  }
  function hide(){
    if(!visible())return
    $('#startPage').hidden=true
    $('#startPage').replaceChildren()
    $('#app').hidden=false
  }
  function open(book){
    if(!book)return
    if(book!==b)use(book)
    else if(!$('#draft'))go('editor',position(book))
    else{hide();Desk.editPage()}
  }
  function entry(book,where,shade){
    const current=book===b
    const c=book.chapters.find(ch=>ch.id===where)||book.draft
    const title=c.title||(c===book.draft?'未命名草稿':'未命名章节')
    const count=book.chapters.length+' 章前文'
    const total=current?format(book.chapters.reduce((n,ch)=>n+L.count(ch.body),L.count(book.draft.body)))+' 字 · ':''
    const label=book.demo?'打开示例':current?'继续写作':'打开'
    return '<button class="homeBook'+(current?' homeCurrent':'')+'" data-act="homeOpen" data-v="'+esc(book.id)+'">'+
      '<span class="bookCover cover'+shade+'" aria-hidden="true">'+$('#coverArt').innerHTML+'</span>'+
      '<span class="bookText"><span class="bookName"><strong class="clip" title="'+esc(book.name)+'">'+esc(book.name)+'</strong>'+(book.demo?'<span>示例</span>':'')+'</span>'+
      '<span class="bookChapter clip">'+icon(c===book.draft?'edit':'book',14)+esc(title)+'</span>'+
      '<span class="bookMeta clip">'+total+count+' · '+book.cards.length+' 条设定</span></span>'+
      '<span class="bookContinue">'+(current?label:'')+icon('arrow',17)+'</span></button>'
  }
  function refresh(){
    if(!visible())return
    const search=$('#homeSearch')
    const recent=new Map((library.recent||[]).map((r,i)=>[r.book,{order:i,chapter:r.chapter}]))
    // 只在书库更新时统计字数，输入搜索词时只查书名。封面配色按建书顺序轮换。
    const entries=library.books.map((book,i)=>{
      const last=recent.get(book.id)
      const order=book===b?-1:(last?.order??recent.size+library.books.length-i)
      const html=entry(book,book===b?chapter:last?.chapter,book.demo?0:1+i%4)
      return {name:book.name.toLowerCase(),order,html}
    }).sort((a,b)=>a.order-b.order)
    function filter(){
      const q=search.value.trim().toLowerCase()
      const books=entries.filter(g=>g.name.includes(q))
      $('#homeCount').textContent=books.length
      $('#homeBooks').innerHTML=books.map(g=>g.html).join('')||'<p class="homeEmpty">没有找到匹配的作品</p>'
    }
    search.oninput=filter
    filter()
  }
  return {show,hide,open,refresh,visible,position,remember}
})()
