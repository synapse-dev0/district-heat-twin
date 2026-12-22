// Build a standalone, offline HTML file without a local server or runtime CDN.
import {build} from 'esbuild'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const names=['city','district','station','exchange','block','cut','room','living','source','banks','entrance','houses','garden','east','north','west','yard']
const read=path=>fs.readFileSync(path,'utf8')
const images=Object.fromEntries(names.map(n=>[n,'data:image/jpeg;base64,'+fs.readFileSync('render/'+n+'.jpg').toString('base64')]))
const result=await build({
  entryPoints:['src/app.js'], loader:{'.exr':'binary'},
  bundle:true, minify:true, charset:'utf8', target:'es2022', format:'iife', write:false,
  plugins:[{
    name:'embedded-views',
    setup(build) {
      build.onResolve({filter:/^\.\.\/render\/plates\.json$/},()=>({path:'plates',namespace:'views'}))
      build.onLoad({filter:/.*/,namespace:'views'},()=>({contents:JSON.stringify(images),loader:'json'}))
    }
  }]
})
const notices=['LICENSE','assets/THREE-LICENSE.txt','assets/NOTICE.md'].map(read).join('\n')
const script=result.outputFiles[0].text+'\n/*\n'+notices+'\n*/'
const html=read('src/main.html')
  .replace('/*STYLE*/',()=>read('src/app.css'))
  .replace('/*APP*/',()=>script.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/index.html',html)
console.log('Built dist/index.html')
