import {topics,trip,clock,total,locationAt} from './trip.js'
import {icon,btn} from './ui.js'
import {en,t} from './i18n.js'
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
  const text=en?b.words:b.words.replace(/(\d),(?=\d{3})/g,'$1').replace(/(\d+(?:\.\d+)?)%/g,'百分之$1')
  const u=new window.SpeechSynthesisUtterance(text)
  u.voice=speaker;u.lang=speaker.lang
  u.rate=en?Math.min(1.6,rate*Math.max(1,b.words.split(/\s+/).length/(2.7*b.duration))):Math.min(2,rate*Math.max(1.08,b.words.length/(4.87*b.duration)))
  u.onend=u.onerror=()=>{if(utterance===u)utterance=null}
  utterance=u;speech.speak(u)
 }
 const detect=()=>{
  const re=en?/^en[-_]/i:/^zh[-_](CN|Hans)/i
  speaker=speech?.getVoices?.().find(v=>v.localService&&re.test(v.lang))
  if(!window.SpeechSynthesisUtterance)speaker=null
 }
 detect();speech?.addEventListener?.('voiceschanged',detect)
 function closeMenu(){if($('dialog').open)$('dialog').close()}
 function paint(){
  const b=current(),paused=phase==='paused',done=phase==='done'
  card.hidden=phase==='off'
  card.dataset.phase=phase
  $('tourBack').innerHTML=icon('route')+(live()||paused?t('场景导览','Guided tour'):t('开始导览','Start tour'))+icon('down')
  $('tourBack').classList.toggle('active',live()||paused)
  if(card.hidden)return
  const title=done?t('导览结束 · 回到供热片区','Tour complete · Back to district'):b.title
  const text=b.words
  const loc=done?t('已走完 '+trip.length+' 个点位','Visited all '+trip.length+' stops'):number(b.chapter)+(en?' ':'　')+topics[b.chapter]+' · '+(idx+1)+' / '+trip.length
  const status=done?t('已完成','Done'):paused?t('已暂停','Paused'):t('跟随中','Playing')
  const primary=done?t('重新导览','Restart'):paused?t('继续导览','Resume'):t('暂停导览','Pause')
  card.classList.toggle('away',away)
  card.classList.toggle('compact',compact&&!done)
  card.innerHTML='<div class="walkHead">'+btn('tourMenu',icon('route')+loc+icon('down'),'routeTitle',t('选择导览点位','Choose tour stop'))+
   '<span class="walkState">'+status+'</span>'+(done?'':btn('collapseGuide',icon('down'),'foldWalk',compact?t('展开讲解','Expand caption'):t('收起讲解','Collapse caption')))+btn('stopTour',icon('close'),'exitWalk',t('结束导览','End tour'))+'</div>'+
   '<h2 id="visitTitle">'+(away?t('返回路线 · ','Return to route · '):'')+title+'</h2>'+
   '<p id="visitText">'+text+'</p>'+
   '<div class="walkActions">'+btn('toggleTour',icon(live()?'pause':done?'orbit':'play')+primary,'walkPrimary')+
   (done?btn('results',t('查看模拟汇总','Simulation summary')+icon('next'),'quiet'):
    '<div class="steps">'+btn('prevStop',icon('prev'),'',t('上一站','Previous stop'))+btn('nextStop',icon('next'),'',t('下一站','Next stop'))+'</div>'+
    btn('pace',rate+'×','pace',t('导览速度','Tour speed'))+(speaker?btn('voice',enabled?t('关朗读','Mute'):t('朗读','Voice'),'quiet'):'')+
    '<span class="dragHint">'+(paused?t('自由查看中','Free camera'):t('拖动可接手','Drag to take over'))+'</span>')+'</div>'
  if(!done)card.querySelector('[data-go=prevStop]').disabled=idx===0
 }
 function routeMenu(){
  interrupt(false)
  const entries=topics.map((name,c)=>'<section><h3><span>'+number(c)+'</span>'+name+'</h3>'+
   trip.filter(b=>b.chapter===c).map(b=>btn('visit'+b.i,'<span>'+b.title+'</span><small>'+clock(b.start)+'</small>',b.i===idx?'routeItem selected':'routeItem')).join('')+'</section>').join('')
  menu(t('场景导览','Guided tour'),'<div class="routeMenu"><p>'+t('全程 '+clock(total)+'，共 '+topics.length+' 章。点选任意位置出发，拖动模型可暂停导览。','Total '+clock(total)+' across '+topics.length+' chapters. Pick any stop to begin; drag the model to pause.')+'</p><div class="routeButtons">'+
   btn('restartTour',icon('route')+t('从头出发','Start over'),'secondary')+
   (time>0&&time<total?btn('resumeTour',icon('play')+t('继续导览','Resume'),'primary'):'')+'</div>'+entries+'</div>')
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
