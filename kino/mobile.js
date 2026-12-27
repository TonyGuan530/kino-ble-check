'use strict';
const phases={REFRESH:'正在刷新七档',LINK_AP:'接收相机连接状态',LINK_TRANSFER:'接收传输状态',LINK_CLOCK:'订阅机身通知',LINK_LOCATION:'订阅机身通知',LINK_CAMERA:'等待机身连接',SAVE_PENDING:'登记请求已发出',IDLE:'正在准备读取',PREVIOUS_READY:'核对上次备份状态',REQUEST_ACK:'等待本次备份就绪',RECHECK:'核对机身备份状态',VIS_PAUSE:'正在等页面恢复显示',PAGE_PAUSE:'配对等待已暂停',SAVE_PAIR:'在本机加密保存登记记录',RECALL:'正在查找已登记的 X-T4',PICK:'选择附近的 X-T4',LOCAL:'检查本机加密存储',WAIT_PAIR:'等候配对注册信号',CONNECT:'连接相机',CHECK_MODEL:'确认 X-T4 机型',CHECK_FW:'核对机身固件',IDENTIFY:'向机身登记 Kino',CONFIRM:'请确认相机上的连接',SUBSCRIBE:'订阅备份状态',REQUEST:'等待机身准备备份',RECEIVE:'正在接收设置',VERIFY:'核对分包及文件长度',PARSE:'解析 C1–C7',STORE:'加密保存本次读回'};
const errors={SHORT_FRAME:'这个数据包没有收全，已停止读取。',FRAME_SIZE:'数据包超过机身接口的已知长度，已停止读取。',PAYLOAD_SIZE:'数据包标出的有效长度异常，已停止读取。',FRAME:'机身返回的数据包缺少完整包头。',ORDER:'机身数据包不连续，本次备份未保存。',TRAILER:'末包缺少校验值，本次备份未保存。',END:'没有收到完整的末包或文件信息。',META_SIZE:'文件信息和收到的数据长度不符。',ZLIB:'未识别备份压缩格式。',EXPANDED:'解压后的文件长度不符合 X-T4 设置备份格式。',NotFoundError:'未选择 X-T4。确认 USB 已拔出、XApp 已退出。若列表里没看到自己的相机，可手动查找。',NotAllowedError:'Bluefy 没有获得蓝牙权限。',SecurityError:'蓝牙访问被拒绝，未继续。',NetworkError:'连接中断或机身未响应。请保持相机唤醒，勿重置配对。',MODEL:'所选机身的型号与 X-T4 不符，未发起登记。',MODEL_PRODUCT:'机身返回了其他产品编号，未发起登记。',MODEL_EMPTY:'相机尚未返回型号。请确认相机开机并保持配对注册画面。',MODEL_FORMAT:'机身型号的编码无法识别，未发起登记。',FW_FORMAT:'已确认 X-T4，固件版本的编码无法识别。',FW_EMPTY:'已确认 X-T4，机身尚未返回固件版本。',FIRMWARE:'当前仅匹配 X-T4 固件 2.12。',BROWSER:'请使用 Bluefy 在 HTTPS 下打开。',WATCH:'无法启动广播监听。检查 Bluefy 设置中的 Enable BLE Advertisements。',WATCH_TIMEOUT:'Bluefy 没有确认启动监听。请确认 Enable BLE Advertisements 已开启并重新打开网页。',EVENT_DEVICE:'收到广播，但无法核实来自所选 X-T4。已停止登记。',NOT_REGISTRATION:'收到信号，但机身未提供配对注册广播。请检查机身是否处于「配对注册」。',NO_PAIR_FIELD:'已收到相机广播，Bluefy 没有提供厂商数据。未发起登记。',AD_EMPTY:'已收到相机广播，但厂商数据为空。未发起登记。',AD_VENDOR:'未能核对富士厂商标识，已停止登记。',AD_UNTAGGED:'广播没有可核对的厂商标识，已停止登记。',AD_TYPE:'Bluefy 返回了尚未支持的数据格式，已停止登记。',PAIR_FORMAT:'这台 X-T4 提供了尚未支持的注册格式。已停止登记。',NO_ADVERT:'没收到广播。请在 Bluefy 设置打开 Enable BLE Advertisements，确认相机停在「配对注册」。无需删除现有配对。',LOCAL:'此浏览器未能安全保存数据。请在非隐私窗口中使用。',DEVICE_ID:'无法将配对与当前设备绑定。',VIS_STOP:'浏览器报告网页不可见，本次连接已停止。没有自动重发请求。',PAGE_LEFT:'浏览器发出了页面离开信号，已断开本次连接。没有自动重发请求。',PAIR_EXPIRED:'等待配对的时间已到。相机尚未登记。请确认机身仍在配对注册画面后再连接。',PAIR_INTERRUPTED:'浏览器多次中断显示。已停止等待，尚未发出登记请求。请重新打开 Kino。',CANCEL:'已取消。',STOP:'已停止。',NO_INFLATE:'浏览器缺少设置文件的解压能力。',NO_SERVICE:'机身未提供所需服务。',NO_INTERFACE:'所选机身的接口与 X-T4 记录不符。',NOT_READY:'机身没有确认本次备份就绪，未取文件。',NOT_PAIRED:'没有找到这台设备的 Kino 本地配对。首次使用请先登记。',CHECKSUM:'传输校验未通过，已丢弃本次数据。',TIMEOUT:'本次操作超时，没有重发。',LINK_LOST:'连接中断，本次数据已丢弃。',TX_TIMEOUT:'等候分包超时，备份不完整。',C7_REQUIRED:'需要先读到非空的 C7。',UNKNOWN_FIELDS:'档位有未确认的参数，无法生成可靠对比。'};
let live=null,current=null,lastReport='',source='',stamp='',paired=false;
function mark(s){try{localStorage.setItem('kino.verified.v6',s?'1':'0')}catch{}paired=s}
try{paired=localStorage.getItem('kino.verified.v6')==='1'}catch{}
function rememberPending(ref){try{localStorage.setItem('kino.pending.v6',ref)}catch{}}
function pendingRef(){try{return localStorage.getItem('kino.pending.v6')||(localStorage.getItem('kino.paired.v3')==='1'&&localStorage.getItem('kino.last.v3'))||''}catch{return ''}}
function rememberCamera(ref){
 mark(true);refreshIntro();try{localStorage.setItem('kino.last.v3',ref);localStorage.removeItem('kino.pending.v6');localStorage.removeItem('kino.paired.v3')}catch{}
}
function slotLabel(record){
 const short=['','PRO','Vel','Ast','PN.H','PN.S','B&W','B+Y','B+R','B+G','Sep','CC','AC','AC+Y','AC+R','AC+G','ET','CN','EB'];
 if(!record)return '<span class="stub">–</span>';
 const label=record.Empty?'空':short[record.Settings?.film]||'?';
 return '<span class="stub filmTag">'+label+'</span>'
}
function lost(reason){
 live=null;drawSlots();
 if($('sheet').open&&($('disconnect')||$('sendCamera')||$('confirmSend')||$('undoCamera')))$('sheet').close();
 if(reason!=='PAGE_LEFT')toast(reason==='MANUAL'?'已断开 · 保留上次读回':'连接中断 · 保留上次读回，可重新连接')
}
function disconnect(){if(!busy&&live){live.halt('MANUAL');live=null;drawSlots()}}
function panel(){
 if(busy)return;
 modal('<div class="pad"><small>X-T4　/　BLUEFY</small><h2>读取相机设置</h2><p>关闭 XApp，拔掉 USB，保持此页面在前台。连接时仅读取相机设置，在手机加密保存。</p><button class="primary" id="resume">连接并读取七档</button><details '+(!paired?'open':'')+'><summary>首次连接 · 登记 Kino</summary><p>Bluefy 设置需打开 Enable BLE Advertisements。只在 XApp 配对过，也需要先登记 Kino。请在相机菜单进入「蓝牙/智能手机设置 → 配对注册」。新登记可能占用机身配对位置或影响 XApp。不要重置配对列表。请在设备选择框中关闭后台连接，只选择自己的 X-T4。</p><button id="pairNow" class="primary">选择 X-T4 并确认登记</button></details><p>设置和配对资料不会上传。</p><button class="sub" id="history">对比 C7 上一版</button><button class="sub" id="old">查看上次备份</button><button class="sub" id="forget">清除本机配对和相机备份</button></div>');
 if(live?.connected){
  $('detail').querySelector('h2').textContent='X-T4 已连接';
  $('detail').querySelector('p').textContent='上次读回 '+stamp+'。机身调整后点刷新，手机草稿会保留。保持此页打开，相机休眠或切到后台可能断开。';
  $('pairNow').closest('details').hidden=true;
  $('forget').hidden=true;
  $('resume').textContent='刷新机身七档';
  const b=document.createElement('button');b.id='disconnect';b.className='sub';b.textContent='断开蓝牙';b.onclick=disconnect;$('resume').after(b);
  if(source==='蓝牙读回'){
   const el=$('resume'),link=live;
   (async()=>{let raw,plan;try{
    raw=await KinoLocal.last(link.ref);plan=await build(raw,link.ref,true,[]);
    if(el.isConnected&&live===link)el.after(trialButton(true))
   }catch{}finally{raw?.fill(0);plan?.out.fill(0)}})()
  }
 }
 $('resume').hidden=!paired;
 $('history').hidden=!paired;
 const more=document.createElement('details');more.innerHTML='<summary>本机备份</summary>';
 $('old').before(more);more.append($('old'),$('history'),$('forget'));more.hidden=!paired&&!pendingRef();
 $('detail').querySelector('.pad').insertAdjacentHTML('beforeend','<details><summary>如何使用配方库</summary><p>点配方的 + 再点档位，或拖动 + 到 C1–C7。橙色表示待同步，星号表示参数有差异。点档位可以查看或另存。底部箭头只撤销手机排布。</p><p>照片仅作色调示意，换图预览只在此页处理。私人配方、相机备份和配对资料保存在当前浏览器中，清除网站数据会丢失。</p></details>');
 $('history').onclick=historyC7;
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

 $('resume').onclick=e=>{if(e.isTrusted)start(false)};
 $('pairNow').onclick=e=>{if(e.isTrusted)start(true)};
 $('old').onclick=async()=>{
  try{
   const ref=localStorage.getItem('kino.last.v3');
   if(!ref)throw Error();
   const target=$('old');const raw=await KinoLocal.last(ref);
   try{if(target===$('old')&&$('sheet').open){const records=XT4.read(raw);update(records,'历史备份');close()}}finally{raw?.fill(0)}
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
  $('prompt').textContent='在 Bluefy 打开 Enable BLE Advertisements。请在自己的相机进入「配对注册」。新登记可能占用配对位置或影响 XApp。授权后请留在相机的配对画面，若机身询问，请核对 Kino 后在机身确认。Kino 只读取备份，在手机加密保存。';
  $('allow').textContent='已进入配对注册，允许登记并读取';
  $('allow').hidden=false;
  function done(ok){ctl.signal.removeEventListener('abort',cancel);$('allow').hidden=true;$('allow').onclick=null;$('prompt').textContent='';resolve(ok)}
  function cancel(){done(false)}
  ctl.signal.addEventListener('abort',cancel,{once:true});
  $('allow').onclick=e=>{if(e.isTrusted)done(true)}
 })
}
function reportButton(parent,text){
 const area=document.createElement('details');area.innerHTML='<summary>诊断信息</summary>';parent.append(area);
 const small=document.createElement('small');small.style.userSelect='text';small.style.webkitUserSelect='text';small.textContent=text;small.style.marginTop='12px';area.append(small);
 const copy=document.createElement('button');copy.className='sub';copy.textContent='复制步骤和结果码';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);copy.textContent='已复制'}catch{const r=document.createRange();r.selectNodeContents(small);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);copy.textContent='请长按选中文字复制'}};
 area.append(copy)
}
const titles={REQUEST_ACK:'已发出请求，备份未就绪',RECHECK:'未收到本次备份',IDLE:'连接已结束',PREVIOUS_READY:'连接已结束',SAVE_PENDING:'登记待验证',VIS_PAUSE:'配对等待已结束',PAGE_PAUSE:'配对等待已结束',SAVE_PAIR:'登记记录未能保存',RECALL:'暂时找不到上次的机身',START:'页面尚未准备好',PICK:'未选中相机',LOCAL:'尚未开始连接',WAIT_PAIR:'未完成配对登记',CONNECT:'未能连接相机',CHECK_MODEL:'未能确认 X-T4',CHECK_FW:'未能确认固件版本',IDENTIFY:'机身登记未完成',CONFIRM:'登记尚未确认',SUBSCRIBE:'未能订阅备份通知',REQUEST:'机身尚未确认备份就绪',RECEIVE:'备份未完整传输',VERIFY:'备份校验没有通过',PARSE:'无法解析七档',STORE:'备份未能保存'};
async function start(register,options={}){
 if(!available())return msg('请在 Bluefy 打开','网页需要蓝牙权限。也可关闭此提示直接浏览 48 套配方。');
 if(busy)return;
 if(live&&!live.connected)disconnect();
 const reuse=live?.connected;
 if(reuse&&register)return;
 busy=true;chosen=-1;drawSlots();drawGrid();$('x').hidden=true;
 modal('<div class="pad"><small>FUJIFILM X-T4　/　只读备份</small><h2 id="step">选择设备</h2><p id="prompt"></p><button id="allow" hidden class="primary"></button><button id="continuePair" hidden class="primary">继续等待这台 X-T4</button><button class="sub" id="abort">停止</button></div>');
 const steps=[];
 const report=(k,n)=>{
  const text=k.startsWith('LINK_')?'正在连接 Kino':['PREVIOUS_READY','RECHECK','IDLE','SUBSCRIBE','REQUEST_ACK','REQUEST'].includes(k)?'正在准备读取':phases[k]||'请稍候';
  $('step').textContent=text+(k==='RECEIVE'?' · '+n:'');
  const pause=k==='VIS_PAUSE'||k==='PAGE_PAUSE';
  $('continuePair').hidden=!pause;
  const hints={empty:'已发现相机，正在等待配对注册信号。请让相机停在配对注册画面。',mode:'已收到信号。请确保相机停在「配对注册」画面。',listening:'仍在等广播。请保持 Bluefy 在前台，确认相机仍在「配对注册」。',resumed:'已恢复等待刚才选中的 X-T4，无需重新选择。'};
  $('prompt').textContent=pause?'浏览器暂停了页面显示。回来后会自动继续。如果还停在这里，可点下方按钮。':k==='WAIT_PAIR'?(hints[n]||'保持 Bluefy 在前台，等待相机的注册广播。最多 30 秒。'):'';
  if(k==='RECEIVE'||k==='VERIFY')$('prompt').textContent='Kino 正在读取设置。请勿操作机身，保持 Bluefy 在前台。';
  if(k.startsWith('LINK_')||['SUBSCRIBE','SAVE_PENDING','REQUEST','REQUEST_ACK','RECHECK'].includes(k))$('prompt').textContent='请保持相机开机。若机身询问，只在机身确认 Kino。等待自动读取，无需手动退出。';
  if(steps.at(-1)!==k)steps.push(k)
 };
 current=reuse?live:new KinoLink.Session(report);
 $('continuePair').onclick=e=>{
  if(e.isTrusted&&current?.continuePair?.()===false)$('prompt').textContent='Bluefy 仍在报告页面不可见。请保持这个标签页打开，等待恢复。'
 };
 $('abort').onclick=()=>current?.halt();
 try{
  let last='';try{if(!register)last=localStorage.getItem('kino.last.v3')||''}catch{}
  if(options.pending){last=pendingRef();if(!last)throw Error('NOT_PAIRED')}
  const {slots,ref}=reuse?await current.refresh(report):await current.run(register,permit,{...options,last,onPending:rememberPending,onLost:lost});
  live=current;
  if(!live.connected)live.halt('LINK_LOST');
  rememberCamera(ref);
  update(slots,'蓝牙读回');lastReport=steps.join(' / ')+' / OK';
  $('sheet').close();
  const raw=await KinoLocal.last(ref);
  try{
   const resolved=await KinoLocal.resolveChange(ref,raw);
   if(resolved){clearMatched(slots);lastReport+=slots[7]?.CameraName===KinoTrial.label?' / C7_MATCH':' / MATCH'}
   const check=await KinoLocal.checkReturn(ref,raw);
   if(check&&!check.done&&live?.connected)await promptCheck(live,raw,check);
   else toast(check?.done?'核对完成 · 可以查看并同步':resolved?'已核对上次写入的七档':live?.connected?'已读取七档 · 点档位查看差异':'七档已读回 · 蓝牙已断开')
  }finally{raw?.fill(0)}
 }catch(e){
  if(reuse){live=null;current.halt('READ_FAILED')}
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
   const note=document.createElement('p');note.textContent='尚未验证七档读取。请在机身的「选择配对目标」中查看 Kino。如果已有 Kino，请在右上角的相机管理中选择验证读取，无需重新登记。';$('detail').firstChild.append(note)
  }
  if(snap){const note=document.createElement('p');note.textContent='已保留上一次完整读回和手机草稿。';$('detail').firstChild.append(note)}
  reportButton($('detail').firstChild,lastReport)
 }finally{current=null;busy=false;$('x').hidden=false;drawSlots()}
}
const fieldNames={CameraName:'机身名',film:'胶片模拟',prio:'范围优先',range:'动态范围',hi:'高光',lo:'阴影',wb:'白平衡',temp:'色温',red:'R 偏移',blue:'B 偏移',nr:'降噪',sharp:'锐度',color:'色彩',cc:'彩色效果',fx:'FX 蓝色',wc:'冷暖',mg:'洋红绿色',clarity:'清晰度',grain:'颗粒'};
function showVal(k,v){if(v===null)return '未识别';return k==='film'?films[v]:['hi','lo','sharp','color','wc','mg','clarity'].includes(k)?v/10:v}
async function historyC7(){
 const ref=live?.ref||localStorage.getItem('kino.last.v3');
 const target=$('history');target.disabled=true;
 let a,b;
 try{
  a=await KinoLocal.previous(ref);b=await KinoLocal.last(ref);
  if(target!==$('history')||!$('sheet').open)return;
  if(!a||!b)return msg('暂无上一版 C7','每次读回都会对比 C7。内容发生变化时，手机会加密保留变化前的设置。重复刷新不会覆盖上一版。');
  const old=XT4.read(a)[7],now=XT4.read(b)[7];
  const rows=Object.keys(fieldNames).map(k=>{
   const val=r=>k==='CameraName'?(r.Empty?'空档':r.CameraName):r.Empty?'—':showVal(k,r.Settings[k]);
   return val(old)===val(now)?'':'<div class="row"><span>'+esc(fieldNames[k])+'</span><b>'+esc(val(old))+' → '+esc(val(now))+'</b></div>'
  }).join('');
  modal('<div class="pad"><small>X-T4　/　C7</small><h2>上一版 → 最近读回</h2>'+(rows||'<p>已识别的参数相同。</p>')+'<details><summary>查看上一版参数</summary>'+(old.Empty?'空档':old.issues.length?'部分参数未识别':paramRows(old.Settings))+'</details><p>仅查看手机保存的版本，未改写机身。</p></div>')
 }catch{if(target===$('history'))msg('未能打开历史版本','本机资料不可用。')}
 finally{a?.fill(0);b?.fill(0);target.disabled=false}
}
function trialButton(back){
 const button=document.createElement('button');
 button.id=back?'undoCamera':'sendCamera';button.className='primary';
 button.textContent=back?'撤销上次同步':'查看同步详情';
 button.onclick=e=>{if(e.isTrusted)reviewTrial(back,button)};
 return button
}
function trialError(code){
 if(/^RESTORE_(PRE|NOTICE|POST)_(FORMAT|VALUE)$/.test(code))return '相机返回了未识别的接收状态，已停止。';
 return ({
  NAME:'机身档名需要 1 至 25 个英文字符。',SLOT_CHANGED:'机身配方已改变，为保留你的调整，已停止撤销。',DIFF:'未能确认所有目标参数，已停止。',STRAY:'修改超出预期范围，已停止。',NO_UNDO:'本机没有这台相机的写入前备份。',NO_SEND:'当前连接无法写回设置。请在 Bluefy 里连接已登记的 X-T4。',
  C7_CHANGED:'C7 与上次同步版本不一致。为保留机身上的改动，已停止撤销。',
  BODY_CHANGED:'备份与当前机身信息不一致。',SLOTS_CHANGED:'相机上的档位有变化。请重新查看七档。',
  BASELINE:'这次实验仅支持从已核对的 ACROS + Ye 档切换到 Velvia。',
  SUM_CHANGE:'暂时无法核对这份设置，请重新读取。',
  TRIAL_LAYOUT:'机身设置里有空档或未确认的参数。',COMPRESS:'当前浏览器不支持生成备份文件。',
  PACK_SIZE:'压缩结果超出机身传输范围，已停止。',PACK_HEADER:'手机生成的压缩格式无法识别。',PACK_CHECK:'手机分包核对失败，已停止。',RESTORE_STALE:'发送前相机还保留着上一次的就绪状态。没有发起新的接收请求。',
  RESTORE_STILL_BUSY:'相机回应忙碌，等待后仍未就绪。请等机身结束操作，再刷新七档。',
  RESTORE_NO_READY:'相机没有确认可以接收。已复查接收状态，未发送配方文件。',
  NO_LOCK:'另一个窗口正在使用相机。',LOCAL:'手机未能验证备份，请检查浏览器存储。',
  MISMATCH:'重新读取的七档与目标不一致，请检查相机。',TX_TIMEOUT:'没有及时收到机身回应。'
 })[code]||errors[code]||'相机或浏览器没有完成这一步。'
}
async function prepareFile(source,target,back){
 // Check both directions before offering a write, then repeat on the fresh read.
 let wire,reverse,undo,valid=false;
 try{
  wire=await KinoTrial.pack(target);
  const count=KinoTransport.checkFrames(wire);
  if(!back){
   reverse=Studio.undo(target,source,target).out;
   if(reverse.length!==source.length||reverse.some((x,i)=>x!==source[i]))throw Error('PACK_CHECK');
   undo=await KinoTrial.pack(reverse);KinoTransport.checkFrames(undo)
  }
  valid=true;return {wire,count}
 }finally{if(!valid)wire?.fill(0);reverse?.fill(0);undo?.fill(0)}
}
function collect(){
 return pending().map(n=>{
  const id=queue[n-1],x=catalog[id];if(!x)throw Error('LOCAL');
  return {n,id,r:x.r,partial:x.partial}
 })
}
function clearMatched(records){
 let removed=false;
 queue.forEach((id,i)=>{
  const x=catalog[id],r=records[i+1];if(!x||!r||r.Empty||r.issues.length)return;
  if(r.CameraName===x.r.CameraName&&(x.partial?r.Settings.film===2:!Studio.diff(r.Settings,x.r.Settings).length)){
   queue[i]=-1;removed=true
  }
 });
 if(removed){past=[];future=[];save();drawSlots()}
}
async function build(raw,ref,back,items){
 if(!back)return Studio.change(raw,items);
 const saved=await KinoLocal.lastChange(ref);
 if(saved)try{return Studio.undo(raw,...saved)}finally{saved.forEach(b=>b.fill(0))}
 const old=await KinoLocal.trial(ref);
 try{return {out:KinoTrial.reverse(raw,old),slots:[7],delta:0}}finally{old?.fill(0)}
}
function reviewRows(before,after,slots){
 const a=XT4.read(before),b=XT4.read(after);
 return slots.map(n=>{
  const name=a[n].CameraName===b[n].CameraName?'':'<div class="row"><span>档名</span><b>'+esc(a[n].CameraName||'未命名')+' → '+esc(b[n].CameraName)+'</b></div>';
  const keys=Studio.diff(a[n].Settings,b[n].Settings),m=Studio.match(b[n],allLooks());
  const scene=m?.same&&!m.delta.length?displayTitle(m.x):b[n].CameraName;
  return '<details class="changes" '+(slots.length===1?'open':'')+'><summary>C'+n+' · '+esc(scene)+'<small>'+keys.length+' 项参数'+(name?' · 改名':'')+'</small></summary>'+name+deltas(a[n].Settings,b[n].Settings,keys)+'</details>'
 }).join('')
}
async function promptCheck(link,raw,observed){
 const initial=observed?.initial??XT4.read(raw)[1].Settings.sharp/10;
 const next=initial===4?3:initial+1,returning=observed&&!observed.unchanged;
 const signed=n=>n>0?'+'+n:String(n);
 const prior=$('detail').firstChild;
 if(!observed)await KinoLocal.calibrate(link.ref,raw);
 if(!observed&&(!$('sheet').open||prior!==$('detail').firstChild))return;
 if(!link.connected||live!==link)return;
 modal('<div class="pad"><small>X-T4　/　首次同步</small><h2>'+(returning?'请恢复 C1 锐度':'先核对机身设置')+'</h2>'+
 '<p>'+(returning?(observed.verified?'已识别机身保存方式。':'这次变化无法单独核对。')+'请把 C1 锐度改回 <b>'+signed(initial)+'</b>，保存后刷新。':'为确认这台相机如何保存配方，请在机身把 C1 锐度从 <b>'+signed(initial)+'</b> 改到 <b>'+signed(next)+'</b>，只改这一项，保存后刷新。下一步会提示改回。')+'</p><p>画质设置 → 编辑／保存自定义设置 → C1 → 锐度（Sharpness）。请回到取景画面再刷新。</p><small>本次只读取，不会自动发送。草稿已保留。</small><button class="primary" id="calRefresh">已保存，刷新七档</button></div>');
 $('calRefresh').onclick=e=>{if(e.isTrusted)start(false)}
}
async function reviewTrial(back,button){
 if(busy||!live?.connected||source!=='蓝牙读回')return msg('请先刷新七档','写回前需要连接相机并读取当前档位。');
 const link=live;let before,target;
 if(button.id!=='cancelCheck')button.disabled=true;
 try{
  if(!link.canSend())throw Error('NO_SEND');
  const items=back?[]:collect();
  before=await KinoLocal.last(link.ref);
  if(!before||JSON.stringify(XT4.read(before))!==JSON.stringify(snap.Recipes))throw Error('SLOTS_CHANGED');
  const plan=await build(before,link.ref,back,items);
  target=plan.out;
  const {slots,delta}=plan,label=slots.map(n=>'C'+n).join('、');
  const check=await KinoLocal.checkReturn(link.ref,before);
  if((check&&!check.done)||(delta&&!await KinoLocal.checked(link.ref))){
   if(button.isConnected&&$('sheet').open)return await promptCheck(link,before,check);
   return
  }
  const {wire}=await prepareFile(before,target,back);wire.fill(0);
  if(!button.isConnected||!$('sheet').open||!link.connected||live!==link)return;
  const expected=JSON.stringify(snap.Recipes);
  const spec={items,slots,label,preview:JSON.stringify(XT4.read(target)),delta};
  modal('<div class="pad"><small>FUJIFILM X-T4　/　'+(back?'恢复上一版':'同步预览')+'</small><h2>'+(back?'撤销上次同步？':'同步 '+slots.length+' 个档位？')+'</h2>'+
   reviewRows(before,target,slots)+
   '<p>仅修改上列档位。确认后会重新读取相机并在手机加密备份，写完再核对七档。</p><p class="test">相机接收整份设置。多档同步和撤销仍待实机验证，失败可能影响其他设置。请保留 XApp 备份并确保电量充足。</p>'+
   '<details class="guardHelp"><summary>如何锁定 X-T4 按键？</summary><p>在机身「设置 → 按钮／拨盘设置 → 功能锁定」里选择要锁的控制。用「各功能锁定」时回到拍摄画面，长按 MENU/OK 锁定所选项。传输结束后再长按可解除。只覆盖所选控制，Kino 无法远程锁键或确认锁定状态。</p></details>'+
   '<label class="guardCheck"><input id="bodyGuard" type="checkbox"><span>我已在机身锁定需要防误触的按键，并回到取景画面</span></label>'+
   '<button class="primary" id="confirmSend" disabled>'+(back?'确认撤销上次同步':'确认备份并同步')+'</button><button class="sub" id="noSend">取消</button></div>');
  $('noSend').onclick=close;
  $('bodyGuard').onchange=e=>{if(e.isTrusted)$('confirmSend').disabled=!e.target.checked};
  $('confirmSend').onclick=e=>{
   if(!e.isTrusted||busy||!link.connected||link!==live||document.hidden||!$('bodyGuard').checked)return;
   e.currentTarget.disabled=true;$('bodyGuard').disabled=true;
   const task=()=>executeTrial(link,back,expected,spec);
   if(navigator.locks?.request)navigator.locks.request('kino-xt4-update',{ifAvailable:true},lock=>{
    if(!lock)return msg('相机正在使用',trialError('NO_LOCK'));
    if(e.target===$('confirmSend')&&$('sheet').open&&live===link&&link.connected&&!document.hidden)return task();
    if(e.target===$('confirmSend'))msg('已取消','请先刷新相机状态。')
   }).catch(()=>msg('无法确认操作','请刷新七档检查机身。'));
   else task()
  }
 }catch(e){
  if(button.isConnected&&$('sheet').open){
   lastReport='11 / CHECK / '+(/^[A-Z0-9_]{2,30}$/.test(e.message)?e.message:'FILE_CHECK');
   if(e.message==='IDENTICAL'){clearMatched(snap.Recipes);return msg('已与机身一致','已清除相同的草稿，没有发送设置。')}
   msg('尚未发送设置',trialError(e.message));reportButton($('detail').firstChild,lastReport)
  }
 }
 finally{before?.fill(0);target?.fill(0);button.disabled=false}
}
async function executeTrial(link,back,expected,spec){
 if(busy||!link.connected||live!==link)return;
 busy=true;link.sending=true;link.partSent=false;current=link;$('x').hidden=true;
 let base,old,target,packed,result,prior;
 const stages={PREPARE_SEND:'准备切换到接收模式',RESTORE_PRECHECK:'检查机身状态',RESTORE_SETTLE:'等待上次传输结束',RESTORE_ASK:'请求机身接收设置',RESTORE_WAIT:'等待相机确认',RESTORE_WAIT_BUSY:'相机忙碌，正在等待',RESTORE_POLL:'复查机身接收状态',RESTORE_OK_NOTICE:'相机已确认接收',RESTORE_OK_POLL:'相机已确认接收',SEND_META:'发送文件信息',SEND_PART:'正在发送设置',COMMIT:'等待相机应用设置'};
 let stage='CHECK',text='正在核对机身七档',committed=false;
 const main=$('main'),sheet=$('sheet');
 main.inert=true;sheet.classList.add('inTransfer');
 modal('<div class="guardPage"><div class="word">kino<span>.</span></div><div class="guardDevice">FUJIFILM X-T4　/　'+spec.label+'</div><div class="guardIcon" aria-hidden="true"></div><h2>Kino 连接中</h2><p id="sending" role="status"></p><ol id="sendSteps"><li>备份</li><li>等候</li><li>传输</li><li>读回</li></ol><p class="guardWarning">请勿操作相机或关闭电源</p><small>Kino 操作已锁定，请保持 Bluefy 在前台。<br>机身仅锁定你在相机上选定的按键。</small></div>');
 const report=(k,n)=>{
  if(Object.hasOwn(stages,k)){stage=k;text=stages[k]}
  const step=stage==='READBACK'?3:['SEND_META','SEND_PART','COMMIT'].includes(stage)?2:stage==='CHECK'||stage==='BACKUP'?0:1;
  $('sending').textContent=text+(k==='SEND_PART'?' · '+n+'/'+Math.ceil(packed.length/120):'');
  $('sendSteps').querySelectorAll('li').forEach((el,i)=>{
   el.classList.toggle('done',i<step);
   if(i===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')
  })
 };
 report('CHECK');
 try{
  prior=await KinoLocal.last(link.ref);
  const currentRead=await link.refresh(report,v=>{base=v.slice()});
  update(currentRead.slots,'蓝牙读回');
  if(!prior||!KinoTrial.sameSlots(base,prior)||JSON.stringify(currentRead.slots)!==expected)throw Error('SLOTS_CHANGED');
  stage='BACKUP';text='正在保存原版';report(stage);
  const plan=await build(base,link.ref,back,spec.items);
  target=plan.out;
  if(JSON.stringify(XT4.read(target))!==spec.preview||plan.delta!==spec.delta||plan.slots.join()!==spec.slots.join())throw Error('SLOTS_CHANGED');
  if(plan.delta&&!await KinoLocal.checked(link.ref))throw Error('SUM_CHANGE');
  packed=(await prepareFile(base,target,back)).wire;
  if(!back){
   if(spec.items.length===1&&spec.items[0].partial&&!plan.delta)await KinoLocal.checkpoint(link.ref,base);
   await KinoLocal.rememberChange(link.ref,base,target)
  }
  if(!link.connected||document.hidden)throw Error('LINK_LOST');
  await link.uploadTrial(packed);committed=true;
  stage='READBACK';text='正在重新读取七档';report(stage);
  await link.delay(6500);
  const verified=await link.refresh(report,v=>{result=v.slice()});
  update(verified.slots,'蓝牙读回');
  if(!KinoTrial.sameSlots(result,target))throw Error('MISMATCH');
  if(!back&&!await KinoLocal.resolveChange(link.ref,result))throw Error('LOCAL');
  lastReport=spec.label+' / '+(back?'UNDO':'SEND')+' / READBACK / OK';
  if(!back)clearMatched(verified.slots);
  msg(back?'已撤销并读回':'已同步并读回',spec.label+' 已更新，七档均与预期一致。可以解除机身按键锁定。'+(back?'':'如需恢复，请在相机管理中撤销上次同步。'));
  if(!back)$('detail').firstChild.append(trialButton(true))
 }catch(e){
  const uncertain=committed||link.partSent;
  const code=/^[A-Z0-9_]{2,30}$/.test(e.message)?e.message:'UNCONFIRMED';
  lastReport=spec.label+' / '+(back?'UNDO':'SEND')+' / '+stage+' / '+code;
  if(!link.connected||uncertain||stage==='PREPARE_SEND'||stage.startsWith('RESTORE_')||stage==='SEND_META'){
   link.halt('TRIAL_END');live=null
  }
  msg(uncertain?'请重新连接，核对七档':'未发送配方文件',trialError(code)+(uncertain?' 已保留原版，写入结果未确认。请等待相机处理完成，再连接读取，勿重复发送。':' 没有自动重试。'));
  reportButton($('detail').firstChild,lastReport)
 }finally{
  for(const v of [base,old,target,packed,result,prior])v?.fill(0);
  sheet.classList.remove('inTransfer');main.inert=false;
  link.sending=false;current=null;busy=false;$('x').hidden=false;drawSlots()
 }
}
function previewC7(){
 if(!snap||queue[6]<0)return !paired&&pendingRef()?panel():start(!paired);
 try{
  const plan=KinoPlan.preview(snap.Recipes,7,catalog[queue[6]].r);
  modal('<div class="pad"><small>'+source+'　/　C7</small><h2>替换预览 · 尚未写入</h2><p>'+(plan.demo?'仅调整档名和胶片模拟。':'下列为目标配方值。')+'</p>'+
   (plan.delta.map(d=>'<div class="row"><span>'+esc(fieldNames[d.key])+'</span><b>'+esc(showVal(d.key,d.from))+' → '+esc(showVal(d.key,d.to))+'</b></div>').join('')||'<p>没有差异</p>')+
   '<p>'+(plan.demo?(live?.connected&&source==='蓝牙读回'?'下一步会核对备份，请确认后再同步。':'连接相机并刷新七档后可同步。'):'此配方目前仅供预览。')+'</p><button class="primary" id="back">返回配方库</button></div>');
  if(plan.demo&&live?.connected&&source==='蓝牙读回'){
   $('back').className='sub';$('back').before(trialButton(false))
  }
  $('back').onclick=close;
  $('back').ontouchend=e=>{if(e.cancelable&&e.changedTouches.length===1){const t=e.changedTouches[0];if(document.elementFromPoint(t.clientX,t.clientY)===$('back')){e.preventDefault();close()}}}
 }catch(e){msg('未生成预览',errors[e.message]||'档位内容未确认。')}
}
function refreshIntro(){drawSlots()}
function available(){return window.top===window.self&&window.isSecureContext&&navigator.bluetooth?.requestDevice}
function connectNow(e){
 if(!e.isTrusted||busy)return;
 chosen=-1;destination=0;
 if(!paired&&pendingRef())return panel();
 start(!paired)
}
$('sync').onclick=e=>{
 if(!e.isTrusted||busy)return;
 if(!live?.connected||source!=='蓝牙读回')return connectNow(e);
 if(!pending().length)return overview();
 if(queue[6]===47&&pending().length===1)return previewC7();
 modal('<div class="pad"><h2>正在核对配方</h2><p>检查机身备份与待同步的档位…</p><button class="sub" id="cancelCheck">取消</button></div>');
 $('cancelCheck').onclick=close;
 reviewTrial(false,$('cancelCheck'))
};
$('connect').onclick=panel;
$('state').onclick=()=>{
 if(chosen>=0||destination){chosen=-1;destination=0;drawGrid();drawSlots()}else overview()
};
$('reread').onclick=connectNow;
$('enter').onclick=e=>live?.connected?panel():connectNow(e);
window.addEventListener('blur',()=>{if(drag)endDrag({pointerId:drag.id},false)});
featureView();drawGrid();drawSlots();loadMine();
(async()=>{
 if(!paired||busy||live||snap)return;
 let raw;
 try{
  const ref=localStorage.getItem('kino.last.v3');
  if(ref)raw=await KinoLocal.last(ref);
  if(!busy&&!live&&!snap&&raw&&paired)update(XT4.read(raw),'历史备份')
 }catch{}finally{raw?.fill(0)}
})();
