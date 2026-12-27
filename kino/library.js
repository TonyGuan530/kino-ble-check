'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const key of Object.keys(photos)){
 try{const bin=atob(photos[key].split(',')[1]),arr=new Uint8Array(bin.length);for(let j=0;j<arr.length;j++)arr[j]=bin.charCodeAt(j);photos[key]=URL.createObjectURL(new Blob([arr],{type:'image/jpeg'}))}catch{}
}
const films=['','PROVIA','Velvia','ASTIA','PRO Neg. Hi','PRO Neg. Std','Monochrome','Mono + Ye','Mono + R','Mono + G','Sepia','CLASSIC CHROME','ACROS','ACROS + Ye','ACROS + R','ACROS + G','ETERNA','Classic Neg.','ETERNA Bleach Bypass'];
const cats=['全部','实验','人像','街拍','风光','日常','夜景','动作','黑白'];
const english=['All','C7 Test','Portrait','Street','Landscape','Daily','Night','Action','B&W'];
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
function valid(q){return Array.isArray(q)&&q.length===7&&q.every((v,i)=>Number.isInteger(v)&&v>=-1&&v<(i===6?48:47))}
try{const v=JSON.parse(localStorage.getItem(storeKey)||'{}');if(valid(v.queue)){queue=v.queue;past=(v.past||[]).filter(valid).slice(-30);future=(v.future||[]).filter(valid).slice(-30)}if(Array.isArray(v.favorites))favorites=new Set(v.favorites)}catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify({queue,past,future,favorites:[...favorites]}))}catch{}}
function toast(t){clearTimeout(toastTime);$('toast').textContent=t;$('toast').hidden=false;toastTime=setTimeout(()=>$('toast').hidden=true,3000)}
function modal(html){$('detail').innerHTML=html;if(!$('sheet').open)$('sheet').showModal();$('sheet').scrollTop=0}
function close(){if(!busy)$('sheet').close()}
$('sheet').oncancel=e=>{if(busy)e.preventDefault()};$('x').onclick=close;
function msg(t,more=''){modal('<div class="pad"><h2>'+esc(t)+'</h2><p>'+esc(more)+'</p></div>')}
function film(x){return films[x.r.Settings.film]}
function title(x){return x.r.Name.replace(/^C[1-7] · /,'')}
function src(x){return photo||photos[x.img]}
function effect(x){
 let s=x.r.Settings,f=s.film;
 if(f===10)return 'grayscale(1) sepia(.72)';
 if([6,7,8,9,12,13,14,15].includes(f))return 'grayscale(1) contrast('+(1.05+s.lo/200+(f===14?.12:0))+')';
 return 'sepia('+Math.min(.26,Math.max(0,(s.red-s.blue)*.025))+') saturate('+Math.max(.55,([11,16,18].includes(f)?.8:f===2?1.3:1)+s.color/140)+') contrast('+(1+s.lo/240+(f===17?.09:0))+') brightness('+(1-s.hi/400)+')'
}
function picture(x){return '<img draggable="false" loading="lazy" alt="'+esc(x.en)+' · 色调示意" style="filter:'+effect(x)+'" src="'+src(x)+'">'}
function drawGrid(){
 const previous=$('filters').scrollLeft;
 $('filters').innerHTML=cats.map((c,i)=>'<button data-cat="'+i+'" aria-pressed="'+(i===category)+'" class="'+(i===category?'on':'')+'">'+c+' <span>'+english[i]+'</span></button>').join('');
 $('filters').scrollLeft=previous;
 const q=$('query').value.toLowerCase().trim().split(/\s+/);
 let html='',count=0;
 const order=[0,1,2,3,4,5,6,47,...Array.from({length:40},(_,i)=>i+7)];
 for(const i of order){
 const x=catalog[i];if(category&&x.cat!==cats[category]||starred&&!favorites.has(i))continue;
 const text=[x.r.Name,x.r.CameraName,x.r.Note,x.en,x.tip,x.src,film(x),english[cats.indexOf(x.cat)]].join(' ').toLowerCase();if(!q.every(w=>text.includes(w)))continue;
 count++;
 html+='<article class="card '+(chosen===i?'chosen':'')+'" data-id="'+i+'"><button class="image" data-open="'+i+'">'+picture(x)+'</button><span class="index">'+(i===47?'C7 TEST':String(i+1).padStart(2,'0'))+'</span><button aria-label="收藏 '+esc(x.en)+'" aria-pressed="'+favorites.has(i)+'" data-star="'+i+'" class="heart '+(favorites.has(i)?'on':'')+'">'+(favorites.has(i)?'♥':'♡')+'</button><div class="meta"><button class="open" data-open="'+i+'"><b>'+esc(title(x))+'</b><small>'+esc(x.en)+'</small><code>'+esc(x.r.CameraName)+'</code></button><div class="row"><span>'+esc(film(x))+'</span><button class="choose" data-select="'+i+'">'+(chosen===i?'点目标档位':'拖入 / 选择')+'</button></div></div></article>'
 }
 $('grid').innerHTML=html||'<p>没有匹配的配方 · No matches</p>';$('count').textContent=count+' / 48';$('star').classList.toggle('on',starred);$('star').textContent=starred?'♥ 已收藏':'♡ 收藏'
}
function item(n){const r=snap?.Recipes?.[n];if(!r)return null;return catalog.find(x=>x.r.CameraName===r.CameraName)}
function pending(){return queue.map((v,i)=>v>=0?i+1:0).filter(Boolean)}
function drawSlots(){
 $('slots').innerHTML=queue.map((v,i)=>{
 const n=i+1,r=snap?.Recipes?.[n],x=v>=0?catalog[v]:item(n),name=v>=0?x.r.CameraName:r?.CameraName||'未读机身';
 return '<button data-slot="'+n+'" aria-label="C'+n+' '+esc(name)+'" class="slot '+(v>=0?'pending':'')+'"><strong>C'+n+(v>=0?'•':'')+'</strong>'+(v>=0?picture(x):slotLabel(r))+'<div><b>'+esc(v>=0?'草稿 · '+title(x).split(' · ').pop():r?(r.Empty?'空档':films[r.Settings.film]):'未读取')+'</b><small>'+esc(name)+'</small></div></button>'}).join('');
 let a=pending().length;
 const linked=!!live?.connected;
 $('state').classList.toggle('linked',linked);
 $('state').textContent=busy?'正在读取…':linked?'X-T4 已连接':snap?'X-T4 已断开':'X-T4 未连接';
 $('reread').textContent=linked?'刷新七档':paired?'重新连接':'连接相机';
 $('reread').disabled=$('state').disabled=busy;
 $('amount').textContent=a?'草稿 '+a+'/7':'';
 $('reset').hidden=!a;$('reset').disabled=busy;
 $('undo').disabled=!past.length||busy;$('redo').disabled=!future.length||busy;
 $('sync').disabled=busy||waiting;
 $('sync').textContent=busy?'读取中…':snap&&queue[6]>=0?'对比 C7':linked?'管理机身':paired?'连接并读取':'连接 X-T4';
 $('route').textContent=(snap?(source==='历史备份'?'历史备份':linked?'蓝牙读回 '+stamp:'上次读回 '+stamp):'拖动或点选配方')+(a?' · 草稿待处理':'')
}
function assign(i,n){
 if(busy||!catalog[i]||!Number.isInteger(n)||n<1||n>7)return;
 if(i===47&&n!==7){toast('实验配方仅限 C7');return}
 if(queue[n-1]!==i)checkpoint();
 queue[n-1]=i;chosen=-1;save();drawSlots();drawGrid();if(n===7&&snap)previewC7();else toast('C'+n+' 已加入草稿 · 机身未改')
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
function detail(i){
 const x=catalog[i],parts=x.r.Note.split('｜').map(t=>t.trim()),test=i===47;
 const f=parts[2]||'',focus=f.replace('单点','单点 / Single point').replace('区域','区域 / Zone').replace('眼部','眼部 / Eye').replace('放大','放大 / Magnify');
 modal('<div id="hero">'+picture(x)+'</div><div class="pad"><small>调色示意 / Preview　·　'+esc(film(x))+'</small><h2>'+esc(title(x))+'</h2><b>'+esc(x.en)+'</b><code class="machine">'+esc(x.r.CameraName)+'</code><small>机身名 · On-camera name</small><div class="mini">'+queue.map((_,k)=>'<button data-place="'+(k+1)+'" '+(test&&k!==6?'disabled':'')+'>C'+(k+1)+'</button>').join('')+'</div><small>点档位加入草稿 · Tap a slot to stage</small>'+(test?'<p class="test">C7 实验预览只改胶片模拟与档名。下方参数仅为示意，实际对比沿用机身其他值。</p>':'<div class="row"><span>曝光 · Exposure</span><b>'+esc(parts[1])+'</b></div><div class="row"><span>对焦 · Focus</span><b>'+esc(focus)+'</b></div><div class="row"><span>补偿 · Exposure comp.</span><b>'+esc(parts[3])+'</b></div>')+'<h3>拍摄技巧 · Field notes</h3><p>'+esc(parts.at(-1))+'</p><p lang="en">'+esc(x.tip)+'</p><details><summary>配方参数 · Recipe settings</summary>'+(test?'<p>Velvia / 鲜艳 · 35 VIVID-DAYLIGHT</p>':paramRows(x.r.Settings))+'</details>'+(x.src?'<p>'+esc(x.src)+'</p>':'')+'</div>');
 $('detail').querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{close();assign(i,+b.dataset.place)})
}
function slotDetail(n){
 if(chosen>=0)return assign(chosen,n);
 let r=snap?.Recipes?.[n],v=queue[n-1];
 modal('<div class="pad"><h2>C'+n+' · '+(r?source:'尚未读取')+'</h2><p>'+esc(r?.CameraName||'')+'</p>'+(v>=0?'<b>草稿 · '+esc(title(catalog[v]))+'</b><button class="primary" id="remove">移出草稿</button>':'<p>选中配方，再点此档位。</p>')+(r&&!r.Empty?(r.issues?.length?'<p>部分字段待核验，隐藏详细参数。</p>':paramRows(r.Settings)):'')+'</div>');
 if($('remove'))$('remove').onclick=()=>{checkpoint();queue[n-1]=-1;save();close();drawSlots()}
}
function select(i){chosen=chosen===i?-1:i;drawGrid();if(chosen>=0)document.querySelector('[data-select="'+i+'"]')?.focus({preventScroll:true});drawSlots();if(chosen>=0)toast(i===47?'实验档 · 请点 C7':'点 C1–C7 选择位置')}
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
$('filters').onclick=e=>{const b=e.target.closest('button');if(b){category=+b.dataset.cat;drawGrid()}};
$('query').oninput=drawGrid;$('star').onclick=()=>{starred=!starred;drawGrid()};
$('reset').onclick=()=>{if(!busy&&pending().length){checkpoint();queue.fill(-1);chosen=-1;save();drawSlots();drawGrid()}};
$('loadphoto').onclick=()=>{if(photo){URL.revokeObjectURL(photo);photo='';$('loadphoto').textContent='换自己的照片 ↗';drawGrid();drawSlots()}else $('photo').click()};
$('photo').onchange=e=>{const f=e.target.files[0];if(f){photo=URL.createObjectURL(f);$('loadphoto').textContent='恢复例图';drawGrid();drawSlots();e.target.value=''}};
