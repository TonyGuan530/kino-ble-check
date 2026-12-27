'use strict';
(() => {
const tabs=['场景','直出色彩','快门','对焦按键','体检','选卷'];
const nav=document.querySelector('nav'), view=document.querySelector('#view');
const scenes=[
 ['C1','日常','人像与街拍','Av','f/4','1/125','100–6400','最低快门','拍人对准近侧眼睛。人物在走动时把最低快门改为 1/250 秒，跑动就切 C2。','单次 ONE SHOT · 单点自动对焦','静音单拍 · 评价测光','人像或用户定义 1 · 自动白平衡','拍摄 2 → ISO 感光度设置 → 自动 ISO 范围、最低快门速度。达到 ISO 上限后，快门仍可能放慢。'],
 ['C2','抓拍','运动与宠物','Tv','自动','1/1000','100–12800','快门','光圈值闪烁说明当前曝光有困难。太暗时先补光，或把快门放慢到 1/500 秒。','AI SERVO · 区域自动对焦 · Case 1','高速连拍 · 评价测光','标准 · 自动白平衡','AF 2 → 第一张对焦优先，第二张同等优先。背景容易抢焦时，改为单点扩展。'],
 ['C3','静物','桌面与微距','Av','f/8','2 秒','100','自拍延时','以脚架或稳固桌面为前提。移动手办和灯光调构图，放大实时显示检查眼睛或刻字。','单次 ONE SHOT · 单点，微距可切 MF','2 秒自拍 · 评价测光','中性或用户定义 2 · 自动白平衡','EF 24–70mm f/4L IS USM 可在 70mm 端按住微距开关转入黄色区，最高约 0.7×。镜头开关要手动复位。'],
 ['M','夜景','城市与光轨','M','f/8','2 秒','100','起始快门','架稳相机。灯牌过亮缩到 1 秒或 1/2 秒，车轨太短试 4 秒。拍夜间人像请用 C1。','实时显示放大对焦 · 必要时切 MF','2 秒自拍 · 观察高光警告','标准或用户定义 3 · 约 3800 K 起试','长时间曝光降噪先选自动。启用时可能额外等待接近曝光本身的时长。超过 30 秒用 B 门与快门线。']
];
const recipes=[
 ['柔和人像','人像','3 / −1 / −1 / 0','窗边人像，保留皮肤层次。脸偏暗时先试 +1/3 EV，注意别让额头过曝。'],
 ['晴日街景','风光','3 / −1 / +1 / 0','晴天建筑和绿植。红色已经太艳时把饱和度调回 0。还原商品颜色优先选中性。'],
 ['黑白街头','单色','锐度 4 · 反差 +1','滤镜选橙，色调选无。蓝天变暗、云层更突出。人像反差太重就换黄色滤镜。']
];
const box=(title,body)=>'<div class="panel"><h3>'+title+'</h3>'+body+'</div>';
const lines=rows=>rows.map(([a,b])=>'<div class="line"><b>'+a+'</b><span>'+b+'</span></div>').join('');
const details=(title,text)=>'<details><summary>'+title+'</summary><p>'+text+'</p></details>';
const head=(num,title,p)=>'<div class="k">'+num+'</div><h1>'+title+'</h1><p>'+p+'</p>';
let tab=0,mode=0;
const key='kino.canon5d3.guide.v1';
let saved={},persist=true;
try{let obj=JSON.parse(localStorage.getItem(key)||'{}');if(obj && typeof obj==='object'&&!Array.isArray(obj))saved=obj;localStorage.setItem(key,JSON.stringify(saved))}catch{persist=false}
function keep(){try{localStorage.setItem(key,JSON.stringify(saved))}catch{persist=false}}
function checklist(id,rows){
 const checks=rows.map(([a,b],i)=>'<label><input type="checkbox" data-key="'+id+i+'" '+(saved[id+i]?'checked':'')+'><span><b>'+a+'</b>'+b+'</span></label>').join('');
 return '<div class="row"><h2>手动核对 <small id="progress" aria-live="polite"></small></h2><button id="reset">清除本页勾选</button></div><div class="panel">'+checks+'</div><p class="note" id="memo"></p>';
}
function count(){
 const all=Array.from(view.querySelectorAll('input'));
 if(!all.length)return;
 document.querySelector('#progress').textContent=all.filter(c=>c.checked).length+' / '+all.length;
 document.querySelector('#memo').textContent=(persist?'勾选仅保存在当前浏览器。':'浏览器禁止存储，刷新后勾选会丢失。')+'须在相机上实际设置。';
}
function dial(label){
 let ticks='';
 for(let i=0;i<40;i++)ticks+='<path d="M70 12v'+(i%5?5:10)+'" transform="rotate('+i*9+' 70 70)"/>';
 return '<svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="63" fill="#10332a" stroke="#638578"/><g stroke="#bbcebd" stroke-width="1.5">'+ticks+'</g><circle cx="70" cy="70" r="41" fill="#1c493b"/><text x="70" y="81" fill="#fff9ed" font-family="Arial" font-size="30" font-weight="bold" text-anchor="middle">'+label+'</text><path d="M15 62l13 8-13 8z" fill="#ff8052"/></svg>';
}
function scene(){
 const [slot,,title,base,ap,ss,iso,what,tip,af,drive,style,extra]=scenes[mode];
 const modes=scenes.map(([a,b],i)=>'<button data-mode="'+i+'" aria-pressed="'+(i===mode)+'"><b>'+a+'</b>'+b+'</button>').join('');
 const rows=[['画质','完整 RAW + 大优 JPEG · sRGB'],['曝光',base+' · 光圈 '+ap+' · '+what+' '+ss+(ss.includes('/')?' 秒':'')+' · ISO '+(iso.includes('–')?'自动 ':'')+iso],['对焦',af],['驱动与测光',drive],['照片风格',style]];
 if(mode!==3)rows.push(['最后在机身注册','设置 4 → 自定义拍摄模式 → 注册设置 → '+slot]);
 return '<div class="modes">'+modes+'</div><div class="hero">'+dial(slot)+'<div class="k">'+slot+'　/　'+base+' 档</div><h1>'+title+'</h1><div class="readout">'+[['光圈',ap],[what,ss],[iso.includes('–')?'自动 ISO':'ISO',iso]].map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div></div><div class="call">'+tip+'</div><p>'+extra+'</p>'+
 details('第一次设置？先看这里','建议先记录已有档位。转到 '+base+' 档，按 Q 设置常用参数，确认曝光补偿归零、包围和 HDR 关闭。'+(mode===3?'M 是临时设置，不注册到 C 档。':'再按下面清单逐项设置并注册。注册会覆盖对应旧档，建议关闭“自动更新设置”。转盘切走再切回来，复核参数。')+' 参见手册第 130、338–340 页。')+
 checklist('s'+mode+'-',rows)+'<p class="note">C1–C3 记拍摄设置，用户定义 1–3 记色彩。两组可任意搭配。这里的数值是建议起点。</p>';
}
function colour(){return head('01 — JPEG','按快门就有颜色','选 RAW + 大优 JPEG。佳能 JPEG 直接带照片风格，CR2 留给 Latent 在电脑上另行处理。')+
 '<div class="call">拍摄 3 → 照片风格 → 用户定义 1–3 → INFO. 详细设置 → 选基础风格，再调参数。先记下旧值。彩色参数顺序为锐度 / 反差 / 饱和度 / 色调。</div>'+
 recipes.map(([a,b,c,d],i)=>box('用户定义 '+(i+1)+'　'+a,lines([['基础风格',b],['起始参数',c]])+'<p>'+d+'</p>')).join('')+
 '<h2>原厂玩法</h2>'+details('单色滤镜与调色','黄色让白云醒目，橙色加深蓝天，红色效果更强，绿色提亮树叶。调色另选褐、蓝、紫或绿。单色 JPEG 无法恢复原色，保留 RAW。')+
 details('一按三色 · 白平衡包围','在白平衡偏移/包围界面，转后拨轮沿蓝/琥珀方向设 ±2，一次快门比较三种色温。拍完归零。它会增加写卡量，别和 HDR 或多重曝光一起用。')+
 details('一景三曝 · HDR','机背创意照片键 → HDR 模式。静态窗景从自动范围、自然、仅限 1 张、保存所有图像开始。手持启用自动图像对齐。还可试标准绘画、浓艳绘画、油画和浮雕画。三张合成 JPEG，运动可能重影。')+
 details('两次曝光 · 霓虹人像','创意照片键 → 多重曝光 → 开（功能/控制）→ 明亮 → 2 次 → 所有图像 → 仅限 1 张。先拍暗背景侧脸，再把霓虹放在暗部。明亮保留较亮部分，黑暗反过来，平均适合柔和重叠。')+
 '<p class="note">这些配方是建议值。先用普通卡试机内合成，尚未验证 Latent 对合成模式的兼容性。手册第 131–143、175–184 页。</p>'}
function shutter(){return head('02 — DRIVE','快门和驱动怎么选','按机顶 AF·DRIVE，转背面大拨轮选驱动，转快门旁主拨盘选对焦模式。驱动决定一次拍几张，快门速度决定运动模糊。')+
 box('取景器拍摄',lines([['单拍','一次一张，适合摆拍和静物。'],['静音单拍','展览、安静场合。仍有机械声，响应可能稍慢。'],['低速连拍','最高约 3 张/秒，适合表情变化。'],['静音连拍','最高约 3 张/秒，适合仪式现场。'],['高速连拍','最高约 6 张/秒，用短连拍抓动作。光线、对焦与缓存会限制速度。'],['自拍','2 秒适合脚架防抖，10 秒适合合影。']]))+
 box('快门速度起点',lines([['1/125 秒','手持静态人像。'],['1/250 秒','走路、街拍。'],['1/1000 秒','奔跑或宠物。'],['1/30 秒','Tv 档跟随运动方向平移，试出背景拉丝。'],['B 门','按住期间曝光，适合超过 30 秒的光轨。搭配脚架和快门线。']]))+
 details('实时显示的静音模式 1 / 2','模式 1 可连拍。模式 2 只拍单张，保持按下让部分机械声推迟到松开时。闪光时无法静音，非佳能闪光灯请关闭静音实时显示。')+
 details('按完快门出现 BUSY','先看存储卡灯和连拍剩余量。长时间曝光降噪也可能增加等待。Latent 的冲洗队列在另一套流程里，日常可把输出设为仅预览，留到电脑批量处理。')+
 '<p class="note">手册第 114–115、146–147、174、208 页。<a href="https://os.latentritual.com/guide/" target="_blank" rel="noopener">Latent 使用说明</a></p>'}
function focus(){return head('03 — AF','让常用动作少按一步','先保留半按快门对焦。一次只改一个操作，确认顺手再注册到 C 档。')+
 box('先调这三项',lines([['摇杆选点','自定义功能 → 自定义控制按钮 → 多功能控制钮 → 直接选择自动对焦点。按 INFO. 可选按下回到中央点。'],['横竖独立','AF 4 → 与方向链接的自动对焦点 → 分别选择。横拍、手柄向上、手柄向下分别放好焦点。'],['静物合焦','AF 3 → 单次自动对焦释放优先 → 对焦优先。低光下可能等合焦后才释放快门。']]))+
 box('AI Servo 追焦',lines([['Case 1','移动主体的通用起点。'],['Case 2','人群穿过镜头时，尽量跟住原来的主体。'],['Case 3','希望快速转向刚进入对焦点的新主体。'],['Case 4','主体突然加速或停下。'],['Case 5','主体左右上下跑动，配合扩展点或区域。'],['Case 6','变向又变速，用扩展点或区域。']]))+
 details('右手操作 · 快速换区域','按机背右上角的自动对焦点选择键，再按 M-Fn 循环。若缺少扩展模式，在 AF 4 的“选择自动对焦区域选择模式”中勾选。')+
 details('可选 · 后键对焦','自定义控制按钮里，把半按快门设为“开始测光”，AF-ON 设为“测光和自动对焦启动”。此后按 AF-ON 才会对焦。想恢复就把半按快门改回测光和自动对焦。')+
 details('星标菜单 · 只放六项','我的菜单设置 → 注册到我的菜单。建议放 ISO 感光度设置、照片风格、白平衡偏移/包围、长时间曝光降噪、HDR 模式、多重曝光。我的菜单独立于 C1–C3。')+
 '<p class="note">手册第 87–105、327–333、337–340 页。</p>'}
function health(){return head('04 — CHECK','机身自检','逐项实测后再勾选。这里记录检查进度，不会自动读取相机或判定故障。')+checklist('h-',[
 ['电池信息 · 设置 3','查看充电性能等级。这里的快门次数会随充电重置，不代表机身总次数。'],
 ['存储与时间','核对机身日期、时区和记录卡。确认能写入并回放 RAW + JPEG，关闭未装存储卡释放快门。'],
 ['灰尘筛查','对均匀白墙用 f/16、ISO 100 失焦拍两张，换墙面后找固定位置的暗斑。不要直对太阳。'],
 ['暗场筛查','盖镜头盖并遮住取景器，M 档 ISO 800、1 秒拍两张。固定亮点仅是线索，热噪点不等于永久坏点。'],
 ['广角与长焦','脚架、明亮环境、f/4，分别用 24 和 70mm 对准平面细节。每端重新对焦拍三张，比较取景器中央单点与实时显示放大手动对焦。'],
 ['对焦微调','只在多次出现同方向前后偏移时再考虑按镜头微调 W/T，先记录原值。无证据不改。'],
 ['按键与回放','检查两个拨轮、摇杆、AF-ON、快门半按与全按。切换档位，确认取景器和机顶屏显示正确。']
 ])+'<p class="note">手册第 106–111、296–301、344 页。机身总快门数不能从照片编号推算。</p>'}
function render(){
 nav.innerHTML=[0,5,1,2,3,4].map(i=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+tabs[i]+'</button>').join('');
 view.innerHTML=[scene,colour,shutter,focus,health,rollGuide.render][tab]();rollGuide.bind();if(tab!==5)count();
}
function load(){
 const m=/^#([0-5])-([0-3])$/.exec(location.hash);
 tab=m?+m[1]:0;mode=m?+m[2]:0;render();window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.closest('#rolls'))return;
 if(b.id==='reset'){view.querySelectorAll('input').forEach(c=>{c.checked=false;delete saved[c.dataset.key]});keep();count();return}
 const dest='#'+(b.dataset.tab??tab)+'-'+(b.dataset.mode??mode);
 if(location.hash===dest)window.scrollTo(0,0);else location.hash=dest
});
view.addEventListener('change',e=>{if(tab!==5&&e.target.dataset.key){saved[e.target.dataset.key]=e.target.checked;keep();count()}});
window.addEventListener('hashchange',load);load();
})();
