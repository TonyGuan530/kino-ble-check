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
 // Web Bluetooth exposes a map keyed by company ID. Bluefy can deliver
 // the entire manufacturer field as a single binary view including that ID.
 function registrationField(data){
  if(data==null)return 'NO_PAIR_FIELD';
  const mapped=typeof data.get==='function';
  const field=mapped?data.get(vendor):data;
  if(field==null)return data.size===0?'AD_EMPTY':'AD_VENDOR';
  let view;
  if(ArrayBuffer.isView(field))view=new DataView(field.buffer,field.byteOffset,field.byteLength);
  else if(field instanceof ArrayBuffer)view=new DataView(field);
  else return 'AD_TYPE';
  if(!view.byteLength)return 'AD_EMPTY';
  let offset=0;
  if(!mapped||view.byteLength===7){
   if(view.byteLength<2||view.getUint16(0,true)!==vendor)return !mapped&&view.byteLength===5?'AD_UNTAGGED':'AD_VENDOR';
   offset=2
  }
  if(view.byteLength-offset!==5)return 'PAIR_FORMAT';
  if(view.getUint8(offset)!==2)return 'NOT_REGISTRATION';
  return new Uint8Array(view.buffer,view.byteOffset+offset+1,4).slice()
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
   const evt='advertisementreceived',legacy=typeof d.unwatchAdvertisements==='function';
   const deadline=Date.now()+60000;
   const visible=()=>!document.hidden&&document.visibilityState!=='hidden';
   return new Promise((resolve,reject)=>{
    let watch=null,away=false,paused=false,ended=false,interruptions=0,pausedAt=0;
    let waitTimer,hintTimer,graceTimer,recheck,rechecked=false,observed=false,matched=false,reason='NO_PAIR_FIELD';
    const evidence=['NO_PAIR_FIELD','AD_EMPTY','AD_TYPE','AD_VENDOR','AD_UNTAGGED','PAIR_FORMAT','NOT_REGISTRATION'];
    const note=code=>{if(evidence.indexOf(code)>evidence.indexOf(reason))reason=code};
    const clearWait=()=>{clearTimeout(waitTimer);clearTimeout(hintTimer);clearTimeout(graceTimer);clearTimeout(recheck)};
    const detach=()=>{
     const w=watch;if(!w)return;
     watch=null;
     try{d.removeEventListener(evt,w.handle)}catch{}
     try{if(w.hook&&d.onadvertisementreceived===w.handle)d.onadvertisementreceived=w.old??null}catch{}
     w.control.abort();
     try{if(legacy)Promise.resolve(d.unwatchAdvertisements()).catch(()=>{})}catch{}
    };
    const finish=(code,slot)=>{
     if(ended)return;
     ended=true;clearWait();
     this.pairVisibility=null;this.continuePair=null;
     this.signal.removeEventListener('abort',abort);detach();
     if(code)reject(Error(code));else resolve(slot)
    };
    const abort=()=>finish(this.failure||'STOP');
    const timeout=()=>finish(matched?reason:observed?'EVENT_DEVICE':!watch?.started?'WATCH_TIMEOUT':'NO_ADVERT');
    const receive=e=>{
     if(ended||paused||away||!visible()||this.signal.aborted||!e)return;
     if(Date.now()>=deadline)return finish('PAIR_EXPIRED');
     observed=true;
     if(!belongs(d,e))return;
     matched=true;clearTimeout(recheck);
     // Only fresh, foreground registration events from the selected camera.
     if(Array.from(e.uuids||[]).some(u=>String(u).toLowerCase()===standby))return note('NOT_REGISTRATION');
     let field;
     try{field=registrationField(e.manufacturerData)}catch{return note('AD_TYPE')}
     if(typeof field==='string')return note(field);
     finish(null,field)
    };
    const attach=()=>{
     const w=watch={control:new AbortController(),started:false};
     w.handle=e=>{if(watch===w)receive(e)};
     const failed=()=>{
      if(ended||watch!==w)return;
      if(paused)detach();else finish('WATCH')
     };
     try{
      d.addEventListener(evt,w.handle);
      try{w.old=d.onadvertisementreceived;if(w.old==null){d.onadvertisementreceived=w.handle;w.hook=true}}catch{}
      const start=legacy?d.watchAdvertisements():d.watchAdvertisements({signal:w.control.signal});
      Promise.resolve(start).then(()=>{w.started=true},failed)
     }catch{failed()}
    };
    const resume=()=>{
     if(ended||away||!visible())return;
     const left=deadline-Date.now();
     if(left<=0)return finish('PAIR_EXPIRED');
     clearWait();
     if(paused){
      paused=false;
      this.phase('WAIT_PAIR','resumed');
      if(watch&&(Date.now()-pausedAt>=900||d.watchingAdvertisements===false))detach();
      // A bridge may silently drop the old subscription while the page is hidden.
      // Re-arm it at most once, before GATT and only in the foreground.
      if(watch&&!rechecked){
       const prior=watch;
       recheck=setTimeout(()=>{
        if(ended||paused||away||!visible()||watch!==prior||Date.now()>=deadline)return;
        rechecked=true;detach();
        if(!ended&&!paused&&visible())attach()
       },2500)
      }
     }
     waitTimer=setTimeout(timeout,Math.min(left,30000));
     hintTimer=setTimeout(()=>{if(!ended&&!paused)this.phase('WAIT_PAIR',matched?(reason==='NO_PAIR_FIELD'||reason==='AD_EMPTY'?'empty':'mode'):'listening')},6000);
     if(!watch)attach()
    };
    const pause=()=>{
     if(!paused){pausedAt=Date.now();if(++interruptions>3)return finish('PAIR_INTERRUPTED')}
     paused=true;clearWait();
     this.phase(away?'PAGE_PAUSE':'VIS_PAUSE');
     // Ignore every callback during a temporary overlay. Avoid opening a second
     // watcher if the same live subscription survives a brief interruption.
     if(away)detach();else graceTimer=setTimeout(detach,900);
     waitTimer=setTimeout(()=>finish('PAIR_EXPIRED'),Math.max(0,deadline-Date.now()))
    };
    this.pairVisibility=type=>{
     if(ended)return;
     if(type==='pagehide')away=true;
     if(type==='pageshow'||type==='user')away=false;
     if(away||!visible())pause();else if(paused)resume()
    };
    this.continuePair=()=>{if(visible()&&paused)this.pairVisibility('user');return visible()};
    this.signal.addEventListener('abort',abort,{once:true});
    if(visible())resume();else pause()
   })
  }
  get connected(){return !!(this.held&&this.connecting&&!this.signal.aborted&&this.device?.gatt?.connected!==false)}
  halt(reason='STOP'){
   if(this.signal.aborted)return;
   const notify=this.held&&!this.refreshing&&!this.sending;
   this.held=false;super.halt(reason);
   if(notify)this.onLost?.(reason)
  }
  async refresh(report,capture){
   if(this.refreshing)throw Error('BUSY');
   this.check();if(!this.connected||document.hidden)throw Error('LINK_LOST');
   this.report=report;this.refreshing=true;
   let raw;
   try{
    raw=await this.repeatRead();this.check();
    this.phase('PARSE');const slots=XT4.read(raw);
    this.phase('STORE');await this.limited(()=>KinoLocal.remember(this.ref,raw));
    this.check();if(capture)capture(raw);return {slots,ref:this.ref}
   }catch(e){this.halt('READ_FAILED');throw e}
   finally{raw?.fill(0);this.refreshing=false}
  }
  async run(register,approve,{last='',manual=false,pick=false,pending=false,onPending=()=>{},onLost=()=>{},sameOnly=false}={}){
   if(this.used)throw Error('NO_REPEAT');this.used=true;
   if(window.top!==window.self||!window.isSecureContext||typeof navigator.bluetooth?.requestDevice!=='function')throw Error('BROWSER');
   if(typeof DecompressionStream!=='function')throw Error('NO_INFLATE');
   let secret=null,raw=null;
   const guard=e=>{
    if(this.pairVisibility)return this.pairVisibility(e.type);
    if(this.held&&!this.refreshing&&!this.sending&&e.type!=='pagehide'){
     if(!document.hidden&&!this.connected)this.halt('LINK_LOST');
     return
    }
    if(e.type==='pagehide')this.halt('PAGE_LEFT');
    else if(document.hidden||document.visibilityState==='hidden')this.halt('VIS_STOP')
   };
   this.listen(document,'visibilitychange',guard);
   this.listen(window,'pagehide',guard);this.listen(window,'pageshow',guard);
   try{
    let d=null;
    if(!register&&!pending&&last&&!manual&&!pick){
     this.phase('RECALL');
     let timer;
     try{d=await Promise.race([known(last).catch(()=>null),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1800)})])}
     finally{clearTimeout(timer)}
     this.check()
    }
    if(sameOnly&&(!d||!last||register||pending))throw Error('LINK_LOST');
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
     if(!await approve('PAIR')){this.check();throw Error('CANCEL')}
     this.check();
     secret=await this.registerSelected(d)
    }else{
     secret=await this.limited(()=>pending?KinoLocal.pending(ref):KinoLocal.recall(ref));
     if(!secret||secret.length!==4)throw Error('NOT_PAIRED')
    }
    this.check();if(document.hidden||document.visibilityState==='hidden')throw Error('VIS_STOP');
    await this.discover(d);
    this.phase('IDENTIFY');
    await this.write('register',secret);
    await this.write('client',new TextEncoder().encode('Kino'));
    this.check();await this.prepareConnection();
    if(register){
     this.phase('SAVE_PENDING');
     await this.limited(()=>KinoLocal.savePending(ref,secret));
     this.check();onPending(ref)
    }
    raw=await this.receive();
    this.phase('PARSE');
    const slots=XT4.read(raw);
    this.phase('STORE');
    await this.limited(()=>KinoLocal.remember(ref,raw));
    if(register||pending)await this.limited(()=>KinoLocal.rememberPair(ref,secret));
    this.check();previous={ref,device:d};
    this.ref=ref;this.onLost=onLost;this.held=true;
    return {slots,ref}
   }finally{
    if(!this.held)this.dispose();if(secret)secret.fill(0);if(raw)raw.fill(0)
   }
  }
 }
 return {Session,forget:()=>{previous=null}}
})();
