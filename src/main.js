// ============================================================
//  TOLO CALLEJERO 3D — arranque
//  Creado por DevPaul
// ============================================================
import * as THREE from 'three';
import { GameAudio } from './audio.js';
import { InputManager, detectTouch, applyKeyRemaps } from './input.js';
import { CameraRig } from './camera.js';
import { FX } from './fx.js';
import { makeSky, makeArena, makeWeather } from './world.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadRiggedAssets } from './rigged.js';
import { loadCreatureAssets } from './creatures.js';
import { NetManager } from './net.js';
import { ReplayRecorder } from './replay.js';
import { ITEM_POOL } from './const.js';
import { makeItemModel, disposeItemModel } from './models.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const touchDevice = detectTouch();
if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent || '')) document.body.classList.add('electron');
const lowQuality = (touchDevice && params.get('low') !== '0') || params.get('low') === '1';

function setLoading(text) {
  const el = document.getElementById('loadingText');
  if (el && text) el.textContent = text;
}

function hideLoading() {
  const el = document.getElementById('loading');
  if (el) el.classList.add('hidden');
}

function fail(msg) {
  hideLoading();
  const div = document.createElement('div');
  div.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#070a13;color:#ffb7b2;font:16px monospace;padding:40px;text-align:center;z-index:999';
  div.textContent = msg;
  document.body.appendChild(div);
}

window.addEventListener('error', (e) => {
  console.error(e.error || e.message);
});
window.addEventListener('unhandledrejection', (e) => {
  console.error(e.reason);
});

async function boot() {
  setLoading('CARGANDO PERSONAJES 3D, PERRO Y PÁJAROS...');
  // Cargar los personajes 3D, el perro y los pájaros embebidos antes de crear la partida.
  const loaded = await Promise.allSettled([loadRiggedAssets(), loadCreatureAssets()]);
  setLoading('ARMANDO ESTADIOS, TEXTURAS Y AUDIO...');
  for (const r of loaded) {
    if (r.status === 'rejected') {
      console.warn('No se pudieron cargar modelos 3D; se usan los procedurales:', r.reason);
    }
  }

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowQuality,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
    desynchronized: true,
  });
} catch (err) {
  fail('No se pudo iniciar WebGL. Actualizá la tarjeta gráfica o abrí el juego en Edge/Chrome actualizado.\n\n' + err);
  throw err;
}

function readGpuInfo() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const rendererName = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return {
      vendor: String(vendor || ''),
      renderer: String(rendererName || ''),
      maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    };
  } catch (e) {
    return null;
  }
}

const gpuInfo = readGpuInfo();
if (gpuInfo) console.log(`GPU activa: ${gpuInfo.vendor} · ${gpuInfo.renderer}`);

// Si el contexto WebGL se pierde (driver/GPU), recargar para no quedar trabado.
let contextLostAt = 0;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  const now = Date.now();
  if (now - contextLostAt < 12000) return;
  contextLostAt = now;
  console.warn('Contexto WebGL perdido; recargando...');
  setTimeout(() => {
    try { location.reload(); } catch (err) { /* noop */ }
  }, 700);
});

const basePixelRatio = lowQuality ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(basePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = !lowQuality;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const scene = new THREE.Scene();
const rig = new CameraRig(window.innerWidth / window.innerHeight);
const sky = makeSky(scene, { lowPower: lowQuality });
const arena = makeArena(scene, renderer, sky, { lowPower: lowQuality });
const weather = makeWeather(scene, sky, arena, renderer, { lowPower: lowQuality });
const fx = new FX(scene, { lowPower: lowQuality });
const audio = new GameAudio();

let game;
const input = new InputManager((slot) => {
  audio.unlock();
  if (game) game.onJoin(slot);
});

game = new Game({ scene, renderer, rig, fx, audio, input, arena, weather });
game.gpuInfo = gpuInfo;
applyKeyRemaps(game.keyRemaps);
const ui = new UI(game);
game.ui = ui;
audio.voice.onSay = (text) => ui.showSubtitle(text);
game.init();
// Precompilar materiales (incluidos todos los objetos) al arrancar evita
// el tirón cuando aparece un objeto nuevo en medio del partido en Windows.
const warmItems = new THREE.Group();
for (const type of ITEM_POOL) {
  try {
    const m = makeItemModel(type, 0.1);
    m.position.set(0, -5, 0);
    warmItems.add(m);
  } catch (e) { /* noop */ }
}
scene.add(warmItems);
try { renderer.compile(scene, rig.camera); } catch (e) { /* noop */ }
scene.remove(warmItems);
disposeItemModel(warmItems);
const net = new NetManager(game);
game.net = net;
net.onStatus = (st) => ui.setNetStatus(st);
net.onConnected = () => ui.onNetConnected();
const recorder = new ReplayRecorder(game, canvas);
game.recorder = recorder;

// Postprocesado suave: bloom para las luces y el neón de la cancha.
let composer = null;
if (!lowQuality) {
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, rig.camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.20, 0.42, 0.90
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  } catch (e) {
    console.warn('Bloom no disponible:', e);
    composer = null;
  }
}

