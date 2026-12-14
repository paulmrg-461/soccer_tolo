// ============================================================
//  Modelos 3D procedurales: personajes humanos estilizados, pelota, objetos
//  Sin assets externos; geometría y materiales generados por código.
// ============================================================
import * as THREE from 'three';
import { TAU, rand, clamp } from './utils.js';
import { TEAMS, ITEMS } from './const.js';
import { makeRiggedCharacter } from './rigged.js';

const matCache = new Map();

export function mat(color, opts = {}) {
  const key = `${color}|${opts.roughness ?? 0.82}|${opts.metalness ?? 0}|${opts.emissive ?? 0}|${opts.emissiveIntensity ?? 1}|${opts.transparent ?? false}|${opts.opacity ?? 1}|${opts.flatShading ?? false}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.82,
    metalness: opts.metalness ?? 0,
    flatShading: opts.flatShading ?? false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  if (opts.emissive) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1.2;
  }
  matCache.set(key, m);
  return m;
}

export function basicMat(color, opacity = 1, blending = THREE.NormalBlending) {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
    blending,
  });
}

function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = false;
  return m;
}

function noShadow(m) {
  m.castShadow = false;
  return m;
}

// ------------------------------------------------------------
// Texturas de canvas
// ------------------------------------------------------------
export function canvasTexture(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function numberTexture(num, color = '#ffffff', bg = 'rgba(0,0,0,0)') {
  return canvasTexture(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    if (bg !== 'rgba(0,0,0,0)') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 128, 128);
    }
    ctx.fillStyle = color;
    ctx.font = '900 94px Arial Black, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 64, 70);
  });
}

export function makeBall() {
  const tex = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4f2ea';
    ctx.fillRect(0, 0, w, h);
    // manchas estilo pelota de barrio
    const spots = [
      [70, 60, 34], [200, 40, 30], [340, 70, 36], [470, 45, 28],
      [120, 170, 32], [270, 150, 38], [410, 185, 30], [30, 230, 26],
      [230, 245, 24], [370, 245, 27],
    ];
    for (const [x, y, r] of spots) {
      ctx.fillStyle = '#20242b';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,24,30,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(rand(0, w), rand(0, h), rand(30, 70), 0, TAU);
      ctx.stroke();
    }
    // gastada
    ctx.fillStyle = 'rgba(120,110,90,0.18)';
    for (let i = 0; i < 60; i++) ctx.fillRect(rand(0, w), rand(0, h), rand(1, 5), rand(1, 3));
  });
  const geo = new THREE.SphereGeometry(0.225, 24, 18);
  const material = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.48, metalness: 0.02,
  });
  const ball = new THREE.Mesh(geo, material);
  ball.castShadow = true;
  ball.receiveShadow = true;

  const group = new THREE.Group();
  group.add(ball);
  group.userData.ballMesh = ball;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);
  group.userData.shadow = shadow;
  return group;
}

// ------------------------------------------------------------
// Personajes
// Proporciones humanas estilizadas: cabeza más chica, torso, brazos
// y piernas con articulaciones, kit de fútbol y caras expresivas.
// ------------------------------------------------------------
function hexColor(n) {
  return '#' + n.toString(16).padStart(6, '0');
}

function nameTexture(name, color = '#ffffff') {
  return canvasTexture(512, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    const size = Math.min(62, Math.floor(860 / Math.max(4, String(name).length)));
    ctx.font = `900 ${size}px Arial Black, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(name).toUpperCase(), w / 2, h / 2 + 2);
  });
}

function addFace(head, cfg) {
  const skin = mat(cfg.skin, { roughness: 0.58 });
  const eyeWhite = mat(0xe9e3d7, { roughness: 0.38 });
  const iris = mat(cfg.eyeColor || 0x4a2c1c, { roughness: 0.3 });
  const pupil = mat(0x0d0c0b, { roughness: 0.25 });
  const hair = mat(cfg.hair, { roughness: 0.72 });
  const lip = mat(0x7a3d34, { roughness: 0.65 });

  // mandíbula / mentón
  const jaw = mesh(new THREE.SphereGeometry(0.112, 14, 10), skin, 0, -0.06, 0.022);
  jaw.scale.set(1.05, 0.8, 0.92);
  head.add(jaw);

  for (const sx of [-1, 1]) {
    // orejas
    const ear = mesh(new THREE.SphereGeometry(0.040, 10, 8), skin, sx * 0.174, 0.066, 0.01);
    ear.scale.set(0.5, 1.05, 0.8);
    noShadow(ear);
    head.add(ear);

    // ojos: esclerótica, iris y pupila
    const socket = mesh(new THREE.SphereGeometry(0.032, 12, 9), eyeWhite, sx * 0.060, 0.096, 0.191);
    socket.scale.set(1.05, 0.88, 0.5);
    noShadow(socket);
    head.add(socket);
    const ir = mesh(new THREE.SphereGeometry(0.015, 10, 8), iris, sx * 0.060, 0.092, 0.210);
    noShadow(ir);
    head.add(ir);
    const pu = mesh(new THREE.SphereGeometry(0.0072, 8, 6), pupil, sx * 0.060, 0.091, 0.219);
    noShadow(pu);
    head.add(pu);
    // brillo del ojo
    const glint = mesh(new THREE.SphereGeometry(0.0032, 6, 4), eyeWhite, sx * 0.054, 0.099, 0.224);
    noShadow(glint);
    head.add(glint);

    // ceja
    const brow = mesh(new THREE.BoxGeometry(0.052, 0.011, 0.012), hair, sx * 0.061, 0.139, 0.199);
    brow.rotation.z = sx * -0.12;
    noShadow(brow);
    head.add(brow);
  }

  // nariz
  const nose = mesh(new THREE.SphereGeometry(0.027, 10, 8), skin, 0, 0.036, 0.200);
  nose.scale.set(0.9, 1.25, 1.1);
  noShadow(nose);
  head.add(nose);

  // boca
  const mouth = mesh(new THREE.BoxGeometry(0.054, 0.010, 0.011), lip, 0, -0.048, 0.193);
  noShadow(mouth);
  head.add(mouth);
  const lowerLip = mesh(new THREE.BoxGeometry(0.043, 0.009, 0.010), skin, 0, -0.058, 0.192);
  noShadow(lowerLip);
  head.add(lowerLip);

  // bigote
  if (cfg.mustache) {
    for (const sx of [-1, 1]) {
      const m = mesh(new THREE.BoxGeometry(0.056, 0.019, 0.020), hair, sx * 0.032, 0.001, 0.202);
      m.rotation.z = sx * -0.2;
      noShadow(m);
      head.add(m);
    }
  }

  // barba corta
  if (cfg.beard) {
    const beard = mesh(new THREE.SphereGeometry(0.098, 12, 8), hair, 0, -0.100, 0.070);
    beard.scale.set(1.0, 0.28, 0.5);
    noShadow(beard);
    head.add(beard);
  }

  // anteojos
  if (cfg.glasses) {
    const frame = mat(0x171a21, { roughness: 0.3, metalness: 0.35 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.55 });
    for (const sx of [-1, 1]) {
      const lens = mesh(new THREE.BoxGeometry(0.072, 0.040, 0.012), lensMat, sx * 0.060, 0.095, 0.221);
      noShadow(lens);
      head.add(lens);
      const arm = mesh(new THREE.BoxGeometry(0.009, 0.009, 0.13), frame, sx * 0.142, 0.10, 0.15);
      arm.rotation.y = sx * 0.35;
      noShadow(arm);
      head.add(arm);
    }
    const bridge = mesh(new THREE.BoxGeometry(0.032, 0.009, 0.009), frame, 0, 0.095, 0.222);
    noShadow(bridge);
    head.add(bridge);
  }
}

