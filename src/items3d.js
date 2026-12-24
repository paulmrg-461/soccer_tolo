// ============================================================
//  Objetos 3D detallados de TOLO CALLEJERO 3D
//  Modelos procedurales mejorados: maderas, metales, etiquetas,
//  texturas y piezas con volumen para todos los objetos del juego.
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS } from './const.js';
import { TAU, rand } from './utils.js';

const _mats = new Map();
const _texs = new Map();

function sm(color, opts = {}) {
  const key = [color, opts.roughness ?? 0.65, opts.metalness ?? 0, opts.emissive ?? 0,
    opts.emissiveIntensity ?? 1, opts.transparent ?? false, opts.opacity ?? 1,
    opts.map?.uuid || '', opts.side ?? 0].join('|');
  if (_mats.has(key)) return _mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0,
    map: opts.map || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  if (opts.emissive) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1.5;
  }
  if (m.transparent) m.forceSinglePass = true;
  _mats.set(key, m);
  return m;
}

function tex(key, w, h, draw) {
  if (_texs.has(key)) return _texs.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  _texs.set(key, t);
  return t;
}

function woodTexture() {
  return tex('item-wood', 128, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#8b5a2b');
    g.addColorStop(0.35, '#c28a4e');
    g.addColorStop(0.65, '#a9713f');
    g.addColorStop(1, '#7a4a22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = rand(0, w);
      ctx.strokeStyle = `rgba(${rand(45, 95) | 0},${rand(25, 55) | 0},10,${rand(0.12, 0.35)})`;
      ctx.lineWidth = rand(1, 3);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 20) ctx.lineTo(x + Math.sin(y * 0.04 + i) * rand(1.5, 5), y);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const x = rand(20, w - 20), y = rand(30, h - 30);
      ctx.strokeStyle = 'rgba(55,30,12,0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, rand(4, 8), rand(7, 12), 0, 0, TAU); ctx.stroke();
    }
  });
}

function extLabelTexture() {
  return tex('item-ext-label', 512, 180, (ctx, w, h) => {
    ctx.fillStyle = '#f5f1e8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c82822';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#c82822';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
    ctx.fillStyle = '#171c26';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 64px Impact, Arial Black, sans-serif';
    ctx.fillText('EXTINTOR', w / 2, 70);
    ctx.font = '900 30px Arial Black, sans-serif';
    ctx.fillStyle = '#c82822';
    ctx.fillText('TOLO · POLVO QUÍMICO', w / 2, 122);
    ctx.fillStyle = '#171c26';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('PESO NETO 6 KG · USO BARRIAL', w / 2, 152);
  });
}

function mortadelaTexture() {
  return tex('item-mortadela', 256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f7a9b8');
    g.addColorStop(0.45, '#ffc4d0');
    g.addColorStop(1, '#e9879b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = `rgba(255,244,236,${rand(0.45, 0.9)})`;
      ctx.beginPath();
      ctx.ellipse(rand(0, w), rand(0, h), rand(1.5, 5), rand(1.2, 3), rand(0, 3), 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(190,70,95,${rand(0.1, 0.22)})`;
      ctx.fillRect(rand(0, w), rand(0, h), rand(2, 12), 1);
    }
  });
}

function mortadelaLabelTexture() {
  return tex('item-mortadela-label', 256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f7f0df';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c52f3a';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
    ctx.fillStyle = '#8b1f2b';
    ctx.font = '900 42px Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MORTADELA', w / 2, h / 2);
    ctx.fillStyle = '#2c7a43';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText('LA DEL BARRIO · DEVPAUL', w / 2, h / 2 + 29);
  });
}

function fishTexture() {
  return tex('item-fish', 256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2c6f95');
    g.addColorStop(0.35, '#6ca8ca');
    g.addColorStop(0.7, '#c9e0ea');
    g.addColorStop(1, '#e8f2f4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(35,80,110,0.34)';
    ctx.lineWidth = 2;
    for (let y = 8; y < h; y += 14) {
      for (let x = (y / 14 % 2) * 10; x < w; x += 20) {
        ctx.beginPath();
        ctx.arc(x + 8, y, 11, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.ellipse(rand(0, w), rand(0, h * 0.6), rand(2, 6), rand(1, 2), 0, 0, TAU);
      ctx.fill();
    }
  });
}

function cucumberTexture() {
  return tex('item-cucumber', 256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2f7d3a');
    g.addColorStop(0.5, '#4ca64c');
    g.addColorStop(1, '#2c7535');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      const y = (i / 10) * h + rand(-2, 2);
      ctx.strokeStyle = i % 2 ? 'rgba(24,82,30,0.55)' : 'rgba(170,224,130,0.25)';
      ctx.lineWidth = rand(3, 7);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = y + Math.sin(x * 0.08 + i) * 4;
        x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(25,75,30,${rand(0.15, 0.35)})`;
      ctx.beginPath(); ctx.arc(rand(0, w), rand(0, h), rand(1, 2.5), 0, TAU); ctx.fill();
    }
  });
}

function hoseTexture() {
  return tex('item-hose', 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#2c9c64';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = 'rgba(15,82,48,0.55)';
      ctx.fillRect(x, 0, 4, h);
      ctx.fillStyle = 'rgba(120,230,170,0.20)';
      ctx.fillRect(x + 5, 0, 2, h);
    }
  });
}

function taserPanelTexture() {
  return tex('item-taser-panel', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#171c24';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#ffe14a';
    ctx.beginPath();
    ctx.moveTo(76, 20); ctx.lineTo(42, 70); ctx.lineTo(62, 70); ctx.lineTo(50, 108);
    ctx.lineTo(88, 54); ctx.lineTo(66, 54); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38e8ff';
    ctx.font = '900 18px Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TASER', w / 2, 120);
  });
}

function helmetDecalTexture() {
  return tex('item-helmet-decal', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f5f5ef';
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#e8352f';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#e8352f';
    ctx.font = '900 70px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T', 64, 70);
  });
}

function mesh(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = false;
  return m;
}

function noShadowMesh(geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = mesh(geo, material, x, y, z, rx, ry, rz);
  m.castShadow = false;
  return m;
}

function lathe(profile, segments = 18) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), segments);
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function roundedBoxGeo(w, h, d, r = 0.03, bevel = 0.015) {
  const shape = roundedRectShape(w, h, r);
  const depth = Math.max(0.004, d - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: bevel, bevelThickness: bevel, curveSegments: 6,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function shapeGeo(points, depth = 0.03, bevel = 0.008) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  const d = Math.max(0.004, depth - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: d, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: bevel, bevelThickness: bevel, curveSegments: 4,
  });
  geo.translate(0, 0, -d / 2);
  geo.computeVertexNormals();
  return geo;
}

function taperedTube(curve, radiusFn, tubularSegments = 24, radialSegments = 10) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const pos = [], norm = [], uv = [], idx = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i], B = frames.binormals[i];
    const r = typeof radiusFn === 'function' ? radiusFn(t) : radiusFn;
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * TAU;
      const sin = Math.sin(v), cos = -Math.cos(v);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      pos.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
      norm.push(nx, ny, nz);
      uv.push(t, j / radialSegments);
    }
  }
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + j + 1;
      const d = i * (radialSegments + 1) + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

function curve3(points, closed = false) {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)), closed, 'catmullrom', 0.4);
}

