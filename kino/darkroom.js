'use strict';
(() => {
const $ = id => document.getElementById(id);
const pairs = rollGuide.pairs;
const films = rollGuide.films;
const offline = !pairs.length;
let mine = [], local = offline, handles = [], revision = 0;
const positions = {local:[0,1], official:[0,2]};
const selected = () => local ? mine : pairs;
const pos = () => positions[local?'local':'official'];
const filePath = f => f.webkitRelativePath || f.name;
const shortName = film => film.replace(/^(Kodak|Fujifilm) /,'');
const exported=/^(\d{3,})_(0[1-9]|[12]\d|3[0-6])_([A-Z0-9_]{4}\d{4})$/;
function folderFilm(file){
 const parent=filePath(file).split('/').at(-2);
 const folder=/^Roll (\d+) - (.+)$/i.exec(parent||'');
 const frame=exported.exec(stem(file));
 if(!folder||!frame||folder[1]!==frame[1])return '';
 const label=folder[2].trim().toLowerCase();
 const candidates=films.filter(name=>[name,shortName(name)].some(f=>f.toLowerCase()===label));
 return candidates.length===1?candidates[0]:'';
}
const tag=item=>item.film?(item.fromFolder?'目录标注 · ':'手动标注 · ')+item.film:'未标胶卷';
function clearImages(){
 revision++;
 for(const id of ['photoA','photoB']) $(id).removeAttribute('src');
 handles.forEach(u=>URL.revokeObjectURL(u));
 handles=[];
 $('pictures').hidden=true;
}
function setSplit(value){
 const percent=Math.max(0,Math.min(100,Math.round(value)));
 $('split').value=percent;
 $('pictures').style.setProperty('--pos',percent+'%');
 $('pictures').querySelector('i').hidden=percent===0||percent===100;
}
function showPair(){
 clearImages();
 if($('pairView').hidden)return;
 const items=selected(),[i,j]=pos();
 $('viewer').hidden=items.length<2;
 if(items.length<2)return;
 const a=items[i], b=items[j];
 $('left').value=i;
 $('right').value=j;
 $('paperA').textContent=local?tag(a):a.paper;
 $('paperB').textContent=local?tag(b):b.paper;
 $('stockA').value=a.film||'';
 $('stockB').value=b.film||'';
 $('loading').textContent='载入两张成片…';
 $('loading').hidden=false;
 $('explain').textContent=local?'原文件直接显示，不自动校齐内容。':a.paper===b.paper?
  '两张都使用 '+a.paper+' 相纸。拖动分界线，观察脸颊、阴影和墙面颜色。':
  '两张相纸不同。若要减少相纸影响，可选下面的同纸组合。';
 const id=revision;
 const giveSource=item=>{
  if(!local)return item.url;
  const url=URL.createObjectURL(item.file);
  handles.push(url);
  return url;
 };
 const load=(elem,item)=>new Promise((ok,no)=>{
  const image=new Image();
  image.onload=()=>{
   if(id===revision)$(elem).src=image.src;
   ok(image);
  };
  image.onerror=no;
  image.src=giveSource(item);
 });
 Promise.all([load('photoA',a),load('photoB',b)]).then(([x,y])=>{
  if(id!==revision)return;
  $('loading').hidden=true;
  $('pictures').hidden=false;
  const first=x.naturalWidth/x.naturalHeight,second=y.naturalWidth/y.naturalHeight;
  $('frame').style.aspectRatio=String(Math.max(.7,Math.min(first,2.7)));
  if(local){
   const size=im=>im.naturalWidth+' × '+im.naturalHeight;
   $('explain').textContent='A '+size(x)+'　B '+size(y)+'。'+
    (Math.abs(first/second-1)>.01?'画幅不同，已保留整张并留边，不能逐像素对齐。':'请核对构图和曝光。相同尺寸不代表来自同一张原片。');
  }
 }).catch(()=>{
  if(id!==revision)return;
  $('loading').textContent=local?'有文件无法解码，请换一张已导出的 JPEG。':'官网图片暂时无法显示，请换一组或使用本机成片。';
 });
}
function renderPair(){
 $('official').hidden=offline;
 $('local').disabled=offline;
 $('official').setAttribute('aria-pressed',String(!local));
 $('local').setAttribute('aria-pressed',String(local));
 $('origin').hidden=$('same').hidden=$('credit').hidden=local;
 $('localBar').hidden=$('labels').hidden=!local;
 $('clearPair').hidden=!mine.length;
 $('pairNote').textContent=local&&mine.length<2?(mine.length?'已选 1 张，再加一张就可以对照。':'请选择至少两张已导出的成片。'):'';
 const items=selected();
 for(const select of [$('left'),$('right')]){
  select.replaceChildren(...items.map((item,i)=>new Option(local?(i+1)+' · '+filePath(item.file):shortName(item.film),i)));
 }
 setSplit(50);
 showPair();
}
function addPair(files,replace=false){
 if(replace)mine=[];
 const added=files.filter(f=>/\.(jpe?g|png|webp)$/i.test(f.name));
 const found=new Set(mine.map(t=>t.file));
 const old=mine.length;
 for(const f of added){
  if(!found.has(f)){
   const film=folderFilm(f);
   mine.push({file:f,film,fromFolder:!!film});found.add(f);
  }
 }
 if(old<2||replace)positions.local=[0,1];
 else if(mine.length>old)positions.local=[old,mine.length>old+1?old+1:0];
 local=true;
 renderPair();
 if(mine.length>1)$('pairNote').textContent='本机共 '+mine.length+' 张。可从 A、B 下拉框切换成片。';
 if(added.length!==files.length)$('pairNote').textContent+=' 已忽略非成片格式。';
}
for(const [slot,key] of ['left','right'].entries()){
 $(key).onchange=()=>{
  const p=pos(),n=Number($(key).value);
  if(n===p[1-slot])p[1-slot]=p[slot];
  p[slot]=n;showPair();
 };
 const side=slot?'B':'A';
 const select=$('stock'+side);
 select.replaceChildren(new Option('未标胶卷',''),...films.map(f=>new Option(f,f)));
 select.onchange=()=>{
  if(!local)return;
  const item=mine[pos()[slot]];
  item.film=select.value;item.fromFolder=false;
  $('paper'+side).textContent=tag(item);
 };
}
$('picks').onchange=e=>{addPair([...e.target.files]);e.target.value=''};
$('clearPair').onclick=()=>{mine=[];positions.local=[0,1];renderPair()};
$('swap').onclick=()=>{pos().reverse();showPair()};
$('official').onclick=()=>{local=false;renderPair()};
$('local').onclick=()=>{local=true;renderPair()};
for(const [id,paper] of [['endura','Endura Premier'],['edge','Ektacolor Edge']]){
 const options=pairs.map((r,i)=>r.paper===paper?i:-1).filter(i=>i>=0);
 $(id).hidden=options.length<2;
 $(id).onclick=()=>{positions.official=options.slice(0,2);setSplit(50);showPair()};
}
$('split').oninput=e=>setSplit(+e.target.value);
for(const [id,n] of [['onlyA',100],['middle',50],['onlyB',0]])$(id).onclick=()=>setSplit(n);
function move(e){
 const box=$('frame').getBoundingClientRect();
 setSplit(100*(e.clientX-box.left)/box.width);
}
$('frame').onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||$('pictures').hidden)return;
 $('frame').setPointerCapture(e.pointerId);move(e);
};
$('frame').onpointermove=e=>{if($('frame').hasPointerCapture(e.pointerId))move(e)};