function addMaskFace(head, cfg, team) {
  const maskMat = mat(cfg.accColor, { roughness: 0.55 });
  const white = mat(0xf4f0e6, { roughness: 0.4 });
  const black = mat(0x111014, { roughness: 0.4 });
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.052, 12, 8), white, sx * 0.075, 0.105, 0.185);
    eye.scale.set(1.15, 0.9, 0.45);
    noShadow(eye);
    head.add(eye);
    const pupil = mesh(new THREE.SphereGeometry(0.022, 8, 6), black, sx * 0.075, 0.103, 0.214);
    noShadow(pupil);
    head.add(pupil);
  }
  const mouthHole = mesh(new THREE.BoxGeometry(0.13, 0.075, 0.025), black, 0, -0.06, 0.195);
  noShadow(mouthHole);
  head.add(mouthHole);
  // costura / estrella
  const star = mesh(new THREE.OctahedronGeometry(0.055, 0), mat(0xffd23f, { emissive: 0xffaa00, emissiveIntensity: 0.7 }), 0, 0.205, 0.185);
  noShadow(star);
  head.add(star);
  const trim = mesh(new THREE.TorusGeometry(0.145, 0.012, 5, 16), mat(team.accent, { roughness: 0.5 }), 0, 0.02, 0.185);
  trim.rotation.x = Math.PI / 2;
  noShadow(trim);
  head.add(trim);
}

function addHood(head, cfg) {
  const hoodMat = mat(0x17171f, { roughness: 0.95 });
  const skin = mat(cfg.skin, { roughness: 0.6 });
  const hood = mesh(new THREE.SphereGeometry(0.25, 18, 14, 0, TAU, 0, Math.PI * 0.72), hoodMat, 0, 0.07, -0.025);
  head.add(hood);
  const face = mesh(new THREE.SphereGeometry(0.13, 12, 10), skin, 0, 0.02, 0.16);
  face.scale.set(1, 1.12, 0.55);
  noShadow(face);
  head.add(face);
  const shadow = mesh(new THREE.SphereGeometry(0.118, 12, 10), mat(0x1b1512, { roughness: 0.9 }), 0, 0.03, 0.185);
  shadow.scale.set(1, 1.1, 0.35);
  noShadow(shadow);
  head.add(shadow);
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.028, 8, 6), mat(0x9bff5a, { emissive: 0x7dff3a, emissiveIntensity: 2.2 }), sx * 0.075, 0.09, 0.238);
    noShadow(eye);
    head.add(eye);
  }
  // borde de la capucha
  const rim = mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 20), hoodMat, 0, 0.07, 0.11);
  rim.rotation.x = Math.PI / 2;
  noShadow(rim);
  head.add(rim);
}

