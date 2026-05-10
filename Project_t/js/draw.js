'use strict';

/* ════════════════════════════════
   DRAW MODE
════════════════════════════════ */
const DRAW_NUM   = 2000;
const MAX_SHAPES = 6;

/* ── Three.js 3D scene ── */
const dc3El  = document.getElementById('threeCanvasDraw');
const dcRend = new THREE.WebGLRenderer({ canvas: dc3El, antialias: true });
dcRend.setPixelRatio(Math.min(devicePixelRatio, 2));
dcRend.setClearColor(0x000008, 1);

const dcScene  = new THREE.Scene();
const dcCamera = new THREE.PerspectiveCamera(70, 1, 0.1, 1000);
dcCamera.position.z = 5;

// Stars
(function(){
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(600 * 3);
  for (let i = 0; i < p.length; i++) p[i] = (Math.random() - 0.5) * 50;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  dcScene.add(new THREE.Points(g,
    new THREE.PointsMaterial({ size: 0.05, color: 0x5566aa, transparent: true, opacity: 0.3 })
  ));
})();

/* ── Size both canvases ── */
function sizeAll() {
  const sceneEl = document.getElementById('drawScene');
  if (sceneEl) {
    const sw = sceneEl.clientWidth;
    const sh = sceneEl.clientHeight;
    if (sw > 0 && sh > 0) {
      dc3El.width  = sw;
      dc3El.height = sh;
      dcRend.setSize(sw, sh, false);
      dcCamera.aspect = sw / sh;
      dcCamera.updateProjectionMatrix();
    }
  }

  const wrap = document.getElementById('drawCanvasWrap');
  const c    = document.getElementById('drawCanvas');
  if (wrap && c) {
    const ww = wrap.clientWidth;
    const wh = wrap.clientHeight;
    if (ww > 10 && wh > 10) {
      let snap = null;
      if (c.width > 10 && c.height > 10) {
        try { snap = dctx.getImageData(0, 0, c.width, c.height); } catch(e) {}
      }
      c.width  = ww;
      c.height = wh;
      c.style.width  = ww + 'px';
      c.style.height = wh + 'px';
      dctx.lineCap  = 'round';
      dctx.lineJoin = 'round';
      if (snap) { try { dctx.putImageData(snap, 0, 0); } catch(e) {} }
    }
  }
}

/* ── 2D canvas context ── */
const dc2El = document.getElementById('drawCanvas');
const dctx  = dc2El.getContext('2d');

let drawTool   = 'pen';
let penColor   = '#00d4ff';
let brushSz    = 8;
let painting   = false;
let lastP      = null;
let hasContent = false;

/* ── Colour swatches ── */
document.querySelectorAll('.color-swatch').forEach(sw => {
  sw.addEventListener('click', function() {
    penColor = this.dataset.color;
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    this.classList.add('active');
  });
});

function setTool(t) {
  drawTool = t;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  if (t === 'pen')    document.getElementById('toolPen').classList.add('active');
  if (t === 'eraser') document.getElementById('toolEraser').classList.add('active');
  dc2El.style.cursor = t === 'eraser' ? 'cell' : 'crosshair';
}

function updateBrush() {
  brushSz = parseInt(document.getElementById('brushSize').value);
  document.getElementById('brushVal').textContent = brushSz + 'px';
}

function clearDrawing() {
  dctx.clearRect(0, 0, dc2El.width, dc2El.height);
  hasContent = false;
  const h = document.getElementById('drawHint');
  if (h) { h.style.opacity = '0.2'; h.innerHTML = 'Draw anything here →<br>then press <b>Send to 3D ✨</b>'; }
}

/* ── Pointer helpers ── */
function evPt(e) {
  const r  = dc2El.getBoundingClientRect();
  const sx = dc2El.width  / (r.width  || 1);
  const sy = dc2El.height / (r.height || 1);
  const s  = e.touches ? e.touches[0] : e;
  return { x: (s.clientX - r.left) * sx, y: (s.clientY - r.top) * sy };
}

function paintDot(x, y) {
  dctx.save();
  dctx.lineCap = 'round'; dctx.lineJoin = 'round';
  if (drawTool === 'eraser') {
    dctx.globalCompositeOperation = 'destination-out';
    dctx.fillStyle = 'rgba(0,0,0,1)';
  } else {
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle   = penColor;
    dctx.shadowColor = penColor;
    dctx.shadowBlur  = brushSz * 2;
  }
  dctx.beginPath();
  dctx.arc(x, y, brushSz / 2, 0, Math.PI * 2);
  dctx.fill();
  dctx.restore();
}

