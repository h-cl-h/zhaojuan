const fs=require('node:fs')
const get=name=>fs.readFileSync('src/'+name,'utf8')
// 同一个离线规则包供浏览器和单文件插件使用。
const core=get('details.js')+'\n'+get('inference.js')+'\n'+get('core.js')
const version=require('./release.cjs')()
let html=get('index.html').replace('/*VERSION*/',()=>JSON.stringify(version))
for(const [tag,file] of Object.entries({'/*STYLE*/':'style.css','/*HOME_STYLE*/':'home.css','/*HOME*/':'home.js','<!--HOME_SCENE-->':'scene.svg','/*GLASS*/':'glass.css','/*DESK*/':'desktop.js','/*COWRITE*/':'cowrite.js','/*CORE*/':'core.js','/*ASSIST*/':'assistant.js','/*EXTRA*/':'extra.js','/*FILES*/':'files.js','/*MODELS*/':'models.js','/*APP*/':'app.js'}))html=html.replace(tag,()=>file==='core.js'?core:get(file))
fs.writeFileSync('照卷.html',html)
const plugin='integration/plugins/zhaojuan/'
fs.writeFileSync(plugin+'core.js',core)
fs.copyFileSync('src/assistant.js',plugin+'assistant.js')
