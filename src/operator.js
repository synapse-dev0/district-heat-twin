import {buildingName as name,stationName,siteOf,kinds,hues,units,equal,now,later,level,matches,stationSummary,unitRun} from './dispatch.js'
import {f} from './model.js'
import {btn,row,segment,head,icon,group,chart} from './ui.js'
const amt=(x,precision=0)=>(x>0?'+':'')+f(x,precision)
const dot=j=>'<i class="lamp" style="--tone:'+hues[j]+'"></i>'
const status=(j,text=kinds[j])=>'<span class="state state'+j+'">'+dot(j)+text+'</span>'
const word=per=>amt(per)+'%'
const stamp=ms=>new Date(ms).toLocaleTimeString('zh-CN',{hour12:false})
const values=a=>a.map(word).join(' / ')
const scope='仅在本机仿真中生效'
const button=(id,label)=>btn(id,label+icon('next'),'primary opsGo')
const hour=k=>String(Math.floor(k/4)).padStart(2,'0')+':'+String(k%4*15).padStart(2,'0')
export function keyHTML(m,forecast){
 return '<div class="keytime"><strong>'+hour(m.k)+(forecast?' 预测':'')+'</strong>　模拟楼均室温　·　目标 '+f(m.target)+' ℃</div><div class="keybands">'+
 [kinds[0]+' ＜ '+f(m.target-.5),f(m.target-.5)+' – '+f(m.target+.5),kinds[2]+' ＞ '+f(m.target+.5)].map((t,i)=>'<span>'+dot(i)+t+'</span>').join('')+'</div>'
}
function distribution(m,active){
 return '<div class="hCounts">'+kinds.map((kind,i)=>btn('filter'+i,dot(i)+kind+'<b>'+m.count[i]+'</b>',active===i?'picked':'')).join('')+'</div><div class="hBar">'+m.count.map((n,i)=>'<i style="flex:'+n+';background:'+hues[i]+'"></i>').join('')+'</div>'
}
export function overviewOps(o){
 const m=o.current,d=m.ordered[0]
 return group('室温告警 · 16:00', '<div class="opsSummary"><div class="spread"><b>'+m.alerts+' 栋超出目标范围</b><small>21.5 – 22.5 ℃</small></div>'+
 distribution(m,-1)+btn('ops','进入运行管控'+icon('next'),'primary opsGo')+'</div>'+
 row('home'+d.id,'偏差最大 · '+name(d.id),f(d.value)+' ℃')+
 (o.log.length?row('opsLog','调节记录',o.log.length+' 条'):''))
}
function actions(o){
 return '<div class="opsLinks">'+btn('opsLog','调节记录（'+o.log.length+'）','link')+btn('opsHelp','模拟规则','link')+'</div>'
}
export function sites(o){
 return group('各站供热情况 · 16:00','<div class="sites"><div><span>换热站</span><span>楼均室温</span><span>流量 t/h</span><span>告警</span></div>'+
 [0,1,2].map(i=>{const r=stationSummary(o,i);return btn('site'+i,'<b>0'+(i+1)+' 站</b><span>'+f(r.avg)+'°</span><span>'+f(r.flow,0)+'</span><b>'+r.warn+' 栋</b>')}).join('')+'</div><p>按站点查看所辖楼栋。流量为各楼栋三条支路模拟流量之和。</p>')
}
export function matrix(o){
 const p=o.plan,a=(p.side==='before'?p.base:p.candidate)[p.k]
 return '<div class="measure"><span>支路</span><span>室温</span><span>流量</span><span>回温</span>'+
 units.map((n,i)=>'<b>'+n+'</b><b>'+dot(level(a.zone[i]))+f(a.zone[i])+'°</b><span>'+f(a.flow[i])+'</span><span>'+f(a.ret[i])+'°</span>').join('')+'</div><small>'+hour(p.k)+' '+planTitle(o)+'　·　温度 ℃　流量 t/h</small>'
}
function table(m,rows,o){
 const warning=m.k===now?'当前偏差':'预测偏差'
 return '<div class="heatList"><div class="buildingRow"><span>楼栋 / 站点</span><span>室温</span><span>'+warning+'</span><span></span></div>'+
 (rows.length?rows.map(r=>btn('home'+r.id,'<span>'+dot(r.kind)+name(r.id)+'<small>0'+(siteOf(r.id)+1)+' 站'+(!equal(o.trims[r.id],[0,0,0])?' · 已调待验证':'')+'</small></span><strong>'+f(r.value)+'°</strong><b class="state'+r.kind+'">'+amt(r.delta,1)+'°</b>'+icon('next'),'buildingRow')).join(''):'<p class="empty">当前筛选下没有楼栋。</p>')+'</div>'
}
function fleet(o){
 const m=o.future?o.result:o.current,rows=m.ordered.filter(r=>matches(o,r))
 return head('OPERATIONS','楼栋温度管控','本地模拟')+
 '<div class="opsTimes">'+segment([['opsNow','16:00 当前'],['opsFuture','20:00 预测']],o.future?'opsFuture':'opsNow')+'</div>'+
 '<div class="opsSummary">'+
 '<div class="spread"><b>全区 '+m.alerts+' 栋'+(o.future?'预计':'')+'超出范围</b><small>共 23 栋</small></div>'+
 distribution(m,o.filter)+
 '<div class="spread rangeLine"><small>目标 22.0 ± 0.5 ℃</small><b>'+f(m.min)+' – '+f(m.max)+' ℃</b></div></div>'+
 (o.future?'<p>同一时刻，初始方案有 '+o.before.alerts+' 栋超出范围。预测仅用于比较。</p>':'')+actions(o)+
 '<div class="listFilter">'+btn('filterwarn','告警','filter '+(o.filter==='warn'?'selected':''))+btn('filterall','全部','filter '+(o.filter==='all'?'selected':''))+
 '<select id="siteFilter" aria-label="按换热站筛选">'+[-1,0,1,2].map(x=>'<option value="'+x+'" '+(o.station===x?'selected':'')+'>'+(x<0?'全部换热站':'0'+(x+1)+' 换热站')+'</option>').join('')+'</select></div>'+
 '<p class="pickHint">选择告警楼栋，在三维场景中推演调控效果。</p>'+table(m,rows,o)
}
const back=(id,text)=>btn(id,icon('prev')+text,'backOps')
const flowEditor=o=>'<div class="spread adjustTitle"><h3>支路流量修正</h3>'+btn('suggest','填入建议','link')+'</div>'+
 '<p>相对自动策略的流量修正，从 16:00 起作用于本楼。</p>'+
 units.map((n,i)=>'<label class="valSlider"><span>'+n+'</span><input type="range" min="-40" max="40" step="5" data-trim="'+i+'" aria-label="'+n+'流量修正" value="'+o.draft[i]+'"><b id="trim'+i+'">'+word(o.draft[i])+'</b></label>').join('')+
 '<div class="spread draftTools"><small>现行　'+values(o.trims[o.chosen])+'</small>'+btn('revertDraft','还原现行设定','link')+'</div>'