// ------------------------------------------------------------
//  Modelos por objeto
// ------------------------------------------------------------
function buildMartillo(g) {
  const woodMat = sm(0xffffff, { roughness: 0.72, map: woodTexture() });
  const steel = sm(0xc5cedb, { roughness: 0.26, metalness: 0.88 });
  const steelDark = sm(0x59616e, { roughness: 0.38, metalness: 0.8 });
  const grip = sm(0x2b2f36, { roughness: 0.9 });
  const handle = mesh(lathe([
    [0.048, -0.43], [0.064, -0.40], [0.058, -0.30], [0.050, -0.15],
    [0.042, 0.08], [0.046, 0.30], [0.050, 0.38], [0.04, 0.41],
  ], 16), woodMat);
  g.add(handle);
  for (const y of [-0.38, -0.34, -0.30, -0.26]) {
    g.add(mesh(new THREE.TorusGeometry(0.058 - (y + 0.38) * 0.05, 0.012, 6, 14), grip, 0, y, 0, Math.PI / 2));
  }
  g.add(mesh(new THREE.SphereGeometry(0.062, 12, 8), steelDark, 0, -0.435, 0));
  // cabeza con forma y garra
  const head = mesh(roundedBoxGeo(0.34, 0.16, 0.17, 0.03, 0.018), steel, 0.02, 0.385, 0);
  g.add(head);
  g.add(mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.055, 18), steelDark, 0.205, 0.385, 0, 0, 0, Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.025, 18), sm(0xdfe7f0, { roughness: 0.18, metalness: 0.92 }), 0.238, 0.385, 0, 0, 0, Math.PI / 2));
  g.add(mesh(new THREE.BoxGeometry(0.055, 0.185, 0.19), steelDark, 0.115, 0.385, 0));
  // garra curva doble
  for (const sz of [-0.055, 0.055]) {
    const clawCurve = curve3([[-0.12, 0.44, sz], [-0.23, 0.455, sz], [-0.32, 0.40, sz], [-0.365, 0.29, sz]]);
    g.add(mesh(new THREE.TubeGeometry(clawCurve, 12, 0.027, 6, false), steelDark));
    g.add(mesh(new THREE.ConeGeometry(0.026, 0.09, 6), steel, -0.372, 0.245, sz, 0.25, 0, 0.25));
  }
  g.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), steelDark, -0.09, 0.385, 0.088));
  g.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), steelDark, -0.09, 0.385, -0.088));
  g.add(mesh(new THREE.BoxGeometry(0.035, 0.05, 0.175), sm(0xd8b26a, { roughness: 0.6 }), 0.02, 0.425, 0));
}

function buildCadena(g) {
  const steel = sm(0xbfc9d6, { roughness: 0.24, metalness: 0.92 });
  const steelDark = sm(0x707a88, { roughness: 0.34, metalness: 0.85 });
  const linkGeo = new THREE.TorusGeometry(0.078, 0.023, 8, 18);
  for (let i = 0; i < 8; i++) {
    const link = mesh(linkGeo, i === 0 || i === 7 ? steelDark : steel, 0, 0.30 - i * 0.165, 0, 0, i % 2 === 0 ? 0 : Math.PI / 2, 0);
    link.scale.set(0.85, 1.28, 1);
    g.add(link);
  }
  g.add(mesh(new THREE.TorusGeometry(0.095, 0.028, 8, 20), steel, 0, 0.39, 0, 0, Math.PI / 2, 0));
  const endRing = mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20), steelDark, 0, -0.84, 0);
  endRing.scale.set(0.85, 1.2, 1);
  g.add(endRing);
  g.add(mesh(new THREE.SphereGeometry(0.036, 8, 6), steelDark, 0, 0.45, 0));
}

function buildExtintor(g) {
  const red = sm(0xdb2d25, { roughness: 0.34, metalness: 0.28 });
  const redDark = sm(0xa41b18, { roughness: 0.45, metalness: 0.35 });
  const dark = sm(0x20243b, { roughness: 0.55, metalness: 0.45 });
  const brass = sm(0xd9a441, { roughness: 0.3, metalness: 0.85 });
  const white = sm(0xf2f0e7, { roughness: 0.5 });
  const labelMat = sm(0xffffff, { roughness: 0.55, map: extLabelTexture() });
  const tank = mesh(lathe([
    [0.001, -0.33], [0.12, -0.32], [0.15, -0.29], [0.16, -0.22],
    [0.165, -0.04], [0.165, 0.12], [0.15, 0.22], [0.105, 0.28],
    [0.065, 0.31], [0.055, 0.34],
  ], 24), red);
  g.add(tank);
  g.add(mesh(new THREE.CylinderGeometry(0.166, 0.162, 0.16, 24, 1, true), labelMat, 0, -0.03, 0));
  g.add(mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20), redDark, 0, -0.30, 0, Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(0.154, 0.012, 6, 20), redDark, 0, 0.155, 0, Math.PI / 2));
  // válvula y mango
  g.add(mesh(new THREE.CylinderGeometry(0.058, 0.074, 0.11, 14), brass, 0, 0.385, 0));
  g.add(mesh(roundedBoxGeo(0.16, 0.075, 0.11, 0.02, 0.012), dark, 0.015, 0.45, 0.03));
  g.add(mesh(roundedBoxGeo(0.27, 0.045, 0.06, 0.02, 0.012), dark, 0.09, 0.50, 0.04, 0, 0, -0.12));
  g.add(mesh(roundedBoxGeo(0.18, 0.04, 0.055, 0.018, 0.01), redDark, -0.04, 0.48, 0.10, 0.25, 0, 0.08));
  g.add(mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 14), white, 0.075, 0.465, 0.115, Math.PI / 2, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14), sm(0x161a22), 0.075, 0.465, 0.125, Math.PI / 2, 0, 0));
  const needle = noShadowMesh(new THREE.BoxGeometry(0.008, 0.035, 0.008), sm(0xd9302b), 0.075, 0.47, 0.143, 0, 0, 0.5);
  g.add(needle);
  g.add(mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), brass, -0.08, 0.45, 0.12, 0, 0, 0.4));
  // manguera y boquilla
  const hoseCurve = curve3([[0.11, 0.40, 0.03], [0.22, 0.35, 0.10], [0.27, 0.20, 0.16], [0.23, 0.05, 0.18], [0.30, -0.03, 0.19]]);
  g.add(mesh(new THREE.TubeGeometry(hoseCurve, 28, 0.024, 8, false), dark));
  g.add(mesh(new THREE.CylinderGeometry(0.034, 0.048, 0.14, 10), dark, 0.34, -0.06, 0.19, 0, 0, -0.95));
  g.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.035, 10), sm(0xffd23f, { roughness: 0.45 }), 0.30, -0.015, 0.19, 0, 0, -0.95));
  g.add(mesh(new THREE.ConeGeometry(0.052, 0.10, 10), sm(0x171b24), 0.39, -0.105, 0.19, 0, 0, -0.95));
}

function buildSilla(g) {
  const plastic = sm(0xf47a2a, { roughness: 0.34, metalness: 0.04 });
  const plasticDark = sm(0xc75112, { roughness: 0.45 });
  const black = sm(0x232630, { roughness: 0.7 });
  // asiento curvado con labio
  g.add(mesh(roundedBoxGeo(0.48, 0.065, 0.46, 0.07, 0.025), plastic, 0, 0.09, 0.0));
  g.add(mesh(roundedBoxGeo(0.50, 0.035, 0.48, 0.075, 0.016), plasticDark, 0, 0.055, 0.0));
  for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), plasticDark, 0, 0.06, sz * 0.215, 0, 0, Math.PI / 2));
  }
  // respaldo con calados
  const backShape = roundedRectShape(0.46, 0.46, 0.07);
  for (const x of [-0.11, 0.11]) {
    const hole = new THREE.Path();
    hole.absarc(x, 0.02, 0.045, 0, TAU, true);
    backShape.holes.push(hole);
  }
  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.035, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.018, bevelThickness: 0.018, curveSegments: 8,
  });
  backGeo.translate(0, 0, -0.0175);
  const back = mesh(backGeo, plastic, 0, 0.39, -0.205, -0.12, 0, 0);
  g.add(back);
  // soportes del respaldo
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.24, 8), plasticDark, sx * 0.19, 0.17, -0.20, -0.12, 0, 0));
  }
  // patas con leve apertura
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.43, 10), plastic, sx * 0.185, -0.135, sz * 0.185, sx * 0.07, 0, -sz * 0.07);
      g.add(leg);
      g.add(mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.035, 10), black, sx * 0.20, -0.345, sz * 0.20));
    }
  }
  // travesaños
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.40, 8), plasticDark, 0, -0.24, 0.185, 0, 0, Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.40, 8), plasticDark, 0, -0.24, -0.185, 0, 0, Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), plasticDark, -0.185, -0.24, 0, Math.PI / 2, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), plasticDark, 0.185, -0.24, 0, Math.PI / 2, 0, 0));
}

