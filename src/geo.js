import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const P=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0)
const unit=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),shapes=new Map()
const cached=(k,fn)=>{if(!shapes.has(k))shapes.set(k,fn());return shapes.get(k)}
export const C={ink:0x223a4b,dark:0x405565,steel:0x93a7b4,ice:0xe9eff3,paper:0xf9fcff,gray:0xc6d0d8,green:0x008e73,blue:0x16629a,hot:0xf2552b,cold:0x187aca,brass:0xd98c43}
const tmp=new T.Object3D(),q=new T.Quaternion()
export class World{
 constructor(span,angle=.42,elev=.54,at=[0,0,0]){
  this.span=span;this.angle=angle;this.elev=elev;this.at=V(...at);this.batches=new Map();this.tags=[];this.flows=[];this.steam=[];this.targets=[];this.serial=0
 }
 add(geo,c,x,y,z,w=1,h=1,d=1,rot=null,opt=''){
  const id=geo.uuid+'_'+opt
  if(!this.batches.has(id))this.batches.set(id,{geo,opt,list:[]})
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
  if(typeof rot=='number')tmp.rotation.set(0,rot,0)
  else if(Array.isArray(rot))tmp.rotation.set(...rot)
  else if(rot)tmp.quaternion.copy(rot)
  else tmp.quaternion.identity()
  tmp.updateMatrix()
  this.batches.get(id).list.push([tmp.matrix.clone(),c,this.hit||null])
 }
 box(c,x,y,z,w,h,d,rot=0,opt=''){this.add(unit,c,x,y,z,w,h,d,rot,opt)}
 round(c,x,y,z,w,h,d,r=.05,rot=0,opt=''){
  const g=cached(['r',w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r));this.add(g,c,x,y,z,1,1,1,rot,opt)}
 ball(c,x,y,z,w,h=w,d=w,opt=''){this.add(ball,c,x,y,z,w,h,d,0,opt)}
 cyl(c,x,y,z,r,l,ax='y',n=16,rt=r,opt=''){
  let g=cached('c'+n+':'+Math.round(rt/r*200),()=>new T.CylinderGeometry(rt/r,1,1,n))
  this.add(g,c,x,y,z,r,l,r,ax=='x'?[0,0,-P/2]:ax=='z'?[P/2,0,0]:ax=='y'?0:ax,opt)
 }
 line(c,a,b,r=.08,n=10,opt=''){
  let m=V(...a),v=V(...b).sub(m),l=v.length(); if(l<.00001)return
  let mid=m.addScaledVector(v,.5);this.cyl(c,...mid,r,l,q.setFromUnitVectors(Y,v.normalize()),n,r,opt)
 }
 pipe(c,pts,r=.12,flow=0,flange=false){
  const path=new T.CurvePath()
  pts.forEach((p,i)=>{
   if(i) {
    let u=V(...pts[i-1]),v=V(...p)
    if(u.distanceTo(v)<.00001)return
    this.line(c,...[pts[i-1],p],r,16,'metal')
    if(flange&&u.distanceTo(v)>.5)for(let f of [.15,.85]){
     let shaft=v.clone().sub(u).normalize(),middle=u.clone().lerp(v,f)
     this.line(C.steel,[...middle.clone().addScaledVector(shaft,-r*.32)],[...middle.clone().addScaledVector(shaft,r*.32)],1.36*r,20,'metal')
    }
    path.add(new T.LineCurve3(u,v))
   }
   if(i&&i<pts.length-1)this.ball(c,...p,r,r,r,'metal')
  })
  if(flow)this.flows.push({path,r,flow,len:path.getLength()})
 }
 tag(label,id,pos,type='',desc='',dx=0,dy=-30){this.tags.push({label,id,pos:V(...pos),type,desc,dx,dy})}
}
