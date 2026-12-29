'use strict';
(()=>{
 const byId=id=>document.getElementById(id),pin=byId('pin'),submit=byId('unlock'),hint=byId('lockHint');
 const salt='T7PO/tRPT0r3Ch/avN3D1w==',dbName='kino.unlock.1',aad=new TextEncoder();
 const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const chunks=window.kinoBundle||{};
 let mounted=false,opening=false;
 async function storage(action){
  const db=await new Promise((ok,no)=>{
   const req=indexedDB.open(dbName,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('device');
   req.onerror=req.onblocked=()=>no(Error('storage'));
   req.onsuccess=()=>ok(req.result)
  });
  try{
   return await new Promise((ok,no)=>{
    const tx=db.transaction('device','readwrite'),req=action(tx.objectStore('device'));
    tx.oncomplete=()=>ok(req.result);tx.onerror=tx.onabort=()=>no(Error('storage'))
   })
  }finally{db.close()}
 }
 window.KinoLock=async()=>{await storage(s=>s.delete(salt));location.reload()};
 function status(msg,error=false,enabled=true){
  hint.classList.toggle('alert',error);hint.textContent=msg;pin.disabled=submit.disabled=!enabled
 }
 async function open(key){
  const decode=async id=>{
   if(!chunks[id])throw Error('missing');
   const bytes=from64(chunks[id]);
   return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:aad.encode('Kino/v14/'+id)},key,bytes.subarray(12))
  };
  const markup=new TextDecoder().decode(await decode('body'));
  const files=['catalog','xt4','transfer','local','session','plan','library','mine','mobile','learn'];
  const scripts=await Promise.all(files.map(decode));
  let saved=true;
  try{await storage(s=>s.put(key,salt))}catch{saved=false}
  mounted=true;document.body.innerHTML=markup;
  for(let i=0;i<files.length;i++){
   const url=URL.createObjectURL(new Blob([scripts[i]],{type:'text/javascript;charset=utf-8'}));
   try{await new Promise((ok,no)=>{
    const script=document.createElement('script');script.onload=ok;script.onerror=no;script.src=url;document.head.append(script)
   })}finally{URL.revokeObjectURL(url);new Uint8Array(scripts[i]).fill(0)}
  }
  delete window.kinoBundle;
  for(const k in chunks)delete chunks[k];
  if(!saved)window.toast('本次已解锁，此浏览器无法记住授权')
 }
 function recover(e){
  if(mounted){document.body.textContent='页面没有完整打开，请刷新后重试。';return}
  pin.value='';
  if(e.message==='missing')status('页面没有加载完整，请联网刷新。',true,false);
  else status('未能解锁，请核对密码或刷新页面。',true)
 }
 byId('unlockForm').onsubmit=async e=>{
  e.preventDefault();if(opening||!/^\d{6}$/.test(pin.value))return;
  opening=true;status('正在解锁…',false,false);
  try{
   const material=await crypto.subtle.importKey('raw',aad.encode(pin.value),'PBKDF2',false,['deriveKey']);pin.value='';
   const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:from64(salt)},material,{name:'AES-GCM',length:256},false,['decrypt']);
   await open(key)
  }catch(e){recover(e)}finally{opening=false}
 };
 (async()=>{
  if(!window.isSecureContext||!crypto.subtle)return status('请在 Bluefy 使用安全网址打开。',true,false);
  let key;try{key=await storage(s=>s.get(salt))}catch{}
  if(key)try{await open(key)}catch(e){recover(e)}
  else status('共用设备可在相机管理中重新上锁。')
 })()
})();
