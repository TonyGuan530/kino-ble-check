'use strict';
const rollGuide=(()=>{
const os='https://os.latentritual.com/',studio='https://latentstudios.art/';
const categories=['全部','人像','风光','街拍','夜景','静物','黑白'];
const rows=[
["Kodak Portra 400","人像 街拍","70","4","250","窗边半身像","让人物侧身朝窗，对准近侧眼睛。留白墙观察肤色和亮部。","柔和人像"],
["Kodak Vision3 250D","风光 街拍","35","8","250","午后的林荫小路","从树荫向阳光拍，让路从画面下角延伸。留意远处亮部。","中性"],
["Kodak Gold 200","街拍 人像 静物","35","5.6","500","夕阳里的自行车","侧逆光拍经过暖色墙面的骑车人，等影子走进画面。","暖调日常"],
["CineStill 800T","夜景 街拍 人像","50","4","125","霓虹灯与橱窗","蓝调时刻找红灯和玻璃反光。人物站在灯旁，灯牌文字保留层次。","夜色"],
["Kodak Ektar 100","静物 风光","70","8","125","红花与金属托盘","用侧光分开花瓣和背景。留一点金属反光，观察红色纹理。","晴日街景"],
["Ilford HP5 Plus","黑白 人像 街拍","50","4","250","巷口的侧脸","利用墙面的明暗分界，把亮的一侧脸放在深色背景前。","黑白街头"],
["Fujifilm Pro 400H","人像 静物 风光","50","4","250","浅色衣服与绿植","在树荫边找柔光，脸朝向开阔天空。让浅绿色和白色相邻。","柔和人像"],
["Kodak Vision3 500T","夜景 人像 静物","70","4","125","暖灯下的饰品","台灯放在侧后方，用暗背景衬出金属轮廓。也可用 35mm 拍灯下的人。","夜色"],
["Kodak Tri-X 400","黑白 街拍","35","5.6","500","斑马线与硬影","在阳光下预先构图，等轮廓与影子分开。官网样片增感了两档。","硬调黑白"],
["Fujifilm ETERNA Vivid 160","风光 静物 街拍","24","5.6","60","拱窗与斜射光","机身保持水平，窗框放在中间。检查窗外高光，暗部可以留黑。","晴日街景"],
["Kodak Portra 800","人像 夜景","50","4","160","傍晚的咖啡馆","人靠近窗边，让窗外的冷光和店里的暖光同时入画。","柔和人像"],
["Kodak UltraMax 400","街拍 风光","35","5.6","500","晴天市场","用鲜艳的水果或招牌做前景，等人物经过留白处。","晴日街景"],
["Lucky C400","街拍 人像","35","4","250","老街与店主","用门框围住人物，保留招牌和室内的暗部。","暖调日常"],
["Ilford Delta 3200","黑白 夜景 风光","50","4","125","薄雾与城市灯火","找远近几层建筑，用路灯定住视线。无需按卷名强制设 ISO 3200。","黑白街头"],
["Fujifilm Superia X-TRA 400","街拍 人像","35","5.6","250","街角便利店","从街对面拍彩色招牌和路人，避开正面玻璃反射。","晴日街景"],
["Harman Phoenix 200","街拍 静物","50","5.6","250","强光里的橘色小物","让鲜艳物体占三分之一，旁边放一件灰色物品对照。","晴日街景"],
["Kodak Aerochrome III 1443 in C-41","风光 街拍","28","8","250","树荫里的楼梯","选树叶与灰色水泥墙交界的位置，和另一款 Aerochrome 对照。佳能风光模式无法复现假色。","风光"],
["Kodak Portra 160","人像 静物","70","4","200","阴天近景人像","拉开背景与人物的距离，靠白墙补光。合照时收至 f/5.6。","柔和人像"],
["Kodak Portra 400BW","人像 黑白","70","4","200","柔光黑白肖像","用薄窗帘柔化面部阴影，让头发与背景有明度差。","柔调黑白"],
["Konica Pro 160","人像 静物","50","4","160","白瓷与浅色花束","用侧窗自然光，关闭混色顶灯。适合试浅色衣服和低反差静物。","柔和人像"],
["Latent still negative 01","街拍 人像 静物","50","5.6","250","日常色彩基准","把肤色、白纸和彩色招牌放进同一画面，作为选卷参考。","标准"],
["Fujifilm Acros II","黑白 风光 静物","35","8","125","建筑几何与石材","顺着斜射光拍石材细节，让窗框和倒影组成几何线条。","黑白街头"],
["Kodak T-MAX 400","黑白 静物","70","8","160","机械表与刻字","从侧面打光，放大实时显示核对刻度。需要更近时切镜头微距档。","硬调黑白"],
["Latent black and white 01","黑白 街拍","35","5.6","250","楼梯上的剪影","在浅色背景前等深色衣服经过，让人物和栏杆错开。","黑白街头"],
["Fujifilm Astia 100F","人像 静物","70","4","250","花园里的肖像","让花枝靠近镜头虚化，人物站在散射光下，眼睛不要被叶片遮住。","柔和人像"],
["Fujifilm Provia 100F","风光 街拍","24","8","250","湖岸与云层","用堤岸引导视线。地平线放在上或下三分之一，给云层留出纹理。","风光"],
["Fujifilm Velvia 50","风光 静物","35","8","125","秋叶与远山","用暖色叶片衬托冷色远山，检查 RGB 直方图，避免红色溢出。","晴日街景"],
["Kodachrome 64","街拍 风光","35","5.6","250","复古招牌与蓝天","正面拍建筑，让画面只留下红、黄、蓝几块主色。","暖调日常"],
["Kodak Aerochrome III 1443","风光","24","8","250","树冠与蓝天","强光下用绿植、水面和天空作色块。机身风光模式只能参考构图，无法还原假色。","风光"],
["Kodak Ektachrome E100","风光 静物","50","8","125","海面与白色建筑","侧光下保护白墙高光，利用深蓝色水面分隔远近。","风光"],
["Latent slide 01","风光 街拍","28","8","250","玻璃幕墙","找倒映的天空和另一栋楼，稍减曝光保护亮面。","标准"],
["Kodak Vision3 50D","风光 街拍","24","8","250","正午街道全景","把道路放在对角线，前景留一个人作比例。","中性"],
["Kodak Vision3 200T","夜景 静物","50","4","125","钨丝灯与晚餐","关掉冷色顶灯，利用暖光单独勾出餐具边缘。光线弱就加灯。","夜色"],
["Latent cinema negative 01","夜景 街拍 人像","35","4","250","雨后街口","低角度拍水面灯光倒影，让行人出现在明暗交界处。","夜色"]
];
const profiles={
 '柔和人像':'人像 · 锐度 3 / 反差 −1 / 饱和度 −1 / 色调 0，自动白平衡。',
 '晴日街景':'风光 · 锐度 3 / 反差 −1 / 饱和度 +1 / 色调 0，日光白平衡。',
 '中性':'中性 · 锐度 3 / 反差 −1 / 饱和度 0 / 色调 0，自动白平衡。',
 '风光':'风光 · 使用默认参数，日光白平衡。高光太亮时试 −1/3 EV。',
 '标准':'标准 · 使用默认参数和自动白平衡，作为日常基准。',
 '暖调日常':'标准 · 锐度 3 / 反差 −1 / 饱和度 +1 / 色调 0，日光下可试阴影白平衡。',
 '夜色':'标准 · 锐度 3 / 反差 −1 / 饱和度 0 / 色调 0，白平衡从 3800 K 开始。不会生成胶片光晕。',
 '黑白街头':'单色 · 锐度 4 / 反差 +1 / 橙滤镜 / 色调无。',
 '硬调黑白':'单色 · 锐度 4 / 反差 +2 / 红滤镜 / 色调无。暗部太重就降低反差。',
 '柔调黑白':'单色 · 锐度 3 / 反差 −1 / 绿滤镜 / 色调无。'
};
// Only publisher-captioned images. Never infer a film from its filename or row order.
const samples={};
const catalog=[
["Kodak Portra 400", "https://os.latentritual.com/ritual-new/paper-transparency.webp", "室内珍珠项链人像", "Latent OS · 机型未注明"],
["Kodak Portra 400", "https://latentstudios.art/ritual-real/shelf-portra400-1200.webp", "彩墙前戴帽的老人", "The Ritual 桌面版 · Endura Premier"],
["Kodak Vision3 250D", "https://os.latentritual.com/latent-os/mk2-250d-trees.webp", "逆光树冠", "5D II 机内 · 35mm 边框"],
["Kodak Vision3 250D", "https://os.latentritual.com/latent-os/mk2-250d-lane.webp", "日照街巷", "5D II 机内 · 35mm 边框"],
["Kodak Vision3 250D", "https://os.latentritual.com/latent-os/mk2-250d-cat.webp", "熟睡的猫", "5D II 机内 · 35mm 边框"],
["Kodak Gold 200", "https://os.latentritual.com/moment/get/films/08.webp", "夕阳街巷与自行车", "Latent OS · 机型未注明"],
["CineStill 800T", "https://os.latentritual.com/latent-os/cinestill-terrace-strip.webp", "露台晾衣", "Latent OS · 35mm 边框 · 机型未注明"],
["Kodak Ektar 100", "https://os.latentritual.com/moment/get/films/01.webp", "银盘与玫瑰", "Latent OS · 机型未注明"],
["Kodak Ektar 100", "https://latentstudios.art/ritual-real/shelf-ektar100-1200.webp", "彩墙前戴帽的老人", "The Ritual 桌面版 · Endura Premier"],
["Ilford HP5 Plus", "https://os.latentritual.com/moment/get/films/05.webp", "树影与黑白人物", "Latent OS · 机型未注明"],
["Fujifilm Pro 400H", "https://os.latentritual.com/moment/get/films/03.webp", "门前的台阶与花", "Latent OS · 机型未注明"],
["Fujifilm Pro 400H", "https://latentstudios.art/ritual-real/shelf-pro400h-1200.webp", "彩墙前戴帽的老人", "The Ritual 桌面版 · Crystal Archive Type II"],
["Kodak Vision3 500T", "https://os.latentritual.com/latent-os/rose-pendant-500t.webp", "手中的玫瑰吊坠", "5D III 机内 · XPan 65:24"],
["Kodak Vision3 500T", "https://os.latentritual.com/ritual-new/paper-2383.webp", "车窗边的男子", "Latent OS · Kodak 2383 印片 · 机型未注明"],
["Kodak Tri-X 400", "https://os.latentritual.com/ritual-new/paper-fb.webp", "街头男孩", "Latent OS · 增感两档 · 机型未注明"],
["Kodak Portra 800", "https://latentstudios.art/ritual-real/shelf-portra800-1200.webp", "彩墙前戴帽的老人", "The Ritual 桌面版 · Endura Premier"],
["Kodak UltraMax 400", "https://latentstudios.art/ritual-real/shelf-ultramax400-1200.webp", "彩墙前戴帽的老人", "The Ritual 桌面版 · Ektacolor Edge"],
["Lucky C400", "https://latentstudios.art/ritual-real/shelf-luckyc400-1200.webp", "彩墙前戴帽的老人", "The Ritual 桌面版 · Ektacolor Edge"],
["Ilford Delta 3200", "https://latentstudios.art/ritual-real/bw-rc.webp", "雾中城镇", "The Ritual 桌面版 · Multigrade IV RC"],
["Harman Phoenix 200", "https://latentstudios.art/ritual-real/hal-purple.webp", "逆光树下的马", "The Ritual 桌面版 · 红色光晕示例"],
["Kodak Vision3 200T", "https://latentstudios.art/ritual-real/field-print.webp", "巷子里奔跑的女孩", "The Ritual 桌面版 · X100V · Kodak 2383 投影"],
];
const indexOfFilm=name=>rows.findIndex(r=>r[0]===name);
for(const [name,url,alt,label] of catalog){
 const i=indexOfFilm(name);
 if(i<0)continue;
 const source=url.startsWith(os)?os+'#photographs':studio+'ritual/';
 (samples[i]??=[]).push({url,alt,label,source});
}
const compare=["Kodak Portra 400", "Fujifilm Pro 400H", "Kodak Ektar 100", "Kodak Portra 800", "Kodak UltraMax 400", "Lucky C400"].map(name=>[indexOfFilm(name)]);
const badge=i=>!samples[i]?'暂无核实图':samples[i][0].label.split(' · ')[0];

let cat=0,idx=0,pic=0,native=false,side=false,localURL='',db;
const root=document.querySelector('#view');
const short=i=>rows[i][0].replace(/^(Fujifilm|Kodak|Ilford) /,'');
const match=()=>rows.map((_,i)=>i).filter(i=>!cat||rows[i][1].includes(categories[cat]));
function button(key,i,txt,active){return '<button data-'+key+'="'+i+'" aria-pressed="'+active+'">'+txt+'</button>'}
function render(){
 const list=match(), [film,tags,mm,f,s,title,tip,style]=rows[idx];
 const set=samples[idx]||[], sample=side?set.at(-1):set[pic];
 const intro=native?'不装 Latent 也能拍。按题材选一套佳能 JPEG 配置。':'34 款胶卷 · 15 款有官方示例 · <button class="cameraShot" data-camera>看 5D III 机内样片 →</button>';
 const steps=native?
 '关机换普通卡，设 RAW + 大优 JPEG。拍摄 3 → 照片风格 → 用户定义 → INFO.，选基础风格后调整。白平衡另设。建议先记录旧值，佳能 JPEG 与胶卷效果会有差异。':
 '关机插入已安装 Latent 的卡。设完整 RAW 或 RAW + JPEG，关闭图像确认。按 INFO 选卷，按 SET 装卷。输出选仅预览，拍后按 INFO 查看。读写灯熄灭后关机取卡，用 Ritual Companion → 照片 → 全尺寸 → 冲洗。';
 const trying=!side&&proof.enabled(idx);
 const caption=sample?'<p class="note"><b>'+film+' · '+sample.alt+'</b><br>'+sample.label+'</p>':'';
 const missing='<div class="call"><b>'+film+' · 暂无已核实样片</b><br>'+(idx===9?'同一张拱窗图在两个官网的胶卷标注冲突，已撤下。':'未找到明确标注该胶卷的 Latent 官方图片。')+'</div>';
 const img=trying?proof.markup(idx):sample?caption+'<figure><a href="'+sample.url+'" target="_blank" rel="noopener"><img referrerpolicy="no-referrer" src="'+sample.url+'" alt="'+film+' · '+sample.alt+'"><span hidden>图片暂时不可用，点此打开原图 ↗</span></a><figcaption><a href="'+sample.source+'" target="_blank" rel="noopener">核对官网图注 ↗</a> · 点图放大</figcaption></figure>':missing;
 return '<div id="rolls"><div class="switch">'+button('route',0,'Latent 胶卷',!native)+button('route',1,'佳能直出',native)+'</div><p class="note">'+intro+'</p>'+
 '<div class="chips">'+categories.map((v,i)=>button('cat',i,v,i===cat)).join('')+'</div>'+
 '<div class="selectbar"><select aria-label="'+(native?'选择拍摄主题':'选择胶卷')+'">'+list.map(i=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>'+(native?rows[i][5]+' · '+rows[i][7]:rows[i][0]+(samples[i]?'　◉':''))+'</option>').join('')+'</select>'+
 '<button data-move="-1" aria-label="上一组">‹</button><button data-move="1" aria-label="下一组">›</button></div>'+
 (native?'':'<div class="darklinks"><a href="darkroom.html?v=2#pair">左右对照成片 →</a><a href="darkroom.html?v=2#roll">电脑冲洗核对 →</a></div>')+
 '<article>'+(native?'':img)+
 (!native&&!trying&&set.length>1&&!side?'<div class="chips shots">'+set.map((v,i)=>button('pic',i,v.alt,pic===i)).join('')+'</div>':'')+
 (side?'<p class="note">The Ritual 桌面版 · 同一张人像，所用相纸也会变化。不能单独归因于胶卷。</p><div class="chips same">'+compare.map(([i])=>button('pair',i,short(i),i===idx)).join('')+'</div>':'')+
 (native?'':proof.header(idx,side)+'<hr><p class="note">Kino 推荐拍法 · 题材与参数可自行调整</p>')+'<div class="subject"><div class="k">'+(native?style:film)+'</div><h1>'+title+'</h1></div>'+
 '<div class="spec">'+[['焦段',mm+' mm'],['光圈','f/'+f],['目标快门','1/'+s+' s']].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+
 '<p>'+tip+'</p>'+(native?'<div class="call"><b>佳能照片风格</b><br>'+profiles[style]+'</div>':'')+
 '<p class="note">建议起点，非实拍 EXIF。Av + 自动 ISO，检查实际快门。'+(+s>250?'要定格动作可换 Tv，固定快门后光圈由机身决定。':'光线不足可补光或用脚架拍静物。')+'</p></article>'+
 '<details '+(native?'open':'')+'><summary>'+(native?'普通卡怎么设置':'如何装卷与电脑冲洗')+'</summary><p>'+steps+'</p>'+(native?'':'<a href="'+os+'guide/" target="_blank" rel="noopener">Latent 官方指南 ↗</a>')+'</details>'+
 (!native?'<button class="compare" data-pair="'+(side?'-1':'0')+'">'+(side?'退出对照':'同一张人像 · 对比 6 款胶卷')+'</button><details id="personal"><summary>我的样片 · '+short(idx)+'</summary><p class="note">每款可留一张本机参考图。仅保存在当前浏览器，清除站点数据会删除。请保留原图。</p><div id="localPhoto"></div><label>选取或替换照片<input type="file" accept="image/jpeg,image/png,image/webp"></label><button hidden data-remove="1">移除本机样片</button><p role="status"></p></details>':'')+
 '<h2>'+categories[cat]+' · '+list.length+' 组</h2><div class="filmGrid">'+list.map(i=>button('pick',i,(!native&&samples[i]?'<img loading="lazy" referrerpolicy="no-referrer" src="'+samples[i][0].url+'" alt="'+samples[i][0].alt+'">':'')+'<small>'+(native?rows[i][5]:badge(i))+'</small><b>'+(native?rows[i][7]:rows[i][0])+'</b><small>'+rows[i][2]+' mm　f/'+rows[i][3]+'</small>',i===idx)).join('')+'</div>'+
 '<p class="note">'+(native?'各题材提供一套佳能直出建议，切换回 Latent 可查看同题材的胶卷。':'◉ 表示官方页面明确标注该胶卷。Latent OS 未标机型的图片和 The Ritual 桌面版均仅供参考。焦段与光圈为 Kino 建议。')+'</p></div>';
}
function storage(){
 return db??=new Promise((ok,no)=>{
 const r=indexedDB.open('kino.5d3.userPrints',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('prints');
 r.onerror=()=>no(r.error);r.onsuccess=()=>ok(r.result);
 });
}
function release(){if(localURL)URL.revokeObjectURL(localURL);localURL=''}
async function local(panel,file){
 const key=rows[idx][0],status=panel.querySelector('[role=status]');
 try{
 const data=await storage(),value=await new Promise((ok,no)=>{
 const tx=data.transaction('prints',file===undefined?'readonly':'readwrite'),store=tx.objectStore('prints');
 const r=file===undefined?store.get(key):file===null?store.delete(key):store.put(file,key);
 tx.oncomplete=()=>ok(file===undefined?r.result:file);tx.onabort=()=>no(tx.error);
 });
 if(!panel.isConnected)return;
 release();const el=panel.querySelector('#localPhoto');el.replaceChildren();
 panel.querySelector('[data-remove]').hidden=!value;
 if(value){const image=new Image();image.alt=key+' · 我的样片';localURL=URL.createObjectURL(value);image.src=localURL;el.append(image)}
 status.textContent=file===undefined?'':file?'已保存到本机。':'已移除。';
 }catch{status.textContent='当前浏览器存储不可用或空间不足，未能读写样片。'}
}
function bind(){
 release();
 const el=document.querySelector('#rolls');if(!el)return;
 function change(i){idx=i;side=false;pic=0;refresh()}
 function refresh(){root.innerHTML=render();bind();window.scrollTo(0,0)}
 if(!native)proof.wire(el,idx,match(),rows,change,side);
 el.querySelector('select').onchange=e=>change(+e.target.value);
 el.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  const d=b.dataset;
  if('camera' in d){
   cat=0;proof.pause();change(indexOfFilm('Kodak Vision3 500T'));return;
  }
  if('remove' in d){local(el.querySelector('#personal'),null);return}
  if('cat' in d){cat=+d.cat;return change(match()[0])}
  if('route' in d){native=!!+d.route;return change(idx)}
  if('pick' in d){if(b.closest('.proofStrip'))proof.stay();return change(+d.pick)}
  if('move' in d){if(!native&&!side&&proof.enabled(idx))proof.stay();let l=match();return change(l[(l.indexOf(idx)+ +d.move+l.length)%l.length])}
  if('pic' in d)pic=+d.pic;
  if('pair' in d){side=+d.pair>=0;cat=0;if(side)idx=+d.pair;pic=0}
  refresh();
 };
 el.querySelectorAll('img').forEach(im=>{function error(){im.hidden=true;if(im.nextElementSibling?.tagName==='SPAN')im.nextElementSibling.hidden=false}im.onerror=error;if(im.complete&&!im.naturalWidth)error()});
 const panel=el.querySelector('#personal');
 if(panel){
  panel.ontoggle=()=>{if(panel.open)local(panel)};
  panel.querySelector('input').onchange=e=>{
   const file=e.target.files[0];if(!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)){panel.querySelector('[role=status]').textContent='请选择 JPEG、PNG 或 WebP。';return}
   local(panel,file);e.target.value='';
  };
 }
}
return {render,bind,films:rows.map(r=>r[0]),pairs:compare.map(([i])=>{
 const image=samples[i].find(item=>item.url.includes('/shelf-'));
 return {film:rows[i][0],url:image.url,paper:image.label.split(' · ')[1]};
})};
})();
