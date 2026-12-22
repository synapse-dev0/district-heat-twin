import {shots} from './shots.js'
import fs from 'node:fs'
import {makeWorld} from '../src/scenes.js'
import {defaults,forecast} from '../src/model.js'
import * as T from 'three'
const cfg=defaults()
for(const slug of process.argv.slice(2)){
 const s={river:slug==='district',view:slug.replace('cut','block').replace('district','city'),cfg,layer:'实景',unit:2,cut:slug==='cut',pane:'overview'}
 const pick=shots[slug];if(pick){s.view=pick[0]}
 const w=makeWorld(s,forecast(cfg)[48]),M=new T.Matrix4(),R=new T.Matrix3()
 if(pick){w.at.fromArray(pick[1]);w.angle=pick[2];w.elev=pick[3];w.dist=pick[4];w.fov=pick[5]}
 const file=fs.openSync('render/'+slug+'.mesh','w'),dict=new Map(),materials=[]
 let tot=0,verts=0
 const hdr={span:w.span,elev:w.elev,angle:w.angle,at:w.at.toArray(),fov:w.fov||34,dist:w.dist||w.span*1.05,steam:w.steam,materials,tags:w.tags.map(x=>[x.label,x.pos.toArray()])}
 const int=(...v)=>fs.writeSync(file,new Int32Array(v))
 for(const {geo,opt,list} of w.batches.values()){
  if(opt==='ghost'||opt==='shield'||opt==='skip')continue
  const p=geo.attributes.position,ix=geo.index?.array
  const count=p.count,faces=(ix?.length||count)/3
  const step=Math.max(1,Math.floor(60000/count))
  for(let j=0;j<list.length;j+=step){
   const n=Math.min(step,list.length-j),v=new Float32Array(n*count*3),ind=new Int32Array(n*faces*3),mi=new Int32Array(n*faces)
   let q=new T.Vector3()
   for(let k=0;k<n;k++){
    const [m,c]=list[j+k]
    for(let i=0;i<count;i++){
     q.fromBufferAttribute(p,i).applyMatrix4(m)
     v[3*(k*count+i)]=q.x;v[3*(k*count+i)+1]=-q.z;v[3*(k*count+i)+2]=q.y
    }
    for(let i=0;i<faces*3;i++)ind[3*faces*k+i]=k*count+(ix?ix[i]:i)
    const name=opt+':'+c
    if(!dict.has(name)){dict.set(name,dict.size);materials.push([opt,c])}
    mi.fill(dict.get(name),k*faces,(k+1)*faces)
   }
   int(v.length/3,ind.length/3);fs.writeSync(file,v);fs.writeSync(file,ind);fs.writeSync(file,mi);tot+=n*faces;verts+=count*n
  }
 }
 fs.closeSync(file)
 fs.writeFileSync('render/'+slug+'.json',JSON.stringify(hdr))
 console.log(slug,tot,verts,materials.length)
}
