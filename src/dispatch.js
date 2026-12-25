// Each residential footprint has an independent, synthetic heat-loss factor.
// Ordering follows the housing geometry. The three parallel branches share a supply temperature.
import {forecast,defaults} from './model.js'
import {en} from './i18n.js'
export const offsets=[-13,-6,5,12,0,2,16,6,-3,-14,-10,3,1,14,4,-4,-17,0,6,10,2,-6,20]
export const siteOf=i=>i<6?1:i<13?2:0
export const buildingName=i=>en?'Building '+String(i+1).padStart(2,'0'):String(i+1).padStart(2,'0')+' 号楼'
export const stationName=i=>en?'Substation 0'+(siteOf(i)+1):'0'+(siteOf(i)+1)+' 换热站'
export const units=en?['Unit 1','Unit 2','Unit 3']:['一单元','二单元','三单元']
export const kinds=en?['Too cold','In range','Too warm']:['偏冷','适温','偏热']
export const hues=['#2488ff','#14c79f','#ff7939']
export const now=64, later=80
export const round=v=>Number(v.toFixed(1))
export const level=(v,target=22)=>round(v)<target-.5?0:round(v)>target+.5?2:1
export const zero=()=>[0,0,0]
export const equal=(a,b)=>a.every((v,i)=>v===b[i])
export function unitRun(id,trim,cfg=defaults()){
 return forecast({...cfg,lossFactor:1+offsets[id]/100,changes:trim?[{k:now,trim}]:[]})
}
export function slice(runs,k,target=22){
 const rows=runs.map((run,id)=>{
  const a=run[k],value=round(a.mean),kind=level(value,target)
  return {id,value,kind,delta:round(value-target),a}
 })
 const ordered=[...rows].sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.id-b.id)
 const count=kinds.map((_,j)=>rows.filter(u=>u.kind===j).length)
 const temps=rows.map(u=>u.value)
 return {rows,ordered,count,alerts:count[0]+count[2],target,k,avg:round(rows.reduce((x,r)=>x+r.a.mean,0)/rows.length),min:Math.min(...temps),max:Math.max(...temps)}
}
export function matches(o,r){
 return (o.station===-1||siteOf(r.id)===o.station)&&(o.filter==='all'||(o.filter==='warn'?r.kind!==1:r.kind===o.filter))
}
export function stationSummary(o,station){
 const ids=offsets.map((_,id)=>id).filter(i=>siteOf(i)===station)
 const records=ids.map(i=>o.current.rows[i])
 return {count:ids.length,warn:records.filter(r=>r.kind!==1).length,flow:records.reduce((sum,r)=>sum+r.a.total,0),avg:records.reduce((sum,r)=>sum+r.a.mean,0)/ids.length}
}
export function experiment(cfg,trims=[]){
 const runs=offsets.map((_,i)=>unitRun(i,trims[i],cfg))
 return k=>slice(runs,k,cfg.target)
}
// Compare candidates at equal simulated times. A local search balances branch drift and flow changes.
export function recommend(id,base){
 const score=trim=>unitRun(id,trim)[later].zone.reduce((s,z,i)=>s+(z-22)**2+.000025*(trim[i]-base[i])**2,0)
 let result=[...base],best=score(result)
 for(let iter=0;iter<2;iter++)for(let i=0;i<3;i++){
  for(let t=-40;t<=40;t+=5){
   let test=result.slice();test[i]=t
   let cost=score(test)
   if(cost<best){result=test;best=cost}
  }
 }
 return result
}
export function createOps(storage){
 const key='district-heat-twin.operations.1'
 const ops={log:[],chosen:-1,filter:'warn',station:-1,page:'list',future:false,draft:null,review:null,saved:false}
 const validTrim=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isInteger(n)&&n>=-40&&n<=40&&n%5===0)
 const valid=e=>e&&Number.isInteger(e.id)&&e.id>=0&&e.id<offsets.length&&validTrim(e.trim)&&validTrim(e.prev)&&Number.isFinite(e.at)&&e.at>0&&e.at<8e15&&['apply','undo'].includes(e.action)
 try{
  const rows=JSON.parse(storage.getItem(key)||'[]')
  if(Array.isArray(rows)&&rows.every(valid))ops.log=rows
  ops.saved=true
 }catch{}
 const stock=offsets.map((_,i)=>unitRun(i,null))
 function rebuild(){
  ops.trims=offsets.map(()=>zero())
  ops.pending=[]
  for(const e of ops.log){
   ops.trims[e.id]=e.trim
   if(e.action==='apply')ops.pending.push(e)
   else ops.pending.pop()
  }
  ops.runs=stock.map((r,i)=>equal(ops.trims[i],zero())?r:unitRun(i,ops.trims[i]))
  ops.current=slice(ops.runs,now)
  ops.result=slice(ops.runs,later)
  ops.before=slice(stock,later)
 }
 function persist(){
  try{storage.setItem(key,JSON.stringify(ops.log));ops.saved=true}catch{ops.saved=false}
 }
 // A plan is transient. The committed runs are replaced only on confirmation.
 ops.tracking=()=>!!ops.plan&&['detail','receipt'].includes(ops.page)&&ops.chosen===ops.plan.id
 ops.leave=()=>{
  ops.plan=null;ops.review=null;ops.draft=null;ops.chosen=-1
 }
 function stage(id,base,candidate,k,applied=false){
  ops.review=null
  ops.plan={id,base,candidate,k,side:'after',playing:false,started:applied,complete:applied,applied}
 }
 ops.pick=id=>{
  if(!Number.isInteger(id)||!stock[id])return
  const k=ops.future?later:now
  ops.chosen=id;ops.page='detail'
  ops.draft=ops.trims[id].slice()
  stage(id,ops.runs[id],ops.runs[id],k)
 }
 ops.changed=()=>ops.tracking()&&!equal(ops.trims[ops.chosen],ops.draft)
 ops.edit=trim=>{
  if(!ops.tracking()||ops.page!=='detail'||!validTrim(trim))return false
  const id=ops.chosen
  if(equal(trim,ops.draft))return true
  ops.draft=trim.slice()
  const changed=ops.changed()
  stage(id,ops.runs[id],changed?unitRun(id,trim):ops.runs[id],changed||ops.future?later:now)
  return true
 }
 ops.set=(i,value)=>{
  if(!ops.draft||!Number.isInteger(i)||i<0||i>2)return false
  const copy=ops.draft.slice();copy[i]=value
  return ops.edit(copy)
 }
 ops.preview=()=>ops.plan.candidate
 ops.map=()=>{
  if(!ops.tracking())return ops.future?ops.result:ops.current
  const p=ops.plan,runs=ops.runs.slice()
  runs[p.id]=p.side==='before'?p.base:p.candidate
  return slice(runs,p.k)
 }
 ops.start=()=>{
  if(!ops.tracking()||ops.review)return false
  if(!ops.plan.applied&&!ops.changed())ops.edit(recommend(ops.chosen,ops.trims[ops.chosen]))
  const p=ops.plan
  if(!p.applied&&!ops.changed())return false
  p.started=true;p.playing=true;p.side='after';p.k=now
  return true
 }
 ops.seek=(k,tick=false)=>{
  if(!ops.tracking()||!Number.isInteger(k)||k<now||k>later||ops.review)return false
  const p=ops.plan
  p.k=k;p.playing=tick&&p.playing&&k<later
  if(p.started&&k===later&&p.side==='after')p.complete=true
  return true
 }
 ops.ready=()=>ops.changed()&&ops.page==='detail'&&ops.plan.complete&&ops.plan.k===later&&ops.plan.side==='after'&&!ops.plan.playing
 ops.prepare=(undo=false)=>{
  ops.review=null
  const last=ops.pending.at(-1)
  if(undo?!last:!ops.ready())return null
  const id=undo?last.id:ops.chosen,trim=undo?last.prev:ops.draft
  if(!stock[id]||!validTrim(trim)||equal(trim,ops.trims[id]))return null
  return ops.review={id,prev:ops.trims[id].slice(),trim:[...trim],action:undo?'undo':'apply'}
 }
 ops.confirm=()=>{
  const e=ops.review
  if(!e||!equal(e.prev,ops.trims[e.id])||!valid({...e,at:Date.now()}))return false
  if(e.action==='apply'&&(!ops.ready()||ops.chosen!==e.id||!equal(ops.draft,e.trim)))return false
  ops.log.push({...e,at:Date.now()});ops.review=null
  persist();rebuild()
  ops.pick(e.id);ops.page='receipt';ops.future=true
  stage(e.id,unitRun(e.id,e.prev),ops.runs[e.id],later,true)
  return true
 }
 ops.reset=()=>{
  ops.log=[];ops.leave();ops.page='list';ops.future=false;ops.filter='warn';ops.station=-1
  persist();rebuild()
 }
 rebuild()
 return ops
}
