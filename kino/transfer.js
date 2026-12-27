/* Settings transport, local to one explicitly selected X-T4.
   References: FujiKit sections 3.4–3.6 and Recipe Loader (NOTICES.txt). */
'use strict';
const KinoTransport=(()=>{
 const IDs=Object.freeze({
  info:'0000180a-0000-1000-8000-00805f9b34fb',model:'00002a24-0000-1000-8000-00805f9b34fb',firmware:'00002a26-0000-1000-8000-00805f9b34fb',
  basic:'91f1de68-dff6-466e-8b65-ff13b0f16fb8',register:'aba356eb-9633-4e60-b73f-f52516dbd671',client:'85b9163e-62d1-49ff-a6f5-054b4630d4a1',
  state:'4c0020fe-f3b6-40de-acc9-77d129067b14',ready:'11438c83-cfb0-4511-841b-759e0d2321c8',
  apState:'a68e3f66-0fcc-4395-8d4c-aa980b5877fa',transferState:'bd17ba04-b76b-4892-a545-b73ba1f74dae',
  clockRequest:'f9150137-5d40-4801-a8dc-f7fc5b01da50',locationRequest:'ad06c7b7-f41a-46f4-a29a-712055319122',
  cameraState:'049ec406-ef75-4205-a390-08fe209c51f0',
  restoreRequest:'f1897eb9-a9aa-40f0-8ce6-2fa7915bc459',restoreState:'4b3a413c-230f-42bc-b3ed-b1db2eadee82',
  commands:'6514eb81-4e8f-458d-aa2a-e691336cdfac',backup:'f14e7a88-6f57-4872-a69b-b47ef3295c9b',
  file:'af854c2e-b214-458e-97e2-912c4ecf2cb8',size:'7f3400fe-17e7-4b80-8a0e-81b0343c1b49',index:'051dd980-df9d-4472-a2e1-35811dd24ee1',
  meta:'c922ac69-9480-4348-8f4b-9ee29bc30d1d',part:'ac0c799a-fa6c-4df5-bbc5-bb95cce7e6ea',result:'68052e8a-fb91-404f-8847-0eb4be24308c',tx:'2e27ed9f-5506-41cd-ba48-dac06669ad95'
 });
 const services=['info','basic','state','commands','file'].map(k=>IDs[k]);
 const initialization=['apState','transferState','clockRequest','locationRequest','cameraState'];
 const group={info:['model','firmware'],basic:['register','client'],state:[...initialization,'ready'],commands:['backup'],file:['size','index','meta','part','result','tx']};
 const stop=code=>{throw new Error(code)};
 const ensure=(ok,code)=>{if(!ok)stop(code)};
 function view(v){ensure(v&&v.buffer&&Number.isInteger(v.byteLength),'DATA');return new DataView(v.buffer,v.byteOffset,v.byteLength)}
 function bytes(v){const d=view(v);return new Uint8Array(d.buffer,d.byteOffset,d.byteLength)}
 // Device Information uses strings, including the official product number
 // https://fujifilm-dsc.com/en/manual/x-t4/technical_notes/spec/index.html
 function infoText(value,field){
  const data=bytes(value);
  ensure(data.length<=128,field+'_FORMAT');
  let text;
  try{
   const encoding=data[0]===0xff&&data[1]===0xfe?'utf-16le':
      data[0]===0xfe&&data[1]===0xff?'utf-16be':'utf-8';
   text=new TextDecoder(encoding,{fatal:true}).decode(data).replace(/[\0\s]+$/u,'').trim().toUpperCase()
  }catch{stop(field+'_FORMAT')}
  ensure(text.length>0,field+'_EMPTY');
  ensure(/^[\x20-\x7e]+$/.test(text),field+'_FORMAT');
  return text
 }
 const uuid=v=>{const id=String(v).toLowerCase();return /^[a-f0-9]{4}$/.test(id)?'0000'+id+'-0000-1000-8000-00805f9b34fb':id};
 class Parts{
  constructor(){this.data=new Uint8Array(65536);this.pos=0;this.n=0;this.sum=0;this.eof=false}
  add(input){
   const v=view(input);ensure(!this.eof&&v.byteLength>=6,'FRAME');
   const seq=v.getUint16(0,true),len=v.getUint32(2,true),final=seq===65535;
   // The GATT value can include padding. Only the declared payload counts.
   // Six header bytes, at most 242 bytes of data in a 248-byte value.
   ensure(v.byteLength<=248,'FRAME_SIZE');
   ensure(len>0&&len<=242,'PAYLOAD_SIZE');
   ensure(len<=v.byteLength-6,'SHORT_FRAME');
   ensure(this.n<600&&(final||seq===this.n),'ORDER');
   ensure(!final||len>=2,'TRAILER');
   const body=bytes(v).subarray(6,6+len-(final?2:0));
   ensure(this.pos+body.length<=this.data.length,'LIMIT');
   this.data.set(body,this.pos);this.pos+=body.length;
   for(const x of body)this.sum=(this.sum+x)&65535;
   if(final){
    ensure(v.getUint16(6+len-2,true)===this.sum,'CHECKSUM');
    this.eof=true
   }
   this.n++
  }
  async finish(info){
   const m=view(info);ensure(this.eof&&this.pos>0&&m.byteLength>=44,'END');
   const reported=m.getUint32(40,true);
   ensure(reported===this.pos||reported===XT4.layout.size,'META_SIZE');
   const wire=this.data.slice(0,this.pos);
   let out=wire;
   if(wire[0]!==70){
    ensure((wire[0]&15)===8&&((wire[0]<<8)+wire[1])%31===0,'ZLIB');
    ensure(typeof DecompressionStream==='function','NO_INFLATE');
    const reader=new Blob([wire]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    let pos=0;out=new Uint8Array(XT4.layout.size);
    try{while(true){
     const {value,done}=await reader.read();if(done)break;
     ensure(pos+value.length<=out.length,'EXPANDED');out.set(value,pos);pos+=value.length
    }}finally{await reader.cancel().catch(()=>{})}
    ensure(pos===out.length,'EXPANDED')
   }
   XT4.header(out);return out
  }
 }
 function* frames(packed){
  const size=packed.length,tail=size%120;
  ensure(size>120&&size<=65535&&tail>=1&&tail<=118,'PACK_SIZE');
  const sum=packed.reduce((n,x)=>n+x,0)&65535;
  for(let i=0;i<size;i+=120){
   const bytes=packed.subarray(i,Math.min(size,i+120)),end=i+bytes.length===size;
   const frame=new Uint8Array(6+bytes.length+(end?2:0)),v=new DataView(frame.buffer);
   v.setUint16(0,end?65535:i/120,true);v.setUint32(2,frame.length-6,true);
   frame.set(bytes,6);if(end)v.setUint16(frame.length-2,sum,true);
   yield {frame,end,index:1+i/120}
  }
 }
 // Use the actual transmit framer and the independent download parser before BLE.
 function checkFrames(packed){
  const rx=new Parts();
  try{
   for(const {frame} of frames(packed)){
    try{rx.add(frame)}finally{frame.fill(0)}
   }
   ensure(rx.eof&&rx.pos===packed.length&&packed.every((v,i)=>v===rx.data[i]),'PACK_CHECK');
   return rx.n
  }finally{rx.data.fill(0)}
 }
 class Channel {
  constructor(signal){this.signal=signal;this.values=[];this.receive=null}
  push(n){
   if(this.receive)this.receive(n);
   else{if(this.values.length>=5)stop('EVENT_FLOOD');this.values.push(n)}
  }
  next(ms){
   if(this.signal.aborted)stop('STOP');
   if(this.values.length)return Promise.resolve(this.values.shift());
   return new Promise((resolve,reject)=>{
    const finish=(v,error)=>{clearTimeout(t);this.receive=null;this.signal.removeEventListener('abort',abort);if(error)reject(Error(error));else resolve(v)};
    const abort=()=>finish(null,'STOP');
    const t=setTimeout(()=>finish(null,'TX_TIMEOUT'),ms);
    this.receive=v=>finish(v);this.signal.addEventListener('abort',abort,{once:true})
   })
  }
 }
 const allowedWrites={register:v=>v.length===4,client:v=>v.join()==='75,105,110,111',backup:v=>v.join()==='1,0',size:v=>v.join()==='120,0,0,0',index:v=>v.join()==='0,0,0,0',result:v=>v.join()==='3,0'||v.join()==='0,0'};
 class Reader{
  constructor(report){
   this.report=report;this.control=new AbortController();this.signal=this.control.signal;
   this.subs=[];this.ch={};this.tx=new Channel(this.signal);this.active=false;this.asked=false;this.stage='START'
  }
  halt(reason='STOP'){
   if(this.signal.aborted)return;
   this.failure=reason;this.control.abort();this.dispose()
  }
  dispose(){
   for(const [o,evt,fn] of this.subs.splice(0))o.removeEventListener(evt,fn);
   try{if(this.connecting)this.device?.gatt?.disconnect()}catch{}
   this.connecting=false
  }
  listen(o,evt,fn){o.addEventListener(evt,fn);this.subs.push([o,evt,fn])}
  check(){if(this.signal.aborted)stop(this.failure||'STOP')}
  phase(k,n){this.check();this.stage=k;this.report(k,n)}
  async limited(op,ms=10000){
   this.check();let timer,abort;
   const expires=new Promise((_,reject)=>{
    abort=()=>reject(Error(this.failure||'STOP'));
    this.signal.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>this.halt('TIMEOUT'),ms)
   });
   try{const v=await Promise.race([expires,Promise.resolve().then(()=>{this.check();return op()})]);this.check();return v}
   finally{clearTimeout(timer);this.signal.removeEventListener('abort',abort)}
  }
  async delay(ms){await this.limited(()=>new Promise(resolve=>setTimeout(resolve,ms)),ms+3500)}
  async discover(d){
   this.phase('CONNECT');this.device=d;
   this.listen(d,'gattserverdisconnected',()=>this.halt('LINK_LOST'));
   this.connecting=true;
   const g=await this.limited(async()=>{const link=await d.gatt.connect();if(this.signal.aborted){try{link.disconnect()}catch{}stop('STOP')}return link},16000);
   const available=await this.limited(()=>g.getPrimaryServices());
   for(const [svc,keys] of Object.entries(group)){
    const service=available.find(x=>uuid(x.uuid)===IDs[svc]);ensure(service,'NO_SERVICE');
    const chars=await this.limited(()=>service.getCharacteristics());
    for(const optional of ['restoreRequest','restoreState']){
     if((svc==='state'&&optional==='restoreState')||(svc==='commands'&&optional==='restoreRequest'))
      this.ch[optional]=chars.find(x=>uuid(x.uuid)===IDs[optional])
    }
    for(const key of keys){
     const c=chars.find(x=>uuid(x.uuid)===IDs[key]);ensure(c,'NO_INTERFACE');
     const p=c.properties;ensure(p,'NO_PROPERTIES');
     if(['model','firmware','ready','part','meta'].includes(key))ensure(p.read,'NO_READ');
     if(key==='tx'||key==='ready'||initialization.includes(key))ensure(p.notify||p.indicate,'NO_NOTIFY');
     if(Object.hasOwn(allowedWrites,key))ensure(p.write&&(c.writeValueWithResponse||c.writeValue),'NO_ACK');
     this.ch[key]=c
    }
   }
   this.phase('CHECK_MODEL');
   const model=infoText(await this.read('model'),'MODEL');
   ensure(/^(?:FUJIFILM[ _-]+)?(?:X[- ]?T4|FF190005)$/.test(model),
    /^FF[0-9]{6}$/.test(model)?'MODEL_PRODUCT':'MODEL');
   this.phase('CHECK_FW');
   const fw=infoText(await this.read('firmware'),'FW');
   ensure(/^(?:(?:V|VER\.?) *)?0?2\.12$/.test(fw),'FIRMWARE')
  }
  async read(k){const c=this.ch[k];ensure(c&&uuid(c.uuid)===IDs[k],'INTERFACE');return this.limited(()=>c.readValue())}
  async write(k,value){
   const c=this.ch[k],v=Uint8Array.from(value);ensure(Object.hasOwn(allowedWrites,k)&&allowedWrites[k](v)&&c&&uuid(c.uuid)===IDs[k],'WRITE_BLOCKED');
   if(k==='backup'){ensure(!this.asked,'NO_REPEAT');this.asked=true}
   try{await this.limited(()=>c.writeValueWithResponse?c.writeValueWithResponse(v):c.writeValue(v))}
   finally{if(k==='register')v.fill(0)}
  }
  async subscribe(k,fn){
   const c=this.ch[k];this.listen(c,'characteristicvaluechanged',e=>{
    if(this.signal.aborted||e.target!==c)return;
    try{fn(view(e.target.value))}catch{this.halt('BAD_NOTICE')}
   });
   await this.limited(()=>c.startNotifications())
  }
  async prepareConnection(){
   // X-T4 notification sequence. Do not reply with phone time or location.
   // See https://github.com/gkoh/furble/blob/master/lib/furble/FujifilmBasic.cpp
   for(const k of initialization){
    this.phase('LINK_'+k.replace('Request','').replace('State','').toUpperCase());
    await this.subscribe(k,()=>{})
   }
  }
  canSend(){
   const state=this.ch.restoreState;
   return !!(state?.properties?.indicate&&state.properties.read&&
    ['restoreRequest','part','meta','result','index','size'].every(k=>{
     const c=this.ch[k];return c?.properties?.write&&uuid(c.uuid)===IDs[k]&&!!(c.writeValueWithResponse||c.writeValue)
    }))
  }
  async uploadTrial(packed){
   ensure(this.canSend()&&this.connected&&!this.active&&this.sending,'NO_SEND');
   const size=packed.length;checkFrames(packed);
   const requireLink=()=>{this.check();ensure(this.connected&&!document.hidden,'LINK_LOST')};
   const send=async(k,value)=>{
    requireLink();const c=this.ch[k];
    ensure(uuid(c.uuid)===IDs[k]&&c.properties.write,'NO_SEND');
    const data=Uint8Array.from(value);
    try{await this.limited(()=>c.writeValueWithResponse?c.writeValueWithResponse(data):c.writeValue(data))}
    finally{data.fill(0)}
   };
   // A Bluefy read can also dispatch a value event. Install the gate only
   // for this request. A stale 1 is never proof that our request was accepted.
   const state=(v,where)=>{
    ensure(v.byteLength===2,'RESTORE_'+where+'_FORMAT');
    const n=v.getUint16(0,true);ensure(n===0||n===1,'RESTORE_'+where+'_VALUE');
    return n
   };
   if(!this.restoreSubscribed){
    await this.subscribe('restoreState',v=>this.restoreWait?.(v));this.restoreSubscribed=true
   }
   this.phase('PREPARE_SEND');
   await this.delay(10000);requireLink();
   this.phase('RESTORE_PRECHECK');
   const poll=async where=>{
    requireLink();const r=view(await this.read('restoreState'));requireLink();
    return state(r,where)
   };
   if(await poll('PRE')===1){
    this.phase('RESTORE_SETTLE');
    await this.delay(1800);
    ensure(await poll('PRE')===0,'RESTORE_STALE')
   }
   this.tx=new Channel(this.signal);
   const expect=async wanted=>{
    const n=await this.tx.next(10000);requireLink();
    ensure(n===wanted,'ACK_'+wanted)
   };
   let requested=false,commit=false;
   try{
    let latest=0,notices=0,problem=null,wake=null;
    this.phase('RESTORE_ASK');
    this.restoreWait=v=>{
     try{latest=state(v,'NOTICE');notices++}catch(e){problem=e}
     if(latest===1||problem)wake?.()
    };
    requested=true;
    await send('restoreRequest',[1,0]);
    requireLink();
    const wait=ms=>new Promise(resolve=>{
     const finish=()=>{clearTimeout(timer);wake=null;this.signal.removeEventListener('abort',finish);resolve()};
     const timer=setTimeout(finish,ms);wake=finish;
     this.signal.addEventListener('abort',finish,{once:true})
    });
    // Busy is a transient state. Only read back the status, never replay
    // the request, metadata or file. A busy event supersedes earlier readiness.
    let readySource='NOTICE';
    for(const delay of [1800,3200,5500]){
     if(problem)throw problem;
     if(latest===1)break;
     this.phase(notices?'RESTORE_WAIT_BUSY':'RESTORE_WAIT');
     await wait(delay);requireLink();
     if(problem)throw problem;
     if(latest===1)break;
     this.phase('RESTORE_POLL');
     const seen=notices,now=await poll('POST');
     if(problem)throw problem;
     if(seen===notices){latest=now;readySource='POLL'}
     else readySource='NOTICE'
    }
    this.restoreWait=null;
    ensure(latest===1,notices?'RESTORE_STILL_BUSY':'RESTORE_NO_READY');
    this.phase('RESTORE_OK_'+readySource);requireLink();
    this.phase('SEND_META');
    await send('size',[120,0,0,0]);await send('index',[0,0,0,0]);
    const meta=new Uint8Array(44);
    meta.set(new TextEncoder().encode('backup.dat'));new DataView(meta.buffer).setUint32(40,size,true);
    this.active=true;
    await send('meta',meta);await expect(1);
    for(const {frame,end,index} of frames(packed)){
     this.phase('SEND_PART',index);this.partSent=true;
     try{await send('part',frame)}finally{frame.fill(0)}
     await expect(end?3:2)
    }
    requireLink();this.phase('COMMIT');commit=true;
    await send('result',[3,0]);
    // The camera may disconnect after accepting the file. Only readback confirms success.
   }catch(e){
    if(requested&&!commit&&this.connected&&!document.hidden)try{await send('result',[2,0])}catch{}
    throw e
   }finally{this.active=false;this.restoreWait=null}
  }
  async repeatRead(){
   ensure(this.subscribed&&!this.active&&this.asked,'STATE');
   this.tx=new Channel(this.signal);this.asked=false;this.notified=false;this.frameNote='';
   this.phase('REFRESH');
   return this.receive()
  }
  async receive(){
   const words=v=>{ensure(v.byteLength===2,'STATE');const n=v.getUint16(0,true);ensure(n===0||n===1,'STATE');return n};
   if(!this.subscribed){
   this.phase('SUBSCRIBE');
   await this.subscribe('tx',v=>{
    if(!this.active)return;
    ensure(v.byteLength===4||v.byteLength===2,'TX');this.tx.push(v.getUint16(0,true))
   });
   await this.subscribe('ready',v=>{const s=words(v);if(this.asked&&!this.readingState&&s===1){this.notified=true;this.readyWake?.()}});
   this.subscribed=true;
   await this.delay(3000);
   }
   const initial=words(view(await this.read('ready')));this.check();
   this.phase(initial===0?'IDLE':'PREVIOUS_READY');this.phase('REQUEST');this.notified=false;
   await this.write('backup',[1,0]);
   this.phase('REQUEST_ACK');
   // Prefer a fresh indication. Avoid repeated status reads during camera preparation.
   if(!this.notified)await new Promise((resolve,reject)=>{
    const done=()=>{clearTimeout(t);this.signal.removeEventListener('abort',cancel);this.readyWake=null;resolve()};
    const cancel=()=>{done();reject(Error(this.failure||'STOP'))};
    const t=setTimeout(done,10500);
    this.readyWake=done;this.signal.addEventListener('abort',cancel,{once:true})
   });
   this.check();
   if(!this.notified&&initial===0){
    this.phase('RECHECK');
    this.readingState=true;
    try{if(words(view(await this.read('ready')))===1)this.notified=true}finally{this.readingState=false}
   }
   ensure(this.notified,'NOT_READY');
   this.phase('RECEIVE',0);
   const frames=new Parts();
   await this.write('size',[120,0,0,0]);
   this.active=true;
   let done=false;
   try{
    await this.write('index',[0,0,0,0]);
    while(true){
     const state=await this.tx.next(15000);this.check();
     if(state===3)break;
     ensure(!frames.eof&&state===(frames.n===0?1:2),'TX_STATE');
     const part=view(await this.read('part'));
     const count=part.byteLength,declared=count>=6?part.getUint32(2,true):null;
     const shape=x=>x===null?'NA':x<=512?String(x):'LARGE';
     // Only frame counts and sizes. No camera bytes, names or identifiers.
     this.frameNote='PKT'+(frames.n+1)+' RX'+shape(count)+' LEN'+shape(declared);
     frames.add(part);if(frames.n===1||frames.n%8===0)this.phase('RECEIVE',frames.n)
    }
    this.phase('VERIFY',frames.n);
    const raw=await this.limited(async()=>frames.finish(await this.read('meta')));
    this.check();done=true;
    await this.write('result',[3,0]);return raw
   }catch(e){
    if(!done&&!this.signal.aborted)try{await this.write('result',[0,0])}catch{}
    throw e
   }finally{this.active=false;frames.data.fill(0)}
  }
 }
 return Object.freeze({Reader,Parts,checkFrames,services:Object.freeze(services),IDs})
})();
if(typeof module!=='undefined')module.exports=KinoTransport;
