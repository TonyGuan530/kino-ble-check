'use strict';
// A field-level preview only. No restore payload is produced.
const KinoPlan=(()=>{
 function preview(records,slot,look){
  if(slot!==7||!records?.[slot]?.Settings||records[slot].Empty)throw Error('C7_REQUIRED');
  const old=records[slot],demo=look.CameraName==='35 VIVID-DAYLIGHT';
  if(old.issues.length)throw Error('UNKNOWN_FIELDS');
  const target={CameraName:look.CameraName,Settings:{...old.Settings}};
  if(demo)target.Settings.film=2;
  else for(const [k,v] of Object.entries(look.Settings)){
   if(XT4.active(look.Settings,k)){
    if(!Number.isInteger(v))throw Error('UNKNOWN_FIELDS');
    target.Settings[k]=v
   }
  }
  const names=['CameraName',...Object.keys(target.Settings)];
  const value=(r,k)=>k==='CameraName'?r.CameraName:r.Settings[k];
  const delta=names.filter(k=>value(old,k)!==value(target,k)).map(key=>({key,from:value(old,key),to:value(target,key)}));
  if(demo&&delta.some(d=>!['CameraName','film'].includes(d.key)))throw Error('DIFF');
  const projected=records.slice();projected[slot]=target;
  return {slot,demo,projected,delta}
 }
 return Object.freeze({preview})
})();
if(typeof module!=='undefined')module.exports=KinoPlan;

/* Narrow X-T4 2.12 experiment. No general settings editor. Reject a change
   requiring a nonzero update of the additive file checksum. */
const KinoTrial=(()=>{
 const {first,stride,film,name,nameLength,size}=XT4.layout;
 const start=first+6*stride,F=start+film,N=start+name;
 const label='35 VIVID-DAYLIGHT';
 const ok=(t,k='TRIAL_LAYOUT')=>{if(!t)throw Error(k)};
 const equal=(a,b)=>a?.length===b?.length&&a.every((x,i)=>b[i]===x);
 function identity(a,b){
  ok(a.length===size&&b.length===size&&a.subarray(52,84).some(Boolean)&&equal(a.subarray(20,84),b.subarray(20,84)),'BODY_CHANGED')
 }
 function check(raw){
  const records=XT4.read(raw);
  ok(records.slice(1).every(r=>!r.Empty&&!r.issues.length));
  return records
 }
 function validate(a,b){
  identity(a,b);let delta=0;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
   ok(i===F||(i>=N&&i<N+nameLength),'STRAY');delta+=b[i]-a[i]
  }
  ok(delta===0,'SUM_CHANGE');
  check(b)
 }
 function forward(raw){
  const records=check(raw);
  ok(records[7].Settings.film===13&&records.slice(1,7).some(r=>r.Settings.film===2),'BASELINE');
  const next=new Uint8Array(raw);
  next[F]=XT4.filmCodes[2];next.fill(0,N,N+nameLength);next.set(new TextEncoder().encode(label),N);
  validate(raw,next);
  const c=XT4.read(next)[7];ok(c.CameraName===label&&c.Settings.film===2);
  return next
 }
 function reverse(raw,old){
  ok(old,'NO_UNDO');identity(raw,old);
  const expected=forward(old);
  try{ok(equal(raw.subarray(start),expected.subarray(start)),'C7_CHANGED')}
  finally{expected.fill(0)}
  const next=new Uint8Array(raw);
  next[F]=old[F];next.set(old.subarray(N,N+nameLength),N);
  validate(raw,next);ok(equal(next.subarray(start),old.subarray(start)));
  return next
 }
 function sameSlots(a,b){identity(a,b);return equal(a.subarray(first),b.subarray(first))}
 async function pack(raw){
  ok(typeof CompressionStream==='function'&&typeof DecompressionStream==='function','COMPRESS');
  const encode=async(data,stream)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
  const bytes=await encode(raw,new CompressionStream('deflate'));
  const tail=bytes.length%120;
  ok(bytes.length>120&&bytes.length<65536&&tail>=1&&tail<=118,'PACK_SIZE');
  const decoded=await encode(bytes,new DecompressionStream('deflate'));
  try{ok(equal(raw,decoded),'PACK_CHECK')}finally{decoded.fill(0)}
  return bytes
 }
 return Object.freeze({label,forward,reverse,sameSlots,pack})
})();
