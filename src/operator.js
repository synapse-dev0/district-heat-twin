import {buildingName as name,stationName,siteOf,kinds,hues,units,equal,now,later,level,matches,stationSummary,unitRun} from './dispatch.js'
import {f} from './model.js'
import {btn,row,segment,head,icon,group,chart} from './ui.js'
import {en,deg,t,plural} from './i18n.js'
const amt=(x,precision=0)=>(x>0?'+':'')+f(x,precision)
const dot=j=>'<i class="lamp" style="--tone:'+hues[j]+'"></i>'
const status=(j,text=kinds[j])=>'<span class="state state'+j+'">'+dot(j)+text+'</span>'
const word=per=>amt(per)+'%'
const stamp=ms=>new Date(ms).toLocaleTimeString(en?'en-GB':'zh-CN',{hour12:false})
const dateStamp=ms=>new Date(ms).toLocaleDateString(en?'en-CA':'zh-CN')
const values=a=>a.map(word).join(' / ')
const subShort=i=>en?'Sub. 0'+(i+1):'0'+(i+1)+' 站'
const scope=t('仅在本机仿真中生效','Local simulation only')
const button=(id,label)=>btn(id,label+icon('next'),'primary opsGo')
const hour=k=>String(Math.floor(k/4)).padStart(2,'0')+':'+String(k%4*15).padStart(2,'0')
export function keyHTML(m,forecast){
 return '<div class="keytime"><strong>'+hour(m.k)+(forecast?t(' 预测',' forecast'):'')+'</strong>'+(en?' · Sim. avg. indoor temp · Target ':'　模拟楼均室温　·　目标 ')+f(m.target)+' '+deg+'</div><div class="keybands">'+
 [kinds[0]+(en?' < ':' ＜ ')+f(m.target-.5),f(m.target-.5)+' – '+f(m.target+.5),kinds[2]+(en?' > ':' ＞ ')+f(m.target+.5)].map((tx,i)=>'<span>'+dot(i)+tx+'</span>').join('')+'</div>'
}
function distribution(m,active){
 return '<div class="hCounts">'+kinds.map((kind,i)=>btn('filter'+i,dot(i)+kind+'<b>'+m.count[i]+'</b>',active===i?'picked':'')).join('')+'</div><div class="hBar">'+m.count.map((n,i)=>'<i style="flex:'+n+';background:'+hues[i]+'"></i>').join('')+'</div>'
}
export function overviewOps(o){
 const m=o.current,d=m.ordered[0]
 return group(t('室温告警 · 16:00','Temperature alerts · 16:00'), '<div class="opsSummary"><div class="spread"><b>'+(en?plural(m.alerts,'building','buildings')+' outside target':m.alerts+' 栋超出目标范围')+'</b><small>21.5 – 22.5 '+deg+'</small></div>'+
 distribution(m,-1)+btn('ops',t('进入运行管控','Open operations')+icon('next'),'primary opsGo')+'</div>'+
 row('home'+d.id,t('偏差最大 · ','Largest gap · ')+name(d.id),f(d.value)+' '+deg)+
 (o.log.length?row('opsLog',t('调节记录','Change log'),en?plural(o.log.length,'entry','entries'):o.log.length+' 条'):''))
}
function actions(o){
 return '<div class="opsLinks">'+btn('opsLog',en?'Change log ('+o.log.length+')':'调节记录（'+o.log.length+'）','link')+btn('opsHelp',t('模拟规则','Simulation rules'),'link')+'</div>'
}
export function sites(o){
 return group(t('各站供热情况 · 16:00','Substations · 16:00'),'<div class="sites"><div><span>'+t('换热站','Substation')+'</span><span>'+t('楼均室温','Avg. temp')+'</span><span>'+t('流量 t/h','Flow t/h')+'</span><span>'+t('告警','Alerts')+'</span></div>'+
 [0,1,2].map(i=>{const r=stationSummary(o,i);return btn('site'+i,'<b>'+subShort(i)+'</b><span>'+f(r.avg)+'°</span><span>'+f(r.flow,0)+'</span><b>'+(en?r.warn:r.warn+' 栋')+'</b>')}).join('')+'</div><p>'+t('按站点查看所辖楼栋。流量为各楼栋三条支路模拟流量之和。','Select a substation to filter its buildings. Flow is the sum of each building’s three simulated branches.')+'</p>')
}
export function matrix(o){
 const p=o.plan,a=(p.side==='before'?p.base:p.candidate)[p.k]
 return '<div class="measure"><span>'+t('支路','Branch')+'</span><span>'+t('室温','Temp')+'</span><span>'+t('流量','Flow')+'</span><span>'+t('回温','Return')+'</span>'+
 units.map((n,i)=>'<b>'+n+'</b><b>'+dot(level(a.zone[i]))+f(a.zone[i])+'°</b><span>'+f(a.flow[i])+'</span><span>'+f(a.ret[i])+'°</span>').join('')+'</div><small>'+hour(p.k)+' '+planTitle(o)+(en?' · Temp °C · Flow t/h':'　·　温度 ℃　流量 t/h')+'</small>'
}
function table(m,rows,o){
 const warning=m.k===now?t('当前偏差','Offset'):t('预测偏差','Forecast')
 return '<div class="heatList"><div class="buildingRow"><span>'+t('楼栋 / 站点','Building / Sub.')+'</span><span>'+t('室温','Temp')+'</span><span>'+warning+'</span><span></span></div>'+
 (rows.length?rows.map(r=>btn('home'+r.id,'<span>'+dot(r.kind)+name(r.id)+'<small>'+subShort(siteOf(r.id))+(!equal(o.trims[r.id],[0,0,0])?t(' · 已调待验证',' · Adjusted'):'')+'</small></span><strong>'+f(r.value)+'°</strong><b class="state'+r.kind+'">'+amt(r.delta,1)+'°</b>'+icon('next'),'buildingRow')).join(''):'<p class="empty">'+t('当前筛选下没有楼栋。','No buildings match this filter.')+'</p>')+'</div>'
}
function fleet(o){
 const m=o.future?o.result:o.current,rows=m.ordered.filter(r=>matches(o,r))
 return head('OPERATIONS',t('楼栋温度管控','Building temperature control'),t('本地模拟','Local simulation'))+
 '<div class="opsTimes">'+segment([['opsNow',t('16:00 当前','16:00 now')],['opsFuture',t('20:00 预测','20:00 forecast')]],o.future?'opsFuture':'opsNow')+'</div>'+
 '<div class="opsSummary">'+
 '<div class="spread"><b>'+(en?m.alerts+(o.future?' projected':'')+' outside target':('全区 '+m.alerts+' 栋'+(o.future?'预计':'')+'超出范围'))+'</b><small>'+t('共 23 栋','of 23 buildings')+'</small></div>'+
 distribution(m,o.filter)+
 '<div class="spread rangeLine"><small>'+t('目标 22.0 ± 0.5 ℃','Target 22.0 ± 0.5 °C')+'</small><b>'+f(m.min)+' – '+f(m.max)+' '+deg+'</b></div></div>'+
 (o.future?'<p>'+(en?'Baseline had '+plural(o.before.alerts,'building','buildings')+' outside target at the same hour. Forecast is for comparison only.':'同一时刻，初始方案有 '+o.before.alerts+' 栋超出范围。预测仅用于比较。')+'</p>':'')+actions(o)+
 '<div class="listFilter">'+btn('filterwarn',t('告警','Alerts'),'filter '+(o.filter==='warn'?'selected':''))+btn('filterall',t('全部','All'),'filter '+(o.filter==='all'?'selected':''))+
 '<select id="siteFilter" aria-label="'+t('按换热站筛选','Filter by substation')+'">'+[-1,0,1,2].map(x=>'<option value="'+x+'" '+(o.station===x?'selected':'')+'>'+(x<0?t('全部换热站','All substations'):en?'Substation 0'+(x+1):'0'+(x+1)+' 换热站')+'</option>').join('')+'</select></div>'+
 '<p class="pickHint">'+t('选择告警楼栋，在三维场景中推演调控效果。','Select an alert building to test a flow change in 3D.')+'</p>'+table(m,rows,o)
}
const back=(id,text)=>btn(id,icon('prev')+text,'backOps')
const flowEditor=o=>'<div class="spread adjustTitle"><h3>'+t('支路流量修正','Branch flow trim')+'</h3>'+btn('suggest',t('填入建议','Use suggestion'),'link')+'</div>'+
 '<p>'+t('相对自动策略的流量修正，从 16:00 起作用于本楼。','Relative to auto control; takes effect at 16:00 for this building.')+'</p>'+
 units.map((n,i)=>'<label class="valSlider"><span>'+n+'</span><input type="range" min="-40" max="40" step="5" data-trim="'+i+'" aria-label="'+(en?n+' flow trim':n+'流量修正')+'" value="'+o.draft[i]+'"><b id="trim'+i+'">'+word(o.draft[i])+'</b></label>').join('')+
 '<div class="spread draftTools"><small>'+t('现行　','Current ')+values(o.trims[o.chosen])+'</small>'+btn('revertDraft',t('还原现行设定','Revert'),'link')+'</div>'