let perfLevel = 0;
let resScale = 1;
let composerActive = false;
function performanceModeOn() {
  return !!(game && game.audioSettings && game.audioSettings.performance);
}
function qualityProfile() {
  if (performanceModeOn()) return 'bajo';
  const q = game?.audioSettings?.quality || 'auto';
  return ['auto', 'alto', 'medio', 'bajo'].includes(q) ? q : 'auto';
}
function applyQuality() {
  const saver = !!(game && game.audioSettings && game.audioSettings.batterySaver);
  const profile = qualityProfile();
  let pr, wantShadows, wantComposer;
  if (profile === 'bajo') {
    pr = Math.min(basePixelRatio, 1) * 0.75;
    wantShadows = false;
    wantComposer = false;
  } else if (profile === 'medio') {
    pr = Math.min(basePixelRatio, 1.25);
    wantShadows = !lowQuality;
    wantComposer = false;
  } else if (profile === 'alto') {
    pr = basePixelRatio;
    wantShadows = !lowQuality;
    wantComposer = !lowQuality;
  } else {
    const perfScale = perfLevel >= 2 ? 0.68 : perfLevel === 1 ? 0.85 : 1;
    pr = basePixelRatio * perfScale * resScale;
    wantShadows = !lowQuality && perfLevel === 0;
    wantComposer = !lowQuality && perfLevel === 0;
  }
  if (saver) { pr = Math.min(pr, 1); wantComposer = false; wantShadows = false; }
  pr = Math.max(0.5, pr);
  composerActive = !!(composer && wantComposer);
  if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) {
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
  }
  if (renderer.shadowMap.enabled !== wantShadows) {
    renderer.shadowMap.enabled = wantShadows;
    renderer.shadowMap.needsUpdate = wantShadows;
    scene.traverse((o) => {
      if (!o.material) return;
      if (Array.isArray(o.material)) o.material.forEach((m) => { m.needsUpdate = true; });
      else o.material.needsUpdate = true;
    });
  }
}
let shadowAcc = 1;
game.onSettingsChanged = applyQuality;
applyQuality();
ui.applyVisualSettings();

// ------------------------------------------------------------
// Redimensionado
// ------------------------------------------------------------
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  rig.resize(w / h);
  if (composer) composer.setSize(w, h);
  applyQuality();
}
window.addEventListener('resize', onResize);

// ------------------------------------------------------------
// Desbloqueo de audio + teclas globales
// ------------------------------------------------------------
function unlock() {
  audio.unlock();
}
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);
window.addEventListener('touchstart', unlock);
window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyM') game.handleGlobalKey(e);
  if (e.code === 'KeyC') game.handleGlobalKey(e);
  if (net && net.connected && game.state !== 'menu') {
    const chatIdx = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code];
    if (chatIdx !== undefined) {
      const msgs = ['¡Pasala!', '¡Vamos!', '¡Buena!'];
      net.sendChat(msgs[chatIdx]);
    }
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['play', 'countdown', 'goal', 'replay', 'penalties'].includes(game.state)) game.togglePause();
});

// ------------------------------------------------------------
// Bucle principal
// ------------------------------------------------------------
const clock = new THREE.Clock();
let fpsFrames = 0, fpsTimer = 0;
let perfFrames = 0, perfSince = 0, slowFrames = 0;
let lastFrameAt = 0;
let lastRenderAt = 0;
const perfStatusEl = document.getElementById('perfStatus');
const SLOW_STATES = new Set(['menu', 'paused', 'ended']);
const PLAY_STATES = new Set(['play', 'countdown', 'goal', 'replay', 'penalties']);

