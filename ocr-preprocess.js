// Local perspective correction and contrast for photographed slides; no upload.
(function(root){
function enhance(src,w,h,cutFactor=.45){
const px=(x,y)=>{let i=(Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x))))*4;return .299*src[i]+.587*src[i+1]+.114*src[i+2]};
const hist=new Array(256).fill(0);for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4)hist[Math.round(px(x,y))]++;
function percentile(hist,q){let lim=hist.reduce((a,b)=>a+b,0)*q,c=0;for(let i=0;i<256;i++){c+=hist[i];if(c>=lim)return i}return 255}
let high=percentile(hist,.93),low=percentile(hist,.05),threshold=Math.max(85,(high+low)*.5);
function scanRow(y,dir){let x=dir>0?0:w-1;for(;x>=0&&x<w;x+=dir){if(px(x,y)>threshold&&px(x+dir*3,y)>threshold&&px(x+dir*6,y)>threshold)return x}return dir>0?0:w-1}
function scanCol(x,dir){let y=dir>0?0:h-1;for(;y>=0&&y<h;y+=dir){if(px(x,y)>threshold&&px(x,y+dir*3)>threshold&&px(x,y+dir*6)>threshold)return y}return dir>0?0:h-1}
function fit(points){if(!points.length)return [0,0];const calc=p=>{let n=p.length,a=0,b=0,c=0,d=0;for(let [x,y]of p){a+=x;b+=y;c+=x*x;d+=x*y}let slope=(n*d-a*b)/(n*c-a*a||1);return [slope,(b-slope*a)/n]};let f=calc(points);for(let i=0;i<2;i++){let p=points.filter(([x,y])=>Math.abs(y-(f[0]*x+f[1]))<Math.max(w,h)*.015);if(p.length>=4)f=calc(p)}return f}
let l=[],r=[],t=[],b=[];for(let y=Math.round(.17*h);y<h*.87;y+=Math.max(5,Math.floor(h/35))){l.push([y,scanRow(y,1)]);r.push([y,scanRow(y,-1)])}
let lf=fit(l),rf=fit(r),left=Math.max(0,lf[0]*h*.5+lf[1]),right=Math.min(w-1,rf[0]*h*.5+rf[1]);if(right-left<w*.55){left=0;right=w-1;lf=[0,0];rf=[0,w-1]}
for(let x=Math.round(left+(right-left)*.25);x<left+(right-left)*.90;x+=Math.max(5,Math.floor(w/35))){t.push([x,scanCol(x,1)]);b.push([x,scanCol(x,-1)])}
let tf=fit(t.filter(([,v])=>v>3)),bf=fit(b.filter(([,v])=>v<h-4));if(t.filter(([,v])=>v>3).length<4)tf=[0,0];if(b.filter(([,v])=>v<h-4).length<4)bf=[0,h-1];
function cross(xbyy,ybyx){let y=(ybyx[0]*xbyy[1]+ybyx[1])/(1-ybyx[0]*xbyy[0]||1),x=xbyy[0]*y+xbyy[1];return [Math.max(0,Math.min(w-1,x)),Math.max(0,Math.min(h-1,y))]}
let ul=cross(lf,tf),ur=cross(rf,tf),bl=cross(lf,bf),br=cross(rf,bf);
if(ur[0]-ul[0]<w*.55||br[0]-bl[0]<w*.55||bl[1]-ul[1]<h*.55||br[1]-ur[1]<h*.55){ul=[0,0];ur=[w-1,0];bl=[0,h-1];br=[w-1,h-1]}
const ow=Math.min(1800,Math.max(1200,Math.round(((ur[0]-ul[0]+br[0]-bl[0])/2)*1.15)));
const oh=Math.min(2100,Math.max(800,Math.round(((bl[1]-ul[1]+br[1]-ur[1])/2)*ow/Math.max(1,(ur[0]-ul[0]+br[0]-bl[0])/2))));
const gray=new Uint8ClampedArray(ow*oh),hh=new Array(256).fill(0);
for(let y=0;y<oh;y++){let v=y/(oh-1);for(let x=0;x<ow;x++){let u=x/(ow-1);let xx=(1-v)*((1-u)*ul[0]+u*ur[0])+v*((1-u)*bl[0]+u*br[0]);let yy=(1-v)*((1-u)*ul[1]+u*ur[1])+v*((1-u)*bl[1]+u*br[1]);let z=Math.round(px(xx,yy));gray[y*ow+x]=z;hh[z]++}}
let q1=percentile(hh,.01),q99=percentile(hh,.99),cut=q1+(q99-q1)*cutFactor;const dst=new Uint8ClampedArray(ow*oh*4);for(let i=0;i<gray.length;i++){let a=gray[i]<cut?0:255;dst[i*4]=dst[i*4+1]=dst[i*4+2]=a;dst[i*4+3]=255}return {data:dst,width:ow,height:oh,corners:[ul,ur,br,bl],cut};
}
async function prepare(file,cutFactor=.45){const bmp=await createImageBitmap(file),s=Math.min(1,1800/Math.max(bmp.width,bmp.height));let c=document.createElement('canvas');c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);let ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0,c.width,c.height);bmp.close();let r=enhance(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,cutFactor);let o=document.createElement('canvas');o.width=r.width;o.height=r.height;o.getContext('2d').putImageData(new ImageData(r.data,r.width,r.height),0,0);return new Promise((resolve,reject)=>o.toBlob(b=>b?resolve(b):reject(Error('影像處理失敗')),'image/png'))}
// For illustrated posters, find short high-contrast text bands separately from artwork.
function titleBands(src,w,h){
 const l=Math.round(w*.08),r=Math.round(w*.94),limit=Math.floor(h*.53),runs=[];
 const ink=(x,y)=>{let i=(y*w+x)*4;return .299*src[i]+.587*src[i+1]+.114*src[i+2]<145};
 let start=-1,peak=0;
 for(let y=Math.floor(h*.08);y<limit;y++){
  let dark=0;for(let x=l;x<r;x+=2)if(ink(x,y))dark++;
  const share=dark/Math.ceil((r-l)/2);
  if(share>.025){if(start<0)start=y;peak=Math.max(peak,share)}
  else if(start>=0){let height=y-start;if(height>=Math.max(11,h*.008)&&height<h*.06)runs.push({top:start,bottom:y,peak});start=-1;peak=0}
 }
 return runs.sort((a,b)=>b.peak-a.peak).slice(0,4).map(q=>{
  let min=r,max=l;
  for(let y=q.top;y<q.bottom;y+=2)for(let x=l;x<r;x+=2)if(ink(x,y)){min=Math.min(min,x);max=Math.max(max,x)}
  let pad=Math.max(8,Math.round((q.bottom-q.top)*.75));return {left:Math.max(0,min-pad),top:Math.max(0,q.top-pad),width:Math.min(w,max+pad)-Math.max(0,min-pad),height:Math.min(h,q.bottom+pad)-Math.max(0,q.top-pad)}
 }).filter(q=>q.width>w*.2&&q.height>=10);
}
async function prepareTitleStrips(file){
 const bmp=await createImageBitmap(file),scale=Math.min(1,2100/Math.max(bmp.width,bmp.height));
 const c=document.createElement('canvas');c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0,c.width,c.height);bmp.close();
 const boxes=titleBands(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height),out=[];
 for(const b of boxes){let o=document.createElement('canvas');let k=Math.min(2,2400/b.width);o.width=Math.round(b.width*k)+24;o.height=Math.round(b.height*k)+24;
  let t=o.getContext('2d');t.fillStyle='#fff';t.fillRect(0,0,o.width,o.height);t.drawImage(c,b.left,b.top,b.width,b.height,12,12,o.width-24,o.height-24);
  let blob=await new Promise(resolve=>o.toBlob(resolve,'image/png'));if(blob)out.push(blob)
 }return out;
}
const api={enhance,prepare,titleBands,prepareTitleStrips};if(typeof module!=='undefined')module.exports=api;else root.PracticeOCR=api;
})(typeof globalThis!=='undefined'?globalThis:this);
