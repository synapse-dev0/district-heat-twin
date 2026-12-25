import {World,C} from './geo.js'
import {city,band,courtyard,floorCount} from './city.js'
import {shots} from '../render/shots.js'
import {units} from './dispatch.js'
import {t} from './i18n.js'
const {ink,dark,steel,ice,paper,gray,hot,cold}=C

// The station is a close view of the district. Its four connections share
// the city network coordinates, and the same camera can orbit the station.
function station(s,a){
 const w=city(s,a)
 const [,target,angle,elev,dist,fov]=shots.station
 w.at.fromArray(target);Object.assign(w,{angle,elev,dist,fov,baked:'station'})
 w.tags=[]
 w.tag(t('01 换热站','Substation 01'),'site0',[2,8.55,6],'main',s.pane==='history'?'':'ts',0,-33)
 if(!w.holo||s.pipeFocus!=='secondary')w.tag(t('一次网','Primary loop'),'source',[-16,.3,26.36],'source','',-10,-23)
 if(!w.holo||s.pipeFocus!=='primary')w.tag(t('二次网','Secondary loop'),'block',[16.85,.3,28],'','',13,-23)
 return w
}
function blockScene(s,a){
 if(!s.cut)return courtyard(s,a)
 const floors=s.pane==='ops'?floorCount(s.ops.chosen):8
 const rise=(floors-8)*1.391
 const w=new World(27+Math.max(0,rise),.38,.398,[0,5.8+rise*.5,0]);w.baked="cut";w.dist=31.2+Math.max(0,rise)*1.79;w.fov=34
 for(let i=0;i<3;i++){
  let x=(i-1)*6.2,z=-1.62,c=band(a.zone[i],s.cfg.target)
  w.hit='room'+i
  w.box(gray,x,5.65+.5*rise,z-1.96,5.66,11.31+rise,.136)
  for(let b of [-1,1]){
   w.box(ice,x+2.778*b,5.65+.5*rise,z,.141,11.31+rise,4)
   w.box(steel,x+b*1.42,5.61+.5*rise,z-1.861,1.82,10.43+rise,.102)
  }
  for(let j=0;j<floors;j++){
   let h=.2+j*1.391
   w.box(ice,x,h,z,5.67,.131,4.1)
   w.box(c,x,h+.075,z+.43,5.38,.038,3,0,s.pane==='ops'?'zone'+i:'')
   if(s.pane==='ops')w.box(c,x,h+.045,z+2.06,5.47,.106,.055,0,'zone'+i)
   w.box(0xd0dae0,x,h+.752,z-.381,.122,1.36,3.06)
   for(let k of [-1,1]){
    w.box(paper,x+1.31*k,h+.265,z+.82,1.77,.322,.385)
    for(let j=0;j<7;j++)w.box(gray,x+.661*k+j*.219*k,h+.333,z+1.03,.048,.31,.056)
   }
  }
  w.box(paper,x,11.42+rise,z,5.87,.23,4.22)
  w.box(steel,x,11.75+rise,z+.37,1.27,.49,1.66);w.box(paper,x,12.02+rise,z+.37,1.31,.13,1.71)
  for(let k of [-1,1]){
   let dx=x+k*.16
   w.pipe(k<0?hot:cold,[[dx,.44,4.72+k*.23],[dx,.44,1.24],[dx,10.94+rise,1.24]],.089,-k)
   for(let j=0;j<floors;j++)w.pipe(k<0?hot:cold,[[dx,.49+j*1.391,1.24],[x+k*1.93,.49+j*1.391,1.24],[x+k*1.93,.49+j*1.391,.61]],.055)
  }
  w.tag(units[i],'room'+i,[x,11.59+rise,z],s.unit===i?'main':'','unit'+i,i===2?8:0,-29)
  w.tag(t('支路流量','Branch flow'),'unit'+i,[x,.49,2.81],'minor','flow'+i,6,19)
 }
 w.hit='station'
 for(let k of [-1,1])w.pipe(k<0?hot:cold,[[-9.8,.44,4.72+k*.23],[6.36,.44,4.72+k*.23]],.174,-k,true)
 w.hit=null;return w
}
function room(s,a){
 const w=new World(13.9,.519,.73,[0,1.24,0]);w.baked='room';w.dist=19.8;w.fov=34
 w.round(0xb4c3cc,0,-.17,0,11,.35,8,.072)
 for(let i=0;i<35;i++)w.box([0xd1b497,0xe4ccaf,0xd7be9d,0xe8d3ba][i%4],0,.022,(i-17)*.22,10.72,.064,.216)
 const wall=0xece9e1,wood=0x99684b,seat=0x829caa
 w.box(wall,-5.38,1.54,0,.23,3.1,8);w.box(wall,0,.53,-3.86,11,1.06,.21);w.box(wall,0,2.92,-3.86,11,.39,.21)
 for(let x of [-4.99,-.9,1.53,5.09])w.box(wall,x,1.93,-3.86,.64,2.12,.231)
 for(let i=0;i<12;i++){
  w.box(steel,-5+i*.9,1.925,-3.91,.055,1.976,.12);w.box(0xa9c3d0,-5+i*.9,1.864,-3.978,.862,1.81,.061)
 }
 w.box(wall,1.44,1.5,-1.39,.163,3,4.97);w.box(wall,1.44,1.36,3.38,.16,2.72,1.19)
 w.box(wall,5.37,.424,0,.21,.87,8)
 w.round(wood,3.49,.265,.14,2.82,.42,3.94,.08);w.round(paper,3.49,.555,.14,2.75,.32,3.85,.112)
 w.round(0x96b4b4,3.49,.75,.712,2.79,.18,2.76,.079)
 for(let i of [-1,1])w.round(ice,3.49+.676*i,.823,-1.23,1.16,.244,.759,.115)
 w.box(wood,3.48,.64,-1.868,2.87,1.21,.146)
 w.round(0xe5e4df,-1.91,.078,.18,4.65,.062,3.97,.031)
 for(let j of [-1,0,1])w.round(seat,-1.94+j*1.173,.388,1.64,1.14,.6,1.092,.143)
 w.round(dark,-1.94,.652,2.237,3.68,1.05,.27,.127)
 for(let k of [-1,1])w.round(0x76929c,-1.94+k*1.82,.53,1.71,.293,.82,1.29,.119)
 w.cyl(wood,-1.92,.539,-.026,.773,.116,'y',40);w.cyl(ink,-1.92,.277,-.026,.313,.475)
 w.cyl(paper,-1.92,.74,-.026,.147,.283)
 for(let i=0;i<9;i++)w.ball(0x558b74,-1.92+.134*Math.sin(i*7),.925+i*.032,.161*Math.cos(i*7),.126,.12,.17)
 w.box(wood,-4.88,.398,-.34,.46,.622,2.8)
 w.box(ink,-4.86,1.485,-.34,.093,1.31,2.436)
 w.box(0x435969,-4.8,1.485,-.34,.046,1.22,2.33)
 w.tag(t('室温','Indoor temp'),'unit'+s.unit,[-1.89,1.12,.15],'main','unit'+s.unit,-15,-41)
 w.tag(t('查看单元','View units'),'block',[3.46,1.05,1.74],'','',9,-33)
 return w
}
export function makeWorld(s,a){
 return ({station,block:blockScene,room,city}[s.view]||city)(s,a)
}
