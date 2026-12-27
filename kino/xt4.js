/* Kino X-T4. Layout evidence: sahankurt/recipe-loader x-t4-38780,
 * commit a62a9c3d (MIT, see NOTICES.txt). USB and backup codes differ.
 * This module never sends bytes or writes a camera. */
'use strict';
const XT4=(()=>{
 const fail=message=>{throw Error(message)};
 function need(a,t){if(!a)fail(t)}
 const layout=Object.freeze({size:38780,first:31612,stride:1024,film:68,name:93,nameLength:26});
 const filmCodes=[-1,0,3,1,13,12,8,10,9,11,5,14,19,21,20,22,16,15,17];
 const wbModes=[2,32800,32801,4,32774,32769,32770,32771,6,8,32775];
 const rows=[0,1,2,7,8,9,10,11,12,13,6];
 const monochrome=n=>(n>=6&&n<=10)||(n>=12&&n<=15);
 const active=(s,k)=>k==='temp'?s.wb===32775:['range','hi','lo'].includes(k)?s.prio===0:['wc','mg'].includes(k)?monochrome(s.film)&&s.film!==10:['red','blue','color','cc','fx'].includes(k)?!monochrome(s.film):true;
 function ascii(bytes){const i=bytes.indexOf(0);const name=i<0?bytes:bytes.slice(0,i);need(name.every(c=>c>=32&&c<=126),'设置文件包含非英文机身名，已停止。');return String.fromCharCode(...name).trimEnd()}
 function header(buf){
  need(buf instanceof Uint8Array&&buf.length>=168,'机身备份不完整。');
  const d=new DataView(buf.buffer,buf.byteOffset,buf.length);
  need(ascii(buf.slice(0,16))==='FUJIFILMX-BACKUP'&&ascii(buf.slice(16,20))==='0100','不是可识别的富士设置文件。');
  need(/^((FUJIFILM) )?X-T4$/.test(ascii(buf.slice(20,52))),'设置文件并非 X-T4，已停止。');
  need(d.getUint32(152,true)===168&&d.getUint32(160,true)===buf.length-168,'备份头部长度不符。');
  need(buf.length===layout.size,'此 X-T4 备份版本的长度未核验，不能套用其他型号。');
 }
 function read(buf){
  header(buf);const slots=[null];
  for(let n=1;n<=7;n++){
   const start=layout.first+(n-1)*layout.stride,v=buf.subarray(start,start+layout.stride),k='C'+n;
   const check=(b,key)=>need(b,k+' 的 '+key+' 编码未确认。');
   check(v.length===layout.stride,'长度');
   if(!v.some(Boolean)){slots.push({CameraName:'',Settings:{},Empty:true});continue}
   const f=filmCodes.indexOf(v[layout.film]),w=v[4],wp=rows[w],name=v.slice(layout.name,layout.name+layout.nameLength);
   check(f>0,'胶片模拟');check(name.indexOf(0)>=0,'档名');const CameraName=ascii(name);
   const rawColor={0:0,6:10,5:20,4:30,3:40,8:-10};
   const grain=v[91]===2?1:v[91]<=1&&v[92]<=1?3-v[91]+2*v[92]:undefined;
   const s={film:f,prio:({0:32768,2:2,3:1,4:0})[v[80]],range:[0,100,200,400][v[78]],wc:(v[76]-18)*10,mg:(v[74]-18)*10,grain,cc:v[89]+1,fx:v[90]+1,wb:wbModes[w],temp:v[0]+256*v[1],red:9-v[6+4*wp],blue:9-v[8+4*wp],hi:v[85]*5-20,lo:v[87]*5-20,color:rawColor[v[81]],sharp:40-v[83]*10,nr:v[62]-4,clarity:(v[64]-5)*10};
   const issues=[];
   const bounds={prio:[0,32768],range:[0,400],wc:[-180,180],mg:[-180,180],grain:[1,5],cc:[1,3],fx:[1,3],wb:[2,32801],temp:[2500,10000],red:[-9,9],blue:[-9,9],hi:[-20,40],lo:[-20,40],color:[-40,40],sharp:[-40,40],nr:[-4,4],clarity:[-50,50]};
   for(const [key,[min,max]] of Object.entries(bounds)){
    if(!Number.isInteger(s[key])||s[key]<min||s[key]>max){s[key]=null;if(active(s,key))issues.push(key)}
   }
   slots.push({CameraName,Settings:s,issues})
  }
  need(slots.some(s=>s&&!s.Empty),'未找到可核对的档位。');
  return slots
 }
 function compare(r,reference){
  const mismatches=[];let match=0,total=0;
  for(let n=1;n<=7;n++){
   const ref=reference[n];need(ref?.Settings,'缺少独立的 USB 参考值。');
   for(const key of ['CameraName',...Object.keys(ref.Settings)]){
    if(key!=='CameraName'&&!active(ref.Settings,key))continue;
    total++;
    const actual=key==='CameraName'?r[n].CameraName:r[n].Settings[key],expected=key==='CameraName'?ref.CameraName:ref.Settings[key];
    if(actual===expected)match++;else mismatches.push({slot:n,key,actual:key==='CameraName'?null:actual,expected:key==='CameraName'?null:expected})
   }
  }return {match,total,mismatches}
 }
 return Object.freeze({layout,read,header,active,compare,filmCodes:Object.freeze(filmCodes)})
})();
if(typeof module!=='undefined')module.exports=XT4;
