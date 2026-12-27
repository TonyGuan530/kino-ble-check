'use strict';
const phases={PICK:'选择你的 X-T4',LOCAL:'检查本机加密存储',WAIT_PAIR:'等候配对注册信号',CONNECT:'核对机身与固件',IDENTIFY:'向机身登记 Kino',CONFIRM:'请确认相机上的连接',SUBSCRIBE:'订阅备份状态',REQUEST:'等待机身准备备份',RECEIVE:'正在接收设置',VERIFY:'核对分包及文件长度',PARSE:'解析 C1–C7',STORE:'加密保存本次读回'};
const errors={NotFoundError:'没有选择相机。请确认 USB 已拔出、XApp 已退出。',NotAllowedError:'Bluefy 没有获得蓝牙权限。',SecurityError:'蓝牙访问被拒绝，未继续。',NetworkError:'连接中断或机身未响应。请保持相机唤醒，勿重置配对。',MODEL:'未确认 X-T4，已停止。',FIRMWARE:'当前仅匹配 X-T4 固件 2.12。',BROWSER:'请使用 Bluefy 在 HTTPS 下打开。',WATCH:'未能启动所选设备的广播监听。',NO_PAIR_FIELD:'未收到可用的现场注册数据，未进行登记。请保留现有 XApp 配对。',NO_ADVERT:'未收到本次注册广播。不要删除原有配对。',LOCAL:'此浏览器未能安全保存数据。请在非隐私窗口中使用。',DEVICE_ID:'无法将配对与当前设备绑定。',HIDDEN:'页面已切到后台，读取已停止。',CANCEL:'已取消。',STOP:'已停止。',NO_INFLATE:'浏览器缺少设置文件的解压能力。',NO_SERVICE:'机身未提供所需服务。',NO_INTERFACE:'所选机身的接口与 X-T4 记录不符。',NOT_READY:'机身没有确认本次备份就绪，未取文件。',NOT_PAIRED:'没有找到这台设备的 Kino 本地配对。首次使用请先登记。',CHECKSUM:'传输校验未通过，已丢弃本次数据。',TIMEOUT:'本次操作超时，没有重发。',LINK_LOST:'连接中断，本次数据已丢弃。',TX_TIMEOUT:'等候分包超时，备份不完整。',C7_REQUIRED:'需要先读到非空的 C7。',UNKNOWN_FIELDS:'档位有未确认的参数，无法生成可靠对比。'};
let current=null,lastReport='',source='',stamp='',paired=false;
function mark(s){try{localStorage.setItem('kino.paired.v3',s?'1':'0')}catch{}paired=s}
try{paired=localStorage.getItem('kino.paired.v3')==='1'}catch{}
function panel(){
 if(busy)return;
 modal('<div class="pad"><small>X-T4　/　BLUEFY</small><h2>读取相机设置</h2><p>关闭 XApp，拔掉 USB，保持此页面在前台。只在自己的机身上操作。Kino 会请求并读取整份设置备份，在本机加密保存。不会写入或恢复配方。</p><button class="primary" id="resume">已登记 · 连接并读取七档</button><details '+(!paired?'open':'')+'><summary>首次连接 · 登记本机</summary><p>请在相机菜单进入「蓝牙/智能手机设置 → 配对注册」。新登记可能占用机身配对位置或影响 XApp。不要重置配对列表。请在设备选择框中关闭后台连接，只选择自己的 X-T4。</p><button id="pairNow" class="primary">选择 X-T4 并确认登记</button></details><p>设置和配对资料不会上传。清除浏览器网站数据会丢失本地备份及本机记录。</p><button class="sub" id="old">查看上次备份</button><button class="sub" id="forget">清除本机配对资料和备份</button></div>');
 $('resume').onclick=e=>{if(e.isTrusted)start(false)};
 $('pairNow').onclick=e=>{if(e.isTrusted)start(true)};
 $('old').onclick=async()=>{
  try{
   const ref=localStorage.getItem('kino.last.v3');
   if(!ref)throw Error();
   const raw=await KinoLocal.last(ref);
   try{const records=XT4.read(raw);update(records,'历史备份');close()}finally{raw?.fill(0)}
  }catch{msg('没有可用的手机备份','未连接相机，未更改任何档位。')}
 };
 $('forget').onclick=async()=>{
  if(!confirm('仅清除 Kino 本机的登记记录和备份？不会删除相机上的配对。这项操作不可撤销。'))return;
  try{await KinoLocal.clear();mark(false);localStorage.removeItem('kino.last.v3');snap=null;source='';close();drawSlots();toast('本机资料已清除')}catch{msg('未能清除本机资料')}
 }
}
function update(records,from){
 snap={Recipes:records};source=from;stamp=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});drawSlots()
}
function permit(which){
 return new Promise(resolve=>{
  if(!current||current.signal.aborted)return resolve(false);
  const ctl=current;
  const pair=which==='PAIR';
  $('prompt').textContent=pair?'请在自己的 X-T4 上确认已进入「配对注册」，同意登记 Kino 并在本机保存设置备份。':'确认机身已接受 Kino，退出菜单回到拍摄画面。若提示不明，请停止。';
  $('allow').textContent=pair?'我已进入配对注册，允许登记':'已确认 · 读取设置备份';
  $('allow').hidden=false;
  function done(ok){ctl.signal.removeEventListener('abort',cancel);$('allow').hidden=true;$('allow').onclick=null;$('prompt').textContent='';resolve(ok)}
  function cancel(){done(false)}
  ctl.signal.addEventListener('abort',cancel,{once:true});
  $('allow').onclick=e=>{if(e.isTrusted)done(true)}
 })
}
async function start(register){
 if(busy)return;
 busy=true;snap=null;source='';chosen=-1;drawSlots();drawGrid();$('x').hidden=true;
 modal('<div class="pad"><small>FUJIFILM X-T4　/　只读备份</small><h2 id="step">选择设备</h2><p id="prompt"></p><button id="allow" hidden class="primary"></button><button class="sub" id="abort">停止</button></div>');
 const steps=[];
 current=new KinoLink.Session((k,n)=>{
  const text=phases[k]||'请稍候';
  $('step').textContent=text+(k==='RECEIVE'?' · '+n:'');
  if(steps.at(-1)!==k)steps.push(k)
 });
 $('abort').onclick=()=>current?.halt();
 try{
  const {slots,ref}=await current.run(register,permit);
  mark(true);try{localStorage.setItem('kino.last.v3',ref)}catch{}
  update(slots,'蓝牙读回');lastReport=steps.join(' / ')+' / OK';
  $('sheet').close();toast('已读取七个档位 · 未改写机身')
 }catch(e){
  const code=Object.hasOwn(errors,e.message)?e.message:['NotFoundError','NotAllowedError','NetworkError','NotSupportedError','SecurityError','AbortError'].includes(e.name)?e.name:/^[A-Z_]{2,30}$/.test(e.message)?e.message:'INVALID';
  lastReport=steps.join(' / ')+' / '+code;
  msg('未完成七档读取',errors[code]||('已停止在「'+(phases[current.stage]||'读取')+'」。没有写入配方。'));
  const small=document.createElement('small');small.style.userSelect='text';small.textContent=lastReport;$('detail').firstChild.append(small)
 }finally{current=null;busy=false;$('x').hidden=false;drawSlots()}
}
const fieldNames={CameraName:'机身名',film:'胶片模拟',prio:'范围优先',range:'动态范围',hi:'高光',lo:'阴影',wb:'白平衡',temp:'色温',red:'R 偏移',blue:'B 偏移',nr:'降噪',sharp:'锐度',color:'色彩',cc:'彩色效果',fx:'FX 蓝色',wc:'冷暖',mg:'洋红绿色',clarity:'清晰度',grain:'颗粒'};
function showVal(k,v){if(v===null)return '未识别';return k==='film'?films[v]:['hi','lo','sharp','color','wc','mg','clarity'].includes(k)?v/10:v}
function previewC7(){
 if(!snap||queue[6]<0)return panel();
 try{
  const plan=KinoPlan.preview(snap.Recipes,7,catalog[queue[6]].r);
  modal('<div class="pad"><small>'+source+'　/　C7</small><h2>替换预览 · 尚未写入</h2><p>仅在手机上对比。'+(plan.demo?'实验款保留其余字段。':'下列为目标配方值。')+'</p>'+
   (plan.delta.map(d=>'<div class="row"><span>'+esc(fieldNames[d.key])+'</span><b>'+esc(showVal(d.key,d.from))+' → '+esc(showVal(d.key,d.to))+'</b></div>').join('')||'<p>没有差异</p>')+
   '<p>此版本未启用恢复。相机未被改写。</p><button class="primary" id="back">返回配方库</button></div>');
  $('back').onclick=close
 }catch(e){msg('未生成预览',errors[e.message]||'档位内容未确认。')}
}
$('sync').onclick=previewC7;$('connect').onclick=panel;
$('help').onclick=()=>msg('Kino · 直连开发版','首次在机身配对注册，后续点连接读取。橙框是手机草稿，不代表机身已更改。拖入 C7 后可对比。例图为本地模拟色调。当前版本不执行相机恢复。');
$('change').onclick=$('model').onclick=()=>{if(!busy){$('main').hidden=true;$('intro').hidden=false;snap=null;scrollTo(0,0)}};
document.documentElement.style.setProperty('--cover','url('+photos.lake+')');
$('enter').onclick=e=>{
 if(!e.isTrusted)return;
 $('intro').hidden=true;$('main').hidden=false;drawGrid();drawSlots();scrollTo(0,0);
 if(paired&&available())start(false)
};
function available(){return window.top===window.self&&window.isSecureContext&&navigator.bluetooth?.requestDevice}
window.addEventListener('blur',()=>{if(drag)endDrag({pointerId:drag.id},false)});