function buildCasco(g) {
  const green = sm(0x8fdc57, { roughness: 0.34, metalness: 0.06 });
  const greenDark = sm(0x5d9c3d, { roughness: 0.45 });
  const yellow = sm(0xffd23f, { roughness: 0.4 });
  const black = sm(0x1c2027, { roughness: 0.72 });
  const shell = mesh(new THREE.SphereGeometry(0.27, 28, 16, 0, TAU, 0, Math.PI * 0.56), green, 0, 0.07, 0);
  shell.scale.set(1, 0.88, 1.04);
  g.add(shell);
  // ala
  g.add(mesh(lathe([[0.24, 0.085], [0.32, 0.065], [0.36, 0.035], [0.36, 0.012], [0.27, 0.03]], 28), greenDark, 0, 0.01, 0));
  // visera frontal
  const visor = mesh(roundedBoxGeo(0.36, 0.045, 0.20, 0.12, 0.018), greenDark, 0, 0.055, 0.26, 0.08, 0, 0);
  g.add(visor);
  // nervios del casco
  for (const sx of [-1, 1]) {
    const rib = curve3([[0, 0.345, -0.16], [0, 0.30, 0.07], [0, 0.17, 0.22], [0, 0.08, 0.27]]);
    // costillas laterales curvas
    for (const side of [-1, 1]) {
      const sideRib = curve3([
        [sx * 0.14, 0.31, -0.06], [sx * 0.20, 0.25, 0.02],
        [sx * 0.23, 0.17, 0.10], [sx * 0.25, 0.09, 0.17],
      ]);
      g.add(mesh(new THREE.TubeGeometry(sideRib, 12, 0.017, 6, false), greenDark));
    }
    break;
  }
  // franja central amarilla
  const stripe = curve3([[0, 0.345, -0.18], [0, 0.36, -0.05], [0, 0.35, 0.10], [0, 0.27, 0.20], [0, 0.16, 0.25]]);
  g.add(mesh(new THREE.TubeGeometry(stripe, 18, 0.026, 8, false), yellow));
  // banda interna y correa
  g.add(mesh(new THREE.TorusGeometry(0.235, 0.016, 6, 28), black, 0, 0.075, 0, Math.PI / 2));
  const strap = curve3([[-0.21, 0.02, -0.02], [-0.15, -0.16, 0.09], [0, -0.20, 0.13], [0.15, -0.16, 0.09], [0.21, 0.02, -0.02]]);
  g.add(mesh(new THREE.TubeGeometry(strap, 20, 0.012, 6, false), black));
  // calcomanía frontal
  const decalMat = new THREE.MeshBasicMaterial({
    map: helmetDecalTexture(), transparent: true, side: THREE.DoubleSide,
  });
  decalMat.forceSinglePass = true;
  const decal = noShadowMesh(new THREE.CircleGeometry(0.062, 18), decalMat, 0, 0.17, 0.262, -0.12, 0, 0);
  g.add(decal);
  // remaches
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.018, 8, 6), yellow, sx * 0.24, 0.11, 0.12));
  }
}

