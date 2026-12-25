import {parseHTML} from 'linkedom'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {strict as ok} from 'node:assert'
import {forecast,defaults} from '../src/model.js'
import {trip,first,topics,clock,total,locationAt} from '../src/trip.js'
ok.equal(total,142);ok.equal(topics.length,6);ok.equal(trip.length,17)
ok.deepEqual(first.map(i=>clock(trip[i].start)),['00:00','00:24','00:52','01:08','01:47','02:03'])
for(const b of trip){
 ok.equal(locationAt(b.start)[0].i,b.i)
 ok(!/undefined|NaN/.test(b.words+b.title+b.numbers.join('')))
}
ok(trip.find(b=>b.dest==='history').words.includes('虚拟回路 A'))
ok.equal(locationAt(total)[1],1)
for(let mode of ['auto','base','manual'])for(let out of [-22,0,4])for(let drop of [0,18])for(let flowTarget of [70,135])for(let target of [19,25])for(let fault of ['ok','clog']){
 const states=forecast({...defaults(),mode,out,drop,flowTarget,target,fault})
 for(const a of states){
  ok(Object.values(a).flat().every(Number.isFinite))
  ok(a.energy>=0&&a.load>=0&&Math.abs(a.total-a.flow.reduce((u,v)=>u+v))<.0001)
 }
}
let stock=forecast(defaults()),clog=forecast({...defaults(),fault:'clog'})
ok(stock.at(-1).zone[2]>clog.at(-1).zone[2])
let manual=forecast({...defaults(),mode:'manual'}),raised=forecast({...defaults(),mode:'manual',supply:53})
ok(raised[4].zone[2]===manual[4].zone[2]&&raised[18].zone[2]>manual[18].zone[2])
console.log('Model: 144 scenarios, flow conservation, branch restriction and propagation delay passed')
import {createOps,unitRun,offsets,level,later,now,recommend,siteOf} from '../src/dispatch.js'
const memory={getItem(){return this.raw},setItem(k,v){this.raw=v}}
const ops=createOps(memory)
ok.equal(offsets.length,23)
ok.deepEqual(ops.current.count,[5,14,4])
ok.equal(level(21.5),1);ok.equal(level(22.5),1)
let issued=0
for(let r of ops.current.ordered.filter(x=>x.kind!==1)){
 const i=r.id
 ok([0,1,2].includes(siteOf(i)))
 ops.pick(i);ok(!ops.set(0,200));ok(!ops.set(0,NaN));ok(!ops.prepare())
 ok(ops.edit(recommend(i,ops.trims[i])));const pair=ops.preview()
 ok(!ops.prepare());ok(!ops.confirm());ok(ops.start())
 const original=ops.result
 for(let k=now;k<=later;k++){
  ok(ops.seek(k,true))
  const map=ops.map()
  ok.deepEqual(map.rows[i].a,pair[k])
  ok.equal(map.rows[(i+1)%23].a,ops.runs[(i+1)%23][k])
  ok.equal(ops.result,original)
  if(k<later)ok(!ops.prepare())
 }
 ops.plan.side='before';ok(!ops.prepare());ok.deepEqual(ops.map(),original)
 ops.plan.side='after';ok(ops.prepare())
 const value=ops.draft[0]
 ok(ops.set(0,value>0?value-5:value+5))
 ok(!ops.confirm());ok(!ops.prepare())
 ok(ops.set(0,value));ok(!ops.prepare())
 ok(ops.start());ok(ops.seek(later))
 ok.deepEqual(pair.slice(0,now),ops.runs[i].slice(0,now))
 ok.deepEqual(pair[now].zone,ops.runs[i][now].zone)
 ok(Math.abs(pair[later].mean-22)<Math.abs(ops.runs[i][later].mean-22))
 ok(ops.prepare());ok(ops.confirm());ok(!ops.confirm());ok.deepEqual(ops.map(),ops.result);issued++
}
ok.equal(ops.current.alerts,9)
ok.equal(ops.runs[22][later].mean.toFixed(1),'21.7')
ok.equal(ops.runs[16][later].mean.toFixed(1),'22.1')
ops.pick(22);ops.edit([20,25,30]);ops.start();ops.seek(later);ok(ops.prepare())
ops.pick(16);ok(!ops.confirm());ok(!ops.prepare());ok(!ops.changed())
ok.deepEqual(ops.map(),ops.result)
const again=createOps(memory);ok.deepEqual(again.result.rows,ops.result.rows)
for(let i=0;i<issued;i++){ok(again.prepare(true));ok(again.confirm())}
ok.deepEqual(again.result.rows,again.before.rows);ok(!again.prepare(true))
console.log('23 distinct building runs, bounded drafts, future-only response, persistence and undo passed')
const html=readFileSync('dist/'+readdirSync('dist').find(x=>x.endsWith('.html')),'utf8')
const {document,Event}=parseHTML(html)
const get=id=>document.getElementById(id),q=s=>document.querySelector(s)
let ctx=createCanvas(1140,590),next=[],t=0
get('scene').getContext=k=>k==='2d'?ctx.getContext('2d'):null
const optical=createCanvas(1140,590),movement=createCanvas(1140,590)
get('optics').getContext=()=>optical.getContext('2d')
get('moving').getContext=()=>movement.getContext('2d')
Object.defineProperty(get('viewport'),'clientWidth',{get:()=>get('info').hidden?1140:940})
Object.defineProperty(get('viewport'),'clientHeight',{value:590})
const d=get('dialog')
d.showModal=()=>d.open=true;d.close=()=>d.open=false
const runtime={Math,Float32Array,Int32Array,Uint32Array,Uint8Array,document,AbortController,AbortSignal,console,performance,atob,Blob,URL,TextEncoder,TextDecoder,DOMException,ImageData:global.ImageData,crypto:global.crypto,clearTimeout,setTimeout,requestAnimationFrame(fn){next.push(fn)},cancelAnimationFrame(){}}
const hd=true
if(hd){
 const all=new Map()
 for(const name of readdirSync('render').filter(n=>n.endsWith('.jpg'))){
  const buf=readFileSync('render/'+name)
  const key='data:image/jpeg;base64,'+buf.toString('base64')
  ok(html.includes(key),'missing HD file '+name)
  all.set(key,await loadImage(buf))
 }
 ok.equal(all.size,17)
 runtime.Image=class{
  set src(key){
   this.native=all.get(key);ok(this.native,'image key')
   this.complete=true;this.naturalWidth=this.native.width;this.onload?.()
  }
 }
 const g=optical.getContext('2d'),draw=g.drawImage.bind(g)
 g.drawImage=()=>{throw Error('Unexpected flat frame during the tour')}
 console.log('All 17 embedded Cycles views match originals')
}
const saved=new Map()
runtime.localStorage={getItem(k){return saved.get(k)},setItem(k,v){saved.set(k,v)}}
runtime.window=runtime;runtime.self=runtime
Function(...Object.keys(runtime),q('script').textContent)(...Object.values(runtime))
function tick(ms=600){t+=ms;for(const cb of next.splice(0))cb(t)}
function click(id){const el=q('[data-go="'+id+'"]');ok(el,'missing button '+id+' content '+get('panel').textContent);el.click()}
function input(key,v){const el=q('[data-key="'+key+'"]');ok(el,'missing '+key);el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))}
function check(w){ok(get('panel').textContent.includes(w),w+' '+get('panel').textContent);ok(!/NaN|undefined/.test(get('panel').textContent))}

