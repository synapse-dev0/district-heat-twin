import {hues,kinds,buildingName,level} from './dispatch.js'
import {overlay,streaks} from './optics.js'
import photos from '../render/plates.json'
import * as T from 'three'
import {lightRig,pose,aim,relight} from './lighting.js'
import {travel,smooth} from './trip.js'
import {buildScene,project} from './draw.js'
import {software} from './software.js'
import {clip,f} from './model.js'
import {deg,t} from './i18n.js'
export function renderView(host,canvas,labels,act,interrupt){
 let rig,projector,follow=null,joining=null,renderer,scene,w,camera,materials,s,a,oldW=0,oldH=0,dirty=true,ctrl={},drag=null,labelsOn=true
 const fx=document.getElementById('optics'),moving=document.getElementById('moving')
 const g=fx.getContext('2d'),ani=moving.getContext('2d'),images={},pixelRatio=Math.min(1.72,window.devicePixelRatio||1)
 let paths=[],base='',point=null
 const zero=()=>({zoom:1,rot:0,elev:0,x:0,y:0})
 const targetFor=b=>b.scene==='station'?(b.mode==='secondary'?'block':'site0'):
  b.scene==='room'?'unit'+s.unit:b.scene==='block'?'room'+s.unit:
  b.dest==='block'?'block':b.dest==='source'?'source':'station'
 const card=document.getElementById('wayfinder')
 function warm(id){
  if(!renderer||!id||!photos[id]||images[id]||typeof Image==='undefined')return
  const img=images[id]=new Image()
  img.onload=img.onerror=()=>{dirty=true}
  img.src=photos[id]
 }
 const ray=new T.Raycaster(),spark=new T.SphereGeometry(1,7,5),flat=new T.MeshBasicMaterial({color:0xfffdf2})
 const mark=new T.Object3D(),cloudMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.248,depthWrite:false})
 try{
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
  if(!gl)throw Error('CPU')
  renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(1.85,window.devicePixelRatio||1))
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  rig=lightRig(renderer)
 }catch(e){renderer=null;document.body.classList.add('cpu')}
 const hint=document.getElementById('readout')
 const rendererMode=renderer?t('实时三维','Live 3D'):t('软件三维','Software 3D')
 function heatLabel(t){
  const id=Number(t.id.slice(4)),r=s.thermal.rows[id]
  t.el.classList.toggle('picked',id===s.highlight)
  t.el.classList.toggle('faded',s.highlight>=0&&id!==s.highlight||!!s.muted?.[id])
  t.el.style.setProperty?.('--tone',hues[r.kind])
  t.el.style.setProperty?.('--text',['#a3d5ff','#73f4d6','#ffb18c'][r.kind])
  t.val.textContent=f(r.value)+'°'
  t.el.querySelector('button').setAttribute?.('aria-label',buildingName(id)+' '+f(r.value)+' '+deg+' '+kinds[r.kind])
 }
 const tagVal=t_=>t_.type==='therm'?'':!t_.desc?'':t_.desc==='ts'?t('模拟供水 ','Sim. supply ')+f(a.ts)+' '+deg:t_.desc==='mean'?f(a.mean)+' '+deg:
  t_.desc.startsWith('flow')?f(a.flow[+t_.desc.at(-1)])+' t/h':f(a.zone[+t_.desc.at(-1)])+' '+deg
 function set(state,frame,reset=true){
  s=state;a=frame;joining=null;point=null
  projector?.dispose();projector=null
  if(scene){
   for(let ob of scene.children){if(ob.userData.floor){ob.geometry.dispose();ob.material.dispose()}if(ob.isInstancedMesh){ob.dispose();if(ob.geometry.userData.temp)ob.geometry.dispose()}if(ob.isLight)ob.dispose?.()}
   Object.values(materials).forEach(m=>m.dispose())
  }
  ;({scene,w,camera,materials}=buildScene(s,a))
  base=w.baked
  if(s.pane==='arch'&&s.layer==='实景'||s.cut&&s.view==='block'&&(s.pane!=='block'||s.k!==48||s.cfg.mode!=='auto'||s.cfg.target!==22||s.cfg.fault!=='ok'))base=''
  if(renderer)warm(base)
  host.classList.toggle('holo',!!w.holo)
  host.classList.toggle('env',!!w.city)
  host.classList.toggle('thermal',s.layer==='温度'&&!!w.footprints)
  if(reset){follow=null;ctrl=zero()}
  if(renderer){
   rig(w,scene)
   projector=relight(renderer,scene,w,materials,base,images,warm)
   if(!w.holo)for(let p of w.flows){
    p.count=Math.min(24,Math.ceil(p.len/w.span*34))
    p.mesh=new T.InstancedMesh(spark,flat,p.count);p.mesh.frustumCulled=false;p.mesh.userData.fx=true;scene.add(p.mesh)
   }
   if(w.steam.length&&!w.holo){
    w.clouds=new T.InstancedMesh(spark,cloudMat,w.steam.length*13);w.clouds.frustumCulled=false;scene.add(w.clouds)
   }
  }
  labels.replaceChildren()
  for(let t of w.tags){
   let el=document.createElement('div');el.className='tag '+t.type
   el.innerHTML='<i></i><b></b><button data-go="'+t.id+'">'+t.label+'<small></small></button>'
   labels.appendChild(el);t.el=el;t.val=el.querySelector('small');t.val.textContent=tagVal(t)
  }

  dirty=true
 }
 function tick(time){
  const width=host.clientWidth,height=host.clientHeight
  if(!w||!width||!height)return
  if(joining){
   joining.at??=time
   const r=Math.min(1,Math.max(0,(time-joining.at)/620)),amount=1-smooth(r)
   for(const key in ctrl){const n=key==='zoom'?1:0;ctrl[key]=n+(joining.from[key]-n)*amount}
   if(r>=1)joining=null
   dirty=true
  }
  if(oldW!==width||oldH!==height){
   if(renderer)renderer.setSize(width,height,false)
   else{const scale=Math.min(1,Math.sqrt(960000/(width*height)));canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale)}
   for(let o of [fx,moving]){o.width=Math.round(width*pixelRatio);o.height=Math.round(height*pixelRatio)}
   g.setTransform(pixelRatio,0,0,pixelRatio,0,0);ani.setTransform(pixelRatio,0,0,pixelRatio,0,0)
   dirty=true;oldW=width;oldH=height
  }
  if(!dirty&&w.holo){
   ani.clearRect(0,0,width,height);streaks(ani,paths,a,time);return
  }
  if(!dirty&&(!renderer||(!w.flows.length&&!w.steam.length)))return
  if(dirty){
   // The itinerary supplies a target for the regular orbit controls. Stopping
   // only releases the clock, so ray casting, labels and geometry stay in place.
   if(follow&&camera.isPerspectiveCamera){
    const [target,az,el,d,fov]=follow
    aim(camera,[target,az+ctrl.rot,el+ctrl.elev,d,fov],width/height)
    camera.zoom=ctrl.zoom*Math.min(1,width/height/1.38)
    camera.setViewOffset(width,height,-ctrl.x*width,-ctrl.y*height,width,height)
    camera.updateProjectionMatrix()
   }else{
    if(camera.isPerspectiveCamera)camera.fov=w.fov
    project(camera,w,width,height,ctrl)
   }
   const boxes=[]
   if(width>620&&w.holo)boxes.push({x:width-(w.holo?182:83),y:81,half:w.holo?176:76})
   const guideBox=card&&!card.hidden&&card.getBoundingClientRect?.()
   const tray=document.getElementById('thermalKey')
   const legend=tray&&!tray.hidden&&tray.getBoundingClientRect?.()
   const area=(guideBox||legend)&&host.getBoundingClientRect?.()
   const topo=!!w.footprints&&s.layer==='温度'
   if(area&&legend){
    const x=(legend.left+legend.right)/2-area.left
    for(let y=legend.top-area.top;y<=legend.bottom-area.top;y+=20)boxes.push({x,y,half:legend.width/2})
   }else if(topo)boxes.push({x:width/2,y:height-45,half:166},{x:width/2,y:height-73,half:166})
   const tags=topo?[...w.tags].sort((a,b)=>{
    const pr=t=>{
     const id=+t.id.slice(4)
     if(id===s.highlight)return 99
     const row=s.pane==='ops'&&s.highlight>=0?s.ops.current.rows[id]:s.thermal.rows[id]
     return s.muted?.[id]?-1:Math.abs(row.delta)
    }
    return pr(b)-pr(a)
   }):point?[...w.tags].sort((a,b)=>Number(b.id===point)-Number(a.id===point)):w.tags
   for(let t of tags){
    const n=t.pos.clone().project(camera),x=(n.x+1)*width/2,y=(1-n.y)*height/2
    let el=t.el
    if(topo)heatLabel(t)
    el.classList.toggle('destination',point===t.id)
    el.hidden=!labelsOn||n.z< -1||n.z>1||x<0||y<0||x>width||y>height||width<620&&t.type==='minor'
    if(el.hidden)continue
    let half=(el.lastElementChild.offsetWidth||72)/2,dx=clip(x+t.dx,half+7,width-half-8),dy=clip(y+t.dy,77,height-65)
    const clashes=()=>!!(topo&&dx-half<61&&dy>height*.42-160&&dy<height*.42+155)||!!(area&&guideBox&&dx-half+area.left<guideBox.right+6&&dx+half+area.left>guideBox.left-6&&dy+area.top>guideBox.top-18&&dy+area.top<guideBox.bottom+18)||boxes.some(b=>Math.abs(dy-b.y)<(topo?26:34)&&Math.abs(dx-b.x)<half+b.half+5)
    const start=dy
    for(let step of (topo?[-27,27,-54,54,-81,81]:[-37,37,-74,74,-111,111])){
     if(!clashes()&&dy>=64&&dy<=height-42)break
     dy=start+step
    }
    if(clashes()||dy<62||dy>height-36){el.hidden=true;continue}
    boxes.push({x:dx,y:dy,half})
    el.style.cssText='left:'+x+'px;top:'+y+'px;--dx:'+(dx-x)+'px;--dy:'+(dy-y)+'px;--len:'+Math.hypot(dx-x,dy-y)+'px;--ang:'+Math.atan2(dy-y,dx-x)+'rad;'
    if(topo)heatLabel(t)
   }
   hint.textContent=rendererMode+'  ·  '+Math.round(ctrl.zoom*100)+'%'
   g.clearRect(0,0,width,height);ani.clearRect(0,0,width,height)
   paths=overlay(g,width,height,camera,w,s,a,ctrl.zoom)
   if(w.holo)streaks(ani,paths,a,time)
  }
  if(!renderer)software(canvas,scene,camera)
  else{
   if(!w.holo)for(let p of w.flows){
    for(let i=0;i<p.count;i++){
     let t=(i/p.count+time*.000037*(a.total/104)*w.span/p.len)%1
     mark.position.copy(p.path.getPoint(p.flow<0?1-t:t))
     mark.scale.setScalar(p.r*1.124);mark.updateMatrix();p.mesh.setMatrixAt(i,mark.matrix)
    }
    p.mesh.instanceMatrix.needsUpdate=true
   }
   if(w.clouds){
    w.steam.forEach(([x,y,z],k)=>{
     for(let i=0;i<13;i++){
      const t=(time*.00019+i/13)%1
      mark.position.set(x+t*t*(s.cfg.wind*.78+1.7),y+.1+t*5.56,z+Math.sin(i*4)*t*.61);mark.scale.setScalar((.49+t*1.18)*Math.min(1,(1-t)*6,t*10))
      mark.updateMatrix();w.clouds.setMatrixAt(k*13+i,mark.matrix)
     }
    });w.clouds.instanceMatrix.needsUpdate=true
   }
   projector?.update(camera);renderer.render(scene,camera)
  }
  dirty=false
 }
 function orbit(rot,elev){
  const tilt=follow?.[2]??w.elev
   ctrl.rot=rot;ctrl.elev=clip(elev,(w.city?.223:.076)-tilt,1.393-tilt)
  dirty=true
 }
 function zoom(d){ctrl.zoom=clip(ctrl.zoom*d,.65,3.2);dirty=true}
 canvas.onwheel=e=>{e.preventDefault();interrupt();zoom(Math.exp(-e.deltaY*.001))};canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{interrupt();canvas.setPointerCapture?.(e.pointerId);drag={x:e.clientX,y:e.clientY,btn:e.button||e.shiftKey,ctrl:{...ctrl}}}
 canvas.onpointermove=e=>{
  if(!drag)return
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)<4)return
  if(drag.btn){ctrl.x=clip(drag.ctrl.x+dx/oldW,-1,1);ctrl.y=clip(drag.ctrl.y+dy/oldH,-1,1)}
  else orbit(drag.ctrl.rot-dx*.006,drag.ctrl.elev+dy*.004)
  dirty=true
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.btn){
   let rect=canvas.getBoundingClientRect()
   ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera)
   const hit=ray.intersectObjects(scene.children.filter(x=>x.userData.ids?.some(Boolean)),false).find(h=>h.object.userData.ids[h.instanceId])
   if(hit)act(hit.object.userData.ids[hit.instanceId])
  }
  drag=null
 }
 return {set,tick,zoom,warm,
  track(beat,progress,resume){
   if(resume&&follow){
    const from={...ctrl}
    from.rot=Math.atan2(Math.sin(from.rot),Math.cos(from.rot))
    joining={from,at:null}
   }
   if(!joining)ctrl=zero()
   follow=travel(beat,pose(w,beat.from),pose(w,beat.to),progress)
   point=targetFor(beat)
   dirty=true
  },
  release(){point=null;joining=null;dirty=true},
  hold(){joining=null},
  invalidate(){dirty=true},
  frame(v){
   a=v
   if(s.layer==='温度')dirty=true
   if(s.cut&&s.pane==='ops'){
    for(const ob of scene.children){
     const key=ob.userData.surface
     if(!key?.startsWith('zone'))continue
     const shade=new T.Color(hues[level(a.zone[Number(key.at(-1))])])
     for(let j=0;j<ob.count;j++)ob.setColorAt(j,shade)
     ob.instanceColor.needsUpdate=true
    }
   }
   for(const t of w.tags)if(t.type!=='therm')t.val.textContent=tagVal(t)
  },
  centerBuilding(i){
   if(!w.footprints?.[i])return
   const [x,z,f]=w.footprints[i]
   follow=[[x,1.32*f,z],w.angle,w.elev,415,w.fov];joining=null;ctrl=zero()
   labelsOn=true;document.querySelector?.('[data-go=labels]')?.classList.remove('on')
   dirty=true
  },
  showLabels(){labelsOn=true;document.querySelector?.('[data-go=labels]')?.classList.remove('on');dirty=true},
  reset(){follow=joining=null;ctrl=zero();dirty=true},
  toggle(){labelsOn=!labelsOn;dirty=true;return labelsOn},
  rotate(v){orbit(ctrl.rot+v,ctrl.elev)},get active(){return !!renderer}}
}
