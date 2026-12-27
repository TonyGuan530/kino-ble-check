'use strict';
// A field-level preview only. No restore payload is produced.
const KinoPlan=(()=>{
 function preview(records,slot,look){
  if(slot!==7||!records?.[slot]?.Settings||records[slot].Empty)throw Error('C7_REQUIRED');
  const old=records[slot],demo=look.CameraName==='C7 TEST VIVID';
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
