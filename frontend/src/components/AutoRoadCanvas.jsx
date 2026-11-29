import { useEffect, useRef } from 'react';

/* ── 3D Palette & Fog ─────────────── */
const HAZE = [238, 230, 209]; // #eee6d1
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function tone(rgb, fog) {
  const f = clamp(fog, 0, 1);
  const r = Math.round(lerp(rgb[0], HAZE[0], f));
  const g = Math.round(lerp(rgb[1], HAZE[1], f));
  const b = Math.round(lerp(rgb[2], HAZE[2], f));
  return `rgb(${r},${g},${b})`;
}

const COLOR_ASPHALT = [43, 42, 38];
const COLOR_PAINT = [244, 241, 232];
const COLOR_YELLOW = [245, 184, 0];
const COLOR_KERB = [27, 25, 20];
const COLOR_SHOULDER = [227, 212, 180];
const COLOR_GROUND = '#ece2cc';
const COLOR_TRUNK = [107, 91, 71];
const COLOR_WASH = [244, 241, 232];
const COLOR_LEAF = [151, 162, 117];
const COLOR_LEAF_DARK = [114, 126, 86];
const COLOR_POLE = [163, 155, 139];
const COLOR_STONE_FACE = [251, 249, 244];
const COLOR_STONE_SIDE = [217, 207, 188];
const COLOR_STONE_CAP = [245, 184, 0];
const COLOR_STONE_CAP_SIDE = [201, 151, 0];

/* ── milestone markers (Indian KM stones) ────────────────── */
const MILESTONES = [
  { z: 12, label: 'VOICE OK', km: '0' },
  { z: 32, label: 'UPI PAY', km: '1' },
  { z: 52, label: 'WHATSAPP', km: '2' },
  { z: 72, label: 'YOUTUBE', km: '3' },
  { z: 92, label: 'VOICE AI', km: '4' },
];

/* ── roadside trees & poles data ─────────────────────────── */
const ROADSIDE_ITEMS = [];
// Generate realistic roadside poles and trees
for (let z = 10; z < 120; z += 14) {
  ROADSIDE_ITEMS.push({ type: 'pole', x: 2.1, z });
}
for (let z = 8; z < 130; z += 11) {
  const side = (z * 7) % 2 === 0 ? 1 : -1;
  const x = side * (2.8 + ((z * 13) % 15) * 0.12);
  const r = 0.55 + ((z * 5) % 6) * 0.08;
  ROADSIDE_ITEMS.push({ type: 'tree', x, z, r, trunk: r * 1.3 });
}

const NEAR = 0.06;
const TAU = Math.PI * 2;

