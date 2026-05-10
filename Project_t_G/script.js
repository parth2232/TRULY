// ─────────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────────
const PARTICLE_COUNT = 12000;
const SHAPE_NAMES    = ['HEART', 'TRULY'];

// ─────────────────────────────────────────────
//  THREE.JS SETUP
// ─────────────────────────────────────────────
const scene    = new THREE.Scene();
const camera   = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 2000);
camera.position.z = 90;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.getElementById('canvas-container').appendChild(renderer.domElement);

// ─────────────────────────────────────────────
//  BUFFERS
// ─────────────────────────────────────────────
const geometry   = new THREE.BufferGeometry();
const positions  = new Float32Array(PARTICLE_COUNT * 3);
const velocities = new Float32Array(PARTICLE_COUNT * 3);
const colors     = new Float32Array(PARTICLE_COUNT * 3);
const noiseOff   = new Float32Array(PARTICLE_COUNT);

for (let i = 0; i < PARTICLE_COUNT; i++) {
    positions[i*3]   = (Math.random()-.5)*200;
    positions[i*3+1] = (Math.random()-.5)*200;
    positions[i*3+2] = (Math.random()-.5)*200;
    noiseOff[i]      = Math.random() * Math.PI * 2;
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color',    new THREE.BufferAttribute(colors, 3));

const material = new THREE.PointsMaterial({
    size: 0.45,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
});

const shapePivot     = new THREE.Group();
const particleSystem = new THREE.Points(geometry, material);
shapePivot.add(particleSystem);
scene.add(shapePivot);

// ─────────────────────────────────────────────
//  SHAPES
// ─────────────────────────────────────────────
function makeHeart() {
    const a = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const t = (i / PARTICLE_COUNT) * Math.PI * 2;
        const j = (Math.random()-.5) * 1.5;
        a[i*3]   = 16 * Math.pow(Math.sin(t), 3) * 1.5 + j;
        a[i*3+1] = (13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t)) * 1.5 + j;
        a[i*3+2] = (Math.random()-.5) * 8;
    }
    return a;
}

function makeTruly() {
    const a   = new Float32Array(PARTICLE_COUNT * 3);
    const cnv = document.createElement('canvas');
    cnv.width = 600; cnv.height = 200;
    const ctx = cnv.getContext('2d');
    ctx.fillStyle   = 'white';
    ctx.font        = 'bold 110px Arial';
    ctx.textAlign   = 'center';
    ctx.fillText('TRULY', 300, 150);
    const d = ctx.getImageData(0, 0, 600, 200).data;
    const pts = [];
    for (let y = 0; y < 200; y += 2)
        for (let x = 0; x < 600; x += 2)
            if (d[(y*600+x)*4] > 128) pts.push([(x-300)*0.22, (100-y)*0.22]);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = pts[i % pts.length];
        a[i*3]   = p[0] * 5.5 + (Math.random()-.5) * 1.5;
        a[i*3+1] = p[1] * 5.5 + (Math.random()-.5) * 1.5;
        a[i*3+2] = (Math.random()-.5) * 8;
    }
    return a;
}

const shapeTargets = [makeHeart(), makeTruly()];

// ─────────────────────────────────────────────
//  PALETTES
// ─────────────────────────────────────────────
const palettes = [
    [[1.0, 0.15, 0.35], [1.0, 0.6, 0.75]],   // Heart — pink/rose
    [[0.4, 0.8,  1.0],  [1.0, 1.0, 1.0]],    // Truly — ice blue/white
];

// ─────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────
let shapeIdx      = 0;           // 0 = heart, 1 = truly
let globalScale   = 1.0;
let targetScale   = 1.0;
let anyHand       = false;

// Wrist angle tracking for spin-to-switch
let prevWristAngle   = null;
let accumulatedSpin  = 0;        // total radians spun since last switch
const SPIN_THRESHOLD = Math.PI * 0.75; // 3/4 turn triggers shape change
let shapeCooldown    = 0;        // prevent instant re-trigger