function addHair(head, cfg) {
  const style = cfg.hairStyle || (cfg.acc === 'rodete' ? 'bun' : cfg.acc === 'dreads' ? 'dreads' : 'short');
  if (style === 'bald') return;
  const hairMat = mat(cfg.hair, { roughness: 0.72 });
  const cap = mesh(
    new THREE.SphereGeometry(0.214, 18, 12, 0, TAU, 0, Math.PI * 0.40),
    hairMat, 0, 0.105, -0.012
  );
  cap.scale.set(1.01, 1.04, 1.0);
  noShadow(cap);
  head.add(cap);
  // nuca
  const back = mesh(new THREE.SphereGeometry(0.185, 14, 10), hairMat, 0, 0.005, -0.12);
  back.scale.set(0.98, 0.9, 0.55);
  noShadow(back);
  head.add(back);

  if (style === 'bun') {
    const bun = mesh(new THREE.SphereGeometry(0.105, 12, 10), hairMat, 0, 0.19, -0.19);
    noShadow(bun);
    head.add(bun);
  } else if (style === 'curly' || style === 'curls') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const r = 0.16;
      const curl = mesh(new THREE.SphereGeometry(0.062, 8, 6), hairMat,
        Math.cos(a) * r, 0.16 + Math.sin(a * 2) * 0.035, Math.sin(a) * r - 0.035);
      noShadow(curl);
      head.add(curl);
    }
  } else if (style === 'dreads') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const x = Math.cos(a) * 0.155;
      const z = Math.sin(a) * 0.135 - 0.03;
      const dread = mesh(new THREE.CapsuleGeometry(0.027, 0.28 + (i % 3) * 0.04, 3, 6), hairMat,
        x, 0.02 - (i % 2) * 0.03, z);
      dread.rotation.z = Math.cos(a) * 0.28;
      dread.rotation.x = Math.sin(a) * 0.22;
      noShadow(dread);
      head.add(dread);
      const bead = mesh(new THREE.SphereGeometry(0.036, 7, 5), mat(cfg.accColor || 0x38e8ff, { roughness: 0.4 }), x, -0.12, z);
      noShadow(bead);
      head.add(bead);
    }
  } else if (style === 'mohawk') {
    for (let i = 0; i < 5; i++) {
      const spike = mesh(new THREE.BoxGeometry(0.045, 0.11 + (i % 2) * 0.04, 0.075), hairMat, 0, 0.25 + (i % 2) * 0.03, -0.13 + i * 0.075);
      spike.rotation.x = -0.18;
      noShadow(spike);
      head.add(spike);
    }
  } else if (style === 'long') {
    const backHair = mesh(new THREE.CapsuleGeometry(0.12, 0.2, 4, 8), hairMat, 0, -0.08, -0.12);
    backHair.scale.z = 0.55;
    noShadow(backHair);
    head.add(backHair);
  } else {
    // patillas cortas
    for (const sx of [-1, 1]) {
      const side = mesh(new THREE.BoxGeometry(0.035, 0.11, 0.06), hairMat, sx * 0.19, 0.02, 0.02);
      noShadow(side);
      head.add(side);
    }
  }
}

function addHeadAccessory(head, cfg, team, isGK) {
  const acc = cfg.acc;
  const accMat = mat(cfg.accColor, { roughness: 0.5, metalness: acc === 'visor' ? 0.6 : 0 });

  if (acc === 'gorra') {
    const cap = mesh(new THREE.CylinderGeometry(0.200, 0.210, 0.10, 14), accMat, 0, 0.275, -0.01);
    noShadow(cap);
    head.add(cap);
    const brim = mesh(new THREE.BoxGeometry(0.265, 0.025, 0.21), accMat, 0, 0.238, 0.185);
    brim.rotation.x = -0.07;
    noShadow(brim);
    head.add(brim);
  } else if (acc === 'rodete') {
    // el rodete ya lo crea addHair('bun'); acá va la hebilla
    const pin = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 5), mat(0xd8dde8, { metalness: 0.8, roughness: 0.25 }), 0, 0.2, -0.21);
    pin.rotation.z = Math.PI / 2;
    noShadow(pin);
    head.add(pin);
  } else if (acc === 'visor' || cfg.visor) {
    const visor = mesh(new THREE.BoxGeometry(0.285, 0.07, 0.022), mat(0x38e8ff, { emissive: 0x38e8ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.75, roughness: 0.2, metalness: 0.5 }), 0, 0.105, 0.222);
    noShadow(visor);
    head.add(visor);
    const rod = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.25, 6), mat(0x8a97a8, { metalness: 0.7, roughness: 0.3 }), 0.14, 0.36, -0.02);
    rod.rotation.z = -0.25;
    noShadow(rod);
    head.add(rod);
    const tip = mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xff3b3b, { emissive: 0xff2222, emissiveIntensity: 2 }), 0.17, 0.48, -0.02);
    noShadow(tip);
    head.add(tip);
  } else if (acc === 'auriculares') {
    const cupMat = mat(0x222831, { roughness: 0.45 });
    for (const sx of [-1, 1]) {
      const cup = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), cupMat, sx * 0.205, 0.075, 0);
      cup.rotation.z = Math.PI / 2;
      noShadow(cup);
      head.add(cup);
      const pad = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 12), mat(0xff5b8d, { roughness: 0.6 }), sx * 0.232, 0.075, 0);
      pad.rotation.z = Math.PI / 2;
      noShadow(pad);
      head.add(pad);
    }
    const band = mesh(new THREE.TorusGeometry(0.205, 0.02, 6, 16, Math.PI), cupMat, 0, 0.19, 0);
    band.rotation.y = Math.PI / 2;
    band.rotation.z = Math.PI;
    noShadow(band);
    head.add(band);
  } else if (acc === 'ruleros') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const r = 0.16;
      const curler = mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.1, 8), mat(0xff77c8, { roughness: 0.6 }),
        Math.cos(a) * r, 0.26 + (i % 2) * 0.02, Math.sin(a) * r);
      curler.rotation.z = rand(-0.4, 0.4);
      curler.rotation.x = rand(-0.3, 0.3);
      noShadow(curler);
      head.add(curler);
    }
  } else if (acc === 'orejas') {
    for (const sx of [-1, 1]) {
      const ear = mesh(new THREE.ConeGeometry(0.085, 0.19, 4), accMat, sx * 0.135, 0.30, -0.01);
      ear.rotation.z = sx * -0.2;
      noShadow(ear);
      head.add(ear);
      // bigotes
      for (let i = 0; i < 2; i++) {
        const w = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 3), mat(0xf3f3f3), sx * 0.15, -0.03 + i * 0.035, 0.20);
        w.rotation.z = Math.PI / 2;
        w.rotation.y = sx * 0.28;
        noShadow(w);
        head.add(w);
      }
    }
    const nose = mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0xff77c8, { roughness: 0.5 }), 0, 0.025, 0.225);
    noShadow(nose);
    head.add(nose);
    const band = mesh(new THREE.TorusGeometry(0.20, 0.014, 5, 18), accMat, 0, 0.13, -0.01);
    band.rotation.x = Math.PI / 2;
    noShadow(band);
    head.add(band);
  }
}

