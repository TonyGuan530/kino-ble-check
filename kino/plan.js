'use strict';
// A field-level preview only. No restore payload is produced.
const KinoPlan=(()=>{
 function preview(records,slot,look){
  if(slot<1||slot>7||!records?.[slot]?.Settings||records[slot].Empty)throw Error('C7_REQUIRED');
  const old=records[slot],demo=look.CameraName==='35 VIVID-DAYLIGHT';
  if(demo&&slot!==7)throw Error("C7_REQUIRED");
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
 // RFC 1950 / RFC 1951 §3.2.4. Keep the complete compressed stream
 // and its Adler-32 intact. A non-final, zero-length stored block is
 // byte aligned, has LEN=0, NLEN=65535 and emits no settings bytes.
 function fitWire(bytes){
  const n=bytes.length;
  ok(n>120&&n<=65535,'PACK_SIZE');
  ok((bytes[0]&15)===8&&(bytes[0]>>4)<=7&&!(bytes[1]&32)&&((bytes[0]<<8)+bytes[1])%31===0,'PACK_HEADER');
  if(n%120!==0&&n%120!==119)return bytes;
  ok(n+5<=65535,'PACK_SIZE');
  const out=new Uint8Array(n+5);
  out.set(bytes.subarray(0,2));out.set([0,0,0,255,255],2);out.set(bytes.subarray(2),7);
  return out
 }
 async function pack(raw){
  check(raw);
  ok(typeof CompressionStream==='function'&&typeof DecompressionStream==='function','COMPRESS');
  const encode=async(data,stream)=>new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
  let original,wire,decoded,valid=false;
  try{
   original=await encode(raw,new CompressionStream('deflate'));
   wire=fitWire(original);
   ok(wire.length%120>=1&&wire.length%120<=118,'PACK_SIZE');
   decoded=await encode(wire,new DecompressionStream('deflate'));
   ok(equal(raw,decoded),'PACK_CHECK');
   valid=true;return wire
  }finally{
   decoded?.fill(0);
   if(original!==wire)original?.fill(0);
   if(!valid)wire?.fill(0)
  }
 }
 return Object.freeze({label,forward,reverse,sameSlots,pack})
})();

// X-T4 firmware 2.12, 38,780 byte layout only. Keep every untouched byte.
const Studio=(()=>{
 const {first,stride,name,nameLength,film}=XT4.layout,checkAt=184;
 const keys='film prio range wb temp red blue hi lo color sharp nr clarity grain cc fx wc mg'.split(' ');
 const need=(x,reason='UNKNOWN_FIELDS')=>{if(!x)throw Error(reason)};
 const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
 const sum=(a,b,from=first)=>{let n=0;for(let i=from;i<a.length;i++)n+=b[i]-a[i];return n};
 const start=n=>first+(n-1)*stride;
 function diff(a,b){
  return keys.filter(k=>XT4.active(b,k)&&b[k]!==a[k])
 }
 function match(record,all){
  if(!record||record.Empty||record.issues?.length)return null;
  const tests=all.filter(x=>x&&!x.partial).map(x=>{
   const s=x.r.Settings,t=record.Settings;
   const delta=keys.filter(k=>XT4.active(t,k)&&t[k]!==s[k]);
   return {x,delta,same:x.r.CameraName===record.CameraName}
  });
  const rank=p=>p.delta.length===0?0:p.same?1:2;
  tests.sort((a,b)=>rank(a)-rank(b)||a.delta.length-b.delta.length||Number(b.same)-Number(a.same)||Number(!!b.x.private)-Number(!!a.x.private));
  const best=tests[0];if(!best)return null;
  best.named=tests.find(t=>t.same&&t.x!==best.x&&t.delta.length);
  return best
 }
 function read(a){const r=XT4.read(a);need(r.slice(1).every(x=>!x.Empty&&!x.issues.length),'TRIAL_LAYOUT');return r}
 function sameBody(a,b){
  XT4.header(a);XT4.header(b);
  return a.subarray(52,84).some(Boolean)&&eq(a.subarray(20,84),b.subarray(20,84))
 }
 function bank(a,n){return a.subarray(start(n),start(n)+stride)}
 function proof(a,b){
  if(!a||!b||!sameBody(a,b))return false;
  const d=sum(a,b),ds=view(b).getUint32(checkAt,true)-view(a).getUint32(checkAt,true);
  if(!d||ds!==d)return false;
  // Only use observations isolated to custom settings, with a stable payload elsewhere.
  for(let i=168;i<first;i++)if((i<checkAt||i>=checkAt+2)&&a[i]!==b[i])return false;
  return true
 }
 function finish(raw,out,slots,allow){
  const delta=sum(raw,out);
  if(delta){
   const original=view(raw).getUint32(checkAt,true),next=original+delta;
   need(original>0&&next>0&&next<65536&&original<65536,'SUM_CHANGE');
   view(out).setUint32(checkAt,next,true)
  }
  for(let i=0;i<raw.length;i++)if(raw[i]!==out[i]){
   need(i===checkAt||i===checkAt+1||i>=first&&slots.includes(1+Math.floor((i-first)/stride))&&allow.has(i),'STRAY')
  }
  need(sameBody(raw,out),'BODY_CHANGED');
  read(out);
  return {out,slots,delta}
 }
 function change(raw,items){
  const records=read(raw),out=new Uint8Array(raw),slots=[],allow=new Set();
  for(const {n,r,partial} of items){
   need(Number.isInteger(n)&&n>=1&&n<=7&&!slots.includes(n));
   const s=r.Settings,base=start(n),old=records[n],put=(off,v)=>{
    need(Number.isInteger(v)&&v>=0&&v<=255&&off>=0&&off<stride);
    allow.add(base+off);out[base+off]=v
   };
   need(/^[ -~]{1,25}$/.test(r.CameraName)&&r.CameraName===r.CameraName.trimEnd(),'NAME');
   if(partial)need(n===7&&r.CameraName===KinoTrial.label&&s.film===2);
   if(old.CameraName!==r.CameraName)for(let i=0;i<nameLength;i++)put(name+i,r.CameraName.charCodeAt(i)||0);
   if(!Number.isInteger(s.film)||s.film<1||s.film>=XT4.filmCodes.length)throw Error('UNKNOWN_FIELDS');
   put(film,XT4.filmCodes[s.film]);
   if(!partial){
    const w=[2,32800,32801,4,32774,32769,32770,32771,6,8,32775].indexOf(s.wb),row=[0,1,2,7,8,9,10,11,12,13,6][w];
    need(w>=0);put(4,w);
    const fields={prio:[80,({0:4,1:3,2:2,32768:0})[s.prio]],range:[78,[0,100,200,400].indexOf(s.range)],cc:[89,s.cc-1],fx:[90,s.fx-1],hi:[85,(s.hi+20)/5],lo:[87,(s.lo+20)/5],sharp:[83,4-s.sharp/10],nr:[62,s.nr+4],clarity:[64,s.clarity/10+5],color:[81,({0:0,10:6,20:5,30:4,40:3,'-10':8})[s.color]],wc:[76,s.wc/10+18],mg:[74,s.mg/10+18],red:[6+4*row,9-s.red],blue:[8+4*row,9-s.blue]};
    for(const k of keys)if(XT4.active(s,k)){
     need(Number.isInteger(s[k]));
     if(fields[k])put(...fields[k])
    }
    if(w===10){put(0,s.temp&255);put(1,s.temp>>8)}
    need(s.grain>=1&&s.grain<=5);put(91,[0,2,1,0,1,0][s.grain]);
    if(s.grain!==1)put(92,s.grain>3?1:0)
   }
   const rec=XT4.read(out)[n];need(rec.CameraName===r.CameraName&&!rec.issues.length&&(partial?rec.Settings.film===2:!diff(rec.Settings,s).length),'DIFF');
   if(!eq(bank(raw,n),bank(out,n)))slots.push(n)
  }
  need(slots.length,'IDENTICAL');
  return finish(raw,out,slots,allow)
 }
 function undo(raw,before,after){
  need(before&&after,'NO_UNDO');
  read(raw);read(before);read(after);
  need(sameBody(raw,before)&&sameBody(raw,after),'BODY_CHANGED');
  const slots=[],out=new Uint8Array(raw),allow=new Set();
  for(let n=1;n<=7;n++)if(!eq(bank(before,n),bank(after,n))){
   need(eq(bank(raw,n),bank(after,n)),'SLOT_CHANGED');
   slots.push(n);
   for(let i=start(n);i<start(n)+stride;i++)if(before[i]!==after[i]){
    need(i-start(n)<name+nameLength,'STRAY');out[i]=before[i];allow.add(i)
   }
  }
  need(slots.length,'NO_UNDO');return finish(raw,out,slots,allow)
 }
 return {change,undo,match,diff,keys,proof,sameBody,eq,bank}
})();