function pavoTexture() {
  return tex('item-pavo', 128, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#e7a24d');
    g.addColorStop(0.45, '#c77a2e');
    g.addColorStop(1, '#8a4a1a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(${rand(120, 230) | 0},${rand(60, 140) | 0},20,${rand(0.08, 0.26)})`;
      ctx.beginPath();
      ctx.ellipse(rand(0, w), rand(0, h), rand(2, 9), rand(1, 4), rand(0, 3), 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(255,225,150,${rand(0.08, 0.2)})`;
      ctx.beginPath();
      ctx.arc(rand(0, w), rand(0, h), rand(1, 3), 0, TAU);
      ctx.fill();
    }
  });
}

function buildPavo(g) {
  const meatMat = sm(0xffffff, { roughness: 0.48, map: pavoTexture() });
  const bone = sm(0xf2ead8, { roughness: 0.38 });
  const white = sm(0xf7f4ec, { roughness: 0.62 });
  const red = sm(0xd9362b, { roughness: 0.55 });
  // muslo bulboso
  const meat = mesh(new THREE.SphereGeometry(0.26, 18, 14), meatMat, 0, 0.17, 0);
  meat.scale.set(0.95, 1.18, 0.88);
  g.add(meat);
  const lump = mesh(new THREE.SphereGeometry(0.17, 14, 10), meatMat, 0.075, 0.33, 0.015);
  lump.scale.set(0.92, 0.86, 0.9);
  g.add(lump);
  // hueso
  g.add(mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.4, 10), bone, 0, -0.25, 0));
  g.add(mesh(new THREE.SphereGeometry(0.085, 10, 8), bone, -0.045, -0.46, 0));
  g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), bone, 0.055, -0.46, 0.02));
  // papelito de la presa
  g.add(mesh(new THREE.CylinderGeometry(0.105, 0.135, 0.12, 12, 1, true), white, 0, -0.16, 0));
  g.add(mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 16), red, 0, -0.12, 0, Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(0.125, 0.016, 6, 16), red, 0, -0.2, 0, Math.PI / 2));
}

function buildPalo(g) {
  const woodMat = sm(0xffffff, { roughness: 0.68, map: woodTexture() });
  const tape = sm(0xe8e4d8, { roughness: 0.75 });
  const blue = sm(0x2f6df6, { roughness: 0.45 });
  const stick = mesh(lathe([
    [0.001, -0.62], [0.045, -0.60], [0.055, -0.56], [0.036, -0.48],
    [0.036, -0.20], [0.042, 0.10], [0.052, 0.38], [0.060, 0.52],
    [0.048, 0.59], [0.001, 0.61],
  ], 16), woodMat);
  g.add(stick);
  for (const y of [-0.34, -0.27, 0.30]) {
    g.add(mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.045, 12), tape, 0, y, 0));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.028, 16), blue, 0, 0.44, 0));
  g.add(mesh(new THREE.SphereGeometry(0.062, 12, 8), sm(0x6b4627, { roughness: 0.7 }), 0, -0.60, 0));
}

function buildBolillo(g) {
  const woodMat = sm(0xffffff, { roughness: 0.58, map: woodTexture() });
  const dark = sm(0x22262e, { roughness: 0.82 });
  const blue = sm(0x2f6df6, { roughness: 0.4 });
  const metal = sm(0xbfc7d4, { roughness: 0.3, metalness: 0.85 });
  const baton = mesh(lathe([
    [0.001, -0.54], [0.05, -0.53], [0.058, -0.49], [0.05, -0.44],
    [0.054, -0.26], [0.048, 0.0], [0.052, 0.28], [0.048, 0.47],
    [0.038, 0.52], [0.001, 0.54],
  ], 16), woodMat);
  g.add(baton);
  // empuñadura con anillos
  for (let i = 0; i < 5; i++) {
    g.add(mesh(new THREE.TorusGeometry(0.052, 0.01, 6, 16), dark, 0, -0.40 + i * 0.075, 0, Math.PI / 2));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.24, 14), dark, 0, -0.29, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.036, 14), blue, 0, 0.27, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.028, 14), metal, 0, 0.30, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.052, 0.035, 14), dark, 0, -0.49, 0));
  // correa
  const strap = curve3([[0.04, -0.52, 0], [0.15, -0.55, 0.03], [0.16, -0.68, 0], [0.04, -0.61, -0.03], [0.04, -0.52, 0]]);
  g.add(mesh(new THREE.TubeGeometry(strap, 18, 0.011, 6, false), dark));
  g.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), metal, 0.055, -0.53, 0));
}

function buildPepino(g) {
  const greenMat = sm(0xffffff, { roughness: 0.44, map: cucumberTexture() });
  const darkGreen = sm(0x205d2c, { roughness: 0.55 });
  const lightGreen = sm(0x8ad168, { roughness: 0.5 });
  const curve = curve3([
    [-0.50, 0.0, 0.0], [-0.28, 0.015, 0.045], [-0.02, 0.02, 0.01],
    [0.24, 0.01, -0.04], [0.48, 0.0, 0.0],
  ]);
  const radius = (t) => 0.085 + 0.07 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const bodyGeo = taperedTube(curve, radius, 32, 12);
  const body = mesh(bodyGeo, greenMat);
  g.add(body);
  // puntas redondeadas
  for (const [t, r] of [[0, 0.088], [1, 0.088]]) {
    const p = curve.getPointAt(t);
    g.add(mesh(new THREE.SphereGeometry(r, 14, 10), greenMat, p.x, p.y, p.z));
  }
  // verrugas y estrías
  const frames = curve.computeFrenetFrames(32, false);
  for (let i = 3; i < 30; i++) {
    if (i % 2 === 0) continue;
    const t = i / 32;
    const p = curve.getPointAt(t);
    const r = radius(t);
    const v = i * 2.35;
    const N = frames.normals[i], B = frames.binormals[i];
    const nx = Math.cos(v) * N.x + Math.sin(v) * B.x;
    const ny = Math.cos(v) * N.y + Math.sin(v) * B.y;
    const nz = Math.cos(v) * N.z + Math.sin(v) * B.z;
    g.add(mesh(new THREE.SphereGeometry(0.018, 6, 5), darkGreen,
      p.x + nx * (r + 0.006), p.y + ny * (r + 0.006), p.z + nz * (r + 0.006)));
  }
  for (let k = 0; k < 4; k++) {
    const v = k * Math.PI / 2 + 0.4;
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = 0.1 + i / 14 * 0.8;
      const p = curve.getPointAt(t);
      const r = radius(t) + 0.003;
      const idx = Math.min(frames.normals.length - 1, Math.round(t * 32));
      const N = frames.normals[idx], B = frames.binormals[idx];
      pts.push([
        p.x + (Math.cos(v) * N.x + Math.sin(v) * B.x) * r,
        p.y + (Math.cos(v) * N.y + Math.sin(v) * B.y) * r,
        p.z + (Math.cos(v) * N.z + Math.sin(v) * B.z) * r,
      ]);
    }
    g.add(mesh(new THREE.TubeGeometry(curve3(pts), 24, 0.007, 4, false), lightGreen));
  }
  // rabito y flor
  const stem = curve3([[0.47, 0, -0.01], [0.55, 0.02, -0.02], [0.60, 0.10, -0.03], [0.58, 0.17, -0.02]]);
  g.add(mesh(new THREE.TubeGeometry(stem, 14, 0.024, 8, false), darkGreen));
  g.add(mesh(new THREE.CylinderGeometry(0.034, 0.05, 0.06, 10), darkGreen, 0.47, 0.01, -0.01, 0, 0, -1.2));
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    g.add(mesh(new THREE.SphereGeometry(0.034, 6, 5), sm(0xffdf3b, { roughness: 0.5, emissive: 0x8a5a00, emissiveIntensity: 0.3 }),
      0.60 + Math.cos(a) * 0.04, 0.14 + Math.sin(a) * 0.04, -0.02, 0, 0, 0));
  }
}

function buildMortadela(g) {
  const meatMat = sm(0xffffff, { roughness: 0.48, map: mortadelaTexture() });
  const casing = sm(0xf2d4c4, { roughness: 0.55 });
  const labelMat = sm(0xffffff, { roughness: 0.55, map: mortadelaLabelTexture() });
  const body = mesh(lathe([
    [0.001, -0.35], [0.035, -0.34], [0.065, -0.31], [0.095, -0.27],
    [0.125, -0.19], [0.14, -0.07], [0.142, 0.02], [0.135, 0.14],
    [0.11, 0.25], [0.07, 0.31], [0.035, 0.34], [0.001, 0.35],
  ], 22), meatMat, 0, 0, 0, 0, 0, Math.PI / 2);
  g.add(body);
  g.add(mesh(new THREE.CylinderGeometry(0.143, 0.143, 0.16, 24, 1, true), labelMat, 0.01, 0, 0, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) {
    const x = sx * 0.335;
    g.add(mesh(new THREE.ConeGeometry(0.075, 0.08, 10), casing, x, 0, 0, 0, 0, sx * -Math.PI / 2));
    g.add(mesh(new THREE.TorusGeometry(0.046, 0.014, 6, 12), casing, sx * 0.30, 0, 0, 0, Math.PI / 2, 0));
    const stringCurve = curve3([
      [sx * 0.385, 0.0, 0.02], [sx * 0.40, 0.07, 0.04], [sx * 0.41, 0.12, 0.0],
      [sx * 0.39, 0.06, -0.05], [sx * 0.385, 0.0, -0.02],
    ]);
    g.add(mesh(new THREE.TubeGeometry(stringCurve, 10, 0.008, 5, false), sm(0xe8dfc9, { roughness: 0.8 })));
  }
  for (let i = 0; i < 4; i++) {
    g.add(mesh(new THREE.SphereGeometry(0.018, 6, 5), sm(0xffe7dd, { roughness: 0.5 }),
      -0.18 + i * 0.11, 0.115, 0.06 - (i % 2) * 0.12));
  }
}

function buildTaser(g) {
  const yellow = sm(0xffd62e, { roughness: 0.42, metalness: 0.08 });
  const dark = sm(0x22262f, { roughness: 0.72 });
  const steel = sm(0xc4cedb, { roughness: 0.25, metalness: 0.9 });
  const red = sm(0xe32d2d, { roughness: 0.45, emissive: 0x7a0b0b, emissiveIntensity: 0.4 });
  const body = mesh(roundedBoxGeo(0.17, 0.30, 0.095, 0.035, 0.02), yellow, 0, 0.05, 0);
  g.add(body);
  g.add(mesh(roundedBoxGeo(0.115, 0.21, 0.10, 0.035, 0.018), dark, 0, -0.19, 0.035, 0.24, 0, 0));
  g.add(mesh(new THREE.BoxGeometry(0.15, 0.028, 0.105), sm(0x161a20), 0, -0.085, 0.02));
  g.add(mesh(new THREE.BoxGeometry(0.035, 0.065, 0.028), red, 0, -0.06, 0.085, 0.15, 0, 0));
  g.add(mesh(new THREE.SphereGeometry(0.022, 8, 6), sm(0x38e8ff, { emissive: 0x38e8ff, emissiveIntensity: 2.5 }), 0.052, 0.15, 0.04));
  g.add(mesh(new THREE.BoxGeometry(0.09, 0.16, 0.01), new THREE.MeshBasicMaterial({ map: taserPanelTexture() }), 0, 0.05, 0.0505));
  // electrodos con bobinas
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.17, 8), steel, sx * 0.05, 0.27, 0));
    for (const y of [0.22, 0.25, 0.28]) {
      g.add(mesh(new THREE.TorusGeometry(0.025, 0.008, 5, 10), dark, sx * 0.05, y, 0, Math.PI / 2));
    }
    g.add(mesh(new THREE.ConeGeometry(0.026, 0.06, 6), steel, sx * 0.062, 0.37, 0, 0, 0, -sx * 0.2));
  }
  const spark = mesh(new THREE.SphereGeometry(0.055, 10, 8), sm(0xbff4ff, { roughness: 0.2, emissive: 0x38e8ff, emissiveIntensity: 3.5 }), 0, 0.37, 0);
  spark.castShadow = false;
  g.add(spark);
  g.userData.spark = spark;
  // correa de muñeca
  const strap = curve3([[-0.05, -0.29, 0], [-0.11, -0.36, 0.02], [-0.02, -0.41, -0.02], [0.04, -0.30, 0]]);
  g.add(mesh(new THREE.TubeGeometry(strap, 12, 0.012, 6, false), dark));
}

function buildChancla(g) {
  const soleMat = sm(0x2d9fc2, { roughness: 0.62 });
  const soleTopMat = sm(0x3cc4e8, { roughness: 0.55 });
  const strapMat = sm(0xffd23f, { roughness: 0.46 });
  const strapDark = sm(0xe6a900, { roughness: 0.55 });
  // silueta de la suela (largo en X, ancho en Z al rotar)
  const outline = new THREE.Shape();
  outline.moveTo(-0.23, 0.065);
  outline.bezierCurveTo(-0.25, 0.09, -0.19, 0.115, -0.10, 0.108);
  outline.bezierCurveTo(-0.01, 0.10, 0.06, 0.112, 0.12, 0.112);
  outline.bezierCurveTo(0.20, 0.112, 0.245, 0.075, 0.24, 0.02);
  outline.bezierCurveTo(0.24, -0.04, 0.20, -0.10, 0.10, -0.108);
  outline.bezierCurveTo(0.0, -0.115, -0.10, -0.098, -0.16, -0.095);
  outline.bezierCurveTo(-0.22, -0.09, -0.25, -0.03, -0.23, 0.065);
  const geoOut = new THREE.ExtrudeGeometry(outline, {
    depth: 0.028, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 8,
  });
  geoOut.translate(0, 0, -0.014);
  const sole = mesh(geoOut, soleMat, 0, 0.022, 0, -Math.PI / 2, 0, 0);
  g.add(sole);
  const outline2 = outline.clone();
  const geoTop = new THREE.ExtrudeGeometry(outline2, {
    depth: 0.012, bevelEnabled: false, steps: 1, curveSegments: 8,
  });
  geoTop.translate(0, 0, -0.006);
  const top = mesh(geoTop, soleTopMat, 0, 0.056, 0, -Math.PI / 2, 0, 0);
  top.scale.set(0.96, 0.9, 1);
  g.add(top);
  // tiras en Y
  const center = [0.115, 0.078, 0.0];
  const leftEdge = [0.015, 0.083, 0.095];
  const rightEdge = [0.015, 0.083, -0.095];
  for (const [edge, side] of [[leftEdge, 1], [rightEdge, -1]]) {
    const c = curve3([center, [0.07, 0.105, side * 0.04], [0.03, 0.10, side * 0.075], edge]);
    g.add(mesh(new THREE.TubeGeometry(c, 14, 0.018, 8, false), strapMat));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.035, 10), strapDark, center[0], 0.078, 0));
  g.add(mesh(new THREE.TorusGeometry(0.025, 0.008, 5, 12), strapMat, center[0], 0.086, 0, Math.PI / 2));
  // dibujo en la plantilla
  for (let i = 0; i < 4; i++) {
    g.add(mesh(new THREE.TorusGeometry(0.035, 0.006, 4, 10, Math.PI * 1.2), soleMat,
      -0.14 + i * 0.075, 0.073, 0, -Math.PI / 2, 0, i * 0.7));
  }
}

function buildLadrillo(g) {
  const brickMat = sm(0xb64028, { roughness: 0.9 });
  const brickLight = sm(0xd4775d, { roughness: 0.88 });
  const brickDark = sm(0x7d2818, { roughness: 0.95 });
  const shape = roundedRectShape(0.44, 0.22, 0.03);
  for (const x of [-0.14, 0, 0.14]) {
    const h = new THREE.Path();
    h.absarc(x, 0, 0.044, 0, TAU, true);
    shape.holes.push(h);
  }
  const depth = 0.16;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.016, bevelThickness: 0.016, curveSegments: 8,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  const brick = mesh(geo, brickMat);
  g.add(brick);
  // interior de los agujeros más oscuro
  for (const x of [-0.14, 0, 0.14]) {
    g.add(mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.162, 14), brickDark, x, 0, 0, Math.PI / 2, 0, 0));
  }
  // costra y marcas
  for (let i = 0; i < 9; i++) {
    const x = rand(-0.17, 0.17), y = rand(-0.085, 0.085);
    if (Math.abs(x) < 0.04 || Math.abs(Math.abs(x) - 0.14) < 0.04) continue;
    g.add(noShadowMesh(new THREE.CircleGeometry(rand(0.008, 0.016), 6), brickLight, x, y, 0.0835, 0, 0, 0));
    g.add(noShadowMesh(new THREE.CircleGeometry(rand(0.008, 0.016), 6), brickLight, x, y, -0.0835, 0, Math.PI, 0));
  }
  g.add(mesh(new THREE.BoxGeometry(0.075, 0.02, 0.17), brickLight, -0.165, 0.108, 0));
}

function buildPescado(g) {
  const fishMat = sm(0xffffff, { roughness: 0.3, metalness: 0.32, map: fishTexture() });
  const finMat = sm(0x2f789a, { roughness: 0.45, metalness: 0.2 });
  const belly = sm(0xe3edf0, { roughness: 0.35, metalness: 0.15 });
  const dark = sm(0x111820, { roughness: 0.35 });
  const body = mesh(lathe([
    [0.001, -0.37], [0.028, -0.35], [0.055, -0.30], [0.10, -0.22],
    [0.145, -0.10], [0.16, 0.02], [0.15, 0.13], [0.115, 0.23],
    [0.075, 0.30], [0.032, 0.35], [0.001, 0.37],
  ], 22), fishMat, 0, 0, 0, 0, 0, -Math.PI / 2);
  body.scale.set(1, 0.95, 0.62);
  g.add(body);
  // cola
  const tail = shapeGeo([[-0.31, 0.0], [-0.49, 0.17], [-0.43, 0.02], [-0.49, -0.17], [-0.31, 0.0]], 0.028, 0.006);
  const tailMesh = mesh(tail, finMat, 0, 0, 0);
  g.add(tailMesh);
  // aleta dorsal
  const dorsal = shapeGeo([[0.08, 0.14], [0.02, 0.28], [-0.10, 0.14]], 0.022, 0.005);
  g.add(mesh(dorsal, finMat, 0, 0, 0));
  // aletas laterales
  for (const sz of [-1, 1]) {
    const fin = shapeGeo([[0.12, 0.02], [0.02, 0.06], [0.08, -0.04]], 0.02, 0.005);
    g.add(mesh(fin, finMat, 0, 0.0, sz * 0.085, sz > 0 ? 0.15 : -0.15, sz * 0.4, 0));
    g.add(mesh(new THREE.SphereGeometry(0.038, 12, 8), sm(0xf5f7f8, { roughness: 0.3 }), 0.25, 0.065, sz * 0.075));
    g.add(mesh(new THREE.SphereGeometry(0.023, 10, 8), dark, 0.263, 0.065, sz * 0.094));
    g.add(mesh(new THREE.SphereGeometry(0.007, 6, 5), sm(0xffffff, { roughness: 0.2 }), 0.273, 0.076, sz * 0.11));
  }
  // boca y agallas
  g.add(mesh(new THREE.SphereGeometry(0.022, 8, 6), dark, 0.365, -0.025, 0));
  for (const sz of [-1, 1]) {
    const gill = mesh(new THREE.TorusGeometry(0.085, 0.008, 5, 12, Math.PI * 0.9), dark, 0.17, 0.0, sz * 0.07, Math.PI / 2, 0, sz > 0 ? 0.55 : -0.55 + Math.PI);
    gill.scale.set(0.8, 1.15, 1);
    g.add(gill);
  }
  // vientre claro
  const bellyShape = new THREE.SphereGeometry(0.125, 16, 10);
  const bellyMesh = mesh(bellyShape, belly, 0.02, -0.055, 0);
  bellyMesh.scale.set(2.2, 0.42, 0.48);
  g.add(bellyMesh);
}

function buildSarten(g) {
  const iron = sm(0x2c3038, { roughness: 0.42, metalness: 0.72 });
  const ironDark = sm(0x1c2026, { roughness: 0.55, metalness: 0.6 });
  const ironIn = sm(0x454b54, { roughness: 0.36, metalness: 0.55 });
  const steel = sm(0x8d97a6, { roughness: 0.28, metalness: 0.85 });
  const pan = mesh(lathe([
    [0.001, -0.045], [0.22, -0.045], [0.27, -0.032], [0.30, 0.0],
    [0.31, 0.055], [0.295, 0.075], [0.275, 0.058], [0.265, 0.02],
    [0.22, -0.012], [0.001, -0.012],
  ], 32), iron);
  g.add(pan);
  g.add(mesh(new THREE.CircleGeometry(0.255, 32), ironIn, 0, -0.010, 0, -Math.PI / 2, 0, 0));
  // mango con agujero
  const handleShape = roundedRectShape(0.42, 0.105, 0.045);
  const hole = new THREE.Path();
  hole.absarc(0.155, 0, 0.028, 0, TAU, true);
  handleShape.holes.push(hole);
  const handleGeo = new THREE.ExtrudeGeometry(handleShape, {
    depth: 0.05, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.016, bevelThickness: 0.016, curveSegments: 8,
  });
  handleGeo.translate(0, 0, -0.025);
  const handle = mesh(handleGeo, ironDark, 0.47, 0.025, 0, 0, 0, -0.08);
  g.add(handle);
  // remaches
  for (const x of [0.30, 0.34]) {
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 10), steel, x, 0.032, 0));
  }
  // huevo frito
  const whiteShape = new THREE.Shape();
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU;
    const r = 0.125 + Math.sin(a * 5 + 0.4) * 0.028;
    const x = Math.cos(a) * r + 0.0;
    const y = Math.sin(a) * r * 0.85;
    i === 0 ? whiteShape.moveTo(x, y) : whiteShape.lineTo(x, y);
  }
  const whiteGeo = new THREE.ExtrudeGeometry(whiteShape, {
    depth: 0.022, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.012, bevelThickness: 0.01, curveSegments: 8,
  });
  whiteGeo.translate(0, 0, -0.011);
  const eggWhite = mesh(whiteGeo, sm(0xf7f4e8, { roughness: 0.42 }), -0.02, 0.006, 0.015, -Math.PI / 2, 0, 0.15);
  g.add(eggWhite);
  const yolk = mesh(new THREE.SphereGeometry(0.062, 16, 10), sm(0xffb000, { roughness: 0.28, emissive: 0x6a3c00, emissiveIntensity: 0.25 }), -0.01, 0.034, 0.015);
  yolk.scale.set(1, 0.55, 1);
  g.add(yolk);
  g.add(noShadowMesh(new THREE.SphereGeometry(0.017, 8, 6), sm(0xfff4c2, { roughness: 0.25 }), 0.015, 0.062, 0.01));
}

function buildManguera(g) {
  const hoseMat = sm(0xffffff, { roughness: 0.64, map: hoseTexture() });
  const hoseDark = sm(0x1f7a4d, { roughness: 0.68 });
  const brass = sm(0xd7aa45, { roughness: 0.28, metalness: 0.86 });
  const dark = sm(0x222832, { roughness: 0.62, metalness: 0.25 });
  const yellow = sm(0xffd23f, { roughness: 0.45 });
  const red = sm(0xe23a2f, { roughness: 0.45 });
  // espiral de manguera en el piso
  const pts = [];
  const turns = 2.55;
  for (let i = 0; i <= 70; i++) {
    const t = i / 70;
    const a = t * TAU * turns + 0.6;
    const r = 0.21 - t * 0.055;
    pts.push([Math.cos(a) * r, -0.10 + t * 0.115 + Math.sin(a * 2) * 0.012, Math.sin(a) * r]);
  }
  const coilCurve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const coilGeo = new THREE.TubeGeometry(coilCurve, 110, 0.033, 9, false);
  const coil = mesh(coilGeo, hoseMat);
  g.add(coil);
  // extremo inicial con acople
  const p0 = coilCurve.getPointAt(0);
  const t0 = coilCurve.getTangentAt(0);
  const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), t0);
  const plug = mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 12), brass, p0.x, p0.y, p0.z);
  plug.quaternion.copy(q0);
  g.add(plug);
  const p1 = coilCurve.getPointAt(1);
  const t1 = coilCurve.getTangentAt(1);
  const q1 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), t1);
  const noz = new THREE.Group();
  noz.position.copy(p1);
  noz.quaternion.copy(q1);
  // el tubo local apunta en +Y
  noz.add(mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 12), brass, 0, 0.05, 0));
  noz.add(mesh(new THREE.CylinderGeometry(0.038, 0.05, 0.18, 12), dark, 0, 0.16, 0));
  noz.add(mesh(new THREE.ConeGeometry(0.075, 0.14, 12), yellow, 0, 0.31, 0));
  noz.add(mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.025, 12), red, 0, 0.255, 0));
  noz.add(mesh(new THREE.TorusGeometry(0.026, 0.01, 5, 12), dark, 0.05, 0.100, 0, Math.PI / 2));
  noz.add(mesh(new THREE.BoxGeometry(0.035, 0.09, 0.022), red, 0.065, 0.16, 0, 0, 0, -0.35));
  g.add(noz);
  // una segunda vuelta interna más fina
  const inner = curve3([[-0.05, -0.075, 0.04], [0.08, -0.065, -0.06], [0.11, -0.06, 0.05], [-0.02, -0.05, 0.09]]);
  g.add(mesh(new THREE.TubeGeometry(inner, 24, 0.028, 8, false), hoseDark));
}

function buildRastrillo(g) {
  const woodMat = sm(0xffffff, { roughness: 0.68, map: woodTexture() });
  const steel = sm(0x9aa5b4, { roughness: 0.32, metalness: 0.85 });
  const steelDark = sm(0x626d7c, { roughness: 0.42, metalness: 0.75 });
  const yellow = sm(0xffd23f, { roughness: 0.55 });
  const handle = mesh(lathe([
    [0.001, -0.44], [0.038, -0.43], [0.042, -0.34], [0.038, 0.05],
    [0.036, 0.55], [0.045, 0.68], [0.045, 0.78], [0.001, 0.80],
  ], 14), woodMat);
  g.add(handle);
  g.add(mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.12, 12), yellow, 0, 0.67, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.10, 12), steelDark, 0, -0.40, 0));
  // cabezal curvo en abanico
  const barCurve = curve3([[-0.31, -0.42, 0.12], [-0.20, -0.45, 0.04], [0, -0.46, 0.0], [0.20, -0.45, 0.04], [0.31, -0.42, 0.12]]);
  g.add(mesh(new THREE.TubeGeometry(barCurve, 22, 0.028, 8, false), steel));
  // horquilla central
  g.add(mesh(roundedBoxGeo(0.12, 0.10, 0.11, 0.025, 0.014), steelDark, 0, -0.43, 0));
  g.add(mesh(new THREE.SphereGeometry(0.024, 8, 6), steel, 0, -0.43, 0.061));
  // dientes en abanico
  const tines = 9;
  for (let i = 0; i < tines; i++) {
    const t = i / (tines - 1);
    const x = -0.30 + t * 0.60;
    const curveZ = 0.12 * Math.pow(Math.abs(t * 2 - 1), 1.6);
    const z = curveZ;
    const len = 0.19 + 0.05 * Math.sin(t * Math.PI);
    const tineCurve = curve3([
      [x, -0.455, z], [x * 1.04, -0.50, z * 1.12], [x * 1.08, -0.46 - len, z * 1.24],
    ]);
    g.add(mesh(new THREE.TubeGeometry(tineCurve, 8, 0.014, 6, false), steel));
    g.add(mesh(new THREE.ConeGeometry(0.018, 0.055, 6), steelDark, x * 1.10, -0.46 - len - 0.02, z * 1.28, 0.1, 0, Math.PI));
  }
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.022, 8, 6), steelDark, sx * 0.16, -0.45, 0.035));
  }
}

function buildGlobo(g) {
  const water = sm(0x2fa8e0, { roughness: 0.16, metalness: 0.04, transparent: true, opacity: 0.86 });
  const waterDark = sm(0x14618f, { roughness: 0.28, transparent: true, opacity: 0.8 });
  const knot = sm(0xf2d36b, { roughness: 0.55 });
  const shine = sm(0xffffff, { roughness: 0.08, transparent: true, opacity: 0.45 });
  const body = mesh(new THREE.SphereGeometry(0.27, 22, 16), water, 0, 0.02, 0);
  body.scale.set(1, 1.12, 1);
  g.add(body);
  // agua interior / sombra
  const inner = mesh(new THREE.SphereGeometry(0.21, 16, 12), waterDark, 0, -0.01, 0);
  inner.scale.set(1, 1.08, 1);
  g.add(inner);
  // brillo
  g.add(noShadowMesh(new THREE.SphereGeometry(0.065, 10, 8), shine, -0.11, 0.13, 0.15));
  g.add(noShadowMesh(new THREE.SphereGeometry(0.03, 8, 6), shine, -0.18, 0.02, 0.19));
  // nudo
  g.add(mesh(new THREE.ConeGeometry(0.06, 0.11, 10), knot, 0, 0.32, 0));
  g.add(mesh(new THREE.TorusGeometry(0.038, 0.014, 7, 12), knot, 0, 0.385, 0, Math.PI / 2));
  // colita de goma
  const tail = curve3([[0, 0.38, 0], [0.03, 0.45, 0.02], [-0.02, 0.5, 0.01]]);
  g.add(mesh(new THREE.TubeGeometry(tail, 8, 0.014, 6, false), knot));
}

function buildBocina(g) {
  const yellow = sm(0xffd23f, { roughness: 0.42, metalness: 0.08 });
  const orange = sm(0xff7a1a, { roughness: 0.46, metalness: 0.06 });
  const dark = sm(0x252b35, { roughness: 0.58, metalness: 0.22 });
  const steel = sm(0xb9c3d1, { roughness: 0.3, metalness: 0.6 });
  const shine = sm(0xd8e0ec, { roughness: 0.2, metalness: 0.75 });
  // cuerpo / tanque de aire comprimido
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.30, 18), yellow, 0, -0.22, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.035, 18), orange, 0, -0.375, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 18), dark, 0, -0.055, 0));
  g.add(mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 22), orange, 0, -0.25, 0, Math.PI / 2));
  // cuello y bocina abierta
  g.add(mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 14), steel, 0, 0.0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.21, 0.066, 0.27, 22, 1, true), sm(0xffd23f, { roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide }), 0, 0.19, 0));
  g.add(mesh(new THREE.TorusGeometry(0.21, 0.022, 8, 26), orange, 0, 0.325, 0, Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(0.19, 0.012, 6, 24), shine, 0, 0.33, 0, Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(0.12, 0.014, 6, 20), orange, 0, 0.085, 0, Math.PI / 2));
  // gatillo y manija
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.16, 0.055), dark, 0.145, -0.15, 0, 0, 0, -0.35));
  g.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 10), orange, 0.085, -0.08, 0, 0, 0, Math.PI / 2));
  g.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), orange, 0.035, -0.095, 0));
  // correa/argolla
  g.add(mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), dark, -0.13, -0.21, 0, Math.PI / 2, 0, Math.PI / 2));
}

function buildBanana(g) {
  const yellow = sm(0xffd84a, { roughness: 0.55 });
  const yellowDark = sm(0xd9a91e, { roughness: 0.62 });
  const brown = sm(0x6b4a1c, { roughness: 0.78 });
  const core = noShadowMesh(new THREE.SphereGeometry(0.11, 12, 8), yellowDark, 0, 0.05, 0);
  core.scale.set(1, 0.62, 1);
  g.add(core);
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + 0.3;
    const ca = Math.cos(a), sa = Math.sin(a);
    const curve = curve3([
      [ca * 0.04, 0.07, sa * 0.04],
      [ca * 0.17, 0.11, sa * 0.17],
      [ca * 0.31, 0.085, sa * 0.31],
      [ca * 0.45, 0.025, sa * 0.45],
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 14, 0.055, 8, false), yellow));
    g.add(mesh(new THREE.CylinderGeometry(0.056, 0.036, 0.07, 8), yellowDark,
      ca * 0.43, 0.035, sa * 0.43, 0, -a, Math.PI / 2));
    g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), brown, ca * 0.47, 0.03, sa * 0.47));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.17, 8), brown, 0, 0.15, 0, 0.25, 0, 0.18));
}

function buildBomba(g) {
  const dark = sm(0x2b3038, { roughness: 0.45, metalness: 0.4 });
  const gray = sm(0x6b7280, { roughness: 0.4, metalness: 0.5 });
  const red = sm(0xd9362b, { roughness: 0.5 });
  const yellow = sm(0xffd23f, { roughness: 0.5 });
  const fuse = sm(0xd9b382, { roughness: 0.8 });
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.46, 20), dark, 0, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.055, 20), gray, 0, 0.2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.055, 20), gray, 0, -0.2, 0));
  g.add(mesh(new THREE.TorusGeometry(0.203, 0.016, 8, 24), red, 0, 0.06, 0, Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(0.203, 0.203, 0.1, 20, 1, true), yellow, 0, -0.02, 0));
  // tapa y mecha
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.08, 12), gray, 0, 0.265, 0));
  const fuseCurve = curve3([[0, 0.3, 0], [0.06, 0.39, 0.02], [0.13, 0.44, 0.04], [0.17, 0.51, 0.02]]);
  g.add(mesh(new THREE.TubeGeometry(fuseCurve, 12, 0.016, 6, false), fuse));
  const spark = noShadowMesh(new THREE.SphereGeometry(0.04, 8, 6), sm(0xff7a1a, { emissive: 0xffaa33, emissiveIntensity: 2 }), 0.18, 0.52, 0.02);
  g.add(spark);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    g.add(noShadowMesh(new THREE.SphereGeometry(0.02, 6, 5), sm(0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 2 }), 0.18 + Math.cos(a) * 0.06, 0.52 + Math.sin(a) * 0.05, 0.02));
  }
}

function buildCruceta(g) {
  const steel = sm(0xb8c2d0, { roughness: 0.28, metalness: 0.88 });
  const steelDark = sm(0x4d5663, { roughness: 0.4, metalness: 0.78 });
  const chrome = sm(0xe4ebf5, { roughness: 0.18, metalness: 0.92 });
  const accent = sm(0xffd23f, { roughness: 0.45, metalness: 0.25 });
  // cubo central y llave de cruz de 4 bocas
  g.add(mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.15, 16), steelDark, 0, 0.04, 0, Math.PI / 2, 0, 0));
  g.add(mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 20), accent, 0, 0.04, 0.078, 0, 0, 0));
  g.add(mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 20), accent, 0, 0.04, -0.078, 0, 0, 0));
  // barra vertical y horizontal (envión en X/Y, con espesor Z)
  g.add(mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.88, 14), steel, 0, 0.04, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.88, 14), steel, 0, 0.04, 0, 0, 0, Math.PI / 2));
  // bocas de 12 puntas en los 4 extremos
  const ends = [
    [0, 0.535, 0, 0, 0, 0],
    [0, -0.455, 0, 0, 0, 0],
    [0.535, 0.04, 0, 0, 0, Math.PI / 2],
    [-0.455, 0.04, 0, 0, 0, Math.PI / 2],
  ];
  for (const [x, y, z, rx, ry, rz] of ends) {
    g.add(mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.11, 14), steelDark, x, y, z, rx, ry, rz));
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.035, 12), chrome, x + (x > 0.2 ? 0.04 : x < -0.2 ? -0.04 : 0), y + (y > 0.3 ? 0.04 : y < -0.3 ? -0.04 : 0), z, rx, ry, rz));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.128, 12), sm(0x171b22, { roughness: 0.55, metalness: 0.5 }), x, y, z, rx, ry, rz));
  }
  // mango engomado en una punta y detalles de taller
  g.add(mesh(new THREE.TorusGeometry(0.05, 0.014, 7, 16), accent, 0, 0.31, 0));
  g.add(mesh(new THREE.BoxGeometry(0.025, 0.12, 0.024), sm(0x8f2b22, { roughness: 0.7 }), 0.012, -0.22, 0.044, 0, 0, 0.65));
}

// Libera solo las geometrías (los materiales/texturas se comparten en caché).
export function disposeItemModel(root) {
  if (!root) return;
  root.traverse((o) => {
    if (o.geometry && typeof o.geometry.dispose === 'function') o.geometry.dispose();
  });
}

// Fusiona las piezas del objeto por material (y sombra) en pocas mallas:
// cada pickup/objeto en mano/arma pasa de ~10-20 draws a 1-4 draws.
function mergeItemMeshes(root) {
  const groups = new Map();
  const meshes = [];
  const walk = (obj, parentMat) => {
    for (const ch of obj.children.slice()) {
      ch.updateMatrix();
      const mat = new THREE.Matrix4().multiplyMatrices(parentMat, ch.matrix);
      if (ch.isMesh && ch.geometry && !Array.isArray(ch.material)) {
        const key = ch.material.uuid + '|' + (ch.castShadow ? '1' : '0');
        let grp = groups.get(key);
        if (!grp) groups.set(key, grp = { material: ch.material, castShadow: ch.castShadow, entries: [] });
        grp.entries.push({ mesh: ch, matrix: mat });
        meshes.push(ch);
      }
      if (ch.children.length) walk(ch, mat);
    }
  };
  walk(root, new THREE.Matrix4());
  if (!meshes.length) return;
  const mergedMeshes = [];
  for (const grp of groups.values()) {
    const geos = [];
    for (const ent of grp.entries) {
      const src = ent.mesh.geometry;
      const geo = src.index ? src.toNonIndexed() : src.clone();
      geo.applyMatrix4(ent.matrix);
      for (const name of Object.keys(geo.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv') geo.deleteAttribute(name);
      }
      if (!geo.attributes.normal) geo.computeVertexNormals();
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      geo.morphAttributes = {};
      geos.push(geo);
    }
    let merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) merged = geos[0];
    if (geos.length > 1) {
      for (let i = 0; i < geos.length; i++) if (geos[i] !== merged) geos[i].dispose();
    }
    const mesh = new THREE.Mesh(merged, grp.material);
    mesh.castShadow = grp.castShadow;
    mesh.receiveShadow = false;
    mergedMeshes.push(mesh);
  }
  // Segunda pasada: piezas opacas sin textura se fusionan en 1-3 mallas con
  // color por vértice (metal/mate) y las luces emisivas en una malla unlit.
  const buckets = new Map();
  const finalMeshes = [];
  for (const m of mergedMeshes) {
    const mat = m.material;
    const geo = m.geometry;
    const canMerge = mat && mat.isMeshStandardMaterial && !mat.isMeshPhysicalMaterial &&
      !mat.map && !mat.transparent && mat.opacity === 1 && mat.alphaTest === 0 &&
      !mat.vertexColors && !mat.polygonOffset &&
      geo?.attributes?.position;
    if (!canMerge) { finalMeshes.push(m); continue; }
    const emissive = !!(mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.001);
    let b, key;
    if (emissive) {
      key = `emissive|${mat.side}`;
      b = buckets.get(key);
      if (!b) buckets.set(key, b = { basic: true, side: mat.side, flat: false, cast: false, list: [] });
    } else {
      const metal = (mat.metalness ?? 0) >= 0.45;
      key = `${metal ? 'metal' : 'matte'}|${mat.side}|${mat.flatShading ? 1 : 0}`;
      b = buckets.get(key);
      if (!b) buckets.set(key, b = { basic: false, r: metal ? 0.32 : 0.68, mt: metal ? 0.75 : 0.04, side: mat.side, flat: !!mat.flatShading, cast: false, list: [] });
    }
    b.cast = b.cast || !!m.castShadow;
    b.list.push(m);
  }
  for (const b of buckets.values()) {
    if (b.list.length < 2) { finalMeshes.push(...b.list); continue; }
    const geos = [];
    for (const m of b.list) {
      const src = m.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      const mtl = m.material;
      const c = mtl.color || new THREE.Color(0xffffff);
      if (b.basic) {
        const e = mtl.emissive || c;
        const ei = mtl.emissiveIntensity ?? 1;
        const r = Math.min(1.6, c.r * 0.22 + e.r * ei);
        const gg = Math.min(1.6, c.g * 0.22 + e.g * ei);
        const bb = Math.min(1.6, c.b * 0.22 + e.b * ei);
        for (let i = 0; i < n; i++) { col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = bb; }
      } else {
        for (let i = 0; i < n; i++) {
          col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.morphAttributes = {};
      geos.push(g);
    }
    const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (!merged) { for (const g of geos) g.dispose(); finalMeshes.push(...b.list); continue; }
    for (const g of geos) if (g !== merged) g.dispose();
    merged.computeBoundingSphere();
    const mat = b.basic
      ? new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff, side: b.side })
      : new THREE.MeshStandardMaterial({
          vertexColors: true, color: 0xffffff, roughness: b.r, metalness: b.mt,
          side: b.side, flatShading: b.flat,
        });
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = false;
    for (const m of b.list) m.geometry?.dispose?.();
    finalMeshes.push(mesh);
  }
  for (const ch of root.children.slice()) root.remove(ch);
  for (const m of finalMeshes) root.add(m);
}

export function makeItemModel(type, scale = 1) {
  const g = new THREE.Group();
  const builders = {
    martillo: buildMartillo,
    cadena: buildCadena,
    extintor: buildExtintor,
    silla: buildSilla,
    casco: buildCasco,
    palo: buildPalo,
    pavo: buildPavo,
    bolillo: buildBolillo,
    pepino: buildPepino,
    mortadela: buildMortadela,
    taser: buildTaser,
    chancla: buildChancla,
    ladrillo: buildLadrillo,
    pescado: buildPescado,
    sarten: buildSarten,
    manguera: buildManguera,
    rastrillo: buildRastrillo,
    globo: buildGlobo,
    bomba: buildBomba,
    bocina: buildBocina,
    banana: buildBanana,
    cruceta: buildCruceta,
  };
  const fn = builders[type];
  if (fn) fn(g);
  else {
    // Respaldo sencillo para tipos desconocidos
    const c = new THREE.Color(ITEMS[type]?.color || 0xffffff);
    g.add(mesh(roundedBoxGeo(0.32, 0.32, 0.32, 0.08, 0.03), sm(c.getHex(), { roughness: 0.5 }), 0, 0, 0));
  }
  mergeItemMeshes(g);
  g.scale.setScalar(scale);
  return g;
}
