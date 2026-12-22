import {buildingName} from './dispatch.js'
import {overviewOps,operatorPanel,sites} from './operator.js'
import {historyCircuit,series,sampleCount,mae} from './samples.js'
import {f} from './model.js'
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
export const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const btn=(k,t,cls='',title='')=>'<button data-go="'+k+'" class="'+cls+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+t+'</button>'
export const tools=[['in','plus','放大'],['out','minus','缩小'],['spin','orbit','旋转 45°'],['reset','reset','返回写实机位'],['labels','tag','显示或隐藏标注'],['help','help','操作与数据说明']].map(([k,ic,t],i)=>(i===2||i===5?'<hr>':'')+btn(k,icon(ic),'',t)).join('')
export const navs=[['city','供热全景','map'],['ops','运行管控','dispatch'],['station','换热站','plant'],['block','居民末端','house'],['agent','供热助手','bot'],['more','更多','menu']]
export const names={city:'供热片区',station:'01 换热站',block:'示范小区',room:'样板住宅'}
export const stat=(l,v,u='',k='')=>'<div class="stat"><span>'+l+'</span><div class="value"><b '+(k?'data-bind="'+k+'"':'')+'>'+v+'</b><em>'+u+'</em></div></div>'
export const stats=(rows,t='')=>'<div class="stats '+t+'">'+rows.map(z=>stat(...z)).join('')+'</div>'
export const head=(e,n,b='模拟')=>'<div class="eyebrow">'+e+'</div><div class="spread"><h2>'+n+'</h2>'+(b?'<span class="badge">'+b+'</span>':'')+'</div>'
export const group=(t,h)=>'<section class="group">'+(t?'<h3>'+t+'</h3>':'')+h+'</section>'
export const row=(k,t,l='',on=false)=>btn(k,'<span>'+t+'</span><small>'+l+'</small>'+icon('next'),'row'+(on?' on':''))
const note=(t,b=false)=>'<div class="notice'+(b?' brown':'')+'">'+t+'</div>'
export const segment=(arr,sel)=>'<div class="segment">'+arr.map(([k,v])=>btn(k,v,k===sel?'on':'')).join('')+'</div>'
const action=(k,t)=>btn(k,t+icon('next'),'primary wide')
const range=(key,label,v,low,high,step,unit)=>'<label class="control"><span class="spread"><span>'+label+'</span><b id="val-'+key+'">'+v+' '+unit+'</b></span><input type="range" data-key="'+key+'" data-unit="'+unit+'" aria-label="'+label+'" min="'+low+'" max="'+high+'" step="'+step+'" value="'+v+'"></label>'
export const clock=k=>String(Math.floor(k/4)).padStart(2,'0')+':'+String(k%4*15).padStart(2,'0')
const colors=['#008a71','#6386ac','#e38548']
export function chart(series,labels,k=0,u='',stepLabels=['00:00','06:00','12:00','18:00','24:00']){
 const flat=series.flat(),lo=Math.min(...flat),hi=Math.max(...flat),pad=(hi-lo)*.095||.1
 const x=i=>38+i*261/(series[0].length-1),y=t=>96-(t-lo+pad)*84/(hi-lo+2*pad)
 let svg='<div class="key">'+labels.map((l,i)=>'<span><i style="--c:'+colors[i]+'"></i>'+l+'</span>').join('')+'</div><svg class="chart" viewBox="0 0 306 120" font-family="Arial" font-size="10" fill="#637987" role="img" aria-label="'+labels.join('、')+' 曲线">'
 for(let i=0;i<4;i++){
  const v=lo+(hi-lo)*i/3,b=y(v)
  svg+='<path stroke="#dee7eb" stroke-dasharray="3 3" d="M38 '+b+'H299"/><text x="32" y="'+(b+3)+'" text-anchor="end">'+f(v,hi-lo<1?2:hi>100?0:1)+'</text>'
 }
 series.forEach((ar,i)=>{
  let pts=ar.map((v,j)=>x(j).toFixed(1)+','+y(v).toFixed(2)).join(' ')
  svg+='<polyline points="'+pts+'" fill="none" stroke="'+colors[i]+'" stroke-width="'+(i?1.6:2)+'" stroke-linejoin="round" '+(i===1?'stroke-dasharray="4 3"':'')+'/>'
 })
 return svg+stepLabels.map((l,j)=>'<text x="'+(38+261*j/(stepLabels.length-1))+'" text-anchor="'+(j===0?'start':j===stepLabels.length-1?'end':'middle')+'" y="114">'+l+'</text>').join('')+'<line x1="0" x2="0" y1="8" y2="99" stroke="#79909b" stroke-dasharray="2 2" class="cursor" transform="translate('+x(k)+',0)"/></svg>'
}
const simValues=a=>stats([['二次供水',f(a.ts),'℃','ts'],['二次回水',f(a.returnT),'℃','rt'],['回路流量',f(a.total),'t/h','total'],['平均室温',f(a.mean),'℃','mean']])
function unitValues(a,i){return stats([['单元室温',f(a.zone[i]),'℃','zone'],['回水温度',f(a.ret[i]),'℃','ret'],['支路流量',f(a.flow[i]),'t/h','flow'],['支路供温',f(a.entry[i]),'℃','entry']])}
const unitOptions=i=>segment([['unit0','一单元'],['unit1','二单元'],['unit2','三单元']],'unit'+i)
export const prompts=['最近三条投诉涉及哪些单元？','哪个单元室温最低？','三单元流量为什么偏低？','预测和参考值相差多少？']
export const historyHTML=s=>{
 const i=s.day,d=series,unit='℃'
 const ticks=[0,30,60,90].map(index=>d.date[index])
 return head('SYNTHETIC SERIES',historyCircuit,'合成样本')+'<p>二次供水日均温度 · '+sampleCount+' 天</p>'+
 stats([['预测值',f(d.pred[i],2),unit],['参考值',s.reveal?f(d.reference[i],2):'—',unit]])+
 group(d.date[i]+' · '+(s.reveal?'绝对误差 '+f(Math.abs(d.pred[i]-d.reference[i]),2)+' '+unit:'等待核对'),chart(s.reveal?[d.pred,d.reference]:[d.pred],s.reveal?['预测','参考']:['预测'],i,unit,ticks))+
 '<input type="range" aria-label="模拟日" data-key="day" min="0" max="'+(sampleCount-1)+'" value="'+i+'"><div class="spread">'+btn('prevDay','前一天','link')+btn('reveal',s.reveal?'隐藏参考':'查看参考','secondary')+btn('nextDay','后一天','link')+'</div>'+note('两条曲线均由周期函数生成，用于演示误差对比。'+(s.reveal?'平均绝对误差为 '+f(mae,2)+' ℃。':''))+row('prediction','查看热需求曲线','24 小时')
}
function summary(o){
 const earlier=o.before,latest=o.result
 return head('DISTRICT SUMMARY','模拟汇总','模拟日')+
 '<p>原始策略与本地已确认设定均取 20:00 的预测值。整个片区共 '+latest.rows.length+' 栋住宅。</p>'+
 stats([['原始告警',earlier.alerts,'栋'],['调整后告警',latest.alerts,'栋'],['原始均温',f(earlier.avg),'℃'],['调整后均温',f(latest.avg),'℃']])+
 group('预计室温分布', ['偏冷','适温','偏热'].map((label,i)=>row('filter'+i,label,earlier.count[i]+' → '+latest.count[i]+' 栋')).join(''))+
 note('点击分组查看 20:00 分布。仅计入已确认的设定，16:00 的模拟告警保留。')+
 action('ops','进入运行管控')+row('opsLog','调节记录',o.log.length+' 条')
}
export function panel(s,cur,base,rec){
 const a=cur[s.k],i=s.unit,v=s.view,c=s.cfg
 let h=''
 switch(s.pane){
 case 'ops':return operatorPanel(s.ops)
 case 'history':return historyHTML(s)
 case 'overview':
  h=head('HEATING  /  OVERVIEW','供热运行概览','片区仿真')+
  stats([['换热站',3,'座'],['住宅楼',23,'栋'],['公共建筑',3,'栋']],'trio')+
  (!s.visit?overviewOps(s.ops)+sites(s.ops):
   group('示范回路',simValues(a))+group('24 小时热需求',chart([cur.map(o=>o.demand),cur.map(o=>o.load)],['需求估算  kW','供热模拟  kW'],s.k)))+
  action('station','查看 01 换热站')+
  row('prediction','热量需求预测','本地仿真')+row('arch','查看系统架构','感知与决策')+row('results','查看模拟汇总','片区预测')
  break
 case 'source':
  h=head('HEAT SOURCE','热电厂与一次网')+'<p>热源通过一次网向换热站送热，换热后的一次水返回热源。一次网和二次网的水各自循环。</p>'+stats([['室外气温',f(a.out),'℃','out'],['回路需热估算',f(a.demand,0),'kW','need']])+group('需热与供热变化',chart([cur.map(o=>o.demand),cur.map(o=>o.load)],['需求估算','供热模拟'],s.k))+action('prediction','查看热量预测')+row('station','沿一次网到达换热站')
  break
 case 'uses':
  h=head('DEMAND PROFILE','四类用热需求','场景示意')+[['住宅','全天有人居住，保温条件和日照会影响室内温度。'],['商业建筑','营业时段集中，上下班前后的需热量存在差异。'],['学校','上课、周末及寒假采用不同供热安排。'],['医院','需要连续保障，重点关注分区需求和温度稳定性。']].map(([n,t])=>group(n,'<p>'+t+'</p>')).join('')+action('block','查看住宅末端')
  break
 case 'arch':
  h=head('DATA & CONTROL','感知、预测与调控','架构示意')+'<p>选择下方数据来源，了解信息如何进入模型。</p>'+
   ['热源负荷','站点运行','居民室温','气象预报','预测与调控模型'].map((name,j)=>row('arch'+j,name,'',s.arch===j)).join('')+
   note(['历史热量与开栓面积用于估算不同天气下的热需求。','换热站记录供回水温度、压力和流量，并按回路和时间汇总。','排除异常和过时读数，结合有效户数计算反馈，用于校正调控建议。','气温、降雪和风速为热量预测和寒潮前提前调节提供依据。','预测模型估算热量，调控模型给出供温建议，专家规则检查许可和边界。供热助手按关键词查询模拟读数。'][s.arch])+
   action('prediction','查看预测与回测')
  break
 case 'prediction':
  h=head('FORECAST','热量需求预测','仿真')+'<p>以示范回路为对象，根据天气情景估算未来 24 小时的热量需求。</p>'+group('需求估算 · kW',chart([cur.map(o=>o.demand)],['天气情景'],s.k))+row('ops','按楼栋推演调控效果','运行管控')+
  group('当日峰值',stats([['需热峰值',f(Math.max(...cur.map(v=>v.demand)),0),'kW'],['最大负荷',f(Math.max(...cur.map(v=>v.load)),0),'kW']]))+action('history','回放回路供温预测')+row('station','查看换热站调控')
  break
 case 'plant':
  h=head('STATION  /  01','换热站运行','示范站')+'<p>'+clock(s.k)+' · 示范回路模拟读数</p>'+simValues(a)+
   group('热量输送路径','<p>一次网从热源厂向换热站送热，二次网再把热量送到各单元。橙色表示供水，蓝色表示回水。</p>'+
   segment([['pathprimary','一次网'],['pathall','两侧管网'],['pathsecondary','二次网']],s.layer==='管网'?'path'+s.pipeFocus:''))+
   group('供回水温度 · ℃',chart([cur.map(o=>o.ts),cur.map(o=>o.returnT)],['二次供水','二次回水'],s.k))+
   action('site0','查看本站楼栋告警')+row('block','查看楼栋单元','二次网平衡')+row('balance','单元室温对比','本地仿真')+row('history','供温样本回放',historyCircuit)
  break
 case 'block':
 case 'room':
  h=head(v==='room'?'APARTMENT  /  01':'SECONDARY NETWORK',v==='room'?'住宅室温反馈':'楼栋供热平衡','模拟')+group('',unitOptions(i))+unitValues(a,i)+
   row('ops','查看片区室温告警','运行管控')+group('各单元室温 · ℃',chart([0,1,2].map(j=>cur.map(o=>o.zone[j])),['一单元','二单元','三单元'],s.k))+
   (v==='room'?note('住宅室温采用所选单元的模拟平均值。供水温度改变后，热量传递和建筑蓄热会延缓室温变化。')+row('block','返回单元视图'):
   action('room','进入样板住宅'))+row('balance','查看单元温差')
  break
 case 'sim':{
  const manual=c.mode==='manual'
  h=btn('resumePlan',icon('prev')+'返回本楼调控方案','backOps')+head('运行管控　/　24H',buildingName(s.ops.chosen)+' · 寒潮情景','条件对照')+'<p>沿用本楼流量草案。天气与策略仅用于情景对照，返回后继续原工况推演。</p>'+'<div id="time" role="region" aria-label="24 小时寒潮推演"></div>'+group('',segment([['auto','提前调节'],['manual','手动设定'],['base','固定策略']],c.mode))+
  (manual?range('supply','二次供温设定',c.supply,32,58,.5,'℃')+range('flowTarget','基准回路流量',c.flowTarget,70,135,1,'t/h'):'')+
  range('drop','寒潮降温幅度',c.drop,0,18,1,'℃')+range('target','目标室温',c.target,19,25,.5,'℃')+
  '<details '+(s.weather?'open':'')+' id="weather"><summary>室外气温、风速与降雪</summary>'+range('out','基础室外气温',c.out,-22,4,1,'℃')+range('wind','风速',c.wind,0,12,1,'m/s')+range('snow','降雪强度',c.snow,0,3,1,'级')+'</details>'+
  '<div id="liveSim">'+stats([['二次供水',f(a.ts),'℃','ts'],['二次回水',f(a.returnT),'℃','rt'],['回路流量',f(a.total),'t/h','total'],['三单元室温',f(a.zone[2]),'℃','third']])+'</div><div id="comparison">'+comparison(s,cur,base,rec)+'</div>'+row('fault',c.fault==='ok'?'模拟三单元支路阻力增大':'恢复三单元支路',c.fault==='ok'?'正常':'异常')+row('resetModel','重置推演条件')+row('method','推演依据与限制')+row('resumePlan','返回本楼调控方案')
  break}
 case 'agent':
  h=head('HEATING ASSISTANT','供热助手','离线示例')+'<p>输入问题或选择一项核查任务。下方结果可联动三维场景。</p>'+
  '<form class="inline" id="ask"><input type="text" id="q" required maxlength="200" autocomplete="off" placeholder="如，哪个单元温度最低？"><button aria-label="提交问题">'+icon('send')+'</button></form>'+
  (s.answer?group('核查结果','<h4>'+esc(s.question)+'</h4>'+note(esc(s.answer))+ (s.follow?row(s.follow,'定位关联对象','查看详情'):'')+btn('clear','清空本次结果','link')):'')+
  group('常用任务',row('ops','哪些楼栋的室温超出范围？','运行管控')+prompts.map((q,j)=>row('ask'+j,q)).join(''))+
  note('按关键词查询本地模拟读数，不发送问题或执行调节。')
  break
 case 'results':return summary(s.ops)
 case 'balance':{
  const spread=v=>Math.max(...v.zone)-Math.min(...v.zone)
  h=head('BRANCH COMPARISON','单元温差','仿真')+
   stats([['最高室温',f(Math.max(...a.zone)),'℃'],['最低室温',f(Math.min(...a.zone)),'℃'],['单元温差',f(spread(a)),'℃'],['目标室温',f(s.cfg.target),'℃']])+
   group('24 小时室温变化 · ℃',chart([0,1,2].map(j=>cur.map(v=>v.zone[j])),['一单元','二单元','三单元'],s.k))+
   note('当前为 '+clock(s.k)+' 的虚拟样板楼。温差按同一时刻最高与最低单元室温之差计算。')+
   row('ops','检查片区告警')+row('results','查看模拟汇总')
  break
 }
 }
 return h
}
export function comparison(s,cur,base,rec){
 let last=(s.cfg.mode==='base'?rec:cur).at(-1),bs=base.at(-1)
 const col=(title,a,b,u,d=1)=>'<div class="row"><small>'+title+'</small><b>'+f(a,d)+' '+u+'</b><span style="flex:0 0 72px;text-align:right">'+f(b,d)+' '+u+'</span></div>'
 return '<div class="notice">此刻提前调节建议　<b data-bind="aheadT">'+f(rec[s.k].want)+'</b> ℃　<b data-bind="aheadFlow">'+f(rec[s.k].plannedFlow)+'</b> t/h</div>'+group('24 小时室温对比 · ℃',chart(s.cfg.mode==='manual'?[cur.map(v=>v.mean),base.map(v=>v.mean),rec.map(v=>v.mean)]:[rec.map(v=>v.mean),base.map(v=>v.mean)],s.cfg.mode==='manual'?['手动','固定','提前调节']:['提前调节','固定策略'],s.k)+'<div class="row"><small>推演结果</small><small>'+(s.cfg.mode==='manual'?'手动设定':'提前调节')+'</small><small>固定策略</small></div>'+col('末时室温',last.mean,bs.mean,'℃')+col('累计耗热',last.energy,bs.energy,'MWh')+col('循环用电',last.power,bs.power,'kWh',0)+'<p>固定策略采用 42 ℃ 供温、104 t/h 基准流量。实际流量受支路阻力影响。调整参数将从 00 时起重新推演。</p>')
}