export default function AutoRoadCanvas({ progress = 0 }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const inViewRef = useRef(true);
  const dprRef = useRef(1);
  const progRef = useRef(progress);
  progRef.current = progress;

  /* resize handler */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
      dprRef.current = dpr;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  /* visibility observer */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new IntersectionObserver(([entry]) => {
      inViewRef.current = entry.isIntersecting;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  /* animation & render loop */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();
    let scrollPos = 0;

    const render = (now) => {
      rafRef.current = requestAnimationFrame(render);
      if (!inViewRef.current) return;

      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      /* Smooth interpolation towards target scroll progress */
      const targetPos = progRef.current;
      scrollPos += (targetPos - scrollPos) * Math.min(1, dt * 10);

      paintScene(ctx, canvas.width, canvas.height, dprRef.current, now / 1000, scrollPos);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return <canvas ref={canvasRef} className="auto-canvas" />;
}

/* ══════════════════════════════════════════════════════════════
   3D PERSPECTIVE ENGINE & RENDER PIPELINE
   ══════════════════════════════════════════════════════════════ */
function paintScene(ctx, W_px, H_px, dpr, t, scrollProgress) {
  const W = W_px / dpr;
  const H = H_px / dpr;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  /* Camera setup */
  const focal = Math.max(H, W * 0.7) * 1.15;
  const horizonY = H * 0.44;
  const vanishX = W * 0.5;

  /* The camera follows the auto as the page scrolls */
  const distanceTravelled = scrollProgress * 55;
  const cam = {
    x: 0.15 * Math.sin(t * 0.4 + distanceTravelled * 0.1),
    z: distanceTravelled,
    h: 1.25, // eye height above road
    pitch: 0.12, // tilt downwards towards road
    s: Math.sin(0.12),
    c: Math.cos(0.12),
    sx0: vanishX,
    sy0: horizonY,
    f: focal,
  };

  /* Projection helpers */
  const toCam = (x, y, z) => {
    const dy = y - cam.h;
    const dz = z - cam.z;
    return [
      x - cam.x,
      dy * cam.c + dz * cam.s,
      dz * cam.c - dy * cam.s,
    ];
  };

  const proj = (q) => [
    cam.sx0 + (cam.f * q[0]) / q[2],
    cam.sy0 - (cam.f * q[1]) / q[2],
    q[2],
  ];

  const at = (x, y, z) => {
    const q = toCam(x, y, z);
    return q[2] > NEAR ? proj(q) : null;
  };

  /* Polygon clipping against NEAR plane */
  const shape = (points) => {
    const cams = points.map((p) => toCam(p[0], p[1], p[2]));
    const kept = [];
    for (let i = 0; i < cams.length; i++) {
      const a = cams[i];
      const b = cams[(i + 1) % cams.length];
      const aIn = a[2] >= NEAR;
      if (aIn) kept.push(a);
      if (aIn !== (b[2] >= NEAR)) {
        const factor = (NEAR - a[2]) / (b[2] - a[2]);
        kept.push([
          lerp(a[0], b[0], factor),
          lerp(a[1], b[1], factor),
          NEAR,
        ]);
      }
    }
    if (kept.length < 3) return false;
    ctx.beginPath();
    kept.forEach((q, i) => {
      const p = proj(q);
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    });
    ctx.closePath();
    return true;
  };

  const fillShape = (points, color) => {
    if (!shape(points)) return;
    ctx.fillStyle = color;
    ctx.fill();
  };

  const face = (points, color) => {
    if (!shape(points)) return;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.5;
    ctx.fill();
    ctx.stroke();
  };

  /* 3D Box rendering with backface culling */
  const box = (x0, x1, y0, y1, z0, z1, colors) => {
    // Front face (towards camera from far side)
    if (cam.z < z0) {
      face(
        [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y1, z0],
          [x0, y1, z0],
        ],
        colors[0]
      );
    }
    // Rear face (towards camera from near side)
    if (cam.z > z1) {
      face(
        [
          [x1, y0, z1],
          [x0, y0, z1],
          [x0, y1, z1],
          [x1, y1, z1],
        ],
        colors[0]
      );
    }
    // Left or right side face
    if (cam.x < x0 || cam.x > x1) {
      const x = cam.x < x0 ? x0 : x1;
      face(
        [
          [x, y0, z0],
          [x, y0, z1],
          [x, y1, z1],
          [x, y1, z0],
        ],
        colors[1]
      );
    }
    // Top face
    if (cam.h > y1) {
      face(
        [
          [x0, y1, z0],
          [x1, y1, z0],
          [x1, y1, z1],
          [x0, y1, z1],
        ],
        colors[2]
      );
    }
    // Bottom face
    if (cam.h < y0) {
      face(
        [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ],
        colors[2]
      );
    }
  };

  /* 1. SKY & HORIZON */
  drawSky(ctx, W, H, horizonY);

  /* 2. GROUND TERRAIN */
  ctx.fillStyle = COLOR_GROUND;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  /* 3. 3D ROAD WITH ASPHALT, KERB, DASHES */
  const zStart = Math.max(0.1, cam.z - 2);
  const zEnd = cam.z + 120;
  draw3DRoad(ctx, fillShape, zStart, zEnd, cam.z);

  /* 4. SORTED 3D WORLD OBJECTS (Auto, Milestones, Trees, Poles) */
  const autoZ = cam.z + 4.8; // auto is always just ahead of the camera view
  const engineShake = Math.sin(t * 36) * 0.003; // authentic rickshaw 2-stroke vibration
  const steerLean = 0.04 * Math.sin(t * 1.5 + distanceTravelled * 0.2);

  const objects = [];

  // Add auto rickshaw to render queue
  objects.push({
    z: autoZ,
    type: 'auto',
    draw: () => drawAutoRickshaw(box, face, fillShape, at, autoZ, engineShake, steerLean),
  });

  // Add milestones
  MILESTONES.forEach((ms) => {
    if (ms.z >= zStart && ms.z <= zEnd) {
      objects.push({
        z: ms.z,
        type: 'milestone',
        draw: () => drawMilestone(ctx, box, at, ms, cam.z),
      });
    }
  });

  // Add trees & poles
  ROADSIDE_ITEMS.forEach((item) => {
    // Repeat roadside features cyclically along the road
    const cycleZ = ((item.z - zStart) % 110) + zStart;
    if (cycleZ >= zStart && cycleZ <= zEnd) {
      objects.push({
        z: cycleZ,
        type: item.type,
        draw: () => {
          const fog = clamp((cycleZ - cam.z - 5) / 80, 0, 0.85);
          if (item.type === 'tree') {
            drawRoadsideTree(ctx, at, fillShape, item.x, cycleZ, item.r, item.trunk, fog);
          } else {
            drawTelegraphPole(ctx, at, item.x, cycleZ, fog);
          }
        },
      });
    }
  });

  // Sort back-to-front (furthest Z first)
  objects.sort((a, b) => b.z - a.z);
  objects.forEach((obj) => obj.draw());

  /* 5. ATMOSPHERIC HORIZON HAZE */
  drawAtmosphericHaze(ctx, W, horizonY);

  ctx.restore();
}

/* ── Sky & Horizon Gradients ────────────────────────────── */
function drawSky(ctx, W, H, horizonY) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#a5c4d4');
  skyGrad.addColorStop(0.55, '#cddfe5');
  skyGrad.addColorStop(0.85, '#eadecb');
  skyGrad.addColorStop(1, '#eee6d1');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, horizonY);

  // Soft distant golden sun glow
  const sunX = W * 0.52;
  const sunY = horizonY - 12;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, W * 0.38);
  sunGrad.addColorStop(0, 'rgba(255, 248, 225, 0.85)');
  sunGrad.addColorStop(0.25, 'rgba(255, 238, 195, 0.35)');
  sunGrad.addColorStop(0.65, 'rgba(255, 238, 195, 0.08)');
  sunGrad.addColorStop(1, 'rgba(255, 238, 195, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, W, horizonY);
}

