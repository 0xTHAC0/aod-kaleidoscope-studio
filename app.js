const W = 504, H = 1008;
const presets = [
  ['A','Crimson frost flora',12,['#ef4444','#fb7185','#fff','#fda4af']],
  ['B','Origin',12,['#f59e0b','#d97706','#93c5fd','#fef3c7']],
  ['C','Deep cobalt nebula',10,['#2563eb','#06b6d4','#93c5fd','#1d4ed8']],
  ['D','Turquoise fern filigree',12,['#10b981','#2dd4bf','#a7f3d0','#047857']],
  ['E','Glacial ice crystal',12,['#e2e8f0','#7dd3fc','#fff','#94a3b8']],
  ['F','Coral and indigo threads',14,['#f97316','#4f46e5','#fda4af','#818cf8']],
  ['G','Champagne silk mesh',16,['#f472b6','#fde68a','#ddd6fe','#fbcfe8']],
].map(([id,name,N,palette], index) => ({id,name,N,palette,seeds:[
  [252,260+index*11,25+index*7],[245,410+index*9,82+index*12],[265,580+index*7,145+index*9],[240,740-index*8,215+index*11],[255,330+index*15,305-index*8]
]}));
const $ = (id) => document.getElementById(id);
const dom = Object.fromEntries(['aod','source','screen','power','sleep','badge','clock','date','battery','subtitle','presets','seed','apply','upload','battery-toggle','clock-toggle','inspector-toggle','inspector','n','speed','x','y','theta','n-output','speed-output','x-output','y-output','theta-output','tele-n','tele-x','tele-y','tele-theta','inspector-title','toast','drop'].map(id=>[id,$(id)]));
const ctx = {aod:dom.aod.getContext('2d'), source:dom.source.getContext('2d')};
const state = {selected:1, seed:0, N:12, speed:1, x:252, y:398, theta:39.2, target:[252,398,39.2], start:[210,320,-15], wake:1, awake:true, dragging:false, elapsed:0, last:performance.now(), textures:[]};
const isAndroidApp = new URLSearchParams(location.search).get('platform') === 'android';

function textureFor(preset, index) {
  const canvas=document.createElement('canvas'), c=canvas.getContext('2d'); canvas.width=W;canvas.height=H;
  c.fillStyle='#000';c.fillRect(0,0,W,H);c.globalCompositeOperation='lighter';
  for(let bundle=0;bundle<7;bundle++) for(let strand=0;strand<25;strand++){
    const fraction=strand/24-.5, col=preset.palette[bundle%preset.palette.length]; c.beginPath(); let ex=0,ey=0;
    for(let y=-40;y<H+40;y+=12){const t=y/H; const x=W/2+Math.sin(t*9+bundle*1.37+index)*122+Math.cos(t*17+strand*.29)*42+fraction*(78+Math.sin(t*15)*23); y<-30?c.moveTo(x,y):c.lineTo(x,y);ex=x;ey=y}
    c.strokeStyle=col;c.globalAlpha=.13+(1-Math.abs(fraction))*.33;c.lineWidth=1.1+(bundle%3===0?1.3:0);c.stroke();
    if(strand%3===0){c.globalAlpha=.75;c.fillStyle=preset.palette[(bundle+1)%preset.palette.length];c.beginPath();c.arc(ex,ey,2.4,0,Math.PI*2);c.fill()}
  }
  const glow=c.createRadialGradient(W*.5,H*.5,20,W*.5,H*.5,H*.65);glow.addColorStop(0,'rgba(255,255,255,.1)');glow.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=1;c.fillStyle=glow;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';return canvas;
}
state.textures=presets.map(textureFor);
const imageState = presets.map(() => 'idle');

function normalizeImage(image) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.width = W; canvas.height = H; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const scale = Math.min(W / image.naturalWidth, H / image.naturalHeight);
  const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
  c.drawImage(image, (W - width) / 2, (H - height) / 2, width, height);
  return canvas;
}
function loadPresetImage(index) {
  if (imageState[index] !== 'idle') return;
  imageState[index] = 'loading';
  const image = new Image();
  image.onload = () => { state.textures[index] = normalizeImage(image); imageState[index] = 'loaded'; };
  image.onerror = () => { imageState[index] = 'fallback'; };
  image.src = `assets/${presets[index].id}.png`;
}