function paintLine(ax, ay, bx, by) {
  dctx.save();
  dctx.lineCap = 'round'; dctx.lineJoin = 'round';
  if (drawTool === 'eraser') {
    dctx.globalCompositeOperation = 'destination-out';
    dctx.strokeStyle = 'rgba(0,0,0,1)';
    dctx.lineWidth   = brushSz * 3;
    dctx.shadowBlur  = 0;
  } else {
    dctx.globalCompositeOperation = 'source-over';
    dctx.strokeStyle = penColor;
    dctx.lineWidth   = brushSz;
    dctx.shadowColor = penColor;
    dctx.shadowBlur  = brushSz * 1.8;
  }
  dctx.beginPath();
  dctx.moveTo(ax, ay);
  dctx.lineTo(bx, by);
  dctx.stroke();
  dctx.restore();
}

function onDown(e) {
  e.preventDefault();
  if (dc2El.width < 10 || dc2El.height < 10) { sizeAll(); }
  if (dc2El.width < 10) return;

  painting   = true;
  hasContent = true;
  lastP      = evPt(e);
  paintDot(lastP.x, lastP.y);

  const h = document.getElementById('drawHint');
  if (h) h.style.opacity = '0';
}

function onMove(e) {
  e.preventDefault();
  if (!painting || !lastP) return;
  const p = evPt(e);
  paintLine(lastP.x, lastP.y, p.x, p.y);
  lastP = p;
}

function onUp() { painting = false; lastP = null; }

dc2El.addEventListener('mousedown',   onDown, { passive: false });
dc2El.addEventListener('mousemove',   onMove, { passive: false });
dc2El.addEventListener('mouseup',     onUp);
dc2El.addEventListener('mouseleave',  onUp);
dc2El.addEventListener('touchstart',  onDown, { passive: false });
dc2El.addEventListener('touchmove',   onMove, { passive: false });
dc2El.addEventListener('touchend',    onUp);
dc2El.addEventListener('touchcancel', onUp);

/* ── Sprite texture ── */
function mkSprite() {
  const sz = 64, cv = document.createElement('canvas');
  cv.width = cv.height = sz;
  const ctx = cv.getContext('2d');
  const g   = ctx.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);
  g.addColorStop(0,   'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(1,   'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0,0,sz,sz);
  return new THREE.CanvasTexture(cv);
}

/* ── Canvas → particle positions ── */
function canvasToParticles(n) {
  const w = dc2El.width, h = dc2El.height;
  if (!w || !h) return null;
  const img  = dctx.getImageData(0, 0, w, h).data;
  const pts  = [];
  const step = Math.max(1, Math.floor(Math.sqrt(w * h / 6000)));
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      if (img[i+3] > 20) {
        pts.push({
          x:  (x/w)*6-3,
          y: -(y/h)*4+2,
          r: img[i]/255, g: img[i+1]/255, b: img[i+2]/255,
        });
      }
    }
  }
  if (!pts.length) return null;
  const pos = new Float32Array(n*3), col = new Float32Array(n*3);
  for (let i = 0; i < n; i++) {
    const p = pts[i % pts.length];
    pos[i*3]   = p.x+(Math.random()-.5)*.06;
    pos[i*3+1] = p.y+(Math.random()-.5)*.06;
    pos[i*3+2] = (Math.random()-.5)*.2;
    col[i*3]=p.r; col[i*3+1]=p.g; col[i*3+2]=p.b;
  }
  return { pos, col };
}

/* ── Active shapes ── */
const shapes = [];
let   shapeId = 0;

function sendTo3D() {
  if (!hasContent) { flashMsg('Draw something first!'); return; }
  const data = canvasToParticles(DRAW_NUM);
  if (!data)  { flashMsg('Draw bigger — nothing detected!'); return; }

  if (shapes.length >= MAX_SHAPES) {
    const old = shapes.shift();
    dcScene.remove(old.mesh); old.geo.dispose(); old.mat.dispose();
  }

  const sp = new Float32Array(DRAW_NUM*3);
  for (let i=0;i<DRAW_NUM;i++){
    sp[i*3]=(Math.random()-.5)*8; sp[i*3+1]=(Math.random()-.5)*6; sp[i*3+2]=(Math.random()-.5)*4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(sp), 3));
  geo.setAttribute('color',    new THREE.BufferAttribute(new Float32Array(DRAW_NUM*3).fill(0.8), 3));
  const mat = new THREE.PointsMaterial({
    size:.055, map:mkSprite(), vertexColors:true,
    transparent:true, depthWrite:false,
    blending:THREE.AdditiveBlending, sizeAttenuation:true, opacity:.95,
  });
  const mesh = new THREE.Points(geo, mat);
  dcScene.add(mesh);

  const id = ++shapeId;
  shapes.push({
    id, mesh, geo, mat,
    tPos: data.pos, tCol: data.col,
    sPos: Float32Array.from(sp),
    off:  new THREE.Vector3(),
    mT:0, morphing:true, grabbed:false,
    vel: new Float32Array(DRAW_NUM*3),
  });
  refreshList();
  dBadge('✨ Shape #'+id+' created!');
}