function makeLeg(sx, cfg, sockBandMat) {
  const skin = mat(cfg.skin, { roughness: 0.6 });
  const sock = mat(cfg.socks, { roughness: 0.85 });
  const boot = mat(cfg.shoe, { roughness: 0.48 });
  const sole = mat(0x161a20, { roughness: 0.7 });
  const accent = mat(cfg.shoeAccent || 0xffffff, { roughness: 0.5 });

  const thigh = new THREE.Group();
  thigh.position.set(sx * 0.135, 0.90, 0);
  const thighMesh = mesh(new THREE.CapsuleGeometry(0.082, 0.30, 4, 9), skin, 0, -0.18, 0);
  thigh.add(thighMesh);
  // short pernera
  const shortLeg = mesh(new THREE.CylinderGeometry(0.108, 0.098, 0.21, 9), mat(cfg.shorts, { roughness: 0.82 }), 0, -0.055, 0);
  noShadow(shortLeg);
  thigh.add(shortLeg);

  const shin = new THREE.Group();
  shin.position.set(0, -0.41, 0);
  const shinMesh = mesh(new THREE.CapsuleGeometry(0.066, 0.32, 4, 9), sock, 0, -0.18, 0);
  shin.add(shinMesh);
  const band = mesh(new THREE.CylinderGeometry(0.073, 0.078, 0.065, 9), sockBandMat, 0, -0.02, 0);
  noShadow(band);
  shin.add(band);
  const bootMesh = mesh(new THREE.BoxGeometry(0.135, 0.085, 0.245), boot, 0, -0.405, 0.065);
  shin.add(bootMesh);
  const toe = mesh(new THREE.SphereGeometry(0.062, 9, 7), boot, 0, -0.418, 0.175);
  toe.scale.set(1, 0.65, 1.1);
  shin.add(toe);
  const soleMesh = mesh(new THREE.BoxGeometry(0.14, 0.022, 0.255), sole, 0, -0.452, 0.065);
  noShadow(soleMesh);
  shin.add(soleMesh);
  const stripe = mesh(new THREE.BoxGeometry(0.142, 0.016, 0.055), accent, 0, -0.391, 0.155);
  noShadow(stripe);
  shin.add(stripe);
  thigh.add(shin);

  return { thigh, shin };
}

function makeArm(sx, cfg, team, isGK) {
  const skin = mat(cfg.skin, { roughness: 0.6 });
  const sleeve = mat(isGK ? team.dark : cfg.shirt, { roughness: 0.7 });
  const glove = mat(isGK ? 0xf2f5ff : cfg.skin, { roughness: isGK ? 0.45 : 0.6 });

  const upper = new THREE.Group();
  upper.position.set(sx * 0.305, 1.365, 0);
  upper.rotation.z = sx * 0.08;
  const sleeveMesh = mesh(new THREE.CylinderGeometry(0.066, 0.061, 0.105, 10), sleeve, 0, -0.06, 0);
  upper.add(sleeveMesh);
  const armMesh = mesh(new THREE.CapsuleGeometry(0.052, 0.23, 4, 8), skin, 0, -0.20, 0);
  upper.add(armMesh);

  const fore = new THREE.Group();
  fore.position.set(0, -0.315, 0);
  const foreMesh = mesh(new THREE.CapsuleGeometry(0.045, 0.21, 4, 8), skin, 0, -0.135, 0);
  fore.add(foreMesh);
  const hand = mesh(new THREE.SphereGeometry(isGK ? 0.085 : 0.059, 10, 8), glove, 0, -0.285, 0.01);
  fore.add(hand);
  if (isGK) {
    const wrist = mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.05, 10), mat(team.accent, { roughness: 0.5 }), 0, -0.225, 0);
    noShadow(wrist);
    fore.add(wrist);
  }
  upper.add(fore);
  return { upper, fore, hand };
}

