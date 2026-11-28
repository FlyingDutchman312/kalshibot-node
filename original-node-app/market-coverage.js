'use strict';
// Clock-grid estimate, not an exchange listing audit. Count only captured observations.
function audit(rows,start,now,truncated){
 const t=Date.parse(start),step=900000;
 if(!Number.isFinite(t))return {status:'unconfigured'};
 const first=Math.floor(t/step)*step+step,last=Math.floor(now/step)*step;
 const expected=Math.max(0,Math.floor((last-first)/step)+1);
 const captured=new Set(rows.filter(r=>r.captured&&r.scheduled>=t&&r.observed>=t&&r.close>=first&&r.close<=last&&r.close%step===0).map(r=>r.close));
 const missingExamples=[];for(let at=first;at<=last&&missingExamples.length<20;at+=step)if(!captured.has(at))missingExamples.push(new Date(at).toISOString());
 return {status:truncated?'partial':'estimated',expectedClockSlots:expected,capturedClockSlots:captured.size,coveragePct:expected?100*captured.size/expected:null,missingExamples,note:'Assumes continuous 15-minute listings. Missing slots are not confirmed exchange omissions.'};
}
module.exports={audit};
