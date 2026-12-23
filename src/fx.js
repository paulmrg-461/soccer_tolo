// ============================================================
//  Efectos: partículas, humo, relámpagos, ondas y estelas
// ============================================================
import * as THREE from 'three';
import { rand, TAU, clamp } from './utils.js';

const _tmpColor = new THREE.Color();
const _tmpPos = { x: 0, y: 0, z: 0 };
const _zeroPos = { x: 0, z: 0 };
const EMPTY_OPTS = {};
const _hitOptsBig = { speed: 7, up: 4.2, size: 0.22, life: 0.75 };
const _hitOptsSmall = { speed: 4.2, up: 2.4, size: 0.14, life: 0.5 };
const _bloodOpts = [
  { speed: 4.5, up: 2.6, size: 0.11, life: 0.58, gravity: -16, drag: 0.7, dir: null, jitter: 0.18 },
  { speed: 7, up: 3.8, size: 0.16, life: 0.8, gravity: -16, drag: 0.7, dir: null, jitter: 0.18 },
  { speed: 2.8, up: 1.5, size: 0.07, life: 0.4, gravity: -18, drag: 0.9, dir: null, jitter: 0.2 },
  { speed: 4.2, up: 2.2, size: 0.1, life: 0.55, gravity: -18, drag: 0.9, dir: null, jitter: 0.2 },
];
const _fartOpts = [
  { speed: 3.2, up: 1.5, size: 0.18, life: 1.15, gravity: -1.0, drag: 0.6, dir: null },
  { speed: 2.2, up: 0.8, size: 0.12, life: 0.8, gravity: -0.5, drag: 0.8, dir: null },
];
const _strikeOptsA = { speed: 7.5, up: 5.0, size: 0.17, life: 0.75, gravity: -7, drag: 1.0 };
const _strikeOptsB = { speed: 5.2, up: 2.6, size: 0.12, life: 0.55, gravity: -13, drag: 0.9 };
const _shockOpts = { speed: 4.5, up: 2.8, size: 0.13, life: 0.55, gravity: -5, drag: 1.2 };
const _shockSparkOpts = { speed: 2.4, up: 1.4, size: 0.09, life: 0.35, gravity: -4, drag: 1.6, jitter: 0.08 };
const _dustPos = { x: 0, y: 0.06, z: 0 };
const _dustDir = { x: 0, z: 0 };
const _dustOpts = { speed: 1.1, up: 0.5, size: 0.18, life: 0.5, gravity: -2, dir: null, spread: 1.2 };

function softTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function bloodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 20; i++) {
    const x = rand(10, 118);
    const y = rand(10, 118);
    const r = rand(2, 11);
    ctx.fillStyle = `rgba(${Math.floor(rand(120, 190))}, ${Math.floor(rand(0, 18))}, ${Math.floor(rand(0, 14))}, ${rand(0.5, 0.92)})`;
    ctx.beginPath();
    const points = 7;
    for (let k = 0; k < points; k++) {
      const a = (k / points) * TAU;
      const rr = r * rand(0.55, 1.25);
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(${Math.floor(rand(90, 150))}, 0, 0, ${rand(0.3, 0.65)})`;
    ctx.fillRect(rand(8, 120), rand(8, 120), rand(1, 3), rand(4, 18));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class FX {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.lowPower = !!opts.lowPower;
    this.max = this.lowPower ? 420 : 900;
    this.particles = [];
    for (let i = 0; i < this.max; i++) {
      this.particles.push({
        alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(),
        life: 0, maxLife: 1, size: 0.1, color: new THREE.Color(), gravity: -9, drag: 0.5,
      });
    }
    const geo = new THREE.BufferGeometry();
    this.posArr = new Float32Array(this.max * 3);
    this.colArr = new Float32Array(this.max * 3);
    this.sizeArr = new Float32Array(this.max);
    this.alphaArr = new Float32Array(this.max);
    geo.setAttribute('position', new THREE.BufferAttribute(this.posArr, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.colArr, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizeArr, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphaArr, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vColor = aColor; vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (340.0 / max(0.1, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.05, d) * vAlpha;
          gl_FragColor = vec4(vColor, a);
        }`,
    });
    this.points = new THREE.Points(geo, material);
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.add(this.points);
    this.geo = geo;
    this._free = this.max - 1;
    this._spawnCursor = 0;
    this._hadParticles = false;
    this._particleDirty = false;
    this.bloodEnabled = true;
    this.particlesEnabled = true;

    // humo
    this.smokeTex = softTexture();
    this.smokes = [];
    for (let i = 0; i < (this.lowPower ? 20 : 42); i++) {
      const m = new THREE.SpriteMaterial({
        map: this.smokeTex, color: 0xd8dde6, transparent: true, opacity: 0,
        depthWrite: false,
      });
      const s = new THREE.Sprite(m);
      s.visible = false;
      scene.add(s);
      this.smokes.push({ sprite: s, life: 0, maxLife: 1, vel: new THREE.Vector3(), grow: 1 });
    }

    // ondas
    this.waves = [];
    for (let i = 0; i < 14; i++) {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.52, 32),
        (() => { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }); m.forceSinglePass = true; return m; })()
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      this.waves.push({ mesh, life: 0, maxLife: 1, speed: 1 });
    }

    // manchas de sangre en la cancha
    this.bloodTex = bloodTexture();
    this.bloods = [];
    this._bloodIdx = 0;
    const bloodGeo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(
        bloodGeo,
        (() => { const m = new THREE.MeshBasicMaterial({
          map: this.bloodTex, transparent: true, opacity: 0, depthWrite: false,
          side: THREE.DoubleSide,
        }); m.forceSinglePass = true; return m; })()
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.014;
      m.visible = false;
      scene.add(m);
      this.bloods.push({ mesh: m, born: 0 });
    }

    // numeros de dano flotantes
    this.damageNums = [];
    this._dmgIdx = 0;
    for (let i = 0; i < 24; i++) {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 80;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false, depthTest: false, color: 0xffffff,
      }));
      sprite.visible = false;
      scene.add(sprite);
      this.damageNums.push({ sprite, canvas: c, ctx: c.getContext('2d'), tex, life: 0, maxLife: 1, vy: 0, big: false });
    }

    // relámpagos
    this.bolts = [];
    // aura de electrocución (arcos alrededor del jugador alcanzado)
    this.shockAuras = [];
    for (let i = 0; i < 3; i++) {
      const makeArc = (n) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        const mat = new THREE.LineBasicMaterial({ color: 0xc8f4ff, transparent: true, opacity: 0, depthWrite: false });
        const line = new THREE.Line(geo, mat);
        line.frustumCulled = false;
        line.visible = false;
        scene.add(line);
        return line;
      };
      this.shockAuras.push({ target: null, time: 0, max: 1, sparkT: 0, arcA: makeArc(9), arcB: makeArc(7) });
    }
    this.shockLight = new THREE.PointLight(0x9be8ff, 0, 14, 2);
    scene.add(this.shockLight);
    this._shockT = 0;
    // estelas
    this.trails = [];
  }

  spawn(count, pos, color, opts = EMPTY_OPTS) {
    if (!this.particlesEnabled) return;
    if (this.lowPower) count = Math.max(2, Math.round(count * 0.55));
    const {
      speed = 4, spread = TAU, up = 2, size = 0.15, life = 0.6,
      gravity = -10, drag = 1.2, dir = null, jitter = 0.2,
    } = opts;
    const col = _tmpColor.set(color);
    let spawned = 0;
    for (let n = 0; n < this.max && spawned < count; n++) {
      const i = (this._spawnCursor + n) % this.max;
      const p = this.particles[i];
      if (p.alive) continue;
      this._spawnCursor = (i + 1) % this.max;
      p.alive = true;
      spawned++;
      p.pos.set(pos.x + rand(-jitter, jitter), pos.y + rand(-jitter, jitter), pos.z + rand(-jitter, jitter));
      let a = rand(0, spread);
      if (dir) a = Math.atan2(dir.z, dir.x) + rand(-spread / 2, spread / 2);
      const sp = speed * rand(0.35, 1.15);
      p.vel.set(Math.cos(a) * sp, up * rand(0.2, 1.2), Math.sin(a) * sp);
      p.life = p.maxLife = life * rand(0.65, 1.25);
      p.size = size * rand(0.6, 1.6);
      p.color.copy(col);
      p.gravity = gravity;
      p.drag = drag;
    }
    if (spawned > 0) { this._particleDirty = true; this.points.visible = true; }
  }

  burst(pos, color, count = 18, opts = EMPTY_OPTS) {
    this.spawn(count, pos, color, opts);
  }

  hit(pos, color = 0xffd23f, big = false) {
    this.burst(pos, color, big ? 34 : 16, big ? _hitOptsBig : _hitOptsSmall);
    this.wave(pos, color, big ? 5 : 3);
  }

  blood(pos, dir = null, amount = 10, big = false) {
    if (!this.bloodEnabled) return;
    const count = Math.max(6, Math.min(28, Math.round(amount)));
    const d = dir || null;
    _tmpPos.x = pos.x; _tmpPos.y = pos.y || 1.15; _tmpPos.z = pos.z;
    const oA = _bloodOpts[big ? 1 : 0];
    oA.dir = d;
    this.spawn(count, _tmpPos, 0xa50d0d, oA);
    _tmpPos.x = pos.x; _tmpPos.y = (pos.y || 1.15) - 0.1; _tmpPos.z = pos.z;
    const oB = _bloodOpts[big ? 3 : 2];
    oB.dir = d;
    this.spawn(Math.max(2, Math.round(count * 0.3)), _tmpPos, 0x5c0606, oB);

    // charco central + salpicaduras alrededor
    const center = this.bloods[this._bloodIdx++ % this.bloods.length];
    center.mesh.visible = true;
    center.mesh.position.set(pos.x, 0.012, pos.z);
    center.mesh.rotation.z = rand(0, TAU);
    const cs = big ? rand(1.15, 1.8) : rand(0.7, 1.2);
    center.mesh.scale.set(cs * rand(0.85, 1.2), cs * rand(0.8, 1.1), 1);
    center.mesh.material.opacity = rand(0.5, 0.82);

    const splats = big ? 6 : 4;
    for (let i = 0; i < splats; i++) {
      const b = this.bloods[this._bloodIdx++ % this.bloods.length];
      b.mesh.visible = true;
      b.mesh.position.set(
        pos.x + rand(-0.95, 0.95),
        0.013 + i * 0.0004,
        pos.z + rand(-0.95, 0.95)
      );
      b.mesh.rotation.z = rand(0, TAU);
      const sc = big ? rand(0.8, 1.6) : rand(0.4, 1.05);
      b.mesh.scale.set(sc * rand(0.75, 1.35), sc * rand(0.7, 1.2), 1);
      b.mesh.material.opacity = rand(0.45, 0.82);
    }
  }

  clearBlood() {
    for (const b of this.bloods) {
      b.mesh.visible = false;
      b.mesh.material.opacity = 0;
    }
    this._bloodIdx = 0;
  }

  damage(pos, amount, color = '#ffffff', big = false) {
    if (!amount || amount <= 0) return;
    const d = this.damageNums[this._dmgIdx++ % this.damageNums.length];
    d.life = d.maxLife = big ? 1.0 : 0.8;
    d.vy = big ? 1.8 : 1.35;
    d.big = big;
    d.sprite.visible = true;
    d.sprite.position.set(pos.x + rand(-0.16, 0.16), (pos.y || 1.9) + rand(0, 0.12), pos.z + rand(-0.16, 0.16));
    d.sprite.material.color.set(color);
    d.sprite.material.opacity = 1;
    d.sprite.scale.set(big ? 1.35 : 0.95, big ? 0.68 : 0.48, 1);
    const value = Math.round(amount);
    const ctx = d.ctx;
    ctx.clearRect(0, 0, d.canvas.width, d.canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(5,8,14,0.95)';
    ctx.font = `900 ${big ? 58 : 50}px Impact, Arial Black, sans-serif`;
    ctx.strokeText(String(value), d.canvas.width / 2, d.canvas.height / 2 + 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(value), d.canvas.width / 2, d.canvas.height / 2 + 2);
    d.tex.needsUpdate = true;
  }

  clearDamage() {
    for (const d of this.damageNums) {
      d.life = 0;
      d.sprite.visible = false;
    }
  }

  dust(pos, dir, color = 0xbfae94) {
    _dustPos.x = pos.x; _dustPos.y = 0.06; _dustPos.z = pos.z;
    if (dir) {
      _dustDir.x = -dir.x; _dustDir.z = -dir.z;
      _dustOpts.dir = _dustDir;
    } else {
      _dustOpts.dir = null;
    }
    this.spawn(2, _dustPos, color, _dustOpts);
  }

  smoke(pos, dir, count = 16, color = 0xdfe4ec) {
    if (!this.particlesEnabled) return;
    if (this.lowPower) count = Math.max(1, Math.round(count * 0.55));
    let used = 0;
    for (const s of this.smokes) {
      if (used >= count) break;
      if (s.life > 0) continue;
      used++;
      s.life = s.maxLife = rand(1.4, 2.8);
      s.sprite.visible = true;
      s.sprite.position.set(pos.x + rand(-0.2, 0.2), pos.y + rand(0.2, 1.2), pos.z + rand(-0.2, 0.2));
      s.vel.set(
        (dir?.x || 0) * rand(1.5, 3.5) + rand(-0.8, 0.8),
        rand(0.2, 1.1),
        (dir?.z || 0) * rand(1.5, 3.5) + rand(-0.8, 0.8)
      );
      s.grow = rand(2.2, 4.2);
      s.sprite.scale.setScalar(rand(0.6, 1.1));
      s.sprite.material.opacity = rand(0.35, 0.6);
      s.sprite.material.color.setHex(color);
    }
  }

  fart(pos, dir) {
    this.smoke(pos, dir, 28, 0x9bff5a);
    _fartOpts[0].dir = dir; _fartOpts[1].dir = dir;
    _tmpPos.x = pos.x; _tmpPos.y = 0.55; _tmpPos.z = pos.z;
    this.burst(_tmpPos, 0x9bff5a, 34, _fartOpts[0]);
    _tmpPos.x = pos.x; _tmpPos.y = 0.42; _tmpPos.z = pos.z;
    this.burst(_tmpPos, 0xc8ff73, 16, _fartOpts[1]);
    this.wave(pos, 0x9bff5a, 4.2, 0.03);
  }

  wave(pos, color = 0xffffff, speed = 4, y = 0.04) {
    for (const w of this.waves) {
      if (w.life > 0) continue;
      w.life = w.maxLife = 0.45;
      w.speed = speed;
      w.mesh.visible = true;
      w.mesh.position.set(pos.x, y, pos.z);
      w.mesh.scale.setScalar(0.6);
      w.mesh.material.color.set(color);
      w.mesh.material.opacity = 0.85;
      break;
    }
  }

  lightning(a, b, color = 0x9be8ff) {
    const pts = [];
    const segs = 9;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const jitter = i === 0 || i === segs ? 0 : rand(-0.28, 0.28);
      pts.push(
        a.x + (b.x - a.x) * t + jitter,
        a.y + (b.y - a.y) * t + rand(-0.15, 0.15),
        a.z + (b.z - a.z) * t + jitter
      );
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
      color, transparent: true, opacity: 1, linewidth: 2,
    }));
    this.scene.add(line);
    this.bolts.push({ line, life: 0.22, maxLife: 0.22 });
    // ramitas
    for (let k = 0; k < 3; k++) {
      const idx = 2 + ((Math.random() * (segs - 3)) | 0);
      const p0 = new THREE.Vector3(pts[idx * 3], pts[idx * 3 + 1], pts[idx * 3 + 2]);
      const p1 = p0.clone().add(new THREE.Vector3(rand(-0.7, 0.7), rand(-0.5, 0.5), rand(-0.7, 0.7)));
      const g2 = new THREE.BufferGeometry().setFromPoints([p0, p1]);
      const l2 = new THREE.Line(g2, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }));
      this.scene.add(l2);
      this.bolts.push({ line: l2, life: 0.16, maxLife: 0.16 });
    }
  }

  lightningStrike(x, z, color = 0xe8f7ff) {
    const top = new THREE.Vector3(x + rand(-2.2, 2.2), 17, z + rand(-2.2, 2.2));
    const bottom = new THREE.Vector3(x, 1.0, z);
    const mkBolt = (a, b, segs, jitter, life, opacity, col) => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const env = Math.sin(t * Math.PI);
        pts.push(
          a.x + (b.x - a.x) * t + rand(-jitter, jitter) * env,
          a.y + (b.y - a.y) * t + rand(-jitter * 0.35, jitter * 0.35) * env,
          a.z + (b.z - a.z) * t + rand(-jitter, jitter) * env
        );
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
        color: col, transparent: true, opacity, depthWrite: false,
      }));
      line.frustumCulled = false;
      this.scene.add(line);
      this.bolts.push({ line, life, maxLife: life });
      return pts;
    };
    const mainPts = mkBolt(top, bottom, 14, 0.75, 0.3, 1, color);
    mkBolt(top, bottom, 12, 1.25, 0.2, 0.35, 0x6fd0ff);
    for (let k = 0; k < 4; k++) {
      const idx = 2 + ((Math.random() * 10) | 0);
      const p0 = new THREE.Vector3(mainPts[idx * 3], mainPts[idx * 3 + 1], mainPts[idx * 3 + 2]);
      const p1 = p0.clone().add(new THREE.Vector3(rand(-2.3, 2.3), rand(-2.6, -0.6), rand(-2.3, 2.3)));
      mkBolt(p0, p1, 4, 0.35, 0.17, 0.72, 0xb8ecff);
    }
    _tmpPos.x = x; _tmpPos.y = 1.05; _tmpPos.z = z;
    this.burst(_tmpPos, 0xbfefff, 42, _strikeOptsA);
    _tmpPos.x = x; _tmpPos.y = 0.18; _tmpPos.z = z;
    this.burst(_tmpPos, 0xfff2a0, 26, _strikeOptsB);
    _tmpPos.x = x; _tmpPos.y = 0; _tmpPos.z = z;
    this.wave(_tmpPos, 0x9be8ff, 5.5, 0.05);
    this.wave(_tmpPos, 0xffffff, 3.2, 0.03);
    _tmpPos.y = 0.3;
    this.smoke(_tmpPos, null, 6, 0xbfd4e8);
  }

  electricShock(target, duration = 1.15) {
    let slot = this.shockAuras[0];
    for (let i = 0; i < this.shockAuras.length; i++) {
      if (this.shockAuras[i].time <= 0) { slot = this.shockAuras[i]; break; }
    }
    slot.target = target;
    slot.time = slot.max = Math.max(0.2, duration);
    slot.sparkT = 0;
    slot.arcA.visible = true;
    slot.arcB.visible = true;
    slot.arcA.material.color.setHex(0xc8f4ff);
    slot.arcB.material.color.setHex(0x7fe0ff);
    const p = target.pos || _zeroPos;
    _tmpPos.x = p.x; _tmpPos.y = 1.1; _tmpPos.z = p.z;
    this.burst(_tmpPos, 0xbfefff, 22, _shockOpts);
    _tmpPos.y = 0.02;
    this.wave(_tmpPos, 0x9be8ff, 3.2, 0.04);
  }

  _updateShock(dt) {
    this._shockT += dt;
    let active = null;
    for (const a of this.shockAuras) {
      if (a.time <= 0) {
        if (a.arcA.visible) {
          a.arcA.visible = false;
          a.arcB.visible = false;
          a.target = null;
        }
        continue;
      }
      a.time -= dt;
      if (a.time <= 0 || !a.target) {
        a.arcA.visible = false;
        a.arcB.visible = false;
        a.target = null;
        continue;
      }
      const t = a.target;
      const px = t.pos ? t.pos.x : (t.x || 0);
      const pz = t.pos ? t.pos.z : (t.z || 0);
      this._writeArc(a, a.arcA, this._shockT * 6.5, 0.3, 42, px, pz);
      this._writeArc(a, a.arcB, this._shockT * -4.4 + 1.7, 0.2, 36, px, pz);
      a.sparkT -= dt;
      if (a.sparkT <= 0) {
        a.sparkT = 0.055;
        _tmpPos.x = px + rand(-0.28, 0.28); _tmpPos.y = rand(0.35, 1.75); _tmpPos.z = pz + rand(-0.28, 0.28);
        this.spawn(2, _tmpPos, Math.random() < 0.5 ? 0x9be8ff : 0xfff2a0, _shockSparkOpts);
      }
      if (!active || a.time > active.time) active = a;
    }
    if (active && active.target && active.target.pos) {
      const p = active.target.pos;
      this.shockLight.position.set(p.x, 1.15, p.z);
      this.shockLight.intensity = 16 + Math.random() * 18;
    } else {
      this.shockLight.intensity = 0;
    }
  }

  _writeArc(a, line, phase, radius, speed, px, pz) {
    const posAttr = line.geometry.attributes.position;
    const n = posAttr.count;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const y = 0.12 + f * 1.78;
      const ang = f * 8 + phase + Math.sin((f * 12 + phase) * 1.7) * 1.3;
      const rr = radius * (0.55 + Math.random() * 0.5) * (0.7 + Math.sin(f * Math.PI) * 0.5);
      posAttr.setXYZ(i, px + Math.cos(ang) * rr, y + rand(-0.08, 0.08), pz + Math.sin(ang) * rr);
    }
    posAttr.needsUpdate = true;
    const k = Math.min(1, (a.time / a.max) * 2.4);
    line.material.opacity = (0.55 + 0.45 * Math.abs(Math.sin(this._shockT * speed + phase))) * k;
  }

  goalConfetti(center, teamColor) {
    const colors = [teamColor, 0xffd23f, 0xffffff, 0x38e8ff, 0xff4b8a];
    for (let i = 0; i < 90; i++) {
      const p = this._alloc();
      if (!p) break;
      p.alive = true;
      p.pos.set(center.x + rand(-2.5, 2.5), rand(2.5, 7), center.z + rand(-2, 2));
      p.vel.set(rand(-3, 3), rand(0.5, 3), rand(-3, 3));
      p.life = p.maxLife = rand(1.6, 3.2);
      p.size = rand(0.1, 0.24);
      p.color.setHex(colors[(Math.random() * colors.length) | 0]);
      p.gravity = -3.2;
      p.drag = 0.6;
    }
    this._particleDirty = true;
  }

  _alloc() {
    for (let i = 0; i < this.max; i++) if (!this.particles[i].alive) return this.particles[i];
    return null;
  }

  addTrail(color = 0xffffff, count = 18) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const alphas = new Float32Array(count);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) } },
      vertexShader: `
        attribute float aAlpha; varying float vA;
        void main(){ vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uColor; varying float vA;
        void main(){ gl_FragColor = vec4(uColor, vA); }`,
    });
    const line = new THREE.Line(geo, material);
    line.frustumCulled = false;
    line.visible = false;
    this.scene.add(line);
    const trail = { line, positions, alphas, count, points: [] };
    this.trails.push(trail);
    return trail;
  }

  pushTrail(trail, pos) {
    const points = trail.points;
    // Reutiliza el objeto que sale del final (o crea sólo hasta llenar el cupo).
    let p;
    if (points.length >= trail.count) p = points.pop();
    else p = { x: 0, y: 0, z: 0 };
    p.x = pos.x; p.y = pos.y; p.z = pos.z;
    points.unshift(p);
    trail.line.visible = true;
    for (let i = 0; i < trail.count; i++) {
      const pt = points[i];
      const a = i < points.length ? pt : points[points.length - 1] || pos;
      trail.positions[i * 3] = a.x;
      trail.positions[i * 3 + 1] = a.y;
      trail.positions[i * 3 + 2] = a.z;
      trail.alphas[i] = i < points.length ? (1 - i / trail.count) * 0.55 : 0;
    }
    trail.line.geometry.attributes.position.needsUpdate = true;
    trail.line.geometry.attributes.aAlpha.needsUpdate = true;
  }

  clearTrail(trail) {
    if (trail.points.length === 0 && !trail.line.visible) return;
    trail.points.length = 0;
    for (let i = 0; i < trail.count; i++) trail.alphas[i] = 0;
    trail.line.geometry.attributes.aAlpha.needsUpdate = true;
    trail.line.visible = false;
  }

  update(dt) {
    // partículas: si no hay ninguna activa, no tocamos ni subimos el buffer
    if (this._particleDirty || this._hadParticles) {
      let any = false;
      for (let i = 0; i < this.max; i++) {
        const p = this.particles[i];
        const i3 = i * 3;
        if (!p.alive) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.alive = false;
          this.alphaArr[i] = 0;
          this.sizeArr[i] = 0;
          this.posArr[i3 + 1] = -50;
          continue;
        }
        any = true;
        const k = Math.max(0, 1 - p.drag * dt);
        p.vel.multiplyScalar(k);
        p.vel.y += p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y < 0.03) {
          p.pos.y = 0.03;
          p.vel.y *= -0.35;
          p.vel.x *= 0.7;
          p.vel.z *= 0.7;
        }
        const t = p.life / p.maxLife;
        this.posArr[i3] = p.pos.x;
        this.posArr[i3 + 1] = p.pos.y;
        this.posArr[i3 + 2] = p.pos.z;
        this.colArr[i3] = p.color.r;
        this.colArr[i3 + 1] = p.color.g;
        this.colArr[i3 + 2] = p.color.b;
        this.sizeArr[i] = p.size * (0.4 + t * 0.8);
        this.alphaArr[i] = Math.min(1, t * 1.6);
      }
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aColor.needsUpdate = true;
      this.geo.attributes.aSize.needsUpdate = true;
      this.geo.attributes.aAlpha.needsUpdate = true;
      this._hadParticles = any;
      this._particleDirty = false;
      this.points.visible = any;
    }

    // humo
    const smokes = this.smokes;
    for (let i = 0; i < smokes.length; i++) {
      const s = smokes[i];
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.sprite.visible = false;
        continue;
      }
      s.sprite.position.addScaledVector(s.vel, dt);
      s.sprite.position.y += dt * 0.25;
      const t = s.life / s.maxLife;
      const scale = (1 - t) * s.grow + 0.6;
      s.sprite.scale.setScalar(scale);
      s.sprite.material.opacity = t * 0.5;
      s.vel.multiplyScalar(1 - 1.2 * dt);
    }

    // ondas
    const waves = this.waves;
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      if (w.life <= 0) continue;
      w.life -= dt;
      if (w.life <= 0) { w.mesh.visible = false; continue; }
      const t = 1 - w.life / w.maxLife;
      w.mesh.scale.setScalar(0.6 + t * w.speed);
      w.mesh.material.opacity = (1 - t) * 0.8;
    }

    // numeros de dano
    const damageNums = this.damageNums;
    for (let i = 0; i < damageNums.length; i++) {
      const d = damageNums[i];
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) { d.sprite.visible = false; continue; }
      d.sprite.position.y += d.vy * dt;
      d.vy *= Math.exp(-2.2 * dt);
      const t = d.life / d.maxLife;
      d.sprite.material.opacity = Math.min(1, t * 2.4);
      const grow = 1 + (1 - t) * (d.big ? 0.22 : 0.12);
      d.sprite.scale.set((d.big ? 1.35 : 0.95) * grow, (d.big ? 0.68 : 0.48) * grow, 1);
    }

    this._updateShock(dt);

    // relámpagos
    const bolts = this.bolts;
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.life -= dt;
      b.line.material.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        this.scene.remove(b.line);
        b.line.geometry.dispose();
        b.line.material.dispose();
        bolts.splice(i, 1);
      }
    }
  }
}
