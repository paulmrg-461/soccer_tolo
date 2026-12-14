// ============================================================
//  Modelos 3D de criaturas: Trosky el perro y los pájaros del barrio
//  Assets: Quaternius — Ultimate Animated Animals (perro) y Bird (pájaro), CC0
// ============================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import dogGlb from '../assets/models/dog_shiba.glb';
import birdGlb from '../assets/models/bird_jay.glb';

let ASSETS = null;
let loadPromise = null;

function toArrayBuffer(src) {
  // Compatible con navegadores viejos, WebView de Android y Electron:
  // decodificamos la data URL base64 sin depender de Uint8Array.fromBase64.
  if (typeof src === 'string') {
    const comma = src.indexOf(',');
    const b64 = comma >= 0 ? src.slice(comma + 1) : src;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  return src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength);
}

function parseGlb(u8) {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    try {
      loader.parse(toArrayBuffer(u8), '', resolve, reject);
    } catch (e) {
      reject(e);
    }
  });
}

export async function loadCreatureAssets() {
  if (ASSETS) return ASSETS;
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const [dog, bird] = await Promise.all([parseGlb(dogGlb), parseGlb(birdGlb)]);
    const dogClips = {};
    for (const clip of dog.animations) {
      const name = clip.name.includes('|') ? clip.name.split('|').pop() : clip.name;
      dogClips[name] = clip;
    }
    ASSETS = { dogScene: dog.scene, dogClips, birdScene: bird.scene };
    return ASSETS;
  })();
  try {
    return await loadPromise;
  } catch (e) {
    loadPromise = null;
    throw e;
  }
}

export function hasCreatureAssets() {
  return !!ASSETS;
}

const DOG_LOOPS = ['Idle', 'Idle_2', 'Idle_2_HeadLow', 'Walk', 'Gallop', 'Eating'];
const DOG_ONCE = ['Attack', 'Death', 'Gallop_Jump', 'Idle_HitReact_Left', 'Idle_HitReact_Right', 'Jump_ToIdle'];

function dogPlay(rig, name, { loop = true, fade = 0.14, timeScale = 1, force = false } = {}) {
  const act = rig.actions[name];
  if (!act) return false;
  if (!force && loop && rig.currentName === name && rig.currentAction === act) {
    act.setEffectiveTimeScale(timeScale);
    return true;
  }
  const prev = rig.currentAction;
  if (prev === act && !force) return true;
  act.reset();
  act.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  act.clampWhenFinished = !loop;
  act.enabled = true;
  act.setEffectiveTimeScale(timeScale);
  act.setEffectiveWeight(1);
  if (fade > 0) act.fadeIn(fade);
  act.play();
  if (prev && prev !== act) {
    if (fade > 0) prev.fadeOut(fade);
    else prev.stop();
  }
  rig.currentAction = act;
  rig.currentName = name;
  return true;
}

export function makeDogRig() {
  if (!ASSETS) return null;
  try {
    const group = new THREE.Group();
    const inner = new THREE.Group();
    group.add(inner);
    const root = skeletonClone(ASSETS.dogScene);
    // El Shiba mira hacia +Z en su espacio original: lo giramos para que mire hacia +X
    root.rotation.y = Math.PI / 2;
    root.scale.setScalar(0.34);
    inner.add(root);
    root.traverse((o) => {
      if (!o.isMesh && !o.isSkinnedMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
    });
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const name of [...DOG_LOOPS, ...DOG_ONCE]) {
      const clip = ASSETS.dogClips[name];
      if (clip) actions[name] = mixer.clipAction(clip);
    }
    const rig = {
      mixer,
      actions,
      currentAction: null,
      currentName: null,
      loop(name, fade = 0.14, timeScale = 1) {
        return dogPlay(this, name, { loop: true, fade, timeScale });
      },
      once(name, fade = 0.07, timeScale = 1) {
        if (!actions[name]) return false;
        dogPlay(this, name, { loop: false, fade, timeScale, force: true });
        return true;
      },
      reset() {
        this.mixer.stopAllAction();
        this.currentAction = null;
        this.currentName = null;
        dogPlay(this, 'Idle', { loop: true, fade: 0, timeScale: 1 });
      },
      update(dt) {
        this.mixer.update(dt);
      },
    };
    rig.reset();
    group.userData.dogRig = rig;
    return group;
  } catch (e) {
    console.warn('No se pudo construir el perro 3D:', e);
    return null;
  }
}

export function makeBirdModel(withShoes = false) {
  if (!ASSETS) return null;
  try {
    const group = new THREE.Group();
    const root = skeletonClone(ASSETS.birdScene);
    // El pájaro original mira hacia +X; lo giramos para que mire hacia +Z
    root.rotation.y = -Math.PI / 2;
    root.scale.setScalar(1.35);
    group.add(root);
    const matCache = new Map();
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
      if (o.material && !matCache.has(o.material)) {
        const m = o.material.clone();
        m.roughness = 0.78;
        m.metalness = 0;
        matCache.set(o.material, m);
      }
      if (o.material && matCache.has(o.material)) o.material = matCache.get(o.material);
    });
    if (withShoes) {
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xff4b42, roughness: 0.5 });
      const soleMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 });
      for (const sx of [-1, 1]) {
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), shoeMat);
        shoe.position.set(sx * 0.1, -0.04, 0.1);
        group.add(shoe);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.25), soleMat);
        sole.position.set(sx * 0.1, -0.09, 0.1);
        group.add(sole);
      }
    }
    group.userData.birdRoot = root;
    group.userData.creatureModel = true;
    group.userData.withShoes = withShoes;
    return group;
  } catch (e) {
    console.warn('No se pudo construir el pájaro 3D:', e);
    return null;
  }
}