// Read bounded JPEG headers, never CR2 contents, and never use dates or shooting order as proof of a match.
function findSize(bytes){
 if(bytes[0]!==255||bytes[1]!==216)return null;
 let p=2;
 while(p+4<bytes.length){
  if(bytes[p++]!==255)return null;
  while(bytes[p]===255)p++;
  const tag=bytes[p++];
  if(tag===0xda||tag===0xd9)return null;
  if(tag===1||(tag>=0xd0&&tag<=0xd8))continue;
  const length=bytes[p]*256+bytes[p+1];
  if(length<2||p+length>bytes.length)return null;
  if(tag>=0xc0&&tag<=0xcf&&![0xc4,0xc8,0xcc].includes(tag)&&length>=8){
   const h=bytes[p+3]*256+bytes[p+4],w=bytes[p+5]*256+bytes[p+6];
   return w&&h?[w,h]:null;
  }
  p+=length;
 }
 return null;
}
async function examine(file){
 try{
  if(!file.size)return {issue:'空文件'};
  let size=null;
  for(const n of [65536,1048576]){
   size=findSize(new Uint8Array(await file.slice(0,n).arrayBuffer()));
   if(size||file.size<=n)break;
  }
  if(!size)return {issue:'未识别 JPEG 尺寸或文件头异常'};
  const tail=new Uint8Array(await file.slice(-2).arrayBuffer());
  return {size:size.join(' × '),issue:tail[0]===255&&tail[1]===217?'':'文件尾异常，可能截断或含附加数据'};
 }catch{return {issue:'读取失败，请检查文件是否仍可访问'}}
}

