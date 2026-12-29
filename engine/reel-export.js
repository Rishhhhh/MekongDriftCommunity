// Capture the rendered frame before WebGL discards its drawing buffer.
export function highlights(source,button,t){
 let clip,ready,url;
 const label=()=>button.textContent=t('Clip','Quay');
 const formats=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8'];
 const type=window.MediaRecorder&&source.captureStream&&formats.find(m=>MediaRecorder.isTypeSupported(m));
 function cancel(){
  const c=clip;clip=null;
  if(c){if(c.rec.state!=='inactive')c.rec.stop();c.stream.getTracks().forEach(s=>s.stop())}
  if(url)URL.revokeObjectURL(url);
  ready=url=null;label()
 }
 button.title=t('Record up to 15 seconds of replay','Quay tối đa 15 giây phát lại');
 label();
 button.onclick=async()=>{
  if(!type){alert(t('Video capture unavailable. Share the replay link instead.','Không thể quay video. Hãy chia sẻ liên kết.'));return}
  if(ready){
   if(/iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare?.({files:[ready]})){
    try{await navigator.share({files:[ready]});return}catch(e){if(e.name==='AbortError')return}
   }
   const a=document.createElement('a');a.href=url;a.download=ready.name;a.click();return
  }
  if(clip){if(clip.rec.state==='recording')clip.rec.stop();return}
  const frame=document.createElement('canvas');frame.width=720;frame.height=1280;
  const ctx=frame.getContext('2d',{alpha:false});
  let stream;
  try{
   stream=frame.captureStream(30);
   const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5000000});
   const c=clip={frame,ctx,stream,rec,start:performance.now(),last:0};
   const parts=[];
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   rec.onstop=()=>{
    stream.getTracks().forEach(s=>s.stop());
    if(clip!==c)return;
    clip=null;
    if(!parts.length){label();return}
    const ext=type.includes('mp4')?'mp4':'webm';
    ready=new File(parts,['MekongDrift-'+Date.now()+'.'+ext],{type:'video/'+ext});
    url=URL.createObjectURL(ready);button.textContent=t('Save','Lưu')+' '+ext.toUpperCase()
   };
   rec.onerror=()=>{if(clip===c)cancel()};
   rec.start();button.textContent='● 15'
  }catch{stream?.getTracks().forEach(s=>s.stop());cancel();alert(t('Cannot record here. Try Share.','Không quay được. Hãy chọn Chia sẻ.'))}
 };
 function draw(p,name){
  if(!clip||clip.rec.state!=='recording')return;
  const now=performance.now(),elapsed=(now-clip.start)/1000;
  if(now-clip.last<31)return;
  clip.last=now;
  const g=clip.ctx,w=source.width,h=source.height,k=Math.max(720/w,1280/h);
  g.drawImage(source,(720-w*k)/2,(1280-h*k)/2,w*k,h*k);
  const shade=g.createLinearGradient(0,0,0,1280);
  shade.addColorStop(0,'#001e23ed');shade.addColorStop(.35,'#001e2300');shade.addColorStop(.65,'#001e2300');shade.addColorStop(1,'#001e23fa');
  g.fillStyle=shade;g.fillRect(0,0,720,1280);
  g.fillStyle='#ffbe39';g.font='italic 900 56px Arial';g.fillText('MEKONGDRIFT',50,170);
  g.fillStyle='white';g.font='bold 29px Arial';g.fillText(name,52,214,600);
  g.font='900 68px Arial';g.fillText(p.points.toLocaleString()+t(' PTS',' ĐIỂM'),50,995,560);
  g.font='bold 30px Arial';g.fillText('MekongDrift Community',52,1046);
  g.fillStyle='#ffbe39';g.fillRect(52,1074,570*Math.min(1,elapsed/15),6);
  button.textContent='● '+Math.ceil(15-elapsed);
  if(elapsed>=15||p.done)clip.rec.stop()
 }
 return {draw,cancel,stop:()=>{if(clip?.rec.state==='recording')clip.rec.stop()},holding:()=>!!clip||!!ready};
}
