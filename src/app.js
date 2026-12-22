import {createOps,recommend,experiment,matches,buildingName,now,later,hues,unitRun} from './dispatch.js'
import {floorCount} from './city.js'
import {trial,runButton,planTitle,planBar,matrix,instant,keyHTML,reviewHTML,helpOps} from './operator.js'
import {historyCircuit,series,sampleDay,sampleCount} from './samples.js'
import {createTour} from './tour.js'
import {trip,sceneFor} from './trip.js'
import {renderView} from './renderer.js'
import {defaults,forecast,clip,f} from './model.js'
import {icon,btn,tools,navs,names,stat,stats,group,head,row,segment,prompts,clock,panel,comparison} from './ui.js'
const $=id=>document.getElementById(id)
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
  $('planTemp').textContent=f(r.value)+' ℃'
  $('planTemp').style.setProperty('--tone',hues[r.kind])
  $('planTime').textContent=clock(p.k)
  $('planSeek').value=p.k
  $('planSeek').setAttribute('aria-valuetext',clock(p.k))
  $('planSeek').style.setProperty('--progress',100*(p.k-now)/(later-now)+'%')
  const play=key.querySelector('[data-go="planPlay"]')
  play.innerHTML=icon(p.playing?'pause':'play')
  play.title=p.playing?'暂停推演':p.k===later?'重新推演':'继续推演'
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
 if(cmp)cmp.textContent=p.k===now?'查看 20:00 预测':'查看 16:00 当前'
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
 if(!ops.start()){notice('当前设定已接近目标。可手动调整流量后推演。');return}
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
 b.innerHTML=icon('panel')+(show?'收起信息':'展开信息')
 b.title=show?'收起信息面板，展开三维场景':'展开信息面板'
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
 const d=$('dialog');d.innerHTML='<div class="spread"><h2>'+title+'</h2>'+btn('close',icon('close'),'','关闭')+'</div>'+body
 if(!d.open)d.showModal()
}
function header(){
 let nav=s.pane==='ops'||s.pane==='sim'?'ops':s.pane==='agent'?s.pane:['results','balance','history','prediction','arch'].includes(s.pane)?'more':s.view==='room'?'block':s.view
 $('panelName').textContent=s.pane==='ops'||s.pane==='sim'?'运行管控':'场景信息'
 $('nav').innerHTML=navs.map(([k,t,i])=>btn(k,icon(i)+t,k===nav?'on':'')).join('')
 $('fs').innerHTML=icon('fs')
}
function sceneHead(){
 thermal()
 if(s.pane==='ops'&&s.cut){
  $('crumbs').innerHTML=btn('opsCut','温度地图')+icon('next')+'<b>'+buildingName(ops.chosen)+' · '+floorCount(ops.chosen)+' 层 · <span id="cutTime"></span></b>'
  $('modes').innerHTML=btn('opsCut','返回温度地图','secondary')
  $('focus').innerHTML=''
  $('legend').innerHTML='<span>按单元查看模拟室温与流量</span>'
  $('stage').classList.remove('blueprint')
  return
 }
 const v=s.view,items=v==='city'?[]:v==='room'?['city','block']:['city']
 $('crumbs').innerHTML=items.map(x=>btn(x,names[x])+icon('next')).join('')+'<b>'+(tracking()?buildingName(ops.chosen)+' · 室温管控':names[v])+'</b>'
 $('modes').innerHTML=v==='city'?segment([['layer实景','写实街区'],['layer管网','全息管网'],['layer温度','温度分布']],'layer'+s.layer):
 v==='block'?segment([['uncut','小区实景'],['layer管网','全息管网'],['cut','单元剖面']],s.cut?'cut':s.layer==='管网'?'layer管网':'uncut'):
 v==='station'?segment([['layer实景','站点实景'],['layer管网','全息管网']],'layer'+s.layer):''
 const legend=(c,t)=>'<span><i style="--c:'+c+'"></i>'+t+'</span>'
 const xray=s.layer==='管网'
 $('stage').classList.toggle('blueprint',xray)
 const networks=(v==='city'||v==='station')&&xray?segment([['netall','全网'],['netprimary','一次网'],['netsecondary','二次网']],'net'+s.pipeFocus):''
 $('focus').innerHTML=networks
 $('legend').innerHTML=(v==='block'&&s.cut?legend('#2488ff','偏冷')+legend('#14c79f','接近目标')+legend('#ff7939','偏热'):xray?legend('#ff883e','供水')+legend('#22deff','回水'):'')+'<span class="instructions">拖动旋转　滚轮缩放　右键平移</span>'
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
 $('time').innerHTML='<div class="spread"><strong>24 小时推演</strong><b id="clock">'+clock(s.k)+'</b></div>'+
 '<p>09:00 至 13:00 模拟降温。拖动滑块，观察供水调整后室温何时变化。</p>'+
 '<div class="axis"><input type="range" min="0" max="96" step="1" data-key="time" aria-label="选择寒潮推演时刻" aria-valuetext="'+clock(s.k)+'" id="seek" value="'+s.k+'" style="--progress:'+s.k/96*100+'%"><div class="ticks">'+
 [[0,'00:00'],[36,'09:00'],[52,'13:00'],[96,'24:00']].map(([k,label])=>btn('time'+k,label)).join('')+'</div></div>'+
 '<div class="simRead"><span>室外 <b data-bind="out">'+f(a.out)+'</b> ℃</span><span>二次供水 <b data-bind="ts">'+f(a.ts)+'</b> ℃</span><span>目标室温 <b data-bind="target">'+f(s.cfg.target)+'</b> ℃</span><span>平均室温 <b data-bind="mean">'+f(a.mean)+'</b> ℃</span></div>'+
 '<div class="simActions">'+btn('play',icon(s.playing?'pause':'play')+(s.playing?'暂停推演':s.k===96?'重新推演':'开始推演'),'primary')+
 '<select id="speed" aria-label="推演速度">'+[1,2,4,8].map(k=>'<option value="'+k+'" '+(k===s.speed?'selected':'')+'>'+k+' ×</option>').join('')+'</select>'+btn('rewind',icon('orbit'),'secondary','回到 00:00')+'</div>'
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
 if(/投诉|工单|客服/.test(q)){
  reply='示例工单按时间倒序关联到三、二、一单元。当前室温依次为 '+[2,1,0].map(j=>f(a.zone[j])+' ℃').join('、')+'。三单元支路流量 '+f(a.flow[2])+' t/h，回水温度 '+f(a.ret[2])+' ℃。'
  follow='loc2'
 }else if(/参考|误差|预测/.test(q)){
  let d=series,t=s.day
  reply=historyCircuit+' '+d.date[t]+' 二次供温日均预测 '+f(d.pred[t],2)+' ℃，参考 '+f(d.reference[t],2)+' ℃，绝对误差 '+f(Math.abs(d.reference[t]-d.pred[t]),2)+' ℃。数据为算法生成的合成样本。'
  follow='history'
 }else if(/供温|供水|回路流量|换热站/.test(q)){
  reply='01 换热站二次供水 '+f(a.ts)+' ℃，回水 '+f(a.returnT)+' ℃，回路流量 '+f(a.total)+' t/h。'
  follow='station'
 }else if(/流量|支路|异常|阻力/.test(q)){
  reply='三单元模拟流量 '+f(a.flow[2])+' t/h，回水温度 '+f(a.ret[2])+' ℃。'+(s.cfg.fault==='clog'?'目前模拟了支路阻力增大，可以对照其他支路流量，观察室温变化。':'各支路的流量与总供水量、输送距离和支路阻力有关。')
  follow='loc2'
 }else if(/温|冷|热|单元/.test(q)){
  reply='当前最低为'+u[k]+'单元，室温 '+f(a.zone[k],2)+' ℃，目标 '+f(s.cfg.target)+' ℃。该支路回水 '+f(a.ret[k])+' ℃，可继续核查流量。'
  follow='loc'+k
 }else{reply='离线版可核查室温、支路流量、投诉、供温和供温误差。请从常用任务中选择。';follow=''}
 s.question=q;s.answer=clock(s.k)+' · '+reply;s.follow=follow
 if(follow.startsWith('loc')){s.unit=+follow.at(-1);s.view='block';s.cut=true;s.layer='温度';sceneHead();setView(true)}
 sidebar()
}
function immersive(enabled){
 if(enabled&&s.playing){s.playing=false;simulation()}
 document.body.classList.toggle('immersive',enabled)
 $('immersive').setAttribute('aria-pressed',String(enabled))
 $('immersive').textContent=enabled?'退出沉浸':'沉浸观看'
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
   notice(['一','二','三'][i]+'单元　'+f(a.zone[i])+' ℃　'+f(a.flow[i])+' t/h')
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
   dialog(buildingName(i)+' · '+clock(s.k),stats(r.a.zone.map((v,j)=>[['一','二','三'][j]+'单元',f(v),'℃']),'trio')+'<p>当前为寒潮情景对照，调控对象仍为'+buildingName(ops.chosen)+'。</p>'+btn('close','返回情景对照','primary opsGo'))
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
 }else if(id==='opsHelp')dialog('室温与调控模拟规则',helpOps)
 else if(id==='opsLog'){ops.page='log';ops.leave();ops.future=false;openOps(true)}
 else if(id==='suggest'||id==='revertDraft'){
  const i=ops.chosen
  ops.edit(id==='suggest'?recommend(i,ops.trims[i]):ops.trims[i])
  refreshPlan(true)
  if(id==='suggest'&&!ops.changed())notice('当前设定已接近目标，建议维持设定。')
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
  if(e)dialog(id==='undoPlan'?'撤销最近一次调节':'核对调控效果',reviewHTML(e))
 }else if(id==='confirmPlan'){
  if(ops.confirm()){
   if(s.pane==='ops'&&s.highlight===ops.chosen){showPlanLayer();sidebar();refreshPlan()}
   else openOps(true)
  }
 }else if(id==='comparePlan'){
  ops.plan.side='after'
  ops.seek(ops.plan.k===now?later:now);refreshPlan()
 }
 else if(id==='resetOps')dialog('恢复初始方案','<p>将清空本浏览器保存的本地模拟记录，恢复 23 栋楼初始设定。</p><div class="routeButtons">'+btn('close','取消','secondary')+btn('confirmReset','清空并恢复','primary')+'</div>')
 else if(id==='confirmReset'){ops.reset();openOps(true)}
 else return false
 return true
}
function act(id){
 if(!id)return
 if(tracking()&&ops.plan.playing&&['opsHelp','help','more','guide','opsLog','undoPlan','sim'].includes(id)){ops.plan.playing=false;readings();thermal()}
 if(tour.handle(id))return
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
  try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice('当前容器不允许全屏，请在浏览器新窗口打开。'))}catch{notice('当前环境不支持全屏。')}return
 }
 if(id==='labels'){const on=view.toggle();document.querySelector('[data-go=labels]').classList.toggle('on',!on);return}
 if(id==='spin'){view.rotate(Math.PI/4);return}
 if(id==='reset'){view.reset();return}
 if(id==='in'||id==='out'){view.zoom(id==='in'?1.2:1/1.2);return}
 if(id==='more')return dialog('功能与资料',[['tourMenu','场景导览目录','选择路线起点'],['restartTour','从头出发','自动沿供热路线参观'],['arch','智慧供热架构','数据来源与模型'],['prediction','热量需求预测','模拟负荷'],['history','供温样本','合成曲线'],['balance','调控效果','室温与管网平衡'],['results','模拟汇总','片区预测'],['help','操作与数据说明','使用帮助']].map(x=>row(...x)).join(''))
 if(id==='help')return dialog('操作与数据说明','<h3>场景导览</h3><p>右上角「开始导览」自动走完全程，也可从「更多」中打开点位目录。导览与自由操作共用当前场景。拖动、滚轮或点选模型即可接手，选择「继续导览」回到原进度。点讲解卡上的箭头可收起文字，点 × 结束导览。空格暂停或继续，方向键切换点位，Esc 结束导览。</p><h3>操作三维场景</h3><p>左键拖动旋转，滚轮缩放，按住右键或 Shift 拖动平移。可点选模型或标注，左上角路径返回上一级。右上角收起信息后画面扩展到窗口宽度。左下角可进入沉浸观看。</p><h3>全息管网</h3><p>橙色为供水，蓝色为回水。片区可分别查看一次网和二次网。换热站可切换全息管网，小区可查看单元剖面。</p><h3>运行管控</h3><p>从告警列表或温度地图选楼。点击「按建议仿真推演」，也可先改支路流量。拖动时间轴、切换原方案与拟用方案，观察地图和单元剖面。到 20:00 后核对效果并确认模拟下发。可在记录中撤销。仅用于本地模拟。</p><h3>寒潮情景</h3><p>楼栋面板下方可展开 24 小时情景对照，每步代表模拟的 15 分钟。设定的降温过程从 09:00 持续到 13:00，室温变化有滞后。供温样本按虚拟日编号。</p><h3>数据边界</h3><p>楼栋与管线属于示范片区，操作不连接生产控制系统。所有曲线均由本地算法生成。</p>'+row('method','推演模型说明'))
 if(id==='method')return dialog('简化物理模型','<p>每 15 分钟计算一次，连续 24 小时。室外天气影响建筑散热，各支路阻力及调节策略共同决定三个单元的流量分配。循环用电按基准流量变化比例的三次方估算。</p><p>供水经过随流量变化的延迟到达单元。模型按流量和换热温差估算供热功率，再用建筑热容量与围护散热更新室温。</p><p>提前调节采用未来 3 小时天气与平均室温偏差，结合供温、流量边界和变化步长。切换方案从同一初始状态重算。结果仅供趋势比较，不用于现场调度。</p>')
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
  return dialog(id==='station2'?'02 换热站':'03 换热站','<p>片区辅助站点，采用外观模型。'+(id==='station2'?'主要展示多站一次网分支和商业用热关系。':'主要展示远端住宅的二次网连接关系。')+'</p>'+row(id==='station2'?'site1':'site2','查看本站楼栋告警')+row('layer管网','查看管网走向'))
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
  if(s.playing){s.playing=false;$('time').querySelector('[data-go=play]').innerHTML=icon('play')+'开始推演'}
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
  s.question=prompts[0];s.answer='示例工单涉及三、二、一单元。三单元室温 '+f(at().zone[2])+' ℃，回水 '+f(at().ret[2])+' ℃，支路流量 '+f(at().flow[2])+' t/h。';s.follow='loc2'
 }
 const rebuild=exploring||sceneSignature()!==oldSignature
 visitData=b
 if(b.type==='模拟工况'){
  const a=at()
  const numbers=['三单元室温',f(a.zone[2])+' ℃','目标 '+f(s.cfg.target)+' ℃']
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
function animate(t){
 if(!document.hidden&&t-t1>=(view.active?30:75)){
  tour.tick(t)
  if(tracking()&&ops.plan.playing&&!$('dialog').open){
   if(!nextStep)nextStep=t+400
   if(t>=nextStep){
    nextStep=t+400
    ops.seek(ops.plan.k+1,true)
    refreshPlan()
    if(!ops.plan.playing&&collapsed)notice('推演已结束，展开信息核对结果。')
   }
  }
  if(s.playing&&s.pane==='sim'&&t-t0>=500/s.speed){
   t0=t;s.k=Math.min(s.k+1,96);frame()
   if(s.k===96){s.playing=false;simulation()}
  }
  view.tick(t);t1=t
 }
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
