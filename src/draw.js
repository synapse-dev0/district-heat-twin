import * as T from 'three'
import {framing} from './optics.js'
import {V} from './geo.js'
import {makeWorld} from './scenes.js'
export function buildScene(s,a){
 const w=makeWorld(s,a),scene=new T.Scene(),camera=w.baked?new T.PerspectiveCamera(w.fov,1.6,w.city?.53:.064,w.city?4700:320):new T.OrthographicCamera(-1,1,1,-1,.03,320)
 const materials={}
 if(w.city){scene.fog=new T.FogExp2(0xb6c0cc,w.baked==='block'?.00126:.0003);scene.background=new T.Color(0xb8c8d6)}
 for(let {geo,list,opt} of w.batches.values()){
  let transparent=['ghost','shield'].includes(opt)
  let alloy=['metal','galv','iron','chrome','glass','window','brass'].includes(opt)
  let mat=materials[opt]??=new T.MeshStandardMaterial({roughness:alloy?.29:opt==='floor'?.42:.79,metalness:alloy?(opt==='galv'?.78:.52):.035,emissive:opt==='light'?0xffce92:0,transparent,opacity:opt==='ghost'?.145:opt==='shield'?.16:1,depthWrite:!transparent})
  const o=new T.InstancedMesh(geo,mat,list.length)
  o.userData.ids=list.map((entry,i)=>{o.setMatrixAt(i,entry[0]);o.setColorAt(i,new T.Color(entry[1]));return entry[2]})
  o.userData.surface=opt
  o.receiveShadow=!transparent;o.castShadow=!transparent
  scene.add(o)
 }
 return {scene,camera,w,materials}
}
export function project(camera,w,width,height,ctrl={}){
 const {zoom=1,rot=0,elev=0,x=0,y=0}=ctrl
 const a=w.angle+rot,b=w.elev+elev,span=w.span*1.125/zoom*Math.max(1,width/height/1.38)
 const d=span*.5,H=d*height/width
 if(camera.isPerspectiveCamera){
  const [, ,vw,vh]=framing(w,width,height,ctrl)
  camera.zoom=vh/height
  camera.setViewOffset(width,height,-x*width,-y*height,width,height)
 }else{
 camera.left=-d-x*2*d;camera.right=d-x*2*d;camera.top=H+y*2*H;camera.bottom=-H+y*2*H
 }
 camera.position.copy(w.at).addScaledVector(V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)),w.dist||110)
 camera.lookAt(w.at);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
