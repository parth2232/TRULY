'use strict';

/* ═══════════════════════════════════════
   TAB SWITCHER
═══════════════════════════════════════ */
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.mode-page').forEach(p => p.classList.remove('active'));
  document.getElementById('tab' + tab.charAt(0).toUpperCase() + tab.slice(1)).classList.add('active');
  document.getElementById('mode' + tab.charAt(0).toUpperCase() + tab.slice(1)).classList.add('active');
}

/* ═══════════════════════════════════════
   CONFIG
═══════════════════════════════════════ */
const NUM  = 5000;
const TMPL = ['heart','truly','galaxy','dna'];

/* ═══════════════════════════════════════
   THREE SETUP — PARTICLE MODE
═══════════════════════════════════════ */
const canvas   = document.getElementById('threeCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.setSize(window.innerWidth, window.innerHeight - 48);
renderer.setClearColor(0x000000,1);

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth/(window.innerHeight-48), 0.1, 1000);
camera.position.z = 5;

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight-48);
  camera.aspect = window.innerWidth/(window.innerHeight-48);
  camera.updateProjectionMatrix();
});

/* ═══════════════════════════════════════
   SPRITE TEXTURE
═══════════════════════════════════════ */
function makeSpriteTex() {
  const sz=64, c=document.createElement('canvas');
  c.width=c.height=sz;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);
  g.addColorStop(0,'rgba(255,255,255,1)');
  g.addColorStop(0.4,'rgba(255,255,255,0.6)');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g; ctx.fillRect(0,0,sz,sz);
  return new THREE.CanvasTexture(c);
}
const spriteTexture = makeSpriteTex();

/* ═══════════════════════════════════════
   GEOMETRY
═══════════════════════════════════════ */
const geo    = new THREE.BufferGeometry();
const posArr = new Float32Array(NUM*3);
const colArr = new Float32Array(NUM*3);

for (let i=0;i<NUM;i++) {
  const theta=Math.random()*Math.PI*2, phi=Math.acos(2*Math.random()-1);
  const r=2.5+Math.random()*2;
  posArr[i*3]  =r*Math.sin(phi)*Math.cos(theta);
  posArr[i*3+1]=r*Math.sin(phi)*Math.sin(theta);
  posArr[i*3+2]=r*Math.cos(phi);
  colArr[i*3]=0.4+Math.random()*0.3; colArr[i*3+1]=0.4+Math.random()*0.3; colArr[i*3+2]=0.6+Math.random()*0.4;
}
geo.setAttribute('position',new THREE.BufferAttribute(posArr,3));
geo.setAttribute('color',   new THREE.BufferAttribute(colArr,3));

const mat = new THREE.PointsMaterial({
  size:0.06, map:spriteTexture, vertexColors:true,
  transparent:true, depthWrite:false,
  blending:THREE.AdditiveBlending, sizeAttenuation:true,
});
const mesh = new THREE.Points(geo,mat);
scene.add(mesh);

// Stars
const starGeo=new THREE.BufferGeometry();
const starPos=new Float32Array(1500*3);
for(let i=0;i<starPos.length;i++) starPos[i]=(Math.random()-0.5)*80;
starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
scene.add(new THREE.Points(starGeo,
  new THREE.PointsMaterial({size:0.04,color:0x8888cc,transparent:true,opacity:0.4})
));

/* ═══════════════════════════════════════
   DUST CLOUD
═══════════════════════════════════════ */
const dustPos=new Float32Array(NUM*3);
const dustCol=new Float32Array(NUM*3);
for(let i=0;i<NUM;i++){
  const theta=Math.random()*Math.PI*2, phi=Math.acos(2*Math.random()-1);
  const r=1+Math.random()*2.5;
  dustPos[i*3]=r*Math.sin(phi)*Math.cos(theta);
  dustPos[i*3+1]=r*Math.sin(phi)*Math.sin(theta);
  dustPos[i*3+2]=r*Math.cos(phi);
  const b=0.3+Math.random()*0.4;
  dustCol[i*3]=b*0.6; dustCol[i*3+1]=b*0.7; dustCol[i*3+2]=b;
}

