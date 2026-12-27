'use strict';
// The database never stores a raw registration value or an unsealed settings dump.
// Origin-local encryption protects files at rest, not against a compromised origin.
const KinoLocal=(()=>{
 const localName='kino.xt4.mobile.v1';
 const bytes=s=>new TextEncoder().encode(s);
 async function deviceRef(d){
  if(!d.id||typeof d.id!=='string')throw Error('DEVICE_ID');
  const key=await crypto.subtle.digest('SHA-256',bytes('Kino X-T4 '+d.id));
  return Array.from(new Uint8Array(key),v=>v.toString(16).padStart(2,'0')).join('')
 }
 async function open(){
  if(!window.isSecureContext||!window.crypto?.subtle||!window.indexedDB)throw Error('LOCAL');
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open(localName,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('local');
   req.onerror=req.onblocked=()=>reject(Error('LOCAL'));
   req.onsuccess=()=>resolve(req.result)
  })
 }
 async function access(op,mode='readonly'){
  const db=await open();
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction('local',mode),req=op(tx.objectStore('local'));
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=tx.onerror=()=>reject(Error('LOCAL'))
  })}finally{db.close()}
 }
 const get=id=>access(s=>s.get(id));
 async function key(){
  let k=await get('seal');if(k)return k;
  const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  try{await access(s=>s.add(candidate,'seal'),'readwrite')}catch{}
  k=await get('seal');if(!k||k.extractable!==false)throw Error('LOCAL');return k
 }
 async function load(id){
  const entry=await get(id);if(!entry)return null;
  try{return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:entry.iv,additionalData:bytes(id)},await key(),entry.data))}
  catch{throw Error('LOCAL')}
 }
 async function save(id,v){
  const k=await key(),iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes(id)},k,v);
  await access(s=>s.put({iv,data},id),'readwrite');
  const check=await load(id);
  if(!check||check.length!==v.length||!v.every((x,i)=>x===check[i]))throw Error('LOCAL');
  check.fill(0)
 }
 const clear=()=>access(s=>s.clear(),'readwrite');
 const savePending=(ref,registration)=>save('pending/'+ref,registration);
 const pending=async ref=>(await load('pending/'+ref))||await load('pair/'+ref);
 async function rememberPair(ref,registration){
  await save('pair/'+ref,registration);
  await access(s=>s.delete('pending/'+ref),'readwrite')
 }
 async function remember(ref,raw){
  const original='first/'+ref;
  if(!(await get(original)))await save(original,raw);
  // Retain the last different C7. A refresh of the same settings must not erase it.
  const old=await load('last/'+ref);
  try{
   if(old){
    XT4.header(old);
    const {first,stride}=XT4.layout,start=first+6*stride;
    if(old.subarray(start,start+stride).some((v,i)=>raw[start+i]!==v))
     await save('previous/'+ref,old)
   }
   await save('last/'+ref,raw)
  }finally{old?.fill(0)}
 }
 return {trial:ref=>load('trial8/'+ref),checkpoint:(ref,raw)=>save('trial8/'+ref,raw),previous:ref=>load('previous/'+ref),deviceRef,savePending,pending,rememberPair,remember,clear,openKey:key,recall:ref=>load('pair/'+ref),first:ref=>load('first/'+ref),last:ref=>load('last/'+ref)}
})();
if(typeof module!=='undefined')module.exports=KinoLocal;