function drawAtmosphericHaze(ctx, W, horizonY) {
  const hazeH = 40;
  const grad = ctx.createLinearGradient(0, horizonY - 15, 0, horizonY + 25);
  grad.addColorStop(0, 'rgba(238, 230, 209, 0)');
  grad.addColorStop(0.4, 'rgba(238, 230, 209, 0.7)');
  grad.addColorStop(1, 'rgba(238, 230, 209, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizonY - 15, W, hazeH);
}

/* ── 3D Road Drawing ────────────────────────────────────── */
function draw3DRoad(ctx, fillShape, zStart, zEnd, camZ) {
  const roadWidth = 1.0;
  const halfRoad = roadWidth / 2;
  const kerbWidth = 0.08;
  const shoulderWidth = 0.28;

  const step = 0.8;
  for (let z = zStart; z < zEnd; z += step) {
    const z0 = z;
    const z1 = Math.min(z + step, zEnd);

    const distFromCam = z0 - camZ;
    const fog = clamp(distFromCam / 90, 0, 0.85);

    // Road asphalt
    fillShape(
      [
        [-halfRoad, 0, z0],
        [halfRoad, 0, z0],
        [halfRoad, 0, z1],
        [-halfRoad, 0, z1],
      ],
      tone(COLOR_ASPHALT, fog)
    );

    // Shoulders (dirt/gravel highway verge)
    fillShape(
      [
        [-halfRoad - shoulderWidth, 0, z0],
        [-halfRoad, 0, z0],
        [-halfRoad, 0, z1],
        [-halfRoad - shoulderWidth, 0, z1],
      ],
      tone(COLOR_SHOULDER, fog)
    );
    fillShape(
      [
        [halfRoad, 0, z0],
        [halfRoad + shoulderWidth, 0, z0],
        [halfRoad + shoulderWidth, 0, z1],
        [halfRoad, 0, z1],
      ],
      tone(COLOR_SHOULDER, fog)
    );

    // Alternating yellow/black hazard kerbs
    const kerbCycle = Math.floor(z0 / 0.8) % 2 === 0;
    const kerbColor = tone(kerbCycle ? COLOR_YELLOW : COLOR_KERB, fog);
    fillShape(
      [
        [-halfRoad, 0, z0],
        [-halfRoad + kerbWidth, 0, z0],
        [-halfRoad + kerbWidth, 0, z1],
        [-halfRoad, 0, z1],
      ],
      kerbColor
    );
    fillShape(
      [
        [halfRoad - kerbWidth, 0, z0],
        [halfRoad, 0, z0],
        [halfRoad, 0, z1],
        [halfRoad - kerbWidth, 0, z1],
      ],
      kerbColor
    );

    // Dashed center white line
    const dashCycle = Math.floor(z0 / 1.6) % 2 === 0;
    if (dashCycle) {
      const cw = 0.03;
      fillShape(
        [
          [-cw, 0, z0],
          [cw, 0, z0],
          [cw, 0, z1],
          [-cw, 0, z1],
        ],
        tone(COLOR_PAINT, fog)
      );
    }
  }
}

/* ── 3D Auto-Rickshaw Model ─────────────────────────────── */
function drawAutoRickshaw(box, face, fillShape, at, z, shakeY, leanX) {
  const x = leanX;
  const y = shakeY;
  const S = 0.95; // vehicle scale

  /* Colors */
  const COLOR_WHEEL = ['#1a1813', '#14120e', '#222019'];
  const COLOR_CHASSIS = ['#22201b', '#181713', '#2a2822'];
  const COLOR_BODY_BLACK = ['#2a2720', '#201e18', '#343128'];
  const COLOR_CANOPY_YELLOW = ['#f5b800', '#d89f00', '#ffd234'];
  const COLOR_SEAT = ['#383329', '#2c2820', '#443f33'];
  const COLOR_GLASS = 'rgba(125, 155, 175, 0.65)';

  /* 1. Ground contact shadow */
  fillShape(
    [
      [x - 0.44 * S, 0.005, z - 0.4 * S],
      [x + 0.44 * S, 0.005, z - 0.4 * S],
      [x + 0.48 * S, 0.005, z + 0.8 * S],
      [x - 0.48 * S, 0.005, z + 0.8 * S],
    ],
    'rgba(24, 20, 15, 0.38)'
  );

  /* 2. Wheels */
  // Left rear wheel
  box(
    x - 0.46 * S,
    x - 0.38 * S,
    0,
    0.28 * S,
    z + 0.35 * S,
    z + 0.65 * S,
    COLOR_WHEEL
  );
  // Right rear wheel
  box(
    x + 0.38 * S,
    x + 0.46 * S,
    0,
    0.28 * S,
    z + 0.35 * S,
    z + 0.65 * S,
    COLOR_WHEEL
  );
  // Front wheel (centered, further forward along z)
  box(
    x - 0.06 * S,
    x + 0.06 * S,
    0,
    0.25 * S,
    z - 0.72 * S,
    z - 0.48 * S,
    COLOR_WHEEL
  );

  /* 3. Lower chassis & floorboard */
  box(
    x - 0.42 * S,
    x + 0.42 * S,
    0.14 * S + y,
    0.35 * S + y,
    z - 0.4 * S,
    z + 0.75 * S,
    COLOR_CHASSIS
  );

  /* 4. Front cowl (tapering hood) */
  box(
    x - 0.28 * S,
    x + 0.28 * S,
    0.16 * S + y,
    0.54 * S + y,
    z - 0.76 * S,
    z - 0.4 * S,
    COLOR_BODY_BLACK
  );

  /* 5. Passenger cabin / back panel */
  box(
    x - 0.44 * S,
    x + 0.44 * S,
    0.35 * S + y,
    0.68 * S + y,
    z - 0.15 * S,
    z + 0.75 * S,
    COLOR_BODY_BLACK
  );

  /* 6. Driver seat & interior */
  box(
    x - 0.28 * S,
    x + 0.28 * S,
    0.35 * S + y,
    0.46 * S + y,
    z - 0.1 * S,
    z + 0.25 * S,
    COLOR_SEAT
  );

  /* 7. Yellow Canopy (Indian Auto signature) */
  box(
    x - 0.42 * S,
    x + 0.42 * S,
    0.68 * S + y,
    1.12 * S + y,
    z - 0.15 * S,
    z + 0.75 * S,
    COLOR_CANOPY_YELLOW
  );

  /* 8. Angled Windshield */
  face(
    [
      [x - 0.32 * S, 0.54 * S + y, z - 0.38 * S],
      [x + 0.32 * S, 0.54 * S + y, z - 0.38 * S],
      [x + 0.36 * S, 1.05 * S + y, z - 0.15 * S],
      [x - 0.36 * S, 1.05 * S + y, z - 0.15 * S],
    ],
    COLOR_GLASS
  );

  /* 9. Rear License Plate & Tail lights */
  // Number plate "VOICE OK"
  face(
    [
      [x - 0.18 * S, 0.24 * S + y, z + 0.755 * S],
      [x + 0.18 * S, 0.24 * S + y, z + 0.755 * S],
      [x + 0.18 * S, 0.34 * S + y, z + 0.755 * S],
      [x - 0.18 * S, 0.34 * S + y, z + 0.755 * S],
    ],
    '#f8f8f0'
  );
  // Red tail lights
  face(
    [
      [x - 0.38 * S, 0.42 * S + y, z + 0.755 * S],
      [x - 0.28 * S, 0.42 * S + y, z + 0.755 * S],
      [x - 0.28 * S, 0.50 * S + y, z + 0.755 * S],
      [x - 0.38 * S, 0.50 * S + y, z + 0.755 * S],
    ],
    '#ef4444'
  );
  face(
    [
      [x + 0.28 * S, 0.42 * S + y, z + 0.755 * S],
      [x + 0.38 * S, 0.42 * S + y, z + 0.755 * S],
      [x + 0.38 * S, 0.50 * S + y, z + 0.755 * S],
      [x + 0.28 * S, 0.50 * S + y, z + 0.755 * S],
    ],
    '#ef4444'
  );

  /* 10. Headlight beam & glowing lamp */
  const lampPos = at(x, 0.42 * S + y, z - 0.78 * S);
  if (lampPos) {
    // Projected light cone onto road ahead
    fillShape(
      [
        [x - 0.15 * S, 0.01, z - 0.8 * S],
        [x + 0.15 * S, 0.01, z - 0.8 * S],
        [x + 0.55 * S, 0.01, z - 3.2 * S],
        [x - 0.55 * S, 0.01, z - 3.2 * S],
      ],
      'rgba(255, 245, 210, 0.18)'
    );
  }
}

/* ── 3D Milestone Stones ────────────────────────────────── */
function drawMilestone(ctx, box, at, ms, camZ) {
  const x = -0.75; // on left shoulder
  const z = ms.z;
  const h = 0.36; // stone height
  const w = 0.14; // stone width
  const d = 0.08; // stone depth

  const fog = clamp((z - camZ) / 70, 0, 0.8);
  const faceColor = tone(COLOR_STONE_FACE, fog);
  const sideColor = tone(COLOR_STONE_SIDE, fog);
  const capColor = tone(COLOR_STONE_CAP, fog);
  const capSideColor = tone(COLOR_STONE_CAP_SIDE, fog);

  // Lower white body
  box(
    x - w / 2,
    x + w / 2,
    0,
    h * 0.72,
    z - d / 2,
    z + d / 2,
    [faceColor, sideColor, faceColor]
  );

  // Upper yellow dome cap
  box(
    x - w / 2,
    x + w / 2,
    h * 0.72,
    h,
    z - d / 2,
    z + d / 2,
    [capColor, capSideColor, capColor]
  );

  // Label text on stone face
  const labelPos = at(x, h * 0.45, z + d / 2 + 0.01);
  if (labelPos && labelPos[2] < 22 && labelPos[2] > 1) {
    const scale = Math.max(7, Math.round(180 / labelPos[2]));
    ctx.save();
    ctx.font = `bold ${scale}px system-ui, sans-serif`;
    ctx.fillStyle = '#1f2937';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ms.label, labelPos[0], labelPos[1]);
    ctx.restore();
  }
}

