'use strict';
const phases={LINK_AP:'接收相机连接状态',LINK_TRANSFER:'接收传输状态',LINK_CLOCK:'订阅机身通知',LINK_LOCATION:'订阅机身通知',LINK_CAMERA:'等待机身连接',SAVE_PENDING:'登记请求已发出',IDLE:'正在准备读取',PREVIOUS_READY:'核对上次备份状态',REQUEST_ACK:'等待本次备份就绪',RECHECK:'核对机身备份状态',VIS_PAUSE:'正在等页面恢复显示',PAGE_PAUSE:'配对等待已暂停',SAVE_PAIR:'在本机加密保存登记记录',RECALL:'正在查找已登记的 X-T4',PICK:'选择附近的 X-T4',LOCAL:'检查本机加密存储',WAIT_PAIR:'等候配对注册信号',CONNECT:'连接相机',CHECK_MODEL:'确认 X-T4 机型',CHECK_FW:'核对机身固件',IDENTIFY:'向机身登记 Kino',CONFIRM:'请确认相机上的连接',SUBSCRIBE:'订阅备份状态',REQUEST:'等待机身准备备份',RECEIVE:'正在接收设置',VERIFY:'核对分包及文件长度',PARSE:'解析 C1–C7',STORE:'加密保存本次读回'};
const errors={SHORT_FRAME:'这个数据包没有收全，已停止读取。',FRAME_SIZE:'数据包超过机身接口的已知长度，已停止读取。',PAYLOAD_SIZE:'数据包标出的有效长度异常，已停止读取。',FRAME:'机身返回的数据包缺少完整包头。',ORDER:'机身数据包不连续，本次备份未保存。',TRAILER:'末包缺少校验值，本次备份未保存。',END:'没有收到完整的末包或文件信息。',META_SIZE:'文件信息和收到的数据长度不符。',ZLIB:'未识别备份压缩格式。',EXPANDED:'解压后的文件长度不符合 X-T4 设置备份格式。',NotFoundError:'未选择 X-T4。确认 USB 已拔出、XApp 已退出。若列表里没看到自己的相机，可手动查找。',NotAllowedError:'Bluefy 没有获得蓝牙权限。',SecurityError:'蓝牙访问被拒绝，未继续。',NetworkError:'连接中断或机身未响应。请保持相机唤醒，勿重置配对。',MODEL:'所选机身的型号与 X-T4 不符，未发起登记。',MODEL_PRODUCT:'机身返回了其他产品编号，未发起登记。',MODEL_EMPTY:'相机尚未返回型号。请确认相机开机并保持配对注册画面。',MODEL_FORMAT:'机身型号的编码无法识别，未发起登记。',FW_FORMAT:'已确认 X-T4，固件版本的编码无法识别。',FW_EMPTY:'已确认 X-T4，机身尚未返回固件版本。',FIRMWARE:'当前仅匹配 X-T4 固件 2.12。',BROWSER:'请使用 Bluefy 在 HTTPS 下打开。',WATCH:'无法启动广播监听。检查 Bluefy 设置中的 Enable BLE Advertisements。',WATCH_TIMEOUT:'Bluefy 没有确认启动监听。请确认 Enable BLE Advertisements 已开启并重新打开网页。',EVENT_DEVICE:'收到广播，但无法核实来自所选 X-T4。已停止登记。',NOT_REGISTRATION:'收到信号，但机身未提供配对注册广播。请检查机身是否处于「配对注册」。',NO_PAIR_FIELD:'已收到相机广播，Bluefy 没有提供厂商数据。未发起登记。',AD_EMPTY:'已收到相机广播，但厂商数据为空。未发起登记。',AD_VENDOR:'未能核对富士厂商标识，已停止登记。',AD_UNTAGGED:'广播没有可核对的厂商标识，已停止登记。',AD_TYPE:'Bluefy 返回了尚未支持的数据格式，已停止登记。',PAIR_FORMAT:'这台 X-T4 提供了尚未支持的注册格式。已停止登记。',NO_ADVERT:'没收到广播。请在 Bluefy 设置打开 Enable BLE Advertisements，确认相机停在「配对注册」。无需删除现有配对。',LOCAL:'此浏览器未能安全保存数据。请在非隐私窗口中使用。',DEVICE_ID:'无法将配对与当前设备绑定。',VIS_STOP:'浏览器报告网页不可见，本次连接已停止。没有自动重发请求。',PAGE_LEFT:'浏览器发出了页面离开信号，已断开本次连接。没有自动重发请求。',PAIR_EXPIRED:'等待配对的时间已到。相机尚未登记。请确认机身仍在配对注册画面后再连接。',PAIR_INTERRUPTED:'浏览器多次中断显示。已停止等待，尚未发出登记请求。请重新打开 Kino。',CANCEL:'已取消。',STOP:'已停止。',NO_INFLATE:'浏览器缺少设置文件的解压能力。',NO_SERVICE:'机身未提供所需服务。',NO_INTERFACE:'所选机身的接口与 X-T4 记录不符。',NOT_READY:'机身没有确认本次备份就绪，未取文件。',NOT_PAIRED:'没有找到这台设备的 Kino 本地配对。首次使用请先登记。',CHECKSUM:'传输校验未通过，已丢弃本次数据。',TIMEOUT:'本次操作超时，没有重发。',LINK_LOST:'连接中断，本次数据已丢弃。',TX_TIMEOUT:'等候分包超时，备份不完整。',C7_REQUIRED:'需要先读到非空的 C7。',UNKNOWN_FIELDS:'档位有未确认的参数，无法生成可靠对比。'};
let current=null,lastReport='',source='',stamp='',paired=false;
function mark(s){try{localStorage.setItem('kino.verified.v6',s?'1':'0')}catch{}paired=s}
try{paired=localStorage.getItem('kino.verified.v6')==='1'}catch{}
function rememberPending(ref){try{localStorage.setItem('kino.pending.v6',ref)}catch{}}
function pendingRef(){try{return localStorage.getItem('kino.pending.v6')||(localStorage.getItem('kino.paired.v3')==='1'&&localStorage.getItem('kino.last.v3'))||''}catch{return ''}}
function rememberCamera(ref){
 mark(true);refreshIntro();try{localStorage.setItem('kino.last.v3',ref);localStorage.removeItem('kino.pending.v6');localStorage.removeItem('kino.paired.v3')}catch{}
}
function panel(){
 if(busy)return;
 modal('<div class="pad"><small>X-T4　/　BLUEFY</small><h2>读取相机设置</h2><p>关闭 XApp，拔掉 USB，保持此页面在前台。只在自己的机身上操作。Kino 会请求并读取整份设置备份，在本机加密保存。不会写入或恢复配方。</p><button class="primary" id="resume">Kino 已登记 · 连接并读取七档</button><details '+(!paired?'open':'')+'><summary>首次连接 · 登记 Kino</summary><p>Bluefy 设置需打开 Enable BLE Advertisements。只在 XApp 配对过，也需要先登记 Kino。请在相机菜单进入「蓝牙/智能手机设置 → 配对注册」。新登记可能占用机身配对位置或影响 XApp。不要重置配对列表。请在设备选择框中关闭后台连接，只选择自己的 X-T4。</p><button id="pairNow" class="primary">选择 X-T4 并确认登记</button></details><p>设置和配对资料不会上传。清除浏览器网站数据会丢失本地备份及本机记录。</p><button class="sub" id="old">查看上次备份</button><button class="sub" id="forget">清除本机配对资料和备份</button></div>');
 $('resume').hidden=!paired;
 $('old').hidden=!paired&&!pendingRef();
 if(pendingRef()){
  const btn=document.createElement('button');btn.className='sub';btn.id='verifyExisting';
  btn.textContent='机身已有 Kino · 验证读取';btn.className='primary';
  btn.onclick=e=>{if(e.isTrusted)start(false,{pending:true})};
  const first=$('pairNow').closest('details');
  first.open=false;first.before(btn);
  $('detail').querySelector('h2').textContent='验证 X-T4 的七个档位';
  $('detail').querySelector('p').textContent='如果机身配对目标已是 Kino，请回到拍摄画面，拔掉 USB，退出 XApp。点下方按钮读取机身设置，不会改写配方。';
 }
 if(lastReport)reportButton($('detail').firstChild,lastReport);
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
  try{await KinoLocal.clear();KinoLink.forget();mark(false);refreshIntro();localStorage.removeItem('kino.last.v3');localStorage.removeItem('kino.pending.v6');localStorage.removeItem('kino.paired.v3');snap=null;source='';close();drawSlots();toast('本机资料已清除')}catch{msg('未能清除本机资料')}
 }
}
function update(records,from){
 snap={Recipes:records};source=from;stamp=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});drawSlots()
}
function permit(which){
 return new Promise(resolve=>{
  if(!current||current.signal.aborted)return resolve(false);
  const ctl=current;
  $('step').textContent='登记并读取 X-T4';
  $('prompt').textContent='请在自己的相机进入「配对注册」。新登记可能占用配对位置或影响 XApp。授权后请留在相机的配对画面，若机身询问，请核对 Kino 后在机身确认。Kino 只读取备份，在手机加密保存。';
  $('allow').textContent='已进入配对注册，允许登记并读取';
  $('allow').hidden=false;
  function done(ok){ctl.signal.removeEventListener('abort',cancel);$('allow').hidden=true;$('allow').onclick=null;$('prompt').textContent='';resolve(ok)}
  function cancel(){done(false)}
  ctl.signal.addEventListener('abort',cancel,{once:true});
  $('allow').onclick=e=>{if(e.isTrusted)done(true)}
 })
}
function reportButton(area,text){
 const small=document.createElement('small');small.style.userSelect='text';small.style.webkitUserSelect='text';small.textContent=text;small.style.marginTop='12px';area.append(small);
 const copy=document.createElement('button');copy.className='sub';copy.textContent='复制步骤和结果码';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);copy.textContent='已复制'}catch{const r=document.createRange();r.selectNodeContents(small);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);copy.textContent='请长按选中文字复制'}};
 area.append(copy)
}
const titles={REQUEST_ACK:'已发出请求，备份未就绪',RECHECK:'未收到本次备份',IDLE:'连接已结束',PREVIOUS_READY:'连接已结束',SAVE_PENDING:'登记待验证',VIS_PAUSE:'配对等待已结束',PAGE_PAUSE:'配对等待已结束',SAVE_PAIR:'登记记录未能保存',RECALL:'暂时找不到上次的机身',START:'页面尚未准备好',PICK:'未选中相机',LOCAL:'尚未开始连接',WAIT_PAIR:'未完成配对登记',CONNECT:'未能连接相机',CHECK_MODEL:'未能确认 X-T4',CHECK_FW:'未能确认固件版本',IDENTIFY:'机身登记未完成',CONFIRM:'登记尚未确认',SUBSCRIBE:'未能订阅备份通知',REQUEST:'机身尚未确认备份就绪',RECEIVE:'备份未完整传输',VERIFY:'备份校验没有通过',PARSE:'无法解析七档',STORE:'备份未能保存'};
async function start(register,options={}){
 if(!available())return msg('请在 Bluefy 打开','网页需要蓝牙权限。也可关闭此提示直接浏览 48 套配方。');
 if(busy)return;
 busy=true;snap=null;source='';chosen=-1;drawSlots();drawGrid();$('x').hidden=true;
 modal('<div class="pad"><small>FUJIFILM X-T4　/　只读备份</small><h2 id="step">选择设备</h2><p id="prompt"></p><button id="allow" hidden class="primary"></button><button id="continuePair" hidden class="primary">继续等待这台 X-T4</button><button class="sub" id="abort">停止</button></div>');
 const steps=[];
 current=new KinoLink.Session((k,n)=>{
  const text=phases[k]||'请稍候';
  $('step').textContent=text+(k==='RECEIVE'?' · '+n:'');
  const pause=k==='VIS_PAUSE'||k==='PAGE_PAUSE';
  $('continuePair').hidden=!pause;
  const hints={empty:'已发现相机，正在等待配对注册信号。请让相机停在配对注册画面。',mode:'已收到信号。请确保相机停在「配对注册」画面。',listening:'仍在等广播。请保持 Bluefy 在前台，确认相机仍在「配对注册」。',resumed:'已恢复等待刚才选中的 X-T4，无需重新选择。'};
  $('prompt').textContent=pause?'浏览器暂停了页面显示。回来后会自动继续。如果还停在这里，可点下方按钮。':k==='WAIT_PAIR'?(hints[n]||'保持 Bluefy 在前台，等待相机的注册广播。最多 30 秒。'):'';
  if(k.startsWith('LINK_')||['SUBSCRIBE','SAVE_PENDING','REQUEST','REQUEST_ACK','RECHECK'].includes(k))$('prompt').textContent='请保持相机开机。若机身询问，只在机身确认 Kino。等待自动读取，无需手动退出。';
  if(steps.at(-1)!==k)steps.push(k)
 });
 $('continuePair').onclick=e=>{
  if(e.isTrusted&&current?.continuePair?.()===false)$('prompt').textContent='Bluefy 仍在报告页面不可见。请保持这个标签页打开，等待恢复。'
 };
 $('abort').onclick=()=>current?.halt();
 try{
  let last='';try{if(!register)last=localStorage.getItem('kino.last.v3')||''}catch{}
  if(options.pending){last=pendingRef();if(!last)throw Error('NOT_PAIRED')}
  const {slots,ref}=await current.run(register,permit,{...options,last,onPending:rememberPending});
  rememberCamera(ref);
  update(slots,'蓝牙读回');lastReport=steps.join(' / ')+' / OK';
  $('sheet').close();toast('已读取七个档位 · 未改写机身')
 }catch(e){
  const code=Object.hasOwn(errors,e.message)?e.message:['NotFoundError','NotAllowedError','NetworkError','NotSupportedError','SecurityError','AbortError'].includes(e.name)?e.name:/^[A-Z_]{2,30}$/.test(e.message)?e.message:'INVALID';
  const shape=['RECEIVE','VERIFY','PARSE'].includes(current.stage)?current.frameNote:null;
  lastReport=steps.join(' / ')+' / '+code+(shape?' / '+shape:'');
  msg(code==='NOT_PAIRED'?'请先在 Kino 登记相机':titles[current.stage]||'未完成七档读取',errors[code]||('已停止在「'+(phases[current.stage]||'读取')+'」。没有写入配方。'));
  if(current.stage==='PICK'||current.stage==='RECALL'||(current.stage==='CONNECT'&&!register&&!steps.includes('PICK'))){
   const action=document.createElement('button');action.className='primary';
   const chooseAll=current.stage==='PICK'&&!options.manual;
   action.textContent=chooseAll?'手动查找 · 只选自己的 X-T4':'重新选择 X-T4';
   action.onclick=e=>{if(e.isTrusted)start(register,{manual:chooseAll,pick:true})};$('detail').firstChild.append(action)
  }
  if(code==='NOT_PAIRED'){
   const action=document.createElement('button');action.className='primary';action.textContent='查看首次登记步骤';action.onclick=()=>{panel();$('pairNow').closest('details').open=true};$('detail').firstChild.append(action)
  }
  if(!paired&&steps.includes('RECEIVE')){
   const note=document.createElement('p');note.textContent='已进入备份传输，尚未读完七档。机身已有 Kino 时请保留配对。';$('detail').firstChild.append(note)
  }else if(!paired&&steps.includes('IDENTIFY')){
   const note=document.createElement('p');note.textContent='尚未验证七档读取。请在机身的「选择配对目标」中查看 Kino。如果已有 Kino，请在「管理」中选择验证读取，无需重新登记。';$('detail').firstChild.append(note)
  }
  reportButton($('detail').firstChild,lastReport)
 }finally{current=null;busy=false;$('x').hidden=false;drawSlots()}
}
const fieldNames={CameraName:'机身名',film:'胶片模拟',prio:'范围优先',range:'动态范围',hi:'高光',lo:'阴影',wb:'白平衡',temp:'色温',red:'R 偏移',blue:'B 偏移',nr:'降噪',sharp:'锐度',color:'色彩',cc:'彩色效果',fx:'FX 蓝色',wc:'冷暖',mg:'洋红绿色',clarity:'清晰度',grain:'颗粒'};
function showVal(k,v){if(v===null)return '未识别';return k==='film'?films[v]:['hi','lo','sharp','color','wc','mg','clarity'].includes(k)?v/10:v}
function previewC7(){
 if(!snap||queue[6]<0)return !paired&&pendingRef()?panel():start(!paired);
 try{
  const plan=KinoPlan.preview(snap.Recipes,7,catalog[queue[6]].r);
  modal('<div class="pad"><small>'+source+'　/　C7</small><h2>替换预览 · 尚未写入</h2><p>仅在手机上对比。'+(plan.demo?'实验款保留其余字段。':'下列为目标配方值。')+'</p>'+
   (plan.delta.map(d=>'<div class="row"><span>'+esc(fieldNames[d.key])+'</span><b>'+esc(showVal(d.key,d.from))+' → '+esc(showVal(d.key,d.to))+'</b></div>').join('')||'<p>没有差异</p>')+
   '<p>此版本未启用恢复。相机未被改写。</p><button class="primary" id="back">返回配方库</button></div>');
  $('back').onclick=close
 }catch(e){msg('未生成预览',errors[e.message]||'档位内容未确认。')}
}
$('sync').onclick=e=>{if(e.isTrusted)previewC7()};$('connect').onclick=panel;
$('help').onclick=()=>msg('Kino · 直连开发版','点 X-T4 查找相机，首次在机身配对注册。以后优先连接上次的机身。点「管理」可查看手机备份。橙框是手机草稿，不代表机身已更改。拖入 C7 后可对比。例图为本地模拟色调。当前版本不执行相机恢复。');
$('change').onclick=$('model').onclick=()=>{if(!busy){$('main').hidden=true;$('intro').hidden=false;snap=null;scrollTo(0,0)}};
document.documentElement.style.setProperty('--cover','url('+photos.lake+')');
function refreshIntro(){
 const can=!!available();
 $('browse').hidden=!can;
 $('enter').querySelector('small').textContent=can?(paired?'连接并读取七档　↗':(pendingRef()?'验证读取七档　↗':'查找附近的 X-T4　↗')):'48 套配方　/　48 looks　↗';
 if(can&&!paired&&pendingRef()){$('entryNote').textContent='机身已有 Kino 时，请回到拍摄画面，选择「验证读取」。不必重新登记。';return}
 $('entryNote').textContent=can?(paired?'优先连接上次登记的相机。请保持开机、退出 XApp，数据只留在手机。':'首次请在 Bluefy 设置打开 Enable BLE Advertisements，退出 XApp，拔掉 USB。点 X-T4 后只选自己的相机，关闭后台连接。'):'请用 Bluefy 连接相机。这里可浏览配方。'
}
function enter(e,connect){
 if(!e.isTrusted||busy)return;
 $('intro').hidden=true;$('main').hidden=false;drawGrid();drawSlots();scrollTo(0,0);
 if(connect&&available()){
  if(!paired&&pendingRef())panel();else start(!paired)
 }
}
$('enter').onclick=e=>enter(e,true);
$('browse').onclick=e=>enter(e,false);
refreshIntro();
function available(){return window.top===window.self&&window.isSecureContext&&navigator.bluetooth?.requestDevice}
window.addEventListener('blur',()=>{if(drag)endDrag({pointerId:drag.id},false)});