const cutLink=o=>row('opsCut',o.cut?t('返回温度地图','Back to heat map'):t('查看单元剖面','Unit cutaway'),o.cut?t('23 栋','23 buildings'):t('三个单元','3 units'))
export function planTitle(o){
 const p=o.plan
 return p.side==='before'?t('原方案','Current'):p.applied?(p.k===now?t('执行时刻','At apply'):t('执行后预测','After apply')):!o.changed()?(p.k===now?t('当前工况','Now'):t('现行预测','Forecast')):p.started?t('拟用方案','Proposed'):t('草案预览','Draft')
}
export function planBar(o){
 return '<div class="planTop"><strong id="planLabel"></strong><span id="planTemp"></span>'+
 segment([['planBefore',t('原方案','Current')],['planAfter',o.plan.applied?t('执行后','Applied'):t('拟用方案','Proposed')]],'planAfter')+'</div>'+
 '<div class="planRun">'+btn('planPlay','','',t('播放或暂停推演','Play or pause simulation'))+'<time id="planTime"></time><input data-key="planSeek" id="planSeek" aria-label="'+t('推演时刻','Simulation time')+'" type="range" min="'+now+'" max="'+later+'" step="1" value="'+o.plan.k+'">'+btn('planEnd','20:00','',t('跳至 20:00','Jump to 20:00'))+'</div>'+
 '<div class="keybands"><span>'+dot(0)+t('偏冷 ＜ 21.5','Too cold < 21.5')+'</span><span>'+dot(1)+'21.5 – 22.5 '+deg+'</span><span>'+dot(2)+t('偏热 ＞ 22.5','Too warm > 22.5')+'</span></div>'
}
export function runButton(o){
 const p=o.plan
 if(o.ready())return button('reviewPlan',t('核对效果并模拟下发','Review and apply (simulated)'))
 if(p.playing)return btn('planPlay',icon('pause')+t('暂停推演','Pause simulation'),'primary opsGo')
 if(p.started&&p.side==='before')return button('planAfter',t('查看拟用方案','View proposed plan'))
 if(p.started&&p.k<later)return button('planPlay',t('继续推演至 20:00','Continue to 20:00'))
 return btn('runPlan',icon('play')+(o.changed()?t('按调整值仿真推演','Simulate changes'):t('按建议仿真推演','Simulate suggestion'))+(en?' · 16:00–20:00':'　16:00 – 20:00'),'primary opsGo')
}
function detail(o){
 const r=o.current.rows[o.chosen],id=r.id
 return back('opsList',t('楼栋温度管控','Building temperature control'))+head(stationName(id)+(en?' / 16:00 now':'　/　16:00 当前'),name(id)+' · <span style="white-space:nowrap">'+f(r.value)+' '+deg+'</span>',t('本地模拟','Local simulation'))+
 '<div class="spread unitInfo">'+status(r.kind)+'<small>'+t('偏差 ','Offset ')+amt(r.delta,1)+' '+deg+'</small>'+btn('opsCut',o.cut?t('返回温度地图','Back to heat map'):t('查看单元剖面','Unit cutaway'),'link')+'</div>'+
 '<div id="planAction">'+runButton(o)+'</div>'+
 flowEditor(o)+'<div id="trial">'+trial(o)+'</div>'+
 '<div id="liveMatrix">'+matrix(o)+'</div>'+
 row('sim',t('24 小时寒潮情景','24-hour cold snap'),t('本楼对照','Compare'))+actions(o)
}
function trend(p){
 return chart([p.candidate,p.base].map(run=>run.slice(now,later+1).map(v=>v.mean)),[p.applied?t('执行后 ℃','After apply (°C)'):t('拟用方案 ℃','Proposed (°C)'),t('原方案 ℃','Current (°C)')],p.k-now,'',['16:00','17:00','18:00','19:00','20:00'])
}
export function trial(o){
 const p=o.plan
 if(!o.changed()&&!p.applied)return '<p class="planHelp">'+t('按建议试算，或自行调整三个单元的流量。三维场景将同步显示未来 4 小时的室温。','Run the suggestion or adjust unit flows manually. The 3D scene previews the next four hours.')+'</p>'
 const a=p.base,b=p.candidate,old=a[later],z=b[later]
 const energy=(z.energy-b[now].energy)-(old.energy-a[now].energy)
 const entered=b.findIndex((v,k)=>k>=now&&k<=later&&level(v.mean)===1)
 const result=entered<0?t('未进入适温区间','Stays outside target'):entered===now?t('起始室温适宜','Already in range'):en?'First in range at '+hour(entered):hour(entered)+' 首次进入适温区间'
 const moved=Math.abs(z.mean-22)<Math.abs(old.mean-22)
 const other=o.result.alerts-Number(o.result.rows[p.id].kind!==1)
 const count=v=>other+Number(level(v.mean)!==1)
 return '<div class="trial planTrial"><div class="spread"><strong>'+t('20:00 楼均室温预测','20:00 avg. indoor forecast')+'</strong>'+status(level(z.mean))+'</div>'+
 '<div class="trialMean"><span>'+t('原 ','From ')+f(old.mean)+'°</span>'+icon('next')+'<b>'+f(z.mean)+' '+deg+'</b></div>'+
 '<div class="spread"><span>'+result+'</span><b>'+amt(energy,2)+' MWh</b></div>'+
 '<div class="spread"><small>'+t('目标 21.5 – 22.5 ℃','Target 21.5 – 22.5 °C')+'</small><small>'+t('4 小时耗热变化','4-hour heat use change')+'</small></div>'+
 trend(p)+'<div class="spread instant" id="instant"></div></div>'+
 '<div class="spread outcome"><small>'+t('20:00 片区预测告警','District forecast alerts (20:00)')+'</small><b>'+count(old)+' → '+count(z)+(en?'':' 栋')+'</b></div>'+
 (!p.applied&&!moved?'<p class="warnText">'+t('此方案未缩小预测偏差，请核对修正方向。','This change does not reduce the forecast gap. Check the trim direction.')+'</p>':'')
}
export function instant(o){
 const p=o.plan,k=p.k
 return '<strong>'+hour(k)+'</strong><span>'+t('原 ','Cur. ')+f(p.base[k].mean)+'°</span><span>'+(p.applied?t('执行后 ','Applied '):t('拟用 ','Prop. '))+f(p.candidate[k].mean)+'°</span>'
}
export function reviewHTML(e){
 const a=unitRun(e.id,e.prev),b=unitRun(e.id,e.trim)
 return '<p>'+stationName(e.id)+' · '+name(e.id)+' · '+t('16:00 生效','Effective 16:00')+'</p>'+
 '<div class="confirmGrid"><span>'+t('支路','Branch')+'</span><span>'+t('原修正','Previous')+'</span><span>'+t('新修正','New')+'</span><span>'+t('模拟流量 t/h','Sim. flow t/h')+'</span>'+
 units.map((u,i)=>'<b>'+u+'</b><span>'+word(e.prev[i])+'</span><b>'+word(e.trim[i])+'</b><span>'+f(a[now].flow[i])+' → '+f(b[now].flow[i])+'</span>').join('')+'</div>'+
 '<div class="notice">'+t('20:00 预测楼均室温　','20:00 avg. indoor forecast ')+f(a[later].mean)+' → '+f(b[later].mean)+' '+deg+'</div>'+
 '<p>'+t('20:00 单元预测　','20:00 unit forecast: ')+b[later].zone.map(v=>f(v)+'°').join(' / ')+'<br>'+t('4 小时耗热变化　','4-hour heat use change: ')+amt(b[later].energy-a[later].energy,2)+' MWh</p>'+
 (e.action==='apply'&&b[later].zone.some(v=>level(v)!==1)?'<p class="warnText">'+t('调节后预计仍有单元超出适温范围，请再次核对。','At least one unit is still forecast outside target. Please double-check.')+'</p>':'')+
 '<p>'+t('确认后更新本地模型并记录本次操作。不会向现场发送指令。','Confirming updates the local model and logs this change. No command leaves your browser.')+'</p>'+
 '<div class="routeButtons">'+btn('close',t('取消','Cancel'),'secondary')+btn('confirmPlan',e.action==='apply'?t('确认模拟下发','Confirm (simulated)'):t('确认撤销','Confirm undo'),'primary')+'</div>'
}
function receipt(o){
 const e=o.log.at(-1),id=e.id,view=o.runs[id],a=o.plan.base,r=view[now]
 const ref=unitRun(id)[now]
 const ok=equal(e.trim,o.trims[id])&&r.flow.every((v,j)=>Math.abs(v-ref.flow[j]*(1+e.trim[j]/100))<.00001)
 return back('ops',t('返回当前告警','Back to current alerts'))+head(stationName(id)+' / '+name(id),e.action==='undo'?t('已撤销上次调节','Last change undone'):t('模拟指令已执行','Simulated change applied'),t('本地模拟','Local simulation'))+
 '<p>'+(en?'16:00 indoor temp is '+f(r.mean)+' °C. The map defaults to the 20:00 forecast; current alerts stay preserved.':'16:00 当前室温为 '+f(r.mean)+' ℃。地图默认显示执行后 20:00 的预测，当前告警保留。')+'</p>'+
 '<div class="receiptActions">'+btn('replayPlan',t('回放调节过程','Replay'),'secondary')+btn('comparePlan',t('查看 16:00 当前','View 16:00 now'),'secondary')+'</div>'+
 trial(o)+cutLink(o)+
 group(t('16:00 流量回读','16:00 flow readback'), '<div class="spread"><span>'+t('模拟核对','Check')+'</span>'+status(ok?1:2,ok?t('3 条支路一致','All 3 branches match'):t('读数不一致','Mismatch'))+'</div>'+
 '<div class="readback">'+units.map((u,j)=>'<span>'+u+'</span><b>'+word(e.trim[j])+'</b><span>'+f(a[now].flow[j])+' → '+f(r.flow[j])+' t/h</span>').join('')+'</div>')+
 '<div id="liveMatrix">'+matrix(o)+'</div>'+
 row('opsList',t('查看全区预测','District forecast'),en?plural(o.result.alerts,'alert','alerts'):o.result.alerts+' 栋超出范围')+
 row('home'+id,t('继续调整','Keep adjusting'),name(id))+row('opsLog',t('查看调节记录','View change log'),en?plural(o.log.length,'entry','entries'):o.log.length+' 条')+
 (o.pending.length?row('undoPlan',t('撤销最近一次调节','Undo last change'),name(o.pending.at(-1).id)):'')
}
function history(o){
 return back('ops',t('返回当前告警','Back to current alerts'))+head('OPERATION LOG',t('调节记录','Change log'),t('本地模拟','Local simulation'))+
 '<p>'+(o.saved?t('记录保存在当前浏览器，按操作时间倒序排列。','Saved in this browser, newest first.'):t('当前环境仅保留本次会话记录。','Kept for this session only.'))+' '+t('所有调节作用于同一模拟日 16:00。','All changes take effect at 16:00 on the same simulated day.')+'</p>'+
 (o.pending.length?button('undoPlan',t('撤销最近一次调节 · ','Undo last change · ')+name(o.pending.at(-1).id)):'')+
 (o.log.length?o.log.slice().reverse().map((e,j)=>group('#'+String(o.log.length-j).padStart(3,'0')+(en?' ':'　')+name(e.id)+' · '+(e.action==='apply'?t('模拟下发','Applied'):t('撤销','Undone')),
 '<small>'+dateStamp(e.at)+' '+stamp(e.at)+' · '+stationName(e.id)+'</small><p>'+t('一、二、三单元流量修正','Unit 1 / 2 / 3 flow trim')+'</p><b>'+values(e.prev)+' → '+values(e.trim)+'</b><p>'+t('20:00 预测楼均室温　','20:00 avg. indoor forecast ')+f(unitRun(e.id,e.prev)[later].mean)+' → '+f(unitRun(e.id,e.trim)[later].mean)+' '+deg+'</p>'+row('home'+e.id,t('定位楼栋','Locate building'),t('查看当前状态','Current state')))).join('')+btn('resetOps',t('清空记录并恢复初始方案','Clear log and reset'),'secondary wide'):'<div class="notice">'+t('暂无调节记录。选择告警楼栋，试算并确认模拟方案后，记录会出现在这里。','No changes yet. Pick an alert building, simulate a trim, and confirm to record it here.')+'</div>')
}
export function operatorPanel(o){
 return ({list:fleet,detail,receipt,log:history})[o.page](o)
}
export const helpOps=en?
 '<p>The fictional district has 23 residential buildings, each with three parallel branches. Average indoor temperature is the mean of the three units, rounded to one decimal place: below 21.5 °C is too cold, above 22.5 °C is too warm. Targets are for demonstration only.</p><p>The starting state is fixed at 16:00 on a cold-snap day. Each building has its own synthetic heat-loss factor. Suggestions search branch trims in 5% steps within ±40%, balancing 20:00 deviation against adjustment size. Hydraulic coupling between buildings is not modeled.</p><p>Nothing changes until you confirm. After confirming, simulated flows are read back and compared at the same hour, and changes can be undone in reverse order. '+scope+', with no connection to production systems. Each simulation step is 15 minutes under the same weather and clock.</p>':
 '<p>片区共 23 栋示范住宅，每栋模拟三条支路。楼均室温为三个单元的平均值。按一位小数判定，低于 21.5 ℃ 为偏冷，高于 22.5 ℃ 为偏热。目标和范围仅为演示设定。</p><p>当前工况固定在寒潮日 16:00。每栋楼使用独立的模拟散热系数。建议按 5% 步长试算流量修正，在 ±40% 内比较 20:00 的单元温度偏差和调整幅度。模型未考虑其他楼栋的水力耦合。</p><p>确认前只预览。确认后核对模拟流量，并按相同时刻比较方案。可按提交逆序撤销。'+scope+'，不连接生产系统。推演每步 15 分钟，原方案和拟用方案采用同一天气与时间。调整参数后需重新推演。</p>'
