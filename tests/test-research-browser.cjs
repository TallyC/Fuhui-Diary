// Public facts only; selection records below are synthetic and have no personal data.
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const sp=require(process.env.SP_ARTICUZ_MODULE);const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()};res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.json')?'application/json':p.endsWith('.html')?'text/html':'application/octet-stream');fs.createReadStream(p).pipe(res)});
const event=(title,date,end,place,extra={})=>({id:crypto.randomUUID(),title,date,end,place,status:'想參加',kind:'修慧',note:'',time:'',report:'',source:'',...extra});
const rows=[event('精進禪二','2027-03-26','2027-03-28','天南寺'),event('精進禪二','2027-04-09','2027-04-11','天南寺'),event('在家菩薩戒','2027-03-04','2027-03-07','法鼓山園區'),event('菩薩戒住宿組義工','2027-03-04','2027-03-07','法鼓山園區'),event('未勾選測試私人活動','2027-05-01','2027-05-01','不應傳送',{note:'不應送出私人活動資料'})];
(async()=>{let b;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 b=await chromium.launch({headless:true,executablePath:await sp.executablePath(),args:[...sp.args,'--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors']});
 const ctx=await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,serviceWorkers:'block'}),origin='http://127.0.0.1:'+server.address().port,net=[];
 await ctx.addInitScript(rows=>localStorage.setItem('practice-calendar-blank-v1',JSON.stringify(rows)),rows);
 const p=await ctx.newPage();p.on('request',req=>{if(!req.url().startsWith(origin)&&req.url().startsWith('http'))net.push([req.method(),req.url(),req.postData()]);});
 p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 await p.goto(origin+'/');await p.locator('#openResearch').click();
 for(let i=0;i<4;i++)await p.locator('[data-research-check="'+i+'"]').check();
 await p.locator('#runResearch').click();await p.waitForFunction(()=>!document.getElementById('runResearch').disabled,{timeout:65000});
 let details=[];for(let i=0;i<4;i++)details.push(await p.locator('#researchResult'+i).innerText());console.log(JSON.stringify({details,net}));
 assert.equal(await p.locator('#researchResult4').innerText(),'');assert(!net.some(r=>r[2]||r[0]!=='GET'||r[1].includes('私人')));
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('practice-calendar-blank-v1'))),rows);
 assert.match(details[3],/義工報到日期/);assert.match(details[0],/2027-02-09/);assert.match(details[1],/2027-02-23/);assert.match(details[2],/2027-01-01/);
 console.log('PASS live selected checks and no write');
 }finally{if(b)await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
