// Run from any machine after providing headless Chromium & Playwright paths.
// Privacy: photos supplied as CLI paths; never copied into this project. Only HTTP localhost is allowed.
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const counts=JSON.parse(process.env.EXPECTED_COUNTS||'[8,2]'),checks=process.env.EXPECTED_CHECKS_FILE?JSON.parse(fs.readFileSync(process.env.EXPECTED_CHECKS_FILE,'utf8')):[[],[]];
const photo=process.argv.slice(2);if(photo.length!==2)throw Error('Usage: node tests/run-browser-test.cjs <local poster1> <local poster2>');
for(const p of photo)assert(fs.existsSync(p));
const root=path.resolve(__dirname,'..'),map={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.gz':'application/octet-stream','.tar':'application/octet-stream'};
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);let p=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end()};res.setHeader('Content-Type',map[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,external=[];
try{
 let options={headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run']};
 if(process.env.SP_ARTICUZ_MODULE){const c=require(process.env.SP_ARTICUZ_MODULE);options.executablePath=await c.executablePath();options.args=[...c.args,...options.args];}else if(process.env.CHROMIUM_EXECUTABLE)options.executablePath=process.env.CHROMIUM_EXECUTABLE;
 browser=await playwright.chromium.launch(options);
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
 await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(origin+'/'))return route.continue();external.push(new URL(url).origin);return route.abort('blockedbyclient')});
 context.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:'))external.push(new URL(req.url()).origin)});
 const seed={id:'synthetic-preserve',title:'測試原始活動甲',date:'2027-04-01',end:'2027-04-01',time:'',place:'測試',kind:'修慧',status:'想參加',note:'原有資料必須不變',report:'',source:''};
 await context.addInitScript(seed=>{if(localStorage.getItem('practice-calendar-blank-v1')===null)localStorage.setItem('practice-calendar-blank-v1',JSON.stringify([seed]));},seed);
 const page=await context.newPage();page.on('dialog',d=>d.accept());page.on('pageerror',e=>console.error('PAGE ERROR',e.message));page.on('console',m=>{if(m.type()==='error'&&!/CleanUnusedInitializers/.test(m.text()))console.error('PAGE',m.text().slice(0,150));});
 await page.goto(origin+'/');await page.waitForFunction(()=>navigator.serviceWorker.controller,{timeout:30000});
 const actualStorage=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('practice-calendar-blank-v1'))),result=[];
 await page.locator('.nav [data-view="add"]').click();
 async function recognize(p,expected,tag){const started=Date.now();await page.locator('#photo').setInputFiles(p);await page.waitForFunction(()=>!document.getElementById('review').hidden&&document.getElementById('reviewItems').querySelectorAll('.review-card').length>0&&!document.getElementById('photo').disabled||(!document.getElementById('photo').disabled&&/未成功/.test(document.getElementById('ocrStatus').textContent)),{timeout:180000});const count=await page.locator('#reviewItems .review-card').count(),status=await page.locator('#ocrStatus').innerText();console.log(JSON.stringify({tag,count,status,elapsed:Date.now()-started}));assert.match(status,/高精度本機辨識完成/);assert.equal(count,expected);assert.deepEqual(await actualStorage(),[seed]);result.push({tag,count,ms:Date.now()-started});}
 await recognize(photo[0],counts[0],'online-photo1');const rows1=await page.locator('#reviewItems').innerText();for(const token of checks[0])assert(rows1.includes(token));
 await recognize(photo[1],counts[1],'online-photo2');const rows2=await page.locator('#reviewItems').innerText();for(const token of checks[1])assert(rows2.includes(token));
 let cache=await page.evaluate(async()=>{let c=await caches.open('practice-calendar-paddle-assets-0.4.2-v1');return (await c.keys()).map(r=>new URL(r.url).pathname)});console.log(JSON.stringify({cachedPaddleAssets:cache.length,names:cache.map(s=>s.split('/').at(-1))}));assert(cache.some(s=>s.endsWith('det.tar'))&&cache.some(s=>s.endsWith('rec.tar')));
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>navigator.serviceWorker.controller,{timeout:30000});await page.locator('.nav [data-view="add"]').click();await recognize(photo[1],counts[1],'offline-cached-photo2');await context.setOffline(false);
 // Use only synthetic records to exercise the existing review->safe-write path.
 await page.evaluate(()=>showReview([{title:'虛構測試新增活動',date:'2027-06-01',end:'2027-06-01',kind:'修慧',time:'',place:'測試演練',report:'',note:'測試資料',source:'',warning:''}]));
 await page.locator('#confirmImport').click();const saved=await actualStorage();assert.equal(saved.length,2);assert.deepEqual(saved[0],seed);assert(saved.some(r=>r.title==='虛構測試新增活動'));
 await page.locator('.nav [data-view="add"]').click();await page.evaluate(()=>showReview([{title:'虛構測試新增活動',date:'2027-06-01',end:'2027-06-01',kind:'修慧',time:'',place:'測試演練',report:'',note:'測試資料',source:'',warning:''}]));await page.locator('#confirmImport').click();assert.deepEqual(await actualStorage(),saved);
 let snapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('practice-calendar-blank-recovery-v1')));assert(snapshot.some(r=>r.data.length===1&&r.data[0].id==='synthetic-preserve'));assert(snapshot.some(r=>r.data.length===2));
 // Force a high-precision error to verify actual local fallback rather than data loss.
 await page.locator('.nav [data-view="add"]').click();await page.evaluate(()=>{PracticePaddle.recognize=async()=>{throw Error('synthetic model unavailable')}});await page.locator('#photo').setInputFiles(photo[1]);await page.waitForFunction(()=>!document.getElementById('review').hidden&&!document.getElementById('photo').disabled,{timeout:180000});const fallback=await page.locator('#ocrStatus').innerText();assert.match(fallback,/原本本機辨識完成/);assert.deepEqual(await actualStorage(),saved);console.log(JSON.stringify({fallback,priorDataPreserved:true,duplicateImportPreserved:true,snapshots:snapshot.length,externalRequests:external.length,result}));assert.equal(external.length,0);
 }finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
