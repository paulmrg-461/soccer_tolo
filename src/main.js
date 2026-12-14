// ============================================================
//  TOLO CALLEJERO 3D — arranque
//  Creado por DevPaul
// ============================================================
import * as THREE from 'three';
import { GameAudio } from './audio.js';
import { InputManager, detectTouch } from './input.js';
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

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const touchDevice = detectTouch();
const lowQuality = (touchDevice && params.get('low') !== '0') || params.get('low') === '1';

function fail(msg) {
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
  // Cargar los personajes 3D, el perro y los pájaros embebidos antes de crear la partida.
  const loaded = await Promise.allSettled([loadRiggedAssets(), loadCreatureAssets()]);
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

renderer.setPixelRatio(lowQuality ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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
const ui = new UI(game);
game.ui = ui;
game.init();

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
  if (document.hidden && ['play', 'countdown', 'goal', 'replay'].includes(game.state)) game.togglePause();
});

// ------------------------------------------------------------
// Bucle principal
// ------------------------------------------------------------
const clock = new THREE.Clock();

function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);

  input.update();
  game.processInput();
  game.update(dt);
  input.endFrame();
  if (composer) composer.render();
  else renderer.render(scene, rig.camera);
}

renderer.setAnimationLoop(loop);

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
  game, ui, input, scene, renderer, camera: rig.camera, rig, arena, sky, weather, audio, fx, THREE, lowQuality, composer,
  step(seconds, dt = 1 / 60) {
    const n = Math.max(1, Math.ceil(seconds / dt));
    for (let i = 0; i < n; i++) {
      input.update();
      game.processInput();
      game.update(dt);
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
