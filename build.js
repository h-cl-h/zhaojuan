const fs=require('node:fs')
const get=name=>fs.readFileSync('src/'+name,'utf8')
const version=require('./release.cjs')()
let html=get('index.html').replace('/*VERSION*/',()=>JSON.stringify(version))
for(const [tag,file] of Object.entries({'/*STYLE*/':'style.css','/*GLASS*/':'glass.css','/*DESK*/':'desktop.js','/*COWRITE*/':'cowrite.js','/*CORE*/':'core.js','/*ASSIST*/':'assistant.js','/*EXTRA*/':'extra.js','/*FILES*/':'files.js','/*MODELS*/':'models.js','/*APP*/':'app.js'}))html=html.replace(tag,()=>get(file))
fs.writeFileSync('照卷.html',html)
const plugin='integration/plugins/zhaojuan/'
for(const name of ['core.js','assistant.js'])fs.copyFileSync('src/'+name,plugin+name)