const cutLink=o=>row('opsCut',o.cut?'返回温度地图':'查看单元剖面',o.cut?'23 栋':'三个单元')
export function planTitle(o){
 const p=o.plan
 return p.side==='before'?'原方案':p.applied?(p.k===now?'执行时刻':'执行后预测'):!o.changed()?(p.k===now?'当前工况':'现行预测'):p.started?'拟用方案':'草案预览'
}
export function planBar(o){
 return '<div class="planTop"><strong id="planLabel"></strong><span id="planTemp"></span>'+
 segment([['planBefore','原方案'],['planAfter',o.plan.applied?'执行后':'拟用方案']],'planAfter')+'</div>'+
 '<div class="planRun">'+btn('planPlay','','','播放或暂停推演')+'<time id="planTime"></time><input data-key="planSeek" id="planSeek" aria-label="推演时刻" type="range" min="'+now+'" max="'+later+'" step="1" value="'+o.plan.k+'">'+btn('planEnd','20:00','','跳至 20:00')+'</div>'+
 '<div class="keybands"><span>'+dot(0)+'偏冷 ＜ 21.5</span><span>'+dot(1)+'21.5 – 22.5 ℃</span><span>'+dot(2)+'偏热 ＞ 22.5</span></div>'
}
export function runButton(o){
 const p=o.plan
 if(o.ready())return button('reviewPlan','核对效果并模拟下发')
 if(p.playing)return btn('planPlay',icon('pause')+'暂停推演','primary opsGo')
 if(p.started&&p.side==='before')return button('planAfter','查看拟用方案')
 if(p.started&&p.k<later)return button('planPlay','继续推演至 20:00')
 return btn('runPlan',icon('play')+(o.changed()?'按调整值仿真推演':'按建议仿真推演')+'　16:00 – 20:00','primary opsGo')
}
function detail(o){
 const r=o.current.rows[o.chosen],id=r.id
 return back('opsList','楼栋温度管控')+head(stationName(id)+'　/　16:00 当前',name(id)+' · '+f(r.value)+' ℃','本地模拟')+
 '<div class="spread unitInfo">'+status(r.kind)+'<small>偏差 '+amt(r.delta,1)+' ℃</small>'+btn('opsCut',o.cut?'返回温度地图':'查看单元剖面','link')+'</div>'+
 '<div id="planAction">'+runButton(o)+'</div>'+
 flowEditor(o)+'<div id="trial">'+trial(o)+'</div>'+
 '<div id="liveMatrix">'+matrix(o)+'</div>'+
 row('sim','24 小时寒潮情景','本楼对照')+actions(o)
}
function trend(p){
 return chart([p.candidate,p.base].map(run=>run.slice(now,later+1).map(v=>v.mean)),[p.applied?'执行后 ℃':'拟用方案 ℃','原方案 ℃'],p.k-now,'',['16:00','17:00','18:00','19:00','20:00'])
}
export function trial(o){
 const p=o.plan
 if(!o.changed()&&!p.applied)return '<p class="planHelp">按建议试算，或自行调整三个单元的流量。三维场景将同步显示未来 4 小时的室温。</p>'
 const a=p.base,b=p.candidate,old=a[later],z=b[later]
 const energy=(z.energy-b[now].energy)-(old.energy-a[now].energy)
 const entered=b.findIndex((v,k)=>k>=now&&k<=later&&level(v.mean)===1)
 const result=entered<0?'未进入适温区间':entered===now?'起始室温适宜':hour(entered)+' 首次进入适温区间'
 const moved=Math.abs(z.mean-22)<Math.abs(old.mean-22)
 const other=o.result.alerts-Number(o.result.rows[p.id].kind!==1)
 const count=v=>other+Number(level(v.mean)!==1)
 return '<div class="trial planTrial"><div class="spread"><strong>20:00 楼均室温预测</strong>'+status(level(z.mean))+'</div>'+
 '<div class="trialMean"><span>原 '+f(old.mean)+'°</span>'+icon('next')+'<b>'+f(z.mean)+' ℃</b></div>'+
 '<div class="spread"><span>'+result+'</span><b>'+amt(energy,2)+' MWh</b></div>'+
 '<div class="spread"><small>目标 21.5 – 22.5 ℃</small><small>4 小时耗热变化</small></div>'+
 trend(p)+'<div class="spread instant" id="instant"></div></div>'+
 '<div class="spread outcome"><small>20:00 片区预测告警</small><b>'+count(old)+' → '+count(z)+' 栋</b></div>'+
 (!p.applied&&!moved?'<p class="warnText">此方案未缩小预测偏差，请核对修正方向。</p>':'')
}
export function instant(o){
 const p=o.plan,k=p.k
 return '<strong>'+hour(k)+'</strong><span>原 '+f(p.base[k].mean)+'°</span><span>'+(p.applied?'执行后 ':'拟用 ')+f(p.candidate[k].mean)+'°</span>'
}
export function reviewHTML(e){
 const a=unitRun(e.id,e.prev),b=unitRun(e.id,e.trim)
 return '<p>'+stationName(e.id)+'　·　'+name(e.id)+'　·　16:00 生效</p>'+
 '<div class="confirmGrid"><span>支路</span><span>原修正</span><span>新修正</span><span>模拟流量 t/h</span>'+
 units.map((u,i)=>'<b>'+u+'</b><span>'+word(e.prev[i])+'</span><b>'+word(e.trim[i])+'</b><span>'+f(a[now].flow[i])+' → '+f(b[now].flow[i])+'</span>').join('')+'</div>'+
 '<div class="notice">20:00 预测楼均室温　'+f(a[later].mean)+' → '+f(b[later].mean)+' ℃</div>'+
 '<p>20:00 单元预测　'+b[later].zone.map(v=>f(v)+'°').join(' / ')+'<br>4 小时耗热变化　'+amt(b[later].energy-a[later].energy,2)+' MWh</p>'+
 (e.action==='apply'&&b[later].zone.some(v=>level(v)!==1)?'<p class="warnText">调节后预计仍有单元超出适温范围，请再次核对。</p>':'')+
 '<p>确认后更新本地模型并记录本次操作。不会向现场发送指令。</p>'+
 '<div class="routeButtons">'+btn('close','取消','secondary')+btn('confirmPlan',e.action==='apply'?'确认模拟下发':'确认撤销','primary')+'</div>'
}
function receipt(o){
 const e=o.log.at(-1),id=e.id,view=o.runs[id],a=o.plan.base,r=view[now]
 const ref=unitRun(id)[now]
 const ok=equal(e.trim,o.trims[id])&&r.flow.every((v,j)=>Math.abs(v-ref.flow[j]*(1+e.trim[j]/100))<.00001)
 return back('ops','返回当前告警')+head(stationName(id)+'　/　'+name(id),e.action==='undo'?'已撤销上次调节':'模拟指令已执行','本地模拟')+
 '<p>16:00 当前室温为 '+f(r.mean)+' ℃。地图默认显示执行后 20:00 的预测，当前告警保留。</p>'+
 '<div class="receiptActions">'+btn('replayPlan','回放调节过程','secondary')+btn('comparePlan','查看 16:00 当前','secondary')+'</div>'+
 trial(o)+cutLink(o)+
 group('16:00 流量回读', '<div class="spread"><span>模拟核对</span>'+status(ok?1:2,ok?'3 条支路一致':'读数不一致')+'</div>'+
 '<div class="readback">'+units.map((u,j)=>'<span>'+u+'</span><b>'+word(e.trim[j])+'</b><span>'+f(a[now].flow[j])+' → '+f(r.flow[j])+' t/h</span>').join('')+'</div>')+
 '<div id="liveMatrix">'+matrix(o)+'</div>'+
 row('opsList','查看全区预测',o.result.alerts+' 栋超出范围')+
 row('home'+id,'继续调整',name(id))+row('opsLog','查看调节记录',o.log.length+' 条')+
 (o.pending.length?row('undoPlan','撤销最近一次调节',name(o.pending.at(-1).id)):'')
}
function history(o){
 return back('ops','返回当前告警')+head('OPERATION LOG','调节记录','本地模拟')+
 '<p>'+(o.saved?'记录保存在当前浏览器，按操作时间倒序排列。':'当前环境仅保留本次会话记录。')+' 所有调节作用于同一模拟日 16:00。</p>'+
 (o.pending.length?button('undoPlan','撤销最近一次调节 · '+name(o.pending.at(-1).id)):'')+
 (o.log.length?o.log.slice().reverse().map((e,j)=>group('#'+String(o.log.length-j).padStart(3,'0')+'　'+name(e.id)+' · '+(e.action==='apply'?'模拟下发':'撤销'),
 '<small>'+new Date(e.at).toLocaleDateString('zh-CN')+' '+stamp(e.at)+'　'+stationName(e.id)+'</small><p>一、二、三单元流量修正</p><b>'+values(e.prev)+' → '+values(e.trim)+'</b><p>20:00 预测楼均室温　'+f(unitRun(e.id,e.prev)[later].mean)+' → '+f(unitRun(e.id,e.trim)[later].mean)+' ℃</p>'+row('home'+e.id,'定位楼栋','查看当前状态'))).join('')+btn('resetOps','清空记录并恢复初始方案','secondary wide'):'<div class="notice">暂无调节记录。选择告警楼栋，试算并确认模拟方案后，记录会出现在这里。</div>')
}
export function operatorPanel(o){
 return ({list:fleet,detail,receipt,log:history})[o.page](o)
}
export const helpOps='<p>片区共 23 栋示范住宅，每栋模拟三条支路。楼均室温为三个单元的平均值。按一位小数判定，低于 21.5 ℃ 为偏冷，高于 22.5 ℃ 为偏热。目标和范围仅为演示设定。</p><p>当前工况固定在寒潮日 16:00。每栋楼使用独立的模拟散热系数。建议按 5% 步长试算流量修正，在 ±40% 内比较 20:00 的单元温度偏差和调整幅度。模型未考虑其他楼栋的水力耦合。</p><p>确认前只预览。确认后核对模拟流量，并按相同时刻比较方案。可按提交逆序撤销。'+scope+'，不连接生产系统。推演每步 15 分钟，原方案和拟用方案采用同一天气与时间。调整参数后需重新推演。</p>'
