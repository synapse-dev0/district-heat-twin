import * as T from 'three'
import {hues} from './dispatch.js'
// Both cameras share a vertical field of view at the original 16:10 aspect ratio.
// Keep a little extra lateral coverage for narrower viewports.
export function framing(w,W,H,ctrl){
 const {zoom=1,x=0,y=0}=ctrl,A=W/H
 const h=H*Math.min(1,A/1.38)*zoom
 const width=h*1.6
 return [(W-width)/2+W*x,(H-h)/2+H*y,width,h]
}
const v=new T.Vector3()
const light=[['#ff6326','#ff9c48','#fff4ba'],['#009ffe','#22deff','#d4ffff']]
function project(cam,W,H,p){
 v.set(...p).project(cam)
 if(!Number.isFinite(v.x+v.y+v.z)||v.z< -1||v.z>1||Math.abs(v.x)>12||Math.abs(v.y)>12)return null
 return [W*(v.x+1)/2,H*(1-v.y)/2]
}
function stroke(g,pts,c,weight,alpha=1,fill=false){
 if(!pts.length)return
 g.beginPath();let pen=false
 for(const point of pts){if(!point){pen=false;continue}if(pen)g.lineTo(...point);else g.moveTo(...point);pen=true}
 g.globalAlpha=alpha;g.lineWidth=weight;g.strokeStyle=c;g.stroke()
 if(fill){g.fillStyle=c;g.fill()}
}
function rings(g,x,y,rad,c){
 g.beginPath();g.arc(x,y,rad,0,2*Math.PI);g.strokeStyle=c;g.lineWidth=1.2;g.globalAlpha=.92;g.stroke()
 g.fillStyle='#0b2339';g.fill()
 g.beginPath();g.arc(x,y,rad*.46,0,Math.PI*2);g.fillStyle=c;g.fill()
}
export function overlay(g,W,H,cam,w,s,a,scale=1){
 const X=p=>project(cam,W,H,p)
 const temp=s.layer==='温度'&&w.footprints
 if(!temp&&!w.holo)return []
 const A=Math.min(2.1,Math.max(.84,W/1140))*Math.pow(scale,.46)
 g.save();g.lineCap='round';g.lineJoin='round'
 if(w.holo){
  let wash=g.createLinearGradient(0,0,0,H)
  wash.addColorStop(0,'rgba(2,20,41,.81)');wash.addColorStop(.54,'rgba(2,25,49,.64)');wash.addColorStop(1,'rgba(1,16,32,.83)')
  g.fillStyle=wash;g.fillRect(0,0,W,H)
  if(w.city){
   const d=w.baked==='block'?8:40,[mx,_,mz]=w.at
   for(let i=-14;i<=14;i++)for(let k=0;k<2;k++){
    const line=Array.from({length:31},(_,j)=>X([mx+(k?i:j-15)*d,0,mz+(k?j-15:i)*d]))
    stroke(g,line,'#74e3ff',.66,.11)
   }
  }
 }

 if(temp){
  const wash=g.createLinearGradient(0,0,0,H)
  wash.addColorStop(0,'rgba(4,23,42,.65)');wash.addColorStop(.55,'rgba(5,27,46,.48)');wash.addColorStop(1,'rgba(2,19,36,.67)')
  g.fillStyle=wash;g.fillRect(0,0,W,H)
  const sorted=w.footprints.map((item,i)=>({item,i,d:(cam.position.x-item[0])**2+(cam.position.z-item[1])**2}))
  for(const {item:[x,z,f,L,a],i} of sorted.sort((a,b)=>b.d-a.d)){
   const cos=Math.cos(a),sin=Math.sin(a),dep=(f>12?8:6.7)+.35
   const rect=h=>[[-1,-1], [1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>X([x+cos*u*(L/2+.25)+sin*v*dep,h,z-sin*u*(L/2+.25)+cos*v*dep]))
   const ground=rect(.14),roof=rect(f*3.04+1.68)
   if(ground.includes(null)||roof.includes(null))continue
   const col=hues[s.thermal.rows[i].kind],selected=s.highlight===i,dim=s.highlight>=0&&!selected||!!s.muted?.[i]
   if(selected){
    g.shadowColor=col;g.shadowBlur=22
    stroke(g,rect(.25),'#ffffff',3,1)
    g.shadowBlur=0
   }
   const path=(j,k)=>[roof[j],roof[k],ground[k],ground[j],roof[j]]
   for(let j=0;j<4;j++){
    const k=j+1,b=roof[j],e=roof[k],p=ground[k]
    if((e[0]-b[0])*(p[1]-b[1])-(e[1]-b[1])*(p[0]-b[0])>0)continue
    const r=path(j,k)
    stroke(g,r,col,1.35,dim?.36:selected?.8:.61,true)
    if(j%2)stroke(g,r,'#001637',1,.23,true)
    stroke(g,r,'#efffff',selected?2:.84,selected?.95:dim?.25:.56)
   }
   stroke(g,roof,col,1.2,dim?.68:.95,true)
   stroke(g,roof,'#fff',selected?2.8:1,selected?1:dim?.35:.8)
  }
  g.restore()
  return []
 }
 if(w.footprints){
  w.footprints.forEach(([x,z,f,L,angle],i)=>{
   const cos=Math.cos(angle),sin=Math.sin(angle)
   const rect=h=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([dx,dz])=>X([x+cos*dx*L/2+sin*dz*7,h,z-sin*dx*L/2+cos*dz*7]))
   const b=rect(.1),t=rect(f*3.02+1)
   if(b.includes(null)||t.includes(null))return
   const c='#7fdfff'
   stroke(g,t,c,.83,.46)
   for(let j=0;j<4;j++)stroke(g,[t[j],b[j]],c,.67,.24)
  })
 }

 const paths=w.flows.map(p=>{
  const pts=p.path.curves.flatMap((k,j)=>k.getPoints(k.isLineCurve3?Math.max(1,Math.ceil(k.getLength()/(w.city?6:.72))):9).slice(j?1:0).map(q=>X(q)))
  const pair=light[(p.hot??(p.flow>0))?0:1]
  const weight=A*(w.baked==='block'?3.25:p.r>1.2?3.4:p.r>.87?2.45:1.7)
  return {pts,pair,weight,sign:Math.sign(p.flow),junction:p.r>(w.baked==='block'?.25:.94)}
 })
 for(const [widen,alpha,col] of [[5,.1,0],[2.8,.24,0],[1.55,.63,0],[1,.98,1],[.36,.72,2]]){
  for(let p of paths)stroke(g,p.pts,p.pair[col],p.weight*widen,alpha)
 }
 for(let p of paths)if(p.junction)for(let pt of [p.pts[0],p.pts.at(-1)])if(pt)rings(g,...pt,p.weight*1.24,p.pair[1])
 g.restore()
 return paths
}
export function streaks(g,paths,a,t){
 g.save();g.lineCap='round';g.lineJoin='round'
 for(const {pts,weight,sign,pair} of paths){
  const period=39+weight*3
  g.setLineDash([weight*1.37,period]);g.lineDashOffset=-sign*t*.039*(a.total/104)
  stroke(g,pts,pair[2],weight*.87,.96)
 }
 g.restore()
}
