import {topics,trip,clock,total,locationAt} from './trip.js'
import {icon,btn} from './ui.js'
const $=id=>document.getElementById(id)
const number=i=>String(i+1).padStart(2,'0')
// This controller owns only the itinerary and the clock. The normal app owns the
// world, camera, controls, picking, panel and simulation, including on a visit.
export function createTour(view,visit,menu,clearVisit){
 const card=$('wayfinder'),speech=window.speechSynthesis
 let phase='off',idx=0,time=0,rate=1,last=null,enabled=false,speaker,utterance=null,away=false,compact=false
 const current=()=>trip[idx]
 const live=()=>phase==='moving'
 const stopSpeech=()=>{
  if(!utterance)return
  utterance=null;speech?.cancel()
 }
 function speak(b){
  stopSpeech()
  if(!enabled||!speaker||!live())return
  const u=new window.SpeechSynthesisUtterance(b.words.replace(/(\d),(?=\d{3})/g,'$1').replace(/(\d+(?:\.\d+)?)%/g,'百分之$1'))
  u.voice=speaker;u.lang=speaker.lang;u.rate=Math.min(2,rate*Math.max(1.08,b.words.length/(4.87*b.duration)))
  u.onend=u.onerror=()=>{if(utterance===u)utterance=null}
  utterance=u;speech.speak(u)
 }
 const detect=()=>{
  speaker=speech?.getVoices?.().find(v=>v.localService&&/^zh[-_](CN|Hans)/i.test(v.lang))
  if(!window.SpeechSynthesisUtterance)speaker=null
 }
 detect();speech?.addEventListener?.('voiceschanged',detect)
 function closeMenu(){if($('dialog').open)$('dialog').close()}
 function paint(){
  const b=current(),paused=phase==='paused',done=phase==='done'
  card.hidden=phase==='off'
  card.dataset.phase=phase
  $('tourBack').innerHTML=icon('route')+(live()||paused?'场景导览':'开始导览')+icon('down')
  $('tourBack').classList.toggle('active',live()||paused)
  if(card.hidden)return
  const title=done?'导览结束 · 回到供热片区':b.title
  const text=b.words
  const loc=done?'已走完 '+trip.length+' 个点位':number(b.chapter)+'　'+topics[b.chapter]+'　·　'+(idx+1)+' / '+trip.length
  const status=done?'已完成':paused?'已暂停':'跟随中'
  const primary=done?'重新导览':paused?'继续导览':'暂停导览'
  card.classList.toggle('away',away)
  card.classList.toggle('compact',compact&&!done)
  card.innerHTML='<div class="walkHead">'+btn('tourMenu',icon('route')+loc+icon('down'),'routeTitle','选择导览点位')+
   '<span class="walkState">'+status+'</span>'+(done?'':btn('collapseGuide',icon('down'),'foldWalk',compact?'展开讲解':'收起讲解'))+btn('stopTour',icon('close'),'exitWalk','结束导览')+'</div>'+
   '<h2 id="visitTitle">'+(away?'返回路线 · ':'')+title+'</h2>'+
   '<p id="visitText">'+text+'</p>'+
   '<div class="walkActions">'+btn('toggleTour',icon(live()?'pause':done?'orbit':'play')+primary,'walkPrimary')+
   (done?btn('results','查看模拟汇总'+icon('next'),'quiet'):
    '<div class="steps">'+btn('prevStop',icon('prev'),'','上一站')+btn('nextStop',icon('next'),'','下一站')+'</div>'+
    btn('pace',rate+'×','pace','导览速度')+(speaker?btn('voice',enabled?'关朗读':'朗读','quiet'):'')+
    '<span class="dragHint">'+(paused?'自由查看中':'拖动可接手')+'</span>')+'</div>'
  if(!done)card.querySelector('[data-go=prevStop]').disabled=idx===0
 }
 function routeMenu(){
  interrupt(false)
  const entries=topics.map((name,c)=>'<section><h3><span>'+number(c)+'</span>'+name+'</h3>'+
   trip.filter(b=>b.chapter===c).map(b=>btn('visit'+b.i,'<span>'+b.title+'</span><small>'+clock(b.start)+'</small>',b.i===idx?'routeItem selected':'routeItem')).join('')+'</section>').join('')
  menu('场景导览','<div class="routeMenu"><p>全程 '+clock(total)+'，共 '+topics.length+' 章。点选任意位置出发，拖动模型可暂停导览。</p><div class="routeButtons">'+
   btn('restartTour',icon('route')+'从头出发','secondary')+
   (time>0&&time<total?btn('resumeTour',icon('play')+'继续导览','primary'):'')+'</div>'+entries+'</div>')
 }
 function move(b,p,refresh=false,ease=false){
  if(idx!==b.i||refresh){
   idx=b.i
   visit(b,p)
   paint();speak(b)
  }
  view.track(b,p,ease)
 }
 function start(at,returning=false){
  closeMenu();stopSpeech()
  time=Math.min(total-.001,Math.max(0,at))
  phase='moving';away=false;last=null
  const [b,p]=locationAt(time)
  move(b,p,true,returning)
 }
 function interrupt(exploring=true){
  if(phase==='off')return
  if(phase==='done'){stop();return}
  if(live()){phase='paused';stopSpeech();view.hold();last=null}
  else if(phase==='paused'&&(!exploring||away))return
  if(exploring)away=true
  paint();view.invalidate()
 }
 function stop(){
  phase='off';away=false;stopSpeech();last=null;view.release();clearVisit();paint()
 }
 function finish(){
  time=total;phase='done';away=false;last=null
  stopSpeech();view.release();paint()
 }
 function handle(id){
  if(id==='collapseGuide'){compact=!compact;paint();view.invalidate();return true}
  if(id==='tourMenu'){routeMenu();return true}
  if(id==='guide'){if(phase==='off'||phase==='done')start(0);else routeMenu();return true}
  if(id==='restartTour'){start(0);return true}
  if(id==='resumeTour'){start(time>=total?0:time,true);return true}
  if(/^visit\d+$/.test(id)){start(trip[Number(id.slice(5))].start);return true}
  if(id==='stopTour'){stop();return true}
  if(id==='toggleTour'){
   if(live())interrupt(false)
   else if(phase==='paused')start(time,true)
   else start(0)
   return true
  }
  if(id==='prevStop'||id==='nextStop'){
   const next=idx+(id==='prevStop'?-1:1)
   if(next>=trip.length)finish()
   else start(trip[Math.max(0,next)].start)
   return true
  }
  if(id==='pace'){rate=rate===1?1.25:rate===1.25?1.5:rate===1.5?2:rate===2?.75:1;paint();return true}
  if(id==='voice'){enabled=!enabled;paint();if(enabled)speak(current());else stopSpeech();return true}
  return false
 }
 function tick(now){
  const dt=last==null?0:Math.min(.75,Math.max(0,(now-last)*.001))
  last=now
  if(live()){
   time=Math.min(total,time+dt*rate)
   move(...locationAt(time))
   if(time>=total)finish()
  }
 }
 document.addEventListener('visibilitychange',()=>{last=null;if(document.hidden&&live())interrupt(false)})
 paint()
 return {handle,tick,interrupt,stop,get phase(){return phase},get active(){return live()||phase==='paused'},get index(){return idx}}
}
