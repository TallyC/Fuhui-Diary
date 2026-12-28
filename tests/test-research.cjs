const assert=require('node:assert/strict'),fs=require('fs');
global.DOMParser=require(process.env.DOM_MODULE||'linkedom').DOMParser;
require('../research.js');
const r=FuhuiResearch, folder=process.env.PUBLIC_FIXTURE_DIR;
const events=[{title:'精進禪二',place:'天南寺',date:'2027-03-26'},{title:'精進禪二',place:'天南寺',date:'2027-04-09'},{title:'在家菩薩戒',place:'總本山',date:'2027-03-04'}];
const expected=['2027-02-09','2027-02-23','2027-01-01'];
(async()=>{
 const urls=[];
 for(let i=0;i<events.length;i++){
 const x=events[i],a=await r.verify(x,async(url,opts)=>{
 urls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');assert(!opts.body);
 const filename=url===r.tannan?'tannan.html':url===r.bodhi?'bodhi.html':'news.html';
 return {ok:true,text:async()=>fs.readFileSync(folder+'/'+filename,'utf8')};
 });
 console.log(a);assert.equal(a.state,'checked');assert.equal(a.report,expected[i]);
 const old=await r.verify(x,async()=>{throw Error('network unavailable')});assert.equal(old.state,'snapshot');assert.equal(old.report,expected[i]);
 }
 const volunteer=await r.verify({title:'菩薩戒住宿組義工',date:'2027-03-04'},async()=>{throw Error('must not fetch')});assert.equal(volunteer.state,'unknown');assert(volunteer.volunteer);
 assert.equal(r.route({title:'在家菩薩戒',date:'2027-03-04',note:'住宿組義工'}),null);
 assert.equal(r.route({title:'精進禪二',place:'其他地點',date:'2027-03-26'}),null);
 assert(r.handoff([events[0]]).includes('2027-03-26'));assert(!r.handoff([events[0]]).includes('2027-04-09'));console.log('PASS real public HTML fixtures, fallback, volunteer separation, selected-only handoff, no private data in requests'); 
})().catch(e=>{console.error(e);process.exitCode=1});