const phase=()=>get('wayfinder').dataset.phase,title=()=>get('visitTitle').textContent
const canvas=get('scene')
const jump=i=>{
 click('tourMenu')
 ok.equal(d.querySelectorAll('.routeMenu section').length,topics.length)
 ok.equal(d.querySelectorAll('.routeItem').length,trip.length)
 click('visit'+i)
}
const pin=id=>get('labels').querySelector('button[data-go="'+id+'"]').parentNode
function drag(){
 canvas.onpointerdown({pointerId:2,clientX:320,clientY:180})
 canvas.onpointermove({pointerId:2,clientX:387,clientY:204})
 canvas.onpointerup({pointerId:2,clientX:387,clientY:204})
}
get('viewport').getBoundingClientRect=()=>({top:66,left:0,width:get('viewport').clientWidth,height:590})
get('thermalKey').getBoundingClientRect=()=>({top:520,left:250,right:690,bottom:640,width:440,height:120})
ok(!q('video')&&!get('intro')&&!get('movie')&&!q('footer')&&!get('time'))
ok.equal(phase(),'off')
ok.equal(q('.brand').textContent,'智慧供热数字孪生')
ok(!q('.brand svg'))
ok.equal(get('focus').children.length,0)
check('9 栋超出目标范围')
check('供热运行概览')
tick()
ok(get("readout").textContent.includes("软件三维"))
const W=canvas.width,stamp=pin('station').style.cssText
ok(stamp)
click('panelToggle');tick()
ok(get('info').hidden);ok(canvas.width>W);ok.equal(get('panelBtn').getAttribute('aria-expanded'),'false')
click('panelToggle');tick()
ok.equal(canvas.width,W);ok(!get('info').hidden)
for(let i=0;i<22;i++)tick()
ok.equal(phase(),'off')
ok.equal(pin('station').style.cssText,stamp)
click('guide')
ok.equal(phase(),'moving');ok(title().includes('寒潮'));ok(!pin('station').hidden)
ok.equal(get('scene'),canvas)
const orig=pin('station').style.cssText
tick();tick()
ok.notEqual(pin('station').style.cssText,orig)
const before=pin('station').style.cssText
drag();tick();ok.equal(phase(),'paused')
const after=pin('station').style.cssText;ok.notEqual(after,before)
tick();ok.equal(pin('station').style.cssText,after)
click('toggleTour');tick()
ok.equal(phase(),'moving')
click('collapseGuide');ok(get('wayfinder').classList.contains('compact'))
click('collapseGuide');ok(!get('wayfinder').classList.contains('compact'))
canvas.onwheel({preventDefault(){},deltaY:-185})
tick();ok.equal(phase(),'paused')
ok(get('readout').textContent.includes('120%'));tick();ok(get('readout').textContent.includes('120%'))
click('toggleTour');tick();click('layer管网');tick()
ok.equal(phase(),'paused')
ok(get('viewport').classList.contains('holo'));ok(optical.toBuffer('image/png').length>18000)
click('toggleTour');tick();ok(!get('viewport').classList.contains('holo'))
click('nextStop');tick();ok(title().includes('热源厂'))
click('prevStop');tick();ok(title().includes('寒潮'))
click('panelToggle');tick();ok(get('info').hidden);ok.equal(phase(),'moving')
jump(6);tick()
ok(get('info').hidden)
ok(get('viewport').classList.contains('holo'))
pin('block').querySelector('button').click();tick();ok.equal(phase(),'paused');check('楼栋供热平衡')
click('toggleTour');tick();ok.equal(title(),trip[6].title)
click('panelToggle');tick();ok(!get('info').hidden)
click('stopTour')
console.log('Single viewport, on-demand guided route, expand/collapse, drag, wheel, layer switch, pin and resume passed')
click('station');tick();check('换热站运行');check('虚拟回路 A');click('layer管网');tick()
click('pathprimary');tick();ok(q('[data-go=netprimary]').classList.contains('on'))
ok(pin('source'));ok(!q('#labels [data-go=block]'))
click('netsecondary');tick();ok(q('[data-go=pathsecondary]').classList.contains('on'))
ok(pin('block'));ok(!q('#labels [data-go=source]'))
click('layer实景');tick();ok(pin('block'));ok(pin('source'))
click('block');tick();click('layer管网');tick();pin('unit2').querySelector('button').click();tick();check('支路流量')
click('uncut');click('cut');tick();click('room2');tick();check('住宅室温反馈');click('unit0');tick();click('block')
click('city');tick()
click('layer温度');tick()
check('楼栋温度管控')
ok.equal(get('labels').querySelectorAll('button').length,23)
ok.equal(get('panel').querySelectorAll('button.buildingRow').length,9)
ok(!get('thermalKey').hidden);ok(get('thermalKey').textContent.includes('16:00'))
ok(optical.toBuffer('image/png').length>18000)
const read=i=>pin('home'+i).querySelector('small').textContent
ok.equal(read(22),'20.9°')
click('filter0');tick();ok(pin('home17').classList.contains('faded'));ok.equal(get('panel').querySelectorAll('button.buildingRow').length,5)
click('filter2');ok.equal(get('panel').querySelectorAll('button.buildingRow').length,4)
click('filterall');ok.equal(get('panel').querySelectorAll('button.buildingRow').length,23)
click('station');click('site0');tick();ok.equal(get('panel').querySelectorAll('button.buildingRow').length,4)
click('ops');tick();pin('home22').querySelector('button').click();tick()
check('23 号楼');check('支路流量修正');ok(pin('home22').classList.contains('picked'))
click('opsCut');tick();ok(!get('thermalKey').hidden);ok(get('crumbs').textContent.includes('11 层'));ok(pin('room2').textContent.includes('20.7'))
 click('unit2');tick();check('23 号楼');click('opsCut');tick();ok(!get('thermalKey').hidden)
