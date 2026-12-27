'use strict';
const KinoLink=(()=>{
 const vendor=0x04d8;
 const standby='731893f9-744e-4899-b7e3-174106ff2b82';
 class Session extends KinoTransport.Reader{
  async registerSelected(d){
   this.phase('WAIT_PAIR');
   if(typeof d.watchAdvertisements!=='function')throw Error('WATCH');
   const stopWatch=new AbortController();
   let handle=null,seen=false,slot=null;
   const finish=()=>{
    if(handle)d.removeEventListener('advertisementreceived',handle);
    stopWatch.abort();
    try{if(typeof d.unwatchAdvertisements==='function')Promise.resolve(d.unwatchAdvertisements()).catch(()=>{})}catch{}
   };
   try{
    await this.limited(()=>new Promise((resolve,reject)=>{
     handle=e=>{
      if(this.signal.aborted||e.target!==d||e.device&&e.device!==d||slot)return;
      seen=true;
      // Only the selected camera's fresh, explicit registration advertisement.
      // Standby, normal operating adverts, and other pairing profiles are never used.
      if(Array.from(e.uuids||[]).some(u=>String(u).toLowerCase()===standby))return;
      const payload=e.manufacturerData?.get?.(vendor);
      if(!payload?.buffer||![5,7].includes(payload.byteLength))return;
      const bytes=new Uint8Array(payload.buffer,payload.byteOffset,payload.byteLength);
      if(bytes.length===7&&(bytes[0]!==0xd8||bytes[1]!==4))return;
      const v=bytes.subarray(bytes.length-5);
      if(v[0]!==2)return;
      slot=v.slice(1);resolve()
     };
     d.addEventListener('advertisementreceived',handle);
     Promise.resolve(d.watchAdvertisements({signal:stopWatch.signal})).catch(()=>reject(Error('WATCH')))
    }),18000);
    this.check();return slot
   }catch(e){slot?.fill(0);if(e.message==='TIMEOUT')throw Error(seen?'NO_PAIR_FIELD':'NO_ADVERT');throw e}
   finally{finish()}
  }
  async run(register,approve){
   if(this.used)throw Error('NO_REPEAT');this.used=true;
   if(window.top!==window.self||!window.isSecureContext||typeof navigator.bluetooth?.requestDevice!=='function')throw Error('BROWSER');
   if(typeof DecompressionStream!=='function')throw Error('NO_INFLATE');
   let secret=null,raw=null;
   const guard=()=>{if(document.hidden)this.halt('HIDDEN')};
   this.listen(document,'visibilitychange',guard);this.listen(window,'pagehide',()=>this.halt('HIDDEN'));
   try{
    this.phase('PICK');
    const opts={acceptAllDevices:true,optionalServices:[...KinoTransport.services]};
    if(register)opts.optionalManufacturerData=[vendor];
    const d=await navigator.bluetooth.requestDevice(opts);
    this.check();if(!/X[- ]?T4(?![0-9])/i.test(d?.name||''))throw Error('MODEL');
    this.phase('LOCAL');
    const ref=await this.limited(()=>KinoLocal.deviceRef(d));
    await this.limited(()=>KinoLocal.openKey());
    if(register){
     if(!await approve('PAIR'))throw Error('CANCEL');
     this.check();
     secret=await this.registerSelected(d)
    }else{
     secret=await this.limited(()=>KinoLocal.recall(ref));
     if(!secret||secret.length!==4)throw Error('NOT_PAIRED')
    }
    this.check();await this.discover(d);
    this.phase('IDENTIFY');
    await this.write('register',secret);
    await this.write('client',new TextEncoder().encode('Kino\0'));
    this.check();
    if(register){
     this.phase('CONFIRM');
     if(!await approve('CAMERA'))throw Error('CANCEL');
     this.check()
    }
    raw=await this.receive();
    this.phase('PARSE');
    const slots=XT4.read(raw);
    this.dispose();
    this.phase('STORE');
    await this.limited(()=>KinoLocal.remember(ref,secret,raw));
    this.check();return {slots,ref}
   }finally{
    this.dispose();if(secret)secret.fill(0);if(raw)raw.fill(0)
   }
  }
 }
 return {Session}
})();
