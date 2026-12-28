const assert=require('node:assert/strict'),P=require('../paddle-ocr.js'),parser=require('../parse.js');
const cell=(x,y,text,score=.99)=>({poly:[[x,y],[x+80,y],[x+80,y+20],[x,y+20]],text,score});
const items=[cell(10,10,'2027年1-2月'),cell(10,40,'虛構示範分院'),cell(10,70,'日期'),cell(300,71,'活動'),cell(510,70,'報名狀態'),cell(10,110,'每週四19:30-21:30'),cell(300,111,'禪坐共修'),cell(510,109,'定期共修'),cell(10,140,'2/20(六)~2/21(日)'),cell(300,142,'初級禪訓班'),cell(510,140,'1/20 開放報名')];
let out=P.parseResult({items:items.slice().reverse()},parser,2026,'2026-12-28');assert.equal(out.rows.length,2);assert.equal(out.rows[0].repeatUntil,'2027-02-28');assert.equal(parser.expandRepeats(out.rows[0]).length,8);assert.equal(out.rows[1].date,'2027-02-20');assert.equal(out.rows[1].end,'2027-02-21');assert.equal(out.rows[1].report,'2027-01-20');assert.equal(out.rows[1].place,'虛構示範分院');assert.equal(out.rows[0].time,'19:30–21:30');assert.equal(out.rows[1].warning,'');
let weak=P.parseResult({items:items.map((x,i)=>i===10?{...x,score:.60}:x)},parser,2026,'2026-12-28');assert(weak.rows.every(r=>r.warning.includes('信心較低')));
assert.throws(()=>P.parseResult({items:[cell(10,10,'沒有日期')]},parser,2026,'2026-12-28'));
assert.equal(P.rowText([{poly:[],text:'invalid'},null,cell(10,10,'ok')]),'ok');
console.log('OK synthetic geometry, cross-day, recurrence, registration, confidence and no-date fallback');