// ─────────────────────────────────────────────
//  UI — stripped to bare minimum
// ─────────────────────────────────────────────
const sizeBar   = document.getElementById('size-bar');
const sizeThumb = document.getElementById('size-thumb');
const sizeValue = document.getElementById('size-value');
const toastEl   = document.getElementById('toast');
const hintEl    = document.getElementById('bottom-hint');
let toastTimer  = null;

// Clean up the shape list — just show active shape name
const shapeListEl = document.getElementById('shape-list');
shapeListEl.innerHTML = '';
const activeShapeEl = document.createElement('div');
activeShapeEl.className = 'shape-item active';
activeShapeEl.id = 'active-shape';
activeShapeEl.textContent = SHAPE_NAMES[0];
shapeListEl.appendChild(activeShapeEl);

function updateShapeLabel() {
    document.getElementById('active-shape').textContent = SHAPE_NAMES[shapeIdx];
}

function updateSizeBar(s) {
    const pct = ((s - 0.3) / (3.5 - 0.3)) * 100;
    sizeBar.style.height   = pct + '%';
    sizeThumb.style.bottom = pct + '%';
    sizeValue.textContent  = s.toFixed(1) + '×';
}

function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

// Spin indicator arc — drawn on a small canvas overlay
const spinCanvas = document.createElement('canvas');
spinCanvas.style.cssText = `
    position:fixed; bottom:80px; left:50%;
    transform:translateX(-50%);
    z-index:15; pointer-events:none;
    opacity:0.7;
`;
spinCanvas.width  = 80;
spinCanvas.height = 80;
document.body.appendChild(spinCanvas);
const spinCtx = spinCanvas.getContext('2d');

function drawSpinArc(progress) {
    // progress 0 → 1
    spinCtx.clearRect(0, 0, 80, 80);
    if (progress <= 0) return;

    // Background ring
    spinCtx.beginPath();
    spinCtx.arc(40, 40, 28, 0, Math.PI * 2);
    spinCtx.strokeStyle = 'rgba(255,255,255,0.08)';
    spinCtx.lineWidth   = 4;
    spinCtx.stroke();

    // Progress arc
    const gradient = spinCtx.createLinearGradient(0, 0, 80, 80);
    gradient.addColorStop(0, '#00d4ff');
    gradient.addColorStop(1, '#7b61ff');
    spinCtx.beginPath();
    spinCtx.arc(40, 40, 28, -Math.PI/2, -Math.PI/2 + progress * Math.PI * 2);
    spinCtx.strokeStyle = gradient;
    spinCtx.lineWidth   = 4;
    spinCtx.lineCap     = 'round';
    spinCtx.stroke();

    // Centre label
    spinCtx.fillStyle  = 'rgba(255,255,255,0.6)';
    spinCtx.font       = 'bold 9px Segoe UI';
    spinCtx.textAlign  = 'center';
    spinCtx.textBaseline = 'middle';
    spinCtx.fillText('SPIN', 40, 40);
}

// ─────────────────────────────────────────────
//  MEDIAPIPE
// ─────────────────────────────────────────────
const hands = new Hands({
    locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
});
hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.55,
});