let raws=[], jpgs=[], results=[], scans=0, maxRows=50;
const summary=new WeakMap();
const stem=f=>f.name.replace(/\.[^.]*$/,'').normalize('NFC').toUpperCase();
const isIndex=f=>/^INDEX(?:[ _.-]?\d+)?$/i.test(stem(f));
const inCameraFolder=f=>/(^|\/)DCIM\//i.test(filePath(f));
const validJpeg=f=>!isIndex(f)&&!inCameraFolder(f)&&summary.has(f)&&!summary.get(f).issue;
const labels={match:'同名候选',orphan:'原片未配',warn:'需复核',output:'仅成片',index:'印样',camera:'DCIM 内 JPEG'};
function collect(){
 const grouped=new Map(), mixed=[];
 function entry(name){
  if(!grouped.has(name))grouped.set(name,{src:[],out:[]});
  return grouped.get(name);
 }
 for(const f of raws)entry(stem(f)).src.push(f);
 for(const f of jpgs){
  if(isIndex(f)||inCameraFolder(f)){
   const state=isIndex(f)?'index':'camera';
   mixed.push({state,name:stem(f),src:[],out:[f],why:'不参与成片配对'});
  }else{
   const full=stem(f);
   const roll=exported.exec(full);
   // Normal Companion export names include the roll and frame before the Canon file stem.
   const exact=grouped.get(full)?.src.length;
   const source=roll&&grouped.get(roll[3])?.src.length;
   if(exact&&source){
    mixed.push({state:'warn',name:full,src:[],out:[f],why:'完整文件名和去卷号后各对应一份原片'});
   }else entry(source?roll[3]:full).out.push(f);
  }
 }
 const rows=[];
 for(const [name,{src,out}] of grouped){
  const reason=[];
  if(src.length>1)reason.push('原片重名');
  if(out.length>1)reason.push('同名成片多份');
  if(src.some(f=>!f.size))reason.push('原片大小为零');
  for(const f of out){
   const info=summary.get(f);
   if(info?.issue)reason.push(info.issue);
  }
  const state=reason.length?'warn':!src.length?'output':!out.length?'orphan':'match';
  const why=state==='match'&&stem(out[0])!==name?'按 Companion 卷号与帧号识别 · '+name:[...new Set(reason)].join(' · ');
  rows.push({name,state,src,out,why});
 }
 const rank={warn:0,orphan:1,output:2,match:3};
 rows.sort((a,b)=>rank[a.state]-rank[b.state]||a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
 return rows.concat(mixed);
}
const describe=f=>filePath(f)+(summary.get(f)?.size?' · '+summary.get(f).size:'');
function listRecords(){
 const filter=$('filter').value;
 const rows=filter==='all'?results:results.filter(r=>r.state===filter);
 const box=$('records');
 box.replaceChildren();
 if(!rows.length)box.textContent='此分类下没有记录。';
 for(const r of rows.slice(0,maxRows)){
  const row=document.createElement('div'), badge=document.createElement('b');
  row.className='record';row.dataset.state=r.state;
  badge.textContent=labels[r.state]+'　';
  row.append(badge,document.createTextNode(r.why||r.name));
  for(const file of [...r.src,...r.out]){
   const line=document.createElement('small');
   line.textContent=describe(file);row.append(line);
  }
  box.append(row);
 }
 $('more').hidden=rows.length<=maxRows;
}
function report(){
 results=collect();
 const count=state=>results.filter(r=>r.state===state).length;
 $('paired').textContent=count('match');
 $('unpaired').textContent=count('orphan');
 $('review').textContent=count('warn');
 $('extra').textContent='仅成片 '+count('output')+' 组 · 印样 '+count('index')+' 份 · 排除 DCIM 内 JPEG '+count('camera')+' 张。'+
  (!raws.length?'没有选择原片，无法判断是否漏冲。':!jpgs.length?'请选择对应的冲洗成片。':'重名及异常单列，不计入同名候选。');
 $('use').disabled=jpgs.filter(validJpeg).length<2;
 $('results').hidden=!results.length;
 $('filter').value='all';
 maxRows=50;listRecords();
}
async function scan(){
 const gen=++scans;
 results=[];
 $('results').hidden=true;
 $('clearRoll').hidden=!(raws.length||jpgs.length);
 const jobs=jpgs.filter(f=>!summary.has(f)&&!isIndex(f)&&!inCameraFolder(f));
 let current=0,done=0;
 async function run(){
  while(current<jobs.length&&gen===scans){
   const file=jobs[current++];
   const info=await examine(file);
   if(gen!==scans)return;
   summary.set(file,info);
   if(++done%20===0)$('status').textContent='读取 JPEG 尺寸 '+done+' / '+jobs.length;
  }
 }
 $('status').textContent=jobs.length?'正在检查 '+jobs.length+' 张成片…':'';
 await Promise.all([run(),run(),run()]);
 if(gen!==scans)return;
 $('status').textContent='';
 report();
}
function pick(type,files){
 if(!files.length)return;
 const raw=type==='raw';
 const filtered=files.filter(f=>!f.name.startsWith('._')&&(raw?/\.cr2$/i:/\.jpe?g$/i).test(f.name));
 if(raw)raws=filtered;else jpgs=filtered;
 $(type+'Count').textContent='选中 '+filtered.length+' 个 '+(raw?'CR2':'JPEG')+' 文件。'+(filtered.length<files.length?'已忽略 '+(files.length-filtered.length)+' 个其他文件。':'');
 scan();
}
for(const type of ['raw','jpg']){
 for(const mode of ['Files','Folder']){
  const field=$(type+mode);
  if(mode==='Folder'&&!('webkitdirectory' in field))field.parentElement.hidden=true;
  field.onchange=e=>{pick(type,[...e.target.files]);e.target.value=''};
 }
}
$('more').onclick=()=>{maxRows+=50;listRecords()};
$('filter').onchange=()=>{maxRows=50;listRecords()};
$('clearRoll').onclick=()=>{
 raws=[];jpgs=[];scans++;results=[];
 $('status').textContent='';
 $('records').replaceChildren();
 $('rawCount').textContent='可选。只读文件名和大小。';
 $('jpgCount').textContent='选 Companion 导出目录或 RITUAL 卷目录。';
 $('results').hidden=$('clearRoll').hidden=true;
};
$('use').onclick=()=>{
 const list=jpgs.filter(validJpeg);
 if(list.length<2)return;
 addPair(list,true);
 location.hash='pair';
};
function csvCell(v){
 const s=String(v);
 return '"'+(/^[\s\uFEFF]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
}
$('save').onclick=()=>{
 const records=[['状态','文件主名','类型','选择内路径','字节','像素宽 × 高','胶卷（仅按目录）','备注']];
 for(const r of results){
  for(const file of [...r.src,...r.out]){
   records.push([labels[r.state],r.name,r.src.includes(file)?'CR2':'JPEG',filePath(file),file.size,summary.get(file)?.size||'',r.out.includes(file)?folderFilm(file):'',r.why]);
  }
 }
 const blob=new Blob(['\uFEFF'+records.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const link=document.createElement('a');
 link.href=URL.createObjectURL(blob);
 link.download='Kino-5D3-冲洗核对.csv';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
function route(){
 const showRoll=location.hash==='#roll'||(offline&&!location.hash);
 $('rollView').hidden=!showRoll;
 $('pairView').hidden=showRoll;
 for(const link of document.querySelectorAll('nav a')){
  if(link.hash===(showRoll?'#roll':'#pair'))link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
 if(showRoll)clearImages();else renderPair();
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
route();
})();
