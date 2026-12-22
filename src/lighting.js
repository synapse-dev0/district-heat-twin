import * as T from 'three'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
import {shots} from '../render/shots.js'
import studio from '../assets/studio.exr'
import interior from '../assets/interior.exr'

// Camera matrices are in the same world units used to export the Cycles plates.
export function pose(w,slug){
 if(shots[slug])return shots[slug].slice(1,6)
 if(slug==='junction')return [[4,4,15],.855,.805,106,36]
 if(slug==='supply')return [[14,6,30],1.01,.665,138,37]
 if(slug==='block')return [[37,10,1],.368,.249,103,34]
 if(slug==='room')return [[0,1.24,0],.519,.73,19.8,34]
 if(slug==='city')return [[-30,12,-14],.253,.542,620,32.7]
 if(slug==='district')return [[-58,7,15],-.676,.486,513,36]
 return [w.at.toArray(),w.angle,w.elev,w.dist,w.fov]
}
export function aim(camera,p,aspect=1.6){
 const [at,phi,el,d,fov]=p,center=new T.Vector3(...at)
 camera.position.set(Math.sin(phi)*Math.cos(el),Math.sin(el),Math.cos(phi)*Math.cos(el)).multiplyScalar(d).add(center)
 camera.lookAt(center);camera.zoom=1;camera.fov=fov;camera.aspect=aspect;camera.clearViewOffset()
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
export function lightRig(renderer){
 const cached={}
 function environment(key){
  if(cached[key])return cached[key]
  const src=key==='interior'?interior:studio
  const ex=new EXRLoader().parse(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength))
  const map=new T.DataTexture(ex.data,ex.width,ex.height,ex.format,ex.type)
  map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.LinearSRGBColorSpace;map.needsUpdate=true
  const pm=new T.PMREMGenerator(renderer)
  const result=pm.fromEquirectangular(map)
  cached[key]=result.texture;map.dispose();pm.dispose()
  return result.texture
 }
 return (w,scene)=>{
  const courtyard=w.baked==='block',city=w.city,inside=w.baked==='room'
  renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=courtyard?1.28:city?1.06:1.1
  if(!city){
   try{scene.environment=environment(inside?'interior':'studio')}
   catch{scene.add(new T.HemisphereLight(0xdbe7f7,0x828a90,1.72))}
  }
  scene.environmentIntensity=inside?.46:.68
  if(city)scene.add(new T.HemisphereLight(0xc0d6ff,0x938d90,courtyard?2.06:1.44))
  const b=w.span*(city?.68:.8)
  const key=new T.DirectionalLight(city?0xffe7cc:0xffecde,city?6.1:inside?3.17:2.1)
  key.position.set(...(city?[-.95,.533,-.254]:[-.72,1,.53])).multiplyScalar(1.45*b).add(w.at)
  key.target.position.copy(w.at);key.castShadow=true
  Object.assign(key.shadow.camera,{left:-b,right:b,top:b,bottom:-b,near:.02,far:b*5})
  key.shadow.camera.updateProjectionMatrix()
  const size=Math.min(renderer.capabilities.maxTextureSize,city&&!courtyard?4096:2048)
  key.shadow.mapSize.set(size,size);key.shadow.normalBias=b*.00043;key.shadow.bias=-.000036
  scene.add(key,key.target)
  if(courtyard){const fill=new T.DirectionalLight(0xffebdb,1.08);fill.position.set(-.95,.633,.48);scene.add(fill)}
  if(!city){
   const fill=new T.DirectionalLight(0xd3e6ff,1.67);fill.position.set(2,4,-3);scene.add(fill)
  }
  if(w.baked==='cut'||inside){
   const floor=new T.Mesh(new T.PlaneGeometry(240,240),new T.MeshStandardMaterial({color:0x919da7,roughness:.7}))
   floor.rotation.x=-Math.PI/2;floor.position.y=w.baked==='room'?-.37:-.04;floor.receiveShadow=true;floor.userData.floor=true;scene.add(floor)
   scene.background=new T.Color(0xa8b5bf)
  }
  renderer.shadowMap.needsUpdate=true
 }
}
// Render a reference depth map before sampling each texture. A newly exposed
// surface behind another object must use the live PBR lighting, not its colour.
export function relight(renderer,scene,w,materials,base,images,warm){
 if(!renderer||!base||!w.baked)return null
 const names=w.footprints?['city','district','east','north','west','entrance','station','exchange','banks','source','houses']:
  w.baked==='block'?['block','garden','yard']:w.baked==='room'?['room','living']:[base]
 const nslots=names.length>1?2:1
 const refs=names.map(name=>{
  const cam=new T.PerspectiveCamera(34,1.6,w.city?.53:.064,w.city?4700:320)
  aim(cam,pose(w,name))
  return {name,cam,pv:new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),dir:cam.getWorldDirection(new T.Vector3())}
 })
 const buffers=[],uniforms={},flat=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const sz=Math.min(1792,renderer.capabilities.maxTextureSize)
 for(let i=0;i<nslots;i++){
  const rt=new T.WebGLRenderTarget(sz,Math.round(sz/1.6),{depthTexture:new T.DepthTexture(sz,Math.round(sz/1.6),T.UnsignedIntType)})
  buffers.push({rt,ref:null,map:null})
  for(let [k,v] of Object.entries({dhtPose:new T.Matrix4(),dhtImage:null,dhtDepth:null,dhtWeight:0,dhtDepthScale:0}))uniforms[k+i]={value:v}
 }
 const range=Array.from({length:nslots},(_,i)=>i)
 const decl=range.map(i=>'uniform highp mat4 dhtPose'+i+'; uniform highp sampler2D dhtImage'+i+'; uniform highp sampler2D dhtDepth'+i+'; uniform highp float dhtWeight'+i+',dhtDepthScale'+i+';').join('\n')
 const process=range.map(i=>`{
  if(dhtWeight${i}>0.0001){
   vec4 q=dhtPose${i}*vec4(-vViewPosition,1.);
   vec3 pt=.5+.5*q.xyz/max(q.w,.0001);
   if(q.w>0. && all(greaterThan(pt,vec3(0.))) && all(lessThan(pt,vec3(1.)))){
    vec2 uv=pt.xy;
    float dd=abs(texture2D(dhtDepth${i},uv).r-pt.z)*q.w*dhtDepthScale${i};
    vec2 edge=min(uv,1.-uv);
    float confidence=(1.-smoothstep(.00085,.0035,dd))*smoothstep(.0,.024,min(edge.x,edge.y))*dhtWeight${i};
    dhtSum+=confidence*texture2D(dhtImage${i},uv).rgb;
    dhtAlpha+=confidence;
   }
  }
 }`).join('\n')
 for(const [name,m] of Object.entries(materials)){
  if(['ghost','shield','junction'].includes(name))continue
  const spec=['metal','galv','chrome','window','glass'].includes(name)
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms)
   shader.fragmentShader=decl+'\n'+shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
    vec3 dhtSum=vec3(0.);float dhtAlpha=0.;
    ${process}
    if(dhtAlpha>0.00001){
     float dhtInfluence=min(dhtAlpha,1.);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,dhtSum/dhtAlpha,dhtInfluence*${spec?'0.91':'0.985'});
    }`)
  }
  m.customProgramCacheKey=()=> 'projection-'+nslots+'-'+Number(spec)
 }
 function update(camera){
  const dir=camera.getWorldDirection(new T.Vector3())
  for(const r of refs){
   const angular=dir.dot(r.dir)
   const d=camera.position.distanceTo(r.cam.position)/r.cam.position.distanceTo(new T.Vector3(...pose(w,r.name)[0]))
   const delta=Math.max(0,1-angular)
   r.rank=Math.exp(-2.75*delta-.37*d*d)
  }
  const best=[...refs].sort((a,b)=>b.rank-a.rank).slice(0,nslots)
  for(const ref of best)warm(ref.name)
  for(const b of buffers){
   if(!best.includes(b.ref)){
    const ref=best.find(r=>!buffers.some(other=>other.ref===r))
    if(!ref)continue
    b.map?.dispose();b.map=null;b.ref=ref
   }
   const img=images[b.ref.name]
   if(!b.map&&img?.complete&&img.naturalWidth){
    b.map=new T.Texture(img);b.map.colorSpace=T.NoColorSpace;b.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());b.map.needsUpdate=true
    const prev=scene.overrideMaterial,prior=renderer.getRenderTarget(),shadow=renderer.shadowMap.enabled
    const hidden=scene.children.filter(o=>o.userData.fx||o===w.clouds||o.material?.transparent)
    for(const o of hidden)o.visible=false
    scene.overrideMaterial=flat;renderer.shadowMap.enabled=false;renderer.setRenderTarget(b.rt)
    renderer.clear();renderer.render(scene,b.ref.cam);renderer.setRenderTarget(prior)
    scene.overrideMaterial=prev;renderer.shadowMap.enabled=shadow
    for(const o of hidden)o.visible=true
   }
  }
  const ready=buffers.filter(b=>b.map),max=Math.max(0,...ready.map(b=>b.ref.rank))
  buffers.forEach(({rt,ref,map},i)=>{
   const gain=map?Math.pow(ref.rank/Math.max(.0001,max),7)*Math.min(1,ref.rank*1.68):0
   uniforms['dhtPose'+i].value.multiplyMatrices(ref.pv,camera.matrixWorld)
   uniforms['dhtImage'+i].value=map
   uniforms['dhtWeight'+i].value=gain
   uniforms['dhtDepthScale'+i].value=1/ref.cam.near
   uniforms['dhtDepth'+i].value=map?rt.depthTexture:null
  })
 }
 return {update,dispose(){for(const b of buffers){b.map?.dispose();b.rt.dispose()}flat.dispose()}}
}