hands.onResults(results => {
    const detected = results.multiHandLandmarks || [];
    anyHand = detected.length > 0;

    if (!anyHand) {
        prevWristAngle  = null;
        accumulatedSpin = 0;
        hintEl.textContent = 'Show your hand to begin';
        hintEl.style.opacity = '0.3';
        drawSpinArc(0);
        return;
    }

    // Always use first detected hand
    const lm = detected[0];

    // ── Height → size (wrist landmark 0) ──
    targetScale = 0.3 + (1 - lm[0].y) * 3.2;

    // ── Wrist spin angle — angle between wrist(0) and middle knuckle(9) ──
    const dx    = lm[9].x - lm[0].x;
    const dy    = lm[9].y - lm[0].y;
    const angle = Math.atan2(dy, dx);

    if (prevWristAngle !== null && shapeCooldown === 0) {
        // Compute shortest angular delta
        let delta = angle - prevWristAngle;
        if (delta >  Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        accumulatedSpin += delta;

        // Trigger shape change when enough spin accumulated
        if (Math.abs(accumulatedSpin) >= SPIN_THRESHOLD) {
            shapeIdx      = shapeIdx === 0 ? 1 : 0;   // toggle between 2 shapes
            accumulatedSpin = 0;
            shapeCooldown   = 45;
            showToast('✦ ' + SHAPE_NAMES[shapeIdx]);
            updateShapeLabel();
        }
    }
    prevWristAngle = angle;

    // Draw spin progress arc
    const progress = Math.min(Math.abs(accumulatedSpin) / SPIN_THRESHOLD, 1);
    drawSpinArc(progress);

    // Decay accumulated spin slowly when not actively spinning
    accumulatedSpin *= 0.95;

    hintEl.textContent   = 'Spin hand to switch · Move up/down to resize';
    hintEl.style.opacity = '0.4';
});

const video = document.createElement('video');
const cam   = new Camera(video, {
    onFrame: async () => { await hands.send({ image: video }); },
    width: 640, height: 480,
});
cam.start();

// ─────────────────────────────────────────────
//  ANIMATION
// ─────────────────────────────────────────────
let time       = 0;
let shapeRotY  = 0;

function lerpColor(a, b, t) {
    return [
        a[0] + (b[0]-a[0])*t,
        a[1] + (b[1]-a[1])*t,
        a[2] + (b[2]-a[2])*t,
    ];
}

function animate() {
    requestAnimationFrame(animate);
    time += 0.008;
    if (shapeCooldown > 0) shapeCooldown--;

    // Smooth scale
    globalScale += (targetScale - globalScale) * 0.06;
    updateSizeBar(globalScale);

    // Gentle auto-rotation always on
    shapeRotY += anyHand ? 0.004 : 0.003;
    shapePivot.rotation.y  = shapeRotY;
    shapePivot.rotation.x  = Math.sin(time * 0.15) * 0.1;

    const pos    = geometry.getAttribute('position').array;
    const cols   = geometry.getAttribute('color').array;
    const target = shapeTargets[shapeIdx];
    const pal    = palettes[shapeIdx];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;

        if (anyHand) {
            const tx = target[i3]   * globalScale;
            const ty = target[i3+1] * globalScale;
            const tz = target[i3+2];

            velocities[i3]   += (tx - pos[i3])   * 0.045;
            velocities[i3+1] += (ty - pos[i3+1]) * 0.045;
            velocities[i3+2] += (tz - pos[i3+2]) * 0.045;
            velocities[i3]   *= 0.86;
            velocities[i3+1] *= 0.86;
            velocities[i3+2] *= 0.86;
        } else {
            velocities[i3]   += Math.sin(time*0.6  + noiseOff[i])      * 0.004;
            velocities[i3+1] += Math.cos(time*0.45 + noiseOff[i]*1.3)  * 0.004;
            velocities[i3+2] += Math.sin(time*0.3  + noiseOff[i]*0.7)  * 0.003;
            velocities[i3]   *= 0.987;
            velocities[i3+1] *= 0.987;
            velocities[i3+2] *= 0.987;
        }

        pos[i3]   += velocities[i3];
        pos[i3+1] += velocities[i3+1];
        pos[i3+2] += velocities[i3+2];

        const depthT  = THREE.MathUtils.clamp((pos[i3+2]+50)/100, 0, 1);
        const shimmer = 0.82 + 0.18 * Math.sin(time*2.5 + noiseOff[i]*4);
        const col     = lerpColor(pal[0], pal[1], depthT);
        cols[i3]   = col[0] * shimmer;
        cols[i3+1] = col[1] * shimmer;
        cols[i3+2] = col[2] * shimmer;
    }

    geometry.getAttribute('position').needsUpdate = true;
    geometry.getAttribute('color').needsUpdate    = true;
    renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});