export function makeCharacter(cfg, teamId, opts = {}) {
  // Personajes 3D realistas con esqueleto, ropa y animaciones (si los assets cargaron)
  const rigged = makeRiggedCharacter(cfg, teamId, opts);
  if (rigged) return rigged;
  const team = TEAMS[teamId];
  const isGK = !!cfg.gk;
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const build = cfg.build || 1;
  const skinMat = mat(cfg.skin, { roughness: 0.6 });
  const jerseyMat = mat(cfg.shirt, {
    roughness: 0.68,
    emissive: cfg.shirt,
    emissiveIntensity: 0.07,
  });
  const shortsMat = mat(cfg.shorts, { roughness: 0.82 });
  const accentMat = mat(team.accent, { roughness: 0.52 });
  const whiteMat = mat(0xeef1f7, { roughness: 0.75 });
  const bootAccent = mat(cfg.shoeAccent || team.accent, { roughness: 0.5 });

  // torso con forma humana
  const torso = mesh(new THREE.CylinderGeometry(0.255, 0.225, 0.50, 16, 1), jerseyMat, 0, 1.13, 0);
  torso.scale.z = 0.74;
  torso.scale.x = build;
  bodyGroup.add(torso);
  const chest = mesh(new THREE.SphereGeometry(0.255, 16, 12), jerseyMat, 0, 1.345, 0);
  chest.scale.set(1.08 * build, 0.56, 0.74);
  bodyGroup.add(chest);

  // cuello
  const neck = mesh(new THREE.CylinderGeometry(0.066, 0.078, 0.13, 10), skinMat, 0, 1.46, 0);
  neck.scale.z = 0.9;
  noShadow(neck);
  bodyGroup.add(neck);

  // cuello de la camiseta
  if (!cfg.nude) {
    const collar = mesh(new THREE.TorusGeometry(0.105, 0.018, 6, 18), accentMat, 0, 1.415, 0);
    collar.rotation.x = Math.PI / 2;
    noShadow(collar);
    bodyGroup.add(collar);

    // franjas laterales
    for (const sx of [-1, 1]) {
      const stripe = mesh(new THREE.BoxGeometry(0.022, 0.41, 0.055), accentMat, sx * 0.243 * build, 1.13, 0);
      noShadow(stripe);
      bodyGroup.add(stripe);
    }

    // número al frente y atrás
    const numCol = hexColor(team.accent);
    const numMat = new THREE.MeshBasicMaterial({
      map: numberTexture(cfg.number, numCol), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const frontNum = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.23), numMat);
    frontNum.position.set(0, 1.13, 0.191);
    noShadow(frontNum);
    bodyGroup.add(frontNum);
    const backNum = frontNum.clone();
    backNum.position.set(0, 1.10, -0.191);
    backNum.rotation.y = Math.PI;
    bodyGroup.add(backNum);

    // nombre en la espalda
    const backName = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.075),
      new THREE.MeshBasicMaterial({ map: nameTexture(cfg.name, numCol), transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    backName.position.set(0, 1.30, -0.191);
    backName.rotation.y = Math.PI;
    noShadow(backName);
    bodyGroup.add(backName);

    // escudo
    const crest = new THREE.Mesh(
      new THREE.CircleGeometry(0.038, 16),
      new THREE.MeshBasicMaterial({ color: team.accent, transparent: true, opacity: 0.95 })
    );
    crest.position.set(-0.115 * build, 1.30, 0.193);
    noShadow(crest);
    bodyGroup.add(crest);
  }

  // shorts
  const shorts = mesh(new THREE.CylinderGeometry(0.225, 0.245, 0.12, 14), shortsMat, 0, 0.945, 0);
  shorts.scale.z = 0.80;
  shorts.scale.x = build;
  bodyGroup.add(shorts);
  if (!cfg.nude) {
    for (const sx of [-1, 1]) {
      const s = mesh(new THREE.BoxGeometry(0.017, 0.10, 0.04), accentMat, sx * 0.238 * build, 0.945, 0);
      noShadow(s);
      bodyGroup.add(s);
    }

    // cintura
    const waist = mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.06, 14), accentMat, 0, 0.975, 0);
    waist.scale.z = 0.8;
    noShadow(waist);
    bodyGroup.add(waist);
  }

  // piernas
  const sockBandMat = mat(cfg.nude ? cfg.skin : team.accent, { roughness: 0.55 });
  const leftLeg = makeLeg(-1, cfg, sockBandMat);
  const rightLeg = makeLeg(1, cfg, sockBandMat);
  bodyGroup.add(leftLeg.thigh, rightLeg.thigh);

  // brazos
  const leftArm = makeArm(-1, cfg, team, isGK);
  const rightArm = makeArm(1, cfg, team, isGK);
  bodyGroup.add(leftArm.upper, rightArm.upper);
  const itemAnchor = new THREE.Group();
  itemAnchor.position.set(0, -0.30, 0.04);
  rightArm.fore.add(itemAnchor);

  // cabeza
  const head = new THREE.Group();
  head.position.set(0, 1.65, 0);
  head.scale.setScalar(0.82);
  bodyGroup.add(head);

  const headMat = cfg.mask
    ? mat(cfg.accColor, { roughness: 0.55 })
    : cfg.robot ? mat(0x9fb3c8, { roughness: 0.35, metalness: 0.65 }) : skinMat;
  const skull = mesh(new THREE.SphereGeometry(0.205, 18, 14), headMat, 0, 0.08, 0);
  skull.scale.set(1, 1.07, 0.96);
  head.add(skull);

  if (cfg.hood) {
    addHood(head, cfg);
  } else if (cfg.mask) {
    addMaskFace(head, cfg, team);
  } else {
    addFace(head, cfg);
    addHair(head, cfg);
  }
  addHeadAccessory(head, cfg, team, isGK);

  // corbata
  if (cfg.tie) {
    const tie = mesh(new THREE.BoxGeometry(0.055, 0.23, 0.02), mat(0x1b2444, { roughness: 0.55 }), 0, 1.17, 0.195);
    tie.rotation.x = 0.06;
    noShadow(tie);
    bodyGroup.add(tie);
    const knot = mesh(new THREE.BoxGeometry(0.065, 0.055, 0.028), mat(0x1b2444), 0, 1.305, 0.198);
    noShadow(knot);
    bodyGroup.add(knot);
  }

  // capa de luchador
  if (cfg.mask) {
    const cape = mesh(new THREE.BoxGeometry(0.48, 0.72, 0.035), mat(0x141a26, { roughness: 0.92 }), 0, 1.08, -0.17);
    cape.rotation.x = -0.08;
    noShadow(cape);
    bodyGroup.add(cape);
  }

  // capa / capucha
  if (cfg.hood) {
    const cape = mesh(new THREE.BoxGeometry(0.46, 0.66, 0.035), mat(0x14141b, { roughness: 0.95 }), 0, 1.05, -0.17);
    cape.rotation.x = -0.06;
    noShadow(cape);
    bodyGroup.add(cape);
  }

  // sombra de contacto
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.47, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);

  // anillo del jugador
  const ringMat = new THREE.MeshBasicMaterial({
    color: team.accent, transparent: true, opacity: 0.0, depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.50, 0.59, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.018;
  group.add(ring);

  // estrellitas
  const stars = new THREE.Group();
  stars.position.y = 1.96;
  stars.visible = false;
  for (let i = 0; i < 3; i++) {
    const st = mesh(
      new THREE.OctahedronGeometry(0.06, 0),
      mat(0xffe14a, { emissive: 0xffaa00, emissiveIntensity: 2 }),
      0, 0, 0
    );
    noShadow(st);
    stars.add(st);
  }
  group.add(stars);

  // anillo de carga
  const chargeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.77, 28, 1, 0, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })
  );
  chargeRing.rotation.x = -Math.PI / 2;
  chargeRing.position.y = 0.025;
  chargeRing.visible = false;
  group.add(chargeRing);

  // etiqueta
  const tag = makeNameTag(opts.tag || cfg.name, team.accent === 0xffd23f ? '#ffd23f' : '#38e8ff');
  tag.position.y = 2.36;
  tag.visible = !!opts.showTag;
  group.add(tag);

  group.userData.parts = {
    bodyGroup, torso, chest, head, skull,
    leftLeg: leftLeg.thigh, rightLeg: rightLeg.thigh,
    leftThigh: leftLeg.thigh, rightThigh: rightLeg.thigh,
    leftShin: leftLeg.shin, rightShin: rightLeg.shin,
    leftArm: leftArm.upper, rightArm: rightArm.upper,
    leftUpperArm: leftArm.upper, rightUpperArm: rightArm.upper,
    leftForearm: leftArm.fore, rightForearm: rightArm.fore,
    itemAnchor, shadow, ring, stars, chargeRing, tag,
  };
  group.userData.team = teamId;
  group.userData.isGK = isGK;
  group.userData.cfg = cfg;
  group.userData.runPhase = rand(0, TAU);
  return group;
}