function drawKaleidoscope(c,w,h,texture,N,x,y,theta,bloom=1){
  c.clearRect(0,0,w,h);const cx=w/2,cy=h/2,r=Math.min(w,h)*.47*bloom,slice=Math.PI*2/N,scale=r/112,angle=theta*Math.PI/180;c.save();c.translate(cx,cy);
  for(let i=0;i<N;i++){c.save();c.rotate(i*slice);if(i%2)c.scale(-1,1);c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-Math.PI/2-slice/2-.012,-Math.PI/2+slice/2+.012);c.closePath();c.clip();c.scale(scale,scale);c.rotate(-angle);c.drawImage(texture,-x,-y,W,H);c.restore()}
  const v=c.createRadialGradient(0,0,r*.71,0,0,r);v.addColorStop(0,'transparent');v.addColorStop(1,'rgba(0,0,0,.65)');c.fillStyle=v;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.restore();
}
function drawSource(){
  const c=ctx.source, tex=state.textures[state.selected];c.clearRect(0,0,W,H);c.drawImage(tex,0,0);c.strokeStyle='#3b82f6';c.lineWidth=4;c.strokeRect(2,2,W-4,H-4);c.fillStyle='#2563eb';c.fillRect(0,0,71,28);c.fillStyle='white';c.font='500 15px JetBrains Mono';c.fillText('IMAGE',9,19);
  c.save();c.translate(state.x,state.y);c.rotate(state.theta*Math.PI/180);const r=112,slice=Math.PI*2/state.N;c.setLineDash([8,8]);c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();c.setLineDash([]);
  for(let i=0;i<state.N;i++){const a=i*slice-Math.PI/2;c.strokeStyle=i?'rgba(255,255,255,.28)':'#60a5fa';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.stroke()}
  c.fillStyle='rgba(59,130,246,.32)';c.strokeStyle='#60a5fa';c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-Math.PI/2-slice/2,-Math.PI/2+slice/2);c.closePath();c.fill();c.stroke();c.fillStyle='white';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();c.restore();
}
function sync(){
  const p=presets[state.selected];dom.subtitle.textContent=`CASE A-0${state.selected+1}: ${p.name} (${p.id}.png)`;dom['inspector-title'].textContent=`CASE A-0${state.selected+1}: ${p.name.toUpperCase()}`;dom.badge.textContent=`${p.id}.png · Seed ${state.seed+1}/5`;dom.seed.textContent=`Seed ${state.seed+1} / 5`;
  dom.n.value=state.N;dom.x.value=Math.round(state.x);dom.y.value=Math.round(state.y);dom.theta.value=state.theta.toFixed(1);dom['n-output'].textContent=`${state.N} (${(360/state.N).toFixed(1)}°)`;dom['speed-output'].textContent=`${state.speed.toFixed(1)}×`;dom['x-output'].textContent=Math.round(state.x);dom['y-output'].textContent=Math.round(state.y);dom['theta-output'].textContent=`${state.theta.toFixed(1)}°`;dom['tele-n'].textContent=state.N;dom['tele-x'].textContent=(state.x-W).toFixed(2);dom['tele-y'].textContent=(state.y-H).toFixed(2);dom['tele-theta'].textContent=`${state.theta.toFixed(1)}°`;
}
function setTarget(x,y,theta,animate=true){x=Math.max(60,Math.min(444,x));y=Math.max(80,Math.min(928,y));theta=(theta%360+360)%360;state.target=[x,y,theta];if(!animate){state.start=[x,y,theta];state.x=x;state.y=y;state.theta=theta}sync()}
function wake(random=true){const p=presets[state.selected];if(random){let n=Math.floor(Math.random()*5);if(n===state.seed)n=(n+1)%5;state.seed=n}const [x,y,t]=p.seeds[state.seed];state.start=[x+(Math.random()-.5)*90,y+(Math.random()-.5)*130,t-40];setTarget(x,y,t);state.awake=true;state.wake=.04;dom.sleep.style.opacity=0}
function choose(index){state.selected=index;state.seed=0;state.N=presets[index].N;loadPresetImage(index);dom.presets.querySelectorAll('.preset').forEach((b,i)=>b.classList.toggle('active',i===index));wake(false);sync()}
function thumbnail(canvas,index,time){const p=presets[index],s=p.seeds[0];drawKaleidoscope(canvas.getContext('2d'),112,112,state.textures[index],index===state.selected?state.N:p.N,s[0]+Math.sin(time+index)*5,s[1],s[2]+time*4)}
function buildPresets(){presets.forEach((p,index)=>{const b=document.createElement('button'),can=document.createElement('canvas');b.className='preset';b.type='button';b.title=p.name;can.width=can.height=112;b.append(can,document.createTextNode(`${p.id}.png`));b.onclick=()=>choose(index);dom.presets.append(b)})}
function updateClock(){if(!dom['clock-toggle'].checked){dom.clock.textContent='10:08';dom.date.textContent='Tuesday, September 24';return}const d=new Date();dom.clock.textContent=d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:false});dom.date.textContent=d.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'})}
function notice(text){dom.toast.textContent=text;dom.toast.classList.add('show');clearTimeout(notice.timer);notice.timer=setTimeout(()=>dom.toast.classList.remove('show'),2500)}
function loop(now){const dt=Math.min((now-state.last)/1000,.1);state.last=now;state.elapsed+=dt*state.speed;state.wake=state.awake?Math.min(1,state.wake+dt*(.95+state.speed*.45)):Math.max(0,state.wake-dt*2.5);const ease=1-(1-state.wake)**3;const drift=state.dragging?0:1;state.x=state.start[0]+(state.target[0]-state.start[0])*ease+Math.sin(state.elapsed*.7)*5.5*drift;state.y=state.start[1]+(state.target[1]-state.start[1])*ease+Math.cos(state.elapsed*.55)*7.5*drift;state.theta=(state.start[2]+(state.target[2]-state.start[2])*ease+state.elapsed*5.5*drift+3600)%360;if(!isAndroidApp)drawKaleidoscope(ctx.aod,560,560,state.textures[state.selected],state.N,state.x,state.y,state.theta,.42+.58*ease);if(dom['inspector-toggle'].checked&&!dom.inspector.hidden)drawSource();if(!isAndroidApp||now-(state.thumbnailAt||0)>250){state.thumbnailAt=now;dom.presets.querySelectorAll('canvas').forEach((can,i)=>thumbnail(can,i,state.elapsed))}if(!state.dragging)sync();requestAnimationFrame(loop)}
function toggle(){state.awake=!state.awake;if(state.awake)wake(true);else dom.sleep.style.opacity=1}
function upload(file){if(!file?.type.startsWith('image/'))return;const img=new Image();img.onload=()=>{state.textures[state.selected]=normalizeImage(img);wake(true);notice(`Loaded ${file.name}`)};img.src=URL.createObjectURL(file)}
buildPresets();choose(1);updateClock();setInterval(updateClock,1000);requestAnimationFrame(loop);
dom.screen.onclick=toggle;dom.power.onclick=(e)=>{e.stopPropagation();toggle()};dom.seed.onclick=()=>wake(true);dom.apply.onclick=()=>{wake(true);notice(`Applied ${presets[state.selected].name}`)};dom.upload.onchange=e=>upload(e.target.files[0]);
dom['battery-toggle'].onchange=e=>dom.battery.hidden=!e.target.checked;dom['clock-toggle'].onchange=updateClock;dom['inspector-toggle'].onchange=e=>dom.inspector.hidden=!e.target.checked;dom.n.oninput=e=>{state.N=+e.target.value;sync()};dom.speed.oninput=e=>{state.speed=+e.target.value;sync()};dom.x.oninput=e=>setTarget(+e.target.value,state.target[1],state.target[2],false);dom.y.oninput=e=>setTarget(state.target[0],+e.target.value,state.target[2],false);dom.theta.oninput=e=>setTarget(state.target[0],state.target[1],+e.target.value,false);
function scrub(e){const r=dom.source.getBoundingClientRect();setTarget((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H,state.target[2],false)}dom.source.onpointerdown=e=>{state.dragging=true;dom.source.setPointerCapture(e.pointerId);scrub(e)};dom.source.onpointermove=e=>{if(state.dragging)scrub(e)};dom.source.onpointerup=()=>state.dragging=false;dom.source.onwheel=e=>{e.preventDefault();setTarget(state.target[0],state.target[1],state.target[2]+e.deltaY*.08,false)};
window.addEventListener('dragover',e=>{e.preventDefault();dom.drop.classList.add('visible')});dom.drop.addEventListener('dragleave',()=>dom.drop.classList.remove('visible'));window.addEventListener('drop',e=>{e.preventDefault();dom.drop.classList.remove('visible');upload(e.dataTransfer.files[0])});

// Ambient-mode additions. They intentionally share the Studio renderer and state.
const ambientDom={root:$('ambient'),canvas:$('ambient-canvas'),clock:$('ambient-clock'),date:$('ambient-date'),battery:$('ambient-battery'),settings:$('dream-settings')};
const ambientCtx=ambientDom.canvas.getContext('2d'), STORAGE_KEY='aod-kaleidoscope-state-v1';
function saveVisualState(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({selected:state.selected,seed:state.seed,N:state.N,speed:state.speed,target:state.target,showBattery:!dom.battery.hidden,liveClock:dom['clock-toggle'].checked,showInspector:dom['inspector-toggle'].checked,customTexture:state.customTexture||null}))}catch{}}
function restoreVisualState(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));if(!saved)return;choose(saved.selected??1);state.seed=saved.seed??0;state.N=saved.N??state.N;state.speed=saved.speed??1;setTarget(...(saved.target||presets[state.selected].seeds[state.seed]),false);dom['battery-toggle'].checked=saved.showBattery!==false;dom.battery.hidden=saved.showBattery===false;dom['clock-toggle'].checked=!!saved.liveClock;dom['inspector-toggle'].checked=saved.showInspector!==false;dom.inspector.hidden=saved.showInspector===false;if(saved.customTexture)receiveCustomTexture(saved.customTexture,false)}catch{}}
function receiveCustomTexture(url,persist=true){const img=new Image();img.onload=()=>{state.textures[state.selected]=normalizeImage(img);state.customTexture=url;if(persist)saveVisualState();notice('Custom texture applied')};img.src=url}
window.receiveCustomTexture=receiveCustomTexture;
['n','speed','x','y','theta','battery-toggle','clock-toggle','inspector-toggle','seed'].forEach(id=>dom[id].addEventListener('change',saveVisualState));
const chooseForAmbient=choose;choose=(index)=>{chooseForAmbient(index);saveVisualState()};
function startAmbient(){const native=window.AODNative;if(native?.startAmbientPreview)native.startAmbientPreview();else location.search='?mode=ambient'}
function exitAmbient(){const native=window.AODNative;if(native?.exitAmbientPreview)native.exitAmbientPreview();else location.href=location.pathname}
function ambientClock(){const now=new Date();ambientDom.clock.textContent=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});ambientDom.date.textContent=now.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});let level='';try{level=window.AODNative?.batteryLevel?.()||''}catch{}ambientDom.battery.textContent=level?`${level}%`:''}
function beginAmbient(mode){restoreVisualState();document.body.classList.add('ambient-active');ambientDom.root.hidden=false;ambientDom.root.classList.toggle('dream',mode==='dream');if(isAndroidApp){ambientDom.canvas.width=ambientDom.canvas.height=512}ambientClock();setInterval(ambientClock,60000);if(mode!=='dream')ambientDom.root.addEventListener('click',exitAmbient,{once:true});let lastRender=0;const render=now=>{if(now-lastRender>33){lastRender=now;const driftX=Math.sin(state.elapsed*.09)*8,driftY=Math.cos(state.elapsed*.07)*8;drawKaleidoscope(ambientCtx,ambientDom.canvas.width,ambientDom.canvas.height,state.textures[state.selected],state.N,state.x+driftX,state.y+driftY,state.theta,.92)}requestAnimationFrame(render)};requestAnimationFrame(render)}
dom.apply.addEventListener('click',startAmbient);ambientDom.settings.addEventListener('click',()=>{if(window.AODNative?.openDreamSettings)window.AODNative.openDreamSettings();else notice('Android screen-saver setup is available in the APK')});
dom.upload.addEventListener('change',e=>{const file=e.target.files?.[0];if(window.AODNative?.pickTexture){window.AODNative.pickTexture();e.target.value=''}else if(file){const reader=new FileReader();reader.onload=()=>receiveCustomTexture(reader.result);reader.readAsDataURL(file)}});
if(['ambient','dream'].includes(new URLSearchParams(location.search).get('mode')))beginAmbient(new URLSearchParams(location.search).get('mode'));else restoreVisualState();
if(isAndroidApp){const home=$('android-home'),openConfig=$('config-toggle'),homeStart=$('android-start');document.body.classList.add('android-app');home.hidden=false;dom['inspector-toggle'].checked=false;dom.inspector.hidden=true;openConfig.addEventListener('click',()=>document.body.classList.add('configuration-open'));homeStart.addEventListener('click',startAmbient);saveVisualState();}
