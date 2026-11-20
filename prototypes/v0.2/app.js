(function () {
'use strict'
const demo=JSON.parse(JSON.stringify(window.FVII_DEMO||{profiles:[],fictionalTrials:[],snapshotMeta:{loaded:0,channels:[]}}))
const state={profiles:demo.profiles,profileKey:'demo-a',route:'home',sub:'',aiOpen:false,pane:35,drafts:{},saved:[],directory:'未配置（原型演示）',fontLarge:false,filter:{},dialog:null,dialogTrigger:null,labDraft:null,savedByProfile:{},chartWindow:'all',showEvents:true}
const nav=[['home','看板','⌂'],['records','病情整理','▤'],['one-chart','趋势回顾','⌁'],['clinical','临床研究','◇'],['mind-burden','心理与家庭','♡'],['settings','设置','⚙']]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const by=id=>document.getElementById(id)
const profile=()=>state.profiles.find(p=>p.key===state.profileKey)||state.profiles[0]
const nonPrivate=items=>(items||[]).filter(x=>!x.private)
const fmtDate=d=>d||'日期未知'
const count=kind=>(profile()?.entries||[]).filter(x=>x.kind===kind).length
const toast=msg=>{const t=by('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200)}
const pageHead=(k,title,desc)=>`<div class="page-head"><div><p class="kicker">${esc(k)}</p><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="page-actions"><button class="button button-soft" data-ai-draft="${esc(title)}">和 AI 讨论</button></div></div>`
function route(view,sub='') { view=view==='chart'?'one-chart':view==='mind'?'mind-burden':view;sub=sub||(view==='clinical'?'match':view==='settings'?'directory':'');state.route=view;state.sub=sub;const key=view+(sub?'/'+sub:''); if(location.hash!=='#disease-primer') history.pushState({wb:key},'',`#view=${encodeURIComponent(key)}`); render() }
function activeTitle(){return (nav.find(x=>x[0]===state.route)||nav[0])[1]}
function renderShell(){by('top-title').textContent=activeTitle();by('top-status').textContent=`${profile()?.name||'未选择档案'} · 仅回顾，不解读`;by('nav').innerHTML=nav.map(([k,n,i])=>`<button type="button" class="nav-button" data-route="${k}" ${state.route===k?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${i}</span><span>${n}</span></button>`).join('');by('profile-switch').innerHTML=`${esc(profile()?.name||'选择档案')}<small>切换档案 ↗ · ${profile()?.is_demo?'合成示例':'本次会话临时档案'}</small>`;by('ai-pane').hidden=!state.aiOpen;by('pane-splitter').hidden=!state.aiOpen;by('ai-btn').setAttribute('aria-expanded',String(state.aiOpen));by('ai-btn').textContent=state.aiOpen?'收起 AI 对话':'AI 对话';by('workbench').dataset.font=state.fontLarge?'large':'';by('font-btn').setAttribute('aria-pressed',String(state.fontLarge));document.querySelector('.workspace-body').style.setProperty('--pane',state.pane+'%');by('pane-splitter').setAttribute('aria-valuenow',String(state.pane));by('ai-draft').value=state.drafts[state.profileKey]||''}
const records=()=>profile()?.entries||[]
function home(){const p=profile(), e=records(), visible=nonPrivate(e), privateN=e.length-visible.length;return `${pageHead('YOUR STORY','把自己的经历讲清楚','从事件、检查和医生原文开始。数值只作回顾，不替你判断。')}<div class="hero"><div><div class="pill pill-demo">${p?.is_demo?'合成示例档案':'临时原型档案'}</div><h2>${esc(p?.name||'新档案，从第一条记录开始')}</h2><p>整理散落的资料，为下一次复诊留下可核对的时间线。新档案可以从空记录开始。</p></div><div class="hero-stats"><div class="hero-stat"><b>${e.length}</b><span>当前档案记录</span></div><div class="hero-stat"><b>${count('bleed')}</b><span>事件记录</span></div><div class="hero-stat"><b>${count('lab')}</b><span>检查原值</span></div><div class="hero-stat"><b>${privateN}</b><span>私密记录</span></div></div></div><div class="status-card"><div><span class="kicker">疾病概要</span><strong>先天性凝血因子Ⅶ缺乏症，先读公开资料再看自己的记录</strong><p>四段资料：定义 · 指南情况 · 治疗全景 · 发展趋势。中国指南 PDF 与 NMPA 原件尚未取得。</p></div><button type="button" class="button button-soft" data-primer-open data-primer-entry="home">打开疾病概要 ↗</button></div><div class="section-title"><h2>从这里开始</h2><small>每一步都可以回到看板</small></div><div class="grid grid-3">${[['records','病情整理',e.length,'保存事件和报告原文'],['one-chart','趋势回顾',count('lab'),'只连接可比的检查值'],['clinical','临床研究',demo.snapshotMeta.loaded,'登记线索，不是入组资格'],['mind-burden','心理与家庭',count('mind'),'记录生活影响与待问问题']].map(([k,n,v,d])=>`<button type="button" class="card story-card" data-route="${k}"><span class="story-title">${n}</span><span class="num">${v}</span><span class="story-desc">${d}</span><span class="story-go">进入 ${n} →</span></button>`).join('')}</div><div class="section-title"><h2>最近记录</h2><small>${e.length} 条中私密 ${privateN} 条</small></div>${visible.length?`<div class="list">${visible.slice(-4).reverse().map(recordRow).join('')}</div>`:`<div class="empty"><strong>这里还没有可展示的记录</strong><p>从一条事件、检查或待问问题开始。</p><button class="button" data-route="records">去病情整理</button></div>`}`}
function recordRow(x){return `<div class="record"><div class="record-date">${esc(fmtDate(x.date))}</div><div class="record-body"><strong>${esc(x.title||x.kind)}</strong><p>${esc(x.text||((x.rawValue??x.value??'')+(x.unit||''))||'仅有标题')}</p></div><div class="record-meta">${x.private?'<span class="pill pill-private">私密</span>':''}<br>${esc(x.source||'来源未记')}</div></div>`}
function recordsPage(){const e=records(), priv=e.filter(x=>x.private).length;return `${pageHead('MY RECORDS','病情整理','出血事件、检查、治疗和医生计划分开记录；无诊断或严重度自动判读。')}<div class="notice">${e.length} 条中私密 ${priv} 条。私密记录默认排除看板、导出与 AI 上下文。此原型新增记录只在当前页面会话中有效，刷新重置。</div><div class="section-title"><h2>按来源回看</h2><button class="button" data-dialog="record">⋯ 更多 · 手工补一条</button></div>${e.length?`<div class="list">${[...e].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(recordRow).join('')}</div>`:`<div class="empty"><strong>空档案也能开始</strong><p>先记录一件事或一份报告，未知日期可以留空。</p><button class="button" data-dialog="record">＋ 手工补一条</button></div>`}<div class="section-title"><h2>最近报告</h2></div><p class="scroll-hint">表格可横向滚动；未知信息保持留空。</p><div class="table-wrap card"><table><thead><tr><th>日期</th><th>报告/检查</th><th>原值</th><th>方法与机构</th><th>来源</th></tr></thead><tbody>${e.filter(x=>['report','lab'].includes(x.kind)).map(x=>`<tr><td>${esc(fmtDate(x.date))}</td><td>${esc(x.title)}</td><td>${x.rawValue==null&&x.value==null?'—':esc((x.rawValue??x.value)+' '+(x.unit||''))}</td><td>${esc([x.method,x.institution].filter(Boolean).join(' · ')||'未记录')}</td><td>${esc(x.source||'未记录')}</td></tr>`).join('')||'<tr><td colspan="5">没有报告记录；可从「手工补一条」开始。</td></tr>'}</tbody></table></div>`}
function comparableKey(x) {
  const raw=String(x.method||'方法未记录')
  const parts=raw.split('·').map(v=>v.trim()).filter(Boolean)
  const institution=String(x.institution||((parts.length>1)?parts.at(-1):'机构未记录'))
  const method=parts.length>1?parts.slice(0,-1).join(' · '):raw
  return [x.title||'未命名',x.unit||'单位未知',method,institution].join('|')
}
function domainForMetric(all, point) {
  const values=all.filter(x=>x.title===point.title&&x.unit===point.unit).map(x=>Number(x.value)).filter(Number.isFinite)
  return {min:Math.min(...values),max:Math.max(...values)}
}
function smoothPath(xy) {
  // Fritsch–Carlson monotone cubic interpolation. Same-date points have no connecting path.
  if(xy.length<2||xy.some((p,i)=>i>0&&p[0]<=xy[i-1][0]))return ''
  const d=xy.slice(1).map((p,i)=>(p[1]-xy[i][1])/(p[0]-xy[i][0]))
  const m=xy.map((_,i)=>i===0?d[0]:i===xy.length-1?d.at(-1):d[i-1]*d[i]<=0?0:(2*d[i-1]*d[i])/(d[i-1]+d[i]))
  for(let i=0;i<d.length;i++){
    if(d[i]===0){m[i]=0;m[i+1]=0;continue}
    const a=m[i]/d[i],b=m[i+1]/d[i],q=a*a+b*b
    if(q>9){const tau=3/Math.sqrt(q);m[i]=tau*a*d[i];m[i+1]=tau*b*d[i]}
  }
  return xy.slice(1).reduce((path,p,i)=>{
    const left=xy[i],dx=p[0]-left[0]
    return path+` C${(left[0]+dx/3).toFixed(1)} ${(left[1]+m[i]*dx/3).toFixed(1)} ${(p[0]-dx/3).toFixed(1)} ${(p[1]-m[i+1]*dx/3).toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`
  },`M${xy[0][0].toFixed(1)} ${xy[0][1].toFixed(1)}`)
}
function chartBounds(all) {
  const dated=all.map(x=>Date.parse(x.date||'')).filter(Number.isFinite)
  const end=dated.length?Math.max(...dated):Date.now()
  const n=Number(state.chartWindow)
  const start=state.chartWindow==='all'?(dated.length?Math.min(...dated):end):Date.UTC(new Date(end).getUTCFullYear(),new Date(end).getUTCMonth()-n,new Date(end).getUTCDate())
  return {start,end}
}
function spark(series,domain,bounds,w=600,h=118,interactive=true) {
  const pts=[...series].filter(x=>Date.parse(x.date)>=bounds.start&&Date.parse(x.date)<=bounds.end).sort((a,b)=>a.date.localeCompare(b.date))
  const {min,max}=domain,range=max-min||1,left=25,right=w-25,top=20,bottom=h-22
  const denom=bounds.end-bounds.start||1
  const xy=pts.map(x=>[left+((Date.parse(x.date)-bounds.start)/denom)*(right-left),max===min?(top+bottom)/2:bottom-((Number(x.value)-min)/range)*(bottom-top)])
  const path=pts.some(x=>!x.method||(!(x.institution||String(x.method).includes('·')))||/(未知|未记录|未提供|待核)/.test(String(x.method)+' '+String(x.institution||'')))?'':smoothPath(xy)
  const last=pts.at(-1),point=xy.at(-1)
  const label=last?`<text x="${Math.max(30,Math.min(w-5,point[0]+(point[0]>w-75?-8:8))).toFixed(1)}" y="${Math.max(14,Math.min(h-8,point[1]-8)).toFixed(1)}" text-anchor="${point[0]>w-75?'end':'start'}">${esc(last.value)} ${esc(last.unit||'')}</text>`:''
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(pts[0]?.title||'检查')}：${pts.length} 个合成记录点；只连接同单位、方法和机构">${path?`<path d="${path}"></path>`:''}${xy.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"${interactive?` tabindex="0" role="button" data-point-id="${esc(pts[i].id)}" aria-label="查看 ${esc(pts[i].title)} ${esc(pts[i].date)} 的来源"`:''}></circle>`).join('')}${label}</svg>`
}
function eventLane(events,bounds) {
  if(!state.showEvents)return '<p class="muted">事件泳道已隐藏；曲线保持不变。</p>'
  if(!events.length)return '<div class="empty"><strong>这个窗口没有事件</strong><p>检查曲线与事件记录分层显示。</p></div>'
  const span=bounds.end-bounds.start||1
  return `<div class="event-scroll"><div class="event-track" role="group" aria-label="独立的事件与治疗泳道">${events.map(x=>{
    const left=Math.max(2,Math.min(92,((Date.parse(x.date)-bounds.start)/span)*90))
    return `<button type="button" class="event-node" style="left:${left.toFixed(1)}%" data-event-id="${esc(x.id)}" title="${esc(x.title)} · ${esc(x.date)}"><span>${x.kind==='bleed'?'●':x.kind==='treatment'?'◆':'■'}</span><small>${esc(x.date.slice(5))} ${esc(x.title)}</small></button>`
  }).join('')}</div></div>`
}
function chartPage() {
  const all=records().filter(x=>x.kind==='lab'&&x.value!=null&&x.date&&!x.private&&Number.isFinite(Number(x.value)))
  const dated=records().filter(x=>x.date&&!x.private)
  const bounds=chartBounds(dated)
  const labs=all.filter(x=>Date.parse(x.date)>=bounds.start&&Date.parse(x.date)<=bounds.end)
  const groups=all.reduce((acc,x)=>{(acc[comparableKey(x)]??=[]).push(x);return acc},{})
  const keys=Object.keys(groups),events=dated.filter(x=>['bleed','treatment','hospital'].includes(x.kind)&&Date.parse(x.date)>=bounds.start&&Date.parse(x.date)<=bounds.end)
  const windowLabel=new Date(bounds.start).toISOString().slice(0,7)
  const controls=`<div class="tabs" role="group" aria-label="时间窗口">${[['3','近 3 月'],['6','近 6 月'],['12','近 12 月'],['all','全期']].map(([k,label])=>`<button type="button" class="tab" data-chart-window="${k}" aria-pressed="${state.chartWindow===k}">${label}</button>`).join('')}</div>`
  const cards=keys.map((k,i)=>{const s=groups[k],last=[...s].sort((a,b)=>b.date.localeCompare(a.date))[0],domain=domainForMetric(all,last)
    return `<div class="mcard" data-card="${i}"><button class="mcard-toggle" type="button" aria-pressed="false" aria-label="翻转 ${esc(last.title)} 指标卡，查看同组曲线" data-metric="${esc(last.title)}" data-flip="${i}"><span class="mcard-inner"><span class="mcard-face front"><span class="kicker">${esc(last.title)}</span><span class="metric-value">${esc(last.value)} <small>${esc(last.unit||'')}</small></span><span>${esc(fmtDate(last.date))} · ${s.length} 次同组记录</span><span class="metric-source">${esc(k.split('|')[2])} · ${esc(k.split('|')[3])}<br>${esc(last.source||'来源未记')} · 点开看同组曲线 ↻</span></span><span class="mcard-face back" aria-hidden="true" inert><span class="kicker">${esc(last.title)} · 同组回顾</span>${spark(s,domain,bounds,250,82,false)}<span class="metric-source">全期范围 ${domain.min}–${domain.max} ${esc(last.unit||'')} · 点开返回 ↻</span></span></span></button></div>`}).join('')
  const traces=keys.map(k=>{const s=groups[k],domain=domainForMetric(all,s[0]);return `<div class="chart-series"><span class="pill">${esc(k.split('|')[0])} ${esc(k.split('|')[1])} · ${esc(k.split('|')[2])} · ${esc(k.split('|')[3])}</span>${spark(s,domain,bounds)}</div>`}).join('')
  return `${pageHead('ONE CHART','趋势回顾','每个指标按本档案全期自身范围归一化；不同量纲不可直接比较。')}<div class="notice">只回顾，不解读。单位、方法或机构变化即分组断线；单点只画点。窗口以本档案最近记录为终点。</div>${controls}<p class="muted">窗口首月：${windowLabel} · 当前 ${labs.length} 个检查点 / ${events.length} 个事件点</p>${keys.length?`<div class="metric-grid">${cards}</div><div class="section-title"><h2>一图秀</h2><small>${labs.length} 个窗口内检查点 · ${keys.length} 个全期可比组</small></div><div class="card">${labs.length?traces:'<div class="empty"><strong>没有所选指标</strong><p>切换到更长时间窗口查看。</p></div>'}<p class="muted">每个指标按本档案全期 min/max 归一化；不同量纲不可比。同组数据以 Fritsch–Carlson 单调曲线连接。</p></div>`:`<div class="empty"><strong>没有所选指标</strong><p>空档案可先在病情整理里录入检查原值。</p><button class="button" data-route="records">去录入</button></div>`}<div class="section-title"><h2>事件与治疗泳道</h2><button type="button" class="button" data-toggle-events aria-pressed="${state.showEvents}">${state.showEvents?'隐藏':'显示'}事件</button></div>${eventLane(events,bounds)}`
}
function mindPage(){const e=records().filter(x=>x.kind==='mind');return `${pageHead('DAILY LIFE','心理与家庭','把生活影响与想问的问题留在自己的记录里，敏感信息默认私密。')}<div class="notice">这是患者自述记录区，不自动推断心理状态。月经、家庭与儿童代记信息须主动填写并谨慎分享。</div><div class="section-title"><h2>生活影响</h2><button class="button" data-dialog="mind">⋯ 更多 · 手工补一条</button></div>${e.length?`<div class="list">${e.map(recordRow).join('')}</div>`:`<div class="empty"><strong>尚无生活记录</strong><p>写下一件今天受影响的事，或者先准备一个想问的问题。</p><button class="button" data-dialog="mind">＋ 手工补一条</button></div>`}`}
function tabs(which,items){return `<div class="tabs" role="tablist">${items.map(([k,label])=>`<button type="button" class="tab" role="tab" data-sub="${k}" aria-selected="${which===k}">${label}</button>`).join('')}</div>`}
function savedTrials(){return state.savedByProfile[state.profileKey]||[]}
function trialAction(t){const saved=savedTrials().includes(t.key);return `<div class="form-actions"><button type="button" class="button" data-save-trial="${esc(t.key)}" ${saved?'hidden':''}>收藏虚构示例（仅原型）</button><button type="button" class="button" data-unsave-trial="${esc(t.key)}" ${saved?'':'hidden'}>取消收藏</button><button type="button" class="button" data-reject-trial="${esc(t.key)}">暂不收藏</button></div>`}
function trialCard(t,matching=false){const r=matching?window.FVIITrialMatch(t,profile().facts):null;return `<article class="trial-card"><div class="trial-head"><div><span class="pill pill-demo">虚构示例 · 无登记号</span><strong>${esc(t.title)}</strong></div><span class="trial-disclaimer">非真实登记</span></div><p class="muted">疾病文本：${esc(t.condition)} · 状态：${esc(t.status)} · 阶段：${esc(t.phase)} · 地区：${esc(t.region)}</p>${r?`<div class="trial-score"><div class="score-box">${r.pct==null?'—':r.pct+'%'}</div><div><strong>${esc(r.tier)}</strong><div class="muted">${r.fit} / ${r.compared} 项对得上 · ${r.pending} 项待确认 · 不是入组资格</div></div></div>${r.evidence.map(x=>`<div class="evidence-line"><b>${x.mark}</b>${esc(x.label)} ${x.hard?'· 硬性条件':''}<br>记录：${esc(x.actual)}（${esc(x.source)} · ${esc(x.sourceDate||'日期待核')}）· 条件：${esc(x.required)}</div>`).join('')}`:''}${trialAction(t)}</article>`}
function clinicalPage(){
 const sub=state.sub||'match',m=demo.snapshotMeta;
 const header=`${pageHead('CLINICAL RESEARCH','临床研究','登记线索供和医生讨论；字段符合度不是入组资格。')}${tabs(sub,[['match','匹配检查'],['search','条件检索'],['saved','收藏与跟踪']])}<div class="notice warn"><strong>真实候选池口径：</strong>已载 ${m.loaded} 条真实快照 / 返回 0 条；不是全库扫描。快照日期：${m.snapshotDate||'未采集'}。四通道尚未运行。虚构示例独立展示，不计入候选池。</div>`;
 if(sub==='search'){
  const fs=Object.entries(state.filter).filter(([k,v])=>String(v).trim());
  const results=demo.fictionalTrials.filter(t=>fs.every(([k,v])=>{const needle=String(v).trim().toLowerCase();if(k==='keyword')return [t.title,t.condition,t.status,t.phase,t.region].some(x=>String(x||'').toLowerCase().includes(needle));return String(t[k]||'').toLowerCase().includes(needle)}));
  return header+`<div class="card"><h2>按条件检索虚构样片</h2><div class="form-grid">${[['keyword','关键词'],['condition','疾病 / condition 文本'],['status','招募状态'],['phase','登记研究阶段'],['region','地区']].map(([k,l])=>`<label class="field">${l}<input data-filter="${k}" value="${esc(state.filter[k]||'')}" placeholder="输入或留空"></label>`).join('')}</div><p class="muted">只按条件筛选，不掺匹配分数。以下仅演示检索流程，不代表真实召回。</p><div class="form-actions"><button class="button" data-clear-filters>清空条件</button><button class="button button-primary" data-search>检索</button></div></div><div class="empty"><strong>真实快照未采集，返回 0 条</strong><p>相关 0 不代表没有研究；检索词命中才进池。四通道终态待采集。</p></div><div class="section-title"><h2>虚构示例检索结果</h2><small>${results.length} / ${demo.fictionalTrials.length} 条 · 非真实候选</small></div>${results.length?results.map(t=>trialCard(t)).join(''):'<div class="empty">虚构样片也没有命中当前条件；可清空后重试。</div>'}`;
 }
 if(sub==='saved'){const saved=demo.fictionalTrials.filter(t=>savedTrials().includes(t.key));return header+`<div class="notice">收藏仅保存在本次原型内存会话，刷新清空；真实 saved_trial 尚未写入。</div><div class="section-title"><h2>虚构示例收藏</h2><small>${saved.length} 条</small></div>${saved.length?saved.map(t=>trialCard(t)).join(''):'<div class="empty"><strong>还没有虚构示例收藏</strong><p>暂不收藏不会产生记录。</p><button class="button" data-sub="search">去条件检索</button></div>'}`}
 return header+`<div class="grid"><div class="card"><h2>① 建档</h2><p>只用已确认且带来源日期的字段。当前 ${profile().facts.length} 项确认事实；未确认候选不参与。</p>${profile().facts.map(f=>`<p class="pill">${esc(f.key)} · ${esc(f.value)} · ${esc(f.sourceDate)}</p>`).join('')}</div><div class="card"><h2>② 检索 → ③ 匹配 → ④ 呈现/收藏</h2><p>检索按条件排；匹配按符合项 ÷ 已对照项，待确认按 0；少于 2 项不显示百分数。以下结果只用于交互演示。</p><button class="button" data-sub="search">去条件检索</button></div></div><div class="section-title"><h2>虚构匹配样片</h2><small>${demo.fictionalTrials.length} 条 · 不属于真实候选池</small></div>${demo.fictionalTrials.map(t=>trialCard(t,true)).join('')}`;
}
function settingsPage(){let sub=state.sub||'directory';const head=`${pageHead('PREFERENCES','设置','资料目录、隐私规则和临床快照状态分开管理。')}${tabs(sub,[['directory','资料目录'],['privacy','隐私与导出'],['clinical','临床数据库']])}`;if(sub==='privacy')return head+`<div class="card"><h2>三处默认排除私密</h2><p>看板 / 摘要与导出 / AI 上下文均不读取私密记录。当前档案 ${records().length} 条中私密 ${records().filter(x=>x.private).length} 条。</p><p class="muted">原型记录只在内存中。正式版需保存每一历史版本的私密状态，私密转公开也不能泄漏旧原文。</p></div>`;if(sub==='clinical')return head+`<div class="card"><h2>快照与通道终态</h2><p>快照日期：未采集 · 已载真实登记 0 条 · 相关条数未计算。相关 0 不代表没有研究；检索词命中才进池。</p><div class="channel-list">${mChannels()}</div><p class="muted">NOT_RUN 不算 NO_RESULTS；FAILED/TIMEOUT 不算查过。</p></div>`;return head+`<div class="card"><h2>患者资料目录</h2><p>当前目录：<strong id="current-directory">${esc(state.directory)}</strong></p><p>正式版优先调用宿主 uiWorkspace.pickDirectory()，并在服务端复核路径与存储。主目录、桌面、下载根、tmp 均拒绝。</p><button class="button button-primary" id="directory-inline">配置目录</button><p class="muted">此原型未连接患者数据库；浏览器文件夹句柄不能当作 SQLite 路径。取消选择不会覆盖旧目录。</p></div>`}
function mChannels(){return demo.snapshotMeta.channels.map(c=>`<div class="channel">${esc(c.id)}<br><strong>${esc(c.state)}</strong></div>`).join('')}
function render(){renderShell();by('main').innerHTML=`<div class="main-inner">${state.route==='records'?recordsPage():state.route==='one-chart'?chartPage():state.route==='clinical'?clinicalPage():state.route==='mind-burden'?mindPage():state.route==='settings'?settingsPage():home()}</div>`;window.DiseasePrimer?.mount();}
function dialog(title,body){by('dialog-root').innerHTML=`<div class="dialog-backdrop"><div class="dialog" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dialog-head"><h2>${esc(title)}</h2><button type="button" data-close-dialog aria-label="关闭">×</button></div><div class="dialog-content">${body}</div></div></div>`;by('dialog-root').querySelector('input,button')?.focus()}
function closeDialog(){by('dialog-root').innerHTML='';const focus=state.dialogTrigger;state.dialogTrigger=null;(focus?.isConnected?focus:by('profile-switch'))?.focus({preventScroll:true})}
function profileDialog(){dialog('档案管理',`<div class="notice">两套合成档案可切换。自建档案在此原型中仅存内存，刷新重置；正式版须写入 SQLite。</div><div class="list">${state.profiles.map(p=>`<button class="button" data-profile="${esc(p.key)}">${esc(p.name)} · ${p.is_demo?'合成示例':'本次会话临时档案'}</button>`).join('')}</div><h3>新建我的档案</h3><form id="profile-form"><label class="field">档案名称<input name="name" required maxlength="40" placeholder="例如：我的档案"></label><label class="field">标签（可留空）<input name="tag" maxlength="40"></label><div class="form-actions"><button class="button button-primary" type="submit">创建并切换（原型）</button></div></form>`)}
const recordKinds=[['bleed','出血事件'],['lab','检查原值'],['treatment','治疗事实'],['question','待问问题'],['hospital','就诊'],['report','报告索引'],['doc','医生计划'],['mind','生活影响']]
function recordDialog(kind=null){
 if(!kind){dialog('选择记录类型',`<div class="notice">原型记录仅存本次内存会话，刷新重置。</div><div class="list">${recordKinds.map(([k,n])=>`<button type="button" class="button" data-record-kind="${k}">${n}</button>`).join('')}</div>`);return}
 const name=recordKinds.find(x=>x[0]===kind)?.[1]||'记录';
 if(kind==='lab'){dialog('检查原值 · 第 1 步',`<div class="notice">仅原型内存写入；检查数值、单位、方法和机构逐项保留原文。</div><form id="lab-meta-form"><label class="field">检查日期<input type="date" name="date" required></label><label class="field">项目名称<input name="title" required maxlength="60" placeholder="如 FVII:C / Hb"></label><div class="form-actions"><button type="submit" class="button button-primary">继续填写原值</button></div></form>`);return}
 dialog(`手工补充 · ${name}`,`<div class="notice">仅原型内存写入，刷新重置；不代表已保存到 SQLite。</div><form id="record-form"><input type="hidden" name="kind" value="${esc(kind)}"><label class="field">日期（可留空）<input type="date" name="date"></label><label class="field">${name}标题<input name="title" required maxlength="60"></label><label class="field">原文<input name="text" maxlength="500"></label><label class="field">来源<input name="source" maxlength="80" placeholder="例如：本人记录 / 报告原件"></label><label class="field"><span>私密</span><select name="private"><option value="1">私密</option><option value="0">公开在本档案</option></select></label><div class="form-actions"><button class="button button-primary" type="submit">保存到本次原型会话</button></div></form>`)
}
function pointDialog(el){const x=records().find(r=>r.id===el.dataset.pointId);if(!x)return;state.dialogTrigger=el;dialog('检查原值与来源',`<p><strong>${esc(x.title)}</strong> · ${esc(x.date||'日期未知')}</p><p>原值：${esc(x.rawValue??x.value??'未记录')} ${esc(x.unit||'单位未记')}</p><p>方法：${esc(x.method||'未记录')} · 机构：${esc(x.institution||'未记录')}</p><p>来源：${esc(x.source||'未记录')}</p><p class="muted">仅展示记录原文，不作临床解释。</p>`)}
function normalizeDirectoryPath(path){
 const raw=String(path||'').trim().replace(/\\/g,'/');
 if(!raw.startsWith('/')&&!/^[A-Za-z]:\//.test(raw))return null;
 const drive=/^[A-Za-z]:\//.test(raw)?raw.slice(0,2).toUpperCase():'';
 const parts=(drive?raw.slice(2):raw).split('/'),stack=[];
 for(const part of parts){if(!part||part==='.')continue;if(part==='..'){if(!stack.length)return null;stack.pop()}else stack.push(part)}
 return drive?drive+'/'+stack.join('/'):'/'+stack.join('/');
}
function safePath(path){
 const p=normalizeDirectoryPath(path);
 if(!p)return '目录路径必须是可验证的绝对路径';
 const low=p.toLowerCase();
 if(p==='/'||/^[A-Za-z]:\/$/.test(p))return '不能选择系统根目录';
 const home=normalizeDirectoryPath(window.__DSH_HOME_PATH__);
 if(home&&low===home.toLowerCase())return '不能选择主目录';
 const userRoot='(?:/users/[^/]+|/home/[^/]+|[a-z]:/users/[^/]+)';
 if(new RegExp('^'+userRoot+'$','i').test(p))return '不能选择主目录';
 if(new RegExp('^'+userRoot+'/desktop$','i').test(p))return '不能选择桌面';
 if(new RegExp('^'+userRoot+'/downloads$','i').test(p))return '不能选择下载根目录';
 if(/^\/(?:private\/)?(?:tmp|var\/tmp)(?:\/|$)/i.test(p)||/^\/(?:private\/)?var\/folders(?:\/|$)/i.test(p)||/^[A-Za-z]:\/(?:tmp|temp|windows\/temp)(?:\/|$)/i.test(p)||new RegExp('^'+userRoot+'/appdata/local/temp(?:/|$)','i').test(p))return '不能选择 tmp';
 return '';
}
async function chooseDirectory(){const workspace=window.__DSH_BRIDGE__?.uiWorkspace||window.uiWorkspace;const pick=workspace?.pickDirectory;if(typeof pick==='function'){try{const chosen=await pick.call(workspace);if(!chosen){toast('已取消；原目录保持不变');return}const path=typeof chosen==='string'?chosen:chosen.path||chosen.directory||'';const bad=safePath(path);if(bad){toast(bad);return}state.directory=normalizeDirectoryPath(path);toast('原型已记录当前目录；正式版仍需服务端复核与 SQLite 验证');render();return}catch(e){toast('目录选择失败：'+(e?.message||String(e)));return}}if(typeof window.showDirectoryPicker==='function'){try{const handle=await window.showDirectoryPicker();if(!handle)return;toast('已选择浏览器文件夹，但无法取得可验证路径；本原型未真实挂载患者数据库');return}catch(e){toast(e?.name==='AbortError'?'已取消；原目录保持不变':'目录选择失败：'+(e?.message||String(e)));return}}toast('宿主没有目录选择能力；本原型为示意，目录未真实挂载')}
function toggleAi(force){state.aiOpen=force===undefined?!state.aiOpen:force;renderShell();if(state.aiOpen)by('ai-draft').focus({preventScroll:true})}
function draftForPage(topic){const p=profile();const facts=nonPrivate(p.entries).slice(-3).map(x=>`${x.title||x.kind}（${fmtDate(x.date)}，${x.source||'来源未记'}）`).join('；');const prompt=`我想讨论「${topic}」。这是我的记录摘要（只含非私密事实）：${facts||'暂无已确认记录'}。请先帮我整理要向医生核对的问题，不做诊断或治疗建议。`;const existing=state.drafts[p.key]||'';if(existing.trim()){toast('已有草稿，已保留；请自行核对或清空后再带入');toggleAi(true);return}state.drafts[p.key]=prompt;toggleAi(true);toast('提示词已填入草稿，未发送')}
document.addEventListener('click',e=>{
 const point=e.target.closest('[data-point-id]');if(point){pointDialog(point);return}
 const t=e.target.closest('button');if(!t)return;
 if(t.hasAttribute('data-primer-open'))return;
 if(t.dataset.route){route(t.dataset.route);return}
 if(t.dataset.sub){route(state.route,t.dataset.sub);return}
 if(t.dataset.aiDraft){draftForPage(t.dataset.aiDraft);return}
 if(t.id==='ai-btn'){toggleAi();return}
 if(t.id==='ai-close'){toggleAi(false);return}
 if(t.id==='directory-btn'||t.id==='directory-inline'){chooseDirectory();return}
 if(t.id==='font-btn'){state.fontLarge=!state.fontLarge;renderShell();return}
 if(t.id==='profile-switch'||t.id==='new-profile'){profileDialog();return}
 if(t.dataset.dialog){recordDialog(t.dataset.dialog==='mind'?'mind':null);return}
 if(t.dataset.recordKind){recordDialog(t.dataset.recordKind);return}
 if(t.dataset.closeDialog!==undefined){closeDialog();return}
 if(t.dataset.profile){state.profileKey=t.dataset.profile;state.drafts[t.dataset.profile]??='';state.filter={};state.chartWindow='all';state.showEvents=true;closeDialog();route('home');toast('已切换档案；草稿与筛选按档案隔离');return}
 if(t.dataset.chartWindow){state.chartWindow=t.dataset.chartWindow;render();return}
 if(t.hasAttribute('data-toggle-events')){state.showEvents=!state.showEvents;render();return}
 if(t.dataset.eventId){const item=records().find(x=>x.id===t.dataset.eventId);if(item){state.dialogTrigger=t;dialog(item.title,`<p>${esc(item.date||'日期未知')} · ${esc(item.source||'来源未记')}</p><p>${esc(item.text||'无原文')}</p>`)}return}
 if(t.dataset.flip!==undefined){const card=t.closest('.mcard'),on=!card.classList.contains('is-flipped');card.classList.toggle('is-flipped',on);t.setAttribute('aria-pressed',String(on));t.setAttribute('aria-label',on?`翻转 ${t.dataset.metric} 指标卡，返回正面`:`翻转 ${t.dataset.metric} 指标卡，查看同组曲线`);card.querySelector('.back').setAttribute('aria-hidden',String(!on));card.querySelector('.front').setAttribute('aria-hidden',String(on));card.querySelector('.back').inert=!on;card.querySelector('.front').inert=on;return}
 if(t.hasAttribute('data-clear-filters')){state.filter={};render();return}
 if(t.hasAttribute('data-search')){render();toast('虚构示例已按条件筛选；真实候选池仍为 0 条');return}
 if(t.dataset.saveTrial){const key=t.dataset.saveTrial;const arr=savedTrials();if(!arr.includes(key))state.savedByProfile[state.profileKey]=[...arr,key];render();toast('已收藏虚构示例，仅本次原型会话');return}
 if(t.dataset.unsaveTrial){state.savedByProfile[state.profileKey]=savedTrials().filter(k=>k!==t.dataset.unsaveTrial);render();toast('已取消虚构示例收藏');return}
 if(t.dataset.rejectTrial){toast('已暂不收藏；未产生记录');return}
})
document.addEventListener('keydown',e=>{const p=e.target.closest?.('[data-point-id]');if(p&&['Enter',' '].includes(e.key)){e.preventDefault();pointDialog(p)}})
document.addEventListener('submit',e=>{
 if(e.target.id==='profile-form'){e.preventDefault();const fd=new FormData(e.target),name=String(fd.get('name')||'').trim();if(!name)return;const key='user-'+Date.now();state.profiles.push({key,name,is_demo:false,tag:String(fd.get('tag')||''),facts:[],entries:[]});state.profileKey=key;state.drafts[key]='';state.filter={};state.chartWindow='all';state.showEvents=true;closeDialog();route('home');toast('已新建临时原型档案；刷新会重置，尚未写入 SQLite');return}
 if(e.target.id==='lab-meta-form'){e.preventDefault();const fd=new FormData(e.target);state.labDraft={date:String(fd.get('date')||''),title:String(fd.get('title')||'').trim()};dialog('检查原值 · 第 2 步',`<div class="notice">项目：${esc(state.labDraft.title)} · ${esc(state.labDraft.date)}。方法或机构未知时，趋势只画单点不连线。</div><form id="lab-values-form"><label class="field">报告原值<input name="rawValue" inputmode="decimal" required maxlength="40" placeholder="按报告原样填写"></label><label class="field">单位<input name="unit" required maxlength="30"></label><label class="field">检测方法<input name="method" required maxlength="80" placeholder="未知可写“未记录”"></label><label class="field">机构<input name="institution" required maxlength="80" placeholder="未知可写“未记录”"></label><label class="field">来源<input name="source" required maxlength="80" placeholder="报告原件 / 手工摘录"></label><label class="field">私密<select name="private"><option value="0">公开在本档案</option><option value="1">私密</option></select></label><div class="form-actions"><button type="submit" class="button button-primary">保存检查原值</button></div></form>`);return}
 if(e.target.id==='lab-values-form'){e.preventDefault();const fd=new FormData(e.target),rawValue=String(fd.get('rawValue')||'').trim(),numeric=/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(rawValue)?Number(rawValue):null,p=profile();p.entries.push({id:p.key+'-'+Date.now(),kind:'lab',date:state.labDraft.date,title:state.labDraft.title,rawValue,value:numeric,unit:String(fd.get('unit')||''),method:String(fd.get('method')||''),institution:String(fd.get('institution')||''),source:String(fd.get('source')||''),private:String(fd.get('private'))==='1'});state.labDraft=null;closeDialog();render();toast(numeric===null?'原值已保存；非纯数值暂不绘图':'检查原值已加入趋势，刷新会重置');return}
 if(e.target.id==='record-form'){e.preventDefault();const fd=new FormData(e.target),p=profile();p.entries.push({id:p.key+'-'+Date.now(),kind:String(fd.get('kind')),date:String(fd.get('date')||'')||null,title:String(fd.get('title')||''),text:String(fd.get('text')||''),source:String(fd.get('source')||'原型手工录入'),private:String(fd.get('private'))==='1'});closeDialog();render();toast('已加入本次原型会话；刷新重置，未写 SQLite');return}
})
document.addEventListener('input',e=>{if(e.target.id==='ai-draft')state.drafts[state.profileKey]=e.target.value;if(e.target.dataset.filter)state.filter[e.target.dataset.filter]=e.target.value})
by('pane-splitter').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();state.pane=e.key==='Home'?45:e.key==='End'?25:Math.max(25,Math.min(45,state.pane+(e.key==='ArrowLeft'?2:-2)));renderShell()})
let drag=false;by('pane-splitter').addEventListener('pointerdown',e=>{drag=true;by('pane-splitter').setPointerCapture(e.pointerId)});by('pane-splitter').addEventListener('pointermove',e=>{if(!drag)return;const r=document.querySelector('.workspace-body').getBoundingClientRect();state.pane=Math.max(25,Math.min(45,Math.round(100*(r.right-e.clientX)/r.width)));renderShell()});by('pane-splitter').addEventListener('pointerup',()=>drag=false)
window.addEventListener('popstate',()=>{if(location.hash==='#disease-primer')return;const m=location.hash.match(/^#view=(.*)$/);if(m){const [v,s]=decodeURIComponent(m[1]).split('/');state.route=v==='chart'?'one-chart':v==='mind'?'mind-burden':v||'home';state.sub=s||(state.route==='clinical'?'match':state.route==='settings'?'directory':'')}else{state.route='home';state.sub=''}render()})
const m=location.hash.match(/^#view=(.*)$/);if(m){const [v,s]=decodeURIComponent(m[1]).split('/');state.route=v==='chart'?'one-chart':v==='mind'?'mind-burden':v||'home';state.sub=s||(state.route==='clinical'?'match':state.route==='settings'?'directory':'')}
render()
})()
