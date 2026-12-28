(function(root){
const zh={零:0,〇:0,一:1,二:2,兩:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
function n(s){if(/^\d+$/.test(s))return +s;if(s.includes('十')){let [a,b]=s.split('十');return (a?zh[a]:1)*10+(b?zh[b]:0)}return zh[s]??NaN}
const num='[0-9一二兩三四五六七八九十零〇]{1,3}';
function valid(y,m,d){let x=new Date(Date.UTC(y,m-1,d));return x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d}
function iso(y,m,d){return [y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-')}
function normalize(s){return s.normalize('NFKC').replace(/[．。](?=\d)/g,'.').replace(/(\d)\s+(?=\d\s*[年月日/])/g,'$1').replace(/[ \t]*([年月日/])[ \t]*/g,'$1').replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1').replace(/　/g,' ').replace(/[ \t]+([、，。])/g,'$1')}
function dates(s,year=new Date().getFullYear(),base=''){s=normalize(s);let out=[],activeYear=+(s.match(/(20\d{2})\s*年(?!\s*[0-9一二三四五六七八九十]+\s*月)/)||[])[1]||year;let hasYear=Boolean(s.match(/20\d{2}\s*年(?!\s*[0-9一二三四五六七八九十]+\s*月)/));const re=new RegExp('(?:(20\\d{2})\\s*年?\\s*[-/.]?\\s*)?('+num+')\\s*(?:月|[/.-])\\s*('+num+')\\s*(?:日|號)?(?:\\s*[〜～~至–—-]\\s*(?:('+num+')\\s*月)?\\s*('+num+')\\s*(?:日|號)?)?','g');let m;while((m=re.exec(s))){if(m[1]){activeYear=+m[1];hasYear=true}let mo=n(m[2]),d=n(m[3]),endmo=m[4]?n(m[4]):mo,endd=m[5]?n(m[5]):d;if(!valid(activeYear,mo,d)||!valid(activeYear,endmo,endd))continue;if(!hasYear&&base&&iso(activeYear,mo,d)<base&&base.slice(5,7)==='12'&&mo<12)activeYear=year+1;let start=iso(activeYear,mo,d),end=iso(activeYear,endmo,endd);out.push({date:start,end:end>=start?end:start,index:m.index,raw:m[0],length:m[0].length})}return out}
function type(t){return /義工|出坡|音控|護寮|支援|關懷|協助分工|服務/.test(t)?'修福':/禪|讀|經|共學|講座|早課|法會|念佛|研習|佛學|課程/.test(t)?'修慧':'待分類'}
function loc(t){return (t.match(/(?:地點|地[ ]*點)[ \t]*[：:]?[ \t]*([^\n；;]+)/)||[])[1]?.trim()||(t.match(/([\u3400-\u9fff]{2,12}(?:寺|道場|分院|禪修中心|講堂|法堂))(?=[\s，。；、]|$)/)||[])[1]||''}
function times(t){let a=t.match(/(早上|上午|下午|晚上|晚間)?\s*(\d{1,2})[:：](\d{2})\s*[～~至–—-]\s*(?:(早上|上午|下午|晚上|晚間)\s*)?(\d{1,2})[:：](\d{2})/);if(!a)return '';const hh=(v,p)=>String(+v>=13?+v:(+v%12)+(/下午|晚上|晚間/.test(p||'')?12:(+v===12&&!/早上|上午/.test(p||'')?12:0))).padStart(2,'0');return hh(a[2],a[1])+':'+a[3]+'–'+hh(a[5],a[4]||a[1])+':'+a[6]}
function clean(t){return t.replace(/^[“”「」]+/,'').replace(/^[\s一二三四五六七八九十\d、.：:]+(?=\S)/,'').replace(/^(想要|想|要|我要|我想要|我想|參加|想參加|我要參加|我想參加)\s*/,'').replace(/^(的|到|去)\s*/,'').replace(/[，,。；;、.]+$/,'').trim()}
function parse(raw,year=new Date().getFullYear(),base=''){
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
const api={parse,dates,type};if(typeof module!=='undefined')module.exports=api;else root.PracticeParse=api;
})(typeof globalThis!=='undefined'?globalThis:this);
