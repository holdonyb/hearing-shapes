'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const url=new URL(location.href), query=url.searchParams;
let lang=query.get('lang')==='en'?1:0, edition=query.get('v')==='short'?1:0, video=$('#film'),hls=null,last=-1,seekTo=Number(query.get('t'))||0,activeProof=-1,attached=false;
const tr=(x,y)=>lang?y:x, pad=i=>String(Math.floor(i)).padStart(2,'0'), time=s=>pad(s/60)+':'+pad(s%60), meta=()=>LESSON.chapters[edition], topage=()=>$('#watch').scrollIntoView({behavior:'smooth'});
function press(e,b){e.setAttribute('aria-pressed',String(!!b))}
function jump(n,play=true){
  stopAudio();video.controls=true; seekTo=Math.max(0,Math.min(n,edition?119.9:2159.9));
  if(video.readyState)video.currentTime=seekTo;
  if(play){$('#playfilm').hidden=true; video.play().catch(()=>$('#playfilm').hidden=false)}
  update(seekTo);
}
function update(t){
 let a=meta(),ix=0;for(let i=0;i<a.length;i++)if(t>=a[i][0]*15-.01)ix=i;
 if(ix===last)return;last=ix;
 let term=TERMS[edition?[0,5,11,13][ix]:ix];$('#termName').textContent=term[lang];$('#termDescription').textContent=term[2+lang];
 $('#current').textContent=pad(ix+1)+'  /  '+a[ix][lang+1];$('#chapterN').textContent=pad(ix+1)+' / '+pad(a.length);
 $$('#index button').forEach((el,j)=>{el.classList.toggle('on',j===ix);if(j===ix){el.setAttribute('aria-current','true');let box=$('#index');if(el.offsetTop+el.offsetHeight>box.scrollTop+box.clientHeight||el.offsetTop<box.scrollTop)box.scrollTop=Math.max(0,el.offsetTop-50)}else el.removeAttribute('aria-current')});
 $('#derive').textContent=ix<5&&!edition?tr('动手听一听 ↓','Try listening ↓'):tr('查看相关推导 ↓','Open related proof ↓')
}
video.addEventListener('timeupdate',()=>{if(video.readyState)update(video.currentTime)});
video.addEventListener('play',()=>{video.controls=true;stopAudio();$('#playfilm').hidden=true;$('#error').hidden=true});
video.addEventListener('loadedmetadata',()=>{if(seekTo>0)video.currentTime=seekTo});
video.addEventListener('ended',()=>{$('#playfilm').hidden=false;seekTo=0});
function retry(){let e=$('#error');e.hidden=false;e.textContent=tr('视频加载中断，点此重试。','Playback interrupted. Tap to retry.');e.onclick=()=>loadVideo(true)}
function loadVideo(resume=false){
 if(hls){hls.destroy();hls=null}
 attached=false;video.pause();video.controls=false;video.removeAttribute('src');video.load();
 $('#error').hidden=true;$('#playfilm').hidden=false;
 const base=(edition?'short-':'long-')+(lang?'en':'zh'),path='media/'+base+'/stream.m3u8';
 video.poster='poster-'+(lang?'en':'zh')+'.jpg';
 const isLocal=location.protocol==='file:'&&LESSON.local;
 if(isLocal){video.src=LESSON.local[base];attached=true}
 else if(window.Hls&&Hls.isSupported()){
  hls=new Hls({startPosition:seekTo,maxBufferLength:36,maxMaxBufferLength:60,backBufferLength:30,capLevelToPlayerSize:true});
  hls.on(Hls.Events.ERROR,(_,err)=>{if(err.fatal)retry()});
  hls.loadSource(path);hls.attachMedia(video);attached=true;
 }else if(video.canPlayType('application/vnd.apple.mpegurl')){video.src=path;attached=true}
 if(!attached)retry();
 if(resume)jump(seekTo)
}
function typeset(el){
 el.querySelectorAll('[data-tex]').forEach(e=>{
  if(e.dataset.ready)return;
  katex.render(e.textContent,e,{displayMode:e.tagName==='DIV',throwOnError:false,strict:false,trust:false});e.dataset.ready='1'
 })
}
function loadText(){
 document.documentElement.lang=lang?'en':'zh-CN';
 document.title=tr('听声辨形 · 一次声音测量能区分形状吗？','Hearing Shapes · Can you hear the shape?');
 $$('[data-zh]').forEach(e=>e.textContent=e.dataset[lang?'en':'zh']);
 press($('#zh'),!lang);press($('#en'),lang);press($('#long'),!edition);press($('#short'),edition);
 $('#index').replaceChildren();
 meta().forEach((row,k)=>{let e=document.createElement('button');e.innerHTML='<time>'+time(row[0]*15)+'</time><span>'+row[lang+1]+'</span>';e.onclick=()=>jump(row[0]*15);$('#index').appendChild(e)});
 let list=$('#prooflist');list.replaceChildren();
 LESSON.proof.forEach((p,i)=>{
  let e=document.createElement('details');e.id='proof-'+i;
  e.innerHTML='<summary><time>'+time(p.t)+'</time><span>'+p.title[lang]+'</span></summary><div class="copy"><button class="back">▶ '+tr('回到影片 ','Play from ')+time(p.t)+'</button>'+p.detail[lang]+'</div>';
  e.querySelector('button').onclick=()=>{if(edition){edition=0;seekTo=p.t;loadText();loadVideo(true)}else jump(p.t);topage()};
  e.addEventListener('toggle',()=>{if(e.open)typeset(e)});list.appendChild(e)
 });
 $('#labformula').innerHTML=LESSON.lab[lang];typeset($('#labformula'));last=-1;update(seekTo);syncAudio();drawLab()
}
function change(l,e){if(l===lang&&e===edition)return;let active=!video.paused;seekTo=edition===e?(video.currentTime||seekTo):0;lang=l;edition=e;loadText();loadVideo(active);replaceURL()}
function params(){
 let url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('lang',lang?'en':'zh');url.searchParams.set('v',edition?'short':'long');url.searchParams.set('t',Math.floor(video.currentTime||seekTo));return url
}
function replaceURL(){if(location.protocol!=='file:')history.replaceState(null,'',params())}
video.onclick=()=>{if(!video.controls)jump(video.currentTime||seekTo)};
$('#playfilm').onclick=()=>jump(video.ended?0:video.currentTime||seekTo);
$('#en').onclick=()=>change(1,edition);$('#zh').onclick=()=>change(0,edition);
$('#long').onclick=()=>change(lang,0);$('#short').onclick=()=>change(lang,1);
$('#copy').onclick=async()=>{let u=params().toString();if(location.protocol==='file:')u='https://holdonyb.github.io/hearing-shapes/'+params().search;try{await navigator.clipboard.writeText(u);$('#copy').textContent=tr('链接已复制','Copied');setTimeout(()=>$('#copy').textContent=tr('复制此刻链接','Copy timestamp'),2000)}catch{window.prompt(tr('复制链接','Copy link'),u)}};
const chapterProof=[0,0,0,0,0,0,0,0,1,6,6,3,4,9,9,9,7,3,9];
$('#derive').onclick=()=>{video.pause();if(last<5&&!edition){$('#lab').scrollIntoView();return}let j=edition?[0,0,1,8][last]:chapterProof[last];let e=$('#proof-'+j);e.open=true;typeset(e);e.scrollIntoView()};
let ctx=null,nodes=null,deg=0,running=false,sweeping=false,tick=0;
const teal='#52e3c9',gold='#ffbf70',white='#f0f8ff',grey='#a5becc',cyan='#81b9ff',tau=Math.PI*2;
function circ(c,x,y,r,col,fill=false,l=2){c.beginPath();c.arc(x,y,r,0,tau);c[fill?'fillStyle':'strokeStyle']=col;c.lineWidth=l;fill?c.fill():c.stroke()}
function line(c,x1,y1,x2,y2,col,w=2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function txt(c,x,y,s,col=grey,z=25,align='center'){c.font=z+'px "Segoe UI","Microsoft Yahei",sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)}
function arrow(c,x,y,l){line(c,x,y,x+l,y,teal,4);line(c,x+l-14,y-10,x+l,y,teal,4);line(c,x+l-14,y+10,x+l,y,teal,4)}
function complex(){let [re,im]=LESSON.wave[deg];return {re,im,amp:Math.hypot(re,im),phase:Math.atan2(im,re)*360/tau,sum:Math.hypot(re+.35,im)}}
function drawLab(){
 let c=$('#ring').getContext('2d'),cx=440,cy=342,r=246,rad=deg*tau/360;
 c.clearRect(0,0,880,680);
 for(let i=0;i<72;i++){let a=tau*i/72;line(c,cx+r*Math.cos(a),cy-r*Math.sin(a),cx+(r+(i%9?9:24))*Math.cos(a),cy-(r+(i%9?9:24))*Math.sin(a),i%9?'#335366':'#6c8e9f',2.4)}
 for(let j=-1;j<=1;j++)arrow(c,31,cy+82*j,265);
 circ(c,cx,cy,r,'#60819a',false,2);
 for(let i=1;i<5;i++)circ(c,cx,cy,50+i*39,'#34536b',false,2);
 circ(c,cx,cy,49.2,'#568cff',true);circ(c,cx,cy,49.2,cyan,false,3);
 txt(c,440,34,'90°');txt(c,440,650,'270°');txt(c,103,278,'180°');txt(c,785,342,'0°');
 let mx=cx+r*Math.cos(rad),my=cy-r*Math.sin(rad);
 line(c,cx,cy,mx,my,gold,3);circ(c,mx,my,48,'#0d2434',true);circ(c,mx,my,46,gold,false,4);
 line(c,mx,my-20,mx,my+1,gold,19);circ(c,mx,my-20,9.5,gold,true);circ(c,mx,my,9.5,gold,true);
 c.beginPath();c.arc(mx,my,19,0,Math.PI);c.strokeStyle=gold;c.lineWidth=4;c.stroke();line(c,mx,my+18,mx,my+29,gold,4);line(c,mx-13,my+29,mx+13,my+29,gold,4);
 let {re,im,amp,phase,sum}=complex();$('#amplitude').textContent=amp.toFixed(3);$('#phase').textContent=(phase>0?'+':'')+phase.toFixed(1)+'°';$('#result').textContent=sum.toFixed(3);
 c=$('#plot').getContext('2d');c.clearRect(0,0,1230,432);
 const py=190,px=88,pw=1105,h=161;
 for(let j=0;j<=8;j++){let x=px+pw*j/8;line(c,x,16,x,367,'#28485b');if(!(j%2))txt(c,x,401,j+(j===8?' ms':''),grey,27)}
 for(let j=-1;j<=1;j++){let y=py-h*j;line(c,px,y,1193,y,j?'#28485b':'#688797');txt(c,45,y,String(j),grey,26)}
 for(let [a,b,col,l] of [[.35,0,white,3],[re+.35,im,teal,$('#mix').checked?7:2],[re,im,gold,5]]){
  c.beginPath();for(let j=0;j<=800;j++){let p=j/800,phi=p*tau*2;c.lineTo(px+pw*p,py-h*(a*Math.cos(phi)+b*Math.sin(phi)))}c.strokeStyle=col;c.lineWidth=l;c.stroke()
 }
 $('#stationRead').textContent=tr('本次听到','Now playing')+'  ·  '+($('#mix').checked?tr('合成音','Sum'):tr('散射音','Scattered'));
 let delay=phase/360*4;
 $('#stationText').textContent=tr('以同一周期内最近的波峰比较，金线比白线'+(delay<0?'提前 ':'晚 ')+Math.abs(delay).toFixed(2)+' 毫秒。', 'Comparing the nearest crests, gold ' + (delay<0?'leads':'lags')+' white by '+Math.abs(delay).toFixed(2)+' ms.');
 $('#theta').value=deg;$('#degrees').textContent=deg+'°';$('#ring').setAttribute('aria-valuenow',deg);$$('[data-angle]').forEach(e=>press(e,Number(e.dataset.angle)===deg));setVol()
}
function setVol(){
 if(!nodes)return;
 let {re,im}=complex(),g=Number($('#vol').value),now=ctx.currentTime;
 nodes.g1.gain.setTargetAtTime((re+($('#mix').checked?.35:0))*g,now,.016);
 nodes.g2.gain.setTargetAtTime(im*g,now,.016)
}
function syncAudio(){$('#sweep').textContent=sweeping?tr('■ 停在这里','■ Hold here'):tr('↻ 绕一圈','↻ One lap');press($('#sweep'),sweeping);$('#listen').textContent=running?tr('Ⅱ  暂停','Ⅱ  Pause'):tr('▶  听声音','▶  Listen');press($('#listen'),running)}
function stopSweep(){cancelAnimationFrame(tick);sweeping=false;syncAudio()}
function stopAudio(){stopSweep();if(nodes){for(let g of [nodes.g1,nodes.g2])g.gain.setTargetAtTime(0,ctx.currentTime,.012);nodes.o1.stop(ctx.currentTime+.1);nodes.o2.stop(ctx.currentTime+.1);nodes=null}running=false;syncAudio()}
$('#listen').onclick=async()=>{
 if(running){stopAudio();return}video.pause();ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();
 let o1=ctx.createOscillator(),o2=ctx.createOscillator(),g1=ctx.createGain(),g2=ctx.createGain();
 o1.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0,1]),new Float32Array([0,0]),{disableNormalization:true}));
 for(let [o,g] of [[o1,g1],[o2,g2]]){o.frequency.value=250;g.gain.value=0;o.connect(g);g.connect(ctx.destination)}
 let t=ctx.currentTime+.02;o1.start(t);o2.start(t);nodes={o1,o2,g1,g2};running=true;setVol();syncAudio()
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio()});
$('#sweep').onclick=async()=>{
 if(sweeping){stopSweep();return}
 if(!running)await $('#listen').onclick();
 if(!running)return;
 let start=performance.now();sweeping=true;syncAudio();
 function lap(ms){
  if(!sweeping)return;
  let n=Math.min(360,Math.round((ms-start)*.020));
  if(n!==deg){deg=n;drawLab()}
  if(n===360){stopAudio();return}tick=requestAnimationFrame(lap)
 }
 tick=requestAnimationFrame(lap)
};
function setDeg(x){stopSweep();deg=Math.max(0,Math.min(360,Math.round(x)));drawLab()}
$('#theta').oninput=e=>setDeg(+e.target.value);$('#vol').oninput=setVol;$('#mix').onchange=drawLab;
$$('[data-angle]').forEach(e=>e.onclick=()=>setDeg(+e.dataset.angle));
function drag(e){let r=$('#ring').getBoundingClientRect(),x=(e.clientX-r.left)*880/r.width-440,y=342-(e.clientY-r.top)*680/r.height;if(Math.hypot(x,y)>40)setDeg((Math.atan2(y,x)*360/tau+360)%360)}
$('#ring').onpointerdown=e=>{$('#ring').setPointerCapture(e.pointerId);drag(e)};
$('#ring').onpointermove=e=>{if($('#ring').hasPointerCapture(e.pointerId))drag(e)};
$('#ring').onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();setDeg(deg+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1))}};
loadText();loadVideo();