const slider=q('[data-trim="2"]');slider.value='15';slider.dispatchEvent(new Event('input',{bubbles:true}));check('+15%')
ok(!q('#nav [data-go=sim]'));ok(!q('[data-go=reviewPlan]'))
click('revertDraft');click('suggest');check('+40%');tick()
ok(!q('[data-go=reviewPlan]'));ok.equal(read(22),'21.7°')
click('revertDraft');click('runPlan');tick();ok.equal(read(22),'20.9°')
ok.equal(get('planTime').textContent,'16:00')
ok(!q('[data-go=reviewPlan]'));tick(500);ok.equal(get('planTime').textContent,'16:15')
click('planPlay');tick();ok.equal(get('planTime').textContent,'16:15')
input('planSeek',71);tick();ok.equal(read(22),'21.4°')
ok(pin('home22').querySelector('button').getAttribute('aria-label').includes('偏冷'))
const blue=optical.toBuffer('image/png')
input('planSeek',72);tick();ok.equal(read(22),'21.5°')
ok(!blue.equals(optical.toBuffer('image/png')))
ok(pin('home22').querySelector('button').getAttribute('aria-label').includes('适温'))
click('planBefore');tick();ok.equal(get('planTime').textContent,'18:00');ok.notEqual(read(22),'21.5°')
click('planAfter');tick();ok.equal(read(22),'21.5°')
click('layer实景');tick();check('23 号楼');ok.equal(get('planTime').textContent,'18:00')
click('layer管网');tick();ok(get('viewport').classList.contains('holo'));click('netsecondary')
click('layer温度');tick();ok.equal(read(22),'21.5°');ok.equal(get('planTime').textContent,'18:00')
click('opsCut');tick();ok(get('crumbs').textContent.includes('18:00'))
const temp=pin('room2').textContent
input('planSeek',80);tick();ok.notEqual(pin('room2').textContent,temp)
const newFlow=pin('unit0').textContent
click('planBefore');tick();ok.notEqual(pin('unit0').textContent,newFlow)
click('planAfter');tick();click('opsCut');tick();ok.equal(read(22),'21.7°')
click('reviewPlan');ok(d.open);click('close');ok(!d.open);ok.equal(saved.size,0)
const mod=q('[data-trim="2"]');mod.value='35';mod.dispatchEvent(new Event('input',{bubbles:true}));ok(!q('[data-go=reviewPlan]'))
click('suggest');click('runPlan');tick();input('planSeek',79);click('planPlay');tick();tick(500)
ok.equal(get('planTime').textContent,'20:00')
click('reviewPlan');ok(d.open);ok(d.textContent.includes('核对调控效果'));click('confirmPlan');tick()
check('模拟指令已执行');check('3 条支路一致');ok.equal(read(22),'21.7°')
ok(get('thermalKey').textContent.includes('执行后预测'))
click('comparePlan');tick();ok.equal(read(22),'20.9°')
click('comparePlan');tick();ok.equal(read(22),'21.7°')
click('ops');tick();ok.equal(read(22),'20.9°')
click('opsFuture');tick();ok.equal(read(22),'21.7°')
click('home16');tick();ok.equal(read(22),'21.7°')
click('runPlan');tick()
click('panelToggle');tick();ok(get('info').hidden)
for(let j=0;j<15;j++)tick(500)
ok.equal(get('planTime').textContent,'20:00')
click('panelToggle');tick();ok.equal(read(16),'22.1°');ok.equal(read(22),'21.7°')
check('7 → 6 栋')
click('opsCut');tick();click('reviewPlan');ok(d.open);click('confirmPlan');tick()
check('模拟指令已执行');ok(get('crumbs').textContent.includes('17 号楼'))
click('opsCut');tick();ok.equal(read(16),'22.1°')
click('replayPlan');tick();ok.equal(read(16),'23.0°')
click('planEnd');tick();ok.equal(read(16),'22.1°')
click('undoPlan');click('confirmPlan');tick();ok.equal(read(16),'22.9°');ok.equal(read(22),'21.7°')
click('opsLog');check('调节记录');check('23 号楼');check('17 号楼')
click('undoPlan');ok(d.open);click('confirmPlan');tick();check('已撤销上次调节')
ok.notEqual(read(22),'21.7°')
click('opsLog');click('resetOps');click('confirmReset');tick();check('调节记录（0）')
click('layer实景');tick();check('供热运行概览');ok(get('thermalKey').hidden)
console.log('Alarm -> 3D timeline -> branch comparison -> confirmation -> readback, undo, history, reset passed')
click('ops');click('home22');click('runPlan');input('planSeek',72);click('sim');tick();ok(!get('info').hidden)
ok(get('panel').contains(get('time')));check('24 小时推演');check('23 号楼')
ok.equal(get('clock').textContent,'12:00')
const fixed=pin('home17').style.cssText
ok(fixed);ok.equal(get('labels').querySelectorAll('button').length,23)
const t0=read(22)
drag();click('base');tick();input('time',90);tick();ok.notEqual(read(22),t0)
click('resumePlan');tick();check('23 号楼');check('+40%');ok.equal(get('planTime').textContent,'18:00')
ok.equal(read(22),'21.5°')
click('sim');tick();ok.equal(pin('home17').style.cssText,fixed)
ok.equal(get('clock').textContent,'12:00')
ok(q('[data-go=auto]').classList.contains('on'))
ok.equal(read(22),t0)
click('home17');ok(d.open);click('close');tick();click('resetModel');tick()
ok.equal(pin('home17').style.cssText,fixed)
console.log('Weather sensitivity tied to selected building, consistent entry, draft/time recovery passed')
click('manual');tick();input('supply',52);input('flowTarget',80);input('target',23);input('time',90);tick()
ok.equal(get('clock').textContent,'22:30');check('累计耗热')
click('time36');tick();ok.equal(get('clock').textContent,'09:00')
const outdoor=q('#time [data-bind=out]').textContent
click('time52');tick();ok.equal(get('clock').textContent,'13:00');ok.notEqual(q('#time [data-bind=out]').textContent,outdoor)
click('fault');tick();click('auto');click('resetModel');click('play');tick()
ok.equal(get('clock').textContent,'12:15');click('panelToggle');tick()
ok.equal(get('clock').textContent,'12:15')
click('panelToggle');click('station');tick();ok(!get('time'))
click('more');click('history');tick();check('虚拟回路 A');ok(!pin('site0').textContent.includes('模拟供水'));input('day',90);check('第 91 天');click('prevDay');check('第 90 天');click('reveal');check('查看参考')
click('more');click('balance');check('单元温差');check('虚拟样板楼')
click('agent');click('ask3');check('虚拟回路 A');click('ask0');tick();check('示例工单');click('loc2');check('室温反馈')
click('more');click('results');check('模拟汇总');click('filter0');tick();ok(get('thermalKey').textContent.includes('20:00'))
click('city');click('help');click('method');click('close');click('station2');click('layer管网');tick()
console.log('Simulation scoped to inspector, station, branches, history and assistant passed')
click('more');jump(0);tick()
click('pace');click('pace');click('pace')
const seen=new Set()
for(let i=0;i<135&&phase()!=='done';i++){
 if(phase()==='moving'&&!seen.has(title())){seen.add(title());console.log('Visit',seen.size,title())}
 ok.equal(canvas,get('scene'));ok(!get('time'))
 tick(750)
}
ok.deepEqual([...seen],trip.map(b=>b.title));ok.equal(phase(),'done')
check('模拟汇总');click('toggleTour');tick();ok.equal(phase(),'moving')
click('stopTour');ok(get('wayfinder').hidden)
console.log('Completed all 17 stops and restarted, OK')

