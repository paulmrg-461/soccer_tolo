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

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const touchDevice = detectTouch();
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

const basePixelRatio = lowQuality ? 1 : Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(basePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = !lowQuality;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const scene = new THREE.Scene();
const rig = new CameraRig(window.innerWidth / window.innerHeight);
const sky = makeSky(scene);
const arena = makeArena(scene, renderer, sky);
const weather = makeWeather(scene, sky, arena, renderer);
const fx = new FX(scene);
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
game.init();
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
function performanceModeOn() {
  return !!(game && game.audioSettings && game.audioSettings.performance);
}
function applyQuality() {
  const saver = !!(game && game.audioSettings && game.audioSettings.batterySaver);
  const perf = performanceModeOn();
  const perfScale = perf ? 0.75 : (perfLevel >= 2 ? 0.62 : perfLevel === 1 ? 0.8 : 1);
  const pr = saver ? 1 : Math.max(0.5, basePixelRatio * perfScale);
  if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) {
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
  }
  const wantShadows = !lowQuality && !perf && perfLevel < 2;
  if (renderer.shadowMap.enabled !== wantShadows) {
    renderer.shadowMap.enabled = wantShadows;
    scene.traverse((o) => {
      if (!o.material) return;
      if (Array.isArray(o.material)) o.material.forEach((m) => { m.needsUpdate = true; });
      else o.material.needsUpdate = true;
    });
  }
}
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
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['play', 'countdown', 'goal', 'replay', 'penalties'].includes(game.state)) game.togglePause();
});

// ------------------------------------------------------------
// Bucle principal
// ------------------------------------------------------------
const clock = new THREE.Clock();
let fpsFrames = 0, fpsTimer = 0;
let perfFrames = 0, perfSince = 0;

function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);

  input.update();
  game.processInput();
  game.update(dt);
  net.update(dt);
  recorder.update();
  input.endFrame();
  const saver = !!game.audioSettings.batterySaver;
  const perfMode = performanceModeOn();
  if (composer && !saver && !perfMode && perfLevel === 0) composer.render();
  else renderer.render(scene, rig.camera);
  recorder.capture();
  // En escritorio, si la PC no aguanta el bloom/sombras, baja calidad sola.
  if (!lowQuality && !perfMode) {
    perfFrames++;
    const now = performance.now();
    if (!perfSince) perfSince = now;
    if (now - perfSince >= 2200) {
      const realFps = (perfFrames * 1000) / (now - perfSince);
      perfFrames = 0;
      perfSince = now;
      if (realFps < 27 && perfLevel < 2) {
        perfLevel++;
        if (perfLevel >= 2 && renderer.shadowMap.enabled) {
          renderer.shadowMap.enabled = false;
          scene.traverse((o) => {
            if (o.material) {
              if (Array.isArray(o.material)) o.material.forEach((m) => { m.needsUpdate = true; });
              else o.material.needsUpdate = true;
            }
          });
        }
        applyQuality();
      }
    }
  }
  fpsFrames++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    const fps = Math.round(fpsFrames / fpsTimer);
    if (ui.fpsTag) {
      ui.fpsTag.textContent = `${fps} FPS`;
      ui.fpsTag.classList.toggle('hidden', !game.audioSettings.showFps);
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
