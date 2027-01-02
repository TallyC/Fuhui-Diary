(function(root){
const zh={零:0,〇:0,一:1,二:2,兩:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
function n(s){if(/^\d+$/.test(s))return +s;if(s.includes('十')){let [a,b]=s.split('十');return (a?zh[a]:1)*10+(b?zh[b]:0)}return zh[s]??NaN}
const num='[0-9一二兩三四五六七八九十零〇]{1,3}';
function valid(y,m,d){let x=new Date(Date.UTC(y,m-1,d));return x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d}
function iso(y,m,d){return [y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-')}
function normalize(s){return s.normalize('NFKC').replace(/[．。](?=\d)/g,'.').replace(/(\d)\s+(?=\d\s*[年月日/])/g,'$1').replace(/[ \t]*([年月日/])[ \t]*/g,'$1').replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1').replace(/　/g,' ').replace(/[ \t]+([、，。])/g,'$1')}
function dates(s,year=new Date().getFullYear(),base=''){s=normalize(s);let out=[],activeYear=+(s.match(/(20\d{2})\s*年(?!\s*[0-9一二三四五六七八九十]+\s*月)/)||[])[1]||year;let hasYear=Boolean(s.match(/20\d{2}\s*年(?!\s*[0-9一二三四五六七八九十]+\s*月)/));const re=new RegExp('(?:(20\\d{2})\\s*年?\\s*[-/.]?\\s*)?('+num+')\\s*(?:月|[/.-])\\s*('+num+')\\s*(?:日|號)?(?:\\s*[〜～~至–—-]\\s*(?:('+num+')\\s*月)?\\s*('+num+')\\s*(?:日|號)?)?','g');let m;while((m=re.exec(s))){if(m[1]){activeYear=+m[1];hasYear=true}let mo=n(m[2]),d=n(m[3]),endmo=m[4]?n(m[4]):mo,endd=m[5]?n(m[5]):d;if(!valid(activeYear,mo,d)||!valid(activeYear,endmo,endd))continue;if(!hasYear&&base&&iso(activeYear,mo,d)<base&&base.slice(5,7)==='12'&&mo<12)activeYear=year+1;let start=iso(activeYear,mo,d),end=iso(activeYear,endmo,endd);out.push({date:start,end:end>=start?end:start,index:m.index,raw:m[0],length:m[0].length})}return out}
function type(t){return /義工|出坡|音控|護寮|支援|關懷|協助分工|服務/.test(t)?'修福':/禪|讀|經|共學|講座|早課|法會|念佛|研習|佛學|課程|傳戒|菩薩戒/.test(t)?'修慧':'待分類'}
function loc(t){return (t.match(/(?:地點|地[ ]*點)[ \t]*[：:]?[ \t]*([^\n；;]+)/)||[])[1]?.trim()||(t.match(/([\u3400-\u9fff]{2,12}(?:寺|道場|分院|禪修中心|講堂|法堂))(?=[\s，。；、]|$)/)||[])[1]||''}
function times(t){let a=t.match(/(早上|上午|下午|晚上|晚間)?\s*(\d{1,2})[:：](\d{2})\s*[～~至–—-]\s*(?:(早上|上午|下午|晚上|晚間)\s*)?(\d{1,2})[:：](\d{2})/);if(!a)return '';const hh=(v,p)=>String(+v>=13?+v:(+v%12)+(/下午|晚上|晚間/.test(p||'')?12:(+v===12&&!/早上|上午/.test(p||'')?12:0))).padStart(2,'0');return hh(a[2],a[1])+':'+a[3]+'–'+hh(a[5],a[4]||a[1])+':'+a[6]}
function clean(t){return t.replace(/^[“”「」]+/,'').replace(/^[\s一二三四五六七八九十\d、.：:]+(?=\S)/,'').replace(/^(想要|想|要|我要|我想要|我想|參加|想參加|我要參加|我想參加)\s*/,'').replace(/^(的|到|去)\s*/,'').replace(/[，,。；;、.]+$/,'').trim()}
// Tables use a section heading and a row-scoped date, not the global list of dates.
function table(raw,year,base){
 const lines=normalize(raw).split(/\n/).map(x=>x.trim()).filter(Boolean);
 const header=x=>/日[期其]/.test(x)&&/地點|活動/.test(x)&&!/^\d/.test(x);
 const years=x=>x.match(/\b(20\d{2})\s*年/);
 const period=x=>x.match(/(20\d{2})\s*年\s*(\d{1,2})\s*[-–—~～至一]\s*(\d{1,2})\s*月/);
 const placeRx=/(?:[\u3400-\u9fff]{2,14})(?:分院|道場|禪修中心|寺|講堂|法堂)/;
 const stRx=/報名已截止|報名截止|額滿|報名中|詳情待公告|待公告|定期共修|自由參加|開放報名|開始報名/;
 const rowRx=/^(?:(20\d{2})\s*[年/.-]\s*)?(\d{1,2})\s*[/月]\s*(\d{1,2})\s*日?\s*(?:\(([^)]{1,12})\)\s*)?(?:[~～〜至–—一-]\s*(?:(\d{1,2})\s*[/月]\s*)?(\d{1,2})\s*日?\s*(?:\(([^)]{1,12})\)\s*)?)?\s*(.*)$/;
 const regRx=/(\d{1,2})\s*[/月]\s*(\d{1,2})\s*日?\s*(?:起|開始|開放)\s*報名/;
 const weekdays={日:0,天:0,一:1,二:2,三:3,四:4,五:5,六:6};
 const out=[],placeNames=[],titles=[];
 let current=null, blockYear=year, bounds=null, pending=[],section=0;
 const compact=t=>t.replace(/[ \t]+/g,'').replace(/^\|+|\|+$/g,'');
 const site=t=>{const m=compact(t).match(placeRx);return m?m[0]:''};
 const cleanTail=t=>t.replace(regRx,'').replace(stRx,'').trim();
 for(const line0 of lines){
  let line=line0.replace(/^\|\s*/,'');
  if(/查詢|以.{0,18}公告為準|最後更新|更新日期|製表日期/.test(line)){current=null;continue}
  if(years(line)&&!rowRx.test(line)){
   blockYear=+years(line)[1];let p=period(line);bounds=p&&+p[2]>=1&&+p[3]<=12&&+p[2]<=+p[3]?[+p[2],+p[3]]:null;
   current=null;pending=[];continue;
  }
  if(header(line)){
   let mode=/地點/.test(line)&&!/活動/.test(line)?'place':'activity';
   // Titles normally precede a table. Ignore eligibility, contact and section metadata.
   let candidates=pending.filter(t=>!/(資格|地址|洽詢|電話|地點|聯絡|報名|時間|方式|\d)/.test(t)&&compact(t).length>=2&&compact(t).length<=30);
   let heading=compact(candidates.at(-1)||'');
   current={mode,heading,year:blockYear,bounds,section:++section};pending=[];
   continue;
  }
  if(!current){pending.push(line);continue}
  let r=rowRx.exec(line), repeat=line.match(/^每[週周](?:星期)?([一二三四五六日天])\s*(.*)$/);
  if(!r&&!repeat)continue;
  let y=current.year,tail='',date,end,report='',warn='',note='',extra={};
  if(r){
   y=r[1]?+r[1]:y;const m=+r[2],d=+r[3],em=r[5]?+r[5]:m,ed=r[6]?+r[6]:d;
   if(!valid(y,m,d)||!valid(y+(em<m?1:0),em,ed))continue;
   if(!r[1]&&y===year&&base&&base.slice(5,7)==='12'&&m<12&&!lines.some(x=>years(x)))y++;
   date=iso(y,m,d);end=iso(y+(em<m?1:0),em,ed);if(end<date){end=date;warn='結束日期早於開始日期，請核對'}
   for(const [s,v] of [[r[4],date],[r[7],end]])if(s){if(weekdays[s.trim()]===undefined)warn='星期辨識不清楚，請核對日期';else if(new Date(v+'T12:00:00Z').getUTCDay()!==weekdays[s.trim()])warn='日期與星期不符，請核對';}
   tail=r[8].trim();
  }else{
   // Recurrence is only proposed when a printed month range bounds it.
   if(!current.bounds)continue;
   const [sm,em]=current.bounds;let first=new Date(Date.UTC(y,sm-1,1));while(first.getUTCDay()!==weekdays[repeat[1]])first.setUTCDate(first.getUTCDate()+1);
   date=first.toISOString().slice(0,10);end=date;const until=new Date(Date.UTC(y,em,0)).toISOString().slice(0,10);
   extra={repeatUntil:until,repeatWeekday:repeat[1]};
   tail=repeat[2].replace(/^\d{1,2}:\d{2}\s*[~～至–—一-]\s*\d{1,2}:\d{2}\s*/,'');
  }
  const reg=regRx.exec(tail);if(reg&&valid(y,+reg[1],+reg[2]))report=iso(y,+reg[1],+reg[2]);
  const printedStatus=(tail.match(stRx)||[])[0]||'';
  let label,place;
  if(current.mode==='place'){
   label=current.heading;place=site(cleanTail(tail));if(place)placeNames.push(place);
  }else{
   place=site(current.heading);label=clean(cleanTail(tail));if(label)titles.push(compact(label));
  }
  if(!label||label.length<2)warn=warn||'活動名稱不清楚，請核對';if(!place)warn=warn||'活動地點不清楚，請核對';
  const time=repeat?times(repeat[2].replace(/(\d)\s*一\s*(\d)/g,'$1–$2')):times(tail);
  out.push({title:label||'待確認活動',date,end,time,place,kind:type(label||''),status:'待確認',note:'來源：海報或活動表；請核對'+(printedStatus?'。海報原始標示（未即時查證）：'+printedStatus:''),report,source:'',warning:warn,printedStatus,_headingTitle:current.mode==='place',_headingPlace:current.mode==='activity',_section:current.section,...extra})
 }
 if(out.length<2)return null;
 // Cross-check near-matching OCR headings against text repeated elsewhere in the same image.
 const near=(x,y)=>x&&y&&x.length===y.length&&[...x].filter((c,i)=>c!==y[i]).length===1;
 const repair=(v,options)=>{let matches=[...new Set(options)].filter(x=>near(v,x));return matches.length===1?matches[0]:v};
 for(const x of out){
   const a=repair(compact(x.title),titles),b=repair(compact(x.place),placeNames);
   // Restrict fuzzy correction to section headings, never invent a date or silently edit arbitrary event names.
   if(x._headingTitle&&!titles.includes(compact(x.title))&&a!==compact(x.title)) {x.title=a;x.warning=x.warning||'活動標題依同圖重複文字校正，請核對'}
   if(x._headingPlace&&!placeNames.includes(compact(x.place))&&b!==compact(x.place)){x.place=b;x.warning=x.warning||'地點依同圖重複文字校正，請核對'}
   x.title=x.title.replace(/\s*\(\s*/g,'（').replace(/\s*\)\s*/g,'）');x.kind=type(x.title);
 }
 // If OCR dropped a heading, recover it only from a matching event in a different section.
 for(const group of new Set(out.filter(x=>x._headingTitle&&x.title==='待確認活動').map(x=>x._section))){
  const members=out.filter(x=>x._section===group),matches=[];
  for(const x of members)for(const y of out)if(y._section!==group&&!y._headingTitle&&x.date===y.date&&x.end===y.end&&x.place&&x.place===y.place&&y.title!=='待確認活動')matches.push(y.title);
  const candidates=[...new Set(matches)];if(candidates.length===1)for(const x of members){x.title=candidates[0];x.kind=type(x.title);x.warning='表頭辨識不清，依同圖重複活動推測名稱，請核對'}
 }
 for(const x of out){delete x._headingTitle;delete x._headingPlace;delete x._section}
 const seen=new Map();
 for(const x of out){
  const k=[compact(x.title),x.date,x.end,compact(x.place)].join('|'),old=seen.get(k);
  if(!old)seen.set(k,x);else {
   if(!old.report)old.report=x.report;
   if(!old.printedStatus)old.printedStatus=x.printedStatus;
   if(!old.time)old.time=x.time;
   if(!x.warning)old.warning='';
  }
 }
 return [...seen.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
function expandRepeats(x){
 if(!x.repeatUntil||!/^\d{4}-\d{2}-\d{2}$/.test(x.repeatUntil)||x.repeatUntil<x.date)return [x];
 const start=new Date(x.date+'T12:00:00Z'),until=new Date(x.repeatUntil+'T12:00:00Z'),out=[];
 for(let d=new Date(start);d<=until&&out.length<53;d.setUTCDate(d.getUTCDate()+7)){
  const date=d.toISOString().slice(0,10);out.push({...x,date,end:date,repeatUntil:undefined,repeatWeekday:undefined});
 }
 return out;
}

// Structured posters: multiple sessions are event ranges; registration is separate metadata.
function labeledPoster(raw,year,base){
 const s=normalize(raw),lines=s.split(/\n/).map(x=>x.trim()).filter(Boolean);
 const kindMatch=s.match(/(傳戒|活動|課程|法會|共修|研習|舉辦)日期/);
 if(!kindMatch||!s.match(/第[一二三四五六七八九十\d]+梯次/))return null;
 const dateRx=/(20\d{2})\s*[./年-]\s*(\d{1,2})\s*[./月-]\s*(\d{1,2})(?!\d)/;
 const regPhases=[];
 for(const line of lines){
   if(!/預填|取號|開放.{0,15}報名|開始.{0,10}報名|報名開放/.test(line))continue;
   const d=dateRx.exec(line);if(!d||!valid(+d[1],+d[2],+d[3]))continue;
   const time=line.match(/(?:(AM|PM)\s*)?(\d{1,2}):([0-5]\d)/i);
   const hour=time?+time[2]+(time[1]?.toUpperCase()==='PM'&&+time[2]<12?12:0)-(time[1]?.toUpperCase()==='AM'&&+time[2]===12?12:0):-1;
   const tm=time&&hour>=0&&hour<=23?String(hour).padStart(2,'0')+':'+time[3]:'';
   const name=/預填/.test(line)?'預填報名表':/取號/.test(line)?'線上取號':'開放報名';
   regPhases.push({date:iso(+d[1],+d[2],+d[3]),time:tm,name});
 }
 let place=(s.match(/(?:傳戒|活動|課程|法會|共修|研習|舉辦)地點\s*[|:：]?\s*([^\n]+)/)||[])[1]?.trim()||'';
 if(!place||/日期|資格|受理|方式|報名/.test(place))place=lines.find(x=>/^[\u3400-\u9fff]{2,25}(?:園區|分院|道場|禪修中心|寺|講堂|法堂|中心)$/.test(x))||'';
 let title='';
 // Only correct a familiar compound when the surrounding characters support it.
 let corrected=s.replace(/(?:普|並|替|曾)薩戒/g,'菩薩戒');
 if(kindMatch[1]==='傳戒'&&/菩薩戒/.test(corrected))title=/在家.{0,20}菩薩戒/s.test(corrected)?'在家菩薩戒':'菩薩戒';
 else title=lines.find(x=>/禪二|禪一|禪訓班|研習營|法會|講座|共學/.test(x)&&!/(日期|梯次|地點|報名|資格|受理)/.test(x))||'';
 const nameWarning=!title?'活動主標題不清楚，請核對':corrected!==s?'依常用詞校正標題，請核對':'';
 if(!title)title=kindMatch[1]+'活動';
 const mainReg=regPhases.find(x=>x.name==='線上取號')||regPhases.find(x=>x.name==='開放報名');
 const detail=regPhases.map(x=>x.date+(x.time?' '+x.time:'')+' '+x.name).join('；');
 const out=[];
 for(const line of lines){
  const batch=line.match(/第[一二三四五六七八九十\d]+梯次/);if(!batch)continue;
  const d=dateRx.exec(line);if(!d)continue;
  const tail=line.slice(d.index+d[0].length),endMatch=tail.match(/^[^\n~～〜至–—-]{0,18}[~～〜至–—-]\s*(?:(20\d{2})[./年-])?(\d{1,2})[./月-](\d{1,2})/);
  if(!endMatch)continue;
  const y=+d[1],m=+d[2],day=+d[3],ey=endMatch[1]?+endMatch[1]:y+(+endMatch[2]<m?1:0),em=+endMatch[2],ed=+endMatch[3];
  if(!valid(y,m,day)||!valid(ey,em,ed))continue;
  const date=iso(y,m,day),end=iso(ey,em,ed);if(end<date)continue;
  let warning=nameWarning;
  if(!place)warning=warning||'地點需核對';
  const wchars={日:0,一:1,二:2,三:3,四:4,五:5,六:6};
  const w=tail.match(/^\s*\(([^)]+)\)/);
  if(w&&wchars[w[1].trim()]!==undefined&&new Date(date+'T12:00:00Z').getUTCDay()!==wchars[w[1].trim()])warning='日期與星期不符，請核對';
  if(w&&wchars[w[1].trim()]===undefined)warning=warning||'星期辨識不清楚，請核對日期';
  if(/^\d/.test(tail.slice(endMatch[0].length)))warning=warning||'日期末尾有辨識雜字，請核對';
  out.push({title:title+'（'+batch[0]+'）',date,end,time:'',place,kind:type(title),status:'待確認',note:'來源：活動海報；請核對'+(detail?'。報名階段：'+detail:''),report:mainReg?.date||'',reportDetail:detail,source:'',warning})
 }
 return out.length>=1?out:null;
}

// Narrative invitations / LINE screenshots. Treat the explicit activity time as authoritative;
// distinguish opening from closing dates, and preserve meaningful information beyond the calendar.
function notice(raw,year,base){
 const cleanRaw=normalize(raw).replace(/\r/g,'');
 const field=/(?:^|\n|[。！；;])\s*(活動時間|活動日期|時間|日期|參與方式|參加方式|上課方式|活動地點|地點|報名截(?:止(?:日期|時間|日)?)?|截止報名|報名期限|報名開放(?:日|時間)?|開放報名|報名方式|資格|報名資格|參加資格|費用|主辦單位|聯絡方式)\s*[:：]/g;
 const fields=[...cleanRaw.matchAll(field)];
 const timeField=fields.find(x=>/^(?:活動時間|活動日期|時間|日期)$/.test(x[1]));
 const relevant=fields.some(x=>/參與方式|參加方式|上課方式|資格|報名截|截止報名|報名期限/.test(x[1]));
 // Restrict to a single narrative invitation with an explicit time/date and other labelled details,
 // not a multi-row timetable or a multi-session poster (handled separately).
 if(!timeField||!relevant||fields.filter(x=>/^(?:活動時間|活動日期|時間|日期)$/.test(x[1])).length!==1)return null;
 const compact=t=>t.replace(/\n+/g,'').replace(/\s+/g,' ').replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1').trim();
 const get=x=>{const i=fields.indexOf(x);return compact(cleanRaw.slice(x.index+x[0].length,fields[i+1]?.index??cleanRaw.length)).replace(/\s*(?:\d{1,2}:\d{2}|(?:上午|下午)\s*\d{1,2}:\d{2})\s*$/,'').trim()};
 const preLines=cleanRaw.slice(0,fields[0].index).split(/\n/);const start=preLines.findIndex(x=>/(?:將於|預計於|將在).*20\d{2}|(?:舉辦|辦理|推出|開辦|舉行).*?[「『]/.test(x));const before=compact(preLines.slice(Math.max(0,start)).join("\n"));
 // Prefer the quoted activity immediately after a hosting verb, not unrelated quoted terms.
 const titleM=before.match(/(?:舉辦|辦理|推出|開辦|舉行)\s*[「『]([^」』]{2,60})[」』]\s*([^，。！；]{0,65})/);
 const candidate=titleM?titleM[1]+(titleM[2].match(/^\s*([^（(《]{2,28})(?=[（(《]|$)/)?.[1]?.trim()?' '+titleM[2].match(/^\s*([^（(《]{2,28})(?=[（(《]|$)/)[1].trim():''):before.match(/[「『]([^」』]{2,50})[」』]/)?.[1];
 if(!candidate)return null;
 const fixedTitle=candidate.replace(/人才培背(?=$|\s)/g,'人才培育').replace(/禅/g,'禪').replace(/\s+/g,' ');
 let timeText=get(timeField).replace(/\(\s*([一二三四五六日天])\s*\)/g,'($1)').replace(/(\([一二三四五六日天]\))\s*[一－]\s*(?=\d{1,2}\s*日)/g,'$1~').replace(/[0-9Oo]{1,3}:[0-9Oo]{2}/g,t=>t.replace(/[Oo]/g,'0').replace(/^0+(?=\d{2}:)/,''));
 // Normalize Chinese weekday parentheses before date range, and join lines across dates.
 // Preserve original weekday values for verification against the calendar.
 const week=[...timeText.matchAll(/\(([一二三四五六日天])\)/g)].map(m=>'日一二三四五六'.indexOf(m[1]==='天'?'日':m[1]));
 let repaired=false;
 // OCR may drop 月 between month and day. Enumerate all valid splits, filter by weekday
 // or event boundary, and accept only a unique result; mark the supplied correction.
 function restoreDate(t,predicate){
   return t.replace(/(20\d{2})\s*年\s*(\d{3,4})(?=\s*(?:日|號|止|[(]|$))/g,(all,y,md)=>{
     const candidates=[];for(const i of [1,2]){const m=+md.slice(0,i),d=+md.slice(i);if(valid(+y,m,d)&&predicate(iso(+y,m,d)))candidates.push({m,d});}
     if(candidates.length!==1)return all;
     repaired=true;return y+'年'+candidates[0].m+'月'+candidates[0].d;
   });
 }
 timeText=restoreDate(timeText,d=>!week.length||new Date(d+'T12:00:00Z').getUTCDay()===week[0]).replace(/([0-9]:[0-9]{2})\s*[~～〜至–—-]{2,}\s*(?=\d)/g,'$1–');
 const dateText=timeText.replace(/\s*\([一二三四五六日天]\)\s*/g,'').replace(/\s*([~～〜至–—-])\s*/g,'$1');
 const dt=dates(dateText,year,base)[0];if(!dt)return [];
 let warning=fixedTitle!==candidate?'常見詞組辨識不清，已提出校正，請核對':'';
 if(week.length&&new Date(dt.date+'T12:00:00Z').getUTCDay()!==week[0]||week.length>1&&new Date(dt.end+'T12:00:00Z').getUTCDay()!==week[1])warning='日期與星期不符，請核對';
 // If the OCR recognises a range but the range expression cannot be resolved, don't claim a single day.
 if(dt.end===dt.date&&/\([一二三四五六日天]\)\s*[~～〜至–—-]\s*\d{1,2}/.test(timeText))warning='跨日日期需核對';
 const mode=fields.find(x=>/參與方式|參加方式|上課方式/.test(x[1])),placeField=fields.find(x=>/地點/.test(x[1]));
 let place=mode?get(mode).split(/[（(]/)[0].trim():placeField?get(placeField):'';
 const opening=fields.find(x=>/報名開放|開放報名/.test(x[1])),closing=fields.find(x=>/報名截|截止報名|報名期限/.test(x[1]));
 const report=opening?dates(restoreDate(get(opening),d=>d<=dt.date),year,base)[0]?.date||'':'';
 const deadline=closing?dates(restoreDate(get(closing),d=>d<=dt.date&&(!report||d>=report)),year,base)[0]?.date||'':'';
 if(repaired)warning=[warning,'原圖日期缺少月份分隔，依星期及日期先後提出校正，請核對'].filter(Boolean).join('；');
 if(closing&&!deadline)warning=[warning,'報名截止日期需核對'].filter(Boolean).join('；');
 const topic=titleM?.[2]?.match(/《([^》]+)》/)?.[1]||'';
 // Retain the actual invitation and all labelled details; do not discard purpose, eligibility,
 // participation mode, attendance restrictions, or registration conditions.
 const headerStart=before.search(/[^。！]{0,30}(?:將於|預計於|將在)?\s*20\d{2}\s*年[^。！]{0,40}(?:舉辦|辦理|推出|開辦|舉行)/);
 const description=headerStart>=0?before.slice(headerStart):before;
 const notes=[...(topic?['主題：'+topic]:[]),description.replace(/禅/g,'禪'),...fields.map(x=>{
   let value=x===timeField?timeText:get(x),label=x===closing?'報名截止':x[1];
   if(x===closing&&deadline)value=restoreDate(value,d=>d===deadline);
   if(x===opening&&report)value=restoreDate(value,d=>d===report);
   return label+'：'+value.replace(/\s+(?:上午|下午)\s*\d{1,2}:\d{2}.*$/,'');
 })].filter(Boolean);
 return [{title:fixedTitle.trim(),date:dt.date,end:dt.end,time:times(timeText),place,kind:/種子講師|人才培育|培訓|研習/.test(fixedTitle)?'修慧':type(candidate),status:'待確認',note:notes.join('\n'),report,deadline,source:'',warning,reportDetail:deadline?'截止：'+deadline+(get(closing).includes('額滿')?'（額滿提前截止）':''):''}];
}

// Prose invitations without a separately printed event title. The date label may
// be surrounded by emoji or combine date and time. Keep the source verbatim.
function proseNotice(raw,year,base){
 const lines=normalize(raw).replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
 const lineBody=x=>x.replace(/^[^\p{L}\p{N}《「『]+/u,'').trim();
 const body=lines.map(lineBody);
 const labels=/^(?:(?:活動|共修|課程|法會|講座|研習)?(?:日期\s*(?:[/／、&及與]\s*時間)?|時間\s*(?:[/／、&及與]\s*日期)?|時段))\s*[:：]/;
 const starts=body.map((x,i)=>labels.test(x)?i:-1).filter(x=>x>=0);
 if(starts.length!==1)return null;
 const i=starts[0],pre=body.slice(0,i).join('\n');
 // This is a single invitation, not a multi-row schedule or ordinary terse list.
 if(!pre||!/(?:由.{1,65}(?:帶領|主講|指導|授課|引導)|走進|走入|來到|邀請|歡迎|學習|邀約|共修|主題\s*[:：]|活動名稱\s*[:：])/.test(pre))return null;
 const field=/^(?:活動名稱|名稱|主題|講師|帶領|主講|地點|活動地點|上課地點|參與方式|參加方式|報名(?:開放(?:日|時間)?|方式|截止(?:日|日期|時間)?|期限|資格)?|開放報名|截止報名|資格|費用|聯絡方式|備註|主辦單位)\s*[:：]/;
 let j=i+1;while(j<body.length&&!field.test(body[j]))j++;
 const timeText=[body[i].replace(labels,''),...body.slice(i+1,j)].join(' ').trim();
 const weekdays=[...timeText.matchAll(/\((?:星期|週)?([一二三四五六日天])\)/g)].map(m=>'日一二三四五六'.indexOf(m[1]==='天'?'日':m[1]));
 const dtext=timeText.replace(/\((?:星期|週)?[一二三四五六日天]\)/g,'').replace(/\s*([~～〜至–—-])\s*/g,'$1').replace(/(\d{1,2}[/.]\d{1,2})([~～〜至–—-])(\d{1,2})[/.](\d{1,2})/g,'$1$2$3月$4');
 const ds=dates(dtext,year,base);
 // Never collapse multiple independently stated events into one.
 if(ds.length!==1)return null;
 const dt=ds[0];
 const value=(rx)=>{const line=body.find(x=>rx.test(x));return line?line.replace(rx,'').trim():''};
 const explicit=value(/^(?:活動名稱|名稱|主題)\s*[:：]/);
 const named=explicit||pre.match(/(?:舉辦|辦理|推出|開辦|舉行)\s*[「『]([^」』]{2,60})[」』]/)?.[1]||'';
 const lead=value(/^(?:講師|帶領|主講)\s*[:：]/)||pre.match(/由\s*([^，。！；\n]{2,75}?(?:法師|老師|講師|教授|居士))\s*(?:親自)?(?:帶領|主講|指導|授課|引導)/)?.[1]||'';
 // Venue is the explicitly named venue or a destination in the invitation.
 // Do not treat the speaker's affiliation (e.g. a different temple) as a venue.
 const place=value(/^(?:活動地點|上課地點|地點)\s*[:：]/)||pre.match(/(?:走進|走入|來到|齊聚|相聚於|前往|在|於)\s*([\u3400-\u9fff]{2,22}?(?:分院|道場|禪修中心|寺|講堂|法堂|園區|中心))(?=[\s，,。；;、！!]|$)/)?.[1]||'';
 const focus=pre.match(/([\u3400-\u9fff]{2,5}菩薩)(?=的|之|慈悲|願力|修持|法門|[，。])/);
 const methods=[...new Set(pre.match(/占察|禪觀|禪坐|誦經|念佛|讀經|行禪|靜坐|共學|出坡|音控|護寮|義工/g)||[])];
 let inferred=focus?focus[1].replace(/^(?:在|與|及|從|於|向|跟)+/,'')+'修持':methods.length?methods.slice(0,3).join('、')+'活動':lead?lead.replace(/^.*?(?=[\u3400-\u9fff]{1,4}法師$)/,'')+'帶領的活動':'活動（名稱待核對）';
 const title=named||inferred;
 let warning=[];
 if(!named)warning.push('原文未列正式活動名稱，暫用內容摘要，請核對');
 if(!place)warning.push('活動地點未明列，請核對');
 if(weekdays.length&&new Date(dt.date+'T12:00:00Z').getUTCDay()!==weekdays[0]||weekdays.length>1&&new Date(dt.end+'T12:00:00Z').getUTCDay()!==weekdays[1])warning.push('日期與星期不符，請核對');
 const opening=value(/^(?:報名開放(?:日|時間)?|開放報名)\s*[:：]/),closing=value(/^(?:報名截止(?:日|日期|時間)?|截止報名|報名期限)\s*[:：]/);
 const report=opening?dates(opening,year,base)[0]?.date||'':'',deadline=closing?dates(closing,year,base)[0]?.date||'':'';
 if(closing&&!deadline)warning.push('報名截止日期需核對');
 const note=[lead?'帶領／講師：'+lead:'',methods.length?'修持／活動內容：'+methods.join('、'):'','原文：\n'+raw.trim()].filter(Boolean).join('\n');
 return [{title,date:dt.date,end:dt.end,time:times(timeText),place,kind:type(title+' '+methods.join(' ')),status:'待確認',note,lead,report,deadline,source:'',warning:warning.join('；')}];
}

function parse(raw,year=new Date().getFullYear(),base=''){
let tab=table(raw,year,base);if(tab)return tab;let labeled=labeledPoster(raw,year,base);if(labeled)return labeled;let narrative=notice(raw,year,base);if(narrative)return narrative;let prose=proseNotice(raw,year,base);if(prose)return prose;
let s=normalize(raw);let found=dates(s,year,base);if(!found.length)return [];
const out=[];const common=loc(s), time=times(s); const regs=new Map();for(let i=0;i<found.length;i++){const d=found[i],before=s.slice(Math.max(0,d.index-12),d.index),after=s.slice(d.index+d.length,d.index+d.length+12);if(/(?:報名|登記)[^\n，。；]{0,5}$/.test(before)||/^(?:\s*(?:起|開始|開放)?\s*報名)/.test(after)){if(i>0)regs.set(found[i-1].date,d.date);d.registration=true;}}found=found.filter(d=>!d.registration);if(!found.length)return [];
const lines=s.split(/\n/).map(x=>x.trim()).filter(Boolean);
const isPoster=lines.some(x=>/日期\s*[:：]|共十堂|講師\s*[:：]|時間\s*[:：]/.test(x));
if(isPoster){
let title=lines.find(x=>/共學|共舉|讀[ \t]*《|禪二|講座|法會|研習|課程/.test(x)&&!/方式\s*[:：]|時間\s*[:：]|地點\s*[:：]/.test(x));
title=clean(title||lines.find(x=>/活動/.test(x))||'待確認活動');
let secondary=lines.find(x=>/^\s*[,、.]*\s*二[、.]/.test(x)&&dates(x,year,base).length);
for(const dt of found){let extra=secondary&&dates(secondary,year).some(d=>d.date===dt.date);
let label=extra?clean(secondary.replace(dt.raw,'')).replace(/[，,]$/,'').trim():title;

let week=s.match(/每[週周星期]+([一二三四五六日天])/);let expected=week?{日:0,天:0,一:1,二:2,三:3,四:4,五:5,六:6}[week[1]]:null;let warning=!extra&&expected!==null&&new Date(dt.date+'T12:00:00Z').getUTCDay()!==expected?'日期與海報標示的星期不符，請核對':'';out.push({title:label||'待確認活動',date:dt.date,end:dt.end,time:extra?'':time,place:extra?loc(secondary):common,kind:type(label),status:'待確認',note:'來源：匯入文字或照片；請核對',report:'',source:'',warning})}
}else{
for(let i=0;i<found.length;i++){
let d=found[i], next=found[i+1], tail=s.slice(d.index+d.length,next?next.index:s.length).split(/[\n；;]/)[0];
let head=s.slice(i?found[i-1].index+found[i-1].length:0,d.index).split(/[\n；;。！!?]/).at(-1);
if(regs.has(d.date))tail=tail.replace(/[,，、;；]?\s*(?:報名[^,，;；。]*|[0-9]{1,2}\s*[/月]\s*[0-9]{1,2}日?\s*(?:起|開始|開放)?\s*報名).*$/,'');let label=clean(tail.replace(/^(\s*[,，：:]\s*)+/,'').replace(/(?:然後|接著|以及|還有|再來|另外|及)\s*$/,''));
if(!label||label.length<2||/^[星期週]?[一二三四五六日]$/.test(label))label=clean(head)||'待確認活動';
out.push({title:label,date:d.date,end:d.end,time:times(tail)||time,place:loc(tail)||common,kind:type(label),status:'待確認',note:'來源：文字或照片匯入；請核對',report:'',source:''})
}}
const meaningful=out.filter(x=>x.title!=='待確認活動');if(meaningful.length===1&&out.length>1&&/^[\s\d年月日、/.,–—~～至星期週一二三四五六七八九十]+/.test(s)){for(const x of out)if(x.title==='待確認活動'){x.title=meaningful[0].title;x.kind=meaningful[0].kind;x.place=meaningful[0].place;}}for(const x of out){if(regs.has(x.date))x.report=regs.get(x.date);}const seen=new Set;return out.filter(x=>{let k=x.title+x.date;if(seen.has(k))return false;seen.add(k);return true})
}
const api={parse,dates,type,table,labeledPoster,expandRepeats};if(typeof module!=='undefined')module.exports=api;else root.PracticeParse=api;
})(typeof globalThis!=='undefined'?globalThis:this);
