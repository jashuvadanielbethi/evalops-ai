const hosted = document.documentElement.dataset.hosted === 'true'
const storageKey = 'evalops.runs.v1'
function browserRuns(){
 return JSON.parse(localStorage.getItem(storageKey) || '[]')
}
function saveRun(summary,rows){
 if(rows.length!==data.cases.length)throw Error('Incomplete run')
 const runs=browserRuns()
 const next=Math.max(latest.id,runs[0]?.id||0)+1
 runs.unshift({...summary,id:next,rows})
 localStorage.setItem(storageKey,JSON.stringify(runs.slice(0,50)))
 return next
}
function reportLink(run){
 if(!hosted)return '/report/'+run.id
 const lines=['# EvalOps AI — LLM Evaluation Pipeline','','| Version | Run | Accuracy | Pass | Compliance | Relevance | Mean µs | Est. USD | Gate |','|---|---|---|---|---|---|---|---|---|']
 for(const v of Object.keys(data.versions)){
  const x=run.version===v?run:data.runs.find(item=>item.version===v)
  lines.push('| '+[v+' '+data.versions[v],id(x),...keys.map(k=>pct(x[k])),x.us.toFixed(3),cost(x),x.correct>=data.gate?'Pass':'Fail'].join(' | ')+' |')
 }
 lines.push('','## '+id(run)+' · '+run.time,'')
 for(const row of run.rows)if(!row.passed)lines.push('- '+row.id+' '+row.product+' — '+row.failure)
 return 'data:text/markdown;charset=utf-8,'+encodeURIComponent(lines.join('\n'))
}
const $=s=>document.querySelector(s), main=$('main')
const paths={
Dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
'Run Evaluation':'M6 4L20 12 6 20Z',
'Test Cases':'M4 4H20V20H4Z M4 10H20 M10 4V20',
Results:'M4 20V12M11 20V4M18 20V9',
Accuracy:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
'Pass rate':'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 12l3 3 5-6',
'Avg. latency':'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l4 2',
'Estimated cost':'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M15 8H11a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9M12 6v2M12 16v2',
download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'}
const icon=k=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const pages=Object.keys(paths).slice(0,4),routes=['dashboard','run','cases','results']
let data,latest,selected,busy=false
const pill=s=>`<span class="pill ${s}">${s}</span>`
const status=b=>pill(b?'Pass':'Fail')
const name=v=>v+' · '+data.versions[v]
const id=r=>'#'+String(r.id).padStart(4,'0')
const pct=n=>Number(n.toFixed(1))+'%'
const cost=r=>'$'+r.cost.toFixed(6)
const time=r=>new Date(r.time).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const header=(i,s,actions='')=>`<header><div><h1>${pages[i]}</h1><p>${s}</p></div><div class="flex">${actions}</div></header>`
const table=(cols,body)=>`<table><thead><tr>${cols.map(c=>'<th>'+c+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table>`
const tr=cols=>'<tr>'+cols.map(c=>'<td>'+c+'</td>').join('')+'</tr>'
const track=n=>`<div class="track"><div style="width:${n}%"></div></div>`
const labels=['Accuracy','Pass rate','Compliance','Relevance'],keys=['correct','passed','policy','relevance']
function bars(){
 let svg=''
 for(let n=0;n<=100;n+=25){
 let y=180-1.5*n
 svg+=`<path d="M42 ${y}H550" stroke="#e9ecf4"/><text x="35" y="${y+4}" text-anchor="end">${n}%</text>`
 }
 keys.forEach((k,i)=>{
 let x=105+126*i
 svg+=`<text x="${x}" y="204">${labels[i]}</text>`
 Object.keys(data.versions).forEach((v,j)=>{
 let value=data.runs.find(r=>r.version===v)[k],h=value*1.5,b=x-18+j*36
 svg+=`<rect x="${b-15}" y="${180-h}" width="30" height="${h}" rx="4" fill="${j?'#694df1':'#c9bfff'}"/><text x="${b}" y="${173-h}" fill="#45506c">${pct(value)}</text>`
 })
 })
 return `<svg class="chart" viewBox="0 0 560 210" text-anchor="middle" font-size="11" fill="#73809a">${svg}</svg>`
}
function dashboard(){
 const r=latest,n=r.rows.length
 let metrics=[[labels[0],pct(r.correct),r.rows.filter(x=>x.correct).length+' of '+n+' correct'],[labels[1],pct(r.passed),r.rows.filter(x=>x.passed).length+' of '+n+' passed'],['Avg. latency',r.us.toFixed(2)+' µs','Per agent decision'],['Estimated cost',cost(r),'Modeled API usage · USD']]
 main.innerHTML=header(0,'Latest run '+id(r)+' &nbsp; / &nbsp; '+name(r.version)+' &nbsp; / &nbsp; '+time(r),'<a href="#run" class="btn">'+icon(pages[1])+'Run evaluation</a>')+
 '<div class="grid four">'+metrics.map(([k,v,t])=>`<div class="card kpi"><div class="row"><span class="icon">${icon(k)}</span>${k}</div><strong>${v}</strong><small>${t}</small></div>`).join('')+'</div>'+
 `<div class="grid pair"><div class="card"><div class="row"><h2>Version comparison</h2><div class="legend"><i></i>v1 Strict &nbsp; <i></i>v2 Balanced</div></div>${bars()}</div>
 <div class="card"><div class="row"><h2>Quality metrics</h2>${pill(r.version)}</div>${keys.map((k,i)=>`<div class="metric"><div class="row">${['Decision accuracy','Case pass rate','Policy compliance','Reason relevance'][i]}<b>${pct(r[k])}</b></div>${track(r[k])}</div>`).join('')}</div></div>
 <div class="card table"><div class="row"><h2>Recent evaluations</h2><small>Accuracy gate ≥ ${data.gate}%</small></div>${table(['Run','Agent version','Completed','Accuracy','Pass rate','Avg. latency','Gate'],data.runs.slice(0,6).map(x=>tr(['<button onclick="openRun('+x.id+')">'+id(x)+'</button>',name(x.version),time(x),pct(x.correct),pct(x.passed),x.us.toFixed(2)+' µs',status(x.correct>=data.gate)])).join(''))}</div>`
}
function openRun(i){selected=i;location.hash='results'}
function runPage(){
 main.innerHTML=header(1,'Refund policy suite')+`<div class="grid half"><div class="card"><h2>Run configuration</h2><div class="stack"><label for="version">Agent version</label><select id="version">${Object.keys(data.versions).reverse().map(v=>'<option value="'+v+'">'+name(v)+'</option>').join('')}</select><div class="row">Scenarios<b>${data.cases.length}</b></div><div class="row">Accuracy gate<b>≥ ${data.gate}%</b></div><div class="row">Inference<b>Local rules</b></div><button onclick="execute()" id="start">${icon(pages[1])}Run evaluation</button></div></div><div class="card" id="summary"></div></div><div id="feed"></div>`
 $('#version').onchange=preview;preview()
}
function preview(){
 const r=data.runs.find(x=>x.version===$('#version').value)
 summary(r,'Latest evaluation')
 feed(r.rows,'Recent decisions')
}
function summary(r,title){
 const ok=r.correct>=data.gate
 $('#summary').innerHTML=`<div class="row"><h2>${title}</h2><small>${id(r)} · ${time(r)}</small></div><div class="banner ${ok?'Pass':'Fail'}">${ok?'Passed':'Failed'} · ${pct(r.correct)} accuracy against ${data.gate}% gate</div>${keys.slice(1).map((k,i)=>`<div class="metric"><div class="row">${labels[i+1]}<b>${pct(r[k])}</b></div>${track(r[k])}</div>`).join('')}<button class="outline" style="margin-top:24px;width:100%" onclick="openRun(${r.id})">View results</button>`
}
function feed(rows,title){
 $('#feed').innerHTML='<div class="card table"><div class="row"><h2>'+title+'</h2><small>'+Math.min(rows.length,6)+' of '+rows.length+' cases</small></div>'+table(['Case','Product','Expected','Actual','Latency','Status'],rows.slice(-6).reverse().map(x=>tr([x.id,x.product,x.expected,x.actual,x.us.toFixed(2)+' µs',status(x.passed)])).join(''))+'</div>'
}
async function execute(){
 if(busy)return
 busy=true
 const v=$('#version').value,rows=[]
 $('#start').disabled=$('#version').disabled=true
 $('#summary').innerHTML='<h2>Evaluating '+name(v)+'</h2>'
 $('#feed').innerHTML=''
 try{
 const response=await fetch(hosted?'/api/run?version='+v:'/run/'+v,{method:'POST',headers:{'X-Eval':'run'}})
 if(!response.ok)throw Error('Run failed')
 const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer='',doneID
 while(true){
 const chunk=await reader.read()
 if(chunk.done)break
 buffer+=chunk.value
 const lines=buffer.split('\n');buffer=lines.pop()
 for(const line of lines){
 const x=JSON.parse(line)
 if(hosted&&x.summary){doneID=saveRun(x.summary,rows);continue}
 if(x.done){doneID=x.done;continue}
 rows.push(x)
 if(rows.length%5===0||lines.length<5){
 $('#summary').innerHTML='<h2>Evaluating '+name(v)+'</h2><strong>'+rows.length+' / '+data.cases.length+'</strong>'+track(rows.length/data.cases.length*100)
 feed(rows,'Live decisions')
 await new Promise(resolve=>setTimeout(resolve,65))
 }
 }
 }
 if(!doneID)throw Error()
 await load()
 selected=doneID
 summary(data.runs.find(x=>x.id===selected),'Evaluation complete')
 feed(rows,'Recent decisions')
 }catch{$('#summary').textContent='Evaluation interrupted. Refresh to check saved runs before retrying.'}
 finally{busy=false;$('#start').disabled=$('#version').disabled=false;renderIfChanged()}
}
function renderIfChanged(){if(location.hash!=='#run')render()}
const options=(label,list)=>'<option value="">'+label+'</option>'+[...new Set(list)].sort().map(s=>'<option>'+s+'</option>').join('')
function listing(rows,result){
 $('#list').innerHTML=`<div class="filters"><input placeholder="Search cases" aria-label="Search cases"><select aria-label="Expected decision">${options('All expected decisions',rows.map(x=>x.expected))}</select><select aria-label="Issue type">${options('All issues',rows.map(x=>x.issue))}</select>${result?'<select aria-label="Status">'+options('All statuses',['Pass','Fail'])+'</select>':''}<small id="count"></small></div><section id="rows"></section>`
 const filter=()=>{
 let [q,d,t,s]=Array.from(document.querySelectorAll('.filters input,.filters select'),el=>el.value)
 let subset=rows.filter(x=>(!d||x.expected===d)&&(!t||x.issue===t)&&(!s||s===(x.passed?'Pass':'Fail'))&&[x.id,x.product,x.message,x.issue,x.reason,x.actual].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 $('#count').textContent=subset.length+' of '+rows.length+' cases'
 if(result)$('#export').onclick=()=>download(subset,rows[0])
 $('#rows').innerHTML=subset.length?table(['Case ID','Product','Issue type','Amount','Expected',...(result?['Actual','Status']:['Expected reason']),''],subset.map(x=>{
 const cols=[x.id,x.product,x.issue,'₹'+x.amount.toLocaleString('en-IN'),pill(x.expected),...(result?[pill(x.actual),status(x.passed)]:[x.reason]),`<button aria-label="Details ${x.id}" aria-expanded="false" onclick="toggle(this)">Details</button>`]
 return tr(cols)+`<tr hidden class="detail"><td colspan="${cols.length}"><h3>${x.message}</h3><p>Day ${x.days} · Evidence: ${x.proof} · Expected reason: ${x.reason}</p>${result?`<p>Agent reason: ${x.answer} · Compliance: ${x.policy?'Pass':'Fail'} · Relevance: ${pct(x.relevance*100)} · ${x.us.toFixed(3)} µs · $${x.cost.toFixed(8)}${x.judge==null?'':' · Judge: '+x.judge}</p><p>${x.failure}</p>`:''}</td></tr>`
 }).join('')):'<div class="card">No matching cases. Clear a filter or change your search.</div>'
 }
 $('.filters').oninput=filter;filter()
}
function toggle(el){
 const next=el.closest('tr').nextElementSibling
 next.hidden=!next.hidden;el.textContent=next.hidden?'Details':'Close';el.setAttribute('aria-expanded',!next.hidden)
}
function download(rows,example){
 const csv=[Object.keys(example),...rows.map(x=>Object.values(x))].map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.download='evalops-'+selected+'.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function casesPage(){
 main.innerHTML=header(2,'Refund policy suite · '+data.cases.length+' scenarios')+'<div class="card table" id="list"></div>'
 listing(data.cases,false)
}
function results(){
 const r=data.runs.find(x=>x.id===selected)||latest
 selected=r.id
 const ds=[...new Set(r.rows.flatMap(x=>[x.expected,x.actual]))]
 const worst=r.rows.filter(x=>!x.passed).sort((a,b)=>a.policy-b.policy||a.correct-b.correct||a.relevance-b.relevance).slice(0,5)
 main.innerHTML=header(3,name(r.version)+' · '+pct(r.correct)+' accuracy',`<select aria-label="Evaluation run" onchange="selected=+this.value;results()">${data.runs.map(x=>'<option value="'+x.id+'" '+(x.id===selected?'selected':'')+'>'+id(x)+' · '+x.version+' · '+time(x)+'</option>').join('')}</select><button class="outline" id="export">${icon('download')}Export CSV</button><a class="btn" download="eval_report.md" href="${reportLink(r)}">${icon('download')}Download report</a>`)+
 `<div class="grid half"><div class="card"><h2>Confusion matrix</h2><p>Expected rows · Actual columns</p><div class="matrix">${table(['Expected',...ds],ds.map(d=>'<tr><td>'+d+'</td>'+ds.map(a=>{
 const n=r.rows.filter(x=>x.expected===d&&x.actual===a).length
 return '<td style="background:'+(n?(a===d?'rgba(104,73,239,'+Math.min(.67,.15+n*.035)+')':'#ffe1e6'):'#f6f7fb')+'">'+n+'</td>'
 }).join('')+'</tr>').join(''))}</div><small><i></i>Correct &nbsp; &nbsp; <i style="background:#ffb8c4"></i>Mismatch &nbsp; &nbsp; <i style="background:#ebedf6"></i>No cases</small></div>
 <div class="card failures"><div class="row"><h2>Worst failures</h2><small>${worst.length} shown</small></div>${worst.map(x=>'<section><b>'+x.id+' · '+x.product+'</b><p>'+x.failure+'</p></section>').join('')||'<p>All cases passed.</p>'}</div></div><div class="card table" id="list"></div>`
 listing(r.rows,true)
}
async function load(){
 data=await (await fetch(hosted?'/baseline.json':'/data')).json()
 if(hosted)data.runs=browserRuns().concat(data.runs)
 latest=data.runs[0]
 $('footer').innerHTML='<i></i>Pipeline online<br>'+(hosted?'Browser history':'Local engine')+' · '+data.cases.length+' cases'
}
function render(){
 if(busy)return
 const i=Math.max(0,routes.indexOf(location.hash.slice(1)||location.pathname.slice(1)))
 $('nav').innerHTML=pages.map((p,j)=>'<a class="'+(i===j?'active':'')+'" href="#'+routes[j]+'">'+icon(p)+p+'</a>').join('')
 ;[dashboard,runPage,casesPage,results][i]()
 scrollTo(0,0)
}
onhashchange=render
load().then(render).catch(()=>main.textContent='Unable to load evaluations. Refresh to reconnect.')
