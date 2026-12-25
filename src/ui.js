import {buildingName,units,kinds} from './dispatch.js'
import {overviewOps,operatorPanel,sites} from './operator.js'
import {historyCircuit,series,sampleCount,mae} from './samples.js'
import {f} from './model.js'
import {en,deg,t,plural} from './i18n.js'
const icons={
 dispatch:'M3 5h3m4 0h11M3 12h11m4 0h3M3 19h5m4 0h9M8 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4M16 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4M10 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
 route:'M7 18h10a4 4 0 1 0 0-8H7a3 3 0 1 1 0-6h10 M7 18a2.3 2.3 0 1 1-4.6 0A2.3 2.3 0 0 1 7 18 M21 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0', down:'M6 9l6 6 6-6', panel:'M4 4h16v16H4zM14 4v16',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15M15 6v15',
 plant:'M3 21V9l6 4V8l6 4 1-9h4l1 18z M7 17h2m3 0h2m3 0h1',
 house:'M3 21h18M5 21V4h10v17M15 10h5v11M8 8h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1',
 line:'M3 3v18h18M6 15l5-6 4 3 6-7m-5 0h5v5',
 bot:'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M12 3v4M9 3h6M8 12v2m8-2v2m-7 3h6',
 menu:'M4 6h16M4 12h16M4 18h16',fs:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 play:'M6 4l13 8-13 8z',pause:'M7 5v14m10-14v14',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 orbit:'M3 10a9 9 0 1 1 2 8M3 4v6h6',reset:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5m-9 5v9',
 tag:'M3 3h9l9 9-9 9-9-9zM8 8h.1',help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2M12 17h.1',
 close:'M6 6l12 12M6 18L18 6',send:'M3 3l18 9-18 9 4-9zM7 12h13',
}
export const icon=n=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'
export const esc=tx=>String(tx).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const btn=(k,tx,cls='',title='')=>'<button data-go="'+k+'" class="'+cls+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+tx+'</button>'
export const tools=[['in','plus',t('放大','Zoom in')],['out','minus',t('缩小','Zoom out')],['spin','orbit',t('旋转 45°','Rotate 45°')],['reset','reset',t('返回写实机位','Reset camera')],['labels','tag',t('显示或隐藏标注','Toggle labels')],['help','help',t('操作与数据说明','Help & data notes')]].map(([k,ic,tx],i)=>(i===2||i===5?'<hr>':'')+btn(k,icon(ic),'',tx)).join('')
export const navs=[['city',t('供热全景','Overview'),'map'],['ops',t('运行管控','Operations'),'dispatch'],['station',t('换热站','Substation'),'plant'],['block',t('居民末端','Homes'),'house'],['agent',t('供热助手','Assistant'),'bot'],['more',t('更多','More'),'menu']]
export const names={city:t('供热片区','Heating district'),station:t('01 换热站','Substation 01'),block:t('示范小区','Demo block'),room:t('样板住宅','Sample home')}
export const stat=(l,v,u='',k='')=>'<div class="stat"><span>'+l+'</span><div class="value"><b '+(k?'data-bind="'+k+'"':'')+'>'+v+'</b><em>'+u+'</em></div></div>'
export const stats=(rows,cl='')=>'<div class="stats '+cl+'">'+rows.map(z=>stat(...z)).join('')+'</div>'
export const head=(e,n,b=t('模拟','Sim'))=>'<div class="eyebrow">'+e+'</div><div class="spread"><h2>'+n+'</h2>'+(b?'<span class="badge">'+b+'</span>':'')+'</div>'
export const group=(tx,h)=>'<section class="group">'+(tx?'<h3>'+tx+'</h3>':'')+h+'</section>'
export const row=(k,tx,l='',on=false)=>btn(k,'<span>'+tx+'</span><small>'+l+'</small>'+icon('next'),'row'+(on?' on':''))
const note=(tx,b=false)=>'<div class="notice'+(b?' brown':'')+'">'+tx+'</div>'
export const segment=(arr,sel)=>'<div class="segment">'+arr.map(([k,v])=>btn(k,v,k===sel?'on':'')).join('')+'</div>'
const action=(k,tx)=>btn(k,tx+icon('next'),'primary wide')
const range=(key,label,v,low,high,step,unit)=>'<label class="control"><span class="spread"><span>'+label+'</span><b id="val-'+key+'">'+v+' '+unit+'</b></span><input type="range" data-key="'+key+'" data-unit="'+unit+'" aria-label="'+label+'" min="'+low+'" max="'+high+'" step="'+step+'" value="'+v+'"></label>'
export const clock=k=>String(Math.floor(k/4)).padStart(2,'0')+':'+String(k%4*15).padStart(2,'0')
const colors=['#008a71','#6386ac','#e38548']
export function chart(data,labels,k=0,u='',stepLabels=['00:00','06:00','12:00','18:00','24:00']){
 const flat=data.flat(),lo=Math.min(...flat),hi=Math.max(...flat),pad=(hi-lo)*.095||.1
 const x=i=>38+i*261/(data[0].length-1),y=v=>96-(v-lo+pad)*84/(hi-lo+2*pad)
 let svg='<div class="key">'+labels.map((l,i)=>'<span><i style="--c:'+colors[i]+'"></i>'+l+'</span>').join('')+'</div><svg class="chart" viewBox="0 0 306 120" font-family="Arial" font-size="10" fill="#637987" role="img" aria-label="'+labels.join(en?', ':'、')+(en?' chart':' 曲线')+'">'
 for(let i=0;i<4;i++){
  const v=lo+(hi-lo)*i/3,b=y(v)
  svg+='<path stroke="#dee7eb" stroke-dasharray="3 3" d="M38 '+b+'H299"/><text x="32" y="'+(b+3)+'" text-anchor="end">'+f(v,hi-lo<1?2:hi>100?0:1)+'</text>'
 }
 data.forEach((ar,i)=>{
  let pts=ar.map((v,j)=>x(j).toFixed(1)+','+y(v).toFixed(2)).join(' ')
  svg+='<polyline points="'+pts+'" fill="none" stroke="'+colors[i]+'" stroke-width="'+(i?1.6:2)+'" stroke-linejoin="round" '+(i===1?'stroke-dasharray="4 3"':'')+'/>'
 })
 return svg+stepLabels.map((l,j)=>'<text x="'+(38+261*j/(stepLabels.length-1))+'" text-anchor="'+(j===0?'start':j===stepLabels.length-1?'end':'middle')+'" y="114">'+l+'</text>').join('')+'<line x1="0" x2="0" y1="8" y2="99" stroke="#79909b" stroke-dasharray="2 2" class="cursor" transform="translate('+x(k)+',0)"/></svg>'
}
const simValues=a=>stats([[t('二次供水','Secondary supply'),f(a.ts),deg,'ts'],[t('二次回水','Secondary return'),f(a.returnT),deg,'rt'],[t('回路流量','Loop flow'),f(a.total),'t/h','total'],[t('平均室温','Avg. indoor temp'),f(a.mean),deg,'mean']])
function unitValues(a,i){return stats([[t('单元室温','Unit indoor temp'),f(a.zone[i]),deg,'zone'],[t('回水温度','Return temp'),f(a.ret[i]),deg,'ret'],[t('支路流量','Branch flow'),f(a.flow[i]),'t/h','flow'],[t('支路供温','Branch supply'),f(a.entry[i]),deg,'entry']])}
const unitOptions=i=>segment(units.map((u,j)=>['unit'+j,u]),'unit'+i)
export const prompts=en?['Which units had the last three complaints?','Which unit is coldest right now?','Why is Unit 3 flow low?','How close is the forecast to the reference?']:['最近三条投诉涉及哪些单元？','哪个单元室温最低？','三单元流量为什么偏低？','预测和参考值相差多少？']
export const historyHTML=s=>{
 const i=s.day,d=series,unit=deg
 const ticks=[0,30,60,90].map(index=>d.date[index])
 return head('SYNTHETIC SERIES',historyCircuit,t('合成样本','Synthetic sample'))+'<p>'+(en?'Daily avg. secondary supply temp · '+sampleCount+' days':'二次供水日均温度 · '+sampleCount+' 天')+'</p>'+
 stats([[t('预测值','Forecast'),f(d.pred[i],2),unit],[t('参考值','Reference'),s.reveal?f(d.reference[i],2):'—',unit]])+
 group(d.date[i]+' · '+(s.reveal?t('绝对误差 ','Abs. error ')+f(Math.abs(d.pred[i]-d.reference[i]),2)+' '+unit:t('等待核对','Hidden')),chart(s.reveal?[d.pred,d.reference]:[d.pred],s.reveal?[t('预测','Forecast'),t('参考','Reference')]:[t('预测','Forecast')],i,unit,ticks))+
 '<input type="range" aria-label="'+t('模拟日','Simulated day')+'" data-key="day" min="0" max="'+(sampleCount-1)+'" value="'+i+'"><div class="spread">'+btn('prevDay',t('前一天','Prev day'),'link')+btn('reveal',s.reveal?t('隐藏参考','Hide reference'):t('查看参考','Show reference'),'secondary')+btn('nextDay',t('后一天','Next day'),'link')+'</div>'+note(en?'Both curves are periodic synthetic series for error comparison.'+(s.reveal?' Mean absolute error: '+f(mae,2)+' °C.':''):'两条曲线均由周期函数生成，用于演示误差对比。'+(s.reveal?'平均绝对误差为 '+f(mae,2)+' ℃。':''))+row('prediction',t('查看热需求曲线','View heat demand curve'),t('24 小时','24 hours'))
}
function summary(o){
 const earlier=o.before,latest=o.result
 return head('DISTRICT SUMMARY',t('模拟汇总','Simulation summary'),t('模拟日','Sim. day'))+
 '<p>'+(en?'Baseline vs. confirmed local settings at 20:00 across '+latest.rows.length+' residential buildings.':'原始策略与本地已确认设定均取 20:00 的预测值。整个片区共 '+latest.rows.length+' 栋住宅。')+'</p>'+
 stats([[t('原始告警','Baseline alerts'),earlier.alerts,en?'':'栋'],[t('调整后告警','Updated alerts'),latest.alerts,en?'':'栋'],[t('原始均温','Baseline avg.'),f(earlier.avg),deg],[t('调整后均温','Updated avg.'),f(latest.avg),deg]])+
 group(t('预计室温分布','Projected temperature bands'), kinds.map((label,i)=>row('filter'+i,label,earlier.count[i]+' → '+latest.count[i]+(en?'':' 栋'))).join(''))+
 note(t('点击分组查看 20:00 分布。仅计入已确认的设定，16:00 的模拟告警保留。','Select a band to inspect 20:00 on the map. Only confirmed settings count; 16:00 alerts stay preserved.'))+
 action('ops',t('进入运行管控','Open operations'))+row('opsLog',t('调节记录','Change log'),en?plural(o.log.length,'entry','entries'):o.log.length+' 条')
}
export function panel(s,cur,base,rec){
 const a=cur[s.k],i=s.unit,v=s.view,c=s.cfg
 let h=''
 switch(s.pane){
 case 'ops':return operatorPanel(s.ops)
 case 'history':return historyHTML(s)
 case 'overview':
  h=head('HEATING  /  OVERVIEW',t('供热运行概览','Heating overview'),t('片区仿真','District sim.'))+
  stats([[t('换热站','Substations'),3,en?'':'座'],[t('住宅楼','Residential'),23,en?'':'栋'],[t('公共建筑','Public'),3,en?'':'栋']],'trio')+
  (!s.visit?overviewOps(s.ops)+sites(s.ops):
   group(t('示范回路','Demo loop'),simValues(a))+group(t('24 小时热需求','24-hour heat demand'),chart([cur.map(o=>o.demand),cur.map(o=>o.load)],[t('需求估算  kW','Est. demand kW'),t('供热模拟  kW','Sim. supply kW')],s.k)))+
  action('station',t('查看 01 换热站','Inspect Substation 01'))+
  row('prediction',t('热量需求预测','Heat demand forecast'),t('本地仿真','Local sim.'))+row('arch',t('查看系统架构','System architecture'),t('感知与决策','Data & control'))+row('results',t('查看模拟汇总','Simulation summary'),t('片区预测','District'))
  break
 case 'source':
  h=head('HEAT SOURCE',t('热电厂与一次网','Heat plant & primary loop'))+'<p>'+t('热源通过一次网向换热站送热，换热后的一次水返回热源。一次网和二次网的水各自循环。','The heat plant warms water in the primary loop and sends it to the substations. Cooled water returns in a closed loop separate from the building loop.')+'</p>'+stats([[t('室外气温','Outdoor temp'),f(a.out),deg,'out'],[t('回路需热估算','Est. loop demand'),f(a.demand,0),'kW','need']])+group(t('需热与供热变化','Demand vs. supply'),chart([cur.map(o=>o.demand),cur.map(o=>o.load)],[t('需求估算','Est. demand'),t('供热模拟','Sim. supply')],s.k))+action('prediction',t('查看热量预测','View demand forecast'))+row('station',t('沿一次网到达换热站','Follow primary loop to substation'))
  break
 case 'uses':
  h=head('DEMAND PROFILE',t('四类用热需求','Four demand profiles'),t('场景示意','Illustrative'))+(en?[['Residential','Occupied all day; insulation and sun exposure shape indoor temperature.'],['Commercial','Peaks during business hours, with distinct morning and evening ramps.'],['Schools','Different heating schedules for class days, weekends, and winter break.'],['Hospitals','Continuous supply required, with focus on zone stability.']]:[['住宅','全天有人居住，保温条件和日照会影响室内温度。'],['商业建筑','营业时段集中，上下班前后的需热量存在差异。'],['学校','上课、周末及寒假采用不同供热安排。'],['医院','需要连续保障，重点关注分区需求和温度稳定性。']]).map(([n,tx])=>group(n,'<p>'+tx+'</p>')).join('')+action('block',t('查看住宅末端','View residential units'))
  break
 case 'arch':
  h=head('DATA & CONTROL',t('感知、预测与调控','Sensing, forecast & control'),t('架构示意','Diagram'))+'<p>'+t('选择下方数据来源，了解信息如何进入模型。','Select a data source below to see how it feeds the model.')+'</p>'+
   (en?['Heat source load','Substation ops','Indoor temps','Weather forecast','Forecast & control model']:['热源负荷','站点运行','居民室温','气象预报','预测与调控模型']).map((name,j)=>row('arch'+j,name,'',s.arch===j)).join('')+
   note((en?['Historical heat output and heated floor area estimate demand under different weather conditions.','Substations log supply/return temperature, pressure, and flow, grouped by loop and time.','Outlier and stale readings are filtered out before weighting valid homes to adjust control suggestions.','Temperature, snowfall, and wind speed drive demand forecasts and pre-heating ahead of cold snaps.','The forecast model estimates demand, the control model proposes supply temperature, and rules check limits. The assistant queries local simulated readings by keyword.']:['历史热量与开栓面积用于估算不同天气下的热需求。','换热站记录供回水温度、压力和流量，并按回路和时间汇总。','排除异常和过时读数，结合有效户数计算反馈，用于校正调控建议。','气温、降雪和风速为热量预测和寒潮前提前调节提供依据。','预测模型估算热量，调控模型给出供温建议，专家规则检查许可和边界。供热助手按关键词查询模拟读数。'])[s.arch])+
   action('prediction',t('查看预测与回测','View forecast & replay'))
  break
 case 'prediction':
  h=head('FORECAST',t('热量需求预测','Heat demand forecast'),t('仿真','Sim'))+'<p>'+t('以示范回路为对象，根据天气情景估算未来 24 小时的热量需求。','Estimates 24-hour heat demand for the demo loop from the selected weather scenario.')+'</p>'+group(t('需求估算 · kW','Estimated demand · kW'),chart([cur.map(o=>o.demand)],[t('天气情景','Weather scenario')],s.k))+row('ops',t('按楼栋推演调控效果','Test building trims'),'Operations')+
  group(t('当日峰值','Daily peak'),stats([[t('需热峰值','Peak demand'),f(Math.max(...cur.map(v=>v.demand)),0),'kW'],[t('最大负荷','Peak supply'),f(Math.max(...cur.map(v=>v.load)),0),'kW']]))+action('history',t('回放回路供温预测','Replay supply forecast'))+row('station',t('查看换热站调控','Inspect substation'))
  break
 case 'plant':
  h=head('STATION  /  01',t('换热站运行','Substation operations'),t('示范站','Demo'))+'<p>'+clock(s.k)+t(' · 示范回路模拟读数',' · Demo loop simulated readings')+'</p>'+simValues(a)+
   group(t('热量输送路径','Heat transfer path'),'<p>'+t('一次网从热源厂向换热站送热，二次网再把热量送到各单元。橙色表示供水，蓝色表示回水。','The primary loop brings heat from the plant; the secondary loop delivers it to buildings. Orange is supply, blue is return.')+'</p>'+
   segment([['pathprimary',t('一次网','Primary')],['pathall',t('两侧管网','Both loops')],['pathsecondary',t('二次网','Secondary')]],s.layer==='管网'?'path'+s.pipeFocus:''))+
   group(t('供回水温度 · ℃','Supply & return temp · °C'),chart([cur.map(o=>o.ts),cur.map(o=>o.returnT)],[t('二次供水','Secondary supply'),t('二次回水','Secondary return')],s.k))+
   action('site0',t('查看本站楼栋告警','View station alerts'))+row('block',t('查看楼栋单元','Inspect building units'),t('二次网平衡','Secondary balance'))+row('balance',t('单元室温对比','Compare unit temps'),t('本地仿真','Local sim.'))+row('history',t('供温样本回放','Synthetic sample replay'),historyCircuit)
  break
 case 'block':
 case 'room':
  h=head(v==='room'?'APARTMENT  /  01':'SECONDARY NETWORK',v==='room'?t('住宅室温反馈','Indoor temp feedback'):t('楼栋供热平衡','Building heat balance'),t('模拟','Sim'))+group('',unitOptions(i))+unitValues(a,i)+
   row('ops',t('查看片区室温告警','View district alerts'),t('运行管控','Operations'))+group(t('各单元室温 · ℃','Unit indoor temp · °C'),chart([0,1,2].map(j=>cur.map(o=>o.zone[j])),units,s.k))+
   (v==='room'?note(t('住宅室温采用所选单元的模拟平均值。供水温度改变后，热量传递和建筑蓄热会延缓室温变化。','Indoor temperature is the simulated mean for the selected unit. Pipe delay and thermal mass slow the response to supply changes.'))+row('block',t('返回单元视图','Back to building units')):
   action('room',t('进入样板住宅','Enter sample home')))+row('balance',t('查看单元温差','Unit temperature spread'))
  break
 case 'sim':{
  const manual=c.mode==='manual'
  h=btn('resumePlan',icon('prev')+t('返回本楼调控方案','Back to building plan'),'backOps')+head(t('运行管控　/　24H','OPERATIONS / 24H'),buildingName(s.ops.chosen)+t(' · 寒潮情景',' · Cold snap'),t('条件对照','Compare'))+'<p>'+t('沿用本楼流量草案。天气与策略仅用于情景对照，返回后继续原工况推演。','Reuses this building’s flow draft. Weather and strategy apply only to this comparison.')+'</p>'+'<div id="time" role="region" aria-label="'+t('24 小时寒潮推演','24-hour cold-snap simulation')+'"></div>'+group('',segment([['auto',t('提前调节','Pre-heat')],['manual',t('手动设定','Manual')],['base',t('固定策略','Fixed')]],c.mode))+
  (manual?range('supply',t('二次供温设定','Supply temp setpoint'),c.supply,32,58,.5,deg)+range('flowTarget',t('基准回路流量','Base loop flow'),c.flowTarget,70,135,1,'t/h'):'')+
  range('drop',t('寒潮降温幅度','Cold-snap drop'),c.drop,0,18,1,deg)+range('target',t('目标室温','Target indoor temp'),c.target,19,25,.5,deg)+
  '<details '+(s.weather?'open':'')+' id="weather"><summary>'+t('室外气温、风速与降雪','Outdoor temp, wind & snow')+'</summary>'+range('out',t('基础室外气温','Base outdoor temp'),c.out,-22,4,1,deg)+range('wind',t('风速','Wind speed'),c.wind,0,12,1,'m/s')+range('snow',t('降雪强度','Snowfall level'),c.snow,0,3,1,t('级','lvl'))+'</details>'+
  '<div id="liveSim">'+stats([[t('二次供水','Secondary supply'),f(a.ts),deg,'ts'],[t('二次回水','Secondary return'),f(a.returnT),deg,'rt'],[t('回路流量','Loop flow'),f(a.total),'t/h','total'],[t('三单元室温','Unit 3 temp'),f(a.zone[2]),deg,'third']])+'</div><div id="comparison">'+comparison(s,cur,base,rec)+'</div>'+row('fault',c.fault==='ok'?t('模拟三单元支路阻力增大','Simulate Unit 3 restriction'):t('恢复三单元支路','Clear Unit 3 restriction'),c.fault==='ok'?t('正常','Normal'):t('异常','Restricted'))+row('resetModel',t('重置推演条件','Reset scenario'))+row('method',t('推演依据与限制','Model notes & limits'))+row('resumePlan',t('返回本楼调控方案','Back to building plan'))
  break}
 case 'agent':
  h=head('HEATING ASSISTANT',t('供热助手','Heating assistant'),t('离线示例','Offline'))+'<p>'+t('输入问题或选择一项核查任务。下方结果可联动三维场景。','Ask a question or pick a check below. Results link back to the 3D scene.')+'</p>'+
  '<form class="inline" id="ask"><input type="text" id="q" required maxlength="200" autocomplete="off" placeholder="'+t('如，哪个单元温度最低？','e.g. Which unit is coldest?')+'"><button aria-label="'+t('提交问题','Ask')+'">'+icon('send')+'</button></form>'+
  (s.answer?group(t('核查结果','Result'),'<h4>'+esc(s.question)+'</h4>'+note(esc(s.answer))+ (s.follow?row(s.follow,t('定位关联对象','Locate in 3D'),t('查看详情','Inspect')):'' )+btn('clear',t('清空本次结果','Clear result'),'link')):'')+
  group(t('常用任务','Quick checks'),row('ops',t('哪些楼栋的室温超出范围？','Which buildings are outside target?'),t('运行管控','Operations'))+prompts.map((q,j)=>row('ask'+j,q)).join(''))+
  note(t('按关键词查询本地模拟读数，不发送问题或执行调节。','Keyword lookup against local synthetic readings. Nothing is sent online or dispatched.'))
  break
 case 'results':return summary(s.ops)
 case 'balance':{
  const spread=v=>Math.max(...v.zone)-Math.min(...v.zone)
  h=head('BRANCH COMPARISON',t('单元温差','Unit temperature spread'),t('仿真','Sim'))+
   stats([[t('最高室温','Highest'),f(Math.max(...a.zone)),deg],[t('最低室温','Lowest'),f(Math.min(...a.zone)),deg],[t('单元温差','Spread'),f(spread(a)),deg],[t('目标室温','Target'),f(s.cfg.target),deg]])+
   group(t('24 小时室温变化 · ℃','24-hour unit temps · °C'),chart([0,1,2].map(j=>cur.map(v=>v.zone[j])),units,s.k))+
   note(en?'Sample building at '+clock(s.k)+'. Spread is the gap between the warmest and coldest units.':'当前为 '+clock(s.k)+' 的虚拟样板楼。温差按同一时刻最高与最低单元室温之差计算。')+
   row('ops',t('检查片区告警','Check district alerts'))+row('results',t('查看模拟汇总','Simulation summary'))
  break
 }
 }
 return h
}
export function comparison(s,cur,base,rec){
 let last=(s.cfg.mode==='base'?rec:cur).at(-1),bs=base.at(-1)
 const col=(title,a,b,u,d=1)=>'<div class="row"><small>'+title+'</small><b>'+f(a,d)+' '+u+'</b><span style="flex:0 0 72px;text-align:right">'+f(b,d)+' '+u+'</span></div>'
 return '<div class="notice">'+t('此刻提前调节建议　','Pre-heat suggestion now: ')+'<b data-bind="aheadT">'+f(rec[s.k].want)+'</b> '+deg+' · <b data-bind="aheadFlow">'+f(rec[s.k].plannedFlow)+'</b> t/h</div>'+group(t('24 小时室温对比 · ℃','24-hour indoor comparison · °C'),chart(s.cfg.mode==='manual'?[cur.map(v=>v.mean),base.map(v=>v.mean),rec.map(v=>v.mean)]:[rec.map(v=>v.mean),base.map(v=>v.mean)],s.cfg.mode==='manual'?[t('手动','Manual'),t('固定','Fixed'),t('提前调节','Pre-heat')]:[t('提前调节','Pre-heat'),t('固定策略','Fixed')],s.k)+'<div class="row"><small>'+t('推演结果','Outcome')+'</small><small>'+(s.cfg.mode==='manual'?t('手动设定','Manual'):t('提前调节','Pre-heat'))+'</small><small>'+t('固定策略','Fixed')+'</small></div>'+col(t('末时室温','End temp'),last.mean,bs.mean,deg)+col(t('累计耗热','Heat used'),last.energy,bs.energy,'MWh')+col(t('循环用电','Pump power'),last.power,bs.power,'kWh',0)+'<p>'+t('固定策略采用 42 ℃ 供温、104 t/h 基准流量。实际流量受支路阻力影响。调整参数将从 00 时起重新推演。','Fixed uses a 42 °C supply and 104 t/h base flow. Actual flow depends on branch resistance. Parameter changes restart from 00:00.')+'</p>')
}
