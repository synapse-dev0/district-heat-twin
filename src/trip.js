import {historyCircuit,series as u,sampleDay as j} from './samples.js'
import {defaults,forecast,f} from './model.js'
export const topics=['供热难题','感知与预测','换热站调控','楼栋与住户','供热助手','模拟复盘']
const a=forecast(defaults())[48]
// Each stop names its scene, starting and ending camera poses, narrative and panel.
const demo='示范场景',sim='模拟工况'
export const route=[
 [0,8,'city','city','district','寒潮到来，哪栋楼会先变冷？','同一场寒潮下，各栋楼的保温条件和输热距离却各不相同。调度员要提前判断，热量该送到哪里。',demo,'city',['示范片区','3 座换热站','23 栋住宅']],
 [0,7,'city','district','source','从热源厂出发','热源厂加热一次网中的水。热水沿供水管流向换热站，降温后再沿回水管返回。',demo,'source',['热源厂','一次供水','一次回水']],
 [0,9,'city','source','banks','沿一次网跨过河道','橙色是供水，蓝色是回水。沿主管向前看，热量要经过不同长度的支路，才能抵达各座换热站。',demo,'source',['一次网','橙色供水','蓝色回水'],'primary'],
 [1,9,'city','banks','entrance','到达 01 换热站之前','把天气预报、热源负荷、站内运行记录和住户室温对齐。预测模型据此估算未来的热量需求。',demo,'arch',['输入','气象与历史负荷','站内与室内测量'],'primary'],
 [1,9,'city','entrance','station','寒潮怎样改变用热需求？','气温下降会增加建筑散热。观察右侧曲线，找到一天中用热需求最高的时刻。','模拟曲线','prediction',['用热需求','24 小时','按 15 分钟计算']],
 [1,10,'station','station','exchange','从天气预报到回路供温','打开'+historyCircuit+' 的合成样本，把供温预测和参考曲线放在一起，查看两条曲线的差距。','合成样本','history',[u.date[j]+'   二次供温','预测 '+f(u.pred[j],2)+' ℃','参考 '+f(u.reference[j],2)+' ℃'],'chart'],
 [2,8,'station','exchange','junction','换热站怎样调节供热？','一次网把热量送到站内，二次网把热量送往住户。两侧的水各自循环，调度员根据需求调整供水温度和流量。',demo,'station',['01 换热站','一次网与二次网','两侧水路独立循环'],'network'],
 [2,8,'station','junction','supply','设定生效后怎样核对？','先比较三个单元的流量，再观察模拟室温。流量变化快，建筑升温需要一段时间。',demo,'station',['流量回读','三条支路','按相同时刻比较温度'],'secondary'],
 [3,8,'city','supply','houses','沿二次网走进小区','二次供水从站内送出，沿支管进入住宅。近端和远端的水力条件不同，各单元分到的流量也会不同。',demo,'block',['二次网','换热站 → 楼栋','供回水独立循环'],'secondary'],
 [3,7,'block','block','garden','三处单元入口，三条支路','楼前埋设着供回水管。观察三条支路，沿着最右侧的立管进入三单元。',demo,'block',['示范住宅','3 个单元','8 层住宅'],'branches'],
 [3,7,'block','cut','cut','沿立管看各层供热','水沿立管分配到每层。比较各单元的室温和回水温度，可以判断哪里需要进一步检查。',sim,'block',['三单元室温',f(a.zone[2],1)+' ℃','目标 22.0 ℃'],'cut'],
 [3,8,'room','room','living','为什么室温变化会滞后？','热水从换热站流到住户需要时间，墙体和家具也会蓄热。因此，调整供水温度后，室温会逐渐变化。',demo,'room',['住户末端','室温反馈','对照实际室温与目标室温']],
 [3,9,'room','living','room','用室温检验调控效果','楼栋平均室温适宜，个别单元仍可能偏冷。对比三个单元的温度曲线，再决定是否调整流量。',demo,'balance',['末端温度','三个单元','比较不同单元的温差']],
 [4,9,'block','garden','block','“最近的投诉集中在哪儿？”','供热助手把自然语言问题转成查询任务。在这组示例工单中，它定位到三单元，再调取该单元的室温和流量。','示例工单','agent',['供热助手','定位三单元','核查室温与流量'],'agent'],
 [4,7,'block','cut','cut','从查询结果返回三维场景','助手根据本地读数定位到单元。结合室温、回水温度和流量，选择需要进一步查看的支路。','离线示例','agent',['关联查看','温度和流量','定位到单元剖面'],'cut'],
 [5,9,'city','district','city','回到整个供热片区','打开运行管控，选择告警楼栋。先试算推荐方案，再按需要分别调整三个单元的流量。',demo,'results',['温度地图','按楼栋筛选','蓝色偏冷，橙色偏热']],
 [5,10,'city','city','city','比较调节前后的预测','在同一时刻切换原方案和拟用方案，观察温度分布。确认模拟下发后，还能在调节记录中撤销操作。',demo,'results',['本地模拟','原方案与拟用方案','对照室温和耗热变化'],'end']
]
let sum=0
export const trip=route.map(([chapter,duration,scene,from,to,title,words,type,dest,numbers,mode=''],i)=>{
 const item={chapter,duration,scene,from,to,title,words,type,dest,numbers,mode,i,start:sum}
 sum+=duration;return item
})
export const total=sum,first=topics.map((_,j)=>trip.findIndex(x=>x.chapter===j))
export const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
export function locationAt(t){
 const beat=trip.find(x=>t<x.start+x.duration)||trip.at(-1)
 return [beat,Math.min(1,Math.max(0,(t-beat.start)/beat.duration))]
}
export function sceneFor(b){
 const layer=['primary','secondary','branches','network'].includes(b.mode)?'管网':'实景'
 return {view:b.scene,pane:b.scene==='block'?'block':'overview',cut:b.mode==='cut',unit:2,layer,river:false,pipeFocus:['primary','secondary'].includes(b.mode)?b.mode:'all'}
}
export const smooth=t=>t*t*(3-2*t)
export const mix=(a,b,t)=>a+(b-a)*t
// Waypoints at the river crossing, T-junction and station forecourt. All distances are metres.
const wp={
 1:[[-191,24,-48],-.059,.534,410,36],
 2:[[-250,14,-55],.22,.58,290,39],
 3:[[-66,10,38],-.24,.61,204,38],
 8:[[43,10,62],.53,.74,178,39]
}
function blend(a,b,u){return a.map((x,i)=>Array.isArray(x)?x.map((y,j)=>mix(y,b[i][j],u)):mix(x,b[i],u))}
export function travel(b,start,end,p){
 const t=smooth(p),knot=wp[b.i]
 const cam=knot?blend(blend(start,knot,t),blend(knot,end,t),t):blend(start,end,t)
 if(b.from===b.to){
  cam[1]+=b.mode==='end'?t*.19:(p-.5)*.19
  cam[2]+=Math.sin(p*Math.PI)*.028
  cam[3]*=1-.12*t
 }
 return cam
}
