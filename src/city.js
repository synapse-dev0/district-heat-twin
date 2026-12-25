import {hues,level,siteOf,units} from './dispatch.js'
import {en,t} from './i18n.js'
import {P,V,C,World} from './geo.js'
const {ink,dark,steel,ice,paper,gray,green,blue,hot,cold,brass}=C
const block=(w,c,p,s)=>w.box(c,...p,...s)
export const band=(val,t)=>parseInt(hues[level(val,t)].slice(1),16)
import * as T from 'three'
const snow=0xd7dbdf, plaster=0xbfb3a0, gravel=0x847866, asphalt=0x56565a
const homes=[
// x, z, storeys, frontage, yaw, estate, assigned station
 [-111,-145,15,53,.14,0,1],[-45,-158,18,45,.15,0,1],
 [-111,-80,11,59,-.075,0,1],[-49,-72,15,43,-.13,0,1],
 [-135,-15,8,43,-.3,0,1],[-74,3,7,55,-.25,0,1],
 [35,-181,20,41,.055,1,2],[100,-185,17,51,.11,1,2],[164,-201,24,40,.19,1,2],
 [61,-116,17,46,.22,1,2],[144,-126,15,47,.26,1,2],
 [79,-37,11,69,.43,1,2],[174,-80,11,41,.43,1,2],
 [-128,74,8,54,-.31,2,0],[-59,92,10,54,-.14,2,0],
 [-135,132,9,57,-.05,2,0],[-54,159,7,55,.09,2,0],
 [72,103,8,59,.37,3,0],[155,67,10,55,.49,3,0],[230,26,14,46,.55,3,0],
 [107,164,6,62,.23,3,0],[189,131,9,53,.42,3,0],[257,85,11,56,.58,3,0]
]
export const floorCount=id=>homes[id]?.[2]??8
const sites=[[2,6,-.16],[-91,-212,.12],[207,-140,.44]]
const river=[[-310,-1440],[-255,-700],[-233,-435],[-187,-288],[-176,-148],[-205,-22],[-220,65],[-191,147],[-115,261],[-80,404],[-222,667],[-202,1200]]
const boulevard=[[-1250,-90],[-602,-55],[-369,-18],[-210,16],[-111,44],[-28,64],[51,56],[165,1],[306,-83],[700,-278],[1340,-435]]
const cross=[[-99,-1020],[-81,-589],[-37,-305],[-14,-163],[7,-66],[29,6],[17,63],[6,143],[33,247],[128,449],[311,833]]
function makeRNG(seed){return()=>((seed=seed*16807%2147483647)/2147483647)}
const pick=(rand,arr)=>arr[Math.floor(rand()*arr.length)]
function local(w,x,z,a){
 const co=Math.cos(a),si=Math.sin(a)
 function point(X,Y,Z){return [x+X*co+Z*si,Y,z+Z*co-X*si]}
 const box=(c,X,Y,Z,u,v,d,m='')=>w.box(c,...point(X,Y,Z),u,v,d,a,m)
 const pole=(c,X,Y,Z,r,h,m='')=>w.cyl(c,...point(X,Y,Z),r,h,'y',8,r,m)
 return {point,box,pole}
}
function building(w,x,z,f,L,a,typ,r,detail=1,therm=null){
 const {box:B,pole:D,point:pt}=local(w,x,z,a),h=f*3.04+.95,dep=(f>12?16:13.4)/2
 const base=[0x76574a,0x6a6159,0x80594c,0x604b42][typ],fa=[0xd7c3a6,0xcac3b3,0xcca990,0xe0d3bc][typ],frame=0xd2d5d3
 const c=therm??fa
 B(c,0,h/2,0,L,h,dep*2,'masonry')
 B(therm??base,0,2,0,L+.24,4,dep*2+.22,'masonry')
 B(0x494847,0,h+.17,0,L+.37,.34,dep*2+.49)
 B(0xe1e2de,0,h+.45,0,L+.47,.23,dep*2+.6,'snow')
 B(0xc5c7c9,0,h+.64,0,L-1.63,.17,dep*2-1,'snow')
 const n=Math.round(L/3.32),pitch=L/n,units=Math.max(1,Math.round(L/19))
 if(detail===0){
  for(let j=1;j<=f;j++){B(0x575f62,0,j*3,0,L+.31,1.46,dep*2+.45,'window')}
  for(let i=0;i<n;i++)B(fa,(i+.5-n/2)*pitch,h*.49,0,1.25,h*.989,dep*2+.55)
  B(0xa7a5a2,L*.21,h+1.14,0,6.1,1.63,4.1)
  return
 }
 for(let k=0;k<units;k++){
  let xx=L*((k+.5)/units-.5)
  B(0x9d968a,xx,h+1.91,-2.1,5.63,2.82,4.69,'masonry');B(snow,xx,h+3.46,-2.1,6.11,.32,5.14,'snow')
  B(ink,xx,h+1.47,.27,1.01,2.1,.12)
  for(let j=0;j<5;j++){
   let px=xx+(j-2)*2.68
   B(0x908f8b,px,h+1.22,3.72,.95,1.06,1.29)
   B(0xdfded9,px,h+1.8,3.72,1.13,.139,1.44)
   if(j%2===0)D(0x4d5050,px,h+2.25,3.72,.197,1.18)
  }
  B(0x514e49,xx,1.5,dep+.38,3.4,2.98,.75)
  B(0x3f4744,xx,3.05,dep+1.19,4.23,.31,2.95)
  B(snow,xx,3.26,dep+1.19,4.26,.13,2.94)
  B(0x8b837b,xx,.29,dep+1.6,4.68,.57,3.32)
  for(let j of [-1,1])B(0x5f6462,xx+j*1.7,1.62,dep+2.27,.18,2.82,.18)
  B(0xa49d8d,xx,.13,dep+5.74,2.49,.24,6.21)
 }
 for(let dir of [-1,1]){
  for(let j=0;j<n;j++){
   const u=(j+.5-n/2)*pitch,bay=j%5===1||j%5===3,wall=dir*(dep+(bay?.96:.13)),mark=dir*(dep+(bay?1.03:.21))
   if(bay)B(therm??(j%3===0?base:0xac9a87),u,h/2,dir*dep,pitch*.885,h*.985,1.8,'masonry')
   if(j%4===0)B(0x716c60,u-pitch*.48,h/2,dir*(dep+.085),.127,h,.14,'galv')
   if(detail===1&&dir===-1){
    B(0x485361,u,h*.536,wall,1.5,h*.85,.141,'window')
    continue
   }
   for(let k=0;k<f;k++){
    let wy=2.56+3.04*k,col=pick(r,[0x4a545c,0x343e44,0x343838,0x677278,0x404649,0x666866,0x363c40,0x303337,0x717473,0x373837,0x524539])
    const lit=r()<.038,ww=bay?pitch*.806:1.72
    B(lit?0xffbf75:col,u,wy,wall,ww,bay?2.21:1.8,.139,lit?'light':'window')
    if(dir===1||detail===2){
     B(frame,u+.16,wy,mark,.074,1.92,.07)
     if(bay){
      B(0x9a9894,u,wy-.857,mark,ww,.473,.125)
      B(frame,u-.61,wy,mark,.071,2.05,.07)
     }
     if(detail===2||dir===1&&k%2===0)B(0xd5d3cc,u,wy-.974,mark,ww+.22,.091,.24)
     if(detail===2){
      B(0xc4c6c6,u,wy+.465,mark,ww,.045,.091)
      if(!bay&&r()<.31){
       B(0xb7b5ad,u+.252,wy-1.35,mark+.137,.881,.593,.466)
       B(0x5d5e56,u+.441,wy-1.35,mark+.397,.427,.402,.037)
      }
     }
    }
   }
   if(bay)B(snow,u,h+.33,dir*dep,pitch*.956,.15,2.11)
  }
  for(let i=1;i<f;i++){
   const y=i*3.04+.91
   if(i%4===0||i===f-1||dir===-1)B(therm??fa,0,y,dir*(dep+.08),L+.26,.834,.52)
   for(let j of [-1,1])B(0x43494d,dir*(L*.5+.044),y+.97,dep*j*.58,.11,1.46,1.03,'window')
  }
  B(base,dir*(L*.5+.04),h*.504,0,.19,h*.985,2.98)
  for(let j=0;j<f;j++)B(0x464e52,dir*(L*.5+.15),2.48+3.04*j,0,.12,1.63,1.19,'window')
  for(let y of [4,h-2.94,h-.53])B(0xa39685,0,y,0,L+.41,.23,dep*2+.63)
 }
}
const curve=a=>new T.CatmullRomCurve3(a.map(([x,z])=>V(x,0,z)),false,'catmullrom',.46)
function ribbon(w,c,path,width,y,off,opt='road',steps=110){
 const pos=[],ix=[],竖=V(0,1,0)
 for(let i=0;i<=steps;i++){
  let p=path.getPoint(i/steps),n=path.getTangent(i/steps).cross(竖)
  for(let j of [-1,1])pos.push(...p.clone().addScaledVector(n,off+j*width/2).setY(y))
  if(i){let u=2*i;ix.push(u-2,u-1,u,u-1,u+1,u)}
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(ix);geom.computeVertexNormals()
 geom.userData.temp=true;w.add(geom,c,0,0,0,1,1,1,0,opt)
}
function car(w,x,z,a,r,close=false){
 const {box:B}=local(w,x,z,a),c=pick(r,[0x222527,0x222831,0x979da0,0xafb1b1,0xe1dfd5,0xe7e6e4,0xdddfe0,0x66302c,0x475965]),D=r()<.33
 B(0x232429,0,.273,0,1.87,.41,4.32)
 B(c,0,.728,0,1.87,.649,4.54,'machine')
 if(close){
  for(let j of [-1,1])for(let k of [-1,1]){
   const {point}=local(w,x,z,a),u=point(k*.908,.433,j*1.43),dir=new T.Quaternion().setFromAxisAngle(V(0,1,0),a).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),P/2))
   w.cyl(0x171617,...u,.358,.214,dir,14)
   w.cyl(steel,...u,.216,.23,dir,14)
   B(0xe8e7da,k*.619,.842,2.281,.541,.199,.064,'window')
   B(0x19426e,0,.689,j*2.285,.52,.176,.041)
  }
  B(ink,0,.576,2.285,1,.149,.041)
  B(ink,0,.3,0,1.869,.248,4.067)
 }
 B(0x2c373d,0,1.202,-.18,1.74,D?.82:.61,D?3.24:2.83,'window')
 B(c,0,D?1.67:1.51,-.27,1.62,.102,D?2.94:2.07)
 for(let k of [-1,1]){
  B(0x952e19,k*.656,.872,-2.28,.413,.146,.05)
  if(close)B(c,k*.867,1.227,0,.077,.487,.119)
 }
}
function tree(w,x,z,h,r,close=false){
 w.cyl(0x504439,x,h*.339,z,h*.022,h*.685,'y',5,h*.009)
 const n=close?10:5
 for(let j=0;j<n;j++){
  const a=j*2.39,wide=h*(.125+r()*.204),end=[x+Math.sin(a)*wide,h*(.658+r()*.436),z+Math.cos(a)*wide]
  w.line(0x574b40,[x,h*(.29+.024*j),z],end,h*(close?.009:.013),4)
  if(close){
   for(let k of [-1,1])w.line(0x534842,[(x+end[0])*.5,end[1]*.74,(z+end[2])*.5],[end[0]+k*.13*h,end[1]*1.027,end[2]+.077*h],.034,4)
  }
 }
}
function street(w,pts,width,r,main=false){
 const path=curve(pts),ht=.109+(++w.serial)*.003
 ribbon(w,0xb4b0a8,path,width+4,ht-.042,0,'road')
 ribbon(w,asphalt,path,width,ht,0)
 if(width>8){
  for(let side of [1,-1]){
   ribbon(w,0xd2bd77,path,.15,ht+.037,.217*side,'line')
   ribbon(w,0xcac9b7,path,.14,ht+.032,(width*.5-.454)*side,'line')
  }
 }
 const len=path.getLength()
 for(let k=1;k<len;k+=main?8:19){
  const t=k/len,p=path.getPointAt(t),dir=path.getTangentAt(t)
  if(Math.abs(p.x)>460||Math.abs(p.z)>370)continue
  const ang=Math.atan2(dir.x,dir.z),side=dir.clone().cross(V(0,1,0))
  for(let j of [-1,1]){
   if(main)w.box(0xcccac3,...p.clone().addScaledVector(side,j*width*.235).setY(ht+.03),.126,.018,3.1,ang)
   if(r()<.18){
    let pos=p.clone().addScaledVector(side,j*width*(main?(r()<.5?.339:.133):.21))
    car(w,pos.x,pos.z,ang+(j>0?P:0),r)
   }
   let pos=p.clone().addScaledVector(side,j*(width*.5+3.8))
   if(r()<.56)tree(w,pos.x,pos.z,4+r()*5,r,Math.abs(pos.x)<160&&Math.abs(pos.z)<140)
   if(main&&k%32===1){
    w.cyl(0x44453d,pos.x,4.56,pos.z,.105,9.12,'y',7,.067)
    const pole=pos.clone().addScaledVector(side,-j*3.71).setY(10.25)
    w.line(steel,[pos.x,8.46,pos.z],pole.toArray(),.096,6)
    w.box(0x3b3c3a,...pole,1.12,.28,.47,ang)
   }
  }
 }
 return path
}
function power(w,x,z,r){
 w.hit='source'
 w.box(0x969491,x,.114,z,124,.2,137,0,'road')
 const {box:B,pole:D}=local(w,x,z,.03)
 for(let k of [-1,1]){
  let xx=12*k
  w.cyl(0xaca7a1,x+xx,46,z-18,5.11,92,'y',24,2.737)
  for(let y of [69,77,85,91]){
   let rad=5.11-y*.0256
   w.cyl(0xb13520,x+xx,y,z-18,rad+.139,3.64,'y',24,rad+.014)
   w.cyl(0x504a42,x+xx,y-2.1,z-18,rad+.718,.35,'y',24)
  }
  w.cyl(0x34353a,x+xx,92.9,z-18,2.7,.333,'y',24)
  w.steam.push([x+xx,93,z-18])
 }
 for(let i=-1;i<=1;i++){
  let h=32-7*i
  B(i===1?0x88847d:0xa99e92,i*31,h/2,10,30,h,49,'masonry')
  B(snow,i*31,h+.275,10,31,.58,50,'snow')
  for(let j=0;j<4;j++){
   B(0x4d5b62,i*31,5+j*5,10,30.11,3,49.321,'window')
   B(0xa09c96,i*31-12+7*j,h+1.4,12,4.71,2.31,22.48)
  }
  for(let j=-7;j<=7;j++)B(0xcac5bb,i*31+j*2,h*.48,10,.31,h*.94,49.69)
  D(0x888f8e,29*i,6.52,51,9.17,13,'galv');D(0xcccfd0,29*i,13.2,51,9.39,.48)
  for(let j of [2,7,11])D(0x4d4e4b,29*i,j,51,9.31,.29)
 }
 w.hit=null
}
function depot(w,x,z,a,id){
 const {box:B,pole:D}=local(w,x,z,a)
 w.hit='station'+(id===0?'':id+1)
 B(0x9b9993,0,.17,0,31,.318,21,'road')
 B(0x987965,0,3.8,0,24,7.61,13.5,'masonry')
 B(0x575456,0,.6,0,24.3,1.15,13.85)
 B(0x494f50,0,7.89,0,24.71,.59,14.36)
 B(snow,0,8.27,0,24.8,.25,14.5,'snow')
 for(let u of [-1,1]){
  for(let j=-4;j<=4;j++){
   B(0x475759,j*2.51,4.9,u*6.806,1.93,3.4,.161,'window')
   B(0xc2bcb4,j*2.51,4.9,u*6.931,.077,3.39,.085)
   B(0xc2bcb4,j*2.51,5.34,u*6.931,1.97,.106,.078)
  }
  B(0x344146,u*5.01,1.87,6.923,3.553,3.244,.39)
  B(0x494745,u*5.01,3.49,7.4,4,.25,1.59)
  for(let k of [-1,1]){D(0x6a7276,u*7.65,9.42,k*3.51,.67,2.017,'galv');D(0x515a60,u*7.65,10.46,k*3.51,1,.25)}
  B(0x858d94,u*2.67,8.91,0,4.14,1.16,4.22,'galv')
 }
 w.hit=null
}
const roads=[
 [[-179,-134],[-151,-119],[-86,-115],[-9,-102],[75,-83],[119,-86],[179,-111],[241,-156],[344,-221]],
 [[-146,-256],[-132,-173],[-151,-55],[-172,45]],
 [[-152,-31],[-110,-40],[-53,-38],[22,-8],[77,-1],[132,-37],[246,-134]],
 [[-2,-137],[45,-150],[112,-150],[166,-169],[337,-283]],
 [[-144,-192],[-86,-183],[-38,-194],[43,-224],[149,-245],[332,-311]],
 [[-212,84],[-148,104],[-70,123],[19,111],[79,132],[181,100],[312,25]],
 [[-90,48],[-100,95],[-93,151],[-64,213]],
 [[52,55],[79,125],[94,194],[142,256]],
 [[73,229],[129,203],[228,171],[337,116]],
 [[-522,334],[-226,283],[0,215],[224,219],[561,91]]
]
const routes=[
 [[-306,-143],[-282,-80],[-242,-22],[-164,15],[-107,35],[-36,49],[2,6]],
 [[-242,-22],[-190,-62],[-165,-149],[-132,-197],[-91,-212]],
 [[-91,-212],[-34,-197],[44,-221],[139,-241],[189,-210],[207,-140]],
 [[2,6],[29,46],[45,64],[81,132],[176,98],[261,57]],
 [[2,6],[-12,60],[-35,119],[-91,118],[-147,102]],
 [[-91,-212],[-140,-186],[-148,-120],[-112,-113],[-53,-111],[-24,-101]],
 [[-148,-120],[-151,-49],[-121,-38],[-62,-34]],
 [[207,-140],[171,-166],[99,-150],[37,-149]],
 [[207,-140],[165,-104],[125,-83],[74,-82],[49,-69],[67,-1],[128,-34],[179,-58]]
]
function tubes(w,s,isBlock){
 const mode=s.layer,focus=s.pipeFocus||'all'
 const p=isBlock?[[[-32,0],[-9,19],[37,32],[92,32]],[[37,32],[37,14],[10,14]],[[37,14],[64,14]]]:routes.map(path=>path.map(p=>p.slice()))
 if(!isBlock)for(let [x,z,f,L,a,typ,i] of homes){
  const ids=i===1?[5,6]:i===2?[7,8]:x<0?[4]:[3]
  let best=Infinity,near
  for(let j of ids)for(let k=1;k<routes[j].length;k++){
   let [ax,az]=routes[j][k-1],[bx,bz]=routes[j][k],dx=bx-ax,dz=bz-az
   let t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
   const a=ax+dx*t,b=az+dz*t,d=Math.hypot(a-x,b-z)
   if(d<best){near=[a,b];best=d}
  }
  p.push([near,[x,z]])
 }
 if(!isBlock)p.push([[-91,-212],[-62,-239],[-39,-259]],[[207,-140],[236,-173],[251,-224]],[[207,-140],[241,-156],[273,-122]])
 if(isBlock)for(let i of [-1,0,1])p.push([[37+23*i,14],[37+23*i,-3]])
 for(let [index,pts] of p.entries()){
  const main=!isBlock&&index<3
  if((focus==='primary'&&!main)||(focus==='secondary'&&main))continue
  const r=(isBlock?.272:main?1.49:index<9?.99:.687),d=(isBlock?.58:2.14)
  for(let side of [-1,1]){
   let points=pts.map(([x,z],i)=>[x+side*d,isBlock?-1.25:main?-3.22:-1.42,z+side*d])
   w.hit=main?'source':isBlock&&index>=3?'unit'+(index-3):isBlock?'station':index>=32?'uses':'block'
   w.pipe(side===-1?0xff7342:0x1bddff,points,r,-side,false)
   for(let i=0;i<points.length;i++){
    let [x,y,z]=points[i]
    w.cyl(side===-1?0xffbb83:0xb6faff,x,y,z,r*1.56,r*2.23,'y',10,r*1.56,'junction')
   }
   if((!isBlock&&index>=9)||(isBlock&&index>=3)){
    const end=points.at(-1)
    w.pipe(side===-1?0xff7342:0x1bddff,[end,[end[0],isBlock?22:4,end[2]]],r*.85,-side)
   }
  }
 }
 w.hit=null
}
function estate(w,r,thermal,state,s){
 const occ=[]
 for(let [j,[x,z,f,L,a,typ,site]] of homes.entries()){
  const {box:B,point:p}=local(w,x,z,a)
  occ.push([x,z,L,a])
  let shade=null
  w.hit=thermal?'home'+j:'block';building(w,x,z,f,L,a,typ,r,z>15?2:1,shade);w.hit=null
  B(0xa29a8b,0,.074,0,L+3.4,.112,19.5,'road')
  B(0x746e66,0,.115,12.3,L+5,.059,5.06,'road')
  B(0xd0cdc1,0,.146,15.19,L+3,.086,.17)
  B(0x96958a,0,.08,-11.63,L+2,.078,4.47,'road')
  for(let i=-L/2+3;i<L*.5-2;i+=6.8){
   if(r()<.7){let [u,_,v]=p(i,.01,-11.23);car(w,u,v,P/2+a,r)}
   if(r()<.61){let [u,_,v]=p(i,0,16.42);tree(w,u,v,5.76+r()*4.98,r,z>1)}
  }
 }
 return occ
}
function siteContext(w,r){
 for(let k=0;k<240;k++){
  const x=r()*1430-695,z=r()*1320-686
  if(x>-405&&x<332&&z>-310&&z<274||Math.abs(x+205)<46||Math.abs(x)<270&&z<-265&&z>-335)continue
  const a=(x<0?-.153:.28)+Math.sin(z/70)*.13
  if(w.lots.some(([u,v,l])=>Math.abs(u-x)<l&&Math.abs(v-z)<38))continue
  w.lots.push([x,z,64])
  building(w,x,z,5+Math.floor(r()*16),33+r()*25,a,k%4,r,z<0&&z>-546&&x>-440&&x<410?1:0)
 }
 if(w.baked==='district'||w.baked==='city'){
  const rv=makeRNG(252774)
  for(let j=0;j<2000;j++){
   const x=rv()*676-141,z=rv()*718-508
   if(Math.abs(x)<288&&z<219&&z> -265)continue
   if(w.lots.some(([u,v])=>Math.abs(u-x)<30&&Math.abs(v-z)<10))continue
   tree(w,x,z,5.5+rv()*9,rv)
  }
 }
 for(let j=-7;j<=7;j++){
  const k=j*113
  if(Math.abs(k)<290)continue
  ribbon(w,0x807771,curve([[-1600,k+151],[-430,k+46],[0,k],[400,k-26],[1600,k-240]]),11,.071,0)
  ribbon(w,0x706b68,curve([[k-136,-1300],[k,-150],[k+31,317],[k+210,1419]]),10,.083,0)
 }
 for(let j=0;j<800;j++){
  const x=r()*2250-1125,z=r()*2120-1060
  if(Math.abs(x)<588&&Math.abs(z)<510)continue
  const f=24+r()*62
  const shade=pick(r,[0xaea597,0x998c83,0x8b8982])
  if(x>-65&&z<325&&Math.hypot(x,z)<866){
   building(w,x,z,Math.floor(f/3),40,.32,j%4,r,0)
  }else{
   w.box(shade,x,f/2,z,40,f,18)
   w.box(snow,x,f+.13,z,41,.36,19)
  }
 }
}
function publicUse(w,x,z,a,i){
 const {box:B}=local(w,x,z,a)
 w.hit='uses'
 B(0x918d86,0,.13,0,64,.22,39,'road')
 const c=[0xb8856b,0xdfded7,0xb09e89][i]
 const h=[4,7,3][i]
 B(c,0,1.79*h,0,54,3.58*h,20,'masonry')
 for(let k=0;k<h;k++){
  B(0x495c60,0,1.95+3.58*k,0,54.17,1.968,20.27,'window')
 }
 for(let j=-15;j<=15;j++)B(c,j*1.721,1.79*h,0,j%4===0?.44:.127,h*3.562,20.54)
 B(0x4a5359,0,1.893*h,0,11,3.79*h,21.34,'window')
 B(snow,0,3.62*h,0,55,.42,20.9,'snow')
 for(let j=-2;j<=2;j++)B(0x818480,j*9,h*3.62+1.329,-3,4,2.349,4,'galv')
 if(i===1){B(0x9d2824,0,23,10.98,1,3,.38);B(0x9d2824,0,23,10.98,3,1,.38)}
 B(0x676d72,0,4.35,12,18,.51,6)
 B(snow,0,4.76,12,18.1,.32,6.16)
 w.hit=null
}
export function city(s,state){
 const w=new World(600,.253,.542,[-30,12,-14]),r=makeRNG(172903)
 w.city=true;w.dist=620;w.fov=32.7;w.baked='city'
 if(s.river){w.baked='district';w.dist=513;w.angle=-.676;w.elev=.486;w.at.set(-58,7,15);w.fov=36}
 w.holo=s.layer==='管网'
 const thermal=s.layer==='温度'
 w.footprints=homes;w.lots=[];w.count=homes.length
 w.box(snow,0,-.535,0,3400,1,3400,0,'snow')
 let path=curve(river)
 ribbon(w,0x777975,path,65,.011,0);ribbon(w,0xc7c8c6,path,58,.017,0,'snow')
 ribbon(w,0x697d81,path,39,.022,0,'ice')
 ribbon(w,0xa6b3b7,path,9,.028,-12,'ice')
 for(let j of [-1,1]){
  ribbon(w,0x847d74,path,4.1,.05,j*28.7)
  for(let k=0;k<201;k++){
   let t=.28+.395*r(),pt=path.getPoint(t).addScaledVector(path.getTangent(t).cross(V(0,1,0)),j*(23+r()*5))
   if(Math.abs(pt.z-16)<16)continue
   tree(w,pt.x,pt.z,5+r()*8,r,Math.abs(pt.z)<230)
  }
 }
 street(w,boulevard,21,r,true);street(w,cross,15,r,true)
 for(let p of roads)street(w,p,6.79,r)
 power(w,-310,-141,r)
 for(let i=0;i<3;i++)depot(w,...sites[i],i)
 const occ=estate(w,r,thermal,state,s)
 for(let i=0;i<4;i++)for(let j=0;j<15;j++){
  let x=-30+j*2.63,z=16+i*6.3
  w.box(0x807f7b,x,.122,z,2.68,.086,5.8,0,'road')
  w.box(0xd3d3be,x+1.2,.185,z,.11,.021,5.35)
  if(r()<.62)car(w,x,z,0,r,true)
 }
 for(let j=0;j<550;j++){
  let x=-182+r()*473,z=-237+r()*419
  if(Math.abs(x)<41&&Math.abs(z)<60||Math.abs(z-60+x*.15)<15||occ.some(([u,v,L,a])=>Math.abs((u-x)*Math.cos(a)-(v-z)*Math.sin(a))<L*.5+2&&Math.abs((u-x)*Math.sin(a)+(v-z)*Math.cos(a))<19))continue
  if(x>193&&z<0||Math.abs(x+50)<35&&Math.abs(z+260)<24)continue
  tree(w,x,z,4+r()*8,r,z>4)
 }
 publicUse(w,-39,-259,.194,0);publicUse(w,251,-224,.37,1);publicUse(w,273,-122,.436,2)
 siteContext(w,r);urban(w)
 if(w.holo)tubes(w,s,false)
 w.tag(t('热电厂','Heat plant'),'source',[-309,46,-141],'source','',-12,-28)
 w.tag(t('01  换热站','Substation 01'),'station',[2,9,6],'main','',14,-28)
 w.tag(t('示范小区','Demo block'),'block',[72,25,103],'','',10,-31)
 w.tag(t('02  换热站','Substation 02'),'station2',[-91,11,-212],'minor','',-20,-26)
 w.tag(t('03  换热站','Substation 03'),'station3',[207,8,-140],'minor','',20,-19)
 if(thermal){
  w.tags=[]
  w.at.set(50,15,-5);w.dist=700;w.elev=.75
  for(let [i,[x,z,f]] of homes.entries()){
   if(homes[i][6]!==siteOf(i))throw Error('Mismatched station')
   w.tag(String(i+1).padStart(2,'0'),'home'+i,[x,f*3.04+3,z],'therm','home'+i,0,-15)
  }
 }
 if(s.pane==='arch'&&s.layer==='实景'){
  w.tags=[]
  for(let [i,[x,z]] of [[-298,-132],[2,6],[111,121],[103,-126]].entries()){
   let feat=[-48,149,-21];w.pipe(green,[[x,11,z],[x,92,z],feat],.86,1)
   w.tag((en?['Heat source load','Substation ops','Indoor temps','Weather forecast']:['热源负荷','站点运行','居民室温','气象预报'])[i],'arch'+i,[x,92,z],'','',0,-18)
  }
  w.round(0x167e74,-48,149,-21,58,14,31,1.6)
  w.tag(t('预测与调控模型','Forecast & control model'),'arch4',[-48,149,-21],'main','',0,-22)
 }
 return w
}
export function courtyard(s,state){
 const w=new World(106,.368,.249,[37,10,1]),r=makeRNG(2528)
 w.city=true;w.dist=103;w.fov=34;w.baked='block';w.holo=s.layer==='管网'
 w.box(snow,0,-.532,0,1300,1,1300,0,'snow')
 for(let i=0;i<3;i++){
  w.hit='room'+i;building(w,14+i*23,-4,8,22.89,0,3,r,2,s.layer==='温度'?band(state.zone[i],s.cfg.target):null);w.hit=null
  w.tag(units[i],'room'+i,[14+i*23,23.4,3],s.unit===i?'main':'','unit'+i,0,-27)
  if(w.holo)w.tag(t('支路流量','Branch flow'),'unit'+i,[14+i*23,1,14],'minor','flow'+i,6,20)
 }
 for(let j=0;j<6;j++)for(let i=0;i<5;i++)building(w,-91+64*i+j*5,-62-j*53,8+Math.floor(r()*11),45,.09*j,Math.floor(r()*4),r,j<2?1:0)
 for(let j of [-1,1])building(w,37+j*67,13,10,47,-j*.43,2,r,1)
 for(let i of [-1,1])w.box(0xb7afa2,37,.06,3+i*.44,72,.12,1.7,0,'road')
 street(w,[[-108,29],[-30,21],[11,15],[42,14],[70,17],[110,36],[130,52]],7.7,r)
 street(w,[[1,13],[4,24],[16,32],[37,34],[67,28],[78,18]],4.85,r)
 street(w,[[39,13],[39,24],[46,31],[69,47],[83,93]],2.74,r)
 for(let i=0;i<26;i++){
  let x=3+i*2.614,z=7.82+Math.pow((x-34)/30,2)*1.821
  if([14,37,60].some(u=>Math.abs(x-u)<3))continue
  w.box(0x8d8b81,x,.097,z,2.63,.125,5.47,0,'road')
  w.box(0xddd9c0,x+1.27,.184,z,.096,.014,5.17)
  if(r()<.7)car(w,x,z,.036,r,true)
 }
 for(let i=0;i<108;i++){
  let x=-10+93*r(),z=19+16*r()
  if(Math.abs(z-32)<3||Math.abs(x-39)<2.8)continue
  tree(w,x,z,r()*5.43+3.61,r,true)
 }
 for(let j of [-1,1])for(let i=0;i<5;i++){
  let x=15+i*4+j*3
  w.box(0x754a2d,x,.52,20+j*1.027,2.342,.181,.512)
  for(let k of [-1,1])w.box(ink,x+k*.86,.264,20+j*1.027,.129,.53,.46)
 }
 for(let [x,z] of [[-6,22],[6,28],[60,25],[77,30],[41,-18],[0,-19],[64,-22],[92,-21]])park(w,x,z,18,7,.16,r)
 for(let i of [-1,1])for(let j=0;j<5;j++){
  let x=24+j*1.803+i*4.36,z=24+1.29*j
  pine(w,x,z,4+r()*4,r)
 }
 for(let x of [4,23,46,68]){w.cyl(0x423f3c,x,2.5,11.1,.068,5,'y',9);w.box(0x555856,x,5,11.1,.636,.144,.46)}
 if(w.holo)tubes(w,s,true)
 return w
}
function pine(w,x,z,h,r){
 if(w.baked==='block'){
  const rng=makeRNG(Math.floor((x+z+150)*8113))
  w.cyl(0x43372c,x,h*.443,z,.103,h*.88,'y',8,.025)
  for(let j=0;j<26;j++){
   const f=j/26,phi=j*2.392+rng()*.27,L=h*(.18-.144*f)*(.88+rng()*.28)
   const h0=h*(.201+f*.765)
   const point=(t,o,u)=>[x+t*L*Math.cos(phi)-o*L*Math.sin(phi),h0+u*L,z+t*L*Math.sin(phi)+o*L*Math.cos(phi)]
   const tint=pick(rng,[0x29372e,0x283e34,0x434a38,0x293228])
   w.line(tint,point(0,0,0),point(1,0,-.151),.06,4)
   for(let k=0;k<4;k++){
    const t=k/4,spread=(.24-.153*t)*(.8+rng()*.72)
    for(let side of [-1,1]){
     const tip=point(t+.25,spread*side,-.2*t+.234*rng())
     w.line(tint,point(t,0,-.139*t),tip,L*(.078-.025*t),4)
     if(rng()<.27)w.line(0xadb0a6,point(t,.01*side,-.139*t+.06),[tip[0],tip[1]+.067,tip[2]],L*.044,4)
    }
   }
  }
  return
 }
 w.cyl(0x463d37,x,h*.36,z,h*.026,h*.72,'y',6,.04)
 const n=3+Math.floor(r()*4)
 for(let j=0;j<n;j++){
  const f=j/n,t=h*(.17+.68*f),wide=h*(.169-.102*f),ox=x+h*(r()-.5)*.052,oz=z+h*(r()-.5)*.04
  w.cyl(pick(r,[0x273530,0x41483d,0x253a35]),ox,t+h*.155,oz,wide,h*.38,'y',7,0)
  for(let k=0;k<4;k++){
   const a=k*1.571+j,xx=ox+wide*.73*Math.sin(a),zz=oz+wide*.73*Math.cos(a),y=t+h*.083*r()
   w.cyl(0x354838,xx,y+.088*h,zz,wide*.579,h*.22,'y',5,0)
   if(k%2===0)w.cyl(0xb3b7b0,xx,y+.127*h,zz,wide*.426,h*.15,'y',5,0)
  }
 }
}
function park(w,x,z,l,d,ang,r){
 const {box:B,point:pt}=local(w,x,z,ang)
 let path=curve([[-l*.57,1],[-l*.22,-.36*d],[.12*l,.33*d],[l*.22,.37*d],[.54*l,-1]].map(([u,v])=>{const [x,y,z]=pt(u,0,v);return [x,z]}))
 ribbon(w,0x938578,path,2.469,.109,0,'road',32)
 for(let j=0;j<5;j++){
  let [u,y,v]=pt((r()-.5)*l,0,(r()-.5)*d)
  for(let i=0;i<10;i++){
   let a=r()*6.28,p=u+Math.sin(a)*r()*6,q=v+Math.cos(a)*r()*3
   let radius=1.11+r()*1.21
   w.cyl(pick(r,[0x544e3a,0x69624c,0x474d3f]),p,.538,q,radius,.69+r()*.666,'y',6,radius*.759, 'masonry')
   w.cyl(0xccccbd,p,1.01,q,radius*.776,.459,'y',7,radius*.48)
  }
  if(j<3)for(let m=0;m<4;m++)pine(w,u+r()*6,v+r()*6,4.6+r()*6.72,r)
  else for(let m=0;m<6;m++)tree(w,u+10*(r()-.5),v+7*(r()-.5),6.62+6*r(),r,true)
 }
}
function urban(w){
 const r=makeRNG(1825747)
 for(let o of [[-65,65,75,15,-.191],[-54,-17,65,18,-.15],[-125,-60,62,15,0],[-53,-132,47,15,0],[-120,23,77,13,-.23],[-128,159,55,21,.01],[-13,98,22,18,.73],[51,82,43,16,.27],[169,33,62,17,.56],[239,-6,74,15,.63],[133,139,52,18,.4],[65,-55,55,13,.17],[114,-104,68,15,.26],[85,-11,71,16,.47],[49,-182,19,12,.35],[87,-132,74,15,.27],[-102,-162,63,14,.22],[-119,-224,68,18,.14],[166,-152,67,16,.32],[263,120,74,13,.48],[49,170,44,14,1.21],[-61,190,79,16,.12],[-288,53,99,42,.16],[-264,-256,110,60,.13],[-328,-255,66,48,-.31],[292,-26,39,12,.17],[207,165,60,16,.26]])park(w,...o,r)
 for(let j=-5;j<=5;j++)for(let k=0;k<4;k++){
  let u=j*58+43*k,z=-334-r()*180
  park(w,u,z,53,35,r(),r)
 }
 for(let j=0;j<10;j++)park(w,-265+r()*48,-96+j*36,16,27,.3,r)
 for(let j of [-1,1]){
  for(let k=0;k<17;k++){
   const x=-320+j*53,z=-69.6+k*3
   w.box(0x7f786c,x,.145,z,8,.145,3.1,0,'road')
   if(r()<.79)car(w,x,z,P/2,r)
  }
  for(let i=-12;i<=12;i++){
   let x=-212+i*3.1,z=16+i*.79+j*11.86
   w.cyl(0x63605d,x,.85,z,.112,1.69,'y',6)
   w.box(steel,x,1.63,z,3.21,.12,.127,-.251)
  }
 }
 for(let i=-1;i<=1;i++){
  let x=-323+i*43
  building(w,x,83+i*4,5,38,.03,1,r,1)
  building(w,x,148+i*4,5,39,.03,2,r,1)
 }
 for(let j of [-1,1]){
  for(let i=-8;i<=8;i++){
    w.box(0xe2e0cd,14+2.2*i+j*16,.194,62-1.09*i+31*j,1.01,.05,5.1,.453)
  }
 }
}
