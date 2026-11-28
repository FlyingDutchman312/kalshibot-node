'use strict';
// Public GET only; shared by market poll and settlement collector in this process.
function createReadGuard({axios,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms)),spacingMs=1000}){
 let tail=Promise.resolve(),queued=0,nextAt=0,cooldownUntil=0,streak=0;
 const stats={requests:0,rateLimited:0,deferred:0,lastSuccessAt:null};
 function deferred(){stats.deferred++;const e=new Error('Kalshi read deferred by local guard');e.code='KALSHI_DEFERRED';return e;}
 function get(url,options){
  const u=new URL(url);
  if(u.protocol!=='https:'||u.hostname!=='external-api.kalshi.com'||!/^\/trade-api\/v2\/(?:historical\/)?markets(?:\/[^/]+)?$/.test(u.pathname))return Promise.reject(new Error('Public market GET only'));
  if(now()<cooldownUntil||queued>=3)return Promise.reject(deferred());
  queued++;
  const run=tail.then(async()=>{
   if(now()<cooldownUntil)throw deferred();
   const delay=Math.max(0,nextAt-now());if(delay)await sleep(delay);
   if(now()<cooldownUntil)throw deferred();
   nextAt=now()+spacingMs;stats.requests++;
   try{const r=await axios.get(url,options);streak=0;stats.lastSuccessAt=new Date(now()).toISOString();return r;}
   catch(e){if(e.response?.status===429){stats.rateLimited++;streak++;
    const raw=e.response?.headers?.['retry-after'];const seconds=Number(raw);
    const retry=raw==null?0:Number.isFinite(seconds)?seconds*1000:Math.max(0,Date.parse(raw)-now())||0;
    cooldownUntil=now()+Math.max(retry,Math.min(300000,30000*2**Math.min(streak-1,4)));}
    throw e;}
  });
  tail=run.catch(()=>{});return run.finally(()=>queued--);
 }
 return {get,summary:()=>({...stats,queued,cooldownUntil:cooldownUntil>now()?new Date(cooldownUntil).toISOString():null})};
}
module.exports={createReadGuard};
