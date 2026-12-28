/* Public sources only. No calendar data, credentials, images or private notes leave the device. */
(function(g){
'use strict';
const tannan='https://tannan.ddm.org.tw/xmnews/cont?sid=0N087385116154418008&xsmsid=0L067853704871004432';
const bodhi='https://care.ddm.org.tw/default-fagushan/xcevent/cont?sid=0N339730629048941563&xsmsid=0K342620133065721553';
const bodhiNews='https://sfcb.ddm.org.tw/default-ddmtw/xmnews/cont?sid=0Q348359151644010904&xsmsid=0K297353878952538129';
const date=(y,m,d)=>String(y)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const md=s=>String(s||'').split('-').slice(1).map(Number).join('/');
function route(x){
 const title=clean(x.title),place=clean(x.place),year=String(x.date||'').slice(0,4);
 if(year==='2027'&&/禪二/.test(title)&&/天南寺/.test(title+' '+place))return {id:'tannan',url:tannan};
 if(year==='2027'&&/菩薩戒/.test(title)&&!/義工|護寮|住宿組|出坡|招募/.test(title+' '+place+' '+String(x.note||'')))return {id:'bodhi',url:bodhi};
 return null;
}
function publicUrl(s){try{let u=new URL(s);return u.protocol==='https:'&&(u.hostname==='ddm.org.tw'||u.hostname.endsWith('.ddm.org.tw')||u.hostname==='ddm.tw')?u.href:''}catch{return ''}}
function searchURL(x){let q=[clean(x.title).slice(0,140),String(x.date||'').slice(0,4),'法鼓山 site:ddm.org.tw'].join(' ');return 'https://www.google.com/search?q='+encodeURIComponent(q)}
function handoff(xs){return '請幫我查下列活動的最新官方公告，逐項列出日期、地點、報名開放及截止時間、資格、費用、名額/異動、來源網址與核對時間；不確定就留待確認，不要替我報名或修改原活動。\n'+xs.map(x=>'- '+clean(x.title)+'｜'+String(x.date||'')+(x.end&&x.end!==x.date?' 至 '+x.end:'')).join('\n')}
// Public facts checked 2026-12-28; previous observations, not live.
function snapshot(x,r){
 const common={state:'snapshot',url:r.url,checked:'2026-12-28T13:13:32Z',availability:'即時名額、是否額滿或取消仍待確認',fee:'待確認',time:'待確認',cutoff:'待確認'};
 if(r.id==='tannan'){
 const dates={'2027-03-26':['2027-03-28','2027-02-09','https://ddm.tw/djtbjbsj'],'2027-04-09':['2027-04-11','2027-02-23','https://ddm.tw/mttxw2iv']},a=dates[x.date];
 return a?{...common,date:x.date,end:a[0],report:a[1],registration:a[2],place:'法鼓山天南寺',eligibility:'初級禪訓班結業；曾參加一次禪一者優先。',updated:'2026-11-16'}:null;
 }
 if(r.id==='bodhi'){
 const end={'2027-03-04':'2027-03-07','2027-03-11':'2027-03-14'}[x.date];
 return end?{...common,date:x.date,end,place:'法鼓山世界佛教教育園區（新北市金山區法鼓路555號）',report:'2027-01-01',reportDetail:'2026-12-15 09:00 預填報名表；2027-01-01 09:00 線上取號',eligibility:'法鼓山體系會員或皈依弟子，年滿13足歲（一般受戒者，非義工）。',cutoff:'額滿為止（未公告固定截止日）',updated:'2026-12-18',related:bodhiNews}:null;
 }
 return null;
}
function safeDoc(html){return new DOMParser().parseFromString(String(html).replace(/<(?:img|iframe|object|embed|link|video|audio|source|script|style)\b[^>]*>/gi,''),'text/html')}
function parseHTML(html,r,x){
 const doc=safeDoc(html);
 const txt=clean(doc.body?.textContent),title=clean(doc.title);
 const updated=txt.match(/更新日期[：:]\s*(\d{4}-\d{2}-\d{2})/);
 if(r.id==='tannan'){
  if(!/天南寺/.test(title)||!/2027年\s*1\s*月/.test(txt))return null;
  const rows=[...doc.querySelectorAll('h2')].map(h=>{
   const s=clean(h.textContent);
   const a=s.match(/2027\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*[～~–-]\s*(\d{1,2})/);
   const b=s.match(/(?:(\d{4})\s*\/\s*)?(\d{1,2})\s*\/\s*(\d{1,2})\s*起/);
   if(!a||!b)return null;
   return {date:date(2027,a[1],a[2]),end:date(2027,a[1],a[3]),report:date(b[1]||2027,b[2],b[3]),registration:publicUrl(h.querySelector('a[href]')?.href||'')};
  }).filter(Boolean);
  const matched=rows.find(y=>y.date===x.date);
  if(!matched)return null;
  return {...matched,place:'法鼓山天南寺',eligibility:/初級禪訓班結業者/.test(txt)&&/一次禪一者/.test(txt)?'初級禪訓班結業；曾參加一次禪一者優先。':'待確認',fee:'待確認（活動頁文字未列費用）',cutoff:'待確認',time:'待確認（活動頁文字未列時段）',availability:'即時名額、是否額滿或取消仍待確認',updated:updated?.[1]||'未標示',url:r.url};
 }
 if(r.id==='bodhi'){
  if(!/在家菩薩戒/.test(title))return null;
  const match=[...txt.matchAll(/[一二]梯次[：:]\s*(2027)年\s*(\d+)月\s*(\d+)日\s*\([^)]*\)\s*[～~–-]\s*(\d+)月\s*(\d+)日/g)].map(a=>({date:date(a[1],a[2],a[3]),end:date(a[1],a[4],a[5])})).find(y=>y.date===x.date);
  if(!match)return null;
  const pre=txt.match(/(\d{4})年\s*(\d+)月\s*(\d+)日[，,]\s*上午\s*(\d+)點[^。]{0,20}線上預填報名表/);
  const reg=txt.match(/(\d{4})年\s*(\d+)月\s*(\d+)日[，,]\s*上午\s*(\d+)點[^。]{0,20}線上報名取號/);
  return {...match,place:/法鼓路555號/.test(txt)?'法鼓山世界佛教教育園區（新北市金山區法鼓路555號）':'待確認',report:reg?date(reg[1],reg[2],reg[3]):'',reportDetail:[pre?date(pre[1],pre[2],pre[3])+' '+pre[4]+':00 預填報名表':'',reg?date(reg[1],reg[2],reg[3])+' '+reg[4]+':00 線上取號':''].filter(Boolean).join('；'),eligibility:'請查報名須知及官方新聞（一般受戒者，非義工）',fee:'待確認',cutoff:'待確認',time:'待確認',availability:'即時名額、是否額滿或取消仍待確認',updated:updated?.[1]||'未標示',url:r.url,related:bodhiNews};
 }
 return null;
}
async function verify(x,fetcher=fetch){
 const r=route(x);if(!r)return {state:'unknown',volunteer:/菩薩戒/.test(String(x.title||''))&&/義工|護寮|住宿組|出坡/.test(String(x.title||'')+' '+String(x.note||'')+' '+String(x.place||''))};
 try{
 const res=await fetcher(r.url,{method:'GET',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
 if(!res.ok)return snapshot(x,r)||{state:'error',url:r.url};
 const v=parseHTML(await res.text(),r,x);
 if(!v)return {state:'unmatched',url:r.url};
 if(r.id==='bodhi'){
 try{const nr=await fetcher(bodhiNews,{method:'GET',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});if(nr.ok){const nt=clean(safeDoc(await nr.text()).body?.textContent);if(/年滿13足歲/.test(nt)&&/會員及皈依弟子/.test(nt))v.eligibility='法鼓山體系會員或皈依弟子，年滿13足歲。';if(/額滿為止/.test(nt))v.cutoff='額滿為止（未公告固定截止日）';}}catch{}
 }
 return {state:'checked',...v,checked:new Date().toISOString()};
 }catch{return snapshot(x,r)||{state:'error',url:r.url}}
}
g.FuhuiResearch={route,publicUrl,searchURL,handoff,parseHTML,verify,tannan,bodhi,bodhiNews};
})(globalThis);
