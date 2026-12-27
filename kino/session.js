'use strict';
const KinoLink=(()=>{
 const vendor=0x04d8;
 const standby='731893f9-744e-4899-b7e3-174106ff2b82';
 const nameOK=d=>/X[- ]?T4(?![0-9])/i.test(d?.name||'');
 const prefixes=['X-T4','FUJIFILM-X-T4','FUJIFILM X-T4','FUJIFILM_X-T4','FUJIFILMX-T4','XT4','X T4'];
 // A native bridge may construct a new wrapper for the same device.
 // Only the selected object or its exact browser identity is eligible.
 const same=(d,x)=>x===d||!!d.id&&typeof d.id==='string'&&x?.id===d.id;
 function belongs(d,e){
  const sources=[e.device,e.target,e.currentTarget].filter(x=>x!=null);
  return sources.length>0&&sources.every(x=>same(d,x))
 }
 let previous=null;
 async function known(ref){
  if(!ref)return null;
  if(previous&&previous.ref===ref&&nameOK(previous.device))return previous.device;
  if(typeof navigator.bluetooth.getDevices!=='function')return null;
  // getDevices lists granted devices, not necessarily nearby or still online.
  const devices=await navigator.bluetooth.getDevices();
  for(const d of devices){
   if(nameOK(d)&&d.id&&d.gatt&&await KinoLocal.deviceRef(d)===ref)return d
  }
  return null
 }
 class Session extends KinoTransport.Reader{
  async registerSelected(d){
   this.phase('WAIT_PAIR');
   if(typeof d.watchAdvertisements!=='function')throw Error('WATCH');
   const stopWatch=new AbortController(),evt='advertisementreceived';
   const legacy=typeof d.unwatchAdvertisements==='function';
   let handle,old,hook=false,active=true,started=false,observed=false,matched=false;
   let reason='NO_PAIR_FIELD',slot=null,hint;
   try{
    await this.limited(()=>new Promise((resolve,reject)=>{
     handle=e=>{
      if(!active||this.signal.aborted||slot||!e)return;
      observed=true;
      if(!belongs(d,e))return;
      matched=true;
      // Never consume standby, normal operating or unsupported registration profiles.
      if(Array.from(e.uuids||[]).some(u=>String(u).toLowerCase()===standby)){reason='NOT_REGISTRATION';return}
      const payload=e.manufacturerData?.get?.(vendor);
      if(!payload?.buffer){reason='NO_PAIR_FIELD';return}
      if(![5,7].includes(payload.byteLength)){reason='PAIR_FORMAT';return}
      const bytes=new Uint8Array(payload.buffer,payload.byteOffset,payload.byteLength);
      if(bytes.length===7&&(bytes[0]!==0xd8||bytes[1]!==4)){reason='PAIR_FORMAT';return}
      const v=bytes.subarray(bytes.length-5);
      if(v[0]!==2){reason='NOT_REGISTRATION';return}
      slot=v.slice(1);resolve()
     };
     d.addEventListener(evt,handle);
     try{old=d.onadvertisementreceived;if(old==null){d.onadvertisementreceived=handle;hook=true}}catch{}
     hint=setTimeout(()=>{if(active&&!this.signal.aborted&&!slot)this.phase('WAIT_PAIR',matched?'mode':'listening')},6000);
     try{
      const start=legacy?d.watchAdvertisements():d.watchAdvertisements({signal:stopWatch.signal});
      Promise.resolve(start).then(()=>{started=true},()=>reject(Error('WATCH')))
     }catch{reject(Error('WATCH'))}
    }),30000);
    this.check();return slot
   }catch(e){
    slot?.fill(0);
    if(e.message==='TIMEOUT')throw Error(matched?reason:observed?'EVENT_DEVICE':!started?'WATCH_TIMEOUT':'NO_ADVERT');
    throw e
   }finally{
    active=false;clearTimeout(hint);
    if(handle)d.removeEventListener(evt,handle);
    try{if(hook&&d.onadvertisementreceived===handle)d.onadvertisementreceived=old??null}catch{}
    stopWatch.abort();
    try{if(legacy)Promise.resolve(d.unwatchAdvertisements()).catch(()=>{})}catch{}
   }
  }
  async run(register,approve,{last='',manual=false,pick=false,onPaired=()=>{}}={}){
   if(this.used)throw Error('NO_REPEAT');this.used=true;
   if(window.top!==window.self||!window.isSecureContext||typeof navigator.bluetooth?.requestDevice!=='function')throw Error('BROWSER');
   if(typeof DecompressionStream!=='function')throw Error('NO_INFLATE');
   let secret=null,raw=null;
   const guard=()=>{if(document.hidden)this.halt('HIDDEN')};
   this.listen(document,'visibilitychange',guard);this.listen(window,'pagehide',()=>this.halt('HIDDEN'));
   try{
    let d=null;
    if(!register&&last&&!manual&&!pick){
     this.phase('RECALL');
     let timer;
     try{d=await Promise.race([known(last).catch(()=>null),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1800)})])}
     finally{clearTimeout(timer)}
     this.check()
    }
    if(!d){
     this.phase('PICK');
     const opts=manual?{acceptAllDevices:true}:{filters:prefixes.map(namePrefix=>({namePrefix}))};
     opts.optionalServices=[...KinoTransport.services];
     if(register)opts.optionalManufacturerData=[vendor];
     d=await navigator.bluetooth.requestDevice(opts)
    }
    this.check();if(!nameOK(d))throw Error('MODEL');
    this.phase('LOCAL');
    const ref=await this.limited(()=>KinoLocal.deviceRef(d));
    if(!register&&last&&last!==ref)throw Error('NOT_PAIRED');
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
     this.check();this.phase('SAVE_PAIR');
     await this.limited(()=>KinoLocal.rememberPair(ref,secret));
     this.check();previous={ref,device:d};onPaired(ref)
    }
    secret.fill(0);secret=null;
    raw=await this.receive();
    this.phase('PARSE');
    const slots=XT4.read(raw);
    this.dispose();
    this.phase('STORE');
    await this.limited(()=>KinoLocal.remember(ref,raw));
    this.check();previous={ref,device:d};return {slots,ref}
   }finally{
    this.dispose();if(secret)secret.fill(0);if(raw)raw.fill(0)
   }
  }
 }
 return {Session,forget:()=>{previous=null}}
})();