export function makeNameTag(text, color = '#ffffff') {
  const tex = canvasTexture(256, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(8,10,16,0.72)';
    roundRect(ctx, 10, 16, w - 20, h - 32, 18);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '900 40px Arial Black, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, depthTest: false,
  }));
  sprite.scale.set(1.5, 0.56, 1);
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------------
// Objetos
// ------------------------------------------------------------
export function makeItemModel(type, scale = 1) {
  const def = ITEMS[type];
  const g = new THREE.Group();
  const wood = mat(0xa9713f, { roughness: 0.8 });
  const steel = mat(0xb9c3d1, { roughness: 0.3, metalness: 0.85 });
  const dark = mat(0x2a2f38, { roughness: 0.6, metalness: 0.4 });
  const yellow = mat(0xffd23f, { roughness: 0.5 });
  const red = mat(0xe8352f, { roughness: 0.5 });

  if (type === 'martillo') {
    const handle = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 8), wood, 0, 0, 0);
    g.add(handle);
    const head = mesh(new THREE.BoxGeometry(0.42, 0.18, 0.18), steel, 0, 0.4, 0);
    g.add(head);
    const band = mesh(new THREE.BoxGeometry(0.06, 0.2, 0.2), dark, 0, 0.4, 0);
    g.add(band);
  } else if (type === 'cadena') {
    for (let i = 0; i < 6; i++) {
      const link = mesh(new THREE.TorusGeometry(0.085, 0.024, 5, 10), steel, 0, 0.2 - i * 0.15, 0);
      link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
      link.rotation.x = Math.PI / 2;
      g.add(link);
    }
  } else if (type === 'extintor') {
    const tank = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.5, 10), red, 0, 0, 0);
    g.add(tank);
    const neck = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.13, 8), dark, 0, 0.31, 0);
    g.add(neck);
    const label = mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.18, 10), mat(0xf2f2f2), 0, 0, 0);
    g.add(label);
    const hose = mesh(new THREE.TorusGeometry(0.18, 0.022, 5, 12, Math.PI), dark, 0.13, 0.2, 0);
    hose.rotation.z = -0.5;
    g.add(hose);
    const nozzle = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 7), dark, 0.3, 0.12, 0);
    nozzle.rotation.z = -0.9;
    g.add(nozzle);
  } else if (type === 'silla') {
    const plastic = mat(0xff7a3d, { roughness: 0.55 });
    const seat = mesh(new THREE.BoxGeometry(0.48, 0.07, 0.48), plastic, 0, 0.1, 0);
    g.add(seat);
    const back = mesh(new THREE.BoxGeometry(0.48, 0.52, 0.07), plastic, 0, 0.38, -0.21);
    g.add(back);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), dark, sx * 0.19, -0.12, sz * 0.19));
    }
  } else if (type === 'casco') {
    const shell = mesh(new THREE.SphereGeometry(0.27, 12, 8, 0, TAU, 0, Math.PI * 0.58), mat(0x9be564, { roughness: 0.4 }), 0, 0.06, 0);
    g.add(shell);
    const brim = mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.04, 12), mat(0x6fae3f, { roughness: 0.5 }), 0, 0.07, 0.08);
    g.add(brim);
    const stripe = mesh(new THREE.BoxGeometry(0.07, 0.03, 0.42), mat(0xffd23f), 0, 0.32, 0);
    g.add(stripe);
  } else if (type === 'palo') {
    const stick = mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.15, 7), wood, 0, 0, 0);
    g.add(stick);
    for (const y of [-0.35, 0, 0.35]) {
      const tape = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 7), mat(0xe8e8e8), 0, y, 0);
      g.add(tape);
    }
  } else if (type === 'bolillo') {
    const baton = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.96, 8), mat(0xd0a25a, { roughness: 0.72 }), 0, 0, 0);
    g.add(baton);
    const grip = mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.28, 8), mat(0x27303d, { roughness: 0.62 }), 0, -0.34, 0);
    g.add(grip);
    const band = mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.045, 8), mat(0x2f6df6, { roughness: 0.45 }), 0, 0.24, 0);
    g.add(band);
    const cap = mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0x27303d), 0, 0.50, 0);
    g.add(cap);
  } else if (type === 'pepino') {
    const green = mat(0x3f9e4d, { roughness: 0.5 });
    const darkGreen = mat(0x2b7a36, { roughness: 0.6 });
    const body = mesh(new THREE.CapsuleGeometry(0.16, 0.68, 8, 14), green, 0, 0, 0);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    for (let i = 0; i < 8; i++) {
      const a = i * 1.7;
      const bump = mesh(new THREE.SphereGeometry(0.035, 6, 4), darkGreen, -0.30 + i * 0.09, Math.sin(a) * 0.155, Math.cos(a) * 0.15);
      g.add(bump);
    }
    const stem = mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.14, 6), darkGreen, 0.48, 0, 0);
    stem.rotation.z = Math.PI / 2;
    g.add(stem);
    const tip = mesh(new THREE.SphereGeometry(0.055, 6, 5), darkGreen, -0.48, 0, 0);
    g.add(tip);
  } else if (type === 'mortadela') {
    const meat = mat(0xff8fa3, { roughness: 0.55 });
    const pale = mat(0xffd6de, { roughness: 0.5 });
    const body = mesh(new THREE.CapsuleGeometry(0.13, 0.44, 5, 10), meat, 0, 0, 0);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    for (const sx of [-1, 1]) {
      const tie = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), pale, sx * 0.25, 0, 0);
      tie.rotation.z = Math.PI / 2;
      g.add(tie);
    }
    for (let i = 0; i < 3; i++) {
      const dot = mesh(new THREE.SphereGeometry(0.025, 6, 4), pale, -0.12 + i * 0.12, 0.12, 0.04);
      g.add(dot);
    }
  } else if (type === 'taser') {
    const body = mesh(new THREE.BoxGeometry(0.16, 0.24, 0.08), yellow, 0, 0, 0);
    g.add(body);
    const grip = mesh(new THREE.BoxGeometry(0.1, 0.18, 0.09), dark, 0, -0.16, 0.03);
    grip.rotation.x = 0.2;
    g.add(grip);
    for (const sx of [-1, 1]) {
      const prong = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 5), steel, sx * 0.045, 0.16, 0);
      g.add(prong);
    }
    const spark = mesh(new THREE.SphereGeometry(0.05, 7, 5), mat(0x9be8ff, { emissive: 0x38e8ff, emissiveIntensity: 3 }), 0, 0.26, 0);
    noShadow(spark);
    g.add(spark);
    g.userData.spark = spark;
  } else if (type === 'chancla') {
    const sole = mesh(new THREE.BoxGeometry(0.46, 0.055, 0.20), mat(0x38b7d8, { roughness: 0.7 }), 0, 0, 0);
    sole.rotation.z = 0.08;
    g.add(sole);
    const strap = mesh(new THREE.TorusGeometry(0.085, 0.018, 5, 10, Math.PI), mat(0xffd23f, { roughness: 0.4 }), 0, 0.045, 0.01);
    strap.rotation.x = Math.PI / 2;
    strap.rotation.z = Math.PI / 2;
    g.add(strap);
    g.add(mesh(new THREE.BoxGeometry(0.10, 0.04, 0.035), mat(0xffd23f), -0.10, 0.045, 0.0));
    g.add(mesh(new THREE.BoxGeometry(0.10, 0.04, 0.035), mat(0xffd23f), 0.10, 0.045, 0.0));
  } else if (type === 'ladrillo') {
    const brick = mesh(new THREE.BoxGeometry(0.42, 0.20, 0.22), mat(0xb64028, { roughness: 0.92 }), 0, 0, 0);
    g.add(brick);
    for (const x of [-0.14, 0.14]) {
      g.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.23, 7), mat(0x8f2b1c), x, 0, 0));
    }
    g.add(mesh(new THREE.BoxGeometry(0.43, 0.012, 0.23), mat(0xd88a6a), 0, 0.105, 0));
  } else if (type === 'pescado') {
    const body = mesh(new THREE.CapsuleGeometry(0.10, 0.34, 5, 10), mat(0x8fb8d8, { roughness: 0.45, metalness: 0.25 }), 0, 0, 0);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const tail = mesh(new THREE.ConeGeometry(0.14, 0.20, 4), mat(0x6e9fc4), -0.29, 0, 0);
    tail.rotation.z = Math.PI / 2;
    g.add(tail);
    const eye = mesh(new THREE.SphereGeometry(0.025, 6, 5), mat(0x101820), 0.22, 0.055, 0.055);
    g.add(eye);
    g.add(mesh(new THREE.SphereGeometry(0.018, 5, 4), mat(0xffffff), 0.235, 0.065, 0.072));
  } else if (type === 'sarten') {
    const pan = mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.075, 18), mat(0x30343c, { roughness: 0.35, metalness: 0.7 }), 0, 0, 0);
    g.add(pan);
    g.add(mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.02, 18), mat(0x555b66, { roughness: 0.4, metalness: 0.5 }), 0, 0.04, 0));
    const handle = mesh(new THREE.BoxGeometry(0.46, 0.06, 0.10), dark, 0.40, 0.03, 0);
    handle.rotation.z = -0.10;
    g.add(handle);
    g.add(mesh(new THREE.TorusGeometry(0.065, 0.03, 5, 10), dark, 0.63, 0.0, 0));
  } else if (type === 'manguera') {
    const hoseMat = mat(0x2c9c64, { roughness: 0.7 });
    for (let i = 0; i < 3; i++) {
      const coil = mesh(new THREE.TorusGeometry(0.20 - i * 0.015, 0.032, 6, 14, Math.PI * 1.6), hoseMat, 0, -0.10 + i * 0.10, 0);
      coil.rotation.x = Math.PI / 2;
      coil.rotation.z = i * 0.7;
      g.add(coil);
    }
    const nozzle = mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.26, 8), mat(0x1f2937), 0.25, 0.12, 0);
    nozzle.rotation.z = -0.8;
    g.add(nozzle);
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), yellow, 0.33, 0.20, 0));
  } else if (type === 'rastrillo') {
    const handle = mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.20, 7), wood, 0, 0.10, 0);
    g.add(handle);
    const head = mesh(new THREE.BoxGeometry(0.62, 0.07, 0.10), mat(0x6b4627, { roughness: 0.8 }), 0, -0.50, 0);
    g.add(head);
    for (let i = -3; i <= 3; i++) {
      g.add(mesh(new THREE.BoxGeometry(0.025, 0.16, 0.025), steel, i * 0.085, -0.59, 0));
    }
  }

  g.scale.setScalar(scale);
  return g;
}

