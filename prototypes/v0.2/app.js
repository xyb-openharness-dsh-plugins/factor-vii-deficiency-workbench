(function () {
'use strict'
const demo=JSON.parse(JSON.stringify(window.FVII_DEMO||{profiles:[],fictionalTrials:[],snapshotMeta:{loaded:0,channels:[]}}))
const state={profiles:demo.profiles,profileKey:demo.profiles[0]?.key||'',route:'home',sub:'',aiOpen:false,pane:35,drafts:{},saved:[],directory:'未连接本机资料目录',directoryInfo:null,storageUsage:null,backups:[],online:navigator?.onLine!==false,mineruFile:null,fontLarge:false,filter:{sort:''},dialog:null,dialogTrigger:null,labDraft:null,savedByProfile:{},chartWindow:'all',showEvents:true,api:false,returned:0,trialResults:null,trialOnline:null,settingsTab:'workspace',cfgConsent:false,selectedMetrics:null,trialDetail:null}
const nav=[['home','看板','home'],['records','病情整理','records'],['one-chart','趋势回顾','chart'],['clinical','临床研究','clinical'],['mind-burden','心理与家庭','mind'],['nutrition','营养与支持','nutrition'],['continuity','全程与康复','continuity'],['savedreview','收藏回顾','saved']]
const NAV_ICONS={
 home:'<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
 records:'<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/>',
 chart:'<path d="M4 20V10m5 10V4m5 16v-7m5 7V7"/>',
 clinical:'<path d="M5 4h14v16H5zM9 8h6m-3-3v6M8 16h8"/>',
 mind:'<path d="M12 21s-7-4.7-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.3-7 10-7 10z"/>',
 nutrition:'<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v10M7 12h10"/>',
 continuity:'<path d="M4 18c4-9 12-9 16 0M7 18v-5m10 5v-5M4 21h16"/>',
 saved:'<path d="M6 3h12v18l-6-4-6 4z"/>'
}
const STORY_ICONS={
 records:'<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/>',
 chart:'<path d="M4 20V10m5 10V4m5 16v-7m5 7V7"/>',
 clinical:'<path d="M5 4h14v16H5zM9 8h6m-3-3v6M8 16h8"/>'
}
const ROUTES=['home','records','chart','clinical/match','clinical/search','clinical/saved','mind','nutrition','continuity','savedreview','settings/workspace','settings/mineru','settings/clinical'];
const CFG_TABS=[['workspace','工作区'],['mineru','文档解析（MinerU）'],['clinical','临床数据库']]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const by=id=>document.getElementById(id)
const profile=()=>state.profiles.find(p=>p.key===state.profileKey)||state.profiles[0]
const nonPrivate=items=>(items||[]).filter(x=>!x.private)
const confirmedPublic=items=>(items||[]).filter(x=>!x.private&&x.confirmed!==false)
const fmtDate=d=>d||'日期未知'
const count=kind=>(profile()?.entries||[]).filter(x=>x.kind===kind).length
const isDemo=p=>Boolean(p?.is_demo??p?.isDemo)
const toast=msg=>{const t=by('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200)}
function apiBase(){if(location.protocol==='file:')return null;const m=location.pathname.match(/^(.*)\/ui(?:\/|$)/);return m?m[1].replace(/\/$/,''):null}
async function apiJson(path,options={}){const base=apiBase();if(base==null)throw new Error('本页没有连接本机服务');const r=await fetch(base+path,{credentials:'same-origin',headers:{accept:'application/json','content-type':'application/json',...(options.headers||{})},...options});const body=await r.json().catch(()=>({}));if(!r.ok)throw new Error(body.message||body.error||('HTTP '+r.status));return body}
function applyBootstrap(data){if(!data||!Array.isArray(data.profiles))return false;demo.profiles=data.profiles;demo.snapshotMeta=data.snapshot||demo.snapshotMeta;demo.realTrials=Array.isArray(data.trials)?data.trials:[];state.profiles=data.profiles;state.directory=data.directory?.root||'未选择本机资料目录';state.directoryInfo=data.directory||null;state.storageUsage=data.storageUsage||null;state.backups=Array.isArray(data.backups)?data.backups:[];state.api=true;if(state.profiles.length&&!state.profiles.some(p=>p.key===state.profileKey))state.profileKey=state.profiles[0].key;if(!state.profiles.length)state.profileKey='';for(const p of state.profiles)state.savedByProfile[p.key]=(p.savedTrials||[]).map(x=>`${x.registry}:${x.registryId}`);return true}
async function refreshApi({silent=false}={}){try{const data=await apiJson('/bootstrap');applyBootstrap(data);if(!silent)render();return data}catch(error){if(!silent)toast('本机服务不可用：'+error.message);throw error}}
function postToHost(type,payload={}){if(window.parent===window)return false;window.parent.postMessage({type:'factor-vii-deficiency:'+type,...payload},location.origin==='null'?'*':location.origin);return true}
function openExternal(url){const safe=/^https?:\/\//i.test(String(url||''))?String(url):'';if(!safe){toast('只允许打开 http(s) 登记页');return}if(!state.online){toast('当前离线：官方登记页外链已禁用，联网后再试');return}if(postToHost('open-external',{url:safe}))return;window.open(safe,'_blank','noopener,noreferrer')}
function formatBytes(bytes){const n=Number(bytes);if(!Number.isFinite(n)||n<0)return '未知';if(n<1024)return `${n} B`;if(n<1024*1024)return `${(n/1024).toFixed(1)} KB`;return `${(n/1024/1024).toFixed(1)} MB`}
async function createDatabaseBackup(){if(!state.api){toast('请先在 Desktop 中连接本机资料目录；未创建假备份');return}try{await apiJson('/settings/backups',{method:'POST'});await refreshApi({silent:true});render();toast('备份已创建在所选资料目录的 backups/')}catch(error){toast('备份失败：'+error.message)}}
async function restoreDatabaseBackup(name){if(!state.api){toast('当前未连接本机资料目录；未执行恢复');return}if(!window.confirm(`恢复备份 ${name}？当前数据库会先另存一份安全备份。`))return;try{const result=await apiJson('/settings/backups/restore',{method:'POST',body:JSON.stringify({name})});await refreshApi({silent:true});render();toast(`已恢复 ${result.restored}；恢复前数据库另存为 ${result.safetyBackup}`)}catch(error){render();toast('恢复失败，原数据库已尽力回滚：'+error.message)}}
async function saveProfile(payload){if(!state.api&&apiBase()!=null)await refreshApi({silent:true});if(state.api){const result=await apiJson('/subjects',{method:'POST',body:JSON.stringify(payload)});await refreshApi({silent:true});return result.profileKey}const key='user-'+Date.now();state.profiles.push({key,name:payload.name,is_demo:false,tag:String(payload.tag||''),facts:[],entries:[]});return key}
async function saveRecord(payload){if(state.api){const result=await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/records`,{method:'POST',body:JSON.stringify(payload)});await refreshApi({silent:true});return result.id}const p=profile();const item={...payload,id:p.key+'-'+Date.now()};p.entries.push(item);return item.id}
async function correctRecord(id,payload){if(state.api){const result=await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/records/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify(payload)});await refreshApi({silent:true});return result.record}const p=profile(),index=p.entries.findIndex(x=>x.id===id);if(index<0)throw new Error('记录不存在');const previous=p.entries[index];p.entries[index]={...previous,...payload,revision:Number(previous.revision||1)+1};return p.entries[index]}
async function downloadSummary(){const entries=confirmedPublic(records()),facts=(profile()?.facts||[]).filter(f=>f.confirmed===true&&!f.private);let result;if(state.api){result=await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/export`)}else{result={filename:`${profile()?.name||'我的档案'}-复诊摘要.md`,contentType:'text/markdown; charset=utf-8',includedRecords:entries.length,content:[`# ${profile()?.name||'我的档案'} · 复诊摘要`,'',`- 生成于本页会话内；仅含已确认非私密事实（${entries.length} 条）`,'',...facts.map(f=>`- ${f.key}：${f.value}`),...entries.map(x=>`- ${x.date||'日期未知'}｜${x.title}：${x.text||x.rawValue||''}`)].join('\n')}}const blob=new Blob([result.content],{type:result.contentType||'text/markdown; charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=result.filename||'复诊摘要.md';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(`复诊摘要已导出；仅含已确认非私密事实 ${result.includedRecords??entries.length} 条`)}
async function setRecordPrivacy(id,isPrivate){if(state.api){const result=await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/records/${encodeURIComponent(id)}/privacy`,{method:'PATCH',body:JSON.stringify({private:isPrivate})});await refreshApi({silent:true});return result}const item=records().find(x=>x.id===id);if(!item)throw new Error('记录不存在');item.private=isPrivate;return {recordId:id,private:isPrivate}}
const pageHead=(k,title,desc)=>`<div class="page-head"><div><p class="kicker">${esc(k)}</p><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="page-actions"><button class="button button-soft" data-ai-draft="${esc(title)}">和 AI 讨论</button></div></div>`
function route(view,sub='') { view=view==='chart'?'one-chart':view==='mind'?'mind-burden':view;sub=sub||(view==='clinical'?'match':view==='settings'?'workspace':'');state.route=view;state.sub=sub;const key=view+(sub?'/'+sub:''); if(location.hash!=='#disease-primer') history.pushState({wb:key},'',`#view=${encodeURIComponent(key)}`); render() }
function activeTitle(){return state.route==='settings'?'设置':(nav.find(x=>x[0]===state.route)||nav[0])[1]}
function renderShell(){by('top-title').textContent=activeTitle();by('top-status').textContent=`${profile()?.name||'未选择档案'} · ${state.api?'本机 SQLite':'原型演示'} · ${state.online?'联网':'离线'} · 仅回顾，不解读`;by('network-pill').hidden=state.online;by('network-pill').textContent='离线 · 外链与云解析禁用';by('nav').innerHTML=nav.map(([k,n,i])=>`<button type="button" class="nav-button" data-route="${k}" ${state.route===k?'aria-current="page"':''}><svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS[i]||''}</svg><span>${n}</span></button>`).join('');const profileName=profile()?.name||'选择档案';by('profile-switch').innerHTML=`<span class="profile-avatar" aria-hidden="true">${esc(profileName.slice(0,1))}</span><span>${esc(profileName)}<small>切换档案 ↗ · ${isDemo(profile())?'合成示例':'我的档案'}</small></span>`;by('ai-pane').hidden=!state.aiOpen;by('pane-splitter').hidden=!state.aiOpen;by('ai-btn').setAttribute('aria-expanded',String(state.aiOpen));by('ai-btn').textContent=state.aiOpen?'收起 AI 对话':'AI 对话';by('workbench').dataset.font=state.fontLarge?'large':'';by('font-btn').setAttribute('aria-pressed',String(state.fontLarge));document.querySelector('.workspace-body').style.setProperty('--pane',state.pane+'%');by('pane-splitter').setAttribute('aria-valuenow',String(state.pane));by('ai-draft').value=state.drafts[state.profileKey]||''}
const records=()=>profile()?.entries||[]
function home(){
 const p=profile(),e=records(),visible=confirmedPublic(e),excluded=e.length-visible.length
 const bleeds=visible.filter(x=>x.kind==='bleed'&&x.date).sort((a,b)=>b.date.localeCompare(a.date))
 const lastBleed=bleeds[0]
 const doctor=visible.filter(x=>x.kind==='doc'&&x.text).sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0]
 const lastLab=records().filter(x=>x.kind==='lab').sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0]
 const status=lastBleed?`距上次出血 ${Math.max(0,Math.floor((Date.now()-Date.parse(lastBleed.date))/86400000))} 天`:'出血记录尚未登记'
 return `${pageHead('YOUR STORY','把自己的经历讲清楚','从事件、检查和医生原文开始。数值只作回顾，不替你判断。')}
 <div class="status-card home-status"><div><span class="kicker">当前记录状态</span><strong class="status-count">${esc(status)}</strong><p>最近出血：${esc(lastBleed?.date||'未记录')} · 医生原文：${esc(doctor?.text||'尚未登记')}。这里只复述记录，不判断病情。</p></div><div class="form-actions"><button type="button" class="button button-soft" data-primer-open data-primer-entry="home">打开疾病概要 ↗</button><button type="button" class="button" data-export-summary>导出复诊摘要</button></div></div>
 <div class="action-band"><div><span class="kicker">下一步</span><strong>${e.length?'继续补齐可核对的事实':'从第一条记录开始'}</strong><p>${e.length?'新增记录后，看板、趋势与复诊摘要共用同一份数据。':'新档案可为空；先记录一件事、一项检查或一个待问问题。'}</p></div><div class="form-actions"><button type="button" class="button button-primary" data-dialog="record">＋ 添加记录</button><button type="button" class="button" data-route="clinical">查看临床研究</button></div></div>
 <div class="section-title"><h2>化验速览</h2><small>数量与功能分开看；点开是整页层</small></div><div class="card"><p class="muted">最近一次化验：${esc(lastLab?.title||'未记录')} <b>${esc(lastLab?(lastLab.rawValue??lastLab.value??'—'):'' )}</b> ${esc(lastLab?.unit||'')}（${esc(lastLab?.date||'日期未知')} · ${esc(lastLab?.method||'方法未记录')}）</p><div class="form-actions" style="justify-content:flex-start"><button type="button" class="button" data-open="chart" data-metric="${esc(lastLab?.title||'')}">看数据点详情（整页层）</button><button type="button" class="button" data-open="labs">化验记录（整页层）</button></div><p class="muted">同一指标不同方法/机构不合并；解读归医生。</p></div>

 <div class="section-title"><h2>快捷入口</h2><small>${e.length} 条中私密或未确认 ${excluded} 条</small></div>
 <div class="grid grid-3">${[['records','病情整理',e.length,'保存事件、报告与医生原文'],['one-chart','趋势回顾',count('lab'),'只连接单位、方法、机构可比的检查值'],['clinical','临床研究',demo.snapshotMeta.loaded,'登记线索供讨论，不是入组资格']].map(([k,n,v,d])=>`<button type="button" class="card story-card" data-route="${k}"><span class="story-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${STORY_ICONS[k]}</svg></span><span class="story-title">${n}</span><span class="num">${v}</span><span class="story-desc">${d}</span><span class="story-go">进入 ${n} →</span></button>`).join('')}</div>
 <div class="section-title"><h2>最近报告</h2><small>点报告名看详情（整页层）；未知信息保持留空</small></div><div class="table-wrap card"><table><thead><tr><th>日期</th><th>报告/检查</th><th>原值</th><th>方法与机构</th><th>来源</th></tr></thead><tbody>${e.filter(x=>['report','lab'].includes(x.kind)).slice(-5).reverse().map(x=>`<tr><td>${esc(fmtDate(x.date))}</td><td><button type="button" class="linkish" data-open="report" data-id="${esc(x.id)}">${esc(x.title)}</button></td><td>${x.rawValue==null&&x.value==null?'—':esc((x.rawValue??x.value)+' '+(x.unit||''))}</td><td>${esc([x.method,x.institution].filter(Boolean).join(' · ')||'未记录')}</td><td>${esc(x.source||'未记录')}</td></tr>`).join('')||'<tr><td colspan="5">没有报告记录；去「病情整理」添加。</td></tr>'}</tbody></table></div><p class="scroll-hint">表格可横向滚动。</p>
 <div class="section-title"><h2>最近记录</h2><small>${e.length} 条中私密或未确认 ${excluded} 条</small></div>${visible.length?`<div class="list">${visible.slice(-4).reverse().map(recordRow).join('')}</div>`:`<div class="empty"><strong>这里还没有可展示的已确认记录</strong><p>从一条事件、检查或待问问题开始。</p><button class="button" data-route="records">去病情整理</button></div>`}`
}
function recordRow(x){return `<div class="record"><div class="record-date">${esc(fmtDate(x.date))}</div><div class="record-body"><strong>${esc(x.title||x.kind)}</strong><p>${esc(x.text||((x.rawValue??x.value??'')+(x.unit||''))||'仅有标题')}</p><small class="muted">版本 v${esc(x.revision||1)} · ${esc(x.source||'来源未记')}</small></div><div class="record-meta">${x.private?'<span class="pill pill-private">私密</span>':'公开在本档案'}<br><button type="button" class="quiet-link" data-toggle-private="${esc(x.id)}">${x.private?'转为非私密':'设为私密'}</button><br><button type="button" class="quiet-link" data-record-history="${esc(x.id)}">查看历史</button></div></div>`}
function recordsPage(){const e=records(),privateN=e.filter(x=>x.private).length,unconfirmed=e.filter(x=>!x.private&&x.confirmed===false).length;return `${pageHead('MY RECORDS','病情整理','出血事件、检查、治疗和医生计划分开记录；无诊断或严重度自动判读。')}<div class="notice"><span>${e.length} 条中私密 ${privateN} 条、未确认 ${unconfirmed} 条；看板、导出与 AI 上下文只收已确认非私密记录。</span><button type="button" class="button" data-export-summary>导出复诊摘要</button></div><div class="entry-strip"><div><strong>＋ 添加记录</strong><p class="muted">只保留一个主编辑入口；按类型快速添加放在次级菜单。</p></div><div class="data-actions"><button type="button" class="button button-primary" data-dialog="record">＋ 添加记录</button><details class="secondary-add"><summary>按类型快速添加</summary><div class="data-actions">${recordKinds.map(([k,n])=>`<button type="button" class="button" data-record-kind="${k}">${n}</button>`).join('')}</div></details></div></div><div class="section-title"><h2>按来源回看</h2><span class="muted">更正新增 record_revision，原文旧版本不覆盖</span></div>${e.length?`<div class="list">${[...e].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(recordRow).join('')}</div>`:`<div class="empty"><strong>空档案也能开始</strong><p>先记录一件事或一份报告，未知日期可以留空。</p><button class="button" data-dialog="record">＋ 添加记录</button></div>`}<div class="section-title"><h2>最近报告</h2></div><p class="scroll-hint">表格可横向滚动；未知信息保持留空。</p><div class="table-wrap card"><table><thead><tr><th>日期</th><th>报告/检查</th><th>原值</th><th>方法与机构</th><th>来源</th></tr></thead><tbody>${e.filter(x=>['report','lab'].includes(x.kind)).map(x=>`<tr><td>${esc(fmtDate(x.date))}</td><td><button type="button" class="linkish" data-open="report" data-id="${esc(x.id)}">${esc(x.title)}</button></td><td>${x.rawValue==null&&x.value==null?'—':esc((x.rawValue??x.value)+' '+(x.unit||''))}</td><td>${esc([x.method,x.institution].filter(Boolean).join(' · ')||'未记录')}</td><td>${esc(x.source||'未记录')}</td></tr>`).join('')||'<tr><td colspan="5">没有报告记录；可从上方「＋ 添加记录」开始。</td></tr>'}</tbody></table></div><div class="section-title"><h2>就医信息与联系方式</h2><small>支持多家医院，逐条记录，不做合并；修改即新增版本</small></div>${e.filter(x=>x.kind==='hospital').length?`<div class="grid">${e.filter(x=>x.kind==='hospital').map(x=>`<div class="card"><h3>${esc(x.title)}</h3><p>${esc(x.text||'联系方式待补')}</p><p class="muted">${esc(x.source||'来源未记')} · v${esc(x.revision||1)}</p><button type="button" class="button" data-record-history="${esc(x.id)}">查看历史 / 更正</button></div>`).join('')}</div>`:`<div class="empty"><strong>还没有就医信息</strong><p>可记录医院、科室、电话或出处引用，并继续添加其他医院。</p><button type="button" class="button" data-record-kind="hospital">＋ 添加就医信息</button></div>`}`}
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
function metricCategory(key){
  const title=String(key.split('|')[0]||'')
  if(/FVII|PT|INR|凝血/i.test(title))return '凝血因子与凝血筛查'
  if(/Hb|Ferritin|PLT|血常规|铁/i.test(title))return '血象与铁代谢'
  return '其他检查'
}
function chartPage() {
  const all=confirmedPublic(records()).filter(x=>x.kind==='lab'&&x.value!=null&&x.date&&Number.isFinite(Number(x.value)))
  const dated=confirmedPublic(records()).filter(x=>x.date)
  const bounds=chartBounds(dated)
  const labs=all.filter(x=>Date.parse(x.date)>=bounds.start&&Date.parse(x.date)<=bounds.end)
  const groups=all.reduce((acc,x)=>{(acc[comparableKey(x)]??=[]).push(x);return acc},{})
  const keys=Object.keys(groups),events=dated.filter(x=>['bleed','treatment','hospital'].includes(x.kind)&&Date.parse(x.date)>=bounds.start&&Date.parse(x.date)<=bounds.end)
  const windowLabel=new Date(bounds.start).toISOString().slice(0,7)
  const controls=`<div class="tabs" role="group" aria-label="时间窗口">${[['3','近 3 月'],['6','近 6 月'],['12','近 12 月'],['all','全期']].map(([k,label])=>`<button type="button" class="tab" data-chart-window="${k}" aria-pressed="${state.chartWindow===k}">${label}</button>`).join('')}</div>`
  const cards=keys.map((k,i)=>{const s=groups[k],last=[...s].sort((a,b)=>b.date.localeCompare(a.date))[0],domain=domainForMetric(all,last)
    return `<div class="mcard" data-card="${i}"><button class="mcard-toggle" type="button" aria-pressed="false" aria-label="翻转 ${esc(last.title)} 指标卡，查看同组曲线" data-metric="${esc(last.title)}" data-flip="${i}"><span class="mcard-inner"><span class="mcard-face front"><span class="kicker">${esc(last.title)}</span><span class="metric-value">${esc(last.value)} <small>${esc(last.unit||'')}</small></span><span>${esc(fmtDate(last.date))} · ${s.length} 次同组记录</span><span class="metric-source">${esc(k.split('|')[2])} · ${esc(k.split('|')[3])}<br>${esc(last.source||'来源未记')} · 点开看同组曲线 ↻</span></span><span class="mcard-face back" aria-hidden="true" inert><span class="kicker">${esc(last.title)} · 同组回顾</span>${spark(s,domain,bounds,250,82,false)}<span class="metric-source">全期范围 ${domain.min}–${domain.max} ${esc(last.unit||'')} · 点开返回 ↻</span></span></span></button></div>`}).join('')
  const chosen=keys.filter(k=>(state.selectedMetrics||keys.slice(0,4)).includes(k))
  const colors=['#28745b','#b95023','#2f6f9f','#9a6b18']
  const traces=chosen.map((k,i)=>{const s=groups[k],domain=domainForMetric(all,s[0]);return `<div class="chart-series" style="--series-color:${colors[i%colors.length]}"><span class="pill"><span class="rail-dot" style="--dot:${colors[i%colors.length]}"></span>${esc(k.split('|')[0])} ${esc(k.split('|')[1])} · ${esc(k.split('|')[2])} · ${esc(k.split('|')[3])}</span>${spark(s,domain,bounds)}</div>`}).join('')
  const metricGroups=keys.reduce((acc,key)=>{(acc[metricCategory(key)]??=[]).push(key);return acc},{})
  const metricRail=`<aside class="chart-rail" aria-label="选择指标"><h3>时间范围</h3>${controls.replace('class="tabs"','class="tabs rail-window"')}<h3>选择指标</h3><p class="muted">按指标分类分组，色点对应曲线，最多同时显示 4 条。</p>${Object.entries(metricGroups).map(([group,items])=>`<section class="rail-group" aria-label="${esc(group)}"><h4>${esc(group)}</h4>${items.map(k=>{const i=keys.indexOf(k),active=(state.selectedMetrics||keys.slice(0,4)).includes(k),label=`${k.split('|')[0]} · ${k.split('|')[1]}`,last=[...groups[k]].sort((a,b)=>b.date.localeCompare(a.date))[0];return `<label class="rail-check"><input type="checkbox" data-chart-metric="${esc(k)}" ${active?'checked':''}> <span><span class="rail-dot" style="--dot:${colors[i%colors.length]}"></span>${esc(label)}<small>最近 ${esc(last.value)} ${esc(last.unit||'')} · ${esc(fmtDate(last.date))}</small></span></label>`}).join('')}</section>`).join('')||'<p class="muted">当前档案还没有可绘图检查。</p>'}<h3>显示内容</h3><label class="rail-check"><input type="checkbox" data-rail-events ${state.showEvents?'checked':''}> <span>显示事件与治疗节点</span></label></aside>`
  const excluded=records().length-confirmedPublic(records()).length
  return `${pageHead('ONE CHART','趋势回顾','每个指标按本档案全期自身范围归一化；不同量纲不可直接比较。')}<div class="notice">只回顾，不解读。私密或未确认 ${excluded} 条不含；单位、方法或机构变化即分组断线；单点只画点。窗口以本档案最近记录为终点。</div><div class="chart-layout">${metricRail}<div class="chart-main"><p class="muted">窗口首月：${windowLabel} · 当前 ${labs.length} 个检查点 / ${events.length} 个事件点</p>${keys.length?`<div class="metric-grid">${cards}</div><div class="section-title"><h2>一图秀</h2><small>${labs.length} 个窗口内检查点 · 当前显示 ${chosen.length} 个全期可比组</small></div><div class="card">${chosen.length?traces:'<div class="empty"><strong>还没有选择指标</strong><p>在左侧勾选最多 4 条曲线。</p></div>'}<p class="muted">每个指标按本档案全期 min/max 归一化；不同量纲不可比。同组数据以 Fritsch–Carlson 单调曲线连接。</p></div>`:`<div class="empty"><strong>没有所选指标</strong><p>空档案可先在病情整理里录入检查原始数值。</p><button class="button" data-route="records">去录入</button></div>`}<div class="section-title"><h2>事件与治疗泳道</h2><button type="button" class="button" data-toggle-events aria-pressed="${state.showEvents}">${state.showEvents?'隐藏':'显示'}事件</button></div>${eventLane(events,bounds)}</div></div>`
}
function mindPage(){const e=records().filter(x=>x.kind==='mind');return `${pageHead('DAILY LIFE','心理与家庭','把生活影响与想问的问题留在自己的记录里，敏感信息默认私密。')}<div class="notice">这是患者自述记录区，不自动推断心理状态。月经、家庭与儿童代记信息须主动填写并谨慎分享。</div><div class="section-title"><h2>生活影响</h2><button class="button" data-dialog="mind">⋯ 更多 · 手工补一条</button></div>${e.length?`<div class="list">${e.map(recordRow).join('')}</div>`:`<div class="empty"><strong>尚无生活记录</strong><p>写下一件今天受影响的事，或者先准备一个想问的问题。</p><button class="button" data-dialog="mind">＋ 手工补一条</button></div>`}`}
function tabs(which,items){return `<div class="tabs" role="tablist">${items.map(([k,label])=>`<button type="button" class="tab" role="tab" data-sub="${k}" aria-selected="${which===k}">${label}</button>`).join('')}</div>`}
function savedTrials(){return state.savedByProfile[state.profileKey]||[]}
function realTrialKey(t){return t.fictional?`fictional:${t.key}`:`${t.registry||t.sourceId||t.source||'registry'}:${t.registryId||t.id||t.trialId||''}`}
function officialTrialUrl(t){return t.officialUrl||t.sourceUrl||t.registryUrl||''}
function evidenceBlocks(r){
 const rows=r.evidence||[],priority=rows.filter(x=>x.mark!=='✓'),matched=rows.filter(x=>x.mark==='✓')
 const line=x=>`<div class="evidence-line"><b>${x.mark}</b>${esc(x.label)}${x.hard?' · 硬性条件':''}<br>记录里是：${esc(x.actual)}（${esc(x.source)} · ${esc(x.sourceDate||'日期待核')}）· 条件要求：${esc(x.required)}</div>`
 return `${priority.length?priority.map(line).join(''):'<p class="muted">没有不符或待确认项。</p>'}${matched.length?`<details><summary>已对得上的字段 ${matched.length} 项</summary>${matched.map(line).join('')}</details>`:''}`
}
function unstructuredBlocks(r){
 const rows=r.unstructured||[]
 return rows.length?`<div class="notice warn"><strong>条目无法结构化，需人工核对</strong>${rows.map(x=>`<p>${esc(x.label)}${x.hard?' · 硬性条件':''}：${esc(x.required)}</p>`).join('')}</div>`:''
}
function clinicalDecisionBlocks(r){return `<div class="clinical-decisions"><div><span>登记字段符合度</span><b>${r.pct==null?'—':r.pct+'%'}</b><small>${esc(r.tier)}</small></div><div><span>对照分母</span><b>${r.fit} / ${r.compared}</b><small>待确认 ${r.pending} 项按 0 计</small></div><div><span>硬性条件</span><b>${r.hardFail?'有不符':'未发现不符'}</b><small>只做字段对照</small></div></div>`}
function trialAction(t){
 if(t.fictional)return `<div class="form-actions"><button type="button" class="button" data-open-trial="${esc(realTrialKey(t))}">查看证据链</button><button type="button" class="button" disabled>虚构样片不可收藏</button><button type="button" class="button" data-reject-trial>暂不收藏</button></div>`
 const key=realTrialKey(t),saved=savedTrials().includes(key),savedItem=(profile()?.savedTrials||[]).find(x=>x.registry+':'+x.registryId===key),follow=savedItem?.followState||'saved'
 return `<div class="form-actions"><button type="button" class="button" data-open-trial="${esc(key)}">查看证据链</button><button type="button" class="button" data-save-trial="${esc(key)}" ${saved?'hidden':''}>收藏到本机</button><button type="button" class="button" data-unsave-trial="${esc(key)}" ${saved?'':'hidden'}>取消收藏</button>${saved?`<label class="inline-field">跟踪状态<select data-saved-state="${esc(key)}"><option value="saved" ${follow==='saved'?'selected':''}>仅收藏</option><option value="following" ${follow==='following'?'selected':''}>在跟</option><option value="preparing" ${follow==='preparing'?'selected':''}>准备问</option><option value="archived" ${follow==='archived'?'selected':''}>已归档</option></select></label>`:''}<button type="button" class="button" data-reject-trial>暂不收藏</button></div>`
}
function trialCard(t,matching=false){
 const r=matching?window.FVIITrialMatch(t,(profile().facts||[]).filter(f=>!f.private)):null
 const registry=t.registry||t.sourceId||t.source||'登记来源'
 const registryId=t.registryId||t.id||t.trialId||'登记号未提供'
 const phases=(t.phase||t.phases||[]).join?.(' / ')||t.phase||'未提供'
 const countries=(t.countries||t.region||[]).join?.(' / ')||t.region||'未提供'
 const status=t.recruitmentStatus||t.status||'未核实'
 const centerText=window.FVIITrialCenterCount(t)
 const official=officialTrialUrl(t)
 const hardTags=(r?.evidence||[]).filter(x=>x.hard).map(x=>`<span class="pill hard-pill">${esc(x.label)} ${x.mark}</span>`).join('')||'<span class="pill">硬性条件未结构化</span>'
 const score=r&&!r.rankingBlocked?`<div class="score-box"><b>${r.pct==null?'—':r.pct+'%'}</b><small>登记字段符合度</small><em>${r.fit} / ${r.compared} 项对得上 · ${r.pending} 项待确认</em></div>`:'<div class="score-box blocked"><b>—</b><small>不排名</small><em>疾病字段未确认</em></div>'
 return `<article class="trial-card"><div class="trial-head trial-head-grid">${r?score:`<div class="score-box neutral"><b>↗</b><small>候选线索</small><em>只按检索条件呈现</em></div>`}<div class="trial-title-block"><span class="pill ${t.fictional?'pill-demo':'pill-real'}">${t.fictional?'虚构示例 · 无登记号':esc(registry)+' · '+esc(registryId)}</span><strong>${esc(t.publicTitle||t.title||'标题未提供')}</strong><p>状态 ${esc(status)} · 阶段 ${esc(phases)} · 地区 ${esc(countries)} · 中心数 ${esc(centerText)} · 申办方 ${esc(t.sponsor||t.sponsorOrInstitution||'未提供')}</p></div><div class="hard-tags" aria-label="硬性条件">${hardTags}</div></div><p class="muted">疾病文本：${esc((t.conditionOrDisease||t.condition||[]).join?.(' / ')||t.condition||'未提供')} · 登记状态未核实</p>${r?r.rankingBlocked?`<div class="notice warn"><strong>整页不排名：</strong>当前档案缺少已确认且有来源日期的疾病字段。先到建档区补充，再回来核对。</div>${unstructuredBlocks(r)}`:`${clinicalDecisionBlocks(r)}${evidenceBlocks(r)}${unstructuredBlocks(r)}<p class="muted">本机快照只存登记的结构化字段，入排标准请到官方登记页核对；登记状态未核实，快照会过期。药物靶点不进分母。</p>`:''}${official?`<p><button type="button" class="button button-soft" data-open-external="${esc(official)}" ${state.online?'':'disabled title="当前离线，外链已禁用"'}>打开官方登记页 ↗</button></p>`:''}<p class="trial-disclaimer">字段符合度只是线索；<b>不是入组资格</b>；入排标准请到官方登记页核对。</p>${trialAction(t)}</article>`
}
function localRealSearch(){
 const fs=Object.entries(state.filter).filter(([k,v])=>k!=='sort'&&String(v).trim())
 const rows=demo.realTrials.filter(t=>fs.every(([k,v])=>{const needle=String(v).trim().toLowerCase();const values=k==='keyword'?[t.title,t.publicTitle,t.conditionOrDisease,t.interventions]:k==='condition'?[t.conditionOrDisease]:k==='target'?[t.interventions]:k==='status'?[t.recruitmentStatus]:k==='phase'?[t.phase]:[t.countries];return values.flatMap(x=>Array.isArray(x)?x:[x]).some(x=>String(x||'').toLowerCase().includes(needle))}))
 const field=state.filter.sort,read=t=>field==='phase'?(t.phase||[]).join?.(' ')||t.phase:field==='region'?(t.countries||[]).join?.(' ')||t.region:field==='status'?t.recruitmentStatus:t.publicTitle||t.title
 return field?rows.sort((a,b)=>String(read(a)||'').localeCompare(String(read(b)||''),'zh-CN')):rows
}
function clinicalPage(){
 const sub=state.sub||'match',m=demo.snapshotMeta;
 const failed=(m.channels||[]).filter(c=>c.state==='FAILED').map(c=>c.id).join(' / ')||'无'
 const header=`${pageHead('CLINICAL RESEARCH','临床研究','登记线索供和医生讨论；字段符合度不是入组资格。')}${tabs(sub,[['match','匹配检查'],['search','条件检索'],['saved','收藏与跟踪']])}<div class="notice warn"><strong>真实候选池口径：</strong>已载 ${m.loaded} 条 / 返回 ${state.returned} 条 / 相关 ${m.relevant??'未计算'} 条；不是全库扫描。快照日期：${m.snapshotDate||'未采集'}。FAILED：${esc(failed)}；FAILED 不算查过。</div>`;
 if(sub==='search'){
  const fs=Object.entries(state.filter).filter(([k,v])=>k!=='sort'&&String(v).trim());
  const results=demo.fictionalTrials.filter(t=>fs.every(([k,v])=>{const needle=String(v).trim().toLowerCase();if(k==='keyword')return [t.title,t.condition,t.status,t.phase,t.region].some(x=>String(x||'').toLowerCase().includes(needle));if(k==='target')return String(t.interventions||t.condition||'').toLowerCase().includes(needle);return String(t[k]||'').toLowerCase().includes(needle)}));
  const real=state.trialResults??localRealSearch()
  const online=state.trialOnline
  const onlineStatuses=(online?.statuses||[]).map(x=>`<div class="channel">${esc(x.sourceId||'未知通道')}<br><strong>${esc(x.state||'FAILED')}</strong><small>${esc(x.reasonCode||'无原因码')} · ${x.attempted?'已尝试':'未尝试'}</small></div>`).join('')||'<div class="empty">在线通道尚未检索。点击下方按钮时，快照与在线通道会分别返回。</div>'
  const onlineRecords=online?.records||[]
  return header+`<div class="card"><h2>按条件检索：本地快照 + 在线通道</h2><div class="form-grid">${[['keyword','关键词'],['condition','疾病 / condition 文本'],['target','干预 / 靶点原文'],['status','招募状态'],['phase','登记研究阶段'],['region','地区']].map(([k,l])=>`<label class="field">${l}<input data-filter="${k}" value="${esc(state.filter[k]||'')}" placeholder="输入或留空"></label>`).join('')}<label class="field">按条件排序<select data-filter-sort><option value="">登记顺序</option><option value="status" ${state.filter.sort==='status'?'selected':''}>状态</option><option value="phase" ${state.filter.sort==='phase'?'selected':''}>阶段</option><option value="region" ${state.filter.sort==='region'?'selected':''}>地区</option><option value="title" ${state.filter.sort==='title'?'selected':''}>标题</option></select></label></div><p class="muted">只按用户选择的条件筛选和排序，不掺匹配分数。靶点仅检索干预原文，不进入字段符合度分母。</p><div class="form-actions"><button class="button" data-clear-filters>清空条件</button><button class="button button-primary" data-search ${state.online?'':'disabled title="当前离线，在线通道不可用"'}>检索快照与在线通道</button></div></div><div class="empty"><strong>本地候选池已载 ${m.loaded} 条，当前返回 ${state.returned} 条</strong><p>${m.loaded===0?'四通道终态见设置；FAILED 不算查过。':'结果来自本机快照，不是全库扫描。'} 相关 0 只表示检索词未命中候选池，不等于没有研究。</p></div><div class="card"><h3>在线通道逐来源终态</h3><p>${esc(online?.message||'尚未执行在线检索；本次不是全库扫描。')}</p><div class="channel-list">${onlineStatuses}</div></div><div class="section-title"><h2>本地快照结果</h2><small>${real.length} / ${demo.realTrials.length} 条 · 检索词命中才进池</small></div>${real.length?real.map(t=>trialCard(t)).join(''):''}<div class="section-title"><h2>在线通道返回</h2><small>${online?.state||'未运行'} · ${onlineRecords.length} 条 · 状态逐来源透传</small></div>${onlineRecords.length?onlineRecords.map(t=>trialCard(t)).join(''):`<div class="empty"><strong>在线结果没有可展示记录</strong><p>${esc(online?.state==='FAILED'?'通道失败，不等同于没有研究。':'尚未检索或本次未命中。')}</p></div>`}<div class="section-title"><h2>虚构示例（不计任何候选池）</h2><small>${results.length} / ${demo.fictionalTrials.length} 条</small></div>${results.length?results.map(t=>trialCard(t)).join(''):'<div class="empty">虚构样片也没有命中当前条件；可清空后重试。</div>'}`;
 }
 if(sub==='saved'){const saved=(profile().savedTrials||[]).map(s=>({...s,registry:s.registry,registryId:s.registryId,publicTitle:s.title}));return header+`<div class="notice">${state.api?'收藏保存在本机 saved_trial，刷新后仍在。':'原型演示中的真实快照为空；虚构样片不可收藏。'}</div><div class="section-title"><h2>已收藏登记线索</h2><small>${saved.length} 条 · 登记状态未核实</small></div>${saved.length?saved.map(t=>trialCard(t)).join(''):'<div class="empty"><strong>还没有收藏任何登记线索</strong><p>暂不收藏不会产生记录。</p><button class="button" data-sub="search">去条件检索</button></div>'}`}
 const real=state.trialResults??demo.realTrials??[]
 return header+`<div class="grid"><div class="card"><h2>① 建档</h2><p>只有已确认且带来源日期的字段参与匹配。当前 ${profile().facts.filter(f=>f.confirmed===true&&f.sourceDate&&!f.private).length} 项；未确认候选不参与。</p>${profile().facts.filter(f=>f.confirmed===true&&f.sourceDate&&!f.private).map(f=>`<p class="pill">${esc(f.key)} · ${esc(f.value)} · ${esc(f.sourceDate)}</p>`).join('')||'<p class="muted">当前档案没有可参与匹配的已确认字段；请补来源后再核对。</p>'}</div><div class="card"><h2>② 检索 → ③ 匹配 → ④ 呈现/收藏</h2><p>检索按条件排；匹配按符合项 ÷ 已对照项，待确认按 0；少于 2 项不显示百分数。快照状态未核实，不是入组资格。</p><button class="button" data-sub="search">去条件检索</button></div></div><div class="section-title"><h2>真实快照字段对照</h2><small>${real.length} / ${demo.snapshotMeta.loaded} 条 · 检索词命中才进池</small></div>${real.length?real.map(t=>trialCard(t,true)).join(''):'<div class="empty"><strong>当前快照没有可展示登记</strong><p>已载 0 条且四通道 FAILED 时，不等于没有研究；先看条件检索的逐通道终态。</p></div>'}<div class="section-title"><h2>虚构示例（不计任何候选池）</h2><small>${demo.fictionalTrials.length} 条 · 只用于说明对照算法</small></div>${demo.fictionalTrials.map(t=>trialCard(t,true)).join('')}`;
}
function settingsTabs(sub){return `<div class="tabs" role="tablist" aria-label="设置分区">${CFG_TABS.map(([k,label])=>`<button type="button" class="tab" role="tab" data-settings-tab="${k}" aria-selected="${sub===k}">${label}</button>`).join('')}</div>`}
function settingsBody(sub){
 if(sub==='mineru'){
  const f=state.mineruFile,status=f?f.message:'尚未选择文件'
  const st=(function(){try{if(!state.api)return null;const x=new XMLHttpRequest();x.open('GET',apiBase()+'/mineru/status',false);x.send(null);return x.status===200?JSON.parse(x.responseText||'{}'):null}catch(e){return null}})()
  const statusHtml=st?'<p>Token 状态：<b>'+(st.configured?'已配置（'+esc(st.masked||'****')+'）':'未配置')+'</b>'+(st.source?' · 来源：'+(st.source==='file'?'本机密钥文件':'环境变量兜底'):'')+(st.tokenFile?'<br><span class="muted">密钥文件：<code>'+esc(st.tokenFile)+'</code>（0600，只出掩码）</span>':'')+'<br><span class="muted">'+esc(st.note||'')+'</span></p>':'<p class="muted">本形态未连接本机服务：表单可看，保存/解析不可用；请在 Desktop 或 npm start 形态使用。</p>'
  return `<div class="card"><div class="choice-head"><h2>文档解析（MinerU）</h2><span class="pill">${state.cfgConsent?'云解析已同意':'云解析待确认'}</span></div>
  <h3>申请四步（官方入口）</h3><ol class="muted" style="padding-left:18px"><li>到 <a href="https://mineru.net/apiManage/token" target="_blank" rel="noopener">mineru.net/apiManage/token</a> 注册并申请 Token</li><li>在下方粘贴并保存（只落本机密钥文件 ~/.factor-vii-deficiency-workbench/mineru-token，0600，不进患者库/日志明文）</li><li>本机通道：txt/md/csv 化验单在下方直接抽取（不出本机，无需 Token）</li><li>云通道：pdf/图片选文件，勾选同意后点「开始云解析」（此时才上传原件到 mineru.net）</li></ol>
  ${statusHtml}
  <h3>Token</h3><form id="mineru-token-form"><label class="field">粘贴 Token（保存后只显示后 4 位）<input name="token" type="password" autocomplete="off" spellcheck="false" placeholder="粘贴你的 MinerU Token" ${state.online?'':'disabled'}></label><div class="form-actions"><button type="submit" class="button button-primary" ${state.online?'':'disabled'}>保存 Token 到本机</button><button type="button" class="button" data-mineru-guide ${state.online?'':'disabled'}>如何申请</button></div></form>
  <h3>导入解析（候选核对入库）</h3><p class="muted">txt/md/csv 走本机抽取；pdf/图片走云解析（需 Token 与勾选同意）。解析产物是一份候选清单，逐条勾选、确认后才写入检查事实层；重复（同指标同日同值）自动进冲突清单。</p>
  <label class="field">报告文件（可多选；本机抽取 txt/md/csv；云解析 pdf/图片 ≤10MB/20页）<input type="file" id="mineru-file" multiple accept=".txt,.md,.csv,.pdf,.png,.jpg,.jpeg,.webp" data-mineru-file ${state.online?'':'disabled'}></label><p class="notice ${f?.ok===false?'warn':''}" id="mineru-file-status">${esc(status)}</p>
  <div class="form-actions"><button type="button" class="button button-primary" data-mineru-parse ${state.online?'':'disabled'}>开始解析</button></div>
  <div id="mineru-candidates"></div>
  <p class="notice warn" id="mineru-warning">${!state.online?'当前离线：不会上传、不会调用云解析；本机抽取也不可用（无后端）。':'已接入：勾选与保存不联网——Token 保存只写本机密钥文件；本机抽取不出本机；云解析按每次勾选与点击触发，上传仅文件本身。'}</p>
  <h3>解析规则</h3><p class="muted">模型固定为 pipeline（18 号）；Flash 免费额度按单文件 10 MB / 20 页，超限须显式提示并保留原件。</p></div>`
 }
 if(sub==='clinical')return `<div class="card"><h2>快照与通道终态</h2><p>快照日期：${esc(demo.snapshotMeta.snapshotDate||'未采集')} · 已载 ${demo.snapshotMeta.loaded} 条 · 相关 ${demo.snapshotMeta.relevant??'未计算'} 条。相关 0 不代表没有研究；检索词命中才进池。</p><div class="channel-list">${mChannels()}</div><p class="muted">FAILED / TIMEOUT 不算查过；登记状态未核实，快照会过期。此 tab 与临床页读取同一份 manifest。</p></div>`
 const dbBytes=formatBytes(state.directoryInfo?.fileBytes),backupList=(state.backups||[]).map(b=>`<div class="backup-row"><span><strong>${esc(b.name)}</strong><small>${formatBytes(b.bytes)} · ${esc(b.modifiedOn||'时间未知')}</small></span><button class="button" data-restore-backup="${esc(b.name)}" ${state.api?'':'disabled'}>恢复</button></div>`).join('')
 const usage=state.storageUsage||{},originalsBytes=usage.originalsBytes,derivedBytes=usage.derivedBytes,storageDbBytes=usage.databaseBytes??state.directoryInfo?.fileBytes
 return `<div class="card"><h2>工作区与资料目录</h2><p>当前目录：<strong id="current-directory">${esc(state.directory)}</strong></p><p>由宿主选择器取得绝对路径，再经客户端与服务端双重校验并持久化。主目录、桌面、下载根、tmp 均拒绝。</p><button class="button button-primary" id="directory-inline">更改位置</button><p class="muted">取消或失败时保留旧目录；重新打开 Desktop 后从 app_setting 回显。${state.api?'当前已连接本机 SQLite。':'当前页面未连接本机服务，目录按钮只在宿主容器内可用。'}</p></div><div class="grid grid-3"><div class="card"><h3>原件区</h3><p class="metric-value">${formatBytes(originalsBytes)}</p><small class="muted">${state.api?'originals/ 目录真实字节数':'未连接本机服务'}</small></div><div class="card"><h3>派生文件</h3><p class="metric-value">${formatBytes(derivedBytes)}</p><small class="muted">${state.api?'derived/ 目录真实字节数；MinerU 未接入':'未连接本机服务'}</small></div><div class="card"><h3>数据库体积</h3><p class="metric-value">${formatBytes(storageDbBytes)}</p><small class="muted">${state.api?'patient.sqlite 实测大小':'未连接本机服务'}</small></div></div><div class="card"><div class="choice-head"><div><h3>备份与恢复</h3><p class="muted">备份写在所选资料目录的 backups/；恢复前自动另存当前数据库。</p></div><button class="button button-primary" id="backup-create" ${state.api?'':'disabled'}>创建备份</button></div>${backupList||'<div class="empty"><strong>还没有备份</strong><p>连接本机目录后可创建真实 SQLite 备份；本原型不创建假备份。</p></div>'}</div><div class="card"><h3>隐私口径</h3><p>当前档案 ${records().length} 条中私密 ${records().filter(x=>x.private).length} 条。看板摘要、导出与 AI 上下文均排除私密与未确认记录。</p><p class="muted">数据口径：仅回顾不解读；不同方法或机构不合并；判断和处理归医生。</p></div>`
}
function settingsPage(){const sub=CFG_TABS.some(([k])=>k===state.sub)?state.sub:state.settingsTab||'workspace';return `${pageHead('PREFERENCES','设置','本页仅为 hash 直链兜底；顶栏「设置」打开同一组三个 tab 的弹层。')}${settingsTabs(sub)}${settingsBody(sub)}`}
function settingsDialog(tab=state.settingsTab||'workspace'){const chosen=CFG_TABS.some(([k])=>k===tab)?tab:'workspace';state.settingsTab=chosen;state.sub=chosen;state.dialogTrigger=by('settings-btn');dialog('设置',`${settingsTabs(chosen)}<div class="settings-dialog-body">${settingsBody(chosen)}</div><div class="form-actions"><button type="button" class="button button-primary" data-close-dialog>完成</button></div>`)}
function mChannels(){return (demo.snapshotMeta.channels||[]).map(c=>`<div class="channel">${esc(c.id)}<br><strong>${esc(c.state)}</strong><small>${esc((c.reasonCodes||[]).join(' · ')||'无原因码')}</small></div>`).join('')}
function nutritionPage(){const q=records().filter(x=>x.kind==='question'&&/营养|饮食|体重|吞咽/.test(`${x.title||''}${x.text||''}`));return `${pageHead('NUTRITION & SUPPORT','营养与支持','记录饮食、体重变化和需要询问的支持事项；不自行推断营养风险。')}<div class="notice">营养状态需要结合原始测量与医生评估。这里只保存患者事实和待问问题。</div><div class="grid"><div class="card"><h2>可记录的事项</h2><p>饮食受限、体重原值、吞咽或进食困难、营养支持处方原文。</p><button class="button button-primary" data-question-topic="营养与饮食问题">＋ 添加待问问题</button><button class="button" data-route="records">去记录原值</button></div><div class="card"><h2>与复诊共用</h2><p>已确认非私密问题会进入复诊摘要；私密项保留在档案内，不进入导出与 AI 草稿。</p><button class="button" data-export-summary>导出复诊摘要</button></div></div><div class="section-title"><h2>营养相关待问</h2><small>${q.length} 条</small></div>${q.length?`<div class="list">${q.map(recordRow).join('')}</div>`:'<div class="empty"><strong>还没有营养相关待问</strong><p>从生活方式或报告原文出发，不凭疾病名称生成限制。</p></div>'}`}
function continuityPage(){const all=confirmedPublic(records()).filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date));return `${pageHead('LIFELONG CARE','全程与康复','把诊断前、治疗期和日常随访的事实放在同一时间线上。')}<div class="notice">全程回顾不等于疗效判断；治疗、出血事件、检查和书面计划按来源分层，不合并成结论。</div><div class="grid grid-3"><div class="card"><span class="kicker">事件</span><b class="metric-value">${records().filter(x=>x.kind==='bleed').length}</b><p>出血或异常事件记录</p><button class="button" data-route="records">查看记录</button></div><div class="card"><span class="kicker">治疗</span><b class="metric-value">${records().filter(x=>x.kind==='treatment').length}</b><p>治疗事实与处方来源</p><button class="button" data-route="records">补充原文</button></div><div class="card"><span class="kicker">随访</span><b class="metric-value">${records().filter(x=>x.kind==='hospital').length}</b><p>就诊与联系方式</p><button class="button" data-route="records">管理医院</button></div></div><div class="section-title"><h2>全程事实时间线</h2><small>${all.length} 条已确认非私密记录</small></div>${all.length?`<div class="list">${all.map(recordRow).join('')}</div>`:'<div class="empty"><strong>还没有带日期的事实</strong><p>先补一条事件、检查或治疗记录，时间线即可形成。</p><button class="button" data-dialog="record">＋ 添加记录</button></div>'}`}
function savedReviewPage(){const saved=profile()?.savedTrials||[];return `${pageHead('SAVED REVIEW','收藏回顾','把登记线索的跟踪状态放在一个地方；收藏不等于报名或资格。')}<div class="notice">可在「临床研究 → 收藏与跟踪」修改在跟、准备问、已归档；登记状态仍需回官方入口核对。</div><div class="section-title"><h2>跟踪清单</h2><small>${saved.length} 条</small></div>${saved.length?`<div class="list">${saved.map(item=>`<div class="card"><span class="pill">${esc(item.registry)} ${esc(item.registryId)}</span><h3>${esc(item.title)}</h3><p>快照 ${esc(item.snapshotId)} · 更新 ${esc(item.updatedOn||item.savedOn)}</p><label class="inline-field">状态<select data-saved-state="${esc(item.registry+':'+item.registryId)}"><option value="saved" ${item.followState==='saved'?'selected':''}>仅收藏</option><option value="following" ${item.followState==='following'?'selected':''}>在跟</option><option value="preparing" ${item.followState==='preparing'?'selected':''}>准备问</option><option value="archived" ${item.followState==='archived'?'selected':''}>已归档</option></select></label><button class="button" data-open-trial="${esc(realTrialKey(item))}">查看证据链</button></div>`).join('')}</div>`:'<div class="empty"><strong>还没有收藏登记线索</strong><p>当前快照中的真实登记项才可收藏；虚构示例永不计入。</p><button class="button" data-route="clinical">去临床研究</button></div>'}`}
function render(){renderShell();by('main').innerHTML=`<div class="main-inner">${state.route==='records'?recordsPage():state.route==='one-chart'?chartPage():state.route==='clinical'?clinicalPage():state.route==='mind-burden'?mindPage():state.route==='nutrition'?nutritionPage():state.route==='continuity'?continuityPage():state.route==='savedreview'?savedReviewPage():state.route==='settings'?settingsPage():home()}</div>`;window.DiseasePrimer?.mount();}
function dialog(title,body){by('dialog-root').innerHTML=`<div class="dialog-backdrop"><div class="dialog" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="dialog-head"><h2>${esc(title)}</h2><button type="button" data-close-dialog aria-label="关闭">×</button></div><div class="dialog-content">${body}</div></div></div>`;by('dialog-root').querySelector('input,button')?.focus()}
function closeDialog(){by('dialog-root').innerHTML='';const focus=state.dialogTrigger;state.dialogTrigger=null;(focus?.isConnected?focus:by('profile-switch'))?.focus({preventScroll:true})}
function profileDialog(){dialog('档案管理',`<div class="notice">两套合成档案可切换。${state.api?'新建档案会写入本机 SQLite、标记为非演示并立即切换。':'当前未连接本机服务；新建档案只在原型会话内有效。'}</div><div class="list">${state.profiles.map(p=>`<button class="button" data-profile="${esc(p.key)}">${esc(p.name)} · ${isDemo(p)?'合成示例':'我的档案'}</button>`).join('')}</div><h3>新建我的档案</h3><form id="profile-form"><label class="field">档案名称<input name="name" required maxlength="40" placeholder="例如：我的档案"></label><label class="field">标签（可留空）<input name="tag" maxlength="40"></label><div class="form-actions"><button class="button button-primary" type="submit">${state.api?'创建并写入本机':'创建并切换（原型）'}</button></div></form>`)}
const recordKinds=[['bleed','出血事件'],['lab','检查原值'],['treatment','治疗事实'],['question','待问问题'],['hospital','就诊'],['report','报告索引'],['doc','医生计划'],['mind','生活影响']]
async function recordHistory(id){
 const item=records().find(x=>x.id===id);if(!item)return
 state.dialogTrigger=document.activeElement
 const offlineBody=`<p><strong>${esc(item.title||item.kind)}</strong> · 当前版本 v${esc(item.revision||1)}</p><p>${esc(item.text||item.rawValue||'仅标题')}</p><div class="notice warn">当前未连接本机服务，只能显示当前读模型；旧版本保留在 SQLite 的 record_revision，连接资料目录后可读取。</div>`
 if(!state.api){dialog('记录历史',`${offlineBody}<div class="form-actions">${isDemo(profile())?'':'<button type="button" class="button" data-record-edit="'+esc(item.id)+'">更正记录</button>'}<button type="button" class="button button-primary" data-close-dialog>关闭</button></div>`);return}
 dialog('记录历史','<p class="muted">正在读取 record_revision…</p>')
 try{
  const history=await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/records/${encodeURIComponent(id)}/revisions`)
  const versions=(history.revisions||[]).map(version=>{const snap=version.snapshot||{};const content=snap.text||snap.rawValue||snap.fields?.text||snap.fields?.rawValue||'仅标题';return `<article class="revision-row"><div class="choice-head"><strong>v${esc(version.revision)}${version.revision===history.currentRevision?' · 当前':''}</strong><span class="pill">${esc(version.changeReason||'版本记录')}</span></div><p>${esc(content)}</p><small class="muted">${esc(version.changedOn||'时间未知')} · ${version.private?'私密':'本档案公开'}</small></article>`}).join('')
  dialog('记录历史',`<p><strong>${esc(history.title||item.title||item.kind)}</strong> · 当前 v${esc(history.currentRevision)} · 共 ${history.revisions?.length||0} 版</p><div class="notice">旧版本读取自 record_revision；正文更正、私密状态变更都会生成新版本，不会裸删除或原地覆盖。</div><div class="revision-list">${versions||offlineBody}</div><div class="form-actions">${isDemo(profile())?'':'<button type="button" class="button" data-record-edit="'+esc(item.id)+'">更正记录</button>'}<button type="button" class="button button-primary" data-close-dialog>关闭</button></div>`)
 }catch(error){dialog('记录历史',`${offlineBody}<div class="notice warn">读取旧版本失败：${esc(error.message)}</div><div class="form-actions"><button type="button" class="button button-primary" data-close-dialog>关闭</button></div>`)}
}
function recordDialog(kind=null,initial={}){
 if(!kind){state.dialogTrigger=document.activeElement;dialog('选择记录类型',`<div class="notice">${state.api?'记录会经 API 写入本机 SQLite；刷新后仍保留。':'原型记录仅在本次页面会话内有效。'}</div><div class="list">${recordKinds.map(([k,n])=>`<button type="button" class="button" data-record-kind="${k}">${n}</button>`).join('')}</div>`);return}
 const name=recordKinds.find(x=>x[0]===kind)?.[1]||'记录'
 if(kind==='lab'){
  state.labDraft={date:initial.date||'',title:initial.title||'',rawValue:initial.rawValue??initial.value??'',unit:initial.unit||'',method:initial.method||'',institution:initial.institution||'',source:initial.source||'',private:initial.private===true?'1':'0',editId:initial.id||''}
  dialog(initial.id?'更正检查原值':'检查原值 · 第 1 步',`<div class="notice">${state.api?'检查数值、单位、方法和机构会作为独立字段写入 SQLite。':'仅原型内存写入；数值、单位、方法和机构逐项保留原文。'}</div><form id="lab-meta-form"><label class="field">检查日期<input type="date" name="date" required value="${esc(state.labDraft.date)}"></label><label class="field">项目名称<input name="title" required maxlength="60" value="${esc(state.labDraft.title)}" placeholder="如 FVII:C / Hb"></label><div class="form-actions"><button type="button" class="button" data-close-dialog>取消</button><button type="submit" class="button button-primary">继续填写原值</button></div></form>`)
  return
 }
 const edit=Boolean(initial.id)
 state.dialogTrigger=document.activeElement
 dialog(`${initial.id?'更正':'手工补充'} · ${name}`,`<div class="notice">${state.api?'保存会写入本机 SQLite；不代表诊断或临床结论。':'仅原型内存写入，刷新重置；不代表已保存到 SQLite。'}</div><form id="record-form" data-kind="${esc(kind)}"><input type="hidden" name="kind" value="${esc(kind)}"><input type="hidden" name="editId" value="${esc(initial.id||'')}"><label class="field">日期（可留空）<input type="date" name="date" value="${esc(initial.date||'')}"></label><label class="field">${name}标题<input name="title" required maxlength="60" value="${esc(initial.title||'')}"></label><label class="field">${kind==='hospital'?'科室 / 联系方式或出处':'原文'}<input name="text" maxlength="500" value="${esc(initial.text||'')}"></label><label class="field">来源<input name="source" maxlength="80" value="${esc(initial.source||'')}" placeholder="例如：本人记录 / 报告原件"></label><label class="field"><span>私密</span><select name="private"><option value="1" ${initial.private===true?'selected':''}>私密</option><option value="0" ${initial.private!==true?'selected':''}>公开在本档案</option></select></label><div class="form-actions"><button type="button" class="button" data-close-dialog>取消</button>${edit?'':'<button class="button" type="submit" name="saveMode" value="continue">保存并继续录入</button>'}<button class="button button-primary" type="submit" name="saveMode" value="close">${edit?'保存更正':'保存并关闭'}</button></div></form>`)
}
function pointDialog(el){const x=records().find(r=>r.id===el.dataset.pointId);if(!x)return;state.dialogTrigger=el;dialog('检查原值与来源',`<p><strong>${esc(x.title)}</strong> · ${esc(x.date||'日期未知')}</p><p>原值：${esc(x.rawValue??x.value??'未记录')} ${esc(x.unit||'单位未记')}</p><p>方法：${esc(x.method||'未记录')} · 机构：${esc(x.institution||'未记录')}</p><p>来源：${esc(x.source||'未记录')}</p><p class="muted">仅展示记录原文，不作临床解释。</p>`)}
function findTrial(key){
 const candidates=[...(demo.realTrials||[]),...demo.fictionalTrials,...(profile()?.savedTrials||[])]
 return candidates.find(t=>realTrialKey(t)===key)
}

/* ---------- 整页视图（32 号 · 内核移植自 GT 家族实现）----------
 * history 是导航栈唯一真源：每层一条 pushState；Esc/返回退一层；✕ 关全部。
 * 返回与关闭是两个独立入口；关闭后焦点回触发元素、滚动位置保持。 */
const pvState={el:null,stack:[],trigger:null,scrollY:0}
function buildPageView(){const el=document.createElement('div');el.className='pv-overlay';el.hidden=true;el.innerHTML='<div class="pv-panel" tabindex="-1"><div class="pv-head"><span class="pv-crumb"></span><h2 class="pv-title"></h2><div class="pv-head-actions"><button type="button" class="button" data-pv="back">← 返回</button><button type="button" class="button" data-pv="close" aria-label="关闭整页视图">✕</button></div></div><div class="pv-body"></div></div>';document.body.appendChild(el);el.addEventListener('click',e=>{if(e.target===el){closePvAll();return}const b=e.target.closest('[data-pv]');if(!b)return;if(b.dataset.pv==='back')history.back();else closePvAll()});return el}
function pvRender(){const top=pvState.stack[pvState.stack.length-1];pvState.el.querySelector('.pv-title').textContent=top.title;pvState.el.querySelector('.pv-crumb').textContent=pvState.stack.map(l=>l.title).join(' › ');pvState.el.querySelector('.pv-body').innerHTML=top.html;const panel=pvState.el.querySelector('.pv-panel');if(panel&&!panel.contains(document.activeElement))panel.focus()}
function openPvLayer(title,html){if(!pvState.el)pvState.el=buildPageView();if(!pvState.stack.length){pvState.trigger=state.dialogTrigger||document.activeElement;pvState.scrollY=window.scrollY;document.documentElement.classList.add('pv-lock');pvState.el.hidden=false}pvState.stack.push({title:title,html:html});pvRender();try{history.pushState({pv:pvState.stack.length},'','#page-view')}catch(e){}}
function pvPop(){pvState.stack.pop();if(!pvState.stack.length)applyPvClose();else pvRender()}
function pvRefocus(){const t=pvState.trigger;if(!t)return;try{t.focus({preventScroll:true})}catch(e){try{t.focus()}catch(e2){}}}
function applyPvClose(){pvState.stack=[];if(pvState.el)pvState.el.hidden=true;document.documentElement.classList.remove('pv-lock');pvRefocus();setTimeout(()=>{if(!pvState.stack.length&&document.activeElement===document.body)pvRefocus()},60);if(pvState.scrollY!=null){try{window.scrollTo(0,pvState.scrollY)}catch(e){}}}
function closePvAll(){if(!pvState.stack.length)return;const n=pvState.stack.length;try{history.go(-n)}catch(e){applyPvClose()}setTimeout(()=>{if(pvState.stack.length)applyPvClose()},350)}
function reportDetailHtml(id){const item=records().find(x=>x.id===id);if(!item)return '<p class="notice warn">找不到该记录。</p>'
 return '<section class="card"><h3>'+esc(item.title||'未命名记录')+'</h3><p>日期：'+esc(fmtDate(item.date||''))+' · 类型：'+esc(recordKinds.find(k=>k[0]===item.kind)?.[1]||item.kind)+'</p><p>原值：'+(item.rawValue==null&&item.value==null?'—':esc((item.rawValue??item.value)+' '+(item.unit||'')))+'</p><p>方法与机构：'+esc([item.method,item.institution].filter(Boolean).join(' · ')||'未记录')+'</p><p>来源：'+esc(item.source||'未记录')+'</p>'+(item.text?'<p>'+esc(item.text)+'</p>':'')+'<div class="form-actions"><button type="button" class="button pv-btn" data-pv-drill="'+esc(item.id)+'">查看报告原文（登记摘要）</button></div></section>'}
function labsLayerHtml(){const labs=records().filter(x=>x.kind==='lab'&&x.value!=null);return '<div class="table-wrap"><table><thead><tr><th>日期</th><th>项目</th><th>结果</th><th>方法</th><th>机构</th></tr></thead><tbody>'+labs.sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(l=>'<tr><td>'+esc(fmtDate(l.date||''))+'</td><td>'+esc(l.title||'未命名')+'</td><td><b>'+esc(l.value)+'</b> '+esc(l.unit||'')+'</td><td>'+esc(l.method||'未记录')+'</td><td>'+esc(l.institution||'未记录')+'</td></tr>').join('')+'</tbody></table></div><p class="notice plain">同项目不同方法/机构不合并、不连线；解读归医生。'+(labs.length?'':'当前档案没有可绘图的化验记录。')+'</p>'}
function datapointHtml(metric){const rows=records().filter(x=>x.kind==='lab'&&x.title===metric&&x.value!=null).sort((a,b)=>(a.date||'').localeCompare(b.date||''));const last=rows[rows.length-1];if(!last)return '<p class="notice warn">没有该指标的数据点。</p>'
 return '<section class="card"><h3>'+esc(metric||'未命名指标')+' · 最近一次</h3><p>'+esc(fmtDate(last.date||''))+'：<b>'+esc(last.value)+'</b> '+esc(last.unit||'')+'（'+esc(last.method||'方法未记录')+' · '+esc(last.institution||'机构未记录')+'）</p><p class="notice plain">来源：'+esc(last.source||'未记录')+'；仅回顾，不解读。完整趋势见「趋势回顾」，不同方法/机构不合并。</p></section>'}
function reportRawHtml(id){const item=records().find(x=>x.id===id);if(!item)return '<p class="notice warn">找不到该记录。</p>'
 const lines=['名称：'+(item.title||'未命名记录'),'日期：'+(item.date||'日期未知'),'类型：'+(item.kind||''),'原值：'+(item.rawValue==null&&item.value==null?'—':((item.rawValue??item.value)+' '+(item.unit||''))),'方法：'+(item.method||'未记录'),'机构：'+(item.institution||'未记录'),'来源：'+(item.source||'未记录'),'原文：'+(item.text||'（无原文登记）')]
 return '<section class="card"><h3>报告原文（登记摘要）</h3><p class="small-note">本层只做原样登记摘要，不做任何判读；原件状态与来源见上一层。</p><pre style="white-space:pre-wrap;font-family:inherit">'+esc(lines.join('\n'))+'</pre></section>'}

async function mineruParseFlow(){
 if(!state.api){toast('本形态未连接本机服务：导入解析不可用；请在 Desktop 或 npm start 形态使用');return}
 const input=by('mineru-file');const files=input&&input.files?Array.from(input.files):[]
 if(!files.length){toast('先选报告文件');return}
 const base=apiBase()
 try{
  const reg=await apiJson('/mineru/import',{method:'POST',body:JSON.stringify({profileKey:state.profileKey,files:files.map(f=>({name:f.name,size:f.size}))})})
  if(!reg.ok)throw new Error(reg.error||'导入登记失败')
  const collected=[]
  for(const f of files){
   const lower=f.name.toLowerCase()
   if(/\.(txt|md|csv)$/.test(lower)){
    const text=await f.text()
    const ex=await apiJson('/mineru/extract-local',{method:'POST',body:JSON.stringify({batchId:reg.batchId,profileKey:state.profileKey,name:f.name,text,dateHint:null})})
    collected.push(...(ex.candidates||[]))
   }else{
    if(!state.cfgConsent)throw new Error('云解析前请先勾选同意条款（设置页顶部）')
    const b64=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(',')[1]||'');fr.onerror=()=>reject(new Error('文件读取失败：'+f.name));fr.readAsDataURL(f)})
    const res=await fetch(base+'/mineru/cloud',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({batchId:reg.batchId,profileKey:state.profileKey,name:f.name,bytesB64:b64})})
    const d=await res.json().catch(()=>({}))
    if(!res.ok)throw new Error((d.error||'云解析失败')+(d.kind?'（'+d.kind+'）':'')+': '+(d.message||''))
    collected.push(...(d.candidates||[]))
   }
  }
  state.mineruCandidates=collected
  const rows=collected.map(c=>`<tr><td><input type="checkbox" data-mineru-pick="${esc(c.candidateId)}" checked></td><td>${esc(c.title||'')}</td><td>${esc(String(c.valueRaw??c.valueNum??''))} ${esc(c.unit||'')}</td><td>${esc(c.occurredAt||'—')}</td><td class="muted">${esc(c.channel||'')}</td></tr>`).join('')
  dialog('解析候选（逐条核对后入库）',collected.length?`<div class="table-wrap"><table><thead><tr><th>选</th><th>指标</th><th>结果</th><th>日期</th><th>通道</th></tr></thead><tbody>${rows}</tbody></table></div><form id="mineru-verify-form"><div class="form-actions"><button type="submit" class="button button-primary">确认入库（勾选项）</button></div><p class="muted">核对采用才进事实层；重复（同指标同日同值）自动进冲突清单，不重复写入。</p></form>`:'<p class="notice">解析完成：0 条候选（报告里没有可识别的 FVII 相关指标；原件仍保留在本机）。</p>')
 }catch(error){toast('解析失败：'+error.message)}
}
function trialDrawer(key,trigger){
 const t=findTrial(key);if(!t)return
 state.dialogTrigger=trigger
 const r=window.FVIITrialMatch(t,profile().facts),registry=t.registry||t.sourceId||'登记来源',registryId=t.registryId||t.id||'登记号未提供'
 const evidence=evidenceBlocks(r),official=officialTrialUrl(t)
 openPvLayer('登记字段证据链 · '+esc(registryId), `<div class="trial-detail"><div class="trial-detail-head"><span class="kicker">${esc(registry)} · ${esc(registryId)}</span><h2>${esc(t.publicTitle||t.title||'标题未提供')}</h2></div><div class="dialog-content">${clinicalDecisionBlocks(r)}${evidence}<h3>本档案字段</h3><p>${(profile().facts||[]).filter(f=>f.confirmed&&f.sourceDate).map(f=>`${esc(f.key)}：${esc(f.value)}（${esc(f.sourceDate)}）`).join('；')||'没有可用于对照的已确认字段'}</p><h3>登记字段</h3><p>${esc((t.conditionOrDisease||t.condition||[]).join?.(' / ')||t.condition||'未提供')} · ${esc(t.recruitmentStatus||t.status||'状态未核实')} · ${esc((t.phase||[]).join?.(' / ')||t.phase||'阶段未提供')}</p><p class="trial-disclaimer">本机快照只存登记的结构化字段，入排标准请到官方登记页核对；登记状态未核实，快照会过期。药物靶点不进分母。</p>${official?`<p><button type="button" class="button button-soft" data-open-external="${esc(official)}">打开官方登记页 ↗</button></p>`:''}<p class="muted">不是入组资格。返回与关闭是两个独立入口（← 返回 / ✕）；Esc 退一层，不改变当前路由。</p></div></div>`)
 }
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
 if(p==='/'||/^[A-Za-z]:\/$/.test(p))return '不能选择系统根目录';
 const userRoot='(?:/users/[^/]+|/home/[^/]+|[a-z]:/users/[^/]+)';
 if(new RegExp('^'+userRoot+'$','i').test(p))return '不能选择主目录';
 if(new RegExp('^'+userRoot+'/desktop$','i').test(p))return '不能选择桌面';
 if(new RegExp('^'+userRoot+'/downloads$','i').test(p))return '不能选择下载根目录';
 if(/^\/(?:private\/)?(?:tmp|var\/tmp)(?:\/|$)/i.test(p)||/^\/(?:private\/)?var\/folders(?:\/|$)/i.test(p)||/^[A-Za-z]:\/(?:tmp|temp|windows\/temp)(?:\/|$)/i.test(p)||new RegExp('^'+userRoot+'/appdata/local/temp(?:/|$)','i').test(p))return '不能选择 tmp';
 return '';
}
async function chooseDirectory(){
 const requestId=`directory-${Date.now()}`
 if(postToHost('pick-directory',{requestId})){toast('请在宿主目录选择器中选择专用资料目录');return}
 const workspace=window.uiWorkspace
 const pick=workspace?.pickDirectory
 if(typeof pick==='function'){try{const chosen=await pick.call(workspace);if(!chosen){toast('已取消；原目录保持不变');return}const path=typeof chosen==='string'?chosen:chosen.path||chosen.directory||'';const bad=safePath(path);if(bad){toast(bad);return}state.directory=normalizeDirectoryPath(path);toast('目录已选择；提交时仍需服务端复核');render();return}catch(e){toast('目录选择失败：'+(e?.message||String(e)));return}}
 if(typeof window.showDirectoryPicker==='function'){try{const handle=await window.showDirectoryPicker();if(!handle){toast('已取消；原目录保持不变');return}toast('当前宿主无法提供可验证的绝对路径；目录未切换');return}catch(e){toast(e?.name==='AbortError'?'已取消；原目录保持不变':'目录选择失败：'+(e?.message||String(e)));return}}
 toast('宿主没有提供目录选择能力；当前目录未真实挂载')
}
async function inspectMineruFile(file){
 if(!file)return
 state.mineruFile={name:file.name,size:file.size,pages:null,ok:null,message:'正在本机读取 PDF 页数，未上传；尚未判定通过'}
 if(by('mineru-file-status'))by('mineru-file-status').textContent=state.mineruFile.message
 const maxBytes=10*1024*1024
 try{
  if(!state.online){state.mineruFile={name:file.name,size:file.size,pages:null,ok:false,message:`${file.name} 仍保留在本机；当前离线，未上传、未调用云解析。`};settingsDialog('mineru');return}
  if(file.size>maxBytes){state.mineruFile={name:file.name,size:file.size,pages:null,ok:false,message:`${file.name} 为 ${formatBytes(file.size)}，超过 Flash 单文件 10 MB；未加入解析队列，原件仍保留在本机。`};settingsDialog('mineru');return}
  const text=new TextDecoder('latin1').decode(await file.arrayBuffer())
  const pages=(text.match(/\/Type\s*\/Page(?!s)\b/g)||[]).length
  state.mineruFile={name:file.name,size:file.size,pages:pages||null,ok:Number.isInteger(pages)&&pages>0&&pages<=20,message:pages>20?`${file.name} 检出 ${pages} 页，超过 Flash 20 页上限；未加入解析队列，原件仍保留在本机。`:pages?`${file.name}：${formatBytes(file.size)}、${pages} 页，通过本机初级预检；本版仍未上传。`:`${file.name}：${formatBytes(file.size)}，未能在本机可靠识别页数；不得判定通过，原件仍保留，提交前须由服务端再次校验。`}
 }catch(error){state.mineruFile={name:file.name,size:file.size,pages:null,ok:false,message:`${file.name} 本机预检失败：${error.message}；原件仍保留在本机。`}}
 settingsDialog('mineru')
}
function toggleAi(force){if(postToHost('agent-open'))return;state.aiOpen=force===undefined?!state.aiOpen:force;renderShell();if(state.aiOpen)by('ai-draft').focus({preventScroll:true})}
function draftForPage(topic){const p=profile();const facts=confirmedPublic(p?.entries).slice(-3).map(x=>`${x.title||x.kind}（${fmtDate(x.date)}，${x.source||'来源未记'}）`).join('；');const prompt=`我想讨论「${topic}」。这是我的记录摘要（只含已确认非私密事实）：${facts||'暂无已确认记录'}。请先帮我整理要向医生核对的问题，不做诊断或治疗建议。`;if(postToHost('agent-draft',{prompt})){toast('提示词已填入宿主会话草稿，未自动发送');return}const key=p?.key||'no-profile',existing=state.drafts[key]||'';if(existing.trim()){toast('已有草稿，已保留；请自行核对或清空后再带入');toggleAi(true);return}state.drafts[key]=prompt;toggleAi(true);toast('提示词已填入草稿，未发送')}
async function runTrialSearch(){
 if(!state.api){state.trialResults=localRealSearch();state.returned=state.trialResults.length;render();toast(`原型仅在本地演示快照中按条件筛选 ${state.returned} 条`);return}
 const params=new URLSearchParams(Object.entries(state.filter).filter(([,v])=>String(v).trim()))
 try{
  const result=await apiJson('/trials'+(params.size?'?'+params:''))
  state.trialResults=Array.isArray(result.local?.records)?result.local.records:Array.isArray(result.records)?result.records:[]
  state.trialOnline=result.online||null
  state.returned=Number(result.local?.returned??result.returned??state.trialResults.length)
  if(result.snapshotDate||result.channels){demo.snapshotMeta={...demo.snapshotMeta,snapshotDate:result.snapshotDate??demo.snapshotMeta.snapshotDate,loaded:Number(result.local?.total??result.total??demo.snapshotMeta.loaded),relevant:result.relevant??demo.snapshotMeta.relevant,channels:result.channels??demo.snapshotMeta.channels}}
  render()
  toast(`本地快照返回 ${state.returned} 条；在线通道 ${result.online?.state||'未运行'}，两部分分别呈现`)
 }catch(error){toast('检索失败：'+error.message)}
}
async function saveTrial(key){
 const trial=demo.realTrials.find(item=>realTrialKey(item)===key)
 if(!trial){toast('这条登记不在当前真实快照中，未产生收藏记录');return}
 const registry=trial.registry||trial.sourceId||trial.source||'registry'
 const registryId=trial.registryId||trial.id||trial.trialId||''
 const snapshotId=trial.snapshotId||demo.snapshotMeta.snapshotId||demo.snapshotMeta.snapshotDate||''
 const title=trial.publicTitle||trial.title||'未提供标题'
 if(!state.api){toast('当前未连接本机 SQLite；登记未收藏，未写内存假成功');return}
 try{await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/saved-trials`,{method:'POST',body:JSON.stringify({registry,registryId,snapshotId,title})});await refreshApi({silent:true});render();toast('已收藏到本机 saved_trial')}catch(error){toast('收藏失败：'+error.message+'；未写入')}
}
async function unsaveTrial(key){
 const [registry,registryId]=key.split(':')
 if(!state.api){toast('当前未连接本机 SQLite；未更改收藏');return}
 try{await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/saved-trials/${encodeURIComponent(registry)}/${encodeURIComponent(registryId)}`,{method:'DELETE'});await refreshApi({silent:true});render();toast('已取消收藏')}catch(error){toast('取消收藏失败：'+error.message)}
}
async function updateSavedTrialState(registry,registryId,followState){
 if(!state.api){const item=(profile()?.savedTrials||[]).find(x=>x.registry===registry&&x.registryId===registryId);if(item)item.followState=followState;render();toast('跟踪状态已更新');return}
 try{await apiJson(`/subjects/${encodeURIComponent(state.profileKey)}/saved-trials/${encodeURIComponent(registry)}/${encodeURIComponent(registryId)}`,{method:'PATCH',body:JSON.stringify({followState})});await refreshApi({silent:true});render();toast('跟踪状态已保存到 saved_trial')}catch(error){render();throw error}
}
document.addEventListener('click',e=>{
 if(e.target.matches?.('.drawer-backdrop')){closeDialog();return}
 const closer=e.target.closest('button[data-close-dialog]');if(closer){if(pvState.stack.length){history.back();return}closeDialog();return}
 const point=e.target.closest('[data-point-id]');if(point){pointDialog(point);return}
 const t=e.target.closest('button');if(!t)return;
 if(t.hasAttribute('data-primer-open'))return;
 if(t.dataset.route){route(t.dataset.route);return}
 if(t.dataset.sub){route(state.route,t.dataset.sub);return}
 if(t.id==='settings-btn'){settingsDialog();return}
 if(t.dataset.settingsTab){settingsDialog(t.dataset.settingsTab);return}
 if(t.dataset.aiDraft){draftForPage(t.dataset.aiDraft);return}
 if(t.id==='ai-btn'){toggleAi();return}
 if(t.id==='ai-close'){toggleAi(false);return}
 if(t.id==='directory-btn'||t.id==='directory-inline'){chooseDirectory();return}
 if(t.id==='backup-create'){void createDatabaseBackup();return}
 if(t.dataset.restoreBackup){void restoreDatabaseBackup(t.dataset.restoreBackup);return}
 if(t.id==='font-btn'){state.fontLarge=!state.fontLarge;renderShell();return}
 if(t.id==='profile-switch'||t.id==='new-profile'){profileDialog();return}
 if(t.dataset.dialog){recordDialog(t.dataset.dialog==='mind'?'mind':null);return}
 if(t.dataset.recordKind){recordDialog(t.dataset.recordKind);return}
 if(t.dataset.recordEdit){const item=records().find(x=>x.id===t.dataset.recordEdit);if(item)recordDialog(item.kind,item);return}
 if(t.dataset.recordHistory){void recordHistory(t.dataset.recordHistory);return}
 if(t.dataset.questionTopic){recordDialog('question',{title:t.dataset.questionTopic,date:'',text:'',source:'患者自述',private:false});return}
 if(t.hasAttribute('data-export-summary')){void downloadSummary().catch(error=>toast('摘要导出失败：'+error.message));return}
 if(t.dataset.openExternal){e.preventDefault();openExternal(t.dataset.openExternal);return}
 if(t.dataset.open==='chart'){openPvLayer('数据点详情',datapointHtml(t.dataset.metric||''));return}
 if(t.dataset.open==='labs'){openPvLayer('化验记录',labsLayerHtml());return}
 if(t.dataset.open==='report'){const item=records().find(x=>x.id===t.dataset.id);if(item)openPvLayer('报告详情',reportDetailHtml(item.id));return}
 if(t.dataset.pvDrill){openPvLayer('报告原文（登记摘要）',reportRawHtml(t.dataset.pvDrill));return}
 if(t.hasAttribute('data-mineru-parse')){void mineruParseFlow();return}
 if(t.dataset.mineruPick){const c=(state.mineruCandidates||[]).find(x=>x.candidateId===t.dataset.mineruPick);if(c)t.checked=true;return}
 if(t.dataset.openTrial){trialDrawer(t.dataset.openTrial,t);return}
 if(t.hasAttribute('data-mineru-guide')){if(!state.online){toast('当前离线：申请说明中的外部链接已禁用');return}dialog('如何申请 MinerU Token',`<ol><li>访问 mineru.net 并登录。</li><li>进入 API 管理。</li><li>创建 Token 并妥善保存（只落本机密钥文件 ~/.factor-vii-deficiency-workbench/mineru-token，0600）。</li><li>回到设置粘贴并保存；txt/md/csv 本机抽取无需 Token。</li></ol><p class="notice">云解析在「导入解析」时才上传文件本身；不传档案、记录与收藏。</p><div class="form-actions"><button type="button" class="button button-primary" data-close-dialog>关闭</button></div>`);return}
 if(t.dataset.closeDialog!==undefined){closeDialog();return}
 if(t.dataset.profile){state.profileKey=t.dataset.profile;state.drafts[t.dataset.profile]??='';state.filter={};state.chartWindow='all';state.showEvents=true;closeDialog();route('home');toast('已切换档案；草稿与筛选按档案隔离');return}
 if(t.dataset.chartWindow){state.chartWindow=t.dataset.chartWindow;render();return}
 if(t.hasAttribute('data-toggle-events')){state.showEvents=!state.showEvents;render();return}
 if(t.dataset.eventId){const item=records().find(x=>x.id===t.dataset.eventId);if(item){state.dialogTrigger=t;dialog(item.title,`<p>${esc(item.date||'日期未知')} · ${esc(item.source||'来源未记')}</p><p>${esc(item.text||'无原文')}</p>`)}return}
 if(t.dataset.flip!==undefined){const card=t.closest('.mcard'),on=!card.classList.contains('is-flipped');card.classList.toggle('is-flipped',on);t.setAttribute('aria-pressed',String(on));t.setAttribute('aria-label',on?`翻转 ${t.dataset.metric} 指标卡，返回正面`:`翻转 ${t.dataset.metric} 指标卡，查看同组曲线`);card.querySelector('.back').setAttribute('aria-hidden',String(!on));card.querySelector('.front').setAttribute('aria-hidden',String(on));card.querySelector('.back').inert=!on;card.querySelector('.front').inert=on;return}
 if(t.hasAttribute('data-clear-filters')){state.filter={};render();return}
 if(t.hasAttribute('data-search')){void runTrialSearch();return}
 if(t.dataset.saveTrial){void saveTrial(t.dataset.saveTrial);return}
 if(t.dataset.unsaveTrial){void unsaveTrial(t.dataset.unsaveTrial);return}
 if(t.dataset.rejectTrial){toast('已暂不收藏；未产生记录');return}
 if(t.dataset.togglePrivate){const item=records().find(x=>x.id===t.dataset.togglePrivate);if(item)void setRecordPrivacy(item.id,!item.private).then(()=>{render();toast(item.private?'已转为非私密并新增版本':'已设为私密并新增版本')}).catch(error=>toast('私密状态未变：'+error.message));return}
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pvState.stack.length){e.preventDefault();history.back();return}if(e.key==='Escape'&&by('dialog-root').childElementCount){e.preventDefault();closeDialog();return}const p=e.target.closest?.('[data-point-id]');if(p&&['Enter',' '].includes(e.key)){e.preventDefault();pointDialog(p)}})
document.addEventListener('submit',async e=>{
 if(e.target.id==='profile-form'){e.preventDefault();const fd=new FormData(e.target),name=String(fd.get('name')||'').trim();if(!name){toast('档案名称必填');return}try{const key=await saveProfile({name,tag:String(fd.get('tag')||'')});state.profileKey=key;state.drafts[key]='';state.filter={};state.trialResults=null;state.returned=0;state.chartWindow='all';state.showEvents=true;closeDialog();route('home');toast(state.api?'已新建我的档案并写入 SQLite，已切换':'已新建临时原型档案；刷新会重置')}catch(error){toast('新建档案失败：'+error.message)}return}
 if(e.target.id==='lab-meta-form'){e.preventDefault();const fd=new FormData(e.target);state.labDraft={...state.labDraft,date:String(fd.get('date')||''),title:String(fd.get('title')||'').trim()};dialog(state.labDraft.editId?'更正检查原值':'检查原值 · 第 2 步',`<div class="notice">项目：${esc(state.labDraft.title)} · ${esc(state.labDraft.date)}。方法或机构未知时，趋势只画单点不连线。</div><form id="lab-values-form"><label class="field">报告原值<input name="rawValue" inputmode="decimal" required maxlength="40" value="${esc(state.labDraft.rawValue)}" placeholder="按报告原样填写"></label><label class="field">单位<input name="unit" required maxlength="30" value="${esc(state.labDraft.unit)}"></label><label class="field">检测方法<input name="method" required maxlength="80" value="${esc(state.labDraft.method)}" placeholder="未知可写“未记录”"></label><label class="field">机构<input name="institution" required maxlength="80" value="${esc(state.labDraft.institution)}" placeholder="未知可写“未记录”"></label><label class="field">来源<input name="source" required maxlength="80" value="${esc(state.labDraft.source)}" placeholder="报告原件 / 手工摘录"></label><label class="field">私密<select name="private"><option value="0" ${state.labDraft.private!=='1'?'selected':''}>公开在本档案</option><option value="1" ${state.labDraft.private==='1'?'selected':''}>私密</option></select></label><div class="form-actions"><button type="button" class="button" data-close-dialog>取消</button>${state.labDraft.editId?'':'<button type="submit" class="button" name="saveMode" value="continue">保存并继续录入</button>'}<button type="submit" class="button button-primary" name="saveMode" value="close">${state.labDraft.editId?'保存更正':'保存并关闭'}</button></div></form>`);return}
 if(e.target.id==='lab-values-form'){e.preventDefault();const fd=new FormData(e.target),rawValue=String(fd.get('rawValue')||'').trim(),numeric=/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(rawValue)?Number(rawValue):null,mode=e.submitter?.value||'close',editId=state.labDraft.editId,payload={kind:'lab',date:state.labDraft.date,title:state.labDraft.title,rawValue,value:numeric,unit:String(fd.get('unit')||''),method:String(fd.get('method')||''),institution:String(fd.get('institution')||''),source:String(fd.get('source')||''),private:String(fd.get('private'))==='1'};try{if(editId)await correctRecord(editId,payload);else await saveRecord(payload);render();if(mode==='continue'&&!editId){recordDialog('lab',{...payload,id:''});toast('已保存；日期、项目、原值、单位、方法、机构和来源均保留，可继续录入')}else{state.labDraft=null;closeDialog();toast(editId?'检查原值已更正并新增版本':state.api?'检查原值已写入本机 SQLite':(numeric===null?'原值已保存；非纯数值暂不绘图':'检查原值已加入原型趋势'))}}catch(error){toast('检查原值未保存：'+error.message)}return}
 if(e.target.id==='record-form'){e.preventDefault();const fd=new FormData(e.target),kind=String(fd.get('kind')),mode=e.submitter?.value||'close',editId=String(fd.get('editId')||''),payload={kind,date:String(fd.get('date')||'')||null,title:String(fd.get('title')||''),text:String(fd.get('text')||''),source:String(fd.get('source')||'手工录入'),private:String(fd.get('private'))==='1'};try{if(editId)await correctRecord(editId,payload);else await saveRecord(payload);render();if(mode==='continue'&&!editId){recordDialog(kind,{...payload,id:''});toast(state.api?'记录已写入 SQLite；表单内容保留，可继续新增':'记录已加入原型；表单内容保留，可继续新增')}else{closeDialog();toast(editId?'记录已更正并新增版本':state.api?'记录已写入本机 SQLite':'已加入本次原型会话；未写 SQLite')}}catch(error){toast('记录未保存：'+error.message)}return}
 if(e.target.id==='mineru-token-form'){e.preventDefault();if(!state.api){toast('本形态未连接本机服务：无法保存 Token');return}const token=String(new FormData(e.target).get('token')||'').trim();if(!token){toast('Token 为空，未保存');return}apiJson('/mineru/token',{method:'POST',body:JSON.stringify({token})}).then(d=>{toast(d.ok?'已保存到本机密钥文件（'+(d.masked||'****')+'）':'保存失败：'+(d.error||'未知原因'));settingsDialog('mineru')}).catch(error=>toast('保存失败：'+error.message));return}
 if(e.target.id==='mineru-verify-form'){e.preventDefault();const picks=Array.from(by('dialog-root').querySelectorAll('[data-mineru-pick]:checked')).map(el=>el.dataset.mineruPick);if(!picks.length){toast('先勾选要入库的候选');return}apiJson('/mineru/verify',{method:'POST',body:JSON.stringify({profileKey:state.profileKey,acceptIds:picks})}).then(d=>{toast(d.note||('已入库 '+d.accepted.length+' 条'));state.mineruCandidates=null;closeDialog()}).catch(error=>toast('核对失败：'+error.message));return}
})
document.addEventListener('input',e=>{if(e.target.id==='ai-draft')state.drafts[state.profileKey]=e.target.value;if(e.target.dataset.filter)state.filter[e.target.dataset.filter]=e.target.value})
document.addEventListener('change',e=>{
 if(e.target.hasAttribute('data-mineru-consent')){state.cfgConsent=e.target.checked;settingsDialog('mineru');return}
 if(e.target.hasAttribute('data-mineru-file')){void inspectMineruFile(e.target.files?.[0]);return}
 if(e.target.hasAttribute('data-rail-events')){state.showEvents=e.target.checked;render();return}
 if(e.target.dataset.savedState){const [registry,registryId]=e.target.dataset.savedState.split(':');void updateSavedTrialState(registry,registryId,e.target.value).catch(error=>toast('收藏状态未变：'+error.message));return}
 if(e.target.dataset.filterSort!==undefined){state.filter.sort=e.target.value;return}
 if(e.target.dataset.chartMetric){const key=e.target.dataset.chartMetric,current=new Set(state.selectedMetrics||Object.keys(confirmedPublic(records()).filter(x=>x.kind==='lab'&&x.value!=null&&x.date&&Number.isFinite(Number(x.value))).reduce((acc,x)=>{(acc[comparableKey(x)]??=[]).push(x);return acc},{})).slice(0,4));if(e.target.checked){if(current.size>=4){e.target.checked=false;toast('一图秀最多同时显示 4 条指标');return}current.add(key)}else current.delete(key);state.selectedMetrics=[...current];render();return}
})
by('pane-splitter').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();state.pane=e.key==='Home'?45:e.key==='End'?25:Math.max(25,Math.min(45,state.pane+(e.key==='ArrowLeft'?2:-2)));renderShell()})
let drag=false;by('pane-splitter').addEventListener('pointerdown',e=>{drag=true;by('pane-splitter').setPointerCapture(e.pointerId)});by('pane-splitter').addEventListener('pointermove',e=>{if(!drag)return;const r=document.querySelector('.workspace-body').getBoundingClientRect();state.pane=Math.max(25,Math.min(45,Math.round(100*(r.right-e.clientX)/r.width)));renderShell()});by('pane-splitter').addEventListener('pointerup',()=>drag=false)
window.addEventListener('popstate',()=>{if(pvState.stack.length){pvPop();return}if(location.hash==='#page-view')return;if(location.hash==='#disease-primer')return;const m=location.hash.match(/^#view=(.*)$/);if(m){const [v,s]=decodeURIComponent(m[1]).split('/');state.route=v==='chart'?'one-chart':v==='mind'?'mind-burden':v||'home';state.sub=s||(state.route==='clinical'?'match':state.route==='settings'?'workspace':'')}else{state.route='home';state.sub=''}render()})
window.addEventListener('message',e=>{if(e.source!==window.parent)return;if(location.origin!=='null'&&e.origin!==location.origin)return;const data=e.data;if(!data||typeof data!=='object')return;if(data.type==='factor-vii-deficiency:directory-updated'&&data.root){state.directory=data.root;refreshApi({silent:true}).then(()=>{render();toast('资料目录已切换，患者数据已重新载入')}).catch(error=>{render();toast('目录已切换但数据载入失败：'+error.message)})}if(data.type==='factor-vii-deficiency:directory-result'&&data.message)toast(data.message)})
const syncNetwork=()=>{const next=navigator.onLine!==false;if(state.online===next)return;state.online=next;render();toast(next?'网络已恢复：官方外链与云解析入口已启用':'当前离线：官方外链与云解析入口已禁用')};window.addEventListener('online',syncNetwork);window.addEventListener('offline',syncNetwork)
const m=location.hash.match(/^#view=(.*)$/);if(m){const [v,s]=decodeURIComponent(m[1]).split('/');state.route=v==='chart'?'one-chart':v==='mind'?'mind-burden':v||'home';state.sub=s||(state.route==='clinical'?'match':state.route==='settings'?'workspace':'')}
/* 整页视图深链：#page=labs 直达「化验记录」层（starter probe 契约） */
;(function(){const h=(location.hash||'').replace(/^#/,'');if(/^page=([a-z]+)$/.test(h)&&h==='page=labs'){route('home');openPvLayer('化验记录',labsLayerHtml())}})()
window.fviiApp={state,ROUTES,profile,records,savedTrials,demo,route,render,refreshApi,chooseDirectory,runTrialSearch,saveTrial,saveProfile,saveRecord}
render()
if(apiBase()!=null)refreshApi({silent:true}).then(()=>render()).catch(error=>toast('本机数据连接失败，继续以明确标注的演示态运行：'+error.message))
})()
