'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const key of Object.keys(photos)){
 try{const bin=atob(photos[key].split(',')[1]),arr=new Uint8Array(bin.length);for(let j=0;j<arr.length;j++)arr[j]=bin.charCodeAt(j);photos[key]=URL.createObjectURL(new Blob([arr],{type:'image/jpeg'}))}catch{}
}
const films=['','PROVIA','Velvia','ASTIA','PRO Neg. Hi','PRO Neg. Std','Monochrome','Mono + Ye','Mono + R','Mono + G','Sepia','CLASSIC CHROME','ACROS','ACROS + Ye','ACROS + R','ACROS + G','ETERNA','Classic Neg.','ETERNA Bleach Bypass'];
const cats=['全部','鲜彩','人像','街拍','风光','日常','夜景','动作','黑白','我的','收藏'];
const english=['All','Vivid','Portrait','Street','Landscape','Daily','Night','Action','B&W'];
let snap=null,queue=Array(7).fill(-1),chosen=-1,category=0,starred=false,photo='',busy=false,drag=null,ignoreUntil=0,toastTime,waiting=false;
let favorites=new Set(),past=[],future=[];
function checkpoint(){past.push(queue.slice());past=past.slice(-30);future=[]}
function rewind(from,to){
 if(busy||!from.length)return;
 to.push(queue.slice());queue=from.pop();chosen=-1;save();drawGrid();drawSlots();
 toast(from===past?'已撤销草稿操作':'已重做草稿操作')
}
$('undo').onclick=()=>rewind(past,future);
$('redo').onclick=()=>rewind(future,past);
const storeKey='kino-ble-draft-v3';
function valid(q){return Array.isArray(q)&&q.length===7&&q.every((v,i)=>Number.isInteger(v)&&v>=-1&&(v<(i===6?48:47)||v>4294967295&&Number.isSafeInteger(v)))}
try{const v=JSON.parse(localStorage.getItem(storeKey)||'{}');if(valid(v.queue)){queue=v.queue;past=(v.past||[]).filter(valid).slice(-30);future=(v.future||[]).filter(valid).slice(-30)}if(Array.isArray(v.favorites))favorites=new Set(v.favorites)}catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify({queue,past,future,favorites:[...favorites]}))}catch{}}
function toast(t){clearTimeout(toastTime);$('toast').textContent=t;$('toast').hidden=false;toastTime=setTimeout(()=>$('toast').hidden=true,3000)}
function modal(html){clearTimeout(toastTime);$("toast").hidden=true;$('detail').innerHTML=html;if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0}
function close(){if(!busy)$('sheet').close()}
$('sheet').oncancel=e=>{if(busy)e.preventDefault()};$('x').onclick=close;
function msg(t,more=''){modal('<div class="pad"><h2>'+esc(t)+'</h2><p>'+esc(more)+'</p></div>')}
function film(x){return films[x.r.Settings.film]}
function title(x){return x.private?x.r.Name:x.r.Name.replace(/^C[1-7] · /,'')}
function src(x){return photo||photos[x.img]}
function effect(x){
 let s=x.r.Settings,f=s.film;
 if(f===10)return 'grayscale(1) sepia(.72)';
 if([6,7,8,9,12,13,14,15].includes(f))return 'grayscale(1) contrast('+(1.05+s.lo/200+(f===14?.12:0))+')';
 return 'sepia('+Math.min(.26,Math.max(0,(s.red-s.blue)*.025))+') saturate('+Math.max(.55,([11,16,18].includes(f)?.8:f===2?1.3:1)+s.color/140)+') contrast('+(1+s.lo/240+(f===17?.09:0))+') brightness('+(1-s.hi/400)+')'
}
const paths={
 search:'M20.5 20.5 16 16 M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0',
 settings:'M3 6h4m4 0h10M3 18h10m4 0h4M9 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4m6 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4M3 12h18',
 close:'M5 5l14 14M5 19 19 5',undo:'M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v2',redo:'M15 5l6 6-6 6m5-6H10a6 6 0 0 0-6 6v2',
 plus:'M12 5v14M5 12h14',check:'m4 12 5 5L20 6',
 next:'M5 12h14m-6-6 6 6-6 6',right:'m9 5 7 7-7 7',
 refresh:'M20 9a8 8 0 1 0-1 8m1-14v6h-6',
 heart:'M12 21 4 13C-2 6 6 0 12 6c6-6 14 0 8 7Z',
 photo:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 17l5-5 4 4 3-3 6 6M16 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3',
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0'
};
function icon(name){return '<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let mine=[],feature=0,loadError=false;
catalog.forEach((x,i)=>{x.id=i;x.partial=i===47});
Object.assign(catalog[47],{en:'Vivid daylight',cat:'鲜彩'});catalog[47].r.Name='晴天鲜彩';
const allLooks=()=>[...mine,...catalog];
const matches=n=>Studio.match(snap?.Recipes[n],allLooks());
const isNew=i=>Number.isSafeInteger(i)&&i>4294967295;
const matchText=m=>!m?'待核对':!m.delta.length?(m.same?'参数一致':'同配方，名称不同'):m.same?'微调 '+m.delta.length+' 项':'相差 '+m.delta.length+' 项';
function refreshMine(){
 for(const x of mine)catalog[x.id]=x;
 drawGrid();drawSlots()
}
async function loadMine(){
 try{
  mine=(await KinoLocal.loadLooks()).filter(x=>x?.private&&isNew(x.id)&&x.r?.Settings).sort((a,b)=>b.id-a.id);
  for(const x of mine)catalog[x.id]=x;
  const clean=q=>q.map(i=>isNew(i)&&!catalog[i]?-1:i);
  queue=clean(queue);past=past.map(clean);future=future.map(clean)
 }catch{loadError=true}
 refreshMine()
}
function picture(x){
 if(!x||x.private&&!photo)return '<span class="blank">'+icon('photo')+'<span>暂无样片</span></span>';
 return '<img draggable="false" loading="lazy" alt="'+esc(x.en)+' · 色调示意" style="filter:'+effect(x)+'" src="'+src(x)+'">'
}
function displayTitle(x){return x.private?x.r.Name:title(x).split(' · ').pop()}
function featureView(){
 const set=[3,13,30,6,34],x=catalog[set[feature]];
 $('feature').innerHTML='<button class="featureShot" data-hero="'+x.id+'">'+picture(x)+'<span class="overlay"></span><span class="overline">KINO SELECT　/　0'+(feature+1)+'　色调示意</span><span class="caption"><b>'+esc(displayTitle(x))+'</b><span>'+esc(x.en)+'　·　'+esc(film(x))+'</span></span></button><button id="nextShot" aria-label="下一张推荐">'+icon('next')+'</button>';
 $('feature').querySelector('.featureShot').onclick=()=>detail(x.id);
 $('nextShot').onclick=()=>{feature=(feature+1)%set.length;featureView();$('nextShot').focus({preventScroll:true})}
}
function drawGrid(){
 const previous=$('filters').scrollLeft;
 const tabs=[0,9,10,2,3,4,1,5,6,7,8];
 $('filters').innerHTML=tabs.map(i=>'<button data-cat="'+i+'" '+(i===10?'id="star"':'')+' aria-pressed="'+(i===category)+'" class="'+(i===category?'on':'')+'">'+(i===10?icon('heart'):'')+cats[i]+'</button>').join('');
 $('filters').scrollLeft=previous;
 const q=$('query').value.toLowerCase().trim().split(/\s+/);
 let html='',count=0;
 $('feature').hidden=!!category||!$('find').hidden||!!photo;
 const order=[...mine.map(x=>x.id),0,1,2,3,4,5,6,...Array.from({length:40},(_,i)=>i+7),47];
 for(const i of order){
  const x=catalog[i];if(category===10?!favorites.has(i):category===9?!x.private:category===1?i!==47:category&&x.cat!==cats[category])continue;
  const text=[x.r.Name,x.r.CameraName,x.r.Note,x.en,x.tip,x.src,film(x),x.cat,english[cats.indexOf(x.cat)]].join(' ').toLowerCase();
  if(!q.every(w=>text.includes(w)))continue;
  count++;
  html+='<article class="card '+(chosen===i?'chosen':'')+'" data-id="'+i+'"><button class="image" data-open="'+i+'" aria-label="查看 '+esc(displayTitle(x))+'">'+picture(x)+'</button><button aria-label="收藏 '+esc(displayTitle(x))+'" aria-pressed="'+favorites.has(i)+'" data-star="'+i+'" class="heart '+(favorites.has(i)?'on':'')+'">'+icon('heart')+'</button>'+
  '<div class="meta"><button class="open" data-open="'+i+'"><b>'+esc(displayTitle(x))+'</b><small>'+esc(x.en)+'</small></button><div class="row"><span>'+esc(film(x))+'</span><button class="choose" data-select="'+i+'" aria-label="选择或拖动 '+esc(displayTitle(x))+'" aria-pressed="'+(chosen===i)+'">'+icon(chosen===i?'check':'plus')+'</button></div></div></article>'
 }
 $('grid').innerHTML=html||'<div class="zero">'+(q[0]?'没有符合条件的配方':category===9?(loadError?'无法打开本机配方，请检查浏览器存储。':'点下方 C1–C7 查看机身配方，再点「另存为我的配方」。'):category===10?'点照片右上角的心形收藏配方。':'暂无配方')+'</div>';
 $('count').textContent=count;
 $('loadphoto').hidden=category===9&&!photo;
 $('loadphoto').innerHTML=icon('photo')+(photo?'恢复示意图':'换图预览');
}
function pending(){return queue.map((v,i)=>v>=0?i+1:0).filter(Boolean)}
function drawSlots(){
 let variations=0;
 $('slots').innerHTML=queue.map((v,i)=>{
  const n=i+1,r=snap?.Recipes?.[n],x=catalog[v],draft=v>=0&&x,m=matches(n);
  const changed=r&&(!m||m.delta.length>0);if(changed)variations++;
  const name=draft?displayTitle(x):r?(r.Empty?'空档':m&&!m.delta.length?displayTitle(m.x):r.CameraName||films[r.Settings.film]):'未读取';
  return '<button data-slot="'+n+'" aria-label="C'+n+' '+esc(name)+' '+(draft?'待同步':r?matchText(m):'')+'" class="slot '+(draft?'pending':changed?'tuned':'')+'"><strong>C'+n+(draft?'•':changed?'*':'')+'</strong>'+(draft?picture(x):slotLabel(r))+'<span class="slotText"><b>'+esc(name)+'</b><small>'+esc(draft?'待同步':r?matchText(m):'')+'</small></span></button>'
 }).join('');
 const a=pending().length,linked=!!live?.connected;
 $('enter').classList.toggle('linked',linked);
 $('enter').querySelector('small').textContent=busy?'连接中':linked?'已连接':paired?'重连':'连接';
 $('state').textContent=destination?'取消选择 C'+destination:chosen>=0?'选择目标档位':a?'待同步 '+a+' 档 · 查看机身':snap?(linked&&source==='蓝牙读回'?'机身七档':'上次读回')+' · '+(variations?variations+' 档有差异':'全部匹配'):'我的档位  C1–C7';
 $('reread').hidden=!linked&&!paired;
 $('reread').innerHTML=icon('refresh')+(linked?'刷新':paired?'重新连接':'连接相机');
 for(const k of ['enter','connect','state','reread','sync'])$(k).disabled=busy;
 $('reset').hidden=!a;$('reset').disabled=busy;
 $('undo').disabled=!past.length||busy;$('redo').disabled=!future.length||busy;
 $('sync').textContent=busy?'处理中…':a?(linked&&source==='蓝牙读回'?'查看并同步':'连接并核对')+' · '+a:linked?'查看七档':paired?'连接并读取':'连接 X-T4';
}
function assign(i,n){
 if(busy||!catalog[i]||!Number.isInteger(n)||n<1||n>7)return;
 if(i===47&&n!==7){toast('晴天鲜彩仅适用于 C7');return}
 destination=0;if(queue[n-1]!==i){checkpoint();queue[n-1]=i}
 chosen=-1;save();drawSlots();drawGrid();
 if(n===7&&i===47&&snap&&pending().length===1)previewC7();
 else toast('已放入 C'+n+' · 等待同步')
}


function paramRows(s){
 const mono=[6,7,8,9,10,12,13,14,15].includes(s.film),lvl=['','关 Off','弱 Weak','强 Strong'],signed=v=>(v>0?'+':'')+v;
 let values=[['胶片模拟 · Film simulation',films[s.film]],['D 范围优先 · DR priority',({0:'关 Off',1:'弱 Weak',2:'强 Strong',32768:'自动 Auto'})[s.prio]]];
 if(!s.prio)values.push(['动态范围 · Dynamic range',s.range?'DR'+s.range:'自动 Auto']);
 values.push(['白平衡 · White balance',({2:'自动 Auto',4:'日光 Daylight',6:'白炽灯 Tungsten',32774:'阴影 Shade',32800:'白色优先 White',32801:'氛围优先 Ambience',32775:s.temp+' K'})[s.wb]||String(s.wb)]);
 if(!mono)values.push(['偏移 · WB shift','R '+signed(s.red)+' / B '+signed(s.blue)],['色彩 · Color',signed(s.color/10)],['彩色效果 · Color Chrome',lvl[s.cc]],['蓝色 · FX Blue',lvl[s.fx]]);
 else if(s.film!==10)values.push(['单色 · Monochrome','WC '+signed(s.wc/10)+' / MG '+signed(s.mg/10)]);
 if(!s.prio)values.push(['高光 · Highlights',signed(s.hi/10)],['阴影 · Shadows',signed(s.lo/10)]);
 values.push(['颗粒 · Grain',['','关 Off','弱小 Weak S','强小 Strong S','弱大 Weak L','强大 Strong L'][s.grain]],['锐度 · Sharpness',signed(s.sharp/10)],['降噪 · High ISO NR',signed(s.nr)],['清晰度 · Clarity',signed(s.clarity/10)]);
 return values.map(([a,b])=>'<div class="row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>').join('')
}
function slotStrip(x){
 return '<div class="mini">'+queue.map((_,i)=>'<button data-place="'+(i+1)+'" '+(x.partial&&i!==6?'disabled':'')+'>C'+(i+1)+'</button>').join('')+'</div><small>点选档位，确认同步后才会写入。</small>'
}
function detail(i){
 const x=catalog[i],r=x.r,parts=(r.Note||'').split('｜').map(t=>t.trim());
 const notes=x.private?'<div class="row"><span>保存自 X-T4 · C'+x.slot+'</span><span>'+new Date(i).toLocaleDateString()+'</span></div><div class="split"><button id="rename" class="sub">重命名</button><button id="removeMine" class="sub danger">删除配方</button></div>':x.partial?'<p>保留 C7 的其他设置，只切换为 Velvia 并更新英文档名。</p>':
 [['曝光 · Exposure',parts[1]],['对焦 · Focus',parts[2]],['补偿 · EV',parts[3]]].map(([k,v])=>'<div class="row"><span>'+k+'</span><b>'+esc(v)+'</b></div>').join('')+'<h3>拍摄建议</h3><p>'+esc(parts.at(-1))+'</p><p lang="en">'+esc(x.tip)+'</p>';
 modal('<div id="hero">'+picture(x)+'</div><div class="pad"><small>'+esc(film(x))+(x.private?(photo?' · 临时预览':' · 私人配方'):' · 色调示意')+'</small><h2>'+esc(title(x))+'</h2><p>'+esc(x.en)+'</p><code class="machine">'+esc(r.CameraName)+'</code>'+slotStrip(x)+notes+(x.partial?'':'<details><summary>配方参数 · Settings</summary>'+paramRows(r.Settings)+'</details>')+'</div>');
 $('detail').querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{close();assign(i,+b.dataset.place)});
 if(!x.private)return;
 $('rename').onclick=()=>saveMine(x.slot,x);
 $('removeMine').onclick=async()=>{
  if(!confirm('从手机删除「'+r.Name+'」？相机档位不会改变。'))return;
  try{
   await KinoLocal.removeLook(i);mine=mine.filter(v=>v.id!==i);delete catalog[i];favorites.delete(i);
   for(const q of [queue,...past,...future])q.forEach((v,k)=>{if(v===i)q[k]=-1});
   if(chosen===i)chosen=-1;save();close();refreshMine();toast('已删除手机配方')
  }catch{msg('未能删除','请检查手机存储空间。')}
 }
}
function saveMine(n,x){
 const r=x?x.r:snap.Recipes[n],match=x?null:matches(n);
 if(r.Empty||r.issues?.length)return;
 const proposed=x?r.Name:((match?.same?displayTitle(match.x):r.CameraName||films[r.Settings.film])+' · 我的');
 modal('<div class="pad"><small>私人配方　/　X-T4</small><h2>'+(x?'重命名':'另存为我的配方')+'</h2><label for="lookName">配方名称</label><input id="lookName" value="'+esc(proposed.slice(0,40))+'" maxlength="40"><p>保留英文档名 '+esc((r.CameraName||'CUSTOM C'+n))+'。样片留空，配方加密保存在此浏览器中。</p><small id="formError" role="alert"></small><button class="primary" id="saveMine">保存</button></div>');
 $('saveMine').onclick=async e=>{
  const label=$('lookName').value.trim();
  if(!label||mine.some(y=>y.r.Name===label&&y!==x)){$('formError').textContent=label?'已有同名配方，请换一个名称。':'请填写配方名称。';$('lookName').focus();return}
  const btn=e.currentTarget;btn.disabled=true;
  const item={private:true,id:x?x.id:Date.now(),slot:n,cat:'我的',en:r.CameraName||'CUSTOM C'+n,r:{Name:label,CameraName:r.CameraName||'CUSTOM C'+n,Settings:{...r.Settings}}};
  try{await KinoLocal.putLook(item);mine=[item,...mine.filter(y=>y!==x)];if(btn.isConnected&&$('sheet').open){close();category=9;$('query').value='';$('find').hidden=true;$('search').setAttribute('aria-expanded','false');chosen=-1;scrollTo(0,0)}refreshMine();toast('已存入「我的」')}
  catch{btn.disabled=false;$('formError').textContent='保存失败，请检查手机存储空间。'}
 }
}
function valueLabel(s,k){
 const v=s[k];if(v==null)return '未识别';
 if(k==='wb')return ({2:'自动',32800:'白色优先',32801:'氛围优先',4:'日光',32774:'阴影',6:'白炽灯',32775:'色温',32769:'荧光灯 1',32770:'荧光灯 2',32771:'荧光灯 3',8:'水下'})[v]||v;
 if(k==='grain')return ['','关','弱小','强小','弱大','强大'][v];
 if(k==='cc'||k==='fx')return ['','关','弱','强'][v];
 if(k==='prio')return ({0:'关',1:'弱',2:'强',32768:'自动'})[v];
 if(k==='range')return v?'DR'+v:'自动';
 return showVal(k,v)
}
function deltas(a,b,keys){
 return keys.map(k=>'<div class="row difference"><span>'+esc(fieldNames[k])+'</span><b>'+esc(XT4.active(a,k)?valueLabel(a,k):'未启用')+' → '+esc(valueLabel(b,k))+'</b></div>').join('')
}
function slotDetail(n){
 if(chosen>=0)return assign(chosen,n);
 const r=snap?.Recipes?.[n],v=queue[n-1],m=matches(n),x=catalog[v];
 const reference=m&&(m.named&&!m.same?m.named:m);
 const info=m?'<small>'+esc(matchText(m))+'</small><h3>'+esc((m.same?'同名配方':m.delta.length?'最接近':'参数匹配')+' · '+displayTitle(m.x))+'</h3>'+
 (reference.delta.length?'<p>'+esc(reference!==m?'同名配方「'+displayTitle(reference.x)+'」':'配方库')+' → 机身</p>'+deltas(reference.x.r.Settings,r.Settings,reference.delta):''):'';
 modal('<div class="pad"><small>'+esc(r?live?.connected?source:'上次读回':'未连接')+'</small><h2>C'+n+' · '+esc(r&&!r.Empty?films[r.Settings.film]:r?'空档':'尚未读取')+'</h2><code class="machine">'+esc(r?.CameraName)+'</code>'+info+
 (r&&!r.Empty&&!r.issues?.length?'<button id="copyMine" class="sub">另存为我的配方</button><details><summary>机身参数 · Settings</summary>'+paramRows(r.Settings)+'</details>':r&&!r.Empty?'<p>部分参数无法识别。</p>':'')+
 (x?'<h3>待同步 · '+esc(displayTitle(x))+'</h3><button class="sub" id="remove">移出排布</button>':'')+'<button class="primary" id="pickFor">为 C'+n+' 选配方</button></div>');
 if($('copyMine'))$('copyMine').onclick=()=>saveMine(n);
 if($('remove'))$('remove').onclick=()=>{checkpoint();queue[n-1]=-1;save();close();drawSlots()};
 $('pickFor').onclick=()=>{close();destination=n;drawGrid();drawSlots();toast('点配方右下角的 + 放入 C'+n)}
}
function overview(){
 if(!snap)return panel();
 chosen=-1;destination=0;drawGrid();drawSlots();
 modal('<div class="pad"><small>X-T4　/　'+esc(source==='历史备份'?'上次备份':(live?.connected?'最近读回 ':'已断开 ')+stamp)+'</small><h2>七档配方</h2>'+snap.Recipes.slice(1).map((r,i)=>{
 const m=matches(i+1);
 return '<button class="summarySlot" data-summary="'+(i+1)+'"><strong>C'+(i+1)+'</strong><span>'+esc(r.Empty?'空档':m&&!m.delta.length?displayTitle(m.x):r.CameraName||films[r.Settings.film])+'<small>'+esc(r.CameraName)+'</small></span><em>'+esc(matchText(m))+'</em>'+icon('right')+'</button>'
 }).join('')+'<p>按当前生效的参数比对。点档位查看差异或保存为新配方。</p></div>');
 $('detail').querySelectorAll('[data-summary]').forEach(b=>b.onclick=()=>slotDetail(+b.dataset.summary))
}
let destination=0;
function select(i){
 if(destination){const n=destination;destination=0;return assign(i,n)}
 chosen=chosen===i?-1:i;drawGrid();drawSlots();
 if(chosen>=0){document.querySelector('[data-select="'+i+'"]')?.focus({preventScroll:true});toast(i===47?'请选择 C7':'点下方档位放入配方')}
}


