'use strict';
function normalizePrice(m,name){
 const parse=v=>typeof v==='number'||(typeof v==='string'&&v.trim()!=='')?Number(v):NaN;
 const dollars=parse(m[name+'_dollars']);
 if(Number.isFinite(dollars)&&dollars>=0&&dollars<=1)return dollars;
 const cents=parse(m[name]);return Number.isFinite(cents)&&cents>=0&&cents<=100?cents/100:null;
}
function inspectQuote(m,at,now){
 const t=Date.parse(at),age=Number.isFinite(t)?now-t:null;
 const fail=reason=>({quote:null,reason,ageMs:age});
 if(age===null)return fail('MISSING_TIMESTAMP');
 if(age<0)return fail('FUTURE_TIMESTAMP');
 if(age>30000)return fail('STALE_TIMESTAMP');
 const q={at};
 for(const k of ['yesBid','yesAsk','noBid','noAsk']){
  const v=m[k];if(v==null)return fail('MISSING_'+k);
  if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1)return fail('INVALID_'+k);
  q[k]=v;
 }
 if(q.yesBid>q.yesAsk||q.noBid>q.noAsk)return fail('CROSSED_BOOK');
 return {quote:q,reason:'RECORDED',ageMs:age};
}
function coverage(rows){
 const reasons={},byMinute={},versions={};
 for(const r of rows){
  const valid=!!inspectQuote(r.quote||{},r.quote?.at,r.observed).quote;
  const reason=valid?'RECORDED':r.quoteReason||'LEGACY_UNKNOWN';
  reasons[reason]=(reasons[reason]||0)+1;
  for(const [group,k] of [[byMinute,r.minute],[versions,r.quoteVersion||'legacy']]){
   const x=group[k]||(group[k]={captured:0,valid:0,missing:0});
   x.captured++;x.valid+=Number(valid);x.missing+=Number(!valid);
  }
 }
 return {reasons,byMinute,versions};
}
module.exports={normalizePrice,inspectQuote,coverage};