function flashMsg(msg) {
  const h = document.getElementById('drawHint');
  if (!h) return;
  h.style.opacity='0.8'; h.textContent=msg;
  setTimeout(()=>{ h.style.opacity='0.2'; h.innerHTML='Draw anything here →<br>then press <b>Send to 3D ✨</b>'; },2000);
}

function refreshList() {
  const el=document.getElementById('drawShapeList');
  const cn=document.getElementById('drawCount');
  if(!el)return;
  el.innerHTML=''; cn.textContent=shapes.length;
  shapes.forEach(s=>{
    const p=document.createElement('div');
    p.className='shape-pill'+(s.grabbed?' grabbed':'');
    p.textContent='Shape #'+s.id+(s.grabbed?' 🤏':'');
    el.appendChild(p);
  });
}

/* ── Hand tracking ── */
const v2El  = document.getElementById('video2');
const hc2El = document.getElementById('handCanvas2');
const hc2   = hc2El.getContext('2d');

let dBuf=[],dGest='',dPrev='',dCool=0,dWarm=50;
let grabbed=null,gox=0,goy=0;

function hw(lx,ly){
  const v=new THREE.Vector3((1-lx)*2-1,-ly*2+1,0.5);
  v.unproject(dcCamera);
  const d=v.sub(dcCamera.position).normalize();
  const t=-dcCamera.position.z/d.z;
  return new THREE.Vector3(dcCamera.position.x+d.x*t,dcCamera.position.y+d.y*t,0);
}

function cen(s){
  const pa=s.geo.attributes.position.array;
  let cx=0,cy=0;
  for(let i=0;i<DRAW_NUM;i++){cx+=pa[i*3];cy+=pa[i*3+1];}
  return{x:cx/DRAW_NUM,y:cy/DRAW_NUM};
}

function near(wx,wy){
  let best=null,bd=2;
  for(const s of shapes){const c=cen(s),d=Math.hypot(wx-c.x,wy-c.y);if(d<bd){bd=d;best=s;}}
  return best;
}

function clf(lm){
  const tips=[8,12,16,20],mcps=[5,9,13,17];
  const up=tips.map((t,i)=>lm[t].y<lm[mcps[i]].y-0.02);
  if(Math.hypot(lm[4].x-lm[8].x,lm[4].y-lm[8].y)<0.06)return'pinch';
  const n=up.filter(Boolean).length;
  if(n>=4)return'open';
  if(n<=1&&!up[0])return'fist';
  if(up[0]&&!up[1]&&!up[2]&&!up[3])return'point';
  return'other';
}

let dbTO=null;
function dBadge(t){
  const el=document.getElementById('drawGestureBadge');
  if(!el)return;
  el.textContent=t;
  el.style.transform='translate(-50%,-50%) scale(1)';el.style.opacity='1';
  clearTimeout(dbTO);
  dbTO=setTimeout(()=>{el.style.transform='translate(-50%,-50%) scale(0)';el.style.opacity='0';},1400);
}

const hDP=new Hands({locateFile:f=>`https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`});
hDP.setOptions({maxNumHands:1,modelComplexity:1,minDetectionConfidence:0.7,minTrackingConfidence:0.65});

hDP.onResults(res=>{
  hc2El.width=v2El.videoWidth||150; hc2El.height=v2El.videoHeight||112;
  hc2.clearRect(0,0,hc2El.width,hc2El.height);
  if(dCool>0)dCool--;
  if(!res.multiHandLandmarks?.length){
    if(grabbed){grabbed.grabbed=false;grabbed=null;refreshList();}
    dBuf=[];dGest='';dPrev='';return;
  }
  const lm=res.multiHandLandmarks[0];
  drawConnectors(hc2,lm,HAND_CONNECTIONS,{color:'rgba(100,200,255,0.6)',lineWidth:1.2});
  drawLandmarks(hc2,lm,{color:'rgba(255,100,200,1)',lineWidth:1,radius:2});
  if(dWarm>0){dWarm--;return;}

  const raw=clf(lm);
  dBuf.push(raw);if(dBuf.length>3)dBuf.shift();
  if(dBuf.every(g=>g===dBuf[0]))dGest=dBuf[0];

  const p=hw(lm[8].x,lm[8].y);

  if(dGest==='pinch'){
    if(!grabbed){
      const s=near(p.x,p.y);
      if(s){grabbed=s;s.grabbed=true;const c=cen(s);gox=c.x-p.x;goy=c.y-p.y;dBadge('🤏 Grabbed #'+s.id);refreshList();}
    }else{
      const c=cen(grabbed);
      grabbed.off.x+=(p.x+gox-c.x)*0.3;
      grabbed.off.y+=(p.y+goy-c.y)*0.3;
    }
  }
  if(dGest==='open'&&grabbed){
    grabbed.grabbed=false;dBadge('✋ Released');grabbed=null;refreshList();
  }
  if(dGest!==dPrev&&dCool===0){
    if(dGest==='fist'){
      const s=near(p.x,p.y);
      if(s){dcScene.remove(s.mesh);s.geo.dispose();s.mat.dispose();shapes.splice(shapes.indexOf(s),1);if(grabbed===s)grabbed=null;dBadge('✊ Deleted #'+s.id);refreshList();dCool=40;}
    }
    if(dGest==='point'){
      const s=near(p.x,p.y);
      if(s){for(let i=0;i<DRAW_NUM;i++){s.vel[i*3]=(Math.random()-.5)*.18;s.vel[i*3+1]=(Math.random()-.5)*.18;s.vel[i*3+2]=(Math.random()-.5)*.1;}
      dBadge('☝️ Boom!');dCool=40;
      setTimeout(()=>{s.vel.fill(0);s.sPos=Float32Array.from(s.geo.attributes.position.array);s.mT=0;s.morphing=true;},700);}
    }
    dPrev=dGest;
  }
});

