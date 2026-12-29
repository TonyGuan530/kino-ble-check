'use strict';
// This X-T4-only worker stores 13 immutable, versioned application resources.
// Never cache application requests or camera data. Keep the previous build intact on failure.
const entries={"index.html?v=14":"7f1aae5d477e3dfba635fd8697affbb66a8ca9f6b42ef543d734855a44fd28fe","library.css?v=14":"f501e983b6acc831b2eb04b361db074631a8c3c94302328e4f2e9215ed89f9e8","unlock.js?v=14":"c69ee36469bac987c3b80a12315ac75b932c9a5e16a7c1485dc638a8cba14415","catalog.js?v=14":"20cc79ba9c80c6d18ad46e5dd8476ba27b2333ddbade89c9d12446beec41327a","xt4.js?v=14":"ba29f11490580d79ed9488a273322727feb384b8ccef43189b67222e0ff730fe","transfer.js?v=14":"b6b4f264870536a4c4e606f4fcc19c40f61b4a68df7a4ea4b8c6295c44d3c6fb","local.js?v=14":"bc6bd5b0dfef461e2f3ca2e2ce0dd8a1dce08e63ba1363908016a1e0c883f5ed","session.js?v=14":"1b578ea232345c93a70f2fe249f10c38799680e273584b18df1fe2e0aae48e91","plan.js?v=14":"c42be6826db3b225f9f7b270f30862363f662d4a1892cef3157a8ba82e9412c3","library.js?v=14":"d7756796f860fa83cfbcc83acd8c01a51626d22c2b9ad30a4848ae3cc5bf6b67","mine.js?v=14":"a4abb24f8e47417b49c4379f93c39f66cf2a0e74de4daef4fa03b3a2344cdbe7","mobile.js?v=14":"1a2b1c38c4b09174d104c9f8fa215581d967be2c70338106b819969a2dcedfbe","learn.js?v=14":"426bfe267d5ac9e4719d6c53aac819639c682089a753d1dfab9d1b4d9d9e0aaa"};
const build='7a06b0087bfe89aa',dbName='kino.xt4.offline.14';
const route=new URL('./index.html?offline=14',self.location.href).href;
const resolve=path=>new URL(path,self.location.href).href;
const allow=new Map(Object.keys(entries).map(path=>[resolve(path),path]));
async function access(mode,action){
 const db=await new Promise((ok,no)=>{
  const r=indexedDB.open(dbName,1);
  r.onupgradeneeded=()=>r.result.createObjectStore('assets');
  r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(Error('database'))
 });
 try{return await new Promise((ok,no)=>{
  const tx=db.transaction('assets',mode);
  tx.onabort=tx.onerror=()=>no(Error('storage'));
  const result=action(tx.objectStore('assets'));
  tx.oncomplete=()=>ok(result?.result)
 })}finally{db.close()}
}
async function intact(data,key){
 if(!data)return false;
 const digest=await crypto.subtle.digest('SHA-256',data);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===entries[key]
}
const load=key=>access('readonly',s=>s.get(build+'/'+key));
async function verified(){
 for(const key of allow.values())if(!await intact(await load(key),key))return false;
 return true
}
async function save(){
 if(await verified())return;
 const files=[];
 for(const [url,key] of allow){
  const response=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',mode:'same-origin'});
  if(!response.ok||response.redirected)throw Error('network');
  const data=await response.arrayBuffer();
  if(!await intact(data,key))throw Error('version');
  files.push([build+'/'+key,data])
 }
 await access('readwrite',s=>{for(const [id,data] of files)s.put(data,id)});
 if(!await verified())throw Error('partial')
}
self.addEventListener('install',e=>e.waitUntil(save().then(()=>self.skipWaiting())));
self.addEventListener('message',e=>{
 if(!e.ports[0]||!['status14','prepare14','erase14'].includes(e.data))return;
 const source=new URL(e.source.url);
 if(source.origin!==self.location.origin||![resolve('./'),resolve('./index.html')].includes(source.origin+source.pathname))return;
 e.waitUntil((async()=>{
  let ok=false;
  try{
   if(e.data==='erase14'){await access('readwrite',s=>s.clear());ok=true}
   else{
    if(e.data==='prepare14')await save();
    ok=await verified()
   }
  }catch{}
  e.ports[0].postMessage({ok,version:14})
 })())
});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const url=e.request.url===route?resolve('index.html?v=14'):e.request.url;
 const key=allow.get(url);
 if(!key)return;
 e.respondWith((async()=>{
  try{
   const data=await load(key);
   if(await intact(data,key)){
    const type=key.startsWith('index.html')?'text/html':key.startsWith('library.css')?'text/css':'text/javascript';
    return new Response(data,{headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
   }
  }catch{}
  return fetch(e.request)
 })())
});
