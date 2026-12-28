// Optional high-precision OCR, entirely on device. Assets load lazily from this site;
// the input image is passed only to a local Web Worker, never to a remote endpoint.
(function(root){
'use strict';
const FILES=['sdk.mjs','assets/worker-entry-C9UNuyOJ.js','det.tar','rec.tar','ort/ort-wasm-simd-threaded.jsep.mjs','ort/ort-wasm-simd-threaded.jsep.wasm'];
function rowText(items){
 const cells=items.filter(i=>i&&typeof i.text==='string'&&i.text.trim()&&Array.isArray(i.poly)&&i.poly.length>=4&&i.poly.every(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]))).map(i=>{const xx=i.poly.map(p=>p[0]),yy=i.poly.map(p=>p[1]),x0=Math.min(...xx),y0=Math.min(...yy),y1=Math.max(...yy);return {x0,mid:(y0+y1)/2,h:Math.max(1,y1-y0),text:i.text.trim()}}).sort((a,b)=>a.mid-b.mid||a.x0-b.x0);
 const rows=[];for(const c of cells){const row=rows.filter(r=>Math.abs(r.mid-c.mid)<=Math.max(7,Math.min(r.h,c.h)*.65)).sort((a,b)=>Math.abs(a.mid-c.mid)-Math.abs(b.mid-c.mid))[0];if(!row){rows.push({mid:c.mid,h:c.h,cells:[c]});continue}row.cells.push(c);row.mid=row.cells.reduce((s,x)=>s+x.mid,0)/row.cells.length;row.h=Math.min(row.h,c.h)}
 return rows.map(r=>r.cells.sort((a,b)=>a.x0-b.x0).map(x=>x.text).join(' ')).join('\n');
}
function parseResult(result,parser,base,today){
 if(!result||!Array.isArray(result.items))throw Error('辨識沒有回傳文字');
 const text=rowText(result.items),rows=parser.parse(text,base,today);
 if(!rows.length)throw Error('辨識沒有可核對日期');
 const uncertain=result.items.some(i=>!Number.isFinite(i.score)||i.score<.80);
 if(uncertain)for(const x of rows)x.warning=[x.warning,'部分文字辨識信心較低，請核對原海報'].filter(Boolean).join('；');
 return {text,rows,lines:result.items.length};
}
function withTimeout(p,ms,message){let id;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{id=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(id))}
async function recognize(file,status=()=>{}){
 if(typeof Worker!=='function'||typeof createImageBitmap!=='function'||typeof OffscreenCanvas!=='function')throw Error('此瀏覽器不支援高精度本機引擎');
 const base=new URL('ocr-paddle-v1/',document.baseURI);if(base.origin!==location.origin)throw Error('只允許載入本站辨識模型');
 let worker=null,engine=null;
 try{
  status('準備高精度本機引擎…首次需下載約 69 MB 模型與程式，照片不會上傳。');
  const {PaddleOCR}=await withTimeout(import(new URL(FILES[0],base).href),90000,'辨識引擎載入逾時');
  status('載入本機辨識模型…已下載的資源會重用，不需 API 金鑰。');
  engine=await withTimeout(PaddleOCR.create({textDetectionModelName:'PP-OCRv5_mobile_det',textRecognitionModelName:'PP-OCRv5_mobile_rec',textDetectionModelAsset:{url:new URL('det.tar',base).href},textRecognitionModelAsset:{url:new URL('rec.tar',base).href},ortOptions:{backend:'wasm',wasmPaths:new URL('ort/',base).href,numThreads:1,simd:true},textDetectionBatchSize:1,textRecognitionBatchSize:4,worker:{createWorker:()=>{worker=new Worker(new URL(FILES[1],base),{type:'module'});return worker}}}),120000,'本機模型載入逾時');
  status('正在於裝置內辨識整張海報…');
  const [result]=await withTimeout(engine.predict(file,{textDetLimitSideLen:1920,textDetLimitType:'max',textRecScoreThresh:.3}),120000,'高精度辨識逾時');
  return result;
 }finally{
  if(engine)try{await withTimeout(engine.dispose(),1500,'關閉引擎逾時')}catch{}
  if(worker)worker.terminate();
 }
}
const api={rowText,parseResult,recognize,withTimeout,FILES};if(typeof module!=='undefined')module.exports=api;else root.PracticePaddle=api;
})(typeof globalThis!=='undefined'?globalThis:this);