function loop() {
  if (document.hidden) { clock.getDelta(); return; }
  // En menús/pausa alcanza con 30 FPS; en táctil el límite por defecto es 30 FPS
  // para evitar que el teléfono se caliente y se descargue la batería.
  let fpsLimit = Number(game.audioSettings.fpsLimit) || 0;
  if (game.state === 'paused') {
    const pauseCap = lowQuality ? 10 : 15;
    fpsLimit = fpsLimit > 0 ? Math.min(fpsLimit, pauseCap) : pauseCap;
  } else if (SLOW_STATES.has(game.state)) {
    const idleCap = lowQuality ? 15 : 30;
    fpsLimit = fpsLimit > 0 ? Math.min(fpsLimit, idleCap) : idleCap;
  } else if (lowQuality && fpsLimit === 0) fpsLimit = 30;
  if (fpsLimit > 0) {
    const nowMs = performance.now();
    const minInterval = 1000 / fpsLimit;
    if (lastFrameAt && nowMs - lastFrameAt < minInterval - 1.5) return;
    lastFrameAt = nowMs;
  }
  const dt = Math.min(clock.getDelta(), 0.05);
  const renderNow = performance.now();
  const renderGap = lastRenderAt ? renderNow - lastRenderAt : 16.7;
  lastRenderAt = renderNow;

  // En móvil el menú tapa la cancha con blur: ocultamos a los jugadores 3D
  // para ahorrar draw calls mientras elegís equipos/ajustes.
  if (touchDevice && lowQuality) {
    const hidePlayers = game.state === 'menu';
    const mpl = game.players;
    for (let i = 0; i < mpl.length; i++) {
      const p = mpl[i];
      if (p.group.visible !== !hidePlayers) p.group.visible = !hidePlayers;
    }
  }
  input.update();
  game.processInput();
  game.update(dt);
  net.update(dt);
  recorder.update();
  input.endFrame();
  if (renderer.shadowMap.enabled) {
    shadowAcc += dt;
    const shadowEvery = SLOW_STATES.has(game.state) ? 1 / 10 : (lowQuality ? 1 / 20 : 1 / 30);
    if (shadowAcc >= shadowEvery) {
      shadowAcc = 0;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  if (composerActive) composer.render();
  else renderer.render(scene, rig.camera);
  recorder.capture();

  // Calidad adaptativa: si baja el FPS o hay tirones, baja sombras/bloom/resolución.
  // En táctil también adapta la resolución interna para reducir el calor.
  const adaptive = qualityProfile() === 'auto' && !game.audioSettings.batterySaver && (touchDevice || !lowQuality);
  if (adaptive && PLAY_STATES.has(game.state)) {
    const cap = fpsLimit > 0 ? fpsLimit : 60;
    const budget = 1000 / cap;
    const slowThreshold = budget * 1.55 + 3;
    perfFrames++;
    if (renderGap > slowThreshold) slowFrames++;
    if (!perfSince) perfSince = renderNow;
    if (renderNow - perfSince >= 1100) {
      const realFps = (perfFrames * 1000) / (renderNow - perfSince);
      const slowRatio = slowFrames / Math.max(1, perfFrames);
      perfFrames = 0;
      slowFrames = 0;
      perfSince = renderNow;
      const severe = realFps < cap * 0.68 || slowRatio > 0.34;
      if (severe && perfLevel < 2) {
        perfLevel++;
        resScale = 1;
        applyQuality();
      } else if (realFps < cap * 0.88 || slowRatio > 0.16) {
        if (resScale > 0.66) {
          resScale = Math.max(0.64, resScale - 0.08);
          if (perfLevel === 0 && resScale <= 0.64) {
            perfLevel = 1;
            resScale = 1;
          }
          applyQuality();
        } else if (perfLevel < 2) {
          perfLevel++;
          resScale = 1;
          applyQuality();
        }
      } else if (realFps > cap * 0.96 && slowRatio < 0.05 && resScale < 1) {
        resScale = Math.min(1, resScale + 0.04);
        applyQuality();
      }
    }
  } else {
    perfFrames = 0;
    slowFrames = 0;
    perfSince = 0;
  }
  fpsFrames++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    const fps = Math.round(fpsFrames / fpsTimer);
    if (ui.fpsTag) {
      ui.fpsTag.textContent = `${fps} FPS`;
      ui.fpsTag.classList.toggle('hidden', !game.audioSettings.showFps);
    }
    if (perfStatusEl) {
      const mem = performance.memory?.usedJSHeapSize
        ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB`
        : '--';
      perfStatusEl.textContent = `RENDIMIENTO: ${fps} FPS · ${mem} · ${renderer.info.render.calls} DRAW · CALIDAD ${perfLevel === 2 ? 'BAJA' : perfLevel === 1 ? 'MEDIA' : 'ALTA'}`;
    }
    fpsFrames = 0;
    fpsTimer = 0;
  }
}

renderer.setAnimationLoop(loop);
setTimeout(hideLoading, 60);

// ------------------------------------------------------------
// Modo demo para pruebas / capturas: ?auto=1 / ?auto=2
// ------------------------------------------------------------
const auto = parseInt(params.get('auto') || '0', 10);
if (auto > 0) {
  setTimeout(() => {
    for (let i = 0; i < Math.min(auto, 4); i++) {
      game.input.slots[i] = { type: 'key', km: i };
      game.lobbyTeams[i] = i % 2;
    }
    game.assignHumans();
    game.startMatch();
  }, 300);
}

// API de depuración
window.__TOLO__ = {
  game, ui, input, scene, renderer, camera: rig.camera, rig, arena, sky, weather, audio, fx, net, recorder, THREE, lowQuality, composer, gpuInfo,
  step(seconds, dt = 1 / 60) {
    const n = Math.max(1, Math.ceil(seconds / dt));
    for (let i = 0; i < n; i++) {
      input.update();
      game.processInput();
      game.update(dt);
      net.update(dt);
      recorder.update();
      input.endFrame();
    }
  },
};
  console.log('%c TOLO CALLEJERO 3D %c por DevPaul ',
    'background:#ffd23f;color:#070a13;font-weight:900;padding:4px 8px;border-radius:4px 0 0 4px',
    'background:#38e8ff;color:#070a13;font-weight:900;padding:4px 8px;border-radius:0 4px 4px 0');
}

boot().catch((err) => {
  console.error(err);
  fail('No se pudo iniciar el juego:\n\n' + err);
});
