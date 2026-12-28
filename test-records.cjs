// Regression tests for lossless merge, recovery, stale tabs and failed storage. Synthetic records only.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),M=require('./merge');
const A={id:'a',title:'測試甲',date:'2027-01-01',status:'已安排'},B={id:'b',title:'測試乙',date:'2027-01-02',status:'想參加'},C={id:'c',title:'測試丙',date:'2027-01-03'};
const union=M.planBackupMerge([A,B],[{...A},{...A,id:'duplicate'},C,{...B,status:'已完成'}]);assert.equal(union.duplicates,2);assert.equal(union.additions.length,1);assert.equal(union.conflicts.length,1);
let i=0;const merged=M.applyBackupMerge([A,B],[...union.additions,...union.conflicts.map(c=>c.incoming)],()=> 'id-'+(++i));assert.equal(merged.data.length,4);assert.deepEqual(merged.data.slice(0,2),[A,B]);assert.equal(M.planBackupMerge(merged.data,[{...A},C,{...B,status:'已完成'}]).duplicates,3);
assert.throws(()=>M.planBackupMerge([A],[{title:'無效',date:'2027-02-30'}]));
const s=fs.readFileSync(path.join(__dirname,'app.js'),'utf8'),body=s.slice(s.indexOf('// Keep independent, local recovery'),s.indexOf('function matches('));
const db=new Map([['records',JSON.stringify([A,B])]]);let alerts=[],failKey=null,inner={};
const ctx={S:'records',data:[A,B],localStorage:{getItem:k=>db.has(k)?db.get(k):null,setItem:(k,v)=>{if(k===failKey)throw Error('quota');db.set(k,v)}},uid:()=> 'snapshot-'+(++i),alert:t=>alerts.push(t),$:()=>inner,esc:x=>String(x),Intl,Date,JSON};vm.createContext(ctx);vm.runInContext(body,ctx);
const run=code=>vm.runInContext(code,ctx);ctx.before=[A,B];ctx.after=[A,B,C];ctx.del=[A,C];
assert(run("safeWriteRecords(after,'合併',JSON.stringify(before))"));let snaps=JSON.parse(db.get('practice-calendar-blank-recovery-v1'));assert.deepEqual(snaps[1].data,[A,B]);assert.deepEqual(snaps[0].data,[A,B,C]);
assert(run("safeWriteRecords(del,'刪除',JSON.stringify(after))"));let prev=JSON.parse(db.get('practice-calendar-blank-recovery-v1')).find(x=>x.data.length===3);assert.equal(M.applyBackupMerge([A,C],prev.data,()=> 'restored').data.length,3);
assert(!run("safeWriteRecords(after,'舊視窗',JSON.stringify(before))"));assert.deepEqual(JSON.parse(db.get('records')),[A,C]);
failKey='practice-calendar-blank-recovery-v1';ctx.next=[A,C,{id:'d',title:'測試丁',date:'2027-01-04'}];assert(!run("safeWriteRecords(next,'空間不足',JSON.stringify(del))"));assert.deepEqual(JSON.parse(db.get('records')),[A,C]);
failKey=null;db.set('records','bad JSON');assert(!run("safeWriteRecords(next,'資料異常')"));assert.equal(db.get('records'),'bad JSON');
console.log('活動紀錄合併、快照救援、重複匯入、舊視窗防覆蓋、空間不足與無效資料：全部通過。');
