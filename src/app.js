import {createOps,recommend,experiment,matches,buildingName,units,now,later,hues,unitRun} from './dispatch.js'
import {floorCount} from './city.js'
import {trial,runButton,planTitle,planBar,matrix,instant,keyHTML,reviewHTML,helpOps} from './operator.js'
import {historyCircuit,series,sampleDay,sampleCount} from './samples.js'
import {createTour} from './tour.js'
import {trip,sceneFor,simType} from './trip.js'
import {renderView} from './renderer.js'
import {defaults,forecast,clip,f} from './model.js'
import {icon,btn,tools,navs,names,stat,stats,group,head,row,segment,prompts,clock,panel,comparison} from './ui.js'
import {lang,en,deg,t,setLang} from './i18n.js'
const $=id=>document.getElementById(id)
function applyStaticI18n(){
 document.documentElement.lang=en?'en':'zh-CN'
 document.title=en?'District Heat Twin · 3D Heating Simulator':'District Heat Twin · 智慧供热数字孪生'
 const b=document.querySelector('.brand');if(b)b.textContent=t('智慧供热数字孪生','District Heat Twin')
 const lb=$('langBtn');if(lb){lb.textContent=en?'中文':'EN';const label=en?'切换到中文':'Switch to English';lb.title=label;lb.setAttribute('aria-label',label)}
 const attrs={nav:['aria-label',t('供热系统','Heating system')],stage:['aria-label',t('供热三维场景','3D heating scene')],scene:['aria-label',t('可操作的供热三维模型，拖动旋转，滚轮缩放','Interactive 3D heating model. Drag to rotate, scroll to zoom.')],wayfinder:['aria-label',t('场景导览','Guided tour')],info:['aria-label',t('场景信息','Scene info')],fs:['aria-label',t('切换全屏','Toggle fullscreen')],readout:['title',t('恢复默认机位','Reset camera')]}
 for(const [id,[k,v]] of Object.entries(attrs)){$(id)?.setAttribute(k,v)}
 const pb=document.querySelector('.panelHead button')
 if(pb){pb.textContent=t('收起','Hide');const l=t('收起信息面板','Hide info panel');pb.title=l;pb.setAttribute('aria-label',l)}
 const im=$('immersive');if(im)im.textContent=t('沉浸观看','Immersive view')
}
applyStaticI18n()
const s={cfg:defaults(),k:48,speed:1,playing:false,view:'city',pane:'overview',unit:2,layer:'实景',cut:false,pipeFocus:'all',river:false,arch:0,day:sampleDay,reveal:true,answer:'',question:'',follow:''}
let store
try{store=window.localStorage}catch{}
const ops=s.ops=createOps(store)
let simMap=null,nextStep=0
const tracking=()=>s.pane==='ops'&&ops.tracking()
function thermal(){
 const track=tracking(),bar=track&&(ops.changed()||ops.plan.applied)
 s.thermal=s.pane==='sim'?simMap(s.k):track?ops.map():s.pane==='ops'&&ops.future?ops.result:ops.current
 s.highlight=track||s.pane==='sim'?ops.chosen:-1
 s.muted=s.thermal.rows.map(r=>s.pane==='ops'&&ops.page==='list'&&!matches(ops,r))
 const key=$('thermalKey')
 key.hidden=!(bar||s.layer==='温度'&&(s.view==='city'||track))
 key.classList.toggle('planBar',bar)
 $('stage').classList.toggle('inPlan',bar)
 if(!bar){
  key.removeAttribute('data-plan')
  key.innerHTML=key.hidden?'':keyHTML(s.thermal,s.pane==='ops'&&s.thermal.k>now)
 }else{
  const p=ops.plan,code=p.id+'-'+ops.page
  if(key.dataset.plan!==code){key.innerHTML=planBar(ops);key.dataset.plan=code}
  const r=s.thermal.rows[p.id]
  $('planLabel').textContent=buildingName(p.id)+' · '+planTitle(ops)
  $('planTemp').textContent=f(r.value)+' '+deg
  $('planTemp').style.setProperty('--tone',hues[r.kind])
  $('planTime').textContent=clock(p.k)
  $('planSeek').value=p.k
  $('planSeek').setAttribute('aria-valuetext',clock(p.k))
  $('planSeek').style.setProperty('--progress',100*(p.k-now)/(later-now)+'%')
  const play=key.querySelector('[data-go="planPlay"]')
  play.innerHTML=icon(p.playing?'pause':'play')
  play.title=p.playing?t('暂停推演','Pause simulation'):p.k===later?t('重新推演','Replay simulation'):t('继续推演','Continue simulation')
  for(const el of key.querySelectorAll('.segment button')){
   const on=el.dataset.go===(p.side==='before'?'planBefore':'planAfter')
   el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))
  }
 }
}
function readings(){
 if(!tracking())return
 const p=ops.plan
 const action=$('planAction')
 if(action){
  const content=runButton(ops)
  if(action.dataset.phase!==content){action.innerHTML=content;action.dataset.phase=content}
 }
 if($('instant'))$('instant').innerHTML=instant(ops)
 if($('liveMatrix'))$('liveMatrix').innerHTML=matrix(ops)
 if(s.cut&&$('cutTime'))$('cutTime').textContent=clock(p.k)+' '+planTitle(ops)
 const cmp=$('panel').querySelector('[data-go="comparePlan"]')
 if(cmp)cmp.textContent=p.k===now?t('查看 20:00 预测','View 20:00 forecast'):t('查看 16:00 当前','View 16:00 now')
 document.querySelectorAll('#panel .cursor').forEach(el=>el.setAttribute('transform','translate('+(38+(p.k-now)/(later-now)*261)+',0)'))
}
function showPlanLayer(){
 if(s.view==='city'&&s.layer!=='温度'){
  s.layer='温度';s.pipeFocus='all';sceneHead();setView(false)
 }
}
function refreshPlan(changed=false){
 if(!tracking())return
 if(changed)showPlanLayer()
 if(changed&&$('trial')){
  $('trial').innerHTML=trial(ops)
  ops.draft.forEach((v,i)=>{
   $('trim'+i).textContent=(v>0?'+':'')+v+'%'
   $('panel').querySelector('[data-trim="'+i+'"]').value=String(v)
  })
 }
 thermal();readings()
 view.frame(s.thermal.rows[ops.chosen].a)
}
function startPlan(){
 if(!ops.start()){notice(t('当前设定已接近目标。可手动调整流量后推演。','Current settings are already near target. Adjust flow manually to simulate.'));return}
 nextStep=0
 refreshPlan(true)
}
const view=renderView($('viewport'),$('scene'),$('labels'),act,()=>tour.interrupt(false))
let visitData=null,collapsed=false,sceneKey='',exploring=false
function showInfo(show){
 collapsed=!show
 $('info').hidden=collapsed
 document.body.classList.toggle('collapsed',collapsed)
 const b=$('panelBtn')
 b.setAttribute('aria-expanded',String(show))
 b.innerHTML=icon('panel')+(show?t('收起信息','Hide panel'):t('展开信息','Show panel'))
 b.title=show?t('收起信息面板，展开三维场景','Hide info panel to expand 3D view'):t('展开信息面板','Show info panel')
 if(!show&&s.playing){s.playing=false;simulation()}
}
function sceneSignature(){
 return [s.view,s.layer,s.pipeFocus,s.cut,s.river,s.pane==='history',s.pane==='arch'&&s.layer==='实景',s.unit,s.k,JSON.stringify(s.cfg)].join('/')
}
function setView(reset=true){
 if(tracking()&&s.cut)view.set({...s,cfg:defaults(),k:ops.plan.k},s.thermal.rows[ops.chosen].a,reset)
 else view.set(s,at(),reset)
 sceneKey=sceneSignature()
}
let cur,base,rec,noticeTimer
function calculate(){
 if(s.pane==='sim'){
  const id=ops.chosen,trims=ops.trims.slice()
  trims[id]=ops.draft
  simMap=experiment(s.cfg,trims)
  const run=mode=>unitRun(id,ops.draft,{...s.cfg,mode})
  cur=run(s.cfg.mode);base=run('base');rec=run('auto')
 }else{
  cur=forecast(s.cfg);base=forecast(s.cfg,'base');rec=forecast(s.cfg,'auto')
 }
}
function exitWeather(){
 if(s.pane!=='sim')return
 Object.assign(s,{pane:'overview',cfg:defaults(),k:48,playing:false,weather:false})
 calculate()
}
calculate()
const at=()=>cur[s.k]
function notice(txt){clearTimeout(noticeTimer);$('status').hidden=false;$('status').textContent=txt;noticeTimer=setTimeout(()=>$('status').hidden=true,3600)}
function dialog(title,body){
 const d=$('dialog');d.innerHTML='<div class="spread"><h2>'+title+'</h2>'+btn('close',icon('close'),'',t('关闭','Close'))+'</div>'+body
 if(!d.open)d.showModal()
}
function header(){
 let nav=s.pane==='ops'||s.pane==='sim'?'ops':s.pane==='agent'?s.pane:['results','balance','history','prediction','arch'].includes(s.pane)?'more':s.view==='room'?'block':s.view
 $('panelName').textContent=s.pane==='ops'||s.pane==='sim'?t('运行管控','Operations'):t('场景信息','Scene info')
 $('nav').innerHTML=navs.map(([k,tx,i])=>btn(k,icon(i)+tx,k===nav?'on':'')).join('')
 $('fs').innerHTML=icon('fs')
}
function sceneHead(){
 thermal()
 if(s.pane==='ops'&&s.cut){
  $('crumbs').innerHTML=btn('opsCut',t('温度地图','Heat map'))+icon('next')+'<b>'+buildingName(ops.chosen)+' · '+(en?floorCount(ops.chosen)+' floors':floorCount(ops.chosen)+' 层')+' · <span id="cutTime"></span></b>'
  $('modes').innerHTML=btn('opsCut',t('返回温度地图','Back to heat map'),'secondary')
  $('focus').innerHTML=''
  $('legend').innerHTML='<span>'+t('按单元查看模拟室温与流量','Simulated indoor temp & flow by unit')+'</span>'
  $('stage').classList.remove('blueprint')
  return
 }
 const v=s.view,items=v==='city'?[]:v==='room'?['city','block']:['city']
 $('crumbs').innerHTML=items.map(x=>btn(x,names[x])+icon('next')).join('')+'<b>'+(tracking()?buildingName(ops.chosen)+t(' · 室温管控',' · Temperature control'):names[v])+'</b>'
 $('modes').innerHTML=v==='city'?segment([['layer实景',t('写实街区','Realistic')],['layer管网',t('全息管网','Pipe network')],['layer温度',t('温度分布','Temperature')]],'layer'+s.layer):
 v==='block'?segment([['uncut',t('小区实景','Courtyard')],['layer管网',t('全息管网','Pipe network')],['cut',t('单元剖面','Unit cutaway')]],s.cut?'cut':s.layer==='管网'?'layer管网':'uncut'):
 v==='station'?segment([['layer实景',t('站点实景','Realistic')],['layer管网',t('全息管网','Pipe network')]],'layer'+s.layer):''
 const legend=(c,tx)=>'<span><i style="--c:'+c+'"></i>'+tx+'</span>'
 const xray=s.layer==='管网'
 $('stage').classList.toggle('blueprint',xray)
 const networks=(v==='city'||v==='station')&&xray?segment([['netall',t('全网','All loops')],['netprimary',t('一次网','Primary')],['netsecondary',t('二次网','Secondary')]],'net'+s.pipeFocus):''
 $('focus').innerHTML=networks
 $('legend').innerHTML=(v==='block'&&s.cut?legend('#2488ff',t('偏冷','Too cold'))+legend('#14c79f',t('接近目标','In range'))+legend('#ff7939',t('偏热','Too warm')):xray?legend('#ff883e',t('供水','Supply'))+legend('#22deff',t('回水','Return')):'')+'<span class="instructions">'+t('拖动旋转　滚轮缩放　右键平移','Drag to rotate · Scroll to zoom · Right-drag to pan')+'</span>'
}
function sidebar(reset=true){
 const el=$('panel'),box=$('info'),top=box.scrollTop
 let cue=''
 if(visitData){
  const [title,value,info]=visitData.numbers
  cue='<div class="evidence"><div class="spread"><span>'+title+'</span><small>'+visitData.type+'</small></div><b>'+value+'</b><p>'+info+'</p></div>'
 }
 s.visit=!!visitData
 el.innerHTML=cue+panel(s,cur,base,rec)
 simulation();readings()
 box.scrollTop=reset?0:top
}
function simulation(){
 if(s.pane!=='sim'||!$('time'))return
 const a=at()
 $('time').innerHTML='<div class="spread"><strong>'+t('24 小时推演','24-hour simulation')+'</strong><b id="clock">'+clock(s.k)+'</b></div>'+
 '<p>'+t('09:00 至 13:00 模拟降温。拖动滑块，观察供水调整后室温何时变化。','Simulated drop runs from 09:00 to 13:00. Scrub to see when indoor temperature responds.')+'</p>'+
 '<div class="axis"><input type="range" min="0" max="96" step="1" data-key="time" aria-label="'+t('选择寒潮推演时刻','Cold-snap simulation time')+'" aria-valuetext="'+clock(s.k)+'" id="seek" value="'+s.k+'" style="--progress:'+s.k/96*100+'%"><div class="ticks">'+
 [[0,'00:00'],[36,'09:00'],[52,'13:00'],[96,'24:00']].map(([k,label])=>btn('time'+k,label)).join('')+'</div></div>'+
 '<div class="simRead"><span>'+t('室外 ','Outdoor ')+'<b data-bind="out">'+f(a.out)+'</b> '+deg+'</span><span>'+t('二次供水 ','Supply ')+'<b data-bind="ts">'+f(a.ts)+'</b> '+deg+'</span><span>'+t('目标室温 ','Target ')+'<b data-bind="target">'+f(s.cfg.target)+'</b> '+deg+'</span><span>'+t('平均室温 ','Avg. indoor ')+'<b data-bind="mean">'+f(a.mean)+'</b> '+deg+'</span></div>'+
 '<div class="simActions">'+btn('play',icon(s.playing?'pause':'play')+(s.playing?t('暂停推演','Pause'):s.k===96?t('重新推演','Replay'):t('开始推演','Play')),'primary')+
 '<select id="speed" aria-label="'+t('推演速度','Playback speed')+'">'+[1,2,4,8].map(k=>'<option value="'+k+'" '+(k===s.speed?'selected':'')+'>'+k+' ×</option>').join('')+'</select>'+btn('rewind',icon('orbit'),'secondary',t('回到 00:00','Reset to 00:00'))+'</div>'
}
function frame(){
 thermal()
 let a=at(),i=s.unit
 const map={third:f(a.zone[2]),aheadT:f(rec[s.k].want),aheadFlow:f(rec[s.k].plannedFlow),ts:f(a.ts),rt:f(a.returnT),total:f(a.total),out:f(a.out),mean:f(a.mean),target:f(s.cfg.target),zone:f(a.zone[i]),ret:f(a.ret[i]),flow:f(a.flow[i]),entry:f(a.entry[i]),need:f(a.demand,0)}
 document.querySelectorAll('[data-bind]').forEach(el=>el.textContent=map[el.dataset.bind])
 if($('clock')){$('clock').textContent=clock(s.k);$('seek').value=s.k;$('seek').setAttribute('aria-valuetext',clock(s.k));$('seek').style.setProperty('--progress',s.k/96*100+'%')}
 if(s.pane!=='history')document.querySelectorAll('.cursor').forEach(el=>el.setAttribute('transform','translate('+(38+s.k/96*261)+',0)'))
 if(s.view==='block'&&s.cut)view.set(s,a,false)
 else view.frame(a)
}
function update(reset=true,resetSide=reset){
 header();sceneHead();sidebar(resetSide);setView(reset)
}
function navigate(id){
 if(id==='sim'){
  if(!ops.tracking())return
  ops.plan.playing=false
  tour.stop()
  Object.assign(s,{pane:'sim',view:'city',cfg:defaults(),k:48,speed:1,playing:false,unit:2,layer:'温度',river:false,cut:false,pipeFocus:'all',weather:false})
  calculate();showInfo(true);view.showLabels();update(true);view.centerBuilding(ops.chosen);return
 }
 const map={city:['city','overview'],arch:['city','arch'],uses:['city','uses'],source:['city','source'],station:['station','plant'],block:['block','block'],room:['room','room'],agent:['city','agent'],prediction:['city','prediction'],history:['station','history'],results:['city','results'],balance:['block','balance']}
 if(!map[id])return
 exitWeather()
 ;[s.view,s.pane]=map[id]
 s.river=false
 s.playing=false
 if(s.view!=='block')s.cut=false
 s.layer=id==='balance'?'温度':id==='source'?'管网':'实景'
 s.pipeFocus=id==='source'?'primary':'all'
 if(id==='arch')s.arch=0
 if(id==='block'||id==='balance')s.cut=id==='balance'
 update(true)
}
function setPolicy(id){
 s.cfg.mode=id;calculate();sidebar(false);frame()
}
function answer(q){
 let a=at(),k=a.zone.indexOf(Math.min(...a.zone)),u=['一','二','三'],follow='block',reply
 if(/complaint|ticket|support|投诉|工单|客服/i.test(q)){
  reply=en?'The sample tickets link in reverse order to Units 3, 2, and 1. Current indoor temps: '+[2,1,0].map(j=>f(a.zone[j])+' °C').join(', ')+'. Unit 3 branch flow is '+f(a.flow[2])+' t/h with return temp '+f(a.ret[2])+' °C.':'示例工单按时间倒序关联到三、二、一单元。当前室温依次为 '+[2,1,0].map(j=>f(a.zone[j])+' ℃').join('、')+'。三单元支路流量 '+f(a.flow[2])+' t/h，回水温度 '+f(a.ret[2])+' ℃。'
  follow='loc2'
 }else if(/reference|error|forecast|predict|close|参考|误差|预测/i.test(q)){
  let d=series,ix=s.day
  reply=en?historyCircuit+' '+d.date[ix]+': daily avg. supply forecast '+f(d.pred[ix],2)+' °C vs. reference '+f(d.reference[ix],2)+' °C (abs. error '+f(Math.abs(d.reference[ix]-d.pred[ix]),2)+' °C). Both series are synthetic.':historyCircuit+' '+d.date[ix]+' 二次供温日均预测 '+f(d.pred[ix],2)+' ℃，参考 '+f(d.reference[ix],2)+' ℃，绝对误差 '+f(Math.abs(d.reference[ix]-d.pred[ix]),2)+' ℃。数据为算法生成的合成样本。'
  follow='history'
 }else if(/supply|return|loop|substation|station|供温|供水|回路流量|换热站/i.test(q)){
  reply=en?'Substation 01 secondary supply is '+f(a.ts)+' °C, return is '+f(a.returnT)+' °C, and loop flow is '+f(a.total)+' t/h.':'01 换热站二次供水 '+f(a.ts)+' ℃，回水 '+f(a.returnT)+' ℃，回路流量 '+f(a.total)+' t/h。'
  follow='station'
 }else if(/flow|branch|clog|resist|anomaly|流量|支路|异常|阻力/i.test(q)){
  reply=en?'Unit 3 simulated flow is '+f(a.flow[2])+' t/h with return temp '+f(a.ret[2])+' °C. '+(s.cfg.fault==='clog'?'A branch restriction is active; compare with the other units to see the temperature impact.':'Branch flow depends on total supply, pipe distance, and branch resistance.'):'三单元模拟流量 '+f(a.flow[2])+' t/h，回水温度 '+f(a.ret[2])+' ℃。'+(s.cfg.fault==='clog'?'目前模拟了支路阻力增大，可以对照其他支路流量，观察室温变化。':'各支路的流量与总供水量、输送距离和支路阻力有关。')
  follow='loc2'
 }else if(/temp|cold|warm|hot|lowest|unit|温|冷|热|单元/i.test(q)){
  reply=en?units[k]+' is coldest at '+f(a.zone[k],2)+' °C (target '+f(s.cfg.target)+' °C). Return temp is '+f(a.ret[k])+' °C; check its branch flow next.':'当前最低为'+u[k]+'单元，室温 '+f(a.zone[k],2)+' ℃，目标 '+f(s.cfg.target)+' ℃。该支路回水 '+f(a.ret[k])+' ℃，可继续核查流量。'
  follow='loc'+k
 }else{reply=t('离线版可核查室温、支路流量、投诉、供温和供温误差。请从常用任务中选择。','Offline mode answers questions about indoor temps, branch flow, complaints, supply temp, and forecast error. Try a quick check below.');follow=''}
 s.question=q;s.answer=clock(s.k)+' · '+reply;s.follow=follow
 if(follow.startsWith('loc')){s.unit=+follow.at(-1);s.view='block';s.cut=true;s.layer='温度';sceneHead();setView(true)}
 sidebar()
}
function immersive(enabled){
 if(enabled&&s.playing){s.playing=false;simulation()}
 document.body.classList.toggle('immersive',enabled)
 $('immersive').setAttribute('aria-pressed',String(enabled))
 $('immersive').textContent=enabled?t('退出沉浸','Exit immersive'):t('沉浸观看','Immersive view')
}
function openOps(focus=false,top=true){
 exitWeather()
 if(tour.active||tour.phase==='done')tour.stop()
 ops.cut=false
 const changed=s.view!=='city'||s.layer!=='温度'||s.pane!=='ops'
 Object.assign(s,{pane:'ops',view:'city',playing:false,layer:'温度',river:false,cut:false,pipeFocus:'all'})
 immersive(false);showInfo(true);visitData=null
 header();sceneHead();sidebar(top)
 if(changed){view.showLabels();setView(true)}
 else view.invalidate()
 if(focus&&ops.chosen>=0)view.centerBuilding(ops.chosen)
 else if(focus)view.reset()
}
function operatorAction(id){
 if(tracking()&&s.view==='city'&&(id.startsWith('layer')||id.startsWith('net'))){
  if(id.startsWith('layer')){
   s.layer=id.slice(5)
   s.pipeFocus='all'
  }else s.pipeFocus=id.slice(3)
  sceneHead();setView(false);return true
 }
 if(id==='opsCut'&&tracking()){
  if(s.cut){openOps(true);return true}
  ops.cut=true
  Object.assign(s,{view:'block',cut:true,unit:2,layer:'温度'})
  showInfo(true);view.showLabels();update(true,false)
  return true
 }
 if(s.pane==='ops'&&s.cut){
  if(/^(room|unit)[012]$/.test(id)){
   const i=+id.at(-1),a=s.thermal.rows[ops.chosen].a
   immersive(false);showInfo(true)
   const el=$('panel').querySelector('[data-trim="'+i+'"]')
   el?.focus?.();el?.scrollIntoView?.({block:'nearest'})
   notice(units[i]+' · '+f(a.zone[i])+' '+deg+' · '+f(a.flow[i])+' t/h')
   return true
  }
  if(id==='station'){openOps(true);return true}
 }
 const chosen=/^home(\d+)$/.exec(id)
 if(chosen){
  const i=+chosen[1]
  if(s.pane==='sim'){
   const r=s.thermal.rows[i]
   s.playing=false;simulation();view.centerBuilding(i)
   dialog(buildingName(i)+' · '+clock(s.k),stats(r.a.zone.map((v,j)=>[units[j],f(v),deg]),'trio')+'<p>'+t('当前为寒潮情景对照，调控对象仍为'+buildingName(ops.chosen)+'。','Viewing the cold-snap comparison. Active target remains '+buildingName(ops.chosen)+'.')+'</p>'+btn('close',t('返回情景对照','Back to comparison'),'primary opsGo'))
  }else if(tracking()&&ops.page==='detail'&&i===ops.chosen){
   immersive(false);showInfo(true);view.centerBuilding(i)
  }else{
   if(s.pane!=='ops')ops.future=false
   ops.pick(i);openOps(true)
  }
 }else if(id==='ops'||id==='opsList'||/^site[012]$/.test(id)){
  if(id!=='opsList'){ops.future=false;ops.station=id==='ops'?-1:+id.at(-1);ops.filter='warn'}
  ops.leave();ops.page='list';openOps(true)
 }else if(id==='opsNow'||id==='opsFuture'){ops.future=id==='opsFuture';openOps(false,false)}
 else if(/^filter(warn|all|[012])$/.test(id)){
  const type=id.slice(6)
  if(s.pane!=='ops'){ops.station=-1;ops.future=s.pane==='results';ops.page='list';ops.leave()}
  ops.filter=type.length===1?+type:type
  openOps(false,false)
 }else if(id==='opsHelp')dialog(t('室温与调控模拟规则','Temperature & control simulation rules'),helpOps)
 else if(id==='opsLog'){ops.page='log';ops.leave();ops.future=false;openOps(true)}
 else if(id==='suggest'||id==='revertDraft'){
  const i=ops.chosen
  ops.edit(id==='suggest'?recommend(i,ops.trims[i]):ops.trims[i])
  refreshPlan(true)
  if(id==='suggest'&&!ops.changed())notice(t('当前设定已接近目标，建议维持设定。','Already near target; no trim suggested.'))
 }else if(id==='runPlan'||id==='replayPlan'){
  startPlan()
 }else if(id==='planPlay'&&tracking()){
  const p=ops.plan
  if(p.playing)p.playing=false
  else if(!p.started||p.k===later){startPlan();return true}
  else {p.playing=true;nextStep=0}
  refreshPlan()
 }else if(id==='planEnd'&&tracking()){
  ops.seek(later);refreshPlan()
 }else if((id==='planBefore'||id==='planAfter')&&tracking()){
  const p=ops.plan
  p.playing=false;p.side=id==='planBefore'?'before':'after'
  ops.seek(p.k);refreshPlan()
 }else if(id==='resumePlan'&&s.pane==='sim'){
  exitWeather()
  if(ops.cut){
   Object.assign(s,{pane:'ops',view:'block',cut:true,unit:2,layer:'温度'})
   showInfo(true);view.showLabels();update(true)
  }else openOps(true)
 }else if(id==='reviewPlan'||id==='undoPlan'){
  if(id==='reviewPlan')showPlanLayer()
  const e=ops.prepare(id==='undoPlan')
  if(e)dialog(id==='undoPlan'?t('撤销最近一次调节','Undo last change'):t('核对调控效果','Review simulated change'),reviewHTML(e))
 }else if(id==='confirmPlan'){
  if(ops.confirm()){
   if(s.pane==='ops'&&s.highlight===ops.chosen){showPlanLayer();sidebar();refreshPlan()}
   else openOps(true)
  }
 }else if(id==='comparePlan'){
  ops.plan.side='after'
  ops.seek(ops.plan.k===now?later:now);refreshPlan()
 }
 else if(id==='resetOps')dialog(t('恢复初始方案','Reset to baseline'),'<p>'+t('将清空本浏览器保存的本地模拟记录，恢复 23 栋楼初始设定。','Clears the local simulation log in this browser and resets all 23 buildings.')+'</p><div class="routeButtons">'+btn('close',t('取消','Cancel'),'secondary')+btn('confirmReset',t('清空并恢复','Clear and reset'),'primary')+'</div>')
 else if(id==='confirmReset'){ops.reset();openOps(true)}
 else return false
 return true
}
function act(id){
 if(!id)return
 if(tracking()&&ops.plan.playing&&['opsHelp','help','more','guide','opsLog','undoPlan','sim'].includes(id)){ops.plan.playing=false;readings();thermal()}
 if(tour.handle(id))return
 if(id==='toggleLang'){setLang(en?'zh':'en');return}
 if(id==='panelToggle'){showInfo(collapsed);return}
 if(!['fullscreen','immersive','labels','close'].includes(id)){
  const inspection=['in','out','spin','reset'].includes(id)
  tour.interrupt(!inspection)
  if(!inspection){
   if(visitData){visitData=null;$('panel').querySelector('.evidence')?.remove()}
   exploring=true
  }
  if(['sim','agent','history','results','prediction','balance','arch','uses','source'].includes(id)||/^unit[012]$/.test(id))showInfo(true)
 }
 if($('dialog').open)$('dialog').close()
 if(id==='close'){ops.review=null;return}
 if(operatorAction(id))return
 if(id==='layer温度'&&s.view==='city'&&s.pane!=='sim'){
  if(s.pane==='ops'){showInfo(true);return}
  return operatorAction('ops')
 }
 if((id.startsWith('layer')||id.startsWith('net'))&&s.pane==='ops'){
  s.pane='overview';header();sidebar();view.reset()
 }
 if(id==='immersive'){immersive(!document.body.classList.contains('immersive'));return}
 if(['sim','agent','source','uses','results','history','arch','prediction','balance'].includes(id)||/^unit[012]$/.test(id))immersive(false)
 if(id==='fullscreen'){
  try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice(t('当前容器不允许全屏，请在浏览器新窗口打开。','Fullscreen is blocked here. Open in a new browser window.')))}catch{notice(t('当前环境不支持全屏。','Fullscreen is not supported in this environment.'))}return
 }
 if(id==='labels'){const on=view.toggle();document.querySelector('[data-go=labels]').classList.toggle('on',!on);return}
 if(id==='spin'){view.rotate(Math.PI/4);return}
 if(id==='reset'){view.reset();return}
 if(id==='in'||id==='out'){view.zoom(id==='in'?1.2:1/1.2);return}
 if(id==='more')return dialog(t('功能与资料','More tools & info'),(en?[['tourMenu','Tour stops','Jump to any chapter'],['restartTour','Start tour from beginning','Auto-follow the heating route'],['arch','System architecture','Data sources & model'],['prediction','Heat demand forecast','Simulated load'],['history','Synthetic supply sample','Periodic curves'],['balance','Unit heat balance','Indoor temp & flow spread'],['results','Simulation summary','District forecast'],['help','Help & data notes','Controls & limits']]:[['tourMenu','场景导览目录','选择路线起点'],['restartTour','从头出发','自动沿供热路线参观'],['arch','智慧供热架构','数据来源与模型'],['prediction','热量需求预测','模拟负荷'],['history','供温样本','合成曲线'],['balance','调控效果','室温与管网平衡'],['results','模拟汇总','片区预测'],['help','操作与数据说明','使用帮助']]).map(x=>row(...x)).join(''))
 if(id==='help')return dialog(t('操作与数据说明','Help & data notes'),en?'<h3>Guided tour</h3><p>Click “Start tour” in the header to follow the full route, or open the stop directory under “More”. Drag, scroll, or click a model to take control; click “Resume” to continue. Space pauses/resumes, arrow keys step between stops, and Esc ends the tour.</p><h3>3D controls</h3><p>Drag to orbit, scroll to zoom, right-drag or Shift-drag to pan. Click models or labels to inspect, and use the breadcrumb at top-left to go back. Toggle the info panel at top-right or enter Immersive view at bottom-left.</p><h3>Pipe network</h3><p>Orange is supply, blue is return. Switch between primary and secondary loops in the district or substation views, and open Unit cutaway in the block view.</p><h3>Operations</h3><p>Select an alert building from the list or heat map. Run the suggested trim or adjust unit sliders manually, scrub the timeline, and toggle between Current and Proposed plans. At 20:00 you can review and confirm (simulated), then undo from the change log. Local simulation only.</p><h3>Cold-snap scenario</h3><p>Expand the 24-hour comparison from any building detail panel (15-minute steps). Outdoor temperature drops from 09:00 to 13:00 with lagged indoor response.</p><h3>Data limits</h3><p>All buildings, pipes, and curves are fictional or synthetic and generated locally in your browser.</p>'+row('method','Simplified physics model'):'<h3>场景导览</h3><p>右上角「开始导览」自动走完全程，也可从「更多」中打开点位目录。导览与自由操作共用当前场景。拖动、滚轮或点选模型即可接手，选择「继续导览」回到原进度。点讲解卡上的箭头可收起文字，点 × 结束导览。空格暂停或继续，方向键切换点位，Esc 结束导览。</p><h3>操作三维场景</h3><p>左键拖动旋转，滚轮缩放，按住右键或 Shift 拖动平移。可点选模型或标注，左上角路径返回上一级。右上角收起信息后画面扩展到窗口宽度。左下角可进入沉浸观看。</p><h3>全息管网</h3><p>橙色为供水，蓝色为回水。片区可分别查看一次网和二次网。换热站可切换全息管网，小区可查看单元剖面。</p><h3>运行管控</h3><p>从告警列表或温度地图选楼。点击「按建议仿真推演」，也可先改支路流量。拖动时间轴、切换原方案与拟用方案，观察地图和单元剖面。到 20:00 后核对效果并确认模拟下发。可在记录中撤销。仅用于本地模拟。</p><h3>寒潮情景</h3><p>楼栋面板下方可展开 24 小时情景对照，每步代表模拟的 15 分钟。设定的降温过程从 09:00 持续到 13:00，室温变化有滞后。供温样本按虚拟日编号。</p><h3>数据边界</h3><p>楼栋与管线属于示范片区，操作不连接生产控制系统。所有曲线均由本地算法生成。</p>'+row('method','推演模型说明'))
 if(id==='method')return dialog(t('简化物理模型','Simplified physics model'),en?'<p>Runs in 15-minute steps over 24 hours. Outdoor weather drives heat loss; branch resistance and control policy set flow across the three units. Pump power scales with the cube of relative flow.</p><p>Supply water reaches each unit after a flow-dependent delay. Heat transfer is computed from flow and supply-return difference, then building thermal mass and envelope loss update indoor temperature.</p><p>Pre-heat control looks 3 hours ahead using weather and mean indoor deviation within supply, flow, and ramp limits. Switching strategies replays from the same initial state. For trend comparison only, not real dispatch.</p>':'<p>每 15 分钟计算一次，连续 24 小时。室外天气影响建筑散热，各支路阻力及调节策略共同决定三个单元的流量分配。循环用电按基准流量变化比例的三次方估算。</p><p>供水经过随流量变化的延迟到达单元。模型按流量和换热温差估算供热功率，再用建筑热容量与围护散热更新室温。</p><p>提前调节采用未来 3 小时天气与平均室温偏差，结合供温、流量边界和变化步长。切换方案从同一初始状态重算。结果仅供趋势比较，不用于现场调度。</p>')
 if(id==='play'&&s.pane==='sim'){if(s.k===96)s.k=0;s.playing=!s.playing;simulation();frame();return}
 if(id==='rewind'||id.startsWith('time')){s.k=id==='rewind'?0:+id.slice(4);s.playing=false;simulation();frame();return}
 if(id.startsWith('net')||id.startsWith('path')){
  s.pipeFocus=id.slice(id.startsWith('net')?3:4)
  s.layer='管网';sceneHead();setView(false)
  if(s.pane==='plant')sidebar(false)
  return
 }
 if(id.startsWith('layer')){const thermalSwitch=(s.layer==='温度')!==(id==='layer温度');let cleared=s.view==='block'&&s.cut;if(cleared)s.cut=false;s.layer=id.slice(5);if(s.layer==='管网')s.pipeFocus='all';sceneHead();setView(cleared||thermalSwitch);if(s.pane==='plant')sidebar(false);return}
 if(id==='cut'||id==='uncut'){const change=s.cut!==(id==='cut');s.cut=id==='cut';s.layer=s.cut?'温度':'实景';sceneHead();setView(change);return}
 if(id==='station2'||id==='station3'){
  return dialog(id==='station2'?t('02 换热站','Substation 02'):t('03 换热站','Substation 03'),'<p>'+t('片区辅助站点，采用外观模型。','Secondary substation (exterior model only). ')+(id==='station2'?t('主要展示多站一次网分支和商业用热关系。','Illustrates primary-loop branching across substations and commercial demand.'):t('主要展示远端住宅的二次网连接关系。','Illustrates secondary-loop connections to remote residential buildings.'))+'</p>'+row(id==='station2'?'site1':'site2',t('查看本站楼栋告警','View building alerts at this station'))+row('layer管网',t('查看管网走向','View pipe network')))
 }
 if(/^room\d/.test(id)||/^loc\d/.test(id)){s.unit=+id.at(-1);navigate('room');return}
 if(/^unit[012]$/.test(id)){
  s.unit=+id.at(-1)
  if(s.view==='block'&&s.pane!=='sim'){s.pane='block';header()}
  if(s.view==='room'){s.pane='room';s.playing=false;header()}
  sidebar(false);setView(false);return
 }
 if(/^arch\d/.test(id)){s.arch=+id.at(-1);sidebar(false);return}
 if(['base','manual','auto'].includes(id)){setPolicy(id);return}
 if(id==='fault'||id==='resetModel'){
  if(id==='resetModel')return navigate('sim')
  s.cfg.fault=s.cfg.fault==='ok'?'clog':'ok'
  calculate();update(false);return
 }
 if(id==='reveal'||id==='prevDay'||id==='nextDay'){
  if(id==='reveal')s.reveal=!s.reveal
  else s.day=clip(s.day+(id==='nextDay'?1:-1),0,sampleCount-1)
  sidebar(false);return
 }
 if(id.startsWith('ask'))return answer(prompts[+id.at(-1)])
 if(id==='clear'){s.question=s.answer=s.follow='';sidebar();return}
 navigate(id)
}
$('dialog').addEventListener('cancel',()=>{ops.review=null})
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-go]')?.dataset.go
 if(!id){if(e.target===$('dialog')){ops.review=null;$('dialog').close()}return}
 act(id)
})
document.addEventListener('input',e=>{
 const el=e.target,{key,unit}=el.dataset
 if(el.dataset.trim!==undefined&&s.pane==='ops'&&ops.page==='detail'){
  const i=+el.dataset.trim,v=+el.value
  if(ops.set(i,v))refreshPlan(true)
  return
 }
 if(key==='planSeek'&&tracking()){ops.seek(+el.value);refreshPlan();return}
 if(!key)return
 tour.interrupt(true)
 if(visitData){visitData=null;$('panel').querySelector('.evidence')?.remove()}
 exploring=true
 const v=+el.value
 if(key==='time'){
  if(s.playing){s.playing=false;$('time').querySelector('[data-go=play]').innerHTML=icon('play')+t('开始推演','Play')}
  s.k=v;frame();return
 }
 if(key==='day'){
  s.day=v
  const old=$('panel').querySelector('[data-key="day"]')
  let tmp=document.createElement('div');tmp.innerHTML=panel(s,cur,base,rec)
  let next=tmp.querySelector('[data-key="day"]')
  while(old.previousElementSibling)old.previousElementSibling.remove()
  for(let c of [...tmp.children]){if(c===next)break;old.before(c)}
  return
 }
 $('val-'+key).textContent=v+' '+unit
 s.cfg[key]=v;calculate();$('comparison').innerHTML=comparison(s,cur,base,rec);frame()
})
document.addEventListener('change',e=>{if(e.target.id==='speed')s.speed=+e.target.value;if(e.target.id==='siteFilter'){ops.station=+e.target.value;openOps(false,false)}})
document.addEventListener('toggle',e=>{if(e.target.id==='weather')s.weather=e.target.open},true)
document.addEventListener('submit',e=>{
 e.preventDefault()
 tour.interrupt(true);exploring=true;visitData=null
 if(e.target.id==='ask'){let q=$('q').value.trim();if(q)answer(q)}
})
function visit(b,p){
 exitWeather()
 const oldSignature=sceneKey
 const spec=sceneFor(b)
 // The same state is used by navigation, the inspector, scene picking and the camera.
 // Keep the operator's simulation controls independent of the route clock.
 Object.assign(s,spec)
 s.playing=false;s.arch=0
 s.pane=({city:'overview',source:'source',arch:'arch',prediction:'prediction',history:'history',
 station:'plant',block:b.scene==='city'?'overview':'block',balance:'balance',room:'room',agent:'agent',results:'results'})[b.dest]
 if(b.dest==='history'){s.day=sampleDay;s.reveal=true}
 if(b.dest==='agent'){
  s.question=prompts[0];s.answer=en?'Sample tickets reference Units 3, 2, and 1. Unit 3 indoor temp is '+f(at().zone[2])+' °C, return '+f(at().ret[2])+' °C, flow '+f(at().flow[2])+' t/h.':'示例工单涉及三、二、一单元。三单元室温 '+f(at().zone[2])+' ℃，回水 '+f(at().ret[2])+' ℃，支路流量 '+f(at().flow[2])+' t/h。';s.follow='loc2'
 }
 const rebuild=exploring||sceneSignature()!==oldSignature
 visitData=b
 if(b.type===simType){
  const a=at()
  const numbers=[t('三单元室温','Unit 3 temp'),f(a.zone[2])+' '+deg,t('目标 ','Target ')+f(s.cfg.target)+' '+deg]
  visitData={...b,numbers}
 }
 exploring=false
 header();sceneHead();sidebar()
 if(rebuild)setView(true)
 if(b.i+1<trip.length){view.warm(trip[b.i+1].from);view.warm(trip[b.i+1].to)}
}
document.addEventListener('keydown',e=>{
 if($('dialog').open)return
 if(e.key==='Escape'){
  if(document.body.classList.contains('immersive'))immersive(false)
  else tour.stop()
  return
 }
 if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return
 if(e.key===' '){
  e.preventDefault()
  if(tracking()&&(ops.changed()||ops.plan.applied))act('planPlay')
  else if(s.pane==='sim'&&!collapsed)act('play')
  else if(tour.active)act('toggleTour')
 }
 if(tour.active&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();act(e.key==='ArrowLeft'?'prevStop':'nextStop')
 }
})
$('tools').innerHTML=tools
const tour=createTour(view,visit,dialog,()=>{
 visitData=null
 $('panel').querySelector('.evidence')?.remove()
})
showInfo((window.innerWidth||1280)>920)
navigate('city')
let t0=0,t1=-Infinity
function animate(ts){
 if(!document.hidden&&ts-t1>=(view.active?30:75)){
  tour.tick(ts)
  if(tracking()&&ops.plan.playing&&!$('dialog').open){
   if(!nextStep)nextStep=ts+400
   if(ts>=nextStep){
    nextStep=ts+400
    ops.seek(ops.plan.k+1,true)
    refreshPlan()
    if(!ops.plan.playing&&collapsed)notice(t('推演已结束，展开信息核对结果。','Simulation complete. Open the panel to review results.'))
   }
  }
  if(s.playing&&s.pane==='sim'&&ts-t0>=500/s.speed){
   t0=ts;s.k=Math.min(s.k+1,96);frame()
   if(s.k===96){s.playing=false;simulation()}
  }
  view.tick(ts);t1=ts
 }
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