/* ── Camera — created but not auto-started ── */
const cam2 = new Camera(v2El, {
  onFrame: async () => { await hDP.send({ image: v2El }); },
  width: 320, height: 240,
});

let cam2Started = false;
function startCam2() {
  if (cam2Started) return;
  cam2Started = true;
  cam2.start().catch(e => console.warn('[draw] cam2 start failed', e));
}

/* ── Tab switch: replace switchTab safely after DOM ready ── */
document.addEventListener('DOMContentLoaded', () => {
  // Wait for main.js to have defined switchTab, then wrap it
  const _orig = window.switchTab;
  window.switchTab = function(tab) {
    if (typeof _orig === 'function') _orig(tab);
    if (tab === 'draw') {
      // Delay sizing until layout paint is complete
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          sizeAll();
          startCam2();
        });
      });
    }
  };
});

/* ── Also hook the tab button directly as backup ── */
document.getElementById('tabDraw').addEventListener('click', () => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      sizeAll();
      startCam2();
    });
  });
});

/* ── Resize ── */
window.addEventListener('resize', () => {
  if (document.getElementById('modeDraw').classList.contains('active')) sizeAll();
});

/* ── Ease ── */
function dEz(t){return t<0.5?2*t*t:-1+(4-2*t)*t;}

/* ── Draw scene loop ── */
let dT=0,dL=performance.now();
function drawLoop(){
  requestAnimationFrame(drawLoop);
  const now=performance.now(),dt=Math.min((now-dL)/1000,.05);
  dL=now;dT+=dt;
  dcCamera.position.y=Math.sin(dT*.3)*.05;
  dcCamera.lookAt(0,0,0);

  for(const s of shapes){
    const pa=s.geo.attributes.position.array;
    const ca=s.geo.attributes.color.array;
    if(s.morphing){
      s.mT=Math.min(s.mT+dt*1.5,1);
      const ep=dEz(s.mT);
      for(let i=0;i<DRAW_NUM;i++){
        const b=i*3;
        pa[b]  =s.sPos[b]  *(1-ep)+(s.tPos[b]  +s.off.x)*ep;
        pa[b+1]=s.sPos[b+1]*(1-ep)+(s.tPos[b+1]+s.off.y)*ep;
        pa[b+2]=s.sPos[b+2]*(1-ep)+(s.tPos[b+2]+s.off.z)*ep;
        ca[b]=s.tCol[b];ca[b+1]=s.tCol[b+1];ca[b+2]=s.tCol[b+2];
      }
      if(s.mT>=1){s.morphing=false;s.sPos.set(pa);}
    }else{
      for(let i=0;i<DRAW_NUM;i++){
        const b=i*3;
        const tx=s.tPos[b]+s.off.x,ty=s.tPos[b+1]+s.off.y,tz=s.tPos[b+2]+s.off.z;
        pa[b]  +=(tx+Math.sin(dT*.4+i*.05)*.003-pa[b]  )*.07+s.vel[b];
        pa[b+1]+=(ty+Math.cos(dT*.35+i*.04)*.003-pa[b+1])*.07+s.vel[b+1];
        pa[b+2]+=(tz-pa[b+2])*.07+s.vel[b+2];
        s.vel[b]*=.92;s.vel[b+1]*=.92;s.vel[b+2]*=.92;
      }
    }
    s.geo.attributes.position.needsUpdate=true;
    s.geo.attributes.color.needsUpdate=true;
  }
  dcRend.render(dcScene,dcCamera);
}
drawLoop();