$('grid').onclick=e=>{
 if(Date.now()<ignoreUntil||busy)return;
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('star'in d){let i=+d.star;favorites.has(i)?favorites.delete(i):favorites.add(i);save();drawGrid()}
 if('open'in d)detail(+d.open);
 if('select'in d)select(+d.select)
};
$('grid').onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||busy)return;
 const b=e.target.closest('.choose')||(e.pointerType==='mouse'&&e.target.closest('.image'));if(!b)return;
 drag={id:e.pointerId,i:+b.closest('article').dataset.id,x:e.clientX,y:e.clientY,b};b.setPointerCapture(e.pointerId)
};
function moving(e){
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.g&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
 if(!drag.g){drag.g=document.createElement('div');drag.g.id='ghost';drag.g.innerHTML=picture(catalog[drag.i])+esc(catalog[drag.i].en);document.body.append(drag.g);document.body.classList.add('drag')}
 drag.g.style.left=Math.min(innerWidth-110,Math.max(0,e.clientX-53))+'px';drag.g.style.top=(e.clientY-92)+'px';
 document.querySelector('.over')?.classList.remove('over');document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot')?.classList.add('over')
}
function endDrag(e,drop){
 if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(!d.g)return;
 ignoreUntil=Date.now()+330;d.g.remove();document.body.classList.remove('drag');document.querySelector('.over')?.classList.remove('over');
 const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('.slot');
 if(drop&&dest)assign(d.i,+dest.dataset.slot)
}
window.addEventListener('pointermove',moving);window.addEventListener('pointerup',e=>endDrag(e,true));window.addEventListener('pointercancel',e=>endDrag(e,false));
$('slots').onclick=e=>{const b=e.target.closest('[data-slot]');if(b&&!busy&&Date.now()>=ignoreUntil)slotDetail(+b.dataset.slot)};
$('filters').onclick=e=>{const b=e.target.closest('button');if(b){category=+b.dataset.cat;drawGrid();$('filters').querySelector('[data-cat="'+category+'"]').scrollIntoView({block:'nearest',inline:'nearest'})}};
$('query').oninput=drawGrid;$('search').onclick=()=>{if(!$('find').hidden)return $('done').click();$('find').hidden=false;$('search').setAttribute('aria-expanded','true');drawGrid();$('query').focus()};
$('done').onclick=()=>{$('query').value='';$('find').hidden=true;$('search').setAttribute('aria-expanded','false');drawGrid();$('search').focus()};
$('reset').onclick=()=>{if(!busy&&pending().length){checkpoint();queue.fill(-1);chosen=-1;save();drawSlots();drawGrid()}};
$('loadphoto').onclick=()=>{if(photo){URL.revokeObjectURL(photo);photo='';$('loadphoto').textContent='换自己的照片 ↗';drawGrid();drawSlots()}else $('photo').click()};
$('photo').onchange=e=>{const f=e.target.files[0];if(f){photo=URL.createObjectURL(f);$('loadphoto').textContent='恢复例图';drawGrid();drawSlots();e.target.value=''}};