// Icono SVG para el HUD (más lindo que emoji, y no depende de fuentes)
export function itemIcon(type, size = 26) {
  const c = ITEMS[type]?.color || '#fff';
  const svg = {
    martillo: `<path d="M7 3h12v5H7z" fill="${c}"/><path d="M12 8h3v14h-3z" fill="#b07a4a"/><path d="M8 3h3v5H8z" fill="#8b96a6"/>`,
    cadena: `<path d="M8 5a3 3 0 1 0 0 6h2" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M14 13a3 3 0 1 1 0 6h-2" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M10 9l5 6" stroke="${c}" stroke-width="2.4"/>`,
    extintor: `<rect x="9" y="8" width="9" height="14" rx="3" fill="${c}"/><rect x="11" y="4" width="5" height="5" rx="1" fill="#2a2f38"/><path d="M18 10c4 2 4 5 1 8" fill="none" stroke="#2a2f38" stroke-width="2"/>`,
    silla: `<path d="M7 4h12v10H7z" fill="${c}"/><path d="M5 14h16v4H5z" fill="${c}"/><path d="M7 18v4M20 18v4" stroke="#2a2f38" stroke-width="2"/>`,
    casco: `<path d="M4 13a9 9 0 0 1 18 0z" fill="${c}"/><path d="M3 13h20v3H3z" fill="#6fae3f"/>`,
    palo: `<path d="M9 21L18 3l3 2L12 23z" fill="${c}"/><path d="M15 6l4 3" stroke="#eee" stroke-width="2"/>`,
    taser: `<rect x="9" y="8" width="8" height="13" rx="2" fill="${c}"/><path d="M11 8V3M16 8V3" stroke="#8b96a6" stroke-width="2"/><path d="M13 10l-2 4h3l-1 4" stroke="#38e8ff" stroke-width="2" fill="none"/>`,
    mortadela: `<rect x="3" y="10" width="20" height="7" rx="3.5" fill="${c}"/><circle cx="7" cy="13.5" r="1.2" fill="#ffe3ea"/><circle cx="13" cy="13.5" r="1.2" fill="#ffe3ea"/><circle cx="19" cy="13.5" r="1.2" fill="#ffe3ea"/>`,
    chancla: `<path d="M5 15l4-7h9l4 7z" fill="${c}"/><path d="M9 15l3-4h3l3 4" fill="none" stroke="#ffd23f" stroke-width="2"/>`,
    ladrillo: `<rect x="3" y="7" width="20" height="12" rx="2" fill="${c}"/><circle cx="8" cy="11" r="1" fill="#7d2418"/><circle cx="14" cy="11" r="1" fill="#7d2418"/><circle cx="20" cy="11" r="1" fill="#7d2418"/>`,
    pescado: `<path d="M3 13c4-6 13-6 17 0-4 6-13 6-17 0z" fill="${c}"/><path d="M20 13l3-4v8z" fill="${c}"/><circle cx="8" cy="12" r="1" fill="#101820"/>`,
    sarten: `<circle cx="11" cy="13" r="7" fill="${c}"/><circle cx="11" cy="13" r="4.5" fill="#555b66"/><path d="M17 10l6-3v4l-6 3z" fill="#2a2f38"/>`,
    manguera: `<path d="M4 16c2-8 8-8 10 0s8 8 10 0" fill="none" stroke="${c}" stroke-width="3"/><rect x="21" y="7" width="3" height="6" rx="1" fill="#ffd23f"/>`,
    rastrillo: `<path d="M12 3v12" stroke="#b07a4a" stroke-width="3"/><path d="M4 15h16v4H4z" fill="${c}"/><path d="M5 19v4M9 19v4M13 19v4M17 19v4M21 19v4" stroke="${c}" stroke-width="1.6"/>`,
    bolillo: `<path d="M6 22L18 2l3 2L9 24z" fill="${c}"/><path d="M15 5l4 2" stroke="#2f6df6" stroke-width="2"/><path d="M5 20l3 2-1 2-3-2z" fill="#27303d"/>`,
    pepino: `<rect x="3" y="9" width="18" height="8" rx="4" fill="${c}"/><path d="M21 13l3-2v4z" fill="#2b7a36"/><circle cx="8" cy="11" r="1" fill="#2b7a36"/><circle cx="13" cy="15" r="1" fill="#2b7a36"/><circle cx="17" cy="11" r="1" fill="#2b7a36"/>`,
  }[type] || '';
  return `<svg viewBox="0 0 26 26" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}
