// CPU triangle rasterizer for browsers without WebGL2. Shares the actual Three scene geometry.
import * as T from 'three'
const color=new T.Color()
export function software(canvas,scene,camera){
 const W=canvas.width,H=canvas.height,ctx=canvas.getContext('2d')
 const px=ctx.createImageData(W,H),img=new Uint32Array(px.data.buffer),Z=new Float32Array(W*H).fill(Infinity)
 if(camera.far>3500)img.fill(0xffd7d5d3)
 const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const mr=new T.Matrix4(),m=new T.Matrix4(),nm=new T.Matrix3()
 function tri(x,y,z,u,v,w,a,b,c,col){
  if(z>1||w>1||c>1||z< -1||w< -1||c< -1)return
  let A=u-x,B=v-y,C=a-x,D=b-y,det=A*D-B*C
  if(det>=-.014)return
  let l=Math.max(0,Math.floor(Math.min(x,u,a))),r=Math.min(W-1,Math.ceil(Math.max(x,u,a))),top=Math.max(0,Math.floor(Math.min(y,v,b))),bot=Math.min(H-1,Math.ceil(Math.max(y,v,b)))
  if(l>r||top>bot)return
  A/=det;B/=det;C/=det;D/=det
  for(let j=top;j<=bot;j++){
   let s=D*(l-x)-C*(j-y),t=A*(j-y)-B*(l-x)
   for(let i=j*W+l,n=j*W+r;i<=n;i++,s+=D,t-=B){
    if(s<-.001||t<-.001||s+t>1.001)continue
    let dep=z+(w-z)*s+(c-z)*t
    if(dep<Z[i]){Z[i]=dep;img[i]=col}
   }
  }
 }
 for(let obj of scene.children){
  if(!obj.isInstancedMesh||obj.userData.fx||obj.material.opacity<.5)continue
  const far=camera.far>3500

  let geom=obj.geometry,pos=geom.attributes.position,normal=geom.attributes.normal,ix=geom.index?.array,N=ix?.length??pos.count
  const vec=new T.Vector3(),buf=new Float32Array(pos.count*4)
  for(let u=0;u<obj.count;u++){
   obj.getMatrixAt(u,mr)
   if(far&&obj.count>512){
    vec.setFromMatrixScale(mr)
    if(Math.max(vec.x,vec.y,vec.z)<(camera.position.y>95?1.56:.33))continue
    let edge=Math.max(vec.x,vec.y,vec.z)*.01
    vec.setFromMatrixPosition(mr).applyMatrix4(vp)
    if(Math.abs(vec.x)>1+edge||Math.abs(vec.y)>1+edge||vec.z>1)continue
   }
   nm.getNormalMatrix(mr);m.multiplyMatrices(vp,mr)
   obj.getColorAt(u,color);color.convertLinearToSRGB()
   let R=color.r*255,G=color.g*255,B=color.b*255
   for(let i=0;i<pos.count;i++){
    vec.fromBufferAttribute(pos,i).applyMatrix4(m)
    let j=i*4;buf[j]=(vec.x+1)*W*.5;buf[j+1]=(1-vec.y)*H*.5;buf[j+2]=vec.z
    vec.fromBufferAttribute(normal,i).applyNormalMatrix(nm)
    let lum=.731+vec.y*.132+Math.max(0,-.526*vec.x+.817*vec.y+.24*vec.z)*.221
    buf[j+3]=lum
   }
   for(let k=0;k<N;k+=3){
    let a=(ix?ix[k]:k)*4,b=(ix?ix[k+1]:k+1)*4,c=(ix?ix[k+2]:k+2)*4
    let v=(buf[a+3]+buf[b+3]+buf[c+3])/3
    tri(buf[a],buf[a+1],buf[a+2],buf[b],buf[b+1],buf[b+2],buf[c],buf[c+1],buf[c+2],0xff000000|Math.min(255,B*v)<<16|Math.min(255,G*v)<<8|Math.min(255,R*v))
   }
  }
 }
 // short-range screen-space contact occlusion
 for(let y=6;y<H-6;y++)for(let i=y*W+6;i<y*W+W-6;i++)if(img[i]){
  let d=Z[i],n=0
  for(let j of [-4,4,W*4,-W*4,2,-2,2*W,-W*2]){let diff=d-Z[i+j];if(diff>.00033&&diff<.037)n++}
  if(n){let k=1-n*.024;img[i]=0xff000000|((img[i]>>16&255)*k)<<16|((img[i]>>8&255)*k)<<8|(img[i]&255)*k}
 }
 ctx.putImageData(px,0,0)
}
