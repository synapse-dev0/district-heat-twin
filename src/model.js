export const clip=(x,a,b)=>Math.min(b,Math.max(a,x))
export const defaults=()=>({out:-11,drop:8,wind:3,snow:1,supply:42,flowTarget:104,target:22,mode:'auto',fault:'ok'})
// One illustrative secondary circuit with 3 parallel hydraulic branches.
// 15 minute step, the cold front starts at 09:00 and reaches full strength at 13:00.
export function forecast(s,policy=s.mode){
 const zone=[22.35,22,21.6],resistance=[.83,1,1.17],queue=[],frames=[]
 const lossFactor=s.lossFactor??1,changes=s.changes||[]
 let trim=[0,0,0],pointer=0
 const auto=policy==='auto',base=policy==='base'
 let ts=41, rate=1, energy=0,power=0,loss=0,deg=0
 const weather=t=>s.out-s.drop*clip((t-9)/4,0,1)+1.3*Math.cos((t+1)*Math.PI/12)
 const need=(a)=> (s.target-a)*(1+.012*(s.wind-3)+.025*s.snow)
 for(let k=0;k<=96;k++){
  while(pointer<changes.length&&changes[pointer].k<=k)trim=changes[pointer++].trim
  const t=k/4,out=weather(t),current=zone.reduce((a,b)=>a+b)/3
  const q=need(weather(t+3)),bias=clip((s.target-current)*2,-3,3)
  const want=auto?clip(s.target+.578*q+bias,32,59):base?42:s.supply
  const weights=zone.map((v,i)=>auto?clip(60*resistance[i]+8*(s.target-v),32,98)/60:1)
  const cond=weights.map((v,i)=>Math.pow(v,.66)/Math.pow(resistance[i],.65)*(i===2&&s.fault==='clog'?.32:1))
  const sum=cond.reduce((a,b)=>a+b)
  const nominal=104*Math.sqrt(sum/3)
  const planned=auto?clip(35+(q-31)*.41+.5*bias,26,48)/37:base?1:s.flowTarget/104
  if(k){ts+=clip((want-ts)*.43,-1.6,1.6);rate+=clip((planned-rate)*.7,-2/37,2/37)}
  const plannedFlow=nominal*planned
  const flow=cond.map((c,i)=>nominal*rate*c/sum*(1+trim[i]/100))
  const total=flow.reduce((u,v)=>u+v,0)
  queue.push(ts)
  const entry=zone.map((v,i)=>(queue[Math.max(0,k-Math.round((3+i*2)*35/flow[i]))]-.35-.14*i))
  const dt=zone.map((v,i)=>Math.max(0,entry[i]-v)*.49*Math.pow(flow[i]/34.66,-.56))
  const heat=flow.map((f,i)=>Math.min(dt[i],Math.max(entry[i]-zone[i],0))*f*1.163)
  const ret=flow.map((f,i)=>entry[i]-heat[i]/(1.163*f))
  const load=heat.reduce((a,b)=>a+b),kw=11*(total/nominal)**3
  frames.push({t,out,ts,want,plannedFlow,load,kw,zone:[...zone],flow,entry,ret,total,mean:current,energy,power,loss,deg,demand:lossFactor*need(out)*34.7,returnT:ret.reduce((a,v,i)=>a+v*flow[i],0)/total})
  for(let i=0;i<3;i++){
   let leak=lossFactor*(zone[i]-out)*11.52*(1+.012*(s.wind-3)+.025*s.snow)
   zone[i]+=(heat[i]-leak)*.25/(i===1?230:207)
  }
  energy+=load*.25/1000;power+=kw*.25;loss+=Math.abs(current-s.target)*.25;deg+=zone.filter(z=>z<s.target-1).length*.25
 }
 return frames
}
export const f=(n,d=1)=>Number(n).toFixed(d)