// --- English UI & zero-CJK scan ---
{
 const {document:doc2,Event:Ev2}=parseHTML(html)
 const g2=id=>doc2.getElementById(id),q2=s=>doc2.querySelector(s)
 const c2=createCanvas(1140,590),o2=createCanvas(1140,590),m2=createCanvas(1140,590),qNext=[]
 let t2=0
 g2('scene').getContext=k=>k==='2d'?c2.getContext('2d'):null
 g2('optics').getContext=()=>o2.getContext('2d')
 g2('moving').getContext=()=>m2.getContext('2d')
 Object.defineProperty(g2('viewport'),'clientWidth',{get:()=>g2('info').hidden?1140:940})
 Object.defineProperty(g2('viewport'),'clientHeight',{value:590})
 g2('viewport').getBoundingClientRect=()=>({top:66,left:0,width:g2('viewport').clientWidth,height:590})
 g2('thermalKey').getBoundingClientRect=()=>({top:520,left:250,right:690,bottom:640,width:440,height:120})
 const dlg2=g2('dialog');dlg2.showModal=()=>dlg2.open=true;dlg2.close=()=>dlg2.open=false
 const sv2=new Map()
 const rt2={Math,Float32Array,Int32Array,Uint32Array,Uint8Array,document:doc2,AbortController,AbortSignal,console,performance,atob,Blob,URL,URLSearchParams,TextEncoder,TextDecoder,DOMException,ImageData:global.ImageData,crypto:global.crypto,clearTimeout,setTimeout,requestAnimationFrame(fn){qNext.push(fn)},cancelAnimationFrame(){},location:{search:'?lang=en',href:'file:///index.html?lang=en'},navigator:{language:'en-US'},localStorage:{getItem(k){return sv2.get(k)},setItem(k,v){sv2.set(k,v)}}}
 rt2.window=rt2;rt2.self=rt2
 Function(...Object.keys(rt2),q2('script').textContent)(...Object.values(rt2))
 const tk=(ms=600)=>{t2+=ms;for(const cb of qNext.splice(0))cb(t2)}
 const cl=id=>{const el=q2('[data-go="'+id+'"]');ok(el,'EN missing button '+id);el.click()}
 const inp=(k,v)=>{const el=q2('[data-key="'+k+'"]');ok(el,'EN missing '+k);el.value=String(v);el.dispatchEvent(new Ev2('input',{bubbles:true}))}
 const noCJK=label=>{
  const h=doc2.querySelector('header')
  const parts=[h.textContent.replace(g2('langBtn').textContent,''),g2('stage').textContent,g2('info').textContent,dlg2.open?dlg2.textContent:'']
  for(const p of parts){
   const hit=p.match(/[\u4e00-\u9fff]+/g)
   ok(!hit,'EN CJK leak in '+label+': '+(hit||[]).join(','))
   ok(!/NaN|undefined/.test(p),'EN NaN/undefined in '+label)
  }
  for(const el of doc2.querySelectorAll('[title],[aria-label]')){
   if(el.id==='langBtn')continue
   const v=(el.getAttribute('title')||'')+' '+(el.getAttribute('aria-label')||'')
   const hit=v.match(/[\u4e00-\u9fff]+/g)
   ok(!hit,'EN CJK attr in '+label+' ('+el.id+'): '+(hit||[]).join(','))
  }
 }
 tk()
 ok.equal(doc2.documentElement.lang,'en')
 ok.equal(g2('langBtn').textContent,'中文')
 ok(g2('panel').textContent.includes('Heating overview'))
 ok(g2('panel').textContent.includes('9 buildings outside target'))
 noCJK('overview')
 cl('ops');tk();ok(g2('panel').textContent.includes('Building temperature control'));noCJK('ops-list')
 cl('home22');tk();ok(g2('panel').textContent.includes('Building 23'));noCJK('b23-detail')
 cl('opsCut');tk();noCJK('b23-cutaway');cl('opsCut');tk()
 cl('suggest');cl('runPlan');tk();inp('planSeek',72);tk();ok(g2('planTime').textContent==='18:00');noCJK('b23-1800-proposed')
 cl('planBefore');tk();noCJK('b23-1800-current')
 cl('planAfter');inp('planSeek',80);tk();noCJK('b23-2000')
 cl('reviewPlan');tk();ok(dlg2.open);noCJK('review-dialog')
 cl('confirmPlan');tk();ok(g2('panel').textContent.includes('Simulated change applied'));noCJK('receipt')
 cl('opsLog');tk();noCJK('ops-log')
 cl('ops');cl('opsHelp');tk();noCJK('ops-help');cl('close')
 cl('ops');cl('home22');cl('sim');tk();noCJK('cold-snap-sim')
 cl('station');tk();noCJK('substation')
 cl('block');tk();noCJK('block')
 cl('room');tk();noCJK('room')
 cl('agent');tk();noCJK('agent')
 for(let j=0;j<4;j++){cl('ask'+j);tk();noCJK('agent-ask'+j);if(j<3){cl('agent');tk()}}
 cl('more');tk();noCJK('more-menu');cl('close')
 cl('arch');tk();noCJK('arch')
 cl('prediction');tk();noCJK('prediction')
 cl('history');tk();ok(g2('panel').textContent.includes('Virtual Loop A'));noCJK('history')
 cl('balance');tk();noCJK('balance')
 cl('results');tk();noCJK('results')
 cl('help');tk();noCJK('help')
 cl('method');tk();noCJK('method');cl('close')
 cl('city');cl('station2');tk();noCJK('station2');cl('close')
 cl('guide');tk();noCJK('tour-stop-0')
 cl('tourMenu');tk();noCJK('tour-menu');cl('close')
 cl('stopTour');tk()
 console.log('English UI: all views, dialogs, prompts, attributes and tour passed zero-CJK check')
}
