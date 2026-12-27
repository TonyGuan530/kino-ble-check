'use strict';
// Kino's own comparative sRGB looks, independent of any manufacturer's processing.
const proof=(()=>{
const references={
 "14": "https://www.lomography.com/films/871922012-fujifilm-superia-x-tra-400/photos",
 "15": "https://www.lomography.com/films/871975525-harman-phoenix-200/photos",
 "16": "https://www.lomography.com/films/871912216-kodak-aerochrome-iii-infrared-film-1443/photos",
 "17": "https://www.lomography.com/films/871916076-kodak-portra-160/photos",
 "18": "https://emulsive.org/reviews/film-reviews/kodak-film-reviews/photoset-02-kodak-portra-400bw",
 "19": "https://www.lomography.com/films/871945912-konica-professional-160/photos",
 "21": "https://www.lomography.com/films/871969555-fuji-neopan-acros-100-ii/photos",
 "22": "https://www.lomography.com/films/871912064-kodak-t-max-400/photos",
 "24": "https://www.lomography.com/films/871924455-fujichrome-astia-100-f/photos",
 "25": "https://www.lomography.com/films/871937661-fuji-provia-100f-35mm/photos",
 "26": "https://www.lomography.com/films/871953612-fuji-velvia-50/photos",
 "27": "https://www.lomography.com/films/871935825-kodak-kodachrome-64/photos",
 "28": "https://www.lomography.com/films/871912216-kodak-aerochrome-iii-infrared-film-1443/photos",
 "29": "https://www.lomography.com/films/871911977-kodak-ektachrome-e100/photos",
 "31": "https://www.lomography.com/films/871962978-kodak-vision-3-50d/photos",
 "32": "https://www.lomography.com/films/871964101-kodak-vision-3-200t/photos"
};
const scenes=[
 ['人像','1767008489867-09d22719c415','XSnBYS_p1tk'],
 ['山湖','1631653952734-22241371dec7','GQKElQRnoIg'],
 ['夜街','1601042879364-f3947d3f9c16','yVUQlyRlJSw']
];
// Label, contrast, chroma, warmth, tint, black lift, split tone, grain, special.
const looks=[
 ['暖肤与柔和高光',.96,.89,6,2,7,5,3],
 ['日光与青色暗部',1.04,.93,5,-2,5,12,2],
 ['琥珀色日光',1.08,1.15,13,1,5,2,5],
 ['蓝调暗部与红光晕',1.12,1.08,-10,3,4,17,6,'glow'],
 ['浓红与深蓝',1.14,1.26,2,3,0,5,2],
 ['柔黑与银灰颗粒',1.06,0,0,0,9,0,9,'bw'],
 ['浅绿与通透肤色',.93,.86,-2,-4,10,8,3],
 ['钨丝灯与冷青阴影',1.05,.9,-8,-1,4,18,5,'glow'],
 ['硬黑与清晰颗粒',1.29,0,0,0,4,0,10,'bw'],
 ['饱满的冷暖反差',1.17,1.12,-1,-3,1,12,3],
 ['暖调低光人像',.99,.94,8,4,8,8,6],
 ['明快蓝绿与暖红',1.12,1.21,7,1,2,7,6],
 ['淡暖与微绿暗部',1.01,1.04,8,-5,11,6,7],
 ['粗颗粒与低调灰阶',1.23,0,0,0,13,0,16,'bw'],
 ['明快青绿与洋红',1.1,1.15,-2,1,4,9,5,'green'],
 ['橘红与深色阴影',1.29,1.32,10,4,1,8,8,'glow'],
 ['橘粉植被与冷色天空',1.1,1.12,4,4,5,8,5,'pink'],
 ['细腻暖灰肤色',.94,.85,5,1,4,3,2],
 ['柔和人像灰阶',.95,0,0,0,8,0,4,'bw'],
 ['淡青柔光',.92,.83,-4,-3,6,5,3],
 ['平衡负片练习',1,.98,3,0,6,5,3],
 ['细腻中间调',1.12,0,0,0,2,0,2,'bw'],
 ['深黑与亮白',1.22,0,0,0,1,0,5,'bw'],
 ['中性灰阶练习',1,0,0,0,4,0,4,'bw'],
 ['柔和反转片人像',1.03,.94,1,3,2,2,2],
 ['自然蓝绿',1.1,1.09,-2,-1,0,4,2],
 ['浓郁绿叶与深蓝',1.22,1.38,-1,4,0,6,2,'green'],
 ['厚重红黄与深蓝',1.18,1.11,8,2,1,5,4],
 ['洋红植被与青蓝天空',1.19,1.22,-3,4,0,8,4,'red'],
 ['偏冷的透明高光',1.15,1.04,-5,1,0,3,2],
 ['高反差反转片练习',1.16,1.16,1,1,0,4,2],
 ['细颗粒日光',1.02,.98,4,-1,2,9,1],
 ['柔暖灯光与冷蓝',1.06,.96,-5,1,3,11,3],
 ['宽容柔光练习',.94,.93,2,1,9,13,4]
];
let source=0,own=null,auto=true,serial=0,observer;
const cache=new Map();
function raster(img,max){
 const c=document.createElement('canvas'),scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
 c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
 const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
 return g.getImageData(0,0,c.width,c.height);
}
function decode(url,remote){
 return new Promise((resolve,reject)=>{
 const im=new Image();if(remote)im.crossOrigin='anonymous';
 im.referrerPolicy='no-referrer';
 im.onload=()=>{try{resolve([raster(im,1240),raster(im,210)])}catch(e){reject(e)}};
 im.onerror=reject;im.src=url;
 });
}
function base(k=source){
 if(k===3)return Promise.resolve(own);
 if(!cache.has(k))cache.set(k,decode('https://images.unsplash.com/photo-'+scenes[k][1]+'?w=1080&q=84&fit=max',true).catch(e=>{cache.delete(k);throw e}));
 return cache.get(k);
}
function paint(canvas,data,i){
 const {width:w,height:h,data:a}=data;
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');
 if(i===-1){ctx.putImageData(data,0,0);return}
 const [,contrast,sat,warm,tint,lift,split,grain,kind]=looks[i];
 const dst=ctx.createImageData(w,h),b=dst.data;
 let seed=8123;
 for(let k=0;k<a.length;k+=4){
  let r=a[k],g=a[k+1],v=a[k+2];
  const leaf=Math.min(1,Math.max(0,(g-Math.max(r*.85,v)-3)/42));
  if(kind==='pink'||kind==='red'){
   const d=kind==='red'?1:.67;
   r+=leaf*(255-r)*.94;v+=leaf*(172-v)*d;g*=1-leaf*d*.86;
  }else if(kind==='green')g+=leaf*13;
  const y=kind==='bw'?(i===18?.37*r+.56*g+.07*v:i===8?.4*r+.46*g+.14*v:.26*r+.63*g+.11*v):.299*r+.587*g+.114*v;
  const t=y/255,sh=(1-t)*(1-t),mid=4*t*(1-t);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=((seed>>>24)/255-.5)*grain*(.55+mid);
  const tone=y+(y-126)*(contrast-1)*(.55+mid)+sh*lift+noise;
  const ws=warm*(.32+.68*mid);
  b[k]=tone+(r-y)*sat+ws+tint*.65+split*(t-.48);
  b[k+1]=tone+(g-y)*sat-tint*.8+split*sh*.38;
  b[k+2]=tone+(v-y)*sat-ws+tint*.5+split*(.55-t);
  b[k+3]=255;
 }
 ctx.putImageData(dst,0,0);
 if(kind==='glow'){
  const halo=document.createElement('canvas');
  halo.width=Math.max(1,Math.round(w/8));halo.height=Math.max(1,Math.round(h/8));
  const hc=halo.getContext('2d');hc.drawImage(canvas,0,0,halo.width,halo.height);
  const pixels=hc.getImageData(0,0,halo.width,halo.height),p=pixels.data;
  for(let k=0;k<p.length;k+=4){p[k+3]=Math.min(90,Math.max(0,(p[k]*.45+p[k+1]*.45+p[k+2]*.1-183)*1.5));p[k]=255;p[k+1]=48;p[k+2]=12}
  hc.putImageData(pixels,0,0);ctx.save();ctx.globalCompositeOperation='screen';
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){ctx.globalAlpha=.1;ctx.drawImage(halo,x*w*.006,y*h*.006,w,h)}
  ctx.restore();
 }
}

function suggested(i){return [14,15,16,21,23,25,26,27,28,29,30,31].includes(i)?1:[32,33].includes(i)?2:0}
function enabled(i){return !auto||i>=14}
function header(i,side){
 const active=enabled(i)&&!side;
 return '<div class="tryBar"><label for="tryFile">'+(own?'换一张照片':'用我的照片试色')+'</label><input id="tryFile" type="file" accept="image/*" hidden>'+
 (own?'<button data-proof="clear">清除照片</button>':'')+
 (i<14?'<button data-proof="toggle">'+(active?'看官方图':'同图试色')+'</button>':'')+
 '</div><div class="tryMsg" role="status"></div>';
}
function markup(i){
 if(auto)source=suggested(i);
 const ref=references[i];
 return '<section class="proof"><div class="sources">'+scenes.map(([n],j)=>'<button data-proof="'+j+'" aria-pressed="'+(j===source)+'">'+n+'</button>').join('')+(own?'<button data-proof="3" aria-pressed="'+(source===3)+'">我的照片</button>':'')+'</div>'+
 '<div class="proofShot"><canvas aria-label="Kino 模拟效果" hidden></canvas><span>正在准备照片…</span></div>'+
 '<div class="proofTools"><strong>'+looks[i][0]+'</strong><button data-proof="before" aria-pressed="false">查看原图</button></div>'+
 '<p class="note">Kino 估色 · '+(source===3?'本机处理，未上传':'<a href="https://unsplash.com/photos/'+scenes[source][2]+'" target="_blank" rel="noopener">Unsplash 原图 ↗</a>')+' · 仅供选卷，非 Latent 成片。'+(i===16||i===28?'绿叶假色为近似示意，无法推算真实红外反射。':'')+'</p>'+
 (ref?'<a class="rollRef" href="'+ref+'" target="_blank" rel="noopener">看实体胶卷实拍'+(i===16?'（冲洗工艺未核实）':'')+' ↗</a>':'')+
 '<div class="proofStrip" aria-label="同图切换胶卷"></div></section>';
}
function wire(el,i,list,rows,change,side){
 observer?.disconnect();
 const gen=++serial;
 const file=el.querySelector('#tryFile');if(!file)return;
 const msg=el.querySelector('.tryMsg');
 const current=()=>el.isConnected&&gen===serial;
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return;
  const u=URL.createObjectURL(f);msg.textContent='正在本机读取…';
  try{const d=await decode(u,false);if(current()){own=d;source=3;auto=false;change(i)}}
  catch{if(current())msg.textContent='浏览器无法读取，请选 JPEG、PNG 或 WebP。'}
  finally{URL.revokeObjectURL(u)}
 };
 el.querySelectorAll('[data-proof]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();
  const code=b.dataset.proof;
  if(code==='before')return;
  if(code==='clear'){own=null;source=0;auto=true}
  else if(code==='toggle'){auto=!(auto||side)}
  else{source=+code;auto=false}
  change(i);
 });
 if(side||!enabled(i)){
  observer=new IntersectionObserver(entries=>{
   for(const item of entries)if(item.isIntersecting){
    const c=item.target,n=+c.dataset.index;observer.unobserve(c);
    base(suggested(n)).then(([,small])=>{if(current())paint(c,small,n)}).catch(()=>c.hidden=true);
   }
  },{rootMargin:'300px'});
  el.querySelectorAll('.filmGrid canvas').forEach(c=>observer.observe(c));
  return;
 }
 const strip=el.querySelector('.proofStrip');
 const canvas=el.querySelector('.proofShot canvas'),status=el.querySelector('.proofShot span'),btn=el.querySelector('[data-proof="before"]');
 btn.disabled=true;
 base().then(([full,small])=>{
  if(!current())return;
  paint(canvas,full,i);canvas.hidden=false;status.hidden=true;btn.disabled=false;
  let before=false;
  btn.onclick=e=>{e.stopPropagation();before=!before;paint(canvas,full,before?-1:i);btn.textContent=before?'返回效果':'查看原图';btn.setAttribute('aria-pressed',String(before))};
  for(const n of list){
   const b=document.createElement('button'),thumb=document.createElement('canvas'),name=document.createElement('span');
   b.dataset.pick=n;b.setAttribute('aria-pressed',String(i===n));name.textContent=rows[n][0].replace(/^(Fujifilm|Kodak|Ilford) /,'');
   b.append(thumb,name);strip.append(b);paint(thumb,small,n);
  }
  const chosen=strip.querySelector('[aria-pressed=true]');
  if(chosen)strip.scrollLeft=chosen.offsetLeft-strip.clientWidth/2+chosen.clientWidth/2;
  const grid=el.querySelectorAll('.filmGrid canvas[data-index]');
  let p=0;
  function draw(){if(!current())return;for(let c=0;c<4&&p<grid.length;c++,p++)paint(grid[p],small,+grid[p].dataset.index);if(p<grid.length)requestAnimationFrame(draw)}
  draw();
  let start=null;
  canvas.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
  canvas.ontouchend=e=>{
   if(!start||e.touches.length)return;
   const d=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;start=null;
   if(Math.abs(d)>55&&Math.abs(d)>Math.abs(y)*1.6){auto=false;change(list[(list.indexOf(i)+(d>0?-1:1)+list.length)%list.length]);}
  };
 }).catch(()=>{if(current())status.textContent='图片加载失败，请切换照片或选本机图片。'});
}
return {enabled,header,markup,wire,stay:()=>{auto=false}};
})();
