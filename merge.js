// Union of backup records and release notes. No existing record is deleted or overwritten.
(function(root){
const fields=['title','date','end','time','place','kind','status','note','report','deadline','source'];
const dateValid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const cleanText=s=>String(s??'').trim();
function normalizeRecord(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.title!=='string'||!value.title.trim()||!dateValid(value.date))throw Error('無效活動');
 const out=Object.fromEntries(Object.entries(value).filter(([k])=>!['__proto__','constructor','prototype'].includes(k)));
 for(const k of fields){if(out[k]!=null&&typeof out[k]!=='string')throw Error('無效欄位');out[k]=cleanText(out[k]);}
 for(const k of ['time','place','note','report','deadline','source'])out[k]=out[k]||'';
 out.end=out.end||out.date;if(!dateValid(out.end)||out.end<out.date)throw Error('無效結束日期');
 if(out.report&&!dateValid(out.report))throw Error('無效報名日期');
 if(out.deadline&&!dateValid(out.deadline))throw Error('無效報名截止日期');
 out.kind=out.kind||'待分類';out.status=out.status||'想參加';
 if(out.id!=null)out.id=String(out.id);
 return out;
}
function stable(v){return Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v}
function fingerprint(row){
 const o=normalizeRecord(row);delete o.id;delete o.warning;delete o.printedStatus;
 return JSON.stringify(stable(o));
}
const logicalKey=x=>[x.date,x.end||x.date,cleanText(x.title).normalize('NFKC').replace(/\s+/g,''),cleanText(x.place).normalize('NFKC').replace(/\s+/g,'')].join('|');
function planBackupMerge(existing,incoming){
 if(!Array.isArray(existing)||!Array.isArray(incoming))throw Error('無效備份');
 const scanned=[],fingerprints=new Set(),ids=new Map(),sem=new Map(),additions=[],conflicts=[];let duplicates=0;
 function remember(item){scanned.push(item);fingerprints.add(fingerprint(item));if(item.id)ids.set(item.id,item);sem.set(logicalKey(item),item)}
 // Existing is untouched. Validate before importing, and reject a malformed backup as a whole.
 for(const x of existing)remember(normalizeRecord(x));
 for(const raw of incoming){
  let x=normalizeRecord(raw),fp=fingerprint(x);
  if(fingerprints.has(fp)){duplicates++;continue;}
  const before=(x.id&&ids.get(x.id))||sem.get(logicalKey(x));
  if(before)conflicts.push({existing:before,incoming:x});else additions.push(x);
  remember(x);
 }
 return {additions,conflicts,duplicates,total:incoming.length};
}
function applyBackupMerge(existing,selected,makeId){
 const seen=new Set(existing.map(fingerprint)),ids=new Set(existing.map(x=>String(x.id??'')).filter(Boolean)),out=existing.slice();let added=0,duplicates=0;
 for(const r of selected){
  const x=normalizeRecord(r),fp=fingerprint(x);if(seen.has(fp)){duplicates++;continue;}
  if(!x.id||ids.has(x.id)){let id;do{id=String(makeId())}while(!id||ids.has(id));x.id=id}
  seen.add(fp);ids.add(x.id);out.push(x);added++;
 }
 return {data:out,added,duplicates};
}
const versionNumber=v=>{const m=/^V-(\d+)\.(\d)(\d\d)$/.exec(v||'');return m?(+m[1])*1000+(+m[2])*100+ +m[3]:0};
function mergeVersionNotes(...lists){
 const seen=new Set(),out=[];
 for(const list of lists)for(const c of Array.isArray(list)?list:[]){
  if(!c||typeof c!=='object'||!/^V-\d+\.\d{3}$/.test(c.v||'')||!dateValid(c.d)||typeof c.t!=='string'||!c.t.trim())continue;
  const row={v:c.v,d:c.d,t:c.t.trim()};if(typeof c.a==='string'&&c.a.trim())row.a=c.a.trim();
  const key=JSON.stringify(stable(row));if(seen.has(key))continue;seen.add(key);out.push(row);
 }
 return out.sort((a,b)=>versionNumber(b.v)-versionNumber(a.v)||b.d.localeCompare(a.d));
}
const api={normalizeRecord,fingerprint,logicalKey,planBackupMerge,applyBackupMerge,mergeVersionNotes,versionNumber};
if(typeof module!=='undefined')module.exports=api;else root.PracticeMerge=api;
})(typeof globalThis!=='undefined'?globalThis:this);