/* ═══════════════════════════════════════
   TEMPLATES
═══════════════════════════════════════ */
function heartPts(n){
  const p=[],c=[];
  for(let i=0;i<n;i++){
    const t=(i/n)*Math.PI*2, j=(Math.random()-0.5)*0.06;
    p.push(16*Math.pow(Math.sin(t),3)*0.12+j,
      (13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*0.12+j,
      (Math.random()-0.5)*0.15);
    const col=new THREE.Color().setHSL((330+Math.random()*40)/360,1,0.55+Math.random()*0.25);
    c.push(col.r,col.g,col.b);
  } return{p,c};
}
function trulyPts(n){
  const cnv=document.createElement('canvas'); cnv.width=300; cnv.height=80;
  const ctx=cnv.getContext('2d');
  ctx.fillStyle='#000'; ctx.fillRect(0,0,300,80);
  ctx.fillStyle='#fff'; ctx.font='bold 62px Arial';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('TRULY',150,40);
  const d=ctx.getImageData(0,0,300,80).data, pts=[];
  for(let y=0;y<80;y++) for(let x=0;x<300;x++)
    if(d[(y*300+x)*4]>128) pts.push([(x-150)/300*5.5,(40-y)/80*1.8]);
  const p=[],c=[];
  for(let i=0;i<n;i++){
    const pt=pts[i%pts.length];
    p.push(pt[0]+(Math.random()-0.5)*0.03,pt[1]+(Math.random()-0.5)*0.03,(Math.random()-0.5)*0.12);
    const col=new THREE.Color().setHSL(pt[0]/5.5+0.5,1,0.62);
    c.push(col.r,col.g,col.b);
  } return{p,c};
}
function galaxyPts(n){
  const p=[],c=[];
  for(let i=0;i<n;i++){
    const arm=i%3,t=Math.random(),ang=arm*(Math.PI*2/3)+t*Math.PI*3;
    const r=t*2.2,j=(1-t)*0.3;
    p.push(Math.cos(ang)*r+(Math.random()-0.5)*j,(Math.random()-0.5)*0.15*t,Math.sin(ang)*r+(Math.random()-0.5)*j);
    const col=new THREE.Color().setHSL(0.55+t*0.3+arm*0.1,1,0.5+t*0.3);
    c.push(col.r,col.g,col.b);
  } return{p,c};
}
function dnaPts(n){
  const p=[],c=[];
  for(let i=0;i<n;i++){
    const t=i/n,ang=t*Math.PI*10,s=i%2===0?1:-1;
    p.push(Math.cos(ang+s*Math.PI)*0.8+(Math.random()-0.5)*0.05,
      (t-0.5)*3.5+(Math.random()-0.5)*0.05,
      Math.sin(ang+s*Math.PI)*0.8+(Math.random()-0.5)*0.05);
    const col=new THREE.Color().setHSL(s===1?0.55:0.92,1,0.62);
    c.push(col.r,col.g,col.b);
  } return{p,c};
}
function getTemplate(name){
  switch(name){
    case'heart': return heartPts(NUM);
    case'truly': return trulyPts(NUM);
    case'galaxy':return galaxyPts(NUM);
    case'dna':   return dnaPts(NUM);
    default:     return heartPts(NUM);
  }
}

/* ═══════════════════════════════════════
   MORPH STATE
═══════════════════════════════════════ */
let curName='heart',tmplIdx=0;
let srcPos=Float32Array.from(posArr),srcCol=Float32Array.from(colArr);
let dstPos=new Float32Array(NUM*3),dstCol=new Float32Array(NUM*3);
let morphing=false,morphT=0;
const MORPH_SPEED=1.6;
let basePos=new Float32Array(NUM*3),baseCol=new Float32Array(NUM*3);
let currentSize=1.0,targetSize=1.0;
const vel=new Float32Array(NUM*3);
let autoRot=true,rotSpd=0.004,clrShift=0;
let handVisible=false,handWasVisible=false;

(function(){
  const d=getTemplate('heart');
  basePos=new Float32Array(d.p); baseCol=new Float32Array(d.c);
})();

function ease(t){return t<0.5?2*t*t:-1+(4-2*t)*t;}
function startMorph(nd,nc){
  srcPos=Float32Array.from(geo.attributes.position.array);
  srcCol=Float32Array.from(geo.attributes.color.array);
  dstPos=Float32Array.from(nd); dstCol=Float32Array.from(nc);
  morphing=true; morphT=0;
}
function scaleBase(base,s){
  const out=new Float32Array(base.length);
  for(let i=0;i<base.length;i++) out[i]=base[i]*s;
  return out;
}
function switchTemplate(name){
  document.querySelectorAll('.btn[data-template]').forEach(b=>{
    b.classList.toggle('active',b.dataset.template===name);
  });
  const d=getTemplate(name);
  basePos=new Float32Array(d.p); baseCol=new Float32Array(d.c);
  curName=name; tmplIdx=TMPL.indexOf(name);
  document.getElementById('hudTemplate').textContent=name.toUpperCase();
  if(handVisible) startMorph(scaleBase(basePos,currentSize),baseCol);
}
function cycleTemplate(){
  tmplIdx=(tmplIdx+1)%TMPL.length;
  switchTemplate(TMPL[tmplIdx]);
}
function explode(){
  for(let i=0;i<NUM;i++){
    vel[i*3]=(Math.random()-0.5)*0.22;
    vel[i*3+1]=(Math.random()-0.5)*0.22;
    vel[i*3+2]=(Math.random()-0.5)*0.22;
  }
  setTimeout(()=>{
    vel.fill(0);
    if(handVisible) startMorph(scaleBase(basePos,currentSize),baseCol);
  },700);
}

/* ═══════════════════════════════════════
   AUDIO
═══════════════════════════════════════ */
let audioCtx=null,analyser=null,audioData=null,audioOn=false;
function toggleAudio(){
  if(!audioCtx){
    audioCtx=new(window.AudioContext||window.webkitAudioContext)();
    analyser=audioCtx.createAnalyser(); analyser.fftSize=256;
    audioData=new Uint8Array(analyser.frequencyBinCount);
    analyser.connect(audioCtx.destination); audioOn=true; beatLoop();
  }else{audioOn=!audioOn; audioOn?audioCtx.resume():audioCtx.suspend();}
  document.getElementById('audioBtn').classList.toggle('active',audioOn);
}
function beatLoop(){
  function tick(){
    if(!audioOn||!audioCtx)return;
    const t=audioCtx.currentTime+0.02;
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.connect(g);g.connect(analyser);
    o.frequency.setValueAtTime(110,t);
    o.frequency.exponentialRampToValueAtTime(0.01,t+0.3);
    g.gain.setValueAtTime(0.35,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+0.3);
    o.start(t);o.stop(t+0.35); setTimeout(tick,(60/128)*1000);
  }tick();
}

/* ═══════════════════════════════════════
   SIZE UI
═══════════════════════════════════════ */
function updateSizeUI(s){
  const pct=((s-0.3)/(3.0-0.3))*100;
  const fill=document.getElementById('sizeFill');
  const val=document.getElementById('sizeVal');
  const sp=document.getElementById('hudSpread');
  if(fill) fill.style.height=Math.min(pct,100)+'%';
  if(val)  val.textContent=s.toFixed(1)+'×';
  if(sp)   sp.textContent=s.toFixed(2);
}

/* ═══════════════════════════════════════
   SPIN ARC
═══════════════════════════════════════ */
const spinArcEl=document.getElementById('spinArcCanvas');
spinArcEl.width=spinArcEl.height=80;
const spinCtx=spinArcEl.getContext('2d');
function drawSpinArc(p){
  spinCtx.clearRect(0,0,80,80);
  if(p<=0.02)return;
  spinCtx.beginPath(); spinCtx.arc(40,40,28,0,Math.PI*2);
  spinCtx.strokeStyle='rgba(255,255,255,0.07)'; spinCtx.lineWidth=4; spinCtx.stroke();
  const g=spinCtx.createLinearGradient(0,0,80,80);
  g.addColorStop(0,'#ff6ec7'); g.addColorStop(1,'#67e8f9');
  spinCtx.beginPath();
  spinCtx.arc(40,40,28,-Math.PI/2,-Math.PI/2+p*Math.PI*2);
  spinCtx.strokeStyle=g; spinCtx.lineWidth=4; spinCtx.lineCap='round'; spinCtx.stroke();
  spinCtx.fillStyle='rgba(255,255,255,0.5)';
  spinCtx.font='bold 9px Segoe UI'; spinCtx.textAlign='center'; spinCtx.textBaseline='middle';
  spinCtx.fillText('SPIN',40,40);
}

let badgeTO=null;
function showBadge(txt){
  const el=document.getElementById('gestureBadge');
  el.textContent=txt;
  el.style.transform='translate(-50%,-50%) scale(1)'; el.style.opacity='1';
  clearTimeout(badgeTO);
  badgeTO=setTimeout(()=>{el.style.transform='translate(-50%,-50%) scale(0)'; el.style.opacity='0';},1200);
}

/* ═══════════════════════════════════════
   GESTURE CLASSIFIER
═══════════════════════════════════════ */
function classify(lm){
  const tips=[8,12,16,20],mcps=[5,9,13,17];
  const up=tips.map((tip,i)=>lm[tip].y<lm[mcps[i]].y-0.02);
  const thumbUp=Math.hypot(lm[4].x-lm[2].x,lm[4].y-lm[2].y)>
                Math.hypot(lm[3].x-lm[2].x,lm[3].y-lm[2].y);
  const count=up.filter(Boolean).length+(thumbUp?1:0);
  const pinch=Math.hypot(lm[4].x-lm[8].x,lm[4].y-lm[8].y);
  if(pinch<0.055)                       return 'pinch';
  if(count>=4)                          return 'open';
  if(count<=1&&!up[0])                  return 'fist';
  if(up[0]&&up[1]&&!up[2]&&!up[3])     return 'peace';
  if(up[0]&&!up[1]&&!up[2]&&!up[3])    return 'point';
  if(up[0]&&up[1]&&up[2]&&!up[3])      return 'three';
  return 'other';
}

/* ═══════════════════════════════════════
   MEDIAPIPE — PARTICLE MODE
═══════════════════════════════════════ */
const videoEl   =document.getElementById('video');
const handCanvas=document.getElementById('handCanvas');
const handCtx   =handCanvas.getContext('2d');

const GESTURE_CONFIRM=3;
let gestureBuffer=[],confirmedGest='',lastActedGest='';
let gestCooldown=0,warmup=50;
let prevWristAngle=null,accumulatedSpin=0;
const SPIN_THRESHOLD=Math.PI*0.85;
let spinCooldown=0;

const handsMP=new Hands({locateFile:f=>`https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`});
handsMP.setOptions({maxNumHands:1,modelComplexity:1,minDetectionConfidence:0.7,minTrackingConfidence:0.65});

handsMP.onResults(res=>{
  handCanvas.width =videoEl.videoWidth ||180;
  handCanvas.height=videoEl.videoHeight||135;
  handCtx.clearRect(0,0,handCanvas.width,handCanvas.height);
  if(gestCooldown>0)gestCooldown--;
  if(spinCooldown>0)spinCooldown--;

  if(!res.multiHandLandmarks?.length){
    if(handWasVisible) startMorph(dustPos,dustCol);
    handVisible=false; handWasVisible=false;
    prevWristAngle=null; accumulatedSpin=0;
    gestureBuffer=[]; confirmedGest=''; lastActedGest='';
    targetSize=1.0; drawSpinArc(0);
    document.getElementById('hudGesture').textContent='—';
    camera.position.x+=(0-camera.position.x)*0.04;
    return;
  }

  const lm=res.multiHandLandmarks[0];
  drawConnectors(handCtx,lm,HAND_CONNECTIONS,{color:'rgba(100,200,255,0.7)',lineWidth:1.5});
  drawLandmarks(handCtx,lm,{color:'rgba(255,100,200,1)',lineWidth:1,radius:2.5});

  if(!handWasVisible) startMorph(scaleBase(basePos,currentSize),baseCol);
  handVisible=true; handWasVisible=true;

  if(warmup>0){warmup--; document.getElementById('hudGesture').textContent='READY…'; return;}

  const raw=classify(lm);
  gestureBuffer.push(raw);
  if(gestureBuffer.length>GESTURE_CONFIRM) gestureBuffer.shift();
  if(gestureBuffer.every(g=>g===gestureBuffer[0])) confirmedGest=gestureBuffer[0];
  document.getElementById('hudGesture').textContent=confirmedGest.toUpperCase();

  if(confirmedGest==='open'||confirmedGest==='fist'){
    targetSize=0.4+(1-lm[9].y)*2.6;
  }

  const dx=lm[9].x-lm[0].x,dy=lm[9].y-lm[0].y;
  const wAngle=Math.atan2(dy,dx);
  if(prevWristAngle!==null&&spinCooldown===0){
    let delta=wAngle-prevWristAngle;
    if(delta> Math.PI)delta-=Math.PI*2;
    if(delta<-Math.PI)delta+=Math.PI*2;
    accumulatedSpin+=delta;
    if(Math.abs(accumulatedSpin)>=SPIN_THRESHOLD){
      cycleTemplate();
      showBadge('🔄 '+TMPL[tmplIdx].toUpperCase());
      accumulatedSpin=0; spinCooldown=50;
    }
  }
  prevWristAngle=wAngle; accumulatedSpin*=0.96;
  drawSpinArc(Math.min(Math.abs(accumulatedSpin)/SPIN_THRESHOLD,1));

  if(confirmedGest!==lastActedGest&&gestCooldown===0){
    switch(confirmedGest){
      case'peace':
        cycleTemplate(); showBadge('✌️ '+TMPL[tmplIdx].toUpperCase());
        gestCooldown=50; break;
      case'point':
        showBadge('☝️ Explode!'); explode(); gestCooldown=45; break;
      case'three':
        rotSpd=rotSpd>0.005?0.001:0.016;
        showBadge('🤟 '+(rotSpd>0.005?'Fast':'Slow')); gestCooldown=45; break;
    }
    lastActedGest=confirmedGest;
  }
  camera.position.x+=((lm[9].x-0.5)*1.2-camera.position.x)*0.05;
});

const mpCam=new Camera(videoEl,{
  onFrame:async()=>{await handsMP.send({image:videoEl});},
  width:320,height:240
});

async function initCamera(){
  document.getElementById('loadingMsg').textContent='Requesting camera…';
  try{
    await mpCam.start();
    document.getElementById('loadingMsg').textContent='Ready!';
    setTimeout(()=>{document.getElementById('loading').style.display='none';},500);
  }catch(e){
    console.warn(e);
    document.getElementById('loadingMsg').textContent='⚠️ No camera — use buttons';
    setTimeout(()=>{document.getElementById('loading').style.display='none';},1800);
  }
}

/* ═══════════════════════════════════════
   MOUSE/TOUCH — PARTICLE MODE
═══════════════════════════════════════ */
let mdown=false,lmx=0;
canvas.addEventListener('mousedown',e=>{mdown=true;lmx=e.clientX;autoRot=false;});
canvas.addEventListener('mouseup',  ()=>{mdown=false;autoRot=true;});
canvas.addEventListener('mousemove',e=>{if(!mdown)return;mesh.rotation.y+=(e.clientX-lmx)*0.005;lmx=e.clientX;});
canvas.addEventListener('wheel',e=>{camera.position.z=Math.max(2,Math.min(14,camera.position.z+e.deltaY*0.01));},{passive:true});
let lt=null;
canvas.addEventListener('touchstart',e=>{lt=e.touches[0];autoRot=false;},{passive:true});
canvas.addEventListener('touchend',  ()=>{lt=null;autoRot=true;});
canvas.addEventListener('touchmove', e=>{if(!lt)return;mesh.rotation.y+=(e.touches[0].clientX-lt.clientX)*0.005;lt=e.touches[0];},{passive:true});

/* ═══════════════════════════════════════
   MAIN LOOP
═══════════════════════════════════════ */
let time=0,last=performance.now(),fps=[];

function animate(){
  requestAnimationFrame(animate);
  const now=performance.now(),dt=Math.min((now-last)/1000,0.05);
  last=now; time+=dt;

  fps.push(1/dt); if(fps.length>30)fps.shift();
  if(Math.floor(time*3)%3===0)
    document.getElementById('hudFPS').textContent=Math.round(fps.reduce((a,b)=>a+b)/fps.length);

  currentSize+=(targetSize-currentSize)*0.06;
  updateSizeUI(currentSize);

  if(audioOn&&analyser){
    analyser.getByteFrequencyData(audioData);
    const avg=audioData.reduce((a,b)=>a+b)/audioData.length/255;
    mat.opacity=0.75+avg*0.5; mat.size=0.06+avg*0.05;
    if(avg>0.15) targetSize=Math.max(targetSize,1.0+avg*0.8);
  }else{mat.opacity=0.88;}

  const pa=geo.attributes.position.array;
  const ca=geo.attributes.color.array;

  if(morphing){
    morphT=Math.min(morphT+dt*MORPH_SPEED,1);
    const ep=ease(morphT);
    for(let i=0;i<NUM*3;i++){pa[i]=srcPos[i]*(1-ep)+dstPos[i]*ep; ca[i]=srcCol[i]*(1-ep)+dstCol[i]*ep;}
    if(morphT>=1){morphing=false;srcPos.set(pa);srcCol.set(ca);}
    geo.attributes.position.needsUpdate=true;
    geo.attributes.color.needsUpdate=true;
  }else if(!handVisible){
    for(let i=0;i<NUM;i++){
      const b=i*3;
      pa[b]  +=(Math.sin(time*0.3+i*0.037)*0.003)+vel[b];
      pa[b+1]+=(Math.cos(time*0.25+i*0.029)*0.003)+vel[b+1];
      pa[b+2]+=(Math.sin(time*0.2+i*0.041)*0.002)+vel[b+2];
      pa[b]  +=(dustPos[b]  -pa[b]  )*0.004;
      pa[b+1]+=(dustPos[b+1]-pa[b+1])*0.004;
      pa[b+2]+=(dustPos[b+2]-pa[b+2])*0.004;
      vel[b]*=0.97;vel[b+1]*=0.97;vel[b+2]*=0.97;
    }
    geo.attributes.position.needsUpdate=true;
  }else{
    let needC=clrShift>0;
    for(let i=0;i<NUM;i++){
      const b=i*3;
      const tx=basePos[b]*currentSize,ty=basePos[b+1]*currentSize,tz=basePos[b+2]*currentSize;
      const fx=Math.sin(time*0.5+i*0.031)*0.008;
      const fy=Math.cos(time*0.43+i*0.027)*0.008;
      pa[b]  +=(tx+fx-pa[b]  )*0.09+vel[b];
      pa[b+1]+=(ty+fy-pa[b+1])*0.09+vel[b+1];
      pa[b+2]+=(tz   -pa[b+2])*0.09+vel[b+2];
      vel[b]*=0.90;vel[b+1]*=0.90;vel[b+2]*=0.90;
      if(needC){
        const col=new THREE.Color().setHSL((clrShift+i/NUM)%1,1,0.65);
        ca[b]=col.r;ca[b+1]=col.g;ca[b+2]=col.b;
      }
    }
    if(needC){clrShift+=0.0012;if(clrShift>2)clrShift=0;geo.attributes.color.needsUpdate=true;}
    geo.attributes.position.needsUpdate=true;
  }

  if(autoRot){mesh.rotation.y+=rotSpd;mesh.rotation.x+=rotSpd*0.2;}
  camera.position.y=Math.sin(time*0.28)*0.08;
  camera.lookAt(0,0,0);
  renderer.render(scene,camera);
}

animate();
initCamera();