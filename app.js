const $=x=>document.getElementById(x), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();
const tzDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const today=tzDate(), numDate=s=>s.slice(5).replace('-','/'), weekday=s=>new Intl.DateTimeFormat('zh-TW',{weekday:'short',timeZone:'Asia/Taipei'}).format(new Date(s+'T12:00:00+08:00'));
const S='practice-calendar-blank-v1'; let data;try{data=JSON.parse(localStorage.getItem(S));}catch{}if(!Array.isArray(data))data=[];let y=+today.slice(0,4),m=+today.slice(5,7)-1,selected='',filter='全部',expanded=false,edited=null,review=[];
// Keep independent, local recovery snapshots before any activity change or application update.
const RECOVERY_KEY='practice-calendar-blank-recovery-v1',RECOVERY_LIMIT=12;
let editingBase=null;
function readStoredRecords(){
 const raw=localStorage.getItem(S);if(raw===null)return data.slice();
 let latest;try{latest=JSON.parse(raw)}catch{throw Error('活動資料格式異常')}
 if(!Array.isArray(latest))throw Error('活動資料格式異常');
 return latest;
}
function currentRecords(){return readStoredRecords()}
function readSnapshots(){
 const raw=localStorage.getItem(RECOVERY_KEY);if(raw===null)return [];
 const list=JSON.parse(raw);if(!Array.isArray(list))throw Error('安全備份格式異常');
 return list.filter(x=>x&&typeof x.at==='string'&&Array.isArray(x.data));
}
function protectSnapshot(records,reason){
 if(!records.length)return;
 const list=readSnapshots(),signature=JSON.stringify(records);
 if(list.some(x=>JSON.stringify(x.data)===signature))return;
 const next=[{id:uid(),at:new Date().toISOString(),reason,data:records},...list].slice(0,RECOVERY_LIMIT);
 localStorage.setItem(RECOVERY_KEY,JSON.stringify(next));
}
function safeWriteRecords(next,reason,expected=null){
 try{
  const before=readStoredRecords();
  if(expected!==null&&JSON.stringify(before)!==expected){alert('其他視窗的活動已變更，請重新開啟後再操作。原資料未變更。');return false;}
  if(JSON.stringify(before)===JSON.stringify(next)){data=before;return true;}
  protectSnapshot(before,'修改前・'+reason);
  // Preserve the proposed complete result before committing it too. This ensures a later old tab cannot erase the only copy.
  protectSnapshot(next,'儲存版本・'+reason);
  localStorage.setItem(S,JSON.stringify(next));
  data=next;
  renderRecovery();
  return true;
 }catch(e){alert('無法安全儲存。原有活動沒有被覆蓋；請先匯出備份。');return false}
}
function renderRecovery(){
 const panel=$('recoveryList');if(!panel)return;
 try{const list=readSnapshots();panel.innerHTML=list.length?list.map(x=>'<div class="recovery-entry"><strong>'+esc(new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(x.at)))+' ・ '+esc(x.data.length)+' 筆</strong><p class="soft">'+esc(x.reason)+'</p><div class="toolbar"><button class="secondary" data-recover="'+esc(x.id)+'">合併回日曆</button><button class="plain" data-download-recovery="'+esc(x.id)+'">下載備份</button></div></div>').join(''):'<p class="soft">尚無安全備份；以後新增、編輯、刪除、合併或更新前會自動保留。</p>'}
 catch{panel.textContent='無法讀取本機安全備份；請先保留手上的 JSON 檔。'}
}
function matches(d,x){return x.date<=d&&(x.end||x.date)>=d}
function sorted(){return [...data].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')||a.title.localeCompare(b.title))}
function badge(x){return '<span class="badge '+(x.kind==='修福'?'fu':x.kind==='修慧'?'':'neutral')+'">'+esc(x.kind)+'</span>'}
function conflicted(x){return data.some(b=>b.id!==x.id&&b.status!=='不參加'&&x.status!=='不參加'&&b.date<=(x.end||x.date)&&(b.end||b.date)>=x.date)}
function eventHTML(x){return '<li class="event"><div class="event-date"><small>'+esc(weekday(x.date))+'</small>'+esc(numDate(x.date))+'</div><button class="event-card" data-id="'+esc(x.id)+'"><strong>'+esc(x.title)+'</strong><p>'+esc([x.end!==x.date&&x.end?'至 '+numDate(x.end):'',x.place||'地點待確認',x.time].filter(Boolean).join(' ・ '))+'</p><span class="category">'+esc(x.kind)+'</span><span class="status">'+esc(x.status)+'</span>'+(x.report?'<p>開放報名 '+esc(numDate(x.report))+'</p>':'')+(x.deadline?'<p>報名截止 '+esc(numDate(x.deadline))+'</p>':'')+(conflicted(x)?'<span class="conflict">日期重疊，請留意</span>':'')+'</button></li>'}
function render(){let list=sorted(),up=list.filter(x=>(x.end||x.date)>=today&&x.status!=='已完成'&&x.status!=='不參加'),x=up.find(x=>x.status!=='待報名'&&x.status!=='待確認')||up[0];$('todayLabel').textContent= today.slice(0,4)+' 年 '+numDate(today);$('next').innerHTML=x?'<div class="hero"><div class="hero-inner"><div class="dateblock"><small>'+esc(x.date.slice(5,7))+' 月</small><div class="day">'+esc(+x.date.slice(8))+'</div><small>'+esc(weekday(x.date))+'</small></div><div><h3>'+esc(x.title)+'</h3><p>'+esc(x.place||'地點待確認')+(x.time?' ・ '+esc(x.time):'')+'</p></div></div><div class="hero-foot"><span>'+esc(x.status)+'</span><button class="plain" data-id="'+esc(x.id)+'">查看活動</button></div></div>':'<div class="empty">日曆還是空白的。<br>從一項想參加的活動開始。<br><button class="secondary" data-view="add" style="margin-top:12px">新增活動</button></div>';
let reg=up.filter(x=>x.status==='待報名'&&(x.report||x.deadline)).sort((a,b)=>(a.report&&a.report>=today?a.report:a.deadline||a.report).localeCompare(b.report&&b.report>=today?b.report:b.deadline||b.report));
let regWasOpen=$('registrationDisclosure')?.open;let regSoon=reg.some(x=>new Date((x.report&&x.report>=today?x.report:x.deadline||x.report)+'T00:00:00+08:00')-new Date(today+'T00:00:00+08:00')<=7*86400000);
$('regReminder').innerHTML=reg.length?'<details class="fold" id="registrationDisclosure" '+(regWasOpen||regSoon?'open':'')+'><summary><span>報名提醒</span><span class="fold-meta">最近 '+(reg[0].deadline&&(!reg[0].report||reg[0].report<today)?'截止 ':'開放 ')+esc(numDate(reg[0].report&&reg[0].report>=today?reg[0].report:reg[0].deadline||reg[0].report))+'</span></summary><ul class="reg-list fold-body">'+reg.map(x=>'<li><button data-id="'+esc(x.id)+'">'+esc(x.title)+'（'+esc(numDate(x.date))+'）<small>'+(x.report?esc(numDate(x.report))+' 開放報名'+(x.report<=today?'・已到公告開放日':''):'')+(x.deadline?(x.report?' ／ ':'')+esc(numDate(x.deadline))+' 截止報名':'')+'</small></button></li>').join('')+'</ul></details>':'';
$('calendarSummary').textContent=y+' 年 '+(m+1)+' 月';$('monthLabel').textContent=y+' 年 '+(m+1)+' 月';let start=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();let grid=['日','一','二','三','四','五','六'].map(w=>'<div class="weekday">'+w+'</div>').join('')+'<span></span>'.repeat(start);
for(let d=1;d<=days;d++){let t=[y,String(m+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-');let types=[...new Set(data.filter(x=>matches(t,x)&&x.status!=='不參加').map(x=>x.kind))];grid+='<button class="cell '+(t===today?'today':'')+'" aria-label="'+t+' '+types.length+'種活動" aria-pressed="'+(selected===t)+'" data-date="'+t+'">'+d+'<span class="dots">'+types.map(k=>'<i class="dot '+(k==='修福'?'fu':k==='修慧'?'':'neutral')+'"></i>').join('')+'</span></button>'}
$('grid').innerHTML=grid;
$('listTitle').textContent=selected?numDate(selected)+' 活動':expanded?'全部近期活動':'接下來';
$('allUpcoming').textContent=selected?'回到近期':expanded?'收起':'全部活動';
$('allUpcoming').setAttribute('aria-expanded',String(expanded||!!selected));
$('filters').hidden=!expanded&&!selected;
$('filters').innerHTML=['全部','修福','修慧','待報名'].map(f=>'<button class="chip '+(f===filter?'active':'')+'" data-filter="'+f+'">'+f+'</button>').join('');
let filtered=(selected?list.filter(x=>matches(selected,x)):up).filter(x=>filter==='全部'||(filter==='待報名'?x.status===filter:x.kind===filter));
if(!selected&&!expanded)filtered=filtered.filter(a=>a.id!==x?.id).slice(0,3);
$('events').innerHTML=filtered.length?filtered.map(eventHTML).join(''):(selected?'<li class="empty">這天沒有活動。</li>':up.length?'<li class="empty">暫無其他活動。</li>':'');
$('recordList').innerHTML=list.filter(x=>x.status==='已完成').map(eventHTML).join('')||'<div class="empty">完成一項活動後，會留在這裡。</div>';
$('registrationList').innerHTML=list.filter(x=>x.status==='待報名').map(eventHTML).join('')||'<div class="empty">目前沒有待報名活動。</div>';}
const titles={home:['日子有光','把每一次用心，留在日常。'],add:['新增活動','把海報與文字化成行程。'],records:['修行足跡','走過的日子，自然留下足跡。'],settings:['我的工具','讓修行日曆更貼近自己。']};
function view(v){Object.keys(titles).forEach(k=>$(k).hidden=k!==v);document.querySelectorAll('.nav [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));$('viewTitle').textContent=titles[v][0];$('viewSub').textContent=titles[v][1];window.scrollTo(0,0)}
function open(x){edited=x?.id||null;editingBase=x?JSON.stringify(x):null;let a=x||{title:'',date:today,end:today,time:'',place:'',kind:'待分類',status:'想參加',note:'',report:'',source:''};for(let k of ['Title','Date','End','Time','Place','Kind','Status','Note','Report','Deadline','Source'])$('e'+k).value=a[k.toLowerCase()]||'';$('delete').hidden=!edited;$('eLink').innerHTML=/^https?:\/\//.test(a.source||'')?'<a href="'+esc(a.source)+'" rel="noopener noreferrer" target="_blank">開啟官方公告</a>':'';$('editor').showModal()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.view)view(b.dataset.view);if(b.dataset.id)open(data.find(x=>x.id===b.dataset.id));if(b.dataset.date){selected=b.dataset.date;filter='全部';render();$('listTitle').scrollIntoView({block:'nearest'})}if(b.dataset.filter){filter=b.dataset.filter;expanded=true;render()}})
$('prev').onclick=()=>{if(--m<0){m=11;y--}selected='';render()};$('nextMonth').onclick=()=>{if(++m>11){m=0;y++}selected='';render()};$('todayBtn').onclick=()=>{y=+today.slice(0,4);m=+today.slice(5,7)-1;selected='';render()};$('allUpcoming').onclick=()=>{if(selected){selected='';expanded=false}else expanded=!expanded;filter='全部';render()};$('manual').onclick=()=>open();$('closeEdit').onclick=()=> $('editor').close();
$('edit').onsubmit=e=>{
 e.preventDefault();let latest;try{latest=currentRecords()}catch{alert('原資料無法讀取，已停止儲存。');return}
 const old=edited?latest.find(x=>x.id===edited):null;
 if(edited&&(!old||JSON.stringify(old)!==editingBase)){alert('這筆活動已在其他視窗變更，請關閉並重新開啟活動。原紀錄未覆蓋。');return}
 let a={...(old||{}),id:edited||uid()};
 for(let k of ['Title','Date','End','Time','Place','Kind','Status','Note','Report','Deadline','Source'])a[k.toLowerCase()]=$('e'+k).value.trim();
 if(a.report&&a.deadline&&a.deadline<a.report){alert('報名截止不可早於開放日');return}if(!a.end)a.end=a.date;if(a.end<a.date){alert('結束日期不能早於開始日期');return}
 const next=edited?latest.map(x=>x.id===edited?a:x):[...latest,a];
 if(!safeWriteRecords(next,edited?'編輯活動':'新增活動',JSON.stringify(latest)))return;
 render();$('editor').close();view('home')
};
$('delete').onclick=()=>{
 if(!edited||!confirm('確定刪除這項活動？系統會先保留安全備份。'))return;
 let latest;try{latest=currentRecords()}catch{alert('無法讀取原紀錄，已停止刪除。');return}
 const old=latest.find(x=>x.id===edited);
 if(!old||JSON.stringify(old)!==editingBase){alert('活動已有變更，請重新開啟核對。');return}
 if(!safeWriteRecords(latest.filter(x=>x.id!==edited),'刪除活動',JSON.stringify(latest)))return;
 render();$('editor').close()
};
let mergeDraft=null;
function downloadBackup(rows,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,data:rows,versionHistory:releaseHistory},null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('backup').onclick=()=>{try{downloadBackup(currentRecords(),'修福修慧-'+today+'.json')}catch{alert('目前資料無法讀取，請從近期安全備份下載。')}};
$('recoveryList').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 try{const entry=readSnapshots().find(x=>x.id===(b.dataset.recover||b.dataset.downloadRecovery));if(!entry)return;
  if(b.dataset.recover)previewMerge({version:2,data:entry.data});
  else downloadBackup(entry.data,'修福修慧-安全備份-'+entry.at.slice(0,16).replace(/[:T]/g,'-')+'.json');
 }catch{alert('無法讀取該安全備份。原資料未變更。')}
});

function mergeDescription(x){return [x.title,x.date+(x.end&&x.end!==x.date?' 至 '+x.end:''),x.place,x.time,x.kind,x.status,x.report?'報名 '+x.report:'',x.note?'備註：'+x.note:'',x.source?'來源：'+x.source:''].filter(Boolean).join(' ・ ')}
function previewMerge(p){
 const initial=currentRecords(),plan=PracticeMerge.planBackupMerge(initial,p.data);
 mergeDraft={p,plan,base:JSON.stringify(initial)};
 $('mergeSummary').textContent='原有 '+initial.length+' 筆；可新增 '+plan.additions.length+' 筆；完全重複 '+plan.duplicates+' 筆；內容不同 '+plan.conflicts.length+' 筆。';
 $('mergeConflicts').innerHTML=plan.conflicts.map((c,i)=>'<div class="merge-conflict"><strong>'+esc(c.incoming.title)+'</strong><span class="soft">原有：'+esc(mergeDescription(c.existing))+'</span><span class="soft">備份：'+esc(mergeDescription(c.incoming))+'</span><label class="check"><input type="checkbox" data-merge-conflict="'+i+'" checked><span>保留匯入版本（多新增一筆，不改原有活動）</span></label></div>').join('');
 if(!$('mergeDialog').open)$('mergeDialog').showModal();
}
$('restore').onchange=async e=>{try{if(!e.target.files[0])return;let p=JSON.parse(await e.target.files[0].text());if(!p||!Array.isArray(p.data))throw Error('無效格式');previewMerge(p)}catch{alert('無法讀取備份。請確認這是有效的修福修慧備份檔；原資料沒有變更。')}finally{e.target.value=''}};
$('cancelMerge').onclick=()=>{$('mergeDialog').close();mergeDraft=null};
$('mergeDialog').addEventListener('cancel',()=>{mergeDraft=null});
$('applyMerge').onclick=()=>{
 if(!mergeDraft)return;let latest;try{latest=currentRecords()}catch{alert('原資料無法讀取，已停止合併。');return}
 if(JSON.stringify(latest)!==mergeDraft.base){previewMerge(mergeDraft.p);alert('現有紀錄已有變更，請重新核對合併清單。');return}
 const chosen=mergeDraft.plan.additions.concat(mergeDraft.plan.conflicts.filter((c,i)=>document.querySelector('[data-merge-conflict="'+i+'"]')?.checked).map(c=>c.incoming));
 try{const result=PracticeMerge.applyBackupMerge(latest,chosen,uid);
  if(!safeWriteRecords(result.data,'合併備份',JSON.stringify(latest)))return;
  mergeReleaseNotes(mergeDraft.p.versionHistory);
  $('mergeDialog').close();mergeDraft=null;render();toast('已合併 '+result.added+' 筆；原活動完整保留。');
 }catch(e){alert('無法儲存合併結果；原有資料未變更。')}
};
function toast(t){let x=$('toast');x.textContent=t;x.hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>x.hidden=true,3500)}
function showReview(rows){review=rows;$('review').hidden=false;$('reviewItems').innerHTML=rows.length?'<p class="soft">共辨識出 '+rows.length+' 筆候選。核對並勾選後再加入；重複共修可整組選取。</p>'+rows.map((x,i)=>'<div class="review-card"><label class="check"><input type="checkbox" '+((x.warning||x.repeatUntil||/截止|額滿/.test(x.printedStatus||''))?'':'checked')+' data-check="'+i+'"><span><strong>'+esc(x.title)+'</strong><br>'+esc(x.date)+(x.end!==x.date?' 至 '+esc(x.end):'')+' ・ '+esc(x.kind)+(x.place?' ・ '+esc(x.place):'')+(x.time?' ・ '+esc(x.time):'')+(x.lead?'<br><small>帶領：'+esc(x.lead)+'</small>':'')+(x.printedStatus?'<br>'+esc(x.printedStatus):'')+(x.deadline?'<br>報名截止：'+esc(x.deadline):x.reportDetail?'<br>報名階段：'+esc(x.reportDetail):x.report?'<br>開放報名：'+esc(x.report):'')+(x.repeatUntil?'<br>每週'+esc(x.repeatWeekday)+'，至 '+esc(x.repeatUntil)+'（'+PracticeParse.expandRepeats(x).length+' 次，可勾選整組）':'')+(x.note&&/資格[：:]/.test(x.note)?'<br><small>'+esc((x.note.match(/(?:報名資格|參加資格|資格)[：:]([^\n]+)/)||[])[0]||'')+'</small>':'')+(x.warning?'<br><span class="error">'+esc(x.warning)+'</span>':'')+'</span></label><details><summary class="soft">查看／修正詳細內容</summary><label>活動名稱<input data-field="title" data-i="'+i+'" value="'+esc(x.title)+'"></label><div class="two"><label>日期<input type="date" data-i="'+i+'" data-field="date" value="'+esc(x.date)+'"></label><label>結束<input type="date" data-i="'+i+'" data-field="end" value="'+esc(x.end)+'"></label></div><label>地點<input data-i="'+i+'" data-field="place" value="'+esc(x.place)+'"></label><div class="two"><label>類別<select data-i="'+i+'" data-field="kind">'+['修福','修慧','待分類'].map(k=>'<option '+(k===x.kind?'selected':'')+'>'+k+'</option>').join('')+'</select></label><label>時間<input data-i="'+i+'" data-field="time" value="'+esc(x.time)+'"></label></div><label>報名開放日（如有）<input type="date" data-i="'+i+'" data-field="report" value="'+esc(x.report)+'"></label><label>報名截止日（如有）<input type="date" data-i="'+i+'" data-field="deadline" value="'+esc(x.deadline)+'"></label><label>活動內容及備註<textarea data-i="'+i+'" data-field="note" rows="5">'+esc(x.note)+'</textarea></label></details></div>').join(''):'<p class="empty">沒有辨識出日期。請確認原文含日期，或上傳更清楚照片。</p>';$('confirmImport').disabled=!rows.length}
$('parseBtn').onclick=()=>showReview(PracticeParse.parse($('paste').value,Number(today.slice(0,4)),today));
$('confirmImport').onclick=()=>{let latest;try{latest=currentRecords()}catch{alert('原資料無法讀取，已停止匯入。');return}let next=latest.slice(),count=0;for(let i=0;i<review.length;i++){if(!document.querySelector('[data-check="'+i+'"]').checked)continue;let x={...review[i],id:uid(),status:'想參加'};for(let b of document.querySelectorAll('[data-i="'+i+'"]'))x[b.dataset.field]=b.value;if(!x.title||!x.date||x.end<x.date||(x.repeatUntil&&x.repeatUntil<x.date))continue;if(x.report||x.deadline)x.status='待報名';else if(/待公告/.test(x.printedStatus||''))x.status='待確認';for(let item of PracticeParse.expandRepeats(x)){item.id=uid();delete item.warning;delete item.printedStatus;if(!next.some(b=>b.date===item.date&&b.title.replace(/\s/g,'')===item.title.replace(/\s/g,'')&&(!b.place||!item.place||b.place===item.place))){next.push(item);count++}}}if(!safeWriteRecords(next,'加入辨識活動',JSON.stringify(latest)))return;render();$('review').hidden=true;$('paste').value='';view('home');toast('已加入 '+count+' 筆活動。')};
function loadOcr(){return new Promise((ok,no)=>{if(window.Tesseract)return ok();let s=document.createElement('script');s.src='ocr/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
let photoBusy=false;
$('photo').onchange=async e=>{let f=e.target.files[0];if(!f||photoBusy)return;
if(!$('review').hidden&&review.length&&!confirm('目前尚有未匯入的活動候選。確定改用這張海報？')){e.target.value='';return;}
review=[];$('review').hidden=true;$('confirmImport').disabled=true;photoBusy=true;$('photo').disabled=true;$('parseBtn').disabled=true;$('highPrecisionOcr').disabled=true;
let worker,fellBack=false;try{
if($('highPrecisionOcr').checked){try{
 let result=await PracticePaddle.recognize(f,t=>{$('ocrStatus').textContent=t});
 $('paste').value=PracticePaddle.rowText(result.items||[]);
 let candidate=PracticePaddle.parseResult(result,PracticeParse,Number(today.slice(0,4)),today);
 $('paste').value=candidate.text;$('ocrStatus').textContent='高精度本機辨識完成（無需金鑰、未上傳照片）。請核對候選後才加入。';showReview(candidate.rows);return;
}catch{fellBack=true;$('ocrStatus').textContent='高精度引擎暫時無法使用，自動改用原本本機辨識…';}}
$('ocrStatus').textContent=(fellBack?'高精度引擎未能完成；啟用原本本機繁體中文辨識…':'正在準備本機繁體中文辨識…');await loadOcr();let url=new URL('ocr/',location.href).href;worker=await Tesseract.createWorker(['chi_tra'],1,{workerPath:url+'worker.min.js',corePath:url+'tesseract-core-lstm.wasm.js',langPath:url,logger:m=>{$('ocrStatus').textContent='照片辨識中… '+Math.round((m.progress||0)*100)+'%'}});const base=Number(today.slice(0,4));await worker.setParameters({tessedit_pageseg_mode:3});let original=await worker.recognize(f,{}, {blocks:true,text:true});let rawText=original.data.text,tab=PracticeParse.table(rawText,base,today);
if(tab){$('paste').value=rawText;$('ocrStatus').textContent='已辨識活動表：逐列整理日期、地點與報名資訊；請核對候選。';showReview(tab);return;}
let labeled=PracticeParse.labeledPoster(rawText,base,today);
if(labeled){
 if(labeled.some(x=>x.warning&&x.warning.includes('主標題'))){try{
  const pieces=await PracticeOCR.prepareTitleStrips(f);
  await worker.setParameters({tessedit_pageseg_mode:7});
  for(const strip of pieces){const rr=await worker.recognize(strip);let t=rr.data.text.trim();if(t)rawText+='\n'+t;}
  await worker.setParameters({tessedit_pageseg_mode:3});
  labeled=PracticeParse.labeledPoster(rawText,base,today)||labeled;
 }catch(e){console.warn('Poster heading refinement unavailable',e)}}
 $('paste').value=rawText;$('ocrStatus').textContent='已辨識分梯活動與報名階段，請核對候選。';showReview(labeled);return;
}
let enhanced;try{enhanced=await PracticeOCR.prepare(f)}catch{enhanced=f}let r=enhanced===f?original:await worker.recognize(enhanced,{}, {blocks:true,text:true});let txt=r.data.text;
let dateLines=(r.data.blocks||[]).flatMap(b=>b.paragraphs||[]).flatMap(p=>p.lines||[]).filter(l=>(l.text.match(/\d{1,2}\s*\/\s*\d{1,2}/g)||[]).length>=3);
if(dateLines.length&&enhanced!==f){try{let darker=await PracticeOCR.prepare(f,.53),im=await createImageBitmap(darker);let fullW=im.width,fullH=im.height;im.close();let wd=txt.replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1').match(/每[週周星期]+([一二三四五六日天])/);let day=wd?{日:0,天:0,一:1,二:2,三:3,四:4,五:5,六:6}[wd[1]]:null;
let posterYear=Number((txt.match(/(20\d{2})\s*年/)||[])[1])||base;let score=t=>{let a=PracticeParse.dates(t,posterYear,posterYear===base?today:'');return a.length*2+(day===null?0:a.filter(d=>new Date(d.date+'T12:00:00Z').getUTCDay()===day).length*3)};
await worker.setParameters({tessedit_pageseg_mode:7,tessedit_char_whitelist:'0123456789/、年月日，, '});
for(const l of dateLines){let b=l.bbox,left=Math.max(0,b.x0-4),top=Math.max(0,b.y0-4),width=Math.min(fullW-left,b.x1-b.x0+16),height=Math.min(fullH-top,b.y1-b.y0+13);let q=await worker.recognize(darker,{rectangle:{left,top,width,height}}),candidate=q.data.text.trim();if(score(candidate)>score(l.text)){let original=l.text.trim();if(original)txt=txt.replace(original,candidate)}} 
await worker.setParameters({tessedit_pageseg_mode:3,tessedit_char_whitelist:''});}catch(e){console.warn('Date line refinement unavailable',e)}}let rows=PracticeParse.parse(txt,base,today);if(rows.length===0){txt=rawText;rows=PracticeParse.parse(txt,base,today)}$('paste').value=txt;$('ocrStatus').textContent='已辨識照片，可能有漏字或錯字；請對照原圖核對全部日期、名稱及筆數。';showReview(rows);}catch(err){$('ocrStatus').textContent='照片辨識未成功。可換一張清晰照片，或貼上相簿「原況文字」辨識內容。';console.error(err)}finally{try{if(worker)await worker.terminate()}catch{}e.target.value='';photoBusy=false;$('photo').disabled=false;$('parseBtn').disabled=false;$('highPrecisionOcr').disabled=false;if(fellBack&&!$('review').hidden&&review.length)$('ocrStatus').textContent='使用原本本機辨識完成（高精度引擎未能使用）；請核對活動。';}};
// Version logic follows the Dhammapada tool: APPV is displayed, app-ver identifies the build, CHG explains it.
const APP_BUILD=document.querySelector('meta[name="app-ver"]')?.content||'';
let updateRegistration=null,checkingVersion=false,latestBuild='',lastCheck=0;
const versionNumber=PracticeMerge.versionNumber;
function addVersionNote(parent,c){let p=document.createElement('p'),b=document.createElement('b');b.textContent=c.v+'　'+(c.d||'');p.appendChild(b);p.appendChild(document.createElement('br'));p.appendChild(document.createTextNode(c.t||''));parent.appendChild(p)}
const HISTORY_KEY='practice-calendar-blank-release-history-v1';
let releaseHistory=PracticeMerge.mergeVersionNotes(CHG);
function mergeReleaseNotes(...lists){
 let saved=[];try{saved=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]')}catch{}
 releaseHistory=PracticeMerge.mergeVersionNotes(releaseHistory,saved,CHG,...lists);
 try{localStorage.setItem(HISTORY_KEY,JSON.stringify(releaseHistory))}catch{}
 displayVersionHistory();
}
function displayVersionHistory(){let e=$('versionHistory');e.textContent='';for(const c of releaseHistory.filter(c=>versionNumber(c.v)<=versionNumber(APPV)))addVersionNote(e,c)}
async function checkVersion(manual=false){
 if(checkingVersion||(!manual&&Date.now()-lastCheck<30000))return;
 checkingVersion=true;lastCheck=Date.now();$('versionStatus').textContent='正在檢查版本…';
 try{
  const u=new URL('version.json',location.href);u.searchParams.set('v',Date.now());
  const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('version unavailable');
  const j=await r.json();
  if(!/^\d{8}-\d{4}$/.test(j['app-ver']||'')||!versionNumber(j.APPV)||!Array.isArray(j.CHG))throw Error('invalid version');
  mergeReleaseNotes(j.CHG);
  const newer=j['app-ver']>APP_BUILD&&versionNumber(j.APPV)>=versionNumber(APPV);
  latestBuild=newer?j['app-ver']:'';
  $('updateBanner').hidden=!newer;$('versionStatus').textContent=newer?'已有新版 '+j.APPV+'，請按更新。':'目前已是最新版。';
  if(newer){
   $('updateTitle').textContent='有新版本 '+j.APPV;$('updateNotes').textContent='';
   for(const c of j.CHG.filter(c=>versionNumber(c.v)>versionNumber(APPV)).slice(0,3))addVersionNote($('updateNotes'),c);
  }
  if(updateRegistration)updateRegistration.update().catch(()=>{});
 }catch{$('versionStatus').textContent='目前無法連線確認版本；連線後會再檢查。'}
 finally{checkingVersion=false}
}
$('versionInfo').textContent='目前版本 '+APPV;
mergeReleaseNotes();
$('checkUpdate').onclick=()=>checkVersion(true);
$('applyUpdate').onclick=async()=>{
 if(!latestBuild)return;
 if((!$('review').hidden||$('editor').open||$('mergeDialog').open||$('paste').value.trim())&&!confirm('更新前尚有未匯入或未儲存的內容，確定更新？'))return;
 try{protectSnapshot(currentRecords(),'更新前')}catch{alert('無法建立安全備份，已暫停更新。請先匯出活動備份。');return}
 $('applyUpdate').disabled=true;
 try{if(updateRegistration)await updateRegistration.update()}catch{}
 const u=new URL(location.href);u.searchParams.set('v',latestBuild);u.searchParams.set('_update',Date.now());location.replace(u.href)
};
try{protectSnapshot(currentRecords(),'開啟工具')}catch{}
render();renderRecovery();
window.addEventListener('storage',e=>{if(e.key===S&&!$('editor').open&&!$('mergeDialog').open){try{data=currentRecords();render()}catch{}}if(e.key===RECOVERY_KEY)renderRecovery()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{updateRegistration=r;return r.update()}).catch(()=>{});
checkVersion(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()});window.addEventListener('online',()=>checkVersion(true));
setInterval(()=>{if(!document.hidden)checkVersion()},300000);

// Optional research is read-only. This dialog never writes records, backup or personal data.
let researchRows=[];
const researchSelected=()=>researchRows.filter((_,i)=>document.querySelector('[data-research-check="'+i+'"]')?.checked);
$('openResearch').onclick=()=>{
 try{researchRows=currentRecords().filter(x=>!['已完成','不參加'].includes(x.status));}catch{alert('無法讀取活動，已停止。');return}
 $('researchItems').innerHTML=researchRows.length?researchRows.map((x,i)=>'<div class="research-item"><label class="check"><input type="checkbox" data-research-check="'+i+'"><span><strong>'+esc(x.title)+'</strong><br>'+esc(x.date)+(x.end&&x.end!==x.date?' 至 '+esc(x.end):'')+' ・ '+esc(x.place||'地點待確認')+'</span></label><div id="researchResult'+i+'"></div></div>').join(''):'<p class="empty">尚無可核對活動。請先新增想參加的活動。</p>';
 $('researchStatus').textContent='';$('researchDialog').showModal();
};
$('closeResearch').onclick=()=>$('researchDialog').close();
function researchLink(url,label){return url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':''}
$('runResearch').onclick=async()=>{
 let rows=researchRows.map((x,i)=>({x,i})).filter(({i})=>document.querySelector('[data-research-check="'+i+'"]')?.checked);
 if(!rows.length){$('researchStatus').textContent='請先勾選想核對的活動。';return}
 $('runResearch').disabled=true;$('researchStatus').textContent='正在讀取支援的官方公告…';
 for(const {i} of rows)$('researchResult'+i).textContent='核對中…';
 await Promise.all(rows.map(async({x,i})=>{
 const r=await FuhuiResearch.verify(x);
 let body;
 if(r.state==='checked'||r.state==='snapshot'){
 const fields=[['公告活動日期',r.date+' 至 '+r.end],['公告地點',r.place],['報名',r.reportDetail||r.report||'待確認'],['報名截止',r.cutoff],['資格',r.eligibility],['費用',r.fee],['時段',r.time],['異動／名額',r.availability],['官方頁更新日',r.updated],[r.state==='snapshot'?'上次核對時間':'本次讀取時間',new Date(r.checked).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})]];
 body=(r.state==='snapshot'?'<strong>上次核對資料（非即時）</strong><p class="soft">本次無法連線，請開原公告確認有無變更。</p>':'<strong>已讀取官方公告</strong>')+((x.end&&x.end!==r.end)||(x.report&&r.report&&x.report!==r.report)?'<p class="error">與原活動不同，請核對後自行修正；未寫入。</p>':'')+fields.map(([k,v])=>'<p><b>'+esc(k)+'：</b>'+esc(v)+'</p>').join('')+researchLink(r.url,'原公告')+' '+researchLink(r.registration,'官方報名入口')+' '+researchLink(r.related,'相關官方新聞');
 }else{
 const msg={unknown:'目前沒有可直接核對的官方公告。',unmatched:'已讀取公告，但未找到完全相符的場次；原日期不變。',error:'未能讀取官方公告（可能離線或網站暫時無法連線）。沒有核對成功。'}[r.state];
 body='<strong>仍待查證</strong><p>'+esc(msg)+(r.volunteer?' 傳戒活動的日期不等於義工報到日期，請核對義工專屬通知。':'')+'</p>'+researchLink(r.url||FuhuiResearch.publicUrl(x.source),'開啟官方來源')+' '+researchLink(FuhuiResearch.searchURL(x),'搜尋法鼓山官方網站')+'<p class="soft">搜尋連結會將此活動名稱及年份交給搜尋引擎，僅在你點擊時送出。</p>';
 }
 $('researchResult'+i).innerHTML='<div class="research-result">'+body+'</div>';
 }));
 $('researchStatus').textContent='完成本輪核對；原活動與備份維持原樣。';$('runResearch').disabled=false;
};
$('copyResearch').onclick=async()=>{
 const rows=researchSelected();if(!rows.length){$('researchStatus').textContent='請先勾選活動。';return}
 const text=FuhuiResearch.handoff(rows);
 try{await navigator.clipboard.writeText(text);$('researchStatus').textContent='已複製勾選活動的名稱與日期，未傳送；請貼到安安的聊天。'}catch{
 const el=document.createElement('textarea');el.value=text;el.setAttribute('readonly','');$('researchStatus').replaceChildren(document.createTextNode('請手動複製下方文字，再貼到安安的聊天。'),el);el.select();
 }
};