/* ── Roadside Trees & Poles ─────────────────────────────── */
function drawRoadsideTree(ctx, at, fillShape, x, z, r, trunkH, fog) {
  const base = at(x, 0, z);
  const foliageCenter = at(x, trunkH + r * 0.6, z);
  if (!base || !foliageCenter) return;

  // Tree shadow on ground
  fillShape(
    [
      [x - 0.15, 0.005, z],
      [x + 0.15, 0.005, z],
      [x + r * 1.1, 0.005, z - r * 2.2],
      [x - r * 1.1, 0.005, z - r * 2.2],
    ],
    'rgba(35, 30, 20, 0.12)'
  );

  // Trunk
  const trunkTop = at(x, trunkH, z);
  if (trunkTop) {
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.lineTo(trunkTop[0], trunkTop[1]);
    ctx.lineWidth = Math.max(1.5, (r * 320) / base[2]);
    ctx.strokeStyle = tone(COLOR_TRUNK, fog);
    ctx.lineCap = 'round';
    ctx.stroke();

    // White wash at base of trunk (classic Indian highway trees)
    const washTop = at(x, trunkH * 0.38, z);
    if (washTop) {
      ctx.beginPath();
      ctx.moveTo(base[0], base[1]);
      ctx.lineTo(washTop[0], washTop[1]);
      ctx.strokeStyle = tone(COLOR_WASH, fog * 0.8);
      ctx.stroke();
    }
  }

  // Foliage blob
  const radiusPx = (r * 420) / foliageCenter[2];
  if (radiusPx > 1) {
    ctx.beginPath();
    ctx.arc(foliageCenter[0], foliageCenter[1], radiusPx, 0, TAU);
    ctx.fillStyle = tone(COLOR_LEAF_DARK, fog);
    ctx.fill();

    // Highlight blob
    ctx.beginPath();
    ctx.arc(
      foliageCenter[0] - radiusPx * 0.15,
      foliageCenter[1] - radiusPx * 0.2,
      radiusPx * 0.82,
      0,
      TAU
    );
    ctx.fillStyle = tone(COLOR_LEAF, fog);
    ctx.fill();
  }
}

function drawTelegraphPole(ctx, at, x, z, fog) {
  const poleHeight = 2.4;
  const base = at(x, 0, z);
  const top = at(x, poleHeight, z);
  if (!base || !top) return;

  // Vertical pole
  ctx.beginPath();
  ctx.moveTo(base[0], base[1]);
  ctx.lineTo(top[0], top[1]);
  ctx.lineWidth = Math.max(0.8, 60 / base[2]);
  ctx.strokeStyle = tone(COLOR_POLE, fog);
  ctx.lineCap = 'butt';
  ctx.stroke();

  // Crossbar
  const crossLeft = at(x - 0.26, poleHeight * 0.94, z);
  const crossRight = at(x + 0.26, poleHeight * 0.94, z);
  if (crossLeft && crossRight) {
    ctx.beginPath();
    ctx.moveTo(crossLeft[0], crossLeft[1]);
    ctx.lineTo(crossRight[0], crossRight[1]);
    ctx.lineWidth = Math.max(0.6, 45 / base[2]);
    ctx.stroke();
  }
}
