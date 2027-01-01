// ============================================================
//  TOLO CALLEJERO 3D — lógica principal del partido
//  Creado por DevPaul
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  COURT, MATCH_SECONDS, MAX_PER_TEAM, RULES_TEXT, SPONSORS, TEAMS, TEAM_PRESETS, ITEMS, ITEM_POOL,
  BANNERS, KEYMAPS, GOAL_PHRASES, FART_PHRASES, DOG_LINES, SLOT_CSS, SLOT_COLORS, VENUES, CAMERA_MODES,
} from './const.js';
import { Ball, Player, Pickup, P_RADIUS, createPickupFxBatch } from './entities.js';
import { Streaker } from './streaker.js';
import { BirdFlock } from './birds.js';
import { makeDogRig } from './creatures.js';
import { makeNurseModel } from './nurse.js';
import { makeNameTag, makeItemModel, disposeItemModel, mat, canvasTexture } from './models.js';
import { computeAI, updateAITimers } from './ai.js';
import {
  clamp, damp, dampAngle, dist2, fmt, pick, rand, randInt, chance, choice, TAU, formatTime,
} from './utils.js';

const CONE_SEGS = 18;
const _camDir = new THREE.Vector3();
const MELEE_TYPES = new Set(['martillo', 'silla', 'palo', 'pavo', 'cadena', 'chancla', 'ladrillo', 'pescado', 'sarten', 'manguera', 'rastrillo', 'bolillo', 'pepino', 'cruceta']);
// Objetos temporales compartidos para FX/direcciones (se copian en el acto).
const _fxP = { x: 0, y: 0, z: 0 };
const _fxD = { x: 0, z: 0 };
const _fxA = { x: 0, y: 0, z: 0 };
const _fxB = { x: 0, y: 0, z: 0 };
const _dustDirSrc = { x: 0, z: 0 };
const _aimDirTmp = { x: 0, z: 0 };
const _kickDir = { x: 0, z: 0 };
const _defaultKickOpts = {};
const _passOpts = { kind: 'pass' };
const _longOpts = { kind: 'long' };
const _crossOpts = { kind: 'cross' };
const _clearOpts = { kind: 'clear' };
const _fxBurstOpts = {
  casco: { speed: 3, up: 2, size: 0.12, life: 0.5 },
  globo: { speed: 2.4, up: 1.8, size: 0.11, life: 0.45, gravity: -9 },
  bocina: { speed: 4.2, up: 1.2, size: 0.1, life: 0.4, gravity: 0.5 },
  manguera: { speed: 4.5, up: 2.4, size: 0.09, life: 0.45, dir: null },
  taser: { speed: 4.5, up: 2.5, size: 0.14, life: 0.55 },
  dog: { speed: 2.4, up: 1.4, size: 0.1, life: 0.5 },
};
// Hex numérico precalculado por objeto (evita crear THREE.Color en cada uso).
const ITEM_HEX = {};
for (const k in ITEMS) ITEM_HEX[k] = new THREE.Color(ITEMS[k].color).getHex();
function replayVal(pa, pb, j, k) {
  const va = pa[j] ?? 0;
  const vb = pb && pb[j] != null ? pb[j] : va;
  return va + (vb - va) * k;
}
function updateConeMesh(mesh, range, arc) {
  const cache = mesh.userData;
  if (cache.arc === arc && Math.abs((cache.range || 0) - range) < 0.05) return;
  cache.arc = arc;
  cache.range = range;
  const geo = mesh.geometry;
  const count = CONE_SEGS * 9;
  let attr = geo.getAttribute('position');
  if (!attr || attr.count !== CONE_SEGS * 3) {
    attr = new THREE.BufferAttribute(new Float32Array(count), 3);
    geo.setAttribute('position', attr);
  }
  const pos = attr.array;
  let p = 0;
  for (let i = 0; i < CONE_SEGS; i++) {
    const a0 = -arc / 2 + (arc * i) / CONE_SEGS;
    const a1 = -arc / 2 + (arc * (i + 1)) / CONE_SEGS;
    pos[p++] = 0; pos[p++] = 0; pos[p++] = 0;
    pos[p++] = Math.sin(a0) * range; pos[p++] = 0; pos[p++] = Math.cos(a0) * range;
    pos[p++] = Math.sin(a1) * range; pos[p++] = 0; pos[p++] = Math.cos(a1) * range;
  }
  attr.needsUpdate = true;
}

function shadeHex(hex, factor) {
  const h = String(hex || '#ffffff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

const ACHIEVEMENTS = [
  { id: 'primerGol', name: 'PRIMER GOL', desc: 'Meté tu primer gol' },
  { id: 'hatTrick', name: 'HAT-TRICK', desc: 'Meté 3 goles con un mismo jugador' },
  { id: 'maton', name: 'MATÓN', desc: 'Hacé 3 bajas con un mismo jugador' },
  { id: 'campeon', name: 'CAMPEÓN', desc: 'Ganá la Copa del Barrio' },
  { id: 'penalero', name: 'PENALERO', desc: 'Ganá una tanda de penales' },
  { id: 'muro', name: 'MURO', desc: 'Ganá un partido con la valla invicta' },
  { id: 'renacido', name: 'RENACIDO', desc: 'Que te reviva la enfermera' },
  { id: 'viajero', name: 'VIAJERO', desc: 'Jugá en los 8 estadios' },
  { id: 'resbalon', name: 'RESBALÓN', desc: 'Hacé resbalar a un rival con una cáscara de plátano' },
  { id: 'planchero', name: 'PLANCHERO', desc: 'Acertá 3 planchas en un partido' },
  { id: 'asistidor', name: 'ASISTIDOR', desc: 'Dá 3 asistencias en un partido' },
];

const TUTORIAL_STEPS = [
  { id: 'move', title: 'MOVETE', desc: 'Usá WASD / stick / joystick para correr por la cancha' },
  { id: 'shot', title: 'DISPARÁ', desc: 'Acercate a la pelota y mantené X / DISPARO para cargar y soltar' },
  { id: 'pass', title: 'PASÁ', desc: 'Con la pelota, tocá A / PASE para dársela a un compañero' },
  { id: 'item', title: 'AGARRÁ UN OBJETO', desc: 'Caminá sobre un objeto brillante para juntarlo' },
  { id: 'switch', title: 'CAMBIÁ DE JUGADOR', desc: 'Pulsá LT / CAMBIO para cambiar de jugador en defensa' },
];

const CHALLENGES = [
  { id: 'goles', title: 'GOLES AL ARCO', desc: 'Meté 3 goles con tu equipo', target: 3, timeLimit: 50, thresholds: [22, 11] },
  { id: 'dribles', title: 'AMAGUE CALLEJERO', desc: 'Superá 3 rivales con amague o carrera', target: 3, timeLimit: 55, thresholds: [22, 11] },
  { id: 'objetos', title: 'GUERRA DE OBJETOS', desc: 'Acertá 2 golpes con objetos', target: 2, timeLimit: 50, thresholds: [20, 9] },
  { id: 'perro', title: 'AHUYENTÁ A TROSKY', desc: 'Golpeá a Trosky 2 veces', target: 2, timeLimit: 45, thresholds: [18, 8] },
  { id: 'planchas', title: 'PLANCHAS CALLEJERAS', desc: 'Acertá 3 planchas a rivales', target: 3, timeLimit: 50, thresholds: [22, 11] },
  { id: 'bajas', title: 'MATÓN DEL BARRIO', desc: 'Dejá chumados a 3 rivales', target: 3, timeLimit: 55, thresholds: [25, 12] },
  { id: 'asistencias', title: 'PASE DE GOL', desc: 'Dá 2 asistencias a tu equipo', target: 2, timeLimit: 55, thresholds: [25, 12] },
];

const SPAWNS = [
  { x: -6.5, z: -8.2 }, { x: 6.5, z: 8.2 }, { x: -11.5, z: 0 },
  { x: 11.5, z: 0 }, { x: 0, z: -9.2 }, { x: 0, z: 9.2 },
  { x: -4, z: 4.5 }, { x: 4, z: -4.5 }, { x: -13, z: 7 },
  { x: 13, z: -7 }, { x: -13, z: -7 }, { x: 13, z: 7 },
];

const NEUTRAL = {
  mx: 0, mz: 0, shootHeld: false, shootPressed: false,
  shortPressed: false, longPressed: false, longHeld: false,
  crossPressed: false, crossHeld: false,
  itemPressed: false, sprint: false, switchPressed: false, switchHeld: false, fartHeld: false, fartPressed: false, forceShot: 0, forceClear: false,
  faceX: 0, faceZ: 0, aimGoal: false,
};

function makeDog() {
  const rigged = makeDogRig();
  if (rigged) return rigged;
  const g = new THREE.Group();
  const brown = mat(0x9a5b2e, { roughness: 0.9 });
  const dark = mat(0x4a2a14, { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.38, 0.34), brown);
  body.position.y = 0.48;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.32), brown);
  head.position.set(0.55, 0.62, 0);
  head.castShadow = true;
  g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.2), dark);
  snout.position.set(0.76, 0.54, 0);
  g.add(snout);
  for (const sz of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), dark);
    ear.position.set(0.5, 0.84, sz * 0.12);
    ear.rotation.z = sz * 0.2;
    g.add(ear);
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), dark);
      leg.position.set(sx * 0.3, 0.17, sz * 0.12);
      g.add(leg);
    }
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.5, 5), brown);
  tail.position.set(-0.55, 0.62, 0);
  tail.rotation.z = 0.8;
  g.add(tail);
  g.visible = false;
  return g;
}

// Inyecta la animación (giro Y + flotación) de los pickups en un material
// compartido del lote dinámico; aBase/aPhase identifica cada pickup activo.
function _patchPickupBatchMaterial(mat, timeUniform) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPickupTime = timeUniform;
    const anim = `
      float pAng = ( uPickupTime + aPhase ) * 1.6;
      float pC = cos( pAng ), pS = sin( pAng );
      float pBob = 0.62 + sin( ( uPickupTime + aPhase ) * 2.1 ) * 0.09;
      vec3 pPos = vec3( pC * transformed.x + pS * transformed.z, transformed.y + pBob, -pS * transformed.x + pC * transformed.z ) + aBase;
      transformed = pPos;`;
    let vs = 'attribute vec3 aBase;\nattribute float aPhase;\nuniform float uPickupTime;\n' + shader.vertexShader;
    vs = vs.replace('#include <begin_vertex>', `#include <begin_vertex>\n${anim}`);
    if (vs.includes('#include <beginnormal_vertex>')) {
      vs = vs.replace('#include <beginnormal_vertex>', `
        vec3 objectNormal = vec3( normal );
        {
          float nAng = ( uPickupTime + aPhase ) * 1.6;
          float nC = cos( nAng ), nS = sin( nAng );
          objectNormal = vec3( nC * objectNormal.x + nS * objectNormal.z, objectNormal.y, -nS * objectNormal.x + nC * objectNormal.z );
        }`);
    }
    shader.vertexShader = vs;
  };
  mat.customProgramCacheKey = () => 'toloPickupBatchAnim';
  return mat;
}

export class Game {
  constructor({ scene, renderer, rig, fx, audio, input, arena, weather }) {
    this.scene = scene;
    this.renderer = renderer;
    this.rig = rig;
    this.camera = rig;
    this.fx = fx;
    this.audio = audio;
    this.input = input;
    // Objetos reutilizables para evitar basura por frame.
    this._camCtx = { ballPos: null, ballVel: null, state: 'menu', attackDir: 1, goalSide: 0 };
    this._shotAim = { x: 0, y: 1.18, z: 0 };
    this._aimTemp = { x: 0, z: 0 };
    this._switchLookup = null;
    this.arena = arena;
    this.weather = weather || null;
    this.ui = null;

    this.state = 'menu';
    this.prevState = 'menu';
    this.stateTime = 0;
    this.time = 0;
    this.score = [0, 0];
    this.matchDuration = MATCH_SECONDS;
    this.matchTime = MATCH_SECONDS;
    this.difficulty = 'normal';
    this.aiSpeed = 1;
    this.aiReaction = [0.11, 0.24];
    this.aiBaseSpeed = 1;
    this.aiBaseReaction = [0.11, 0.24];
    this.adaptiveMod = 1;
    this.gkSkill = 0.85;
    this._adaptiveTimer = 0;
    this.audioSettings = {
      music: 0.7, sfx: 0.85, voice: 0.95, blood: true, particles: true, shake: true,
      aimAssist: !!input?.touchDevice, batterySaver: false, showFps: false, haptics: true,
      performance: false, quality: 'auto', fpsLimit: input?.touchDevice ? 30 : 0, camMode: 'auto', autoSwitch: true, camZoom: 1, subtitles: false, bigBanners: false, voiceName: '',
      colorblind: false, reducedMotion: false, touchSize: 1, touchOpacity: 0.75, lefty: false,
    };
    this.keyRemaps = {};
    this.customTeams = [null, null];
    this.achievementsList = ACHIEVEMENTS;
    this.records = { played: 0, wins: 0, goals: 0, streak: 0, bestStreak: 0, cups: 0, mvps: 0, medals: {}, achievements: {}, venuesVisited: [] };
    this.challenge = null;
    this.challengeIndex = 0;
    this.challengeCount = CHALLENGES.length;
    this.onSettingsChanged = null;
    this.weatherMode = 'noche';
    this.resolvedWeather = 'noche';
    this.venue = VENUES[0].id;
    this.lightningTimer = rand(4, 8);
    this.gameMode = 'friendly';
    this.tournament = null;
    this.sideTeamIds = [1, 0];
    this.loadSettings();
    this.arena?.setVenue?.(this.venue);
    this.audio?.setVenueAmbience?.(this.venue);
    this.sudden = false;
    this.countdown = 0;
    this.lastCount = 99;
    this._lastTickSecond = 99;
    this.sponsorAd = null;
    this.sponsorTimer = 0;
    this.fartZones = [];
    this.tripZones = [];
    this.hitStop = 0;
    this.excitement = 0;
    this.momentumTeam = -1;
    this.momentumTimer = 0;
    this.momentumChain = 0;
    this.lastParedAt = -10;
    this.counterTeam = -1;
    this.counterTimer = 0;
    this.lastCounterAt = -10;
    this.crowdGiftTimer = rand(18, 28);
    this.cameraMode = 0;
    this.scoreboardTimer = 0;
    this.goalSide = 0;
    this.goalTeam = 0;
    this.goalScorer = null;
    this.pendingEnd = false;
    this.accumulator = 0;
    // 90 Hz en PC alcanza para colisiones/rebotes estables y cuesta 25% menos
    // CPU que 120 Hz; en táctil 60 Hz para ahorrar batería.
    this._simStep = input?.touchDevice ? 1 / 60 : 1 / 90;
    this.lastGoalBanner = '';
    this.lastBannerAt = -10;
    this.lastReplay = null;
    this.recorder = null;
    this.penalty = null;
    this.penaltyResult = null;
    this.penaltyWinner = null;
    this.nurses = [];
    this._itemCandidates = [];
    this._itemTargets = [];
    this.possessionSeconds = [0, 0];
    this.lastPass = null;
    this.tutorial = null;

    this.ball = new Ball(scene);
    this.ball.trail = this.fx.addTrail(0xfff2c9, 16);
    this.targetRings = SLOT_COLORS.map((color) => {
      const ringMat = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0, depthWrite: false,
        side: THREE.DoubleSide,
      });
      ringMat.forceSinglePass = true;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.69, 28), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.035;
      ring.visible = false;
      scene.add(ring);
      return ring;
    });

    // Flecha flotante sobre el jugador al que cambiarías con LT
    const switchTex = canvasTexture(64, 64, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(5,8,14,0.72)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(9, 13); ctx.lineTo(55, 13); ctx.lineTo(32, 53); ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    this.targetArrows = SLOT_COLORS.map((color) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: switchTex, color, transparent: true, opacity: 0.9,
        depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      sprite.scale.set(0.62, 0.62, 1);
      sprite.visible = false;
      sprite.renderOrder = 5;
      scene.add(sprite);
      return sprite;
    });

    // Mira de tiro (en la boca del arco) y cono de barrido/objeto para los humanos
    const aimTex = canvasTexture(128, 128, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 34, 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(w / 2, 6); ctx.lineTo(w / 2, 30);
      ctx.moveTo(w / 2, 98); ctx.lineTo(w / 2, 122);
      ctx.moveTo(6, h / 2); ctx.lineTo(30, h / 2);
      ctx.moveTo(98, h / 2); ctx.lineTo(122, h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 7, 0, TAU);
      ctx.fill();
    });
    this.aimMarks = SLOT_COLORS.map((color) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: aimTex, color, transparent: true, opacity: 0.85,
        depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      sprite.scale.set(0.85, 0.85, 1);
      sprite.visible = false;
      sprite.renderOrder = 5;
      scene.add(sprite);
      return sprite;
    });
    this.penaltyAim = new THREE.Sprite(new THREE.SpriteMaterial({
      map: aimTex, color: 0xffd23f, transparent: true, opacity: 0.95,
      depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.penaltyAim.scale.set(1.05, 1.05, 1);
    this.penaltyAim.visible = false;
    this.penaltyAim.renderOrder = 6;
    scene.add(this.penaltyAim);
    this.aimCones = SLOT_COLORS.map((color) => {
      const geo = new THREE.BufferGeometry();
      const coneMat = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide,
      });
      coneMat.forceSinglePass = true;
      const mesh = new THREE.Mesh(geo, coneMat);
      mesh.position.y = 0.04;
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      updateConeMesh(mesh, 2.6, 1.2);
      scene.add(mesh);
      return mesh;
    });

    this.fartRings = [];
    this._fartRingIdx = 0;
    const fartRingGeo = new THREE.RingGeometry(2.45, 2.8, 36);
    for (let i = 0; i < 4; i++) {
      const fartMat = new THREE.MeshBasicMaterial({
        color: 0x9bff5a, transparent: true, opacity: 0, depthWrite: false,
        side: THREE.DoubleSide,
      });
      fartMat.forceSinglePass = true;
      const ring = new THREE.Mesh(fartRingGeo, fartMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      ring.visible = false;
      ring.renderOrder = 1;
      scene.add(ring);
      this.fartRings.push(ring);
    }

    this.applyActiveTeams();
    this.players = [];
    this.teams = [[], []];
    this.buildPlayers();

    this.lobbyTeams = [null, null, null, null];
    this.autoSwitchLock = [0, 0, 0, 0];
    this.humanEntries = [];
    this.pickups = [];
    this.pickupFxBatch = null;
    this._pickupFxDummy = null;
    this._pickupFxColor = null;
    this.pickupBatchGroup = null;
    this._pickupBatchActive = [];
    this._pickupFxActive = [];
    this._pickupBatchMats = null;
    this._pickupTimeUniform = { value: 0 };
    this.playerShadowBatch = null;
    this._shadowDummy = null;
    this.projectiles = [];
    this.itemTimer = 3;
    this.possessionTeam = null;
    this.possessionOwner = null;
    this.possessionHold = 0;
    this.voiceOwner = null;
    this.voiceOwnerTimer = 0;
    this.announcedOwner = null;
    this.fatAnnouncedOwner = null;
    this.lastAutoControlAt = -10;
    this.lastAutoSwitchAt = -10;
    this.attackDir = 1;
    this.lastAttackTeam = 0;
    this.gkRush = [false, false];
    this.gkRushPrev = [false, false];
    this._resetReplayRecord();
    this.recordTimer = 0;
    this._recordInterval = input?.touchDevice ? 1 / 15 : 1 / 20;
    this.playClock = 0;
    this.replayFrames = null;
    this.replayTime = 0;
    this.replayDuration = 3.4;
    this.replay = false;

    this.dogGroup = makeDog();
    this.dogRig = this.dogGroup.userData.dogRig || null;
    this._dogReplayDead = false;
    scene.add(this.dogGroup);
    this.dogTag = makeNameTag('TROSKY', '#ffd23f');
    this.dogTag.position.y = this.dogRig ? 1.42 : 1.58;
    this.dogTag.visible = false;
    this.dogGroup.add(this.dogTag);
    this.dogHpCanvas = document.createElement('canvas');
    this.dogHpCanvas.width = 128;
    this.dogHpCanvas.height = 20;
    this.dogHpTex = new THREE.CanvasTexture(this.dogHpCanvas);
    this.dogHpTex.colorSpace = THREE.SRGBColorSpace;
    this.dogHpBar = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.dogHpTex, transparent: true, depthWrite: false, depthTest: false,
    }));
    this.dogHpBar.position.y = 1.12;
    this.dogHpBar.scale.set(1.05, 0.16, 1);
    this.dogHpBar.visible = false;
    this.dogGroup.add(this.dogHpBar);
    this.dog = {
      active: false, dead: false, x: -28, z: 0, dir: 1, speed: 6, t: 0,
      hp: 32, maxHp: 32, stunTimer: 0, hitFlash: 0,
      carrying: false, carryTime: 0, exitX: 0, exitZ: 0,
      fx: 1, fz: 0, lineCd: 0, deadTimer: 0, isDog: true,
      pos: new THREE.Vector3(-28, 0, 0),
    };
    this.dogTimer = rand(18, 32);
    this.streaker = null;
    this.streakerTimer = rand(28, 48);
    this.lastStreakerAt = -99;
    this.crowdChantTimer = rand(4, 9);
    this.birdFlocks = [];
    this.birdTimer = rand(10, 22);

    this.applySettings();
    this.applyWeather(false);
    this.placeMenuFormation();
    this.ball.reset();
    this.spawnInitialItems();
  }

  init() {
    this.rig.setMode(0);
    // En Android/táctil, P1 ya queda dentro del lobby para elegir equipo.
    if (this.input.touchDevice && this.input.joinedCount === 0) {
      this.enableTouchPlayer(true);
    }
    if (this.ui) {
      this.ui.showMenu();
      if (this.gameMode === 'copa') this.refreshCup(false);
      this.ui.renderLobby(this.lobbyInfo());
      this.ui.refreshSettings();
      this.ui.refreshTeamSelects();
      this.ui.setTeamNames();
      this.ui.setScore([0, 0], this.matchDuration, false);
    }
  }

  teamWithCustom(base, side) {
    const c = this.customTeams?.[side];
    if (!c) return base;
    const colorStr = /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : base.css;
    const accentStr = /^#[0-9a-f]{6}$/i.test(c.accent || '') ? c.accent : '#' + (base.accent >>> 0).toString(16).padStart(6, '0');
    const darkStr = shadeHex(colorStr, 0.55);
    const lightStr = shadeHex(colorStr, 1.35);
    return {
      ...base,
      name: (c.name || base.name).toUpperCase().slice(0, 26),
      short: (c.short || base.short).toUpperCase().slice(0, 10),
      color: parseInt(colorStr.slice(1), 16),
      accent: parseInt(accentStr.slice(1), 16),
      css: colorStr,
      cssDark: darkStr,
      dark: parseInt(darkStr.slice(1), 16),
      light: parseInt(lightStr.slice(1), 16),
      crest: c.crest || 'auto',
    };
  }

  applyActiveTeams() {
    const a = this.teamWithCustom(TEAM_PRESETS[this.sideTeamIds[0]], 0);
    const b = this.teamWithCustom(TEAM_PRESETS[this.sideTeamIds[1]], 1);
    TEAMS[0] = { ...a, id: 0, attack: 1 };
    TEAMS[1] = { ...b, id: 1, attack: -1 };
    this.arena?.updateTeamColors?.();
  }

  disposePlayer(p) {
    if (!p) return;
    if (p._heldModel) { disposeItemModel(p._heldModel); p._heldModel = null; }
    if (p._helmetMesh) { disposeItemModel(p._helmetMesh); p._helmetMesh = null; }
    this.scene.remove(p.group);
    const owned = p.group.userData?.owned;
    if (owned) {
      for (const g of owned.geometries) { try { g?.dispose?.(); } catch (e) { /* noop */ } }
      for (const m of owned.materials) { try { m?.dispose?.(); } catch (e) { /* noop */ } }
      for (const t of owned.textures) { try { t?.dispose?.(); } catch (e) { /* noop */ } }
      owned.geometries.length = 0;
      owned.materials.length = 0;
      owned.textures.length = 0;
    }
    // Recursos propios creados por Player (anillos, barras, escudo, cartel)
    const extras = [p.selectorRing, p.selectorArrow, p.coverShield, p.hpBar, p.stamBar, p.deadMark];
    for (const obj of extras) {
      if (!obj) continue;
      try {
        if (obj.geometry && !(owned?.geometries?.includes(obj.geometry))) obj.geometry.dispose();
        const m = obj.material;
        if (m) {
          if (m.map && !(owned?.textures?.includes(m.map))) m.map.dispose?.();
          m.dispose?.();
        }
      } catch (e) { /* noop */ }
    }
  }

  buildPlayers() {
    for (const p of this.players) this.disposePlayer(p);
    this.players = [];
    this.teams = [[], []];
    this.humanEntries = [];
    for (let t = 0; t < 2; t++) {
      const roster = TEAMS[t].roster;
      const team = TEAMS[t];
      const custom = !!this.customTeams?.[t];
      const starters = roster.filter((p) => !p.gk && !p.bench);
      const spare = roster.filter((p) => !p.gk && p.bench);
      const gk = roster.find((p) => p.gk) || roster[4];
      const active = [...starters, ...spare].slice(0, 4);
      if (gk) active.push(gk);
      for (let i = 0; i < 5; i++) {
        let cfg = active[i] || roster[i];
        if (!cfg) continue;
        if (custom) {
          cfg = {
            ...cfg,
            shirt: team.color,
            shorts: team.dark,
            shoeAccent: team.accent,
            accColor: cfg.acc && cfg.acc !== 'ninguno' ? team.accent : cfg.accColor,
          };
        }
        const p = new Player({
          cfg, teamId: t, index: i, humanSlot: -1, scene: this.scene,
        });
        p.aiIntent = NEUTRAL;
        this.players.push(p);
        this.teams[t].push(p);
      }
    }
  }

  setCustomTeam(side, data) {
    if (this.state !== 'menu' || (side !== 0 && side !== 1)) return false;
    this.customTeams[side] = data ? {
      name: String(data.name || '').trim().slice(0, 26),
      short: String(data.short || '').trim().slice(0, 10),
      color: /^#[0-9a-f]{6}$/i.test(data.color || '') ? data.color : null,
      accent: /^#[0-9a-f]{6}$/i.test(data.accent || '') ? data.accent : null,
      crest: data.crest || 'auto',
    } : null;
    this.applyActiveTeams();
    this.buildPlayers();
    if (this.lobbyTeams) this.assignHumans();
    this.placeMenuFormation();
    this.arena?.updateTeamColors?.();
    this.saveSettings();
    this.ui?.refreshTeamSelects?.();
    this.ui?.setTeamNames?.();
    this.ui?.renderLobby?.(this.lobbyInfo());
    return true;
  }

  resetCustomTeam(side) {
    return this.setCustomTeam(side, null);
  }

  startChallenge(index = 0) {
    if (this.gameMode !== 'practice') { this.challenge = null; this.ui?.updateChallenge?.(null); return; }
    const base = CHALLENGES[((index % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length];
    this.challengeIndex = CHALLENGES.indexOf(base);
    this.challenge = { ...base, progress: 0, timeLeft: base.timeLimit, done: false, won: false, medal: null };
    this.ui?.updateChallenge?.(this.challenge);
    this.ui?.toast(`${base.title} · ${base.desc}`);
  }

  nextChallenge() {
    if (this.gameMode !== 'practice') return;
    this.startChallenge((this.challengeIndex + 1) % CHALLENGES.length);
    this.audio.ui();
  }

  onChallengeEvent(type, amount = 1) {
    const ch = this.challenge;
    if (!ch || ch.done || ch.id !== type) return;
    ch.progress = Math.min(ch.target, ch.progress + amount);
    if (ch.progress >= ch.target) {
      ch.done = true;
      ch.won = true;
      ch.medal = ch.timeLeft >= ch.thresholds[0] ? 'oro' : ch.timeLeft >= ch.thresholds[1] ? 'plata' : 'bronce';
      const rank = { bronce: 1, plata: 2, oro: 3 };
      this.records.medals = this.records.medals || {};
      if ((rank[ch.medal] || 0) > (rank[this.records.medals[ch.id]] || 0)) {
        this.records.medals[ch.id] = ch.medal;
        this.saveSettings();
      }
      this.ui?.updateChallenge?.(ch);
      this.ui?.showBanner('¡DESAFÍO COMPLETADO!', `${ch.title} · MEDALLA ${ch.medal.toUpperCase()}`, 'goal');
      this.audio?.voice?.say(`¡Desafío completado! ${ch.title}, medalla ${ch.medal}.`, { priority: 3, rate: 1.06, pitch: 0.86 });
      this.audio.crowdSwell(0.7);
      this.audio.whistle(true);
      this.ui?.refreshRecords?.();
      return;
    }
    this.ui?.updateChallenge?.(ch);
  }

  setSideTeam(side, presetId) {
    if (this.state !== 'menu') return false;
    if (side !== 0 && side !== 1) return false;
    if (!Number.isInteger(presetId) || !TEAM_PRESETS[presetId]) return false;
    if (this.gameMode === 'copa' && this.lobbyTeams.some((t) => t !== null) && side !== this.cupHumanSide()) {
      this.ui?.toast('EN COPA EL RIVAL SE SORTEA');
      this.audio.ui();
      return false;
    }
    if (this.sideTeamIds[1 - side] === presetId) {
      this.ui?.toast('Ese equipo ya está en la cancha');
      this.audio.ui();
      this.ui?.refreshTeamSelects();
      return false;
    }
    this.sideTeamIds[side] = presetId;
    this._refreshAfterTeamChange();
    this.ui?.toast(`EQUIPO ${side === 0 ? 'A' : 'B'}: ${TEAMS[side].name}`);
    this.audio.ui();
    return true;
  }

  swapSideTeams() {
    if (this.state !== 'menu') return false;
    if (this.gameMode === 'copa') {
      this.ui?.toast('EN COPA EL RIVAL SE SORTEA');
      this.audio.ui();
      return false;
    }
    const [a, b] = this.sideTeamIds;
    if (a === b) return false;
    this.sideTeamIds[0] = b;
    this.sideTeamIds[1] = a;
    this._refreshAfterTeamChange();
    this.ui?.toast(`EQUIPOS CAMBIADOS: ${TEAMS[0].name} VS ${TEAMS[1].name}`);
    this.audio.ui();
    return true;
  }

  _refreshAfterTeamChange() {
    this.applyActiveTeams();
    this.buildPlayers();
    this.assignHumans();
    this.clearPickups();
    this.spawnInitialItems();
    this.clearStreaker();
    this.clearProjectiles();
    this.clearBirds();
    this.ball.reset();
    this.ball.lastTouch = null;
    this.possessionTeam = null;
    this.possessionOwner = null;
    this.possessionHold = 0;
    this.voiceOwner = null;
    this.announcedOwner = null;
    this.fatAnnouncedOwner = null;
    this._resetReplayRecord();
    this.replayFrames = null;
    this.lastAutoControlAt = -10;
    this.lastAutoSwitchAt = -10;
    this.placeMenuFormation();
    this.ui?.renderLobby(this.lobbyInfo());
    this.ui?.refreshTeamSelects();
    this.ui?.setTeamNames();
    if (this.gameMode === 'copa') this.refreshCup(true);
    this.saveSettings();
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem('tolo-settings');
      if (!raw) return;
      const data = JSON.parse(raw);
      this.setDuration(data.duration, false);
      this.setDifficulty(data.difficulty, false);
      if (data.settings) Object.assign(this.audioSettings, data.settings);
      // Migración: versiones anteriores guardaban los subtítulos encendidos por defecto.
      // Al actualizar, los textos en pantalla quedan apagados salvo que el usuario los prenda.
      if ((data.settingsVersion || 1) < 2) {
        this.audioSettings.subtitles = false;
        this.audioSettings.bigBanners = false;
      }
      if (this.input?.touchDevice && (!data.settingsVersion || data.settingsVersion < 5) && (!data.settings || !data.settings.fpsLimit)) {
        this.audioSettings.fpsLimit = 30;
      }
      if (['noche', 'lluvia', 'atardecer', 'auto'].includes(data.weather)) this.weatherMode = data.weather;
      if (['copa', 'friendly', 'practice', 'penales'].includes(data.mode)) this.gameMode = data.mode;
      if (VENUES.some((v) => v.id === data.venue)) this.venue = data.venue;
      if (data.records && typeof data.records === 'object') {
        Object.assign(this.records, data.records);
      }
      if (data.keyRemaps && typeof data.keyRemaps === 'object') this.keyRemaps = data.keyRemaps;
      if (Array.isArray(data.customTeams)) {
        this.customTeams = [data.customTeams[0] || null, data.customTeams[1] || null];
      }
      if (Array.isArray(data.sideTeamIds) && data.sideTeamIds.length === 2 &&
          data.sideTeamIds.every((v) => Number.isInteger(v) && v >= 0 && v < TEAM_PRESETS.length)) {
        this.sideTeamIds = [data.sideTeamIds[0], data.sideTeamIds[1]];
      }
      const t = data.tournament;
      if (this.gameMode === 'copa' && t && Number.isInteger(t.humanSide) && Number.isInteger(t.humanPreset) &&
          Array.isArray(t.rivals) && t.rivals.length === 7 &&
          t.rivals.every((id) => Number.isInteger(id) && id >= 0 && id < TEAM_PRESETS.length) &&
          Number.isInteger(t.sfOpp) && Number.isInteger(t.finalOpp) &&
          ['quarter', 'semi', 'final'].includes(t.stage) && !!(TEAM_PRESETS[t.humanPreset])) {
        this.tournament = {
          humanSide: t.humanSide, humanPreset: t.humanPreset, rivals: t.rivals.slice(0, 7),
          sfOpp: t.sfOpp, finalOpp: t.finalOpp, stage: t.stage, done: !!t.done,
          result: t.result || null, lastMatch: t.lastMatch || null,
        };
      }
      if (this.records && !this.records.medals) this.records.medals = {};
      if (this.records && !Array.isArray(this.records.history)) this.records.history = [];
      if (this.records && !this.records.achievements) this.records.achievements = {};
      if (this.records && !Array.isArray(this.records.venuesVisited)) this.records.venuesVisited = [];
    } catch (e) { /* sin almacenamiento */ }
  }

  saveSettings() {
    try {
      localStorage.setItem('tolo-settings', JSON.stringify({
        settingsVersion: 5,
        duration: this.matchDuration,
        difficulty: this.difficulty,
        weather: this.weatherMode,
        venue: this.venue,
        mode: this.gameMode,
        settings: this.audioSettings,
        keyRemaps: this.keyRemaps,
        customTeams: this.customTeams,
        sideTeamIds: this.sideTeamIds,
        tournament: this.tournament,
        records: this.records,
      }));
    } catch (e) { /* sin almacenamiento */ }
  }

  applySettings() {
    const s = this.audioSettings;
    this.audio?.setVolumes?.(s.music, s.sfx, s.voice);
    this.audio?.voice?.setPreferredVoice?.(s.voiceName || '');
    if (this.rig?.setZoom) this.rig.setZoom(Number(s.camZoom) || 1);
    if (this.rig?.setMode && s.camMode !== 'auto' && s.camMode !== '' && s.camMode !== undefined) {
      const cm = Number(s.camMode);
      if (Number.isInteger(cm) && cm >= 0 && cm < CAMERA_MODES.length) this.rig.setMode(cm);
    }
    if (this.fx) {
      this.fx.bloodEnabled = !!s.blood;
      this.fx.particlesEnabled = !!s.particles && !s.reducedMotion;
    }
    if (this.rig) this.rig.shakeEnabled = !!s.shake && !s.reducedMotion;
    if (this.input) this.input.rumbleEnabled = s.haptics !== false;
    this.onSettingsChanged?.();
    this.ui?.applyVisualSettings?.();
  }

  setDuration(seconds, save = true) {
    const value = Number(seconds);
    if (![120, 180, 300].includes(value)) return false;
    this.matchDuration = value;
    if (!this.sudden) this.matchTime = value;
    if (save) this.saveSettings();
    if (this.state === 'menu') this.ui?.setScore([0, 0], this.matchDuration, false);
    this.ui?.refreshSettings();
    return true;
  }

  setDifficulty(level, save = true) {
    if (!['easy', 'normal', 'hard'].includes(level)) return false;
    this.difficulty = level;
    if (level === 'easy') {
      this.aiBaseSpeed = 0.92;
      this.aiBaseReaction = [0.22, 0.4];
      this.gkSkill = 0.55;
    } else if (level === 'hard') {
      this.aiBaseSpeed = 1.07;
      this.aiBaseReaction = [0.065, 0.14];
      this.gkSkill = 1.1;
    } else {
      this.aiBaseSpeed = 1;
      this.aiBaseReaction = [0.11, 0.24];
      this.gkSkill = 0.85;
    }
    this.applyAISettings();
    if (save) this.saveSettings();
    this.ui?.refreshSettings();
    return true;
  }

  applyAISettings() {
    const mod = this.adaptiveMod || 1;
    this.aiSpeed = this.aiBaseSpeed * mod;
    this.aiReaction = [
      this.aiBaseReaction[0] / (0.9 + mod * 0.1),
      this.aiBaseReaction[1] / (0.9 + mod * 0.1),
    ];
  }

  updateAdaptiveAI() {
    if (!this.humanEntries.length || this.gameMode === 'practice') {
      if (this.adaptiveMod !== 1) { this.adaptiveMod = 1; this.applyAISettings(); }
      return;
    }
    const team = this.humanEntries[0].team;
    const lead = this.score[team] - this.score[1 - team];
    const mod = lead >= 2 ? 1.09 : lead <= -2 ? 0.91 : 1;
    if (Math.abs(mod - this.adaptiveMod) > 0.001) {
      this.adaptiveMod = mod;
      this.applyAISettings();
    }
  }

  venueInfo() {
    return VENUES.find((v) => v.id === this.venue) || VENUES[0];
  }

  venueLabel() {
    return this.venueInfo().full;
  }

  setVenue(id, save = true) {
    const venue = VENUES.find((v) => v.id === id);
    if (!venue) return false;
    this.venue = venue.id;
    this.arena?.setVenue?.(venue.id);
    this.audio?.setVenueAmbience?.(venue.id);
    this.arena?.updateTeamColors?.();
    this.arena?.updateScore?.(
      this.score[0], this.score[1], formatTime(this.matchTime),
      this.sudden ? 'sudden' : (this.state === 'play' ? 'play' : 'stop')
    );
    this.applyWeather(false);
    if (save) {
      this.saveSettings();
      this.ui?.toast(`ESTADIO: ${venue.full} · ${venue.sub.toUpperCase()}`);
    }
    this.ui?.refreshSettings?.();
    this.ui?.setVenueName?.(venue);
    return true;
  }

  setWeather(mode, save = true) {
    if (!['noche', 'lluvia', 'atardecer', 'auto'].includes(mode)) return false;
    this.weatherMode = mode;
    this.applyWeather(false);
    if (save) this.saveSettings();
    this.ui?.refreshSettings?.();
    return true;
  }

  applyWeather(forMatch = false) {
    let mode = this.weatherMode;
    if (mode === 'auto') {
      if (forMatch) this.resolvedWeather = pick(['noche', 'lluvia', 'atardecer']);
      mode = this.resolvedWeather;
    } else {
      this.resolvedWeather = mode;
    }
    this.weather?.set?.(mode);
  }

  weatherLabel() {
    const m = this.weatherMode === 'auto' ? this.resolvedWeather : this.weatherMode;
    return { noche: 'NOCHE', lluvia: 'LLUVIA', atardecer: 'ATARDECER' }[m] || 'NOCHE';
  }

  updateLightning(dt) {
    if (!this.weather || this.weather.mode !== 'lluvia') return;
    this.lightningTimer -= dt;
    if (this.lightningTimer > 0) return;
    this.lightningTimer = rand(4.2, 8.2);
    this.strikeLightning();
  }

  strikeLightning() {
    if (!this.players || !this.players.length) return null;
    let pool = [];
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (!p.dead && p.stunTimer <= 0 && p.shockTimer <= 0) pool.push(p);
    }
    if (!pool.length) {
      for (let i = 0; i < this.players.length; i++) {
        if (!this.players[i].dead) pool.push(this.players[i]);
      }
    }
    if (!pool.length) return null;
    const target = pick(pool);
    const x = target.pos.x;
    const z = target.pos.z;

    // rayo visual, destello, cámara y trueno
    this.fx.lightningStrike(x, z);
    this.weather?.flash?.(1.0);
    this.ui?.flash('#dff4ff', 0.32);
    this.camera.addTrauma(0.55);
    this.rig.punchFov(4);
    this.hitStop = Math.max(this.hitStop, 0.04);
    this.audio.thunder(0.12, 1);
    this.audio.hit('zap');
    this.audio.crowdSwell(0.7);
    for (const e of this.humanEntries) this.input.rumble(e.slot, 0.9, 1, 260);
    this.haptic([60, 40, 120]);

    // descarga: congela al jugador, lo electrocuta y le baja vida
    const dmg = Math.round(rand(18, 28));
    target.shockTimer = Math.max(target.shockTimer, 1.15);
    target.vel.set(0, 0, 0);
    target.cover = false;
    target.charging = false;
    target.charge = 0;
    target.crossMode = null;
    target.actionCharge = 0;
    target.tackleTimer = 0;
    target._tackleActive = false;
    const killed = target.takeDamage(dmg, null, this);
    this.fx.electricShock(target, 1.15);
    this.fx.damage({ x, y: 2.05, z }, dmg, '#8fe8ff', true);
    this.fx.burst({ x, y: 1.15, z }, 0xbff4ff, 18, {
      speed: 3.6, up: 2.4, size: 0.12, life: 0.55, gravity: -4, drag: 1.2,
    });
    this.say(
      `¡RAYO EN ${target.cfg.name}!`,
      killed ? 'Quedó achichorronado en la cancha.' : `Pierde ${dmg} de vida.`,
      'hit'
    );
    this.audio.commentLightning(target.cfg.full, this.time);
    if (killed) {
      this.onKill(target, null);
    }
    return target;
  }

  setSetting(key, value) {
    if (key === 'weather') return this.setWeather(value);
    if (!(key in this.audioSettings)) return false;
    this.audioSettings[key] = value;
    if (key === 'blood' && !value) this.fx?.clearBlood?.();
    this.applySettings();
    this.saveSettings();
    return true;
  }

  setGameMode(mode, save = true) {
    if (!['friendly', 'copa', 'practice', 'penales'].includes(mode)) return false;
    if (mode === this.gameMode) return true;
    this.gameMode = mode;
    this.tournament = null;
    if (mode === 'copa') this.refreshCup(true);
    if (save) this.saveSettings();
    this.ui?.refreshSettings?.();
    this.ui?.refreshCup?.();
    if (this.state === 'menu') this.ui?.refreshTeamSelects?.();
    return true;
  }

  cupHumanSide() {
    for (let slot = 0; slot < 4; slot++) {
      if (this.lobbyTeams[slot] !== null) return this.lobbyTeams[slot];
    }
    return 0;
  }

  cupOpponent() {
    const t = this.tournament;
    if (!t) return null;
    if (t.stage === 'quarter') return t.rivals[0];
    if (t.stage === 'semi') return t.sfOpp;
    return t.finalOpp;
  }

  refreshCup(reset = true) {
    if (this.gameMode !== 'copa') {
      this.ui?.refreshCup?.();
      return;
    }
    const hasHumans = this.lobbyTeams.some((t) => t !== null);
    if (!hasHumans) {
      // Sin jugadores todavía: conservar la copa guardada si existe.
      this.ui?.refreshCup?.();
      return;
    }
    const hs = this.cupHumanSide();
    const humanPreset = this.sideTeamIds[hs];
    const t = this.tournament;
    const invalid = !t || t.humanSide !== hs || t.humanPreset !== humanPreset || t.rivals.includes(humanPreset);
    if (invalid) this.setupCup(reset);
    else this.ui?.refreshCup?.();
  }

  setupCup(reset = true) {
    if (this.gameMode !== 'copa') return;
    const hasHumans = this.lobbyTeams.some((t) => t !== null);
    if (!hasHumans) {
      this.tournament = null;
      this.ui?.refreshCup?.();
      return;
    }
    const hs = this.cupHumanSide();
    const humanPreset = this.sideTeamIds[hs];
    const pool = TEAM_PRESETS.map((_, i) => i).filter((i) => i !== humanPreset);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    // Copa de 8 equipos: cuartos -> semifinal -> final.
    const rivals = pool.slice(0, 7);
    const pickWinner = (a, b) => (Math.random() < 0.5 ? a : b);
    const sfOpp = pickWinner(rivals[1], rivals[2]);
    const finalOpp = pickWinner(pickWinner(rivals[3], rivals[4]), pickWinner(rivals[5], rivals[6]));
    this.tournament = {
      humanSide: hs, humanPreset, rivals, sfOpp, finalOpp,
      stage: 'quarter', done: false, result: null, lastMatch: null,
    };
    this.syncCupTeams(reset);
    this.saveSettings();
    this.ui?.refreshCup?.();
  }

  syncCupTeams(reset = false) {
    const t = this.tournament;
    if (!t) return;
    const hs = t.humanSide;
    const opp = this.cupOpponent();
    this.sideTeamIds[hs] = t.humanPreset;
    this.sideTeamIds[1 - hs] = opp;
    this.applyActiveTeams();
    this.buildPlayers();
    this.assignHumans();
    if (reset) {
      this.clearPickups();
      this.spawnInitialItems();
      this.clearStreaker();
      this.clearProjectiles();
      this.clearBirds();
      this.ball.reset();
      this.ball.lastTouch = null;
      this.possessionTeam = null;
      this.possessionOwner = null;
      this.possessionHold = 0;
      this.voiceOwner = null;
      this.announcedOwner = null;
      this.fatAnnouncedOwner = null;
      this._resetReplayRecord();
      this.replayFrames = null;
      this.lastAutoControlAt = -10;
    this.lastAutoSwitchAt = -10;
      this.placeMenuFormation();
      this.ui?.renderLobby?.(this.lobbyInfo());
      this.ui?.refreshTeamSelects?.();
      this.ui?.setTeamNames?.();
    }
  }

  // ---------------------------------------------------------
  lobbyInfo() {
    return this.lobbyTeams.map((team, slot) => {
      if (team === null) return null;
      const dev = this.input.slots[slot];
      if (dev && dev.type === 'touch') {
        return { slot, team, label: 'TÁCTIL', key: '▶' };
      }
      const isPad = dev?.type === 'pad';
      return {
        slot, team,
        label: isPad ? `GAMEPAD ${slot + 1}` : KEYMAPS[slot].label,
        key: isPad ? 'A' : KEYMAPS[slot].shootLabel,
      };
    });
  }

  onJoin(slot) {
    if (this.state !== 'menu' && this.state !== 'ended') return;
    if (this.lobbyTeams[slot] !== null) return;
    const counts = [0, 0];
    this.lobbyTeams.forEach((t) => { if (t !== null) counts[t]++; });
    let team;
    const anyHuman = this.lobbyTeams.some((t) => t !== null);
    if (this.gameMode === 'copa' && !anyHuman && this.tournament) {
      team = this.tournament.humanSide;
    } else if (this.gameMode === 'copa' && anyHuman) {
      const hs = this.cupHumanSide();
      if (counts[hs] < MAX_PER_TEAM) team = hs;
      else if (counts[1 - hs] < MAX_PER_TEAM) team = 1 - hs;
      else team = hs;
    } else if (counts[0] >= MAX_PER_TEAM) team = 1;
    else if (counts[1] >= MAX_PER_TEAM) team = 0;
    else if (counts[0] < counts[1]) team = 0;
    else if (counts[1] < counts[0]) team = 1;
    else team = 1 - (slot % 2);
    this.lobbyTeams[slot] = team;
    this.audio.unlock();
    this.audio.ui();
    if (this.gameMode === 'copa') this.refreshCup(true);
    if (this.ui) {
      this.ui.renderLobby(this.lobbyInfo());
      this.ui.toast(`P${slot + 1} se unió a ${TEAMS[team].name}`);
    }
    this.assignHumans();
  }

  setTeam(slot, team) {
    if (this.state !== 'menu') return false;
    if (team !== 0 && team !== 1) return false;
    if (this.lobbyTeams[slot] === null || this.lobbyTeams[slot] === team) return false;
    if (this.gameMode === 'copa' && team !== this.cupHumanSide()) {
      this.ui?.toast('EN COPA JUGAS CON TU EQUIPO');
      this.audio.ui();
      return false;
    }
    const counts = [0, 0];
    this.lobbyTeams.forEach((t) => { if (t !== null) counts[t]++; });
    if (counts[team] >= MAX_PER_TEAM) {
      this.ui?.toast(`${TEAMS[team].short} LLENO (máx. 2)`);
      this.audio.ui();
      return false;
    }
    this.lobbyTeams[slot] = team;
    if (this.gameMode === 'copa') this.refreshCup(true);
    this.assignHumans();
    if (this.ui) {
      this.ui.renderLobby(this.lobbyInfo());
      this.ui.toast(`P${slot + 1} → ${TEAMS[team].name}`);
    }
    this.audio.ui();
    return true;
  }

  cycleTeam(slot) {
    if (this.lobbyTeams[slot] === null) return false;
    return this.setTeam(slot, this.lobbyTeams[slot] === 0 ? 1 : 0);
  }

  enableTouchPlayer(quiet = false) {
    if (!this.input.touchDevice) return false;
    if (this.input.slots.some((s) => s && s.type === 'touch')) return true;
    const free = this.input.slots.findIndex((s) => !s);
    if (free < 0) return false;
    this.input.slots[free] = { type: 'touch' };
    const counts = [0, 0];
    this.lobbyTeams.forEach((t) => { if (t !== null) counts[t]++; });
    if (this.gameMode === 'copa' && this.lobbyTeams.some((t) => t !== null)) {
      const hs = this.cupHumanSide();
      this.lobbyTeams[free] = counts[hs] < MAX_PER_TEAM ? hs : 1 - hs;
    } else {
      this.lobbyTeams[free] = counts[0] < counts[1] ? 0 : 1;
    }
    if (this.gameMode === 'copa') this.refreshCup(true);
    this.assignHumans();
    if (this.ui) {
      this.ui.renderLobby(this.lobbyInfo());
      if (!quiet) this.ui.toast('MODO TÁCTIL · P1 LISTO');
    }
    return true;
  }

  assignHumans() {
    // limpiar
    for (const p of this.players) {
      if (p.humanSlot >= 0) this._setTag(p, -1);
      p.humanSlot = -1;
      p.isHuman = false;
    }
    this.humanEntries = [];
    for (let team = 0; team < 2; team++) {
      const field = this.teams[team].filter((p) => !p.isGK);
      let idx = 0;
      for (let slot = 0; slot < 4; slot++) {
        if (this.lobbyTeams[slot] !== team) continue;
        const p = field[idx++];
        if (!p) continue;
        p.humanSlot = slot;
        p.isHuman = true;
        this._setTag(p, slot);
        this.humanEntries.push({ slot, team, player: p });
      }
    }
    if (this.ui) this.ui.setHumanCards(this.humanEntries);
  }

  // Cambio de jugador en defensa (LT/LB): pasa al compañero de campo
  // más cercano a la pelota, sin quitarle el control al otro humano.
  findSwitchTarget(slot, includeGK = false) {
    let current = null;
    for (let i = 0; i < this.humanEntries.length; i++) {
      if (this.humanEntries[i].slot === slot) { current = this.humanEntries[i].player; break; }
    }
    if (!current) return null;
    const team = this.teams[current.teamId];
    const ballPos = this.ball.pos;
    const humans = this.humanEntries;
    let bestAwake = null, bestAwakeD = Infinity;
    let bestField = null, bestFieldD = Infinity;
    let bestAwakeGk = null, bestAwakeGkD = Infinity;
    let bestGk = null, bestGkD = Infinity;
    for (let i = 0; i < team.length; i++) {
      const p = team[i];
      if (p === current || p.dead) continue;
      let controlled = false;
      for (let h = 0; h < humans.length; h++) {
        if (humans[h].player === p) { controlled = true; break; }
      }
      if (controlled) continue;
      const dx = p.pos.x - ballPos.x;
      const dz = p.pos.z - ballPos.z;
      const d = dx * dx + dz * dz;
      if (p.isGK) {
        if (p.stunTimer <= 0 && d < bestAwakeGkD) { bestAwakeGkD = d; bestAwakeGk = p; }
        if ((!bestGk || d < bestGkD)) { bestGkD = d; bestGk = p; }
        if (!includeGK) continue;
      }
      if (d < bestFieldD) { bestFieldD = d; bestField = p; }
      if (p.stunTimer <= 0 && d < bestAwakeD) { bestAwakeD = d; bestAwake = p; }
    }
    const best = bestAwake || bestField;
    if (best) return best;
    // Si no queda ningun jugador de campo vivo, el arquero es la ultima opcion.
    return bestAwakeGk || bestGk;
  }

  switchPlayer(slot, force = false) {
    const entry = this.humanEntries.find((e) => e.slot === slot);
    if (!entry || !entry.player) return false;
    const current = entry.player;
    // No se cambia si el jugador actual tiene la pelota; sí se puede cambiar
    // si la tiene un compañero, en defensa o con la pelota suelta.
    if (!force && this.possessionOwner === current && current.stunTimer <= 0 && !current.dead) return false;
    // Con la pelota cerca del área propia, LT también permite tomar al arquero.
    let includeGK = false;
    if (!force && !current.isGK) {
      const ownX = -current.team.attack * COURT.halfL;
      const nearOwnGoal = Math.hypot(this.ball.pos.x - ownX, this.ball.pos.z) < 11;
      includeGK = nearOwnGoal;
    }
    const best = this.findSwitchTarget(slot, includeGK);
    if (!best) return false;
    const ok = this._assignControl(slot, best);
    if (ok) this.autoSwitchLock[slot] = 1.6;
    return ok;
  }

  // Asigna el control de un slot a un jugador concreto.
  _assignControl(slot, target, quiet = false) {
    const entry = this.humanEntries.find((e) => e.slot === slot);
    if (!entry || !entry.player || !target || target.dead || entry.player === target) return false;
    // No le robamos el jugador a otro humano del mismo equipo.
    if (this.humanEntries.some((e) => e.slot !== slot && e.player === target)) return false;
    const current = entry.player;
    this._setTag(current, -1);
    current.humanSlot = -1;
    current.isHuman = false;
    current.aiIntent = NEUTRAL;
    current.aiTimer = 0;
    target.humanSlot = slot;
    target.isHuman = true;
    target.aiIntent = NEUTRAL;
    target.switchFlash = 0.55;
    this._setTag(target, slot);
    entry.player = target;
    if (this.ui) {
      this.ui.setHumanCards(this.humanEntries);
      if (!quiet) this.ui.toast(`P${slot + 1} → ${target.cfg.full}`);
    }
    if (!quiet) {
      this.audio.ui();
      this.input.rumble(slot, 0.22, 0.14, 55);
    }
    return true;
  }

  // Auto-control con un solo humano por equipo:
  // - Con la pelota, pasa al compañero que la tiene.
  // - Sin la pelota (defendiendo o pelota suelta), pasa automáticamente
  //   al jugador de campo más cercano a la pelota, con histéresis para
  //   que no parpadee entre jugadores. LT/LB sigue funcionando manual.
  maybeAutoControl() {
    if (this.audioSettings && this.audioSettings.autoSwitch === false) return;
    for (let team = 0; team < 2; team++) {
      // Conteo manual: evita filter()+closure en cada paso fijo de simulación.
      let humanCount = 0;
      let entry = null;
      for (let i = 0; i < this.humanEntries.length; i++) {
        const e = this.humanEntries[i];
        if (e.team === team) { humanCount++; entry = e; }
      }
      if (humanCount !== 1) continue;
      const current = entry.player;
      if (!current) continue;
      const currentBad = current.dead || current.stunTimer > 0.1;
      if ((this.autoSwitchLock?.[entry.slot] || 0) > 0 && !currentBad) continue;
      const owner = this.possessionOwner;
      const teamHasBall = !!owner && !owner.dead && owner.teamId === team && this.possessionTeam === team;
      if (teamHasBall) {
        if (owner.isGK) continue;
        if (this.possessionHold < 0.3) continue;
        if (this.time - this.lastAutoControlAt < 1.0) continue;
        if (current === owner || owner.humanSlot >= 0) continue;
        // Si ya estás al lado de la pelota, no hace falta saltar de jugador.
        if (dist2(current.pos, owner.pos) < 1.2) continue;
        if (this._assignControl(entry.slot, owner, true)) {
          this.lastAutoControlAt = this.time;
        }
        continue;
      }
      // Defendiendo o pelota suelta: al más cercano a la pelota.
      if (this.time - this.lastAutoSwitchAt < 0.55) continue;
      if (current.tackleTimer > 0 || current.dashTimer > 0 || current.charging || current.crossMode) continue;
      const best = this.findSwitchTarget(entry.slot);
      if (!best) continue;
      const curDist = dist2(current.pos, this.ball.pos);
      const bestDist = dist2(best.pos, this.ball.pos);
      if (currentBad || bestDist + 1.1 < curDist) {
        if (this._assignControl(entry.slot, best, true)) {
          this.lastAutoSwitchAt = this.time;
        }
      }
    }
  }

  _shotAimTarget(p) {
    const goalX = p.team.attack * COURT.halfL;
    const centerZ = clamp(
      -this.ball.pos.z * 0.7,
      -COURT.goalW + 0.55,
      COURT.goalW - 0.55
    );
    let targetZ = centerZ;
    const it = p.aiIntent;
    if (p.humanSlot >= 0 && it) {
      const al = Math.hypot(it.mx || 0, it.mz || 0);
      if (al > 0.25) {
        const cgx = goalX - this.ball.pos.x;
        const cgz = centerZ - this.ball.pos.z;
        const cl = Math.hypot(cgx, cgz) || 1;
        const cNx = cgx / cl, cNz = cgz / cl;
        const latX = -cNz, latZ = cNx;
        let side = (it.mx / al) * latX + (it.mz / al) * latZ;
        if (this.audioSettings && this.audioSettings.aimAssist) side = (side >= 0 ? 1 : -1) * 0.88;
        targetZ = clamp(
          centerZ + side * (COURT.goalW - 0.7),
          -COURT.goalW + 0.55,
          COURT.goalW - 0.55
        );
      }
    }
    const out = this._shotAim || (this._shotAim = { x: 0, y: 1.18, z: 0 });
    out.x = goalX - p.team.attack * 0.12;
    out.y = 1.18;
    out.z = targetZ;
    return out;
  }

  updateTargetIndicators() {
    for (const ring of this.targetRings) ring.visible = false;
    for (const arrow of this.targetArrows) arrow.visible = false;
    for (const mark of this.aimMarks) mark.visible = false;
    for (const cone of this.aimCones) cone.visible = false;
    if (this.state !== 'play') return;
    for (const e of this.humanEntries) {
      const p = e.player;
      if (!p || p.dead) continue;
      let target = null;
      let isSwitch = false;
      if (this.possessionTeam === p.teamId) {
        // Con pelota: el receptor del pase.
        if (!p.charging && this.ballNear(p, 1.95)) {
          target = this.findPassTarget(p, p.aiIntent);
        }
      } else {
        // Defendiendo o pelota suelta: a quién pasaría el control con LT.
        target = this.findSwitchTarget(e.slot);
        isSwitch = true;
      }
      if (target) {
        const ring = this.targetRings[e.slot];
        ring.position.set(target.pos.x, 0.035, target.pos.z);
        ring.visible = true;
        const pulse = Math.sin(this.time * 5 + e.slot);
        ring.material.opacity = 0.42 + pulse * 0.12;
        ring.scale.setScalar(1 + pulse * 0.05);
        if (isSwitch) {
          const arrow = this.targetArrows[e.slot];
          arrow.visible = true;
          arrow.position.set(target.pos.x, 3.05 + Math.sin(this.time * 6 + e.slot) * 0.09, target.pos.z);
          arrow.material.opacity = 0.78 + pulse * 0.14;
          arrow.scale.set(0.62, 0.62, 1);
        }
      }

      // Mira de tiro mientras cargás X con la pelota.
      if (p.charging && p.charge > 0.02 && this.ballNear(p, 1.95)) {
        const mark = this.aimMarks[e.slot];
        if (mark) {
          const aim = this._shotAimTarget(p);
          mark.position.set(aim.x, aim.y, aim.z);
          const pulse = 1 + Math.sin(this.time * 9 + e.slot) * 0.06;
          const s = (0.62 + p.charge * 0.42) * pulse;
          mark.scale.set(s, s, 1);
          mark.material.opacity = 0.55 + p.charge * 0.4;
          mark.visible = true;
        }
      }

      // Cono de alcance para objeto o plancha mientras cargás B.
      if (p.crossMode) {
        const cone = this.aimCones[e.slot];
        if (!cone) continue;
        let range, arc, color;
        if (p.crossMode === 'item' && p.item && ITEMS[p.item]) {
          const def = ITEMS[p.item];
          range = def.range * (1 + Math.max(0, p.actionCharge - 0.4) * 0.22);
          arc = def.arc;
          color = ITEM_HEX[p.item] ?? 0xffffff;
        } else if (p.crossMode === 'tackle') {
          const ch = clamp(p.actionCharge, 0, 1);
          range = (13.5 + ch * 1.15 * 4.5) * (0.24 + ch * 0.26);
          arc = 0.55;
          color = SLOT_COLORS[e.slot];
        } else {
          continue;
        }
        const al = Math.hypot(p.aimX || 0, p.aimZ || 0);
        const dx = al > 0.25 ? p.aimX / al : Math.sin(p.face);
        const dz = al > 0.25 ? p.aimZ / al : Math.cos(p.face);
        updateConeMesh(cone, range, arc);
        cone.position.set(p.pos.x, 0.04, p.pos.z);
        cone.rotation.y = Math.atan2(dx, dz);
        cone.material.color.setHex(color);
        cone.material.opacity = 0.17 + p.actionCharge * 0.12;
        cone.visible = true;
      }
    }
  }

  hideTargetIndicators() {
    for (const ring of this.targetRings) ring.visible = false;
    for (const arrow of this.targetArrows) arrow.visible = false;
    for (const mark of this.aimMarks) mark.visible = false;
    for (const cone of this.aimCones) cone.visible = false;
  }

  _setTag(p, slot) {
    const parts = p.group.userData.parts;
    if (parts.tag) {
      p.group.remove(parts.tag);
      if (parts.tag.material.map) parts.tag.material.map.dispose();
      parts.tag.material.dispose();
    }
    const tagColor = slot >= 0
      ? SLOT_CSS[slot]
      : (TEAMS[p.teamId].accent === 0xffd23f ? '#ffd23f' : '#38e8ff');
    const tag = makeNameTag(slot >= 0 ? `P${slot + 1}` : '', tagColor);
    tag.position.y = 2.36;
    tag.visible = slot >= 0;
    tag.scale.set(1.35, 0.5, 1);
    p.group.add(tag);
    parts.tag = tag;
    const owned = p.group.userData?.owned;
    if (owned) {
      if (tag.geometry) owned.geometries.push(tag.geometry);
      owned.materials.push(tag.material);
      if (tag.material?.map) owned.textures.push(tag.material.map);
    }
  }

  // ---------------------------------------------------------
  placeMenuFormation() {
    for (let t = 0; t < 2; t++) {
      const list = this.teams[t];
      const atk = TEAMS[t].attack;
      const base = [
        { x: 4.2, z: -3.2 }, { x: 4.2, z: 3.2 }, { x: 7.6, z: 0 },
        { x: 10.6, z: -1.2 }, { x: 14.2, z: 0 },
      ];
      list.forEach((p, i) => {
        p.place(-atk * base[i].x, base[i].z, Math.atan2(atk, 0));
      });
    }
    this.ball.reset();
    this.ball.group.position.set(0, 0.225, 0);
    this.attackDir = 1;
    this.possessionTeam = null;
  }

  spawnInitialItems() {
    for (let i = 0; i < 4; i++) {
      const sp = SPAWNS[i];
      const type = ITEM_POOL[(i * 2 + 1) % ITEM_POOL.length];
      const pk = new Pickup(type, sp, this.scene);
      this.pickups.push(pk);
    }
  }

  clearPickups() {
    for (const p of this.pickups) p.dispose(this.scene);
    this.pickups.length = 0;
  }

  syncPickupFx() {
    let batch = this.pickupFxBatch;
    if (!batch) {
      batch = createPickupFxBatch(16);
      this.pickupFxBatch = batch;
      this.scene.add(batch);
    }
    const fx = batch.userData.fx;
    if (!fx) return;
    const active = [];
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk && pk.active && pk.group && pk.group.parent && pk.group.visible) active.push(pk);
    }
    const prev = this._pickupFxActive || (this._pickupFxActive = []);
    let same = prev.length === active.length;
    if (same) for (let i = 0; i < active.length; i++) if (prev[i] !== active[i]) { same = false; break; }
    if (!same) {
      this._pickupFxActive = active;
      const col = this._pickupFxColor || (this._pickupFxColor = new THREE.Color());
      const max = fx.instanceMatrix.count;
      let idx = 0;
      for (let i = 0; i < active.length && idx < max; i++) {
        const pk = active[i];
        pk.group.updateMatrix();
        fx.setMatrixAt(idx, pk.group.matrix);
        col.setHex(pk.def?.color ?? 0xffffff);
        fx.setColorAt(idx, col);
        idx++;
      }
      fx.count = idx;
      fx.instanceMatrix.needsUpdate = true;
      if (fx.instanceColor) fx.instanceColor.needsUpdate = true;
    }
    this._pickupTimeUniform.value = this.time;
    this.syncPickupBatch();
  }

  _pickupBatchMaterial(srcMat) {
    const mats = this._pickupBatchMats || (this._pickupBatchMats = new Map());
    const solidStd = srcMat.isMeshStandardMaterial && !srcMat.isMeshPhysicalMaterial &&
      !srcMat.map && !srcMat.transparent && srcMat.opacity === 1 && srcMat.alphaTest === 0 &&
      !srcMat.polygonOffset &&
      !(srcMat.emissive && (srcMat.emissive.r + srcMat.emissive.g + srcMat.emissive.b) > 0.001);
    const cleanStd = solidStd;
    const cleanBasic = srcMat.isMeshBasicMaterial && !srcMat.map &&
      !srcMat.transparent && srcMat.opacity === 1 && srcMat.alphaTest === 0 && !srcMat.polygonOffset;
    let key, needColor = false, needUv = false, bakeColor = null;
    if (cleanStd) {
      const metal = (srcMat.metalness ?? 0) >= 0.45;
      const flat = !!srcMat.flatShading;
      key = `stdVC|${metal ? 'm' : 'z'}|${srcMat.side}|${flat ? 1 : 0}`;
      needColor = true;
      if (!srcMat.vertexColors) bakeColor = srcMat.color || null;
      if (!mats.has(key)) {
        const m = new THREE.MeshStandardMaterial({
          vertexColors: true, color: 0xffffff,
          roughness: metal ? 0.32 : 0.68, metalness: metal ? 0.75 : 0.04,
          side: srcMat.side, flatShading: flat,
        });
        mats.set(key, { mat: _patchPickupBatchMaterial(m, this._pickupTimeUniform), needColor: true, needUv: false });
      }
    } else if (cleanBasic) {
      key = `basicVC|${srcMat.side}`;
      needColor = true;
      if (!srcMat.vertexColors) bakeColor = srcMat.color || null;
      if (!mats.has(key)) {
        const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff, side: srcMat.side });
        mats.set(key, { mat: _patchPickupBatchMaterial(m, this._pickupTimeUniform), needColor: true, needUv: false });
      }
    } else {
      key = `orig|${srcMat.uuid}`;
      needColor = !!srcMat.vertexColors;
      needUv = !!srcMat.map;
      if (!mats.has(key)) {
        const m = srcMat.clone();
        mats.set(key, { mat: _patchPickupBatchMaterial(m, this._pickupTimeUniform), needColor, needUv });
      }
    }
    const entry = mats.get(key);
    return { mat: entry.mat, needColor, needUv, bakeColor };
  }

  syncPickupBatch() {
    const active = [];
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk && pk.active && pk.group && pk.group.parent && pk.group.visible) active.push(pk);
    }
    const prev = this._pickupBatchActive;
    let same = prev.length === active.length;
    if (same) for (let i = 0; i < active.length; i++) if (prev[i] !== active[i]) { same = false; break; }
    if (same) return;
    this._pickupBatchActive = active;
    if (!this.pickupBatchGroup) {
      this.pickupBatchGroup = new THREE.Group();
      this.pickupBatchGroup.name = 'pickupBatch';
      this.scene.add(this.pickupBatchGroup);
    }
    const group = this.pickupBatchGroup;
    for (let i = group.children.length - 1; i >= 0; i--) {
      const ch = group.children[i];
      ch.geometry?.dispose?.();
      group.remove(ch);
    }
    if (!active.length) return;
    const buckets = new Map();
    const rz = new THREE.Matrix4().makeRotationZ(0.15);
    for (let i = 0; i < active.length; i++) {
      const pk = active[i];
      const model = pk.model;
      if (!model) continue;
      const baseX = pk.pos.x, baseZ = pk.pos.z;
      const phase = pk.phase - this.time;
      model.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry || Array.isArray(obj.material)) return;
        const cls = this._pickupBatchMaterial(obj.material);
        let g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
        g.applyMatrix4(rz);
        for (const k of Object.keys(g.attributes)) {
          if (k !== 'position' && k !== 'normal' && !(cls.needColor && k === 'color') && !(cls.needUv && k === 'uv')) {
            g.deleteAttribute(k);
          }
        }
        if (!g.attributes.normal) g.computeVertexNormals();
        const n = g.attributes.position.count;
        if (cls.needColor && (cls.bakeColor || !g.attributes.color)) {
          const col = new Float32Array(n * 3);
          const bc = cls.bakeColor;
          const br = bc ? bc.r : 1, bg = bc ? bc.g : 1, bb = bc ? bc.b : 1;
          for (let k = 0; k < n; k++) {
            col[k * 3] = br; col[k * 3 + 1] = bg; col[k * 3 + 2] = bb;
          }
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        }
        if (cls.needUv && !g.attributes.uv) {
          g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        }
        const base = new Float32Array(n * 3);
        const phaseArr = new Float32Array(n);
        phaseArr.fill(phase);
        for (let k = 0; k < n; k++) {
          base[k * 3] = baseX; base[k * 3 + 1] = 0; base[k * 3 + 2] = baseZ;
        }
        g.setAttribute('aBase', new THREE.BufferAttribute(base, 3));
        g.setAttribute('aPhase', new THREE.BufferAttribute(phaseArr, 1));
        g.morphAttributes = {};
        const key = cls.mat.uuid;
        let bucket = buckets.get(key);
        if (!bucket) buckets.set(key, bucket = { cls, geos: [] });
        bucket.geos.push(g);
      });
    }
    for (const bucket of buckets.values()) {
      const geos = bucket.geos;
      if (!geos.length) continue;
      let merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!merged) merged = geos[0];
      if (geos.length > 1 && merged) {
        for (let i = 0; i < geos.length; i++) if (geos[i] !== merged) geos[i].dispose();
      }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, bucket.cls.mat);
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.noMerge = true;
      group.add(mesh);
    }
  }

  syncPlayerShadows() {
    let batch = this.playerShadowBatch;
    if (!batch) {
      batch = new THREE.InstancedMesh(
        new THREE.CircleGeometry(0.47, 20),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
        16
      );
      batch.frustumCulled = false;
      batch.castShadow = false;
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.count = 0;
      this.playerShadowBatch = batch;
      this.scene.add(batch);
    }
    const dummy = this._shadowDummy || (this._shadowDummy = new THREE.Object3D());
    const world = this._shadowWorld || (this._shadowWorld = new THREE.Matrix4());
    let idx = 0;
    const max = batch.instanceMatrix.count;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (!p || !p.group || !p.group.parent || !p.group.visible || idx >= max) continue;
      p.group.updateMatrix();
      dummy.position.set(0, 0.012, 0);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(p.bodyScale || 1);
      dummy.updateMatrix();
      world.multiplyMatrices(p.group.matrix, dummy.matrix);
      batch.setMatrixAt(idx++, world);
    }
    // Sombra de la pelota en el mismo InstancedMesh (sigue en el piso).
    const ball = this.ball;
    if (ball && ball.pos && ball.group?.visible && ball.shadow?.visible && idx < max) {
      dummy.position.set(ball.pos.x, 0.012, ball.pos.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1 + ball.pos.y * 0.18);
      dummy.updateMatrix();
      batch.setMatrixAt(idx++, dummy.matrix);
    }
    batch.count = idx;
    batch.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------
  startMatch() {
    if (this.input.touchDevice && this.input.joinedCount === 0) {
      this.enableTouchPlayer();
    }
    if (this.input.joinedCount === 0 && !this.input.touchDevice) {
      // Arranque rápido: si nadie se unió todavía, JUGAR / ENTER entra como P1.
      if (!this.input.slots[0]) this.input.slots[0] = { type: 'key', km: 0 };
      this.onJoin(0);
    }
    if (this.input.joinedCount === 0) {
      this.ui?.denyStart();
      this.audio.ui();
      return;
    }
    if (this.gameMode === 'copa') {
      this.refreshCup(false);
      if (!this.tournament) {
        this.ui?.denyStart();
        this.audio.ui();
        return;
      }
      if (this.tournament.done) this.setupCup(false);
      this.syncCupTeams(false);
    }
    const practice = this.gameMode === 'practice';
    this.assignHumans();
    this.applyWeather(true);
    this.lightningTimer = rand(3.2, 6.5);
    this.adaptiveMod = 1;
    this.applyAISettings();
    const penaltyMode = this.gameMode === 'penales';
    this.momentumTeam = -1;
    this.momentumTimer = 0;
    this.momentumChain = 0;
    this.lastParedAt = -10;
    this.counterTeam = -1;
    this.counterTimer = 0;
    this.lastCounterAt = -10;
    this.crowdGiftTimer = rand(18, 28);
    this.score = [0, 0];
    this.matchTime = (practice || penaltyMode) ? 0 : this.matchDuration;
    this._lastTickSecond = 99;
    this.sudden = false;
    this.input.joinEnabled = false;
    this.time = 0;
    this.lastAutoControlAt = -10;
    this.lastAutoSwitchAt = -10;
    this.autoSwitchLock = [0, 0, 0, 0];
    this.sponsorAd = (practice || penaltyMode) ? null : pick(SPONSORS);
    this.sponsorTimer = (practice || penaltyMode) ? 0 : 1.6;
    this.fartZones.length = 0;
    for (const ring of this.fartRings) ring.visible = false;
    this.clearTripZones();
    this.audio.commentReset();
    this.fx.clearBlood?.();
    this.fx.clearDamage?.();
    this.clearStreaker();
    this.clearProjectiles();
    this.clearBirds();
    this.birdTimer = practice ? rand(6, 12) : rand(10, 22);
    this.streakerTimer = practice ? 999 : rand(28, 48);
    this._resetReplayRecord();
    this.replayFrames = null;
    this.replay = false;
    this.dogTimer = practice ? 5 : rand(18, 32);
    this.crowdChantTimer = rand(4, 9);
    this.lastStreakerAt = -99;
    this.resetDog();
    this.clearNurses();
    this.penalty = null;
    this.penaltyResult = null;
    this.penaltyWinner = null;
    this.possessionSeconds = [0, 0];
    this.lastPass = null;
    this.penaltyAim.visible = false;
    this.ui?.updatePenalty?.(null);

    for (const p of this.players) p.reset(0, 0, p.face);
    this.clearPickups();
    this.spawnInitialItems();

    const savedCam = this.audioSettings?.camMode;
    const savedCamNum = savedCam === 'auto' || savedCam === '' || savedCam === undefined ? NaN : Number(savedCam);
    this.rig.setMode(Number.isInteger(savedCamNum) && savedCamNum >= 0 && savedCamNum < CAMERA_MODES.length
      ? savedCamNum
      : (this.input.joinedCount <= 2 ? 1 : 0));
    this.ui?.setCameraMode(this.rig.mode);
    this.ui?.hideMenu();
    this.ui?.hideEnd();
    this.ui?.showHud(true);

    if (penaltyMode) {
      this.audio?.setVenueAmbience?.(this.venue);
      this.ui?.setScore([0, 0], 0, false);
      this.startPenalties(true);
      return;
    }

    this.kickoff(true);
    this.audio?.setVenueAmbience?.(this.venue);
    if (this.venue === 'palogrande') {
      const who = this.humanEntries[0]?.player?.cfg.full || this.players[0]?.cfg.full || 'Vitor Tolo';
      const line = `A ${who} le gusta jugar en el Palo Grande`;
      this.say(line, 'PALO GRANDE · LA CANCHA DEL PALO', 'info');
      this.audio?.voice?.say(`${line}.`, { priority: 2, rate: 1.05, pitch: 0.82 });
    } else {
      this.audio?.voice?.venue?.(this.venue);
    }
    if (!Array.isArray(this.records.venuesVisited)) this.records.venuesVisited = [];
    if (!this.records.venuesVisited.includes(this.venue)) {
      this.records.venuesVisited.push(this.venue);
      if (this.records.venuesVisited.length >= VENUES.length) this.unlockAchievement('viajero');
      this.saveSettings();
    }
    if (practice && !this.tutorial) this.startChallenge(0);
    else { this.challenge = null; this.ui?.updateChallenge?.(null); }
    if (this.tutorial) this.ui?.updateTutorial?.(this.tutorial);
  }

  kickoff(first = false) {
    this.input.clearTouch();
    this.state = 'countdown';
    this.stateTime = 0;
    this.countdown = first ? 3.0 : 2.0;
    this.lastCount = 99;
    this._lastTickSecond = 99;
    this.ui?.hideGoal();
    this.ui?.hideReplay();
    this.ui?.hideCountdown();
    this.pendingEnd = false;
    this.hitStop = 0;
    this.possessionTeam = null;
    this.possessionOwner = null;
    this.possessionHold = 0;
    this._resetReplayRecord();
    this.recordTimer = 0;
    this.playClock = 0;
    this.replayFrames = null;
    this.replay = false;
    this.clearStreaker();
    this.clearProjectiles();
    this.clearBirds();
    this.resetDog();
    this.dogTimer = this.gameMode === 'practice' ? 5 : rand(18, 32);

    for (let t = 0; t < 2; t++) {
      const atk = TEAMS[t].attack;
      const spots = [
        { x: -2.9, z: -3.0 }, { x: -2.9, z: 3.0 }, { x: -6.6, z: 0 },
        { x: -10.2, z: -1.2 }, { x: -15.9, z: 0 },
      ];
      this.teams[t].forEach((p, i) => {
        if (p.dead) return;
        const sx = atk * spots[i].x;
        const sz = spots[i].z * (t === 0 ? 1 : -1);
        p.place(sx, sz, Math.atan2(atk, 0));
      });
    }
    this.ball.reset();
    this.attackDir = 1;
    for (const p of this.players) {
      p._drawHp();
      p.group.userData.parts.tag.visible = p.humanSlot >= 0 && !p.dead;
      p.deadMark.visible = p.dead;
    }
    this.audio.whistle(false);
  }

  // ---------------------------------------------------------
  momentumSpeedMult(teamId) {
    if (this.momentumTeam !== teamId || this.momentumTimer <= 0) return 1;
    return 1.06 + Math.min(2, Math.max(0, this.momentumChain - 1)) * 0.015;
  }

  momentumShotMult(teamId) {
    if (this.momentumTeam !== teamId || this.momentumTimer <= 0) return 1;
    return 1.08 + Math.min(2, Math.max(0, this.momentumChain - 1)) * 0.03;
  }

  counterSpeedMult(teamId) {
    if (this.counterTeam !== teamId || this.counterTimer <= 0) return 1;
    return 1.10;
  }

  setCounter(teamId) {
    if (this.gameMode === 'practice' || this.state === 'penalties') return;
    if (this.counterTeam === teamId && this.counterTimer > 4) return;
    this.counterTeam = teamId;
    this.counterTimer = 6;
    this.lastCounterAt = this.time;
    this.audio?.commentCounter?.(this.time);
  }

  setMomentum(teamId) {
    if (this.gameMode === 'practice' || this.state === 'penalties') return;
    const same = this.momentumTeam === teamId && this.momentumTimer > 0;
    this.momentumTeam = teamId;
    this.momentumChain = same ? Math.min(3, this.momentumChain + 1) : 1;
    this.momentumTimer = 10 + this.momentumChain * 1.5;
    this.audio?.commentMomentum?.(TEAMS[teamId]?.short || TEAMS[teamId]?.name || 'EL BARRIO', this.time);
  }

  scoreGoal(teamId) {
    if (this.state !== 'play') return;
    const scorer = this.ball.lastTouch;
    const own = scorer ? scorer.teamId !== teamId : false;
    this.score[teamId]++;
    this.setMomentum(teamId);
    if (scorer) {
      scorer.stats.goals++;
      scorer.celebrateTimer = 1.45;
    }
    if (scorer && !own && this.lastPass && this.lastPass.player &&
        this.lastPass.player !== scorer && this.lastPass.player.teamId === scorer.teamId &&
        this.time - this.lastPass.at < 8) {
      const passer = this.lastPass.player;
      passer.stats.assists = (passer.stats.assists || 0) + 1;
      if (passer.humanSlot >= 0 && passer.stats.assists >= 3) this.unlockAchievement('asistidor');
      this.say('¡ASISTENCIA!', `${passer.cfg.name} se la puso a ${scorer.cfg.name}`, 'info');
      this.audio?.voice?.say(`¡Asistencia de ${passer.cfg.full} para ${scorer.cfg.full}!`, { priority: 2, rate: 1.08, pitch: 0.86 });
      if (this.gameMode === 'practice' && passer.humanSlot >= 0) this.onChallengeEvent?.('asistencias', 1);
    }
    this.lastPass = null;
    if (this.gameMode === 'practice' && this.humanEntries[0]?.team === teamId) this.onChallengeEvent('goles', 1);
    const celMate = this.teams[teamId].find((p) => p !== scorer && !p.isGK && !p.dead);
    if (celMate) celMate.celebrateTimer = 1.2;
    this.goalTeam = teamId;
    this.goalScorer = scorer;
    this.goalSide = this.ball.pos.x > 0 ? 1 : 0;

    const name = scorer ? scorer.cfg.full : 'Alguien';
    const named = own ? `¡GOL EN PROPIA DE ${name}!` : `¡GOOOL DE ${name}!`;
    const text = own ? '¡QUÉ DESASTRE!' : pick(GOAL_PHRASES);
    this.say(text, named, 'goal');
    if (scorer && !own) {
      const g = scorer.stats.goals;
      if (g === 2) {
        this.say('¡DOBLETE!', `${scorer.cfg.full} va por el hat-trick`, 'goal');
        this.audio?.voice?.say(`¡Doblete de ${scorer.cfg.full}!`, { priority: 3, rate: 1.06, pitch: 0.86 });
      } else if (g >= 3) {
        this.say('¡HAT-TRICK!', `${scorer.cfg.full} se despachó con tres`, 'goal');
        this.audio?.voice?.say(`¡Hat-trick de ${scorer.cfg.full}!`, { priority: 3, rate: 1.08, pitch: 0.9 });
      }
      if (scorer.humanSlot >= 0) {
        this.unlockAchievement('primerGol');
        if (g >= 3) this.unlockAchievement('hatTrick');
      }
    }

    this.audio.goal();
    let goalTaunt = null;
    const beatenGk = this.teams[1 - teamId].find((p) => p.isGK);
    if (!own && beatenGk && !beatenGk.dead && dist2(beatenGk.pos, this.ball.pos) < 4.5) {
      goalTaunt = '¡Manos de mantequilla!';
    }
    this.audio.commentGoal(name, own, this.time, goalTaunt);
    if (!own && this.gameMode !== 'practice') {
      const rivalScore = this.score[1 - teamId];
      const nowScored = this.score[teamId];
      const beforeScored = nowScored - 1;
      let mood = null;
      if (nowScored - rivalScore >= 3) mood = 'paliza';
      else if (nowScored === rivalScore && this.matchTime > 0 && this.matchTime <= 20) mood = 'empateAgonico';
      else if (beforeScored < rivalScore && nowScored > rivalScore) mood = 'voltereta';
      if (mood) this.audio?.commentMood?.(mood, this.time);
    }
    this.audio.stopMusic();
    for (const e of this.humanEntries) this.input.rumble(e.slot, 0.6, 0.85, 350);
    this.haptic([35, 40, 90]);
    this.audio.crowdSwell(1);
    this.camera.addTrauma(1);
    this.rig.punchFov(7);
    this.excitement = 1;
    if (!this.streaker && chance(0.45)) this.streakerTimer = Math.min(this.streakerTimer, rand(1.5, 3.2));
    this.fx.goalConfetti(
      { x: this.ball.pos.x > 0 ? COURT.halfL - 0.5 : -COURT.halfL + 0.5, y: 1.2, z: clamp(this.ball.pos.z, -2, 2) },
      TEAMS[teamId].color
    );
    this.fx.wave(this.ball.pos, TEAMS[teamId].color, 8, 0.1);
    this.ui?.flash(TEAMS[teamId].css, own ? 0.32 : 0.55);
    this.ui?.showGoal(name, teamId, own);
    this.ui?.setScore(this.score, this.matchTime, this.sudden);

    this.input.clearTouch();
    this.state = 'goal';
    this.stateTime = 0;
    this.hitStop = 0.09;
    this.pendingEnd = this.sudden;

    // último frame: que la repetición muestre la pelota entrando
    this._captureReplayFrame();
    this._snapshotReplay();
  }

  _resetReplayRecord() {
    if (!this.record) this.record = [];
    this.record.length = 0;
    this._recHead = 0;
    this._recFramesCap = 180;
    if (!this._recFramePool) this._recFramePool = [];
  }

  _makeReplayFrame() {
    const players = this.players;
    const frame = {
      t: 0,
      ball: new Float32Array(3),
      p: new Array(players.length),
      dog: null,
      _dog: new Float32Array(5),
    };
    for (let i = 0; i < players.length; i++) frame.p[i] = new Float32Array(24);
    return frame;
  }

  _captureReplayFrame() {
    const rec = this.record;
    const cap = this._recFramesCap || 180;
    let frame;
    if (rec.length < cap) {
      const pool = this._recFramePool || (this._recFramePool = []);
      if (pool.length > rec.length) {
        frame = pool[rec.length];
      } else {
        frame = this._makeReplayFrame();
        pool.push(frame);
      }
      rec.push(frame);
    } else {
      frame = rec[this._recHead];
      this._recHead = (this._recHead + 1) % cap;
    }
    frame.t = this.playClock;
    const bp = this.ball.pos;
    frame.ball[0] = bp.x; frame.ball[1] = bp.y; frame.ball[2] = bp.z;
    const players = this.players;
    const poses = frame.p;
    if (poses.length !== players.length) {
      while (poses.length < players.length) poses.push(new Float32Array(24));
      poses.length = players.length;
    }
    for (let i = 0; i < players.length; i++) players[i].replayPoseInto(poses[i]);
    const dog = this.dog;
    if (dog.active) {
      const d = frame._dog;
      d[0] = dog.x; d[1] = dog.z; d[2] = dog.fx; d[3] = dog.fz; d[4] = dog.dead ? 1 : 0;
      frame.dog = d;
    } else {
      frame.dog = null;
    }
  }

  _snapshotReplay() {
    const rec = this.record;
    const total = rec.length;
    const cap = this._recFramesCap || 180;
    const keep = Math.min(total, Math.max(40, Math.floor(4.2 / this._recordInterval)));
    const frames = this._replayOrder || (this._replayOrder = []);
    frames.length = 0;
    if (total < cap) {
      for (let i = total - keep; i < total; i++) frames.push(rec[i]);
    } else {
      const start = (this._recHead - keep + total) % total;
      for (let i = 0; i < keep; i++) frames.push(rec[(start + i) % total]);
    }
    this.replayFrames = keep >= 8 ? frames : null;
  }

  startReplay() {
    if (!this.replayFrames || this.replayFrames.length < 8) {
      this.afterGoal();
      return;
    }
    this.state = 'replay';
    this.stateTime = 0;
    this.replayTime = 0;
    this.replay = true;
    this.hitStop = 0;
    for (const p of this.players) {
      p.group.userData.parts.tag.visible = false;
      p.group.userData.parts.chargeRing.visible = false;
      p.group.userData.parts.ring.material.opacity = 0;
      p.deadMark.visible = false;
      p.hpBar.visible = false;
      p.coverShield.visible = false;
      p.selectorRing.visible = false;
      p.selectorArrow.visible = false;
    }
    if (this.streaker) this.streaker.group.visible = false;
    this.dogTag.visible = false;
    this.dogHpBar.visible = false;
    if (this.dog.active) this.dogGroup.visible = true;
    this._dogReplayDead = false;
    this.ui?.hideGoal();
    this.ui?.hideBanner();
    this.ui?.showReplay();
    this.audio.stopMusic();
    this.ball.trail && this.fx.clearTrail(this.ball.trail);
  }

  updateReplay(dt) {
    // Arranca normal y frena cerca del gol para que se vea la definición.
    const before = clamp(this.replayTime / this.replayDuration, 0, 1);
    this.replayTime += dt * (before < 0.6 ? 1 : 0.55);
    const frames = this.replayFrames;
    const first = frames[0];
    const last = frames[frames.length - 1];
    const t0 = last.t - 3.6;
    const span = Math.max(0.1, last.t - t0);
    const p = clamp(this.replayTime / this.replayDuration, 0, 1);
    const targetT = t0 + span * p;
    let idx = 0;
    while (idx < frames.length - 2 && frames[idx + 1].t < targetT) idx++;
    const a = frames[idx];
    const b = frames[Math.min(frames.length - 1, idx + 1)];
    const k = b.t > a.t ? clamp((targetT - a.t) / (b.t - a.t), 0, 1) : 0;

    this.ball.pos.set(
      a.ball[0] + (b.ball[0] - a.ball[0]) * k,
      a.ball[1] + (b.ball[1] - a.ball[1]) * k,
      a.ball[2] + (b.ball[2] - a.ball[2]) * k
    );
    this.ball.group.position.copy(this.ball.pos);
    const replayPlayers = this.players;
    for (let i = 0; i < replayPlayers.length; i++) {
      const pl = replayPlayers[i];
      const pa = a.p[i];
      const pb = b.p[i] || pa;
      const parts = pl.group.userData.parts;
      pl.group.position.set(replayVal(pa, pb, 0, k), 0, replayVal(pa, pb, 1, k));
      pl.group.rotation.y = replayVal(pa, pb, 2, k);
      parts.bodyGroup.rotation.x = replayVal(pa, pb, 3, k);
      parts.bodyGroup.rotation.y = replayVal(pa, pb, 4, k);
      parts.bodyGroup.rotation.z = 0;
      parts.bodyGroup.position.y = replayVal(pa, pb, 5, k);
      if (pl.rig) {
        pl.applyReplayRig(pa, pb, k);
        parts.stars.visible = false;
      } else {
        parts.leftThigh.rotation.x = replayVal(pa, pb, 6, k);
        parts.rightThigh.rotation.x = replayVal(pa, pb, 7, k);
        parts.leftShin.rotation.x = replayVal(pa, pb, 8, k);
        parts.rightShin.rotation.x = replayVal(pa, pb, 9, k);
        parts.leftUpperArm.rotation.x = replayVal(pa, pb, 10, k);
        parts.rightUpperArm.rotation.x = replayVal(pa, pb, 11, k);
        parts.leftUpperArm.rotation.z = replayVal(pa, pb, 12, k);
        parts.rightUpperArm.rotation.z = replayVal(pa, pb, 13, k);
        parts.leftForearm.rotation.x = replayVal(pa, pb, 14, k);
        parts.rightForearm.rotation.x = replayVal(pa, pb, 15, k);
        parts.head.rotation.x = replayVal(pa, pb, 16, k);
        parts.stars.visible = !!replayVal(pa, pb, 17, k);
      }
      parts.ring.material.opacity = 0;
      pl.coverShield.visible = false;
      pl.selectorRing.visible = false;
      pl.selectorArrow.visible = false;
      pl.deadMark.visible = false;
      pl.hpBar.visible = false;
    }

    const da = a.dog;
    const db = b.dog || da;
    if (da) {
      const dog = this.dog;
      dog.x = replayVal(da, db, 0, k); dog.z = replayVal(da, db, 1, k);
      dog.fx = replayVal(da, db, 2, k); dog.fz = replayVal(da, db, 3, k);
      dog.pos.set(dog.x, 0, dog.z);
      dog.dead = replayVal(da, db, 4, k) > 0.5;
      dog.active = true;
      this.dogGroup.visible = true;
      this.dogGroup.position.set(dog.x, this.dogRig ? 0 : (dog.dead ? 0.12 : 0), dog.z);
      this.dogGroup.rotation.z = this.dogRig ? 0 : (dog.dead ? Math.PI / 2 : 0);
      this.dogGroup.rotation.y = Math.atan2(-dog.fz, dog.fx);
      if (this.dogRig) {
        if (dog.dead) {
          if (!this._dogReplayDead) {
            this._dogReplayDead = true;
            this.dogRig.once('Death', 0.02, 1);
          }
        } else {
          this._dogReplayDead = false;
          this.dogRig.loop('Gallop', 0.1, 1);
        }
        this.dogRig.update(dt);
      }
    } else {
      this.dogGroup.visible = false;
    }

    if (this.replayTime >= this.replayDuration) {
      this.replay = false;
      this.ui?.hideReplay();
      this.audio.startMusic();
      this.afterGoal();
    }
  }

  skipReplay() {
    if (this.state !== 'replay') return;
    this.replay = false;
    this.ui?.hideReplay();
    this.audio.startMusic();
    this.afterGoal();
  }

  afterGoal() {
    if (this.pendingEnd) {
      this.endMatch();
    } else {
      this.kickoff(false);
    }
  }

  endMatch() {
    this.input.clearTouch();
    this.state = 'ended';
    this.stateTime = 0;
    this.input.joinEnabled = true;
    this.audio.stopMusic();
    this.ui?.hideGoal();
    this.ui?.hideReplay();
    this.ui?.hideCountdown();
    this.clearNurses();
    const penalty = this.penaltyResult;
    const winner = penalty?.winner ?? (this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1);
    let cup = null;
    if (this.gameMode === 'copa' && this.tournament) {
      const t = this.tournament;
      const wasStage = t.stage;
      const humanTeamName = TEAM_PRESETS[t.humanPreset]?.name || TEAMS[t.humanSide]?.name || 'TU EQUIPO';
      const opponentTeamName = TEAMS[1 - t.humanSide]?.name || 'RIVAL';
      const humanWon = winner === t.humanSide;
      let result;
      if (wasStage === 'quarter' || wasStage === 'semi') {
        if (humanWon) {
          t.stage = wasStage === 'quarter' ? 'semi' : 'final';
          t.done = false;
          t.result = 'advanced';
          result = 'advanced';
        } else {
          t.done = true;
          t.result = 'eliminated';
          result = 'eliminated';
        }
      } else {
        t.done = true;
        t.result = humanWon ? 'champion' : 'runnerup';
        result = t.result;
      }
      t.lastMatch = { score: this.score.slice(), result, stage: wasStage };
      this.saveSettings();
      cup = {
        stage: wasStage,
        nextStage: result === 'advanced' ? t.stage : null,
        result,
        humanSide: t.humanSide,
        humanTeam: humanTeamName,
        opponentTeam: opponentTeamName,
        nextOpponent: result === 'advanced' ? (TEAM_PRESETS[this.cupOpponent()]?.name || null) : null,
        champion: result === 'champion',
      };
    }
    if (this.gameMode !== 'practice') {
      const humanTeam = this.humanEntries[0]?.team ?? 0;
      if (cup?.result === 'champion') this.unlockAchievement('campeon');
      if (penalty && winner === humanTeam) this.unlockAchievement('penalero');
      if (winner === humanTeam && this.score[1 - humanTeam] === 0) this.unlockAchievement('muro');
      this.updateRecords(winner, cup);
    }
    const stats = this.players
      .filter((p) => p.humanSlot >= 0)
      .map((p) => ({
        slot: p.humanSlot, name: p.cfg.name, team: p.teamId,
        goals: p.stats.goals, assists: p.stats.assists || 0, hits: p.stats.hits, items: p.stats.items,
        kills: p.stats.kills || 0, deaths: p.stats.deaths || 0,
        saves: p.stats.saves || 0, shots: p.stats.shots || 0,
        hp: Math.round(p.hp), dead: p.dead,
      }));
    const poss = this.possessionSeconds || [0, 0];
    const possTotal = poss[0] + poss[1];
    const teamStats = {
      possessionPct: possTotal > 1 ? [Math.round((poss[0] / possTotal) * 100), Math.round((poss[1] / possTotal) * 100)] : [50, 50],
      shots: [0, 1].map((t) => this.players.filter((p) => p.teamId === t).reduce((a, p) => a + (p.stats.shots || 0), 0)),
      saves: [0, 1].map((t) => this.players.filter((p) => p.teamId === t).reduce((a, p) => a + (p.stats.saves || 0), 0)),
      kills: [0, 1].map((t) => this.players.filter((p) => p.teamId === t).reduce((a, p) => a + (p.stats.kills || 0), 0)),
    };
    this.ui?.showEnd({
      winner, score: this.score, stats, sudden: false, cup, penalty, teamStats,
    });
    this.penalty = null;
    this.ui?.updatePenalty?.(null);
    this.ui?.refreshCup?.();
    this.audio.whistle(true);
    this.audio.horn?.();
    this.audio.crowdSwell(0.8);
    this.ui?.confetti();
  }

  careerRank() {
    const r = this.records || {};
    const ach = Object.keys(r.achievements || {}).length;
    const score = (r.wins || 0) * 2 + (r.goals || 0) * 0.25 + (r.cups || 0) * 5 + ach * 1.5;
    if (score >= 40) return 'LEYENDA DEL BARRIO';
    if (score >= 24) return 'ÍDOLO DEL BARRIO';
    if (score >= 14) return 'CAPITÁN DEL BARRIO';
    if (score >= 6) return 'FIGURA DEL BARRIO';
    return 'PATEADOR DE BARRIO';
  }

  unlockAchievement(id) {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    this.records.achievements = this.records.achievements || {};
    if (this.records.achievements[id]) return false;
    this.records.achievements[id] = true;
    this.saveSettings();
    this.ui?.toast?.(`LOGRO DESBLOQUEADO · ${def.name}`);
    this.ui?.refreshRecords?.();
    return true;
  }

  updateRecords(winner, cup) {
    const r = this.records;
    r.played = (r.played || 0) + 1;
    const humanTeam = this.humanEntries[0]?.team ?? 0;
    if (winner === humanTeam) {
      r.wins = (r.wins || 0) + 1;
      r.streak = (r.streak || 0) + 1;
      r.bestStreak = Math.max(r.bestStreak || 0, r.streak);
    } else {
      r.streak = 0;
    }
    r.goals = (r.goals || 0) + this.score[humanTeam];
    if (cup?.result === 'champion') r.cups = (r.cups || 0) + 1;
    r.history = Array.isArray(r.history) ? r.history : [];
    const historyScore = this.gameMode === 'penales' && this.penaltyResult
      ? this.penaltyResult.score.slice()
      : this.score.slice();
    r.history.unshift({
      teams: [TEAMS[0].short, TEAMS[1].short],
      score: historyScore,
      winner,
      venue: this.venue,
      mode: this.gameMode === 'penales' ? 'penales' : cup ? 'copa' : 'amistoso',
      ts: Date.now(),
    });
    if (r.history.length > 8) r.history.length = 8;
    r.career = r.career || { assists: 0, saves: 0, kills: 0, cleanSheets: 0, penaltiesWon: 0 };
    let matchAssists = 0, matchSaves = 0, matchKills = 0;
    for (const p of this.players) {
      if (p.teamId !== humanTeam) continue;
      matchAssists += p.stats.assists || 0;
      matchSaves += p.stats.saves || 0;
      matchKills += p.stats.kills || 0;
    }
    r.career.assists += matchAssists;
    r.career.saves += matchSaves;
    r.career.kills += matchKills;
    if (winner === humanTeam && this.score[1 - humanTeam] === 0) r.career.cleanSheets++;
    if (this.penaltyResult && this.penaltyResult.winner === humanTeam) r.career.penaltiesWon++;
    this.saveSettings();
    this.ui?.refreshRecords?.();
  }

  rematch() {
    if (this.netClient) { this.ui?.toast('ESPERÁ QUE EL HOST PIDA REVANCHA'); return; }
    if (this.input.joinedCount === 0) return;
    this.ui?.hideEnd();
    this.startMatch();
  }

  toMenu() {
    if (this.netHost || this.netClient) this.net?.stop?.(false);
    this.netHost = false;
    this.netClient = false;
    this._netSnap = null;
    this.input.clearTouch();
    this.state = 'menu';
    this.stateTime = 0;
    this.input.joinEnabled = true;
    this.audio.commentReset();
    this.clearStreaker();
    this.clearProjectiles();
    this.clearBirds();
    this.audio.startMusic();
    this.clearNurses();
    this.clearTripZones();
    this.tutorial = null;
    this.momentumTeam = -1;
    this.momentumTimer = 0;
    this.momentumChain = 0;
    this.lastParedAt = -10;
    this.counterTeam = -1;
    this.counterTimer = 0;
    this.lastCounterAt = -10;
    this.ui?.updateTutorial?.(null);
    this.penalty = null;
    this.penaltyResult = null;
    this.penaltyWinner = null;
    this.penaltyAim.visible = false;
    this.ui?.updatePenalty?.(null);
    this.ui?.hideEnd();
    this.ui?.hideGoal();
    this.ui?.hideReplay();
    this.ui?.showMenu();
    this.ui?.showHud(false);
    this.ui?.setScore([0, 0], this.matchDuration, false);
    this.applyWeather(false);
    if (this.gameMode === 'copa' && this.tournament && !this.tournament.done) {
      this.syncCupTeams(true);
    } else {
      this.ui?.renderLobby(this.lobbyInfo());
      this.ui?.refreshTeamSelects();
      this.ui?.setTeamNames();
    }
    this.ui?.refreshCup?.();
    this.ui?.refreshSettings?.();
    this.assignHumans();
    for (const p of this.players) p.reset(0, 0, p.face);
    this.clearPickups();
    this.spawnInitialItems();
    this._resetReplayRecord();
    this.replayFrames = null;
    this.ball.reset();
    this.placeMenuFormation();
    this.rig.setMode(0);
    this.resetDog();
  }

  togglePause() {
    if (this.state === 'paused') {
      this.state = this.prevState;
      this.ui?.hidePause();
      this.audio.startMusic();
      return;
    }
    if (!['play', 'countdown', 'goal', 'replay', 'penalties'].includes(this.state)) return;
    this.prevState = this.state;
    this.input.clearTouch();
    this.state = 'paused';
    this.ui?.showPause();
    this.audio.stopMusic();
    this.audio.voice?.cancel();
    this.audio.ui();
  }

  cycleCamera() {
    this.rig.cycleMode();
    this.audioSettings.camMode = String(this.rig.mode);
    this.saveSettings();
    this.ui?.setCameraMode(this.rig.mode);
    this.ui?.refreshSettingsPanel?.();
    this.ui?.toast(`CÁMARA: ${CAMERA_MODES[this.rig.mode]?.name || 'CALLE'}`);
    this.audio.ui();
  }

  // ---------------------------------------------------------
  say(text, sub = '', tone = 'normal', narrate = false) {
    this.ui?.showBanner(text, sub, tone);
    this.lastBannerAt = this.time;
    if (narrate) {
      const line = sub ? `${text}. ${sub}` : text;
      this.audio?.voice?.say(line, {
        priority: tone === 'goal' ? 3 : 2,
        rate: 1.06,
        pitch: tone === 'hit' ? 0.78 : tone === 'goal' ? 0.86 : 0.84,
      });
    }
  }

  onDribblePast(dribbler, victim) {
    if (this.time - (this.lastDribbleAt ?? -99) < 0.8) return;
    this.lastDribbleAt = this.time;
    const small = victim && victim.size === 'small';
    const line = small ? '¡Olee Meloyito!' : '¡Oleee Meloyo!';
    this.say(line, `${dribbler.cfg.name} se la pintó a ${victim ? victim.cfg.name : 'la defensa'}`, 'info');
    if (dribbler && !dribbler.dead) dribbler.stamina = Math.min(100, dribbler.stamina + 8);
    if (this.gameMode === 'practice' && dribbler && dribbler.teamId === this.humanEntries[0]?.team) this.onChallengeEvent('dribles', 1);
    this.audio.commentDribble(small, this.time);
    this.audio.crowdSwell(small ? 0.3 : 0.45);
    this.haptic(20);
  }

  haptic(pattern) {
    if (!this.input.touchDevice) return;
    if (this.audioSettings && this.audioSettings.haptics === false) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) { /* sin vibración */ }
  }

  // ---------------------------------------------------------
  //  Multijugador en red: host autoritativo + snapshots al invitado
  // ---------------------------------------------------------
  makeNetSnapshot() {
    const dog = this.dog;
    return {
      state: this.state,
      score: this.score.slice(),
      matchTime: +this.matchTime.toFixed(2),
      sudden: this.sudden,
      countdown: +this.countdown.toFixed(2),
      ball: [+this.ball.pos.x.toFixed(2), +this.ball.pos.y.toFixed(2), +this.ball.pos.z.toFixed(2)],
      ballVel: [+this.ball.vel.x.toFixed(2), +this.ball.vel.y.toFixed(2), +this.ball.vel.z.toFixed(2)],
      goal: this.state === 'goal' ? {
        name: this.goalScorer?.cfg.full || 'Alguien',
        team: this.goalTeam,
        own: this.goalScorer ? this.goalScorer.teamId !== this.goalTeam : false,
      } : null,
      players: this.players.map((p) => ({
        x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), face: +p.face.toFixed(2),
        vx: +p.vel.x.toFixed(2), vz: +p.vel.z.toFixed(2),
        hp: Math.round(p.hp), dead: p.dead ? 1 : 0, stun: +p.stunTimer.toFixed(2),
        cel: +p.celebrateTimer.toFixed(2), item: p.item || '', uses: p.itemUses || 0,
        helmet: p.helmet > 0 ? 1 : 0, cover: p.cover ? 1 : 0, tackle: p.tackleTimer > 0 ? 1 : 0,
      })),
      penalty: this.penalty ? {
        scored: this.penalty.scored.slice(),
        kicks: this.penalty.kicksTaken.slice(),
        turn: this.penalty.turn,
        phase: this.penalty.phase,
        history: this.penalty.history.map((h) => h.slice()),
        kicker: this.penalty.kicker?.cfg?.full || '',
        keeper: this.penalty.keeper?.cfg?.full || '',
        result: this.penalty.result || null,
        sudden: !!this.penalty.sudden,
      } : null,
      penaltyResult: this.penaltyResult ? {
        score: this.penaltyResult.score.slice(),
        winner: this.penaltyResult.winner,
      } : null,
      pickups: this.pickups.map((pk) => [pk.type, +pk.pos.x.toFixed(1), +pk.pos.z.toFixed(1)]),
      dog: dog.active ? {
        x: +dog.x.toFixed(2), z: +dog.z.toFixed(2), fx: +dog.fx.toFixed(2), fz: +dog.fz.toFixed(2),
        dead: dog.dead ? 1 : 0,
      } : null,
    };
  }

  startNetClient(cfg = {}) {
    this.netClient = true;
    this.netHost = false;
    this.gameMode = 'friendly';
    this.venue = cfg.venue || this.venue;
    this.arena?.setVenue?.(this.venue);
    this.audio?.setVenueAmbience?.(this.venue);
    this.weatherMode = cfg.weather || 'noche';
    this.applyWeather(false);
    this.matchDuration = cfg.duration || this.matchDuration;
    this.sideTeamIds = [
      Number.isInteger(cfg.teamA) ? cfg.teamA : 1,
      Number.isInteger(cfg.teamB) ? cfg.teamB : 0,
    ];
    this.applyActiveTeams();
    // En el invitado el humano local es P2 (slot 1, equipo B), igual que en el host.
    this.lobbyTeams = [null, 1, null, null];
    this.buildPlayers();
    this.assignHumans();
    this.state = 'countdown';
    this.prevState = 'play';
    this.countdown = 3;
    this.score = [0, 0];
    this.matchTime = this.matchDuration;
    this.sudden = false;
    this.time = 0;
    this._netSnap = null;
    this._netEnded = false;
    this._netCount = null;
    this._netPickupKey = null;
    this._netDogDead = false;
    this.input.joinEnabled = false;
    this.ui?.hideMenu();
    this.ui?.hideEnd();
    this.ui?.hideGoal();
    this.ui?.hideReplay();
    this.ui?.hideCountdown();
    this.ui?.showHud(true);
    this.ui?.setScore([0, 0], this.matchTime, false);
    this.ui?.setVenueName?.(this.venueInfo());
    this.ui?.refreshSettings?.();
  }

  applyNetSnapshot(snap) {
    if (!this.netClient || !snap) return;
    this._netSnap = snap;
    this.score = [snap.score[0] | 0, snap.score[1] | 0];
    this.matchTime = snap.matchTime;
    this.sudden = !!snap.sudden;
    this.countdown = snap.countdown;
    this.penalty = snap.penalty ? {
      scored: (snap.penalty.scored || [0, 0]).slice(),
      kicksTaken: (snap.penalty.kicks || [0, 0]).slice(),
      turn: snap.penalty.turn || 0,
      phase: snap.penalty.phase || 'ready',
      history: (snap.penalty.history || [[], []]).map((h) => h.slice()),
      kicker: { cfg: { full: snap.penalty.kicker || 'PATEADOR' } },
      keeper: { cfg: { full: snap.penalty.keeper || 'ARQUERO' } },
      result: snap.penalty.result || null,
      sudden: !!snap.penalty.sudden,
    } : null;
    this.penaltyResult = snap.penaltyResult ? {
      score: snap.penaltyResult.score.slice(),
      winner: snap.penaltyResult.winner,
    } : null;
    this.ui?.updatePenalty?.(snap.state === 'penalties' ? this.penalty : null);
    if (snap.state !== this.state) {
      this.state = snap.state;
      if (snap.state === 'goal' && snap.goal) {
        this.goalTeam = snap.goal.team || 0;
        this.ui?.showGoal(snap.goal.name || 'Alguien', this.goalTeam, !!snap.goal.own);
      } else {
        this.ui?.hideGoal();
      }
      if (snap.state === 'replay') this.ui?.showReplay();
      else this.ui?.hideReplay();
      if (snap.state === 'countdown' || snap.state === 'play') {
        this.ui?.hideEnd();
        this._netEnded = false;
      }
      if (snap.state === 'play') {
        this.ui?.hideCountdown();
        this.ui?.hideGoal();
        this.ui?.hideReplay();
      }
      if (snap.state === 'ended' && !this._netEnded) {
        this._netEnded = true;
        const penalty = snap.penaltyResult ? {
          score: snap.penaltyResult.score.slice(),
          winner: snap.penaltyResult.winner,
          history: [],
        } : null;
        const winner = penalty?.winner ?? (this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1);
        this.ui?.hideGoal();
        this.ui?.hideReplay();
        this.ui?.hideCountdown();
        this.ui?.showEnd({ winner, score: this.score.slice(), stats: [], sudden: this.sudden, cup: null, penalty });
        this.ui?.updatePenalty?.(null);
        this.audio.whistle(true);
      }
    }
  }

  updateNetClient(dt) {
    this.weather?.update?.(dt);
    const snap = this._netSnap;
    if (!snap) {
      this.updateCamera(dt);
      return;
    }
    if (this.state === 'countdown') {
      const n = Math.max(1, Math.ceil(snap.countdown));
      if (n !== this._netCount) {
        this._netCount = n;
        this.ui?.showCountdown(String(n));
      }
    } else {
      this._netCount = null;
    }
    const k = 1 - Math.exp(-20 * dt);
    const bx = snap.ball[0], by = snap.ball[1], bz = snap.ball[2];
    this.ball.pos.x += (bx - this.ball.pos.x) * k;
    this.ball.pos.y += (by - this.ball.pos.y) * k;
    this.ball.pos.z += (bz - this.ball.pos.z) * k;
    this.ball.prev.copy(this.ball.pos);
    this.ball.group.position.copy(this.ball.pos);
    this.ball.vel.set(snap.ballVel[0], snap.ballVel[1], snap.ballVel[2]);
    const bsp = Math.hypot(this.ball.vel.x, this.ball.vel.z);
    if (bsp > 0.1) {
      this.ball.spinAxis.set(this.ball.vel.z, 0, -this.ball.vel.x).normalize();
      this.ball.mesh.rotateOnWorldAxis(this.ball.spinAxis, (bsp * dt) / this.ball.radius);
    }
    if (this.ball.trail) {
      if (bsp > 5) {
        this.ball._trailT += dt;
        if (this.ball._trailT > 0.016) {
          this.ball._trailT = 0;
          this.fx.pushTrail(this.ball.trail, this.ball.pos);
        }
      } else if (this.ball.trail.points.length > 0) {
        this.fx.clearTrail(this.ball.trail);
      }
    }
    const kk = 1 - Math.exp(-24 * dt);
    snap.players.forEach((ps, i) => {
      const p = this.players[i];
      if (!p) return;
      p.pos.x += (ps.x - p.pos.x) * kk;
      p.pos.z += (ps.z - p.pos.z) * kk;
      p.vel.set(ps.vx, 0, ps.vz);
      p.face = dampAngle(p.face, ps.face, 18, dt);
      p.dead = !!ps.dead;
      if (p.hp !== ps.hp) {
        p.hp = ps.hp;
        try { p._drawHp(); } catch (e) { /* noop */ }
      }
      p.stunTimer = ps.stun;
      p.celebrateTimer = ps.cel;
      p.cover = !!ps.cover;
      p.tackleTimer = ps.tackle ? 0.12 : 0;
      p.deadMark.visible = p.dead;
      p.hpBar.visible = !p.dead && p.hp < p.maxHp;
      p.stamBar.visible = false;
      const wantItem = ps.item || null;
      if ((p.item || null) !== wantItem || (wantItem && p.itemUses !== ps.uses)) {
        p.setItem(wantItem);
        if (wantItem) p.itemUses = ps.uses;
      }
      if (ps.helmet) {
        if (p.helmet <= 0) {
          p.helmet = 10;
          this._equipHelmetVisual(p);
        }
      } else if (p._helmetMesh) {
        p.helmet = 0;
        this.updateHelmet(p);
      }
      p._updateVisual(dt, Math.hypot(ps.vx, ps.vz));
    });
    const pkey = JSON.stringify(snap.pickups);
    if (pkey !== this._netPickupKey) {
      this._netPickupKey = pkey;
      this.clearPickups();
      for (const it of snap.pickups || []) {
        try { this.pickups.push(new Pickup(it[0], { x: it[1], z: it[2] }, this.scene)); } catch (e) { /* noop */ }
      }
    }
    for (const pk of this.pickups) { if (pk.update) pk.update(dt); }
    if (snap.dog) {
      const dg = snap.dog;
      this.dogGroup.visible = true;
      this.dogGroup.position.set(dg.x, 0, dg.z);
      this.dogGroup.rotation.y = Math.atan2(-(dg.fz || 0), dg.fx || 1);
      this.dogHpBar.visible = false;
      this.dogTag.visible = false;
      if (this.dogRig) {
        if (dg.dead) {
          if (!this._netDogDead) { this._netDogDead = true; this.dogRig.once('Death', 0.08, 1); }
        } else {
          this._netDogDead = false;
          this.dogRig.loop('Gallop', 0.12, 1.2);
        }
        this.dogRig.update(dt);
      }
    } else {
      this.dogGroup.visible = false;
      this._netDogDead = false;
    }
    this.excitement = damp(this.excitement, this.state === 'goal' ? 1 : 0, 1.6, dt);
    this.ui?.updatePenalty?.(snap.state === 'penalties' ? this.penalty : null);
    this.fx.update(dt);
    this.audio.update(dt, this.state === 'play');
    this.arena?.update?.(dt, this.excitement, this.rig.camera.position.z);
    this.scoreboardTimer -= dt;
    if (this.scoreboardTimer <= 0) {
      this.scoreboardTimer = 0.4;
      this.arena?.updateScore?.(
        this.score[0], this.score[1],
        this.gameMode === 'practice' ? 'PRÁCTICA' : formatTime(this.matchTime),
        this.sudden ? 'sudden' : (this.state === 'play' ? 'play' : 'stop')
      );
    }
    this.updateCamera(dt);
    this.ui?.frame(this, true);
    this.ui?.update(dt);
  }

  // ---------------------------------------------------------
  update(dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    if (this.netClient) {
      this.updateNetClient(dt);
      this.syncPickupFx();
      this.syncPlayerShadows();
      return;
    }
    if (this.state === 'penalties') {
      this.updatePenalties(dt);
      this.syncPickupFx();
      this.syncPlayerShadows();
      return;
    }
    if (this.state === 'play' && this.momentumTimer > 0) {
      this.momentumTimer = Math.max(0, this.momentumTimer - dt);
      if (this.momentumTimer <= 0) {
        this.momentumTeam = -1;
        this.momentumChain = 0;
      }
    }
    if (this.state === 'play' && this.counterTimer > 0) {
      this.counterTimer = Math.max(0, this.counterTimer - dt);
      if (this.counterTimer <= 0) this.counterTeam = -1;
    }
    // Menú en móvil: animación liviana sin simulación física a 60/90 Hz.
    if (this.state === 'menu' && this.input.touchDevice) {
      this.weather?.update?.(dt);
      const mpl = this.players;
      for (let i = 0; i < mpl.length; i++) { const p = mpl[i]; p.update(dt, this, NEUTRAL); this.updateHelmet(p); }
      this.ball.update(dt, this);
      const pkList = this.pickups;
      for (let i = 0; i < pkList.length; i++) if (pkList[i].update) pkList[i].update(dt);
      this.fx.update(dt);
      this.audio.update(dt, false);
      this.arena?.update?.(dt, this.excitement, this.rig.camera.position.z);
      this.updateCamera(dt);
      if (this.ui?.frame) this.ui.frame(this, true);
      this.ui?.update(dt);
      this.syncPickupFx();
      this.syncPlayerShadows();
      return;
    }
    this.weather?.update?.(dt);
    if (this.state === 'play' && this.gameMode !== 'practice') this.updateLightning(dt);
    if (this.state !== 'play') this.hideTargetIndicators();

    if (this.state === 'paused') {
      this.updateCamera(dt);
      this.ui?.update(dt);
      return;
    }

    if (this.state === 'replay') {
      this.updateReplay(dt);
      this.fx.update(dt);
      this.audio.update(dt, false);
      this.updateCamera(dt);
      this.ui?.update(dt);
      this.syncPickupFx();
      this.syncPlayerShadows();
      return;
    }

    // Menu y pantalla final: sin pasos fijos de 90 Hz; una sola actualizacion
    // por frame alcanza (y el visual de jugadores corre una vez por frame).
    if (this.state === 'menu' || this.state === 'ended') {
      const mpl = this.players;
      for (let i = 0; i < mpl.length; i++) {
        const p = mpl[i];
        p.update(dt, this, NEUTRAL);
        this.updateHelmet(p);
      }
      if (this.state === 'menu') this.ball.update(dt, this);
    } else {
      let scale = 1;
      if (this.hitStop > 0) {
        scale *= 0.08;
        this.hitStop -= dt;
      }

      this.accumulator += dt * scale;
      const step = this._simStep;
      let steps = 0;
      while (this.accumulator >= step && steps < 8) {
        this.simulate(step);
        this.accumulator -= step;
        steps++;
        if (this.state === 'replay') break;
      }

      // El visual (rig, animaciones, particulas de jugador) se actualiza una
      // vez por frame, no en cada subpaso fijo de 90 Hz.
      if (this.state !== 'replay') {
        const vpl = this.players;
        for (let i = 0; i < vpl.length; i++) { const p = vpl[i]; p._updateVisual(dt, p.speed2); }
        if (this.state === 'play') this.updateTargetIndicators();
      }
    }

    const pkUpdate = this.pickups;
    for (let i = 0; i < pkUpdate.length; i++) pkUpdate[i].update(dt);
    this.syncPickupFx();
    this.syncPlayerShadows();
    this.fx.update(dt);
    this.audio.update(dt, this.state === 'play');
    this.arena.update(dt, this.excitement, this.rig.camera.position.z);
    this.scoreboardTimer -= dt;
    if (this.scoreboardTimer <= 0) {
      this.scoreboardTimer = 0.4;
      this.arena.updateScore(
        this.score[0], this.score[1],
        this.gameMode === 'practice' ? 'PRÁCTICA' : formatTime(this.matchTime),
        this.sudden ? 'sudden' : (this.state === 'play' ? 'play' : 'stop')
      );
    }
    this.excitement = damp(this.excitement, 0, 1.2, dt);
    if (this.ui && this.ui.frame) this.ui.frame(this, true);
    this.updateCamera(dt);
    this.ui?.update(dt);
  }

  // Convierte el stick/teclas (pantalla) a dirección del mundo según la cámara.
  toCameraRelative(it) {
    if (!it || (it.mx === 0 && it.mz === 0)) return;
    const dir = _camDir;
    this.rig.camera.getWorldDirection(dir);
    let fx = dir.x, fz = dir.z;
    let l = Math.hypot(fx, fz);
    if (l < 0.15) {
      fx = 0; fz = -1; l = 1;
    } else {
      fx /= l; fz /= l;
    }
    const rx = -fz, rz = fx;
    const wx = fx * (-it.mz) + rx * it.mx;
    const wz = fz * (-it.mz) + rz * it.mx;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) {
      it.mx = wx / wl;
      it.mz = wz / wl;
    } else {
      it.mx = wx;
      it.mz = wz;
    }
    it.moveLen = Math.min(1, wl);
  }

  updateCamera(dt) {
    const state = this.state === 'ended' ? 'goal' : this.state;
    const ctx = this._camCtx || (this._camCtx = {
      ballPos: null, ballVel: null, state: 'menu', attackDir: 1, goalSide: 0,
    });
    ctx.ballPos = this.ball.pos;
    ctx.ballVel = this.ball.vel;
    ctx.state = state === 'ended' ? 'menu' : state;
    ctx.attackDir = this.attackDir;
    ctx.goalSide = this.goalSide;
    this.rig.update(dt, ctx);
  }

  simulate(dt) {
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown);
      if (n !== this.lastCount) {
        this.lastCount = n;
        if (n > 0 && n <= 3) {
          this.audio.countdown(n);
          this.ui?.showCountdown(String(n));
        }
      }
      const cdPl = this.players;
      for (let i = 0; i < cdPl.length; i++) {
        const p = cdPl[i];
        p.update(dt, this, NEUTRAL, true);
        this.updateHelmet(p);
      }
      this.ball.update(dt, this);
      if (this.countdown <= 0) {
        this.state = 'play';
        this.stateTime = 0;
        this.ui?.hideCountdown();
        this.audio.whistle(true);
        this.audio.startMusic();
        this.say('¡A JUGAR!', 'Se vale todo. Con objetos.', 'go');
        this.audio.commentStart();
        this.sponsorTimer = 1.6;
        this.audio.crowdSwell(0.5);
      }
      return;
    }

    if (this.state === 'goal') {
      this.stateTime += dt;
      const goalPl = this.players;
      for (let i = 0; i < goalPl.length; i++) {
        const p = goalPl[i];
        p.update(dt, this, NEUTRAL, true);
        this.updateHelmet(p);
      }
      this.ball.update(dt, this);
      if (this.stateTime > 1.35) {
        this.startReplay();
      }
      return;
    }

    if (this.state === 'ended' || this.state === 'menu') {
      const endPl = this.players;
      for (let i = 0; i < endPl.length; i++) {
        const p = endPl[i];
        p.update(dt, this, NEUTRAL, true);
        this.updateHelmet(p);
      }
      if (this.state === 'menu') this.ball.update(dt, this);
      return;
    }

    if (this.state !== 'play') return;

    // aviso de patrocinador al arrancar
    if (this.sponsorTimer > 0) {
      this.sponsorTimer -= dt;
      if (this.sponsorTimer <= 0 && this.sponsorAd) {
        const ad = this.sponsorAd;
        this.sponsorAd = null;
        this.say(ad.name, ad.sub, 'info');
        this.audio.commentSponsor(ad.line);
      }
    }

    const practice = this.gameMode === 'practice';

    // En entrenamiento los caídos vuelven solos a los 2.2 s
    if (practice) {
      const prPl = this.players;
      for (let i = 0; i < prPl.length; i++) {
        const p = prPl[i];
        if (!p.dead) { p._reviveT = 0; continue; }
        p._reviveT = (p._reviveT || 0) + dt;
        if (p._reviveT >= 2.2) {
          p._reviveT = 0;
          p.reset(-p.team.attack * 6.5, rand(-4, 4), Math.atan2(p.team.attack, 0));
          p.celebrateTimer = 0;
        }
      }
    }

    // reloj (en entrenamiento no corre, pero sí el desafío)
    this.playClock += dt;
    if (this.tutorial) this.updateTutorialProgress(dt);
    if (practice) {
      this.matchTime = 0;
      this.sudden = false;
      if (this.challenge && !this.challenge.done) {
        this.challenge.timeLeft = Math.max(0, this.challenge.timeLeft - dt);
        if (this.challenge.timeLeft <= 0) {
          this.challenge.done = true;
          this.challenge.won = false;
          this.challenge.medal = null;
          this.ui?.updateChallenge?.(this.challenge);
          this.ui?.showBanner('TIEMPO AGOTADO', this.challenge.title, 'info');
          this.audio?.voice?.say(`Tiempo agotado en ${this.challenge.title}.`, { priority: 2, rate: 1.06, pitch: 0.84 });
          this.audio.ui();
        }
      }
    } else {
      this.matchTime -= dt;
      if (this.matchTime <= 0) {
        this.matchTime = 0;
        if (this.score[0] === this.score[1]) {
          this.startPenalties();
          return;
        }
        this.endMatch();
        return;
      }
      if (this.matchTime <= 10) {
        const sec = Math.max(1, Math.ceil(this.matchTime));
        if (sec !== this._lastTickSecond) {
          this._lastTickSecond = sec;
          this.audio.clockTick?.(sec);
          if (sec === 10) {
            const tied = this.score[0] === this.score[1];
            this.say('¡ÚLTIMOS 10 SEGUNDOS!', tied ? 'Empate: si sigue así se define por penales' : 'Se define ahora mismo', 'info');
            this.audio?.voice?.say('¡Últimos diez segundos!', { priority: 2, rate: 1.12, pitch: 0.86 });
            this.audio?.crowdSwell?.(0.55);
          }
        }
      }
      this._adaptiveTimer += dt;
      if (this._adaptiveTimer >= 1) {
        this._adaptiveTimer = 0;
        this.updateAdaptiveAI();
      }
    }

    // Caídos: tras 60 s entra la enfermera a revivirlos con jeringa y botiquín
    if (!practice) {
      const dpList = this.players;
      const nurseList = this.nurses;
      for (let pi = 0; pi < dpList.length; pi++) {
        const p = dpList[pi];
        if (!p.dead) continue;
        p.reviveIn = Math.max(0, (p.reviveIn ?? 60) - dt);
        if (p.reviveIn <= 0) {
          let hasNurse = false;
          for (let ni = 0; ni < nurseList.length; ni++) {
            if (nurseList[ni].target === p) { hasNurse = true; break; }
          }
          if (!hasNurse) this.spawnNurse(p);
        }
      }
    }

    // grabación para repetición (frames y poses preasignados en anillo)
    this.recordTimer += dt;
    if (this.recordTimer >= this._recordInterval) {
      this.recordTimer = 0;
      this._captureReplayFrame();
    }

    if (this.autoSwitchLock) {
      for (let i = 0; i < this.autoSwitchLock.length; i++) {
        this.autoSwitchLock[i] = Math.max(0, this.autoSwitchLock[i] - dt);
      }
    }
    this.updatePossession(dt);
    this.updateFartZones(dt);
    this.updateTripZones(dt);

    // cambio de jugador en defensa con LT (Xbox) o tecla de cambio
    for (let hi = 0; hi < this.humanEntries.length; hi++) {
      const e = this.humanEntries[hi];
      if (!e.player) continue;
      if (e.player.dead) {
        this.switchPlayer(e.slot, true);
        continue;
      }
      const it = this.input.get(e.slot);
      if (it.switchPressed && !(it.switchHeld && it.sprint)) {
        this.switchPlayer(e.slot);
        this.onTutorialEvent?.('switch');
      }
    }
    this.maybeAutoControl();

    // intenciones humanas + gk rush (Y sostenido sin pelota)
    this.gkRush[0] = false;
    this.gkRush[1] = false;
    const intPl = this.players;
    for (let i = 0; i < intPl.length; i++) {
      const p = intPl[i];
      updateAITimers(p, dt);
      if (p.dead) {
        p.aiIntent = NEUTRAL;
        continue;
      }
      if (p.humanSlot >= 0) {
        const it = this.input.get(p.humanSlot);
        this.toCameraRelative(it);
        p.aiIntent = it;
        if (it.longHeld && this.possessionTeam !== p.teamId) {
          this.gkRush[p.teamId] = true;
        }
      }
    }
    for (let t = 0; t < 2; t++) {
      if (this.gkRush[t] && !this.gkRushPrev[t]) {
        this.say(fmt(pick(BANNERS.gkRush)), TEAMS[t].name, 'info', true);
        this.audio.crowdSwell(0.35);
      }
      this.gkRushPrev[t] = this.gkRush[t];
    }

    // IA con reacción (en entrenamiento los rivales de campo son dummies pasivos; el arquero sigue atajando)
    const practiceHumanTeam = practice ? (this.humanEntries[0]?.team ?? 0) : null;
    for (let i = 0; i < intPl.length; i++) {
      const p = intPl[i];
      if (p.humanSlot >= 0 || p.dead) continue;
      if (practice && p.teamId !== practiceHumanTeam && !p.isGK) {
        p.aiIntent = NEUTRAL;
        continue;
      }
      p.aiTimer -= dt;
      if (p.aiTimer <= 0 || !p.aiIntent) {
        p.aiIntent = computeAI(p, this);
        p.aiTimer = rand(this.aiReaction[0], this.aiReaction[1]);
      }
    }

    for (let i = 0; i < intPl.length; i++) {
      const p = intPl[i];
      p.update(dt, this, p.aiIntent || NEUTRAL, true);
      this.updateHelmet(p);
    }
    // Los indicadores son visuales: se refrescan una vez por frame en update().

    // colisiones jugador-jugador y barridas
    this.resolvePlayerCollisions();
    this.crowdChantTimer -= dt;
    if (this.crowdChantTimer <= 0) {
      this.crowdChantTimer = Math.max(4, rand(8, 15) - this.excitement * 4);
      this.audio.crowdChant();
    }
    this.streakerTimer -= dt;
    if (!this.streaker && this.streakerTimer <= 0 && this.excitement > 0.5) {
      this.spawnStreaker();
      this.streakerTimer = rand(45, 70);
    }
    this.updateStreaker(dt);
    this.updateProjectiles(dt);
    this.updateBirds(dt);

    this.ball.update(dt, this);
    this.resolveBallInteractions(dt);
    this.checkGoal();
    if (this.state !== 'play') return;

    this.resolvePickups();
    this.updateDog(dt);
    this.updateNurses(dt);
    this.spawnItems(dt);
    this.updateCrowdGifts(dt);

    // fin por tiempo (por si el gol cambió el estado)
    if (!practice && this.matchTime <= 0 && this.score[0] !== this.score[1]) this.endMatch();
  }

  updatePossession(dt) {
    const ball = this.ball;
    if (this.dog && this.dog.carrying) {
      this.possessionOwner = null;
      this.possessionTeam = null;
      this.possessionHold = 0;
      return;
    }
    if (ball.looseTimer > 0) {
      this.possessionOwner = null;
      this.possessionTeam = null;
      this.possessionHold = 0;
      this.voiceOwner = null;
      this.voiceOwnerTimer = 0;
      this.announcedOwner = null;
      this.fatAnnouncedOwner = null;
      return;
    }
    let owner = null, best = 1.65;
    if (ball.pos.y < 1.6) {
      const ownPl = this.players;
      for (let i = 0; i < ownPl.length; i++) {
        const p = ownPl[i];
        if (p.dead || p.stunTimer > 0 || p.ballLock > 0) continue;
        const d = dist2(p.pos, ball.pos);
        if (d < best) { best = d; owner = p; }
      }
    }
    this.possessionOwner = owner;
    // Voz: avisa el nombre del jugador que acaba de agarrar la pelota.
    if (owner !== this.voiceOwner) {
      this.voiceOwner = owner;
      this.voiceOwnerTimer = 0;
    }
    if (owner) {
      this.voiceOwnerTimer += dt;
      if (this.voiceOwnerTimer >= 0.22 && owner !== this.announcedOwner) {
        if (this.audio.commentPossession(owner.cfg.full, this.time)) {
          this.announcedOwner = owner;
        }
      }
      if (this.voiceOwnerTimer >= 0.32 && owner !== this.fatAnnouncedOwner) {
        if (owner.cfg.bodyType === 'fat') {
          if (this.audio.commentFatPossession?.(this.time)) this.fatAnnouncedOwner = owner;
        } else {
          this.fatAnnouncedOwner = owner;
        }
      }
    } else {
      this.voiceOwner = null;
      this.voiceOwnerTimer = 0;
      this.announcedOwner = null;
      this.fatAnnouncedOwner = null;
    }
    if (owner) {
      if (owner.teamId !== this.possessionTeam) this.possessionHold = 0;
      this.possessionHold += dt;
      this.possessionTeam = owner.teamId;
      if (this.gameMode !== 'practice' && this.state === 'play') this.possessionSeconds[owner.teamId] += dt;
      if (this.possessionHold > 0.18) {
        this.attackDir = TEAMS[owner.teamId].attack;
      }
      if (this.state === 'play' && this.voiceOwnerTimer >= 0.45) {
        const attack = TEAMS[owner.teamId].attack;
        const fx = owner.pos.x * attack;
        const az = Math.abs(owner.pos.z);
        const nearGoal = fx > COURT.halfL - 6.5 && az < COURT.goalW + 2.2;
        const onWing = az > COURT.halfW - 3.3 && fx > -COURT.halfL + 3 && fx < COURT.halfL - 2;
        if (nearGoal) this.audio.commentCarryGoal?.(this.time);
        else if (onWing) this.audio.commentCarryWing?.(this.time);
      }
    } else {
      this.possessionTeam = null;
      this.possessionHold = 0;
    }
  }

  resolvePlayerCollisions() {
    const n = this.players.length;
    for (let i = 0; i < n; i++) {
      const a = this.players[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.players[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz);
        const min = ((a.radius || P_RADIUS) + (b.radius || P_RADIUS)) * 0.978;
        if (d > min || d < 0.0001) continue;
        const nx = dx / d, nz = dz / d;
        const overlap = min - d;

        // los caídos son obstáculos que se pueden empujar a pata
        if (a.dead || b.dead) {
          if (a.dead && b.dead) {
            a.pos.x -= nx * overlap * 0.5;
            a.pos.z -= nz * overlap * 0.5;
            b.pos.x += nx * overlap * 0.5;
            b.pos.z += nz * overlap * 0.5;
          } else if (a.dead) {
            a.pos.x -= nx * overlap * 0.92;
            a.pos.z -= nz * overlap * 0.92;
            b.pos.x += nx * overlap * 0.08;
            b.pos.z += nz * overlap * 0.08;
          } else {
            b.pos.x += nx * overlap * 0.92;
            b.pos.z += nz * overlap * 0.92;
            a.pos.x -= nx * overlap * 0.08;
            a.pos.z -= nz * overlap * 0.08;
          }
          a._clampPos();
          b._clampPos();
          continue;
        }

        // El peso corporal manda: el grandote corre al chiquito y el flaquito
        // sale despedido mucho más fácil que al revés.
        const ma = Math.max(0.35, (a.bodyScale || 1) ** 2 * (a.bodyMass || 1));
        const mb = Math.max(0.35, (b.bodyScale || 1) ** 2 * (b.bodyMass || 1));
        const shareA = mb / (ma + mb);
        const shareB = ma / (ma + mb);
        a.pos.x -= nx * overlap * shareA;
        a.pos.z -= nz * overlap * shareA;
        b.pos.x += nx * overlap * shareB;
        b.pos.z += nz * overlap * shareB;
        // Empuje hombro a hombro: el más liviano retrocede más y ambos
        // reaccionan con el torso inclinado un instante (sin empujar si
        // están quietos o aturdidos).
        if (a.stunTimer <= 0 && b.stunTimer <= 0) {
          const relN = (a.vel.x - b.vel.x) * nx + (a.vel.z - b.vel.z) * nz;
          if (relN > 0.6) {
            const imp = Math.min(3.1, relN * 0.36);
            a.vel.x -= nx * imp * shareA; a.vel.z -= nz * imp * shareA;
            b.vel.x += nx * imp * shareB; b.vel.z += nz * imp * shareB;
            const strength = Math.min(1.2, relN / 6);
            a._jostleTimer = Math.max(a._jostleTimer || 0, 0.22);
            a._jostleX = -nx * strength; a._jostleZ = -nz * strength;
            b._jostleTimer = Math.max(b._jostleTimer || 0, 0.22);
            b._jostleX = nx * strength; b._jostleZ = nz * strength;
          }
        }
        if (a.tackleTimer > 0 && a.stunTimer <= 0 && !a.tackleHit.has(b) && b.stunTimer <= 0) {
          a.tackleHit.add(b);
          a.tackleHits = (a.tackleHits || 0) + 1;
          this.hitPlayer(b, a, 'tackle', nx, nz, a.tacklePower || 1);
          a.stats.tackles = (a.stats.tackles || 0) + 1;
          if (a.humanSlot >= 0 && a.teamId === this.humanEntries[0]?.team) {
            this.onChallengeEvent?.('planchas', 1);
            if (a.stats.tackles >= 3) this.unlockAchievement('planchero');
          }
        }
        if (b.tackleTimer > 0 && b.stunTimer <= 0 && !b.tackleHit.has(a) && a.stunTimer <= 0) {
          b.tackleHit.add(a);
          b.tackleHits = (b.tackleHits || 0) + 1;
          this.hitPlayer(a, b, 'tackle', -nx, -nz, b.tacklePower || 1);
          b.stats.tackles = (b.stats.tackles || 0) + 1;
          if (b.humanSlot >= 0 && b.teamId === this.humanEntries[0]?.team) {
            this.onChallengeEvent?.('planchas', 1);
            if (b.stats.tackles >= 3) this.unlockAchievement('planchero');
          }
        }
      }
    }
  }

  checkLowHealth(player) {
    if (!player || player.dead || player.lowHealthSaid) return;
    if (player.hp / player.maxHp > 0.3) return;
    player.lowHealthSaid = true;
    this.audio.commentLowHealth(player.cfg.full, this.time);
  }

  hitPlayer(target, source, itemType, nx, nz, charge = 1) {
    if (target.isDog) { this.hitDog(target, source, itemType, nx, nz, charge); return; }
    if (target.isNurse) { this.hitNurse(target, source, itemType, nx, nz, charge); return; }
    if (target.dead || target.stunTimer > 0) return;
    if (this.gameMode === 'practice' && source && source.humanSlot >= 0 && itemType !== 'tackle') {
      this.onChallengeEvent('objetos', 1);
    }
    const def = itemType === 'tackle'
      ? { stun: 1.15, knock: 7.5, sound: 'hit', damage: 16 }
      : ITEMS[itemType];
    if (itemType === 'tackle' && source && source.teamId !== target.teamId &&
        (this.ball.lastTouch === target || dist2(this.ball.pos, target.pos) < 2.2)) {
      this.setCounter(source.teamId);
    }
    const hadHelmet = target.helmet > 0;
    const powerMult = itemType === 'tackle' ? Math.min(1.7, charge) : 1;
    const attackerPower = source ? (source.damageMult || 1) : 1;
    target.stun(def.stun * (0.8 + powerMult * 0.35), nx, nz, def.knock * powerMult * attackerPower, this);
    this.audio.commentHit(this.time, itemType, target.cfg ? target.cfg.full : 'ALGUIEN', source && source.cfg ? source.cfg.full : 'ALGUIEN');
    if (hadHelmet) {
      target.hitFlash = 0.3;
      this.fx.hit({ x: target.pos.x, y: 1.4, z: target.pos.z }, 0x9be564, false);
      this.audio.hit('helmet');
      this.audio.stun();
      this.camera.addTrauma(0.3);
      this.hitStop = 0.045;
      this.dropBallFrom(target, nx, nz);
      if (chance(0.4)) this.dropItemFrom(target);
      if (source) {
        source.stats.hits++;
        this.say('¡EL CASCO AGUANTÓ!', `${source.cfg.name} se quedó con las ganas.`, 'info', true);
      }
      return;
    }
    this.dropBallFrom(target, nx, nz);
    if (def.slow) target.slowTimer = Math.max(target.slowTimer, def.slow * (0.8 + powerMult * 0.4));
    if (chance(itemType === 'silla' ? 0.9 : 0.45)) this.dropItemFrom(target);
    if (source) source.stats.hits++;

    // daño y muerte
    const dmg = (def.damage || 14) * charge * attackerPower;
    const killed = target.takeDamage(dmg, source, this);
    if (dmg > 0) {
      const isBig = killed || itemType === 'silla' || itemType === 'ladrillo' || itemType === 'sarten' || charge > 1.3;
      this.fx.blood(
        { x: target.pos.x, y: 1.15, z: target.pos.z },
        { x: nx, z: nz },
        killed ? 26 : Math.min(18, 6 + dmg * 0.35),
        isBig
      );
      const dmgColor = dmg >= 40 ? '#ff3b3b' : dmg >= 25 ? '#ff9b3d' : '#ffd23f';
      this.fx.damage(
        { x: target.pos.x, y: 1.9, z: target.pos.z },
        dmg,
        itemType === 'tackle' ? '#ff8a3d' : dmgColor,
        isBig
      );
    }
    if (killed) {
      this.onKill(target, source);
    } else if (source && !target.dead) {
      const arr = itemType === 'tackle' && charge > 1.25 ? BANNERS.brutal : (BANNERS[itemType] || BANNERS.tackle);
      this.say(fmt(pick(arr), { p: source.cfg.name }), '', 'hit');
    }

    this.audio.hit(itemType === 'tackle' ? 'hit' : def.sound);
    if (target.humanSlot >= 0) this.input.rumble(target.humanSlot, 0.8, 0.65, 180);
    this.haptic(55);
    if (source && source.humanSlot >= 0) this.input.rumble(source.humanSlot, 0.45, 0.25, 90);
    this.camera.addTrauma(itemType === 'tackle' ? 0.32 : 0.5);
    this.hitStop = itemType === 'silla' ? 0.1 : 0.055;
    this.fx.hit({ x: target.pos.x, y: 1.2, z: target.pos.z }, TEAMS[source?.teamId ?? 0].accent, itemType === 'silla' || charge > 1.3);
  }

  onKill(victim, killer) {
    if (killer) killer.stats.kills++;
    if (killer && killer.humanSlot >= 0 && killer.stats.kills >= 3) this.unlockAchievement('maton');
    if (this.gameMode === 'practice' && killer && killer.humanSlot >= 0) this.onChallengeEvent?.('bajas', 1);
    this.say(fmt(pick(BANNERS.killed), { k: killer ? killer.cfg.name : 'LA CALLE', p: victim.cfg.name }), 'quedó chumado en la cancha', 'death');
    this.audio.hit('chair');
    this.audio.stun();
    this.audio.commentKill(victim.cfg.full, killer ? killer.cfg.full : 'La calle', this.time);
    for (const e of this.humanEntries) this.input.rumble(e.slot, 0.9, 1, 280);
    this.haptic([50, 30, 100]);
    this.audio.crowdSwell(0.9);
    this.camera.addTrauma(1);
    this.rig.punchFov(5);
    this.hitStop = 0.14;
    this.fx.burst({ x: victim.pos.x, y: 1, z: victim.pos.z }, 0xff4b42, 45, {
      speed: 6, up: 4, size: 0.2, life: 0.9,
    });
    this.fx.wave(victim.pos, 0xff4b42, 6);
    this.ui?.flash('#ff2b2b', 0.4);
    this.excitement = 1;
  }

  dropBallFrom(target, nx, nz) {
    const ball = this.ball;
    const d = dist2(target.pos, ball.pos);
    if (d < 1.9) {
      const power = 11.5 + Math.min(4, d);
      ball.vel.x = nx * power + rand(-2.2, 2.2);
      ball.vel.z = nz * power + rand(-2.2, 2.2);
      ball.vel.y = Math.max(ball.vel.y, 2.8);
      ball.lastTouch = target;
      // la pelota sale despedida y el que la tenía no la re-agarra al instante
      ball.looseTimer = Math.max(ball.looseTimer, 0.55);
      target.ballLock = Math.max(target.ballLock || 0, 1.05);
      this.possessionOwner = null;
      this.possessionTeam = null;
      this.possessionHold = 0;
      this.fx.wave(ball.pos, 0xfff2c9, 1.5);
      this.audio.bounce(0.45);
      if (target.teamId >= 0) ball.lastTouch = target;
    }
  }

  dropItemFrom(target) {
    if (!target.item) return;
    const type = target.item;
    target.setItem(null);
    target.itemUses = 0;
    const pk = new Pickup(type, {
      x: clamp(target.pos.x + rand(-0.8, 0.8), -COURT.halfL + 1, COURT.halfL - 1),
      z: clamp(target.pos.z + rand(-0.8, 0.8), -COURT.halfW + 1, COURT.halfW - 1),
    }, this.scene);
    this.pickups.push(pk);
  }

  resolveBallInteractions(dt) {
    const ball = this.ball;
    if (this.dog && this.dog.carrying) return;
    if (ball.pos.y > 1.5) return;
    const ballPlayers = this.players;
    for (let pi = 0; pi < ballPlayers.length; pi++) {
      const p = ballPlayers[pi];
      const d = dist2(p.pos, ball.pos);
      if (p.dead) {
        // la pelota rebota contra el cuerpo caído
        if (d < 0.7) {
          const nx = (ball.pos.x - p.pos.x) / (d || 1);
          const nz = (ball.pos.z - p.pos.z) / (d || 1);
          ball.pos.x += nx * (0.7 - d);
          ball.pos.z += nz * (0.7 - d);
          const vn = ball.vel.x * nx + ball.vel.z * nz;
          if (vn < 0) {
            ball.vel.x -= 1.5 * vn * nx;
            ball.vel.z -= 1.5 * vn * nz;
            this.audio.bounce(0.3);
          }
        }
        continue;
      }
      if (p.stunTimer > 0) continue;
      const justKicked = ball.lastKick === p && this.time - (p.lastKickAt ?? -10) < 0.24;
      // plancha: además de barrer rivales, pica la pelota suelta una vez
      if (p.tackleTimer > 0 && !p._tackleBallHit && d < 1.3 && ball.pos.y < 0.9) {
        p._tackleBallHit = true;
        const power = 9 + (p.tacklePower || 1) * 3.2;
        const pf = p.forward;
        const fx = p.tackleDirX || pf.x;
        const fz = p.tackleDirZ || pf.z;
        ball.vel.x = fx * power + p.vel.x * 0.25;
        ball.vel.z = fz * power + p.vel.z * 0.25;
        ball.vel.y = Math.max(ball.vel.y, 1.1);
        ball.lastTouch = p;
        this.audio.bounce(0.4);
        _dustDirSrc.x = fx; _dustDirSrc.z = fz;
        this.fx.dust(ball.pos, _dustDirSrc, 0xbfae94);
      }
      // El que acaba de patear no se choca con su propio disparo.
      if (justKicked) continue;
      const incoming = Math.hypot(ball.vel.x, ball.vel.z);
      const nx = (ball.pos.x - p.pos.x) / (d || 1);
      const nz = (ball.pos.z - p.pos.z) / (d || 1);
      // Arquero: su alcance efectivo baja cuanto más fuerte llega el disparo y
      // al atajar la rechaza hacia la cancha (no la deja viva dentro del arco).
      if (p.isGK) {
        const towardOwn = ball.vel.x * -p.team.attack > 1;
        const gkReach = clamp(0.78 - Math.max(0, incoming - 11) * 0.012, 0.34, 0.78);
        if (incoming > 9 && towardOwn && Math.abs(ball.pos.z) < COURT.goalW + 1 &&
            d < gkReach && this.time - (p.lastSaveAt || -10) > 0.55) {
          p.lastSaveAt = this.time;
          p.stats.saves = (p.stats.saves || 0) + 1;
          p.saveAnim = 0.55;
          p.saveDir = Math.sign(ball.pos.z - p.pos.z) || (Math.random() < 0.5 ? -1 : 1);
          const parryPow = 4.2 + incoming * 0.36;
          const lat = clamp(nz * 0.65 + (ball.vel.z / Math.max(6, incoming)) * 0.35, -1, 1);
          ball.vel.x = p.team.attack * parryPow;
          ball.vel.z = lat * parryPow * 0.65;
          ball.vel.y = Math.max(ball.vel.y, 1.2 + Math.min(2.4, incoming * 0.05));
          ball.curve *= 0.2;
          ball.pos.x = p.pos.x + p.team.attack * 0.4;
          ball.pos.z += nz * Math.max(0, 0.55 - d) * 0.4;
          ball.lastTouch = p;
          ball.looseTimer = Math.max(ball.looseTimer, 0.35);
          this.audio.save();
          this.say(fmt(pick(BANNERS.save), { p: p.cfg.name }), '', 'save');
          this.audio.commentSave(p.cfg.full, this.time);
          this.camera.addTrauma(0.22 + Math.min(0.18, Math.max(0, incoming - 18) * 0.012));
          this.excitement = Math.min(1, this.excitement + 0.15);
          this.setCounter(p.teamId);
        }
        continue;
      }
      if (d < 0.78) {
        // primer toque: si estás parado y llega una pelota de tu equipo, la domás
        const lastTeam = ball.lastTouch ? ball.lastTouch.teamId : null;
        const canTrap = p.humanSlot >= 0 && !p.charging && !p.cover && p.ballLock <= 0 &&
          p.tackleTimer <= 0 && p.speed2 < 2.4 && incoming > 3 && incoming < 26 &&
          (lastTeam === null || lastTeam === p.teamId) && ball.pos.y < 1.2;
        if (canTrap) {
          ball.pos.x += nx * (0.78 - d);
          ball.pos.z += nz * (0.78 - d);
          ball.vel.x *= 0.12;
          ball.vel.z *= 0.12;
          ball.vel.y = Math.min(ball.vel.y, 0.4);
          ball.lastTouch = p;
          p.switchFlash = 0.18;
          this.audio.bounce(0.18);
          _dustDirSrc.x = -nx; _dustDirSrc.z = -nz;
          this.fx.dust(p.pos, _dustDirSrc, 0xbfae94);
          continue;
        }
        // Si ya es su posesión y la pelota va a su ritmo, no la empuja:
        // el bloque de gambeta la mantiene pegada al pie.
        const relSpeed = Math.hypot(ball.vel.x - p.vel.x, ball.vel.z - p.vel.z);
        if (p === this.possessionOwner && relSpeed < 4.5) continue;
        // Bloqueo físico con rebote relativo: un rival que se cruza amortigua
        // y desvía el disparo según su inercia en vez de sumarle dirección.
        const relVx = ball.vel.x - p.vel.x;
        const relVz = ball.vel.z - p.vel.z;
        const vn = relVx * nx + relVz * nz;
        ball.pos.x += nx * (0.78 - d);
        ball.pos.z += nz * (0.78 - d);
        if (vn < 0) {
          const rest = 0.42;
          ball.vel.x -= (1 + rest) * vn * nx;
          ball.vel.z -= (1 + rest) * vn * nz;
          ball.vel.x = ball.vel.x * 0.9 + p.vel.x * 0.35;
          ball.vel.z = ball.vel.z * 0.9 + p.vel.z * 0.35;
          if (incoming > 15 && ball.vel.y < 1.0) ball.vel.y = Math.max(ball.vel.y, 1.0);
        } else {
          const push = Math.max(0.8, p.speed2 * 0.35);
          ball.vel.x = ball.vel.x * 0.92 + nx * push * 0.25;
          ball.vel.z = ball.vel.z * 0.92 + nz * push * 0.25;
        }
        ball.lastTouch = p;
      }
    }
    // el pelado también es un obstáculo
    const st = this.streaker;
    if (st) {
      const d = dist2(st.pos, ball.pos);
      const rad = st.dead ? 0.7 : 0.78;
      if (d < rad) {
        const nx = (ball.pos.x - st.pos.x) / (d || 1);
        const nz = (ball.pos.z - st.pos.z) / (d || 1);
        ball.pos.x += nx * (rad - d);
        ball.pos.z += nz * (rad - d);
        const vn = ball.vel.x * nx + ball.vel.z * nz;
        if (vn < 0) {
          ball.vel.x -= 1.4 * vn * nx;
          ball.vel.z -= 1.4 * vn * nz;
          this.audio.bounce(0.25);
        }
      }
    }

    // control / gambeta: la pelota queda al pie, no se escapa al correr
    const owner = this.possessionOwner;
    if (owner && !owner.dead && owner.stunTimer <= 0 && owner.ballLock <= 0 && ball.pos.y < 1.05) {
      const justKicked = ball.lastKick === owner && this.time - (owner.lastKickAt ?? -10) < 0.24;
      const d = dist2(owner.pos, ball.pos);
      const relSpeed = Math.hypot(ball.vel.x - owner.vel.x, ball.vel.z - owner.vel.z);
      if (!justKicked && d < 1.8 && (relSpeed < 14 || d < 0.95)) {
        const f = owner.forward;
        const sp = owner.speed2;
        // más rápido = pelota un poco más adelante, pero siempre al alcance.
        const targetDist = (owner.charging ? 0.6 : 0.56 + Math.min(0.54, sp * 0.06)) * (owner.control || 1);
        const tx = owner.pos.x + f.x * targetDist;
        const tz = owner.pos.z + f.z * targetDist;
        const dxB = tx - ball.pos.x;
        const dzB = tz - ball.pos.z;
        const footDist = Math.hypot(dxB, dzB);
        // Control menos magnético: si la pelota está lejos del pie la busca
        // rápido; cerca lo acompaña suave y con toques rítmicos al correr.
        const pullRate = (owner.charging ? 24 : (footDist > 0.6 ? 15.5 : (sp > 6 ? 5.4 : 8.5))) * clamp(owner.control || 1, 0.75, 1.2);
        const follow = 1 - Math.exp(-pullRate * dt);
        ball.pos.x += dxB * follow;
        ball.pos.z += dzB * follow;
        ball.vel.x = damp(ball.vel.x, owner.vel.x + dxB * (footDist > 0.5 ? 5.5 : 3.2), 12, dt);
        ball.vel.z = damp(ball.vel.z, owner.vel.z + dzB * (footDist > 0.5 ? 5.5 : 3.2), 12, dt);
        if (ball.pos.y < 0.34) ball.vel.y = 0;
        ball.lastTouch = owner;
        owner._touchTimer = Math.max(0, (owner._touchTimer || 0) - dt);
        if (!owner.charging && sp > 1.6 && owner._touchTimer <= 0) {
          owner._touchTimer = sp > owner.baseSpeed * 1.05 ? 0.22 : 0.34;
          owner.kickAnim = Math.max(owner.kickAnim, 0.07);
        }
      }
    }
  }

  checkGoal() {
    if (this.state !== 'play') return;
    if (this.dog && this.dog.carrying) return;
    const b = this.ball;
    const line = COURT.halfL;
    const zOk = Math.abs(b.pos.z) < COURT.goalW - 0.05;
    const yOk = b.pos.y < COURT.goalH - 0.05;
    if (!zOk || !yOk) return;
    if (b.prev.x < line && b.pos.x >= line) {
      this.scoreGoal(0);
    } else if (b.prev.x > -line && b.pos.x <= -line) {
      this.scoreGoal(1);
    }
  }

  resolvePickups() {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      if (!pk.active) { this.pickups.splice(i, 1); continue; }
      const players = this.players;
      for (let pi = 0; pi < players.length; pi++) {
        const p = players[pi];
        if (p.item || p.stunTimer > 0 || p.dead) continue;
        if (dist2(p.pos, pk.pos) < 1.0) {
          p.addItem(pk.type);
          if (p.humanSlot >= 0) this.onTutorialEvent?.('item');
          p.itemCooldown = 0.1;
          pk.dispose(this.scene);
          this.pickups.splice(i, 1);
          this.audio.pickup();
          const itemHex = ITEM_HEX[pk.type] ?? 0xffffff;
          this.fx.wave(pk.pos, itemHex, 2.2);
          this.fx.burst({ x: pk.pos.x, y: 0.8, z: pk.pos.z }, itemHex, 12, {
            speed: 2.6, up: 2, size: 0.12, life: 0.5,
          });
          this.ui?.eventToast(`${p.humanSlot >= 0 ? 'P' + (p.humanSlot + 1) : p.cfg.name} AGARRÓ ${ITEMS[pk.type].name.toUpperCase()}`);
          this.audio.commentPickup(p.cfg.full, ITEMS[pk.type].name, this.time, pk.type);
          break;
        }
      }
    }
  }

  _pickFreeSpawn() {
    const pickups = this.pickups;
    let chosen = null, count = 0;
    for (let si = 0; si < SPAWNS.length; si++) {
      const s = SPAWNS[si];
      let occupied = false;
      for (let pi = 0; pi < pickups.length; pi++) {
        if (dist2(pickups[pi].pos, s) < 2.2) { occupied = true; break; }
      }
      if (occupied) continue;
      count++;
      if (Math.random() * count < 1) chosen = s;
    }
    return chosen;
  }

  spawnItems(dt) {
    this.itemTimer -= dt;
    if (this.itemTimer > 0) return;
    this.itemTimer = rand(3.4, 5.4);
    if (this.pickups.length >= 5) return;
    const sp = this._pickFreeSpawn();
    if (!sp) return;
    const type = choice(ITEM_POOL);
    const pk = new Pickup(type, sp, this.scene);
    this.pickups.push(pk);
    this.fx.wave(sp, ITEM_HEX[type] ?? 0xffffff, 2.5);
  }

  updateCrowdGifts(dt) {
    this.crowdGiftTimer -= dt;
    if (this.crowdGiftTimer > 0) return;
    this.crowdGiftTimer = rand(18, 30);
    this.spawnCrowdGift();
  }

  spawnCrowdGift() {
    if (this.pickups.length >= 5) return false;
    const sp = this._pickFreeSpawn();
    if (!sp) return false;
    const type = choice(ITEM_POOL);
    const pk = new Pickup(type, sp, this.scene);
    this.pickups.push(pk);
    const color = ITEM_HEX[type] ?? 0xffffff;
    this.fx.wave(sp, color, 3.2);
    _fxP.x = sp.x; _fxP.y = 0.8; _fxP.z = sp.z;
    this.fx.burst(_fxP, color, 14, { speed: 3.2, up: 2.4, size: 0.12, life: 0.5 });
    this.audio.crowdSwell?.(0.35);
    this.audio.voice?.say(`¡Desde la tribuna, ${ITEMS[type].name}!`, { priority: 1, rate: 1.12, pitch: 0.9 });
    this.ui?.eventToast?.(`LA TRIBUNA TIRÓ ${ITEMS[type].name.toUpperCase()}`);
    return true;
  }

  fart(player) {
    if (this.state !== 'play' || player.dead) return;
    this.audio.fart();
    const back = { x: -player.forward.x, z: -player.forward.z };
    this.fx.fart({ x: player.pos.x, y: 0.55, z: player.pos.z }, back);
    this.camera.addTrauma(0.24);
    const line = pick(FART_PHRASES);
    this.say('¡PEDO!', line, 'info');
    this.audio.commentFart(line);
    if (this.fartZones.length > 4) this.fartZones.shift();
    const ring = this.fartRings[this._fartRingIdx++ % this.fartRings.length];
    ring.visible = true;
    ring.position.set(player.pos.x, 0.025, player.pos.z);
    ring.scale.setScalar(1);
    ring.material.opacity = 0.32;
    this.fartZones.push({ x: player.pos.x, z: player.pos.z, teamId: player.teamId, time: 3.4, ring });
    const fartPlayers = this.players;
    for (let pi = 0; pi < fartPlayers.length; pi++) {
      const o = fartPlayers[pi];
      if (o === player || o.teamId === player.teamId || o.dead) continue;
      const dx = o.pos.x - player.pos.x;
      const dz = o.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 4.4 || d < 0.0001) continue;
      const nx = dx / d, nz = dz / d;
      o.stun(0.35, nx, nz, 6.2, this);
      o.slowTimer = Math.max(o.slowTimer, 1.4);
      this.dropBallFrom(o, nx, nz);
      this.fx.hit({ x: o.pos.x, y: 1.05, z: o.pos.z }, 0x9bff5a, false);
    }
    this.input.rumble(player.humanSlot, 0.5, 0.4, 160);
    this.haptic([25, 30, 55]);
  }

  updateTripZones(dt) {
    for (let i = this.tripZones.length - 1; i >= 0; i--) {
      const z = this.tripZones[i];
      z.time -= dt;
      z.arm = Math.max(0, z.arm - dt);
      z.pulse += dt;
      if (z.mesh) {
        z.mesh.position.y = 0.04 + Math.sin(z.pulse * 4) * 0.012;
        z.mesh.rotation.z = Math.sin(z.pulse * 2.3) * 0.08;
      }
      if (z.time <= 0) {
        this.fx.dust({ x: z.x, y: 0.05, z: z.z }, null, 0xf5df8a);
        if (z.mesh) {
          this.scene.remove(z.mesh);
          disposeItemModel(z.mesh);
        }
        this.tripZones.splice(i, 1);
        continue;
      }
      const zPlayers = this.players;
      for (let pj = 0; pj < zPlayers.length; pj++) {
        const p = zPlayers[pj];
        if (p.dead || p.stunTimer > 0) continue;
        if (p === z.owner && z.arm > 0) continue;
        const tdx = p.pos.x - z.x, tdz = p.pos.z - z.z;
        if (tdx * tdx + tdz * tdz > 0.62) continue;
        p.stunTimer = Math.max(p.stunTimer, 1.2);
        p.charging = false; p.charge = 0;
        p.tackleTimer = 0; p._tackleActive = false;
        p.crossMode = null; p.actionCharge = 0;
        p.vel.multiplyScalar(0.25);
        p.aiIntent = NEUTRAL;
        this.fx.dust({ x: p.pos.x, y: 0.15, z: p.pos.z }, null, 0xf5df8a);
        this.fx.hit({ x: p.pos.x, y: 0.6, z: p.pos.z }, 0xffe14a, false);
        this.audio.hit('hit');
        if (z.owner && z.owner.humanSlot >= 0 && p.teamId !== z.owner.teamId) this.unlockAchievement('resbalon');
        this.say('¡RESBALÓN!', `${p.cfg.name} pisó la cáscara de plátano`, 'hit');
        this.audio?.voice?.say(`${p.cfg.full} se resbaló con la cáscara de plátano!`, { priority: 2, rate: 1.08, pitch: 0.86 });
        if (p.humanSlot >= 0) this.input.rumble(p.humanSlot, 0.4, 0.3, 120);
        if (z.mesh) {
          this.scene.remove(z.mesh);
          disposeItemModel(z.mesh);
        }
        this.tripZones.splice(i, 1);
        break;
      }
    }
  }

  clearTripZones() {
    for (const z of this.tripZones) {
      if (!z.mesh) continue;
      this.scene.remove(z.mesh);
      disposeItemModel(z.mesh);
    }
    this.tripZones.length = 0;
  }

  updateFartZones(dt) {
    for (let i = this.fartZones.length - 1; i >= 0; i--) {
      const z = this.fartZones[i];
      z.time -= dt;
      if (z.time <= 0) {
        if (z.ring) z.ring.visible = false;
        this.fartZones.splice(i, 1);
        continue;
      }
      if (z.ring) {
        const t = z.time / 3.4;
        z.ring.scale.setScalar(1 + Math.sin(this.time * 6) * 0.025);
        z.ring.material.opacity = 0.1 + t * 0.22;
      }
      const fzPlayers = this.players;
      for (let pj = 0; pj < fzPlayers.length; pj++) {
        const p = fzPlayers[pj];
        if (p.dead || p.teamId === z.teamId || p.stunTimer > 0) continue;
        const dx = p.pos.x - z.x;
        const dz = p.pos.z - z.z;
        const d = Math.hypot(dx, dz);
        if (d > 2.8) continue;
        p.slowTimer = Math.max(p.slowTimer, 0.3);
        if (d > 0.01) {
          p.vel.x += (dx / d) * 5.5 * dt;
          p.vel.z += (dz / d) * 5.5 * dt;
        }
      }
    }
  }

  // ---------------------------------------------------------
  kickBall(player, dir, power, lift, opts = _defaultKickOpts) {
    const l = Math.hypot(dir.x, dir.z) || 1;
    const nx = dir.x / l, nz = dir.z / l;
    this.ball.vel.x = nx * power + player.vel.x * 0.18;
    this.ball.vel.z = nz * power + player.vel.z * 0.18;
    this.ball.vel.y = lift;
    this.ball.curve = Number(opts.curve) || 0;
    this.ball.lastTouch = player;
    this.ball.lastKick = player;
    this.audio.kick(clamp(power / 22, 0.35, 1.3));
    if (player.humanSlot >= 0) this.input.rumble(player.humanSlot, 0.35, 0.2, 70);
    this.haptic(18);
    _fxP.x = this.ball.pos.x; _fxP.y = this.ball.pos.y; _fxP.z = this.ball.pos.z;
    // el BOMBAZO depende de la carga: cansado sale más débil pero sigue siendo bombazo
    const bomb = power >= 29.5 || (opts.charged || 0) >= 0.9;
    this.fx.hit(_fxP, 0xfff2c9, power > 19);
    if (bomb) this.fx.wave(this.ball.pos, 0xfff2c9, 3.3, 0.035);
    this.camera.addTrauma(bomb ? 0.22 : 0.06 + power * 0.004);
    this.rig.punchFov(bomb ? 2.5 : (power > 20 ? 1.6 : 0.4));
    this.excitement = Math.min(1, this.excitement + (bomb ? 0.18 : 0.12));
    this.audio.crowdSwell(bomb ? 0.14 : 0.06);
    if (bomb) this.hitStop = Math.max(this.hitStop, 0.05);
    else if (power > 19) this.hitStop = Math.max(this.hitStop, 0.025);
  }

  _aimDir(player, intent) {
    if (!player || player.humanSlot < 0 || !intent) return null;
    const l = Math.hypot(intent.mx || 0, intent.mz || 0);
    if (l < 0.25) return null;
    const out = this._aimTemp || (this._aimTemp = { x: 0, z: 0 });
    out.x = intent.mx / l;
    out.z = intent.mz / l;
    return out;
  }

  findPassTarget(player, intent = null, minD = 2.2, maxD = 24, long = false) {
    const aim = this._aimDir(player, intent);
    // Si venías de una pared, sin apuntar el pase vuelve al compañero que te la pasó.
    if (!aim && player.oneTwo && player.oneTwo.timer > 0 && player.oneTwo.with) {
      const mate = player.oneTwo.with;
      if (mate !== player && mate.teamId === player.teamId && !mate.isGK && !mate.dead) {
        const d = dist2(player.pos, mate.pos);
        if (d >= minD && d <= maxD) return mate;
      }
    }
    let best = null, bs = -999;
    const allMates = this.players;
    for (let mi = 0; mi < allMates.length; mi++) {
      const mate = allMates[mi];
      if (mate === player || mate.teamId !== player.teamId || mate.isGK || mate.dead) continue;
      const dx = mate.pos.x - player.pos.x;
      const dz = mate.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < minD || d > maxD) continue;
      const forward = dx * player.team.attack;
      const open = this.openness(mate);
      let score;
      if (aim) {
        const dot = (dx / d) * aim.x + (dz / d) * aim.z;
        // si apuntás claramente a otro lado, el pase va al espacio, no al más cercano.
        if (dot < (long ? 0.12 : 0.22)) continue;
        score = dot * (long ? 10 : 12)
          + forward * (long ? 0.3 : 0.25)
          + open * (long ? 0.8 : 0.9)
          - d * (long ? 0.06 : 0.1);
      } else if (long) {
        score = forward * 0.9 + open * 1.4 - Math.abs(mate.pos.z) * 0.1;
      } else {
        score = forward * 0.7 + open * 2.2 - d * 0.18;
      }
      if (score > bs) { bs = score; best = mate; }
    }
    return best;
  }

  passBall(player, intent = null) {
    const best = this.findPassTarget(player, intent);
    const aim = this._aimDir(player, intent);
    const paredWith = (best && player.oneTwo && player.oneTwo.timer > 0 && best === player.oneTwo.with) ? best : null;
    let dx, dz;
    if (best) {
      const bd = Math.hypot(best.pos.x - player.pos.x, best.pos.z - player.pos.z);
      const lead = clamp(bd / 60, 0.08, 0.3);
      dx = best.pos.x + best.vel.x * lead - player.pos.x;
      dz = best.pos.z + best.vel.z * lead - player.pos.z;
    } else if (aim) {
      dx = aim.x * 10; dz = aim.z * 10;
    } else {
      const f = player.forward;
      dx = f.x; dz = f.z;
    }
    const l = Math.hypot(dx, dz) || 1;
    const dist = Math.min(22, l);
    const power = clamp(8 + dist * 0.62, 9, 19);
    _kickDir.x = dx / l; _kickDir.z = dz / l;
    this.kickBall(player, _kickDir, power, 0.7, _passOpts);
    player.oneTwo = null;
    if (paredWith && (player.humanSlot >= 0 || paredWith.humanSlot >= 0) && this.time - this.lastParedAt > 2.2) {
      this.lastParedAt = this.time;
      player.paredTimer = 1.2;
      paredWith.paredTimer = 2.4;
      this.excitement = Math.min(1, this.excitement + 0.18);
      this.audio.crowdSwell?.(0.2);
      this.audio.commentPared?.(this.time);
      this.say('¡PARED CALLEJERA!', `${player.cfg.name} y ${paredWith.cfg.name} se entienden de memoria`, 'info');
    }
    if (best && best !== player && !best.isGK) {
      best.oneTwo = { with: player, timer: 2.2 };
    }
    this.audio.pass();
    this.camera.addTrauma(0.05);
    player.kickAnim = 0.18;
    this.lastPass = { player, at: this.time };
    if (player.humanSlot >= 0) this.onTutorialEvent?.('pass');
  }

  longPass(player, intent = null) {
    player.oneTwo = null;
    const best = this.findPassTarget(player, intent, 4, 30, true);
    const aim = this._aimDir(player, intent);
    let dx, dz;
    if (best) {
      dx = best.pos.x + best.vel.x * 0.28 - player.pos.x + player.team.attack * 2.5;
      dz = best.pos.z + best.vel.z * 0.28 - player.pos.z;
    } else if (aim) {
      dx = aim.x * 10; dz = aim.z * 10;
    } else {
      dx = player.team.attack * 10; dz = rand(-4, 4);
    }
    const l = Math.hypot(dx, dz) || 1;
    _kickDir.x = dx / l; _kickDir.z = dz / l;
    this.kickBall(player, _kickDir, 21.5, 3.4, _longOpts);
    this.audio.pass();
    this.audio.kick(0.8);
    this.camera.addTrauma(0.1);
    player.kickAnim = 0.22;
    this.lastPass = { player, at: this.time };
    if (player.humanSlot >= 0) this.onTutorialEvent?.('pass');
  }

  crossBall(player) {
    player.oneTwo = null;
    let mate = null, bs = -999;
    for (const m of this.players) {
      if (m === player || m.teamId !== player.teamId || m.isGK || m.dead) continue;
      const advance = m.pos.x * player.team.attack;
      if (advance < 5) continue;
      const score = advance * 1.2 - Math.abs(m.pos.z) * 0.35;
      if (score > bs) { bs = score; mate = m; }
    }
    const goalX = player.team.attack * COURT.halfL;
    const tx = mate ? mate.pos.x : goalX - player.team.attack * 3;
    const tz = mate ? clamp(mate.pos.z, -3.2, 3.2) : rand(-2.4, 2.4);
    const dx = tx - this.ball.pos.x;
    const dz = tz - this.ball.pos.z;
    const l = Math.hypot(dx, dz) || 1;
    _kickDir.x = dx / l; _kickDir.z = dz / l;
    this.kickBall(player, _kickDir, 17.5, 7.2, _crossOpts);
    this.audio.pass();
    this.audio.kick(0.75);
    this.camera.addTrauma(0.08);
    this.excitement = Math.min(1, this.excitement + 0.15);
    player.kickAnim = 0.24;
    this.lastPass = { player, at: this.time };
    if (player.humanSlot >= 0) this.onTutorialEvent?.('pass');
  }

  clearBall(player) {
    const targetZ = rand(-5, 5);
    _kickDir.x = player.team.attack; _kickDir.z = targetZ / 30;
    this.kickBall(player, _kickDir, 20.5, 5.4, _clearOpts);
    this.audio.kick(1.25);
    this.camera.addTrauma(0.18);
    this.excitement = Math.min(1, this.excitement + 0.15);
  }

  openness(p) {
    let d = 12;
    const list = this.players;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.teamId === p.teamId || o.dead) continue;
      d = Math.min(d, dist2(p.pos, o.pos));
    }
    return d;
  }

  // ---------------------------------------------------------
  useItem(player, type, charge = 1) {
    const def = ITEMS[type];
    let f = player.forward;
    if (player.humanSlot >= 0) {
      const al = Math.hypot(player.aimX || 0, player.aimZ || 0);
      if (al > 0.25) {
        _aimDirTmp.x = player.aimX / al; _aimDirTmp.z = player.aimZ / al;
        f = _aimDirTmp;
      }
    }
    const color = ITEM_HEX[type] ?? 0xffffff;
    const mult = 1 + Math.max(0, charge - 0.35) * 0.95;
    const range = def.range * (1 + Math.max(0, charge - 0.4) * 0.22);
    const candidates = this._itemCandidates || (this._itemCandidates = []);
    candidates.length = 0;
    const plist = this.players;
    for (let i = 0; i < plist.length; i++) candidates.push(plist[i]);
    if (this.streaker && !this.streaker.dead) candidates.push(this.streaker);
    if (this.dog.active && !this.dog.dead) candidates.push(this.dog);
    const nurses = this.nurses || [];
    for (let i = 0; i < nurses.length; i++) {
      const n = nurses[i];
      if (n.model && !n.scared && n.phase !== 'leave') candidates.push(n);
    }
    const targets = this._itemTargets || (this._itemTargets = []);
    targets.length = 0;
    const arcDot = Math.cos(def.arc * 0.55);
    for (let i = 0; i < candidates.length; i++) {
      const o = candidates[i];
      if (o === player || o.teamId === player.teamId || o.stunTimer > 0 || o.dead) continue;
      const d = dist2(o.pos, player.pos);
      if (d > range + 0.3) continue;
      const dot = ((o.pos.x - player.pos.x) * f.x + (o.pos.z - player.pos.z) * f.z) / (d || 1);
      if (dot > arcDot || d < 0.9) targets.push(o);
    }

    if (charge > 0.55) this.audio.whoosh?.(charge);

    if (type === 'mortadela') {
      let target = null;
      let bd = Infinity;
      for (let ti = 0; ti < targets.length; ti++) {
        const t = targets[ti];
        const d = dist2(t.pos, player.pos);
        if (d < bd) { bd = d; target = t; }
      }
      this.throwItem(player, type, target, mult);
      this.say(fmt(pick(BANNERS.mortadela), { p: player.cfg.name }), '', 'hit', true);
      return;
    }

    if (type === 'casco') {
      player.helmet = def.equip;
      player.equipTimer = def.equip;
      this._equipHelmetVisual(player);
      this.fx.wave(player.pos, color, 3.5);
      _fxP.x = player.pos.x; _fxP.y = 1.8; _fxP.z = player.pos.z;
      this.fx.burst(_fxP, color, 16, _fxBurstOpts.casco);
      this.audio.hit('helmet');
      this.say(fmt(pick(BANNERS.casco), { p: player.cfg.name }), '', 'hit', true);
      return;
    }

    if (type === 'globo') {
      for (let i = 0; i < 24; i++) {
        const a = Math.atan2(f.z, f.x) + rand(-0.9, 0.9);
        _fxP.x = player.pos.x + Math.cos(a) * rand(0.4, range * 0.9);
        _fxP.y = rand(0.4, 1.6);
        _fxP.z = player.pos.z + Math.sin(a) * rand(0.4, range * 0.9);
        this.fx.burst(_fxP, 0x38bdf8, 2, _fxBurstOpts.globo);
      }
      this.fx.wave(player.pos, color, range * 0.8);
      for (let ti = 0; ti < targets.length; ti++) this.hitPlayer(targets[ti], player, 'globo', f.x, f.z, mult);
      if (dist2(player.pos, this.ball.pos) < range + 0.8) {
        this.ball.vel.x += f.x * 8 * mult + rand(-2, 2);
        this.ball.vel.z += f.z * 8 * mult + rand(-2, 2);
        this.ball.vel.y = Math.max(this.ball.vel.y, 3.4);
        this.ball.lastTouch = player;
      }
      this.audio.hit('splash');
      this.camera.addTrauma(0.2);
      this.say(`¡GLOBAZO DE ${player.cfg.name}!`, '', 'hit', true);
      return;
    }

    if (type === 'banana') {
      const dist = 3.8;
      const px = clamp(player.pos.x + f.x * dist, -COURT.halfL + 1, COURT.halfL - 1);
      const pz = clamp(player.pos.z + f.z * dist, -COURT.halfW + 1, COURT.halfW - 1);
      const mesh = makeItemModel('banana', 1.05);
      mesh.position.set(px, 0.04, pz);
      mesh.rotation.y = rand(0, TAU);
      this.scene.add(mesh);
      this.tripZones.push({ mesh, x: px, z: pz, time: 8, owner: player, arm: 0.55, pulse: rand(0, TAU) });
      _fxP.x = px; _fxP.y = 0.03; _fxP.z = pz;
      this.fx.wave(_fxP, color, 1.8);
      _fxP.y = 0.05; _fxD.x = f.x; _fxD.z = f.z;
      this.fx.dust(_fxP, _fxD, 0xf5df8a);
      this.audio.whoosh?.(0.25);
      this.say('¡CÁSCARA DE PLÁTANO!', `${player.cfg.name} la tiró al piso`, 'hit', true);
      return;
    }

    if (type === 'bomba') {
      for (let i = 0; i < 30; i++) {
        const a = rand(0, TAU);
        _fxP.x = player.pos.x + Math.cos(a) * rand(0.3, range * 0.7);
        _fxP.y = rand(0.4, 1.5);
        _fxP.z = player.pos.z + Math.sin(a) * rand(0.3, range * 0.7);
        _fxD.x = Math.cos(a); _fxD.z = Math.sin(a);
        this.fx.smoke(_fxP, _fxD, 4);
      }
      this.fx.wave(player.pos, color, range * 0.85);
      for (let ti = 0; ti < targets.length; ti++) this.hitPlayer(targets[ti], player, 'bomba', f.x, f.z, mult);
      this.audio.hit('smoke');
      this.camera.addTrauma(0.28);
      this.say('¡BOMBA DE HUMO!', `${player.cfg.name} armó la tremenda humareda.`, 'hit', true);
      return;
    }

    if (type === 'bocina') {
      this.fx.wave(player.pos, color, range * 0.85);
      for (let i = 0; i < 26; i++) {
        const a = Math.atan2(f.z, f.x) + rand(-1.4, 1.4);
        const rr = rand(0.6, range * 0.85);
        _fxP.x = player.pos.x + Math.cos(a) * rr;
        _fxP.y = 1.1 + rand(-0.3, 0.5);
        _fxP.z = player.pos.z + Math.sin(a) * rr;
        this.fx.burst(_fxP, color, 2, _fxBurstOpts.bocina);
      }
      for (let ti = 0; ti < targets.length; ti++) this.hitPlayer(targets[ti], player, 'bocina', f.x, f.z, mult);
      if (dist2(player.pos, this.ball.pos) < range + 0.8) {
        const dx = this.ball.pos.x - player.pos.x;
        const dz = this.ball.pos.z - player.pos.z;
        const n = Math.hypot(dx, dz) || 1;
        const bp = (def.ballPower || 16) * mult * (player.damageMult || 1);
        this.ball.vel.x += (dx / n) * bp;
        this.ball.vel.z += (dz / n) * bp;
        this.ball.vel.y = Math.max(this.ball.vel.y, 4.2);
        this.ball.lastTouch = player;
      }
      this.audio.hit('horn');
      this.camera.addTrauma(0.32);
      this.excitement = Math.min(1, this.excitement + 0.25);
      this.audio.crowdSwell?.(0.5);
      this.say(fmt(pick(BANNERS.bocina), { p: player.cfg.name }), '', 'hit', true);
      return;
    }

    if (type === 'extintor') {
      for (let i = 0; i < 12 + Math.floor(charge * 8); i++) {
        const a = Math.atan2(f.z, f.x) + rand(-0.55, 0.55);
        _fxP.x = player.pos.x + Math.cos(a) * rand(0.4, 1.6);
        _fxP.y = 0.7;
        _fxP.z = player.pos.z + Math.sin(a) * rand(0.4, 1.6);
        _fxD.x = Math.cos(a); _fxD.z = Math.sin(a);
        this.fx.smoke(_fxP, _fxD, 3);
      }
      for (let ti = 0; ti < targets.length; ti++) this.hitPlayer(targets[ti], player, 'extintor', f.x, f.z, mult);
      if (!targets.length) this.audio.hit('spray');
      if (dist2(player.pos, this.ball.pos) < range + 0.8) {
        this.ball.vel.x += f.x * 9 * mult * (player.damageMult || 1) + rand(-2, 2);
        this.ball.vel.z += f.z * 9 * mult * (player.damageMult || 1) + rand(-2, 2);
        this.ball.vel.y = Math.max(this.ball.vel.y, 3.2);
        this.ball.lastTouch = player;
      }
      this.camera.addTrauma(0.25);
      this.say(fmt(pick(BANNERS.extintor), { p: player.cfg.name }), '', 'hit', true);
      return;
    }

    if (MELEE_TYPES.has(type)) {
      for (let ti = 0; ti < targets.length; ti++) {
        this.hitPlayer(targets[ti], player, type, f.x, f.z, mult);
      }
      if (dist2(player.pos, this.ball.pos) < range + 0.5) {
        const dx = this.ball.pos.x - player.pos.x;
        const dz = this.ball.pos.z - player.pos.z;
        const n = Math.hypot(dx, dz) || 1;
        const baseBallPower = def.ballPower ?? (type === 'silla' ? 24 : type === 'martillo' ? 21 : 16);
        const bp = baseBallPower * mult * (player.damageMult || 1);
        this.ball.vel.x = (dx / n) * bp;
        this.ball.vel.z = (dz / n) * bp;
        this.ball.vel.y = type === 'martillo' || type === 'ladrillo' ? 6 : 3.5;
        this.ball.lastTouch = player;
        this.audio.kick(1.2);
      }
      if (type === 'cadena' && dist2(player.pos, this.ball.pos) < 4.2) {
        const dx = player.pos.x - this.ball.pos.x;
        const dz = player.pos.z - this.ball.pos.z;
        const n = Math.hypot(dx, dz) || 1;
        this.ball.vel.x = (dx / n) * 7.5 * (player.damageMult || 1);
        this.ball.vel.z = (dz / n) * 7.5 * (player.damageMult || 1);
        this.ball.lastTouch = player;
      }
      if (type === 'manguera') {
        _fxP.x = player.pos.x + f.x * 1.2; _fxP.y = 1.0; _fxP.z = player.pos.z + f.z * 1.2;
        _fxBurstOpts.manguera.dir = f;
        this.fx.burst(_fxP, 0x38e8ff, 18, _fxBurstOpts.manguera);
      }
      const heavy = type === 'silla' || type === 'ladrillo';
      const mid = type === 'martillo' || type === 'sarten';
      _fxP.x = player.pos.x + f.x * 1.2; _fxP.y = 1.0; _fxP.z = player.pos.z + f.z * 1.2;
      this.fx.hit(_fxP, color, heavy || mid || charge > 0.6);
      _fxP.x = player.pos.x + f.x * 0.9; _fxP.z = player.pos.z + f.z * 0.9;
      this.fx.wave(_fxP, color, (heavy ? 5.5 : 3.5) * mult);
      this.camera.addTrauma((heavy ? 0.7 : mid ? 0.5 : 0.3) * Math.min(1.5, mult));
      this.rig.punchFov(heavy ? 4 : mid ? 2 : 1);
      if (!targets.length) this.audio.hit(type);
      return;
    }

    if (type === 'taser') {
      let zapped = 0;
      for (let ti = 0; ti < targets.length; ti++) {
        const t = targets[ti];
        if (zapped >= 2) break;
        zapped++;
        if (t.isDog) { this.hitDog(t, player, 'taser', f.x, f.z, mult); continue; }
        if (t.isNurse) { this.hitNurse(t, player, 'taser', f.x, f.z, mult); continue; }
        const hadHelmet = t.helmet > 0;
        t.stun(def.stun * (1 + charge * 0.3), 0, 0, 1, this);
        _fxA.x = player.pos.x + f.x * 0.5; _fxA.y = 1.35; _fxA.z = player.pos.z + f.z * 0.5;
        _fxB.x = t.pos.x; _fxB.y = 1.15; _fxB.z = t.pos.z;
        this.fx.lightning(_fxA, _fxB, 0x9be8ff);
        _fxP.x = t.pos.x; _fxP.y = 1.3; _fxP.z = t.pos.z;
        this.fx.burst(_fxP, 0x9be8ff, 20, _fxBurstOpts.taser);
        this.audio.hit('zap');
        this.dropBallFrom(t, f.x, f.z);
        if (!hadHelmet) {
          this.dropItemFrom(t);
          player.stats.hits++;
          const zapDmg = def.damage * mult * (player.damageMult || 1);
          const zapped2 = t.takeDamage(zapDmg, player, this);
          if (zapDmg > 0) {
            _fxP.x = t.pos.x; _fxP.y = 1.15; _fxP.z = t.pos.z;
            _fxD.x = f.x; _fxD.z = f.z;
            this.fx.blood(_fxP, _fxD, zapped2 ? 22 : 8, zapped2);
            _fxP.y = 1.9;
            this.fx.damage(_fxP, zapDmg, def.color || '#ffe14a', zapped2);
          }
          if (zapped2) this.onKill(t, player);
        } else {
          t.hitFlash = 0.3;
          _fxP.x = t.pos.x; _fxP.y = 1.4; _fxP.z = t.pos.z;
          this.fx.hit(_fxP, 0x9be564, false);
        }
      }
      this.camera.addTrauma(0.45);
      this.hitStop = 0.07;
      this.ui?.flash('#9be8ff', 0.18);
      this.say(fmt(pick(BANNERS.taser), { p: player.cfg.name }), '', 'hit', true);
      return;
    }
  }

  _equipHelmetVisual(p) {
    const parts = p.group.userData.parts;
    if (p._helmetMesh) {
      parts.head.remove(p._helmetMesh);
      disposeItemModel(p._helmetMesh);
      p._helmetMesh = null;
    }
    const m = makeItemModel('casco', 0.78);
    m.position.set(0, 0.22, 0);
    m.rotation.set(0, 0, 0);
    p._helmetMesh = m;
    parts.head.add(m);
  }

  throwItem(player, type, target, mult = 1) {
    const mesh = makeItemModel(type, 0.85);
    const from = new THREE.Vector3(player.pos.x, 1.15, player.pos.z);
    let to;
    if (target) {
      to = new THREE.Vector3(target.pos.x, 1.0, target.pos.z);
    } else {
      const f = player.forward;
      to = new THREE.Vector3(player.pos.x + f.x * 7, 0.8, player.pos.z + f.z * 7);
    }
    mesh.position.copy(from);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh, from, to, t: 0, dur: 0.28, target, player, type, mult,
      spin: rand(-10, 10),
    });
    this.audio.whoosh?.(0.5);
    this.camera.addTrauma(0.12);
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += dt / pr.dur;
      const t = Math.min(1, pr.t);
      const x = pr.from.x + (pr.to.x - pr.from.x) * t;
      const z = pr.from.z + (pr.to.z - pr.from.z) * t;
      const y = pr.from.y + (pr.to.y - pr.from.y) * t + Math.sin(Math.PI * t) * 0.7;
      pr.mesh.position.set(x, y, z);
      pr.mesh.rotation.x += dt * pr.spin;
      pr.mesh.rotation.z += dt * pr.spin * 0.7;
      if (t < 1) continue;

      const dx = pr.to.x - pr.from.x;
      const dz = pr.to.z - pr.from.z;
      const n = Math.hypot(dx, dz) || 1;
      if (pr.target && !pr.target.dead && dist2(pr.target.pos, pr.to) < 2.5) {
        this.hitPlayer(pr.target, pr.player, pr.type, dx / n, dz / n, pr.mult);
      } else {
        _fxP.x = pr.to.x; _fxP.y = 0.8; _fxP.z = pr.to.z;
        this.fx.hit(_fxP, ITEM_HEX[pr.type] ?? 0xffffff, false);
        this.audio.hit('hit');
      }
      this.scene.remove(pr.mesh);
      disposeItemModel(pr.mesh);
      this.projectiles.splice(i, 1);
    }
  }

  clearProjectiles() {
    for (const pr of this.projectiles) {
      this.scene.remove(pr.mesh);
      disposeItemModel(pr.mesh);
    }
    this.projectiles = [];
  }

  spawnBirds() {
    const flock = new BirdFlock(this.scene);
    this.birdFlocks.push(flock);
    this.say(fmt(pick(BANNERS.bird)), 'Ave en el barrio', 'info');
    this.audio.commentBird(this.time);
    this.audio.crowdSwell(0.25);
    return true;
  }

  updateBirds(dt) {
    this.birdTimer -= dt;
    if (this.birdTimer <= 0 && this.state === 'play') {
      this.spawnBirds();
      this.birdTimer = rand(18, 35);
    }
    for (let i = this.birdFlocks.length - 1; i >= 0; i--) {
      const flock = this.birdFlocks[i];
      flock.update(dt);
      if (flock.remove) {
        flock.dispose();
        this.birdFlocks.splice(i, 1);
      }
    }
  }

  clearBirds() {
    for (const flock of this.birdFlocks) flock.dispose();
    this.birdFlocks = [];
  }

  spawnStreaker(kind = null) {
    if (this.streaker || this.state !== 'play') return false;
    const k = kind || (chance(0.38) ? 'abuela' : 'pelado');
    this.streaker = new Streaker(this.scene, k);
    this.streaker.spawn(chance(0.5) ? 1 : -1);
    this.lastStreakerAt = this.time;
    this.excitement = 1;
    this.audio.crowdSwell(1);
    this.audio.commentStreaker(this.time, k);
    this.camera.addTrauma(0.35);
    this.say(
      fmt(pick(k === 'abuela' ? BANNERS.abuela : BANNERS.streaker)),
      k === 'abuela' ? 'La abuela vino con la chancla' : 'La hinchada enloqueció',
      'info'
    );
    return true;
  }

  clearStreaker() {
    if (!this.streaker) return;
    this.streaker.dispose();
    this.streaker = null;
  }

  updateStreaker(dt) {
    const s = this.streaker;
    if (!s) return;
    s.update(dt, this);
    if (s.remove) {
      this.clearStreaker();
      return;
    }
    // Colisión con jugadores y planchas.
    for (const p of this.players) {
      if (p.dead) continue;
      const dx = s.pos.x - p.pos.x;
      const dz = s.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.9 || d < 0.0001) continue;
      const nx = dx / d, nz = dz / d;
      const overlap = 0.9 - d;
      if (s.dead) {
        s.pos.x += nx * overlap * 0.9;
        s.pos.z += nz * overlap * 0.9;
        p.pos.x -= nx * overlap * 0.1;
        p.pos.z -= nz * overlap * 0.1;
      } else {
        s.pos.x += nx * overlap * 0.5;
        s.pos.z += nz * overlap * 0.5;
        p.pos.x -= nx * overlap * 0.5;
        p.pos.z -= nz * overlap * 0.5;
      }
      p._clampPos();
      s.pos.x = clamp(s.pos.x, -COURT.halfL + 0.5, COURT.halfL - 0.5);
      s.pos.z = clamp(s.pos.z, -COURT.wallZ - 1.5, COURT.wallZ + 1.5);
      s.group.position.set(s.pos.x, 0, s.pos.z);
      if (!s.dead && p.tackleTimer > 0 && p.stunTimer <= 0 &&
          !p.tackleHit.has(s) && s.stunTimer <= 0) {
        p.tackleHit.add(s);
        p.tackleHits = (p.tackleHits || 0) + 1;
        this.hitPlayer(s, p, 'tackle', nx, nz, p.tacklePower || 1);
      }
    }
  }

  // ---------------------------------------------------------
  _drawDogHp() {
    const ctx = this.dogHpCanvas.getContext('2d');
    const w = this.dogHpCanvas.width, h = this.dogHpCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(5,8,14,0.85)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,210,63,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    const ratio = clamp(this.dog.hp / this.dog.maxHp, 0, 1);
    ctx.fillStyle = ratio > 0.5 ? '#ffd23f' : ratio > 0.25 ? '#ff9b3d' : '#ff4b42';
    ctx.fillRect(3, 3, (w - 6) * ratio, h - 6);
    this.dogHpTex.needsUpdate = true;
  }

  resetDog() {
    const d = this.dog;
    d.active = false;
    d.dead = false;
    d.carrying = false;
    d.carryTime = 0;
    d.hp = d.maxHp;
    d.stunTimer = 0;
    d.deadTimer = 0;
    d.lineCd = 0;
    this.dogGroup.visible = false;
    this.dogGroup.position.y = 0;
    this.dogGroup.rotation.set(0, 0, 0);
    this.dogHpBar.visible = false;
    this.dogTag.visible = false;
    if (this.dogRig) this.dogRig.reset();
    this._drawDogHp();
  }

  _sayDog(kind, vars = null) {
    const line = fmt(pick(DOG_LINES[kind] || DOG_LINES.hit), vars || {});
    this.say(line, 'TROSKY', kind === 'kill' ? 'death' : 'info');
    this.audio.commentDog(line);
  }

  spawnDog() {
    const d = this.dog;
    const side = randInt(0, 3);
    if (side === 0) { d.x = -COURT.halfL - 3; d.z = rand(-7, 7); }
    else if (side === 1) { d.x = COURT.halfL + 3; d.z = rand(-7, 7); }
    else if (side === 2) { d.x = rand(-9, 9); d.z = -COURT.halfW - 3; }
    else { d.x = rand(-9, 9); d.z = COURT.halfW + 3; }
    d.active = true;
    d.dead = false;
    d.hp = d.maxHp;
    d.stunTimer = 0;
    d.carrying = false;
    d.carryTime = 0;
    d.lineCd = 0;
    d.deadTimer = 0;
    d.speed = rand(4.6, 6.4);
    d.fx = 0;
    d.fz = 0;
    d.t = 0;
    this.dogGroup.visible = true;
    d.pos.set(d.x, 0, d.z);
    this.dogGroup.position.set(d.x, 0, d.z);
    this.dogGroup.rotation.set(0, 0, 0);
    if (this.dogRig) this.dogRig.reset();
    this.dogHpBar.visible = true;
    this.dogTag.visible = true;
    this._drawDogHp();
    this.audio.dog();
    this._sayDog('spawn');
    this.audio.crowdSwell(0.4);
  }

  dogGrab() {
    const d = this.dog;
    if (d.carrying || d.dead) return;
    d.carrying = true;
    d.carryTime = 0;
    // El perro corre hacia afuera de la cancha (no se clava en el borde):
    // al cruzar el límite escapa y suelta la pelota.
    if (chance(0.5)) {
      d.exitX = (chance(0.5) ? 1 : -1) * (COURT.halfL + 1.8);
      d.exitZ = clamp(d.z + rand(-5, 5), -COURT.halfW + 2, COURT.halfW - 2);
    } else {
      d.exitZ = (chance(0.5) ? 1 : -1) * (COURT.halfW + 1.8);
      d.exitX = clamp(d.x + rand(-7, 7), -COURT.halfL + 2, COURT.halfL - 2);
    }
    this.ball.vel.set(0, 0, 0);
    this.ball.lastTouch = null;
    this.ball.looseTimer = 0.8;
    this.possessionOwner = null;
    this.possessionTeam = null;
    this.possessionHold = 0;
    this.audio.dog();
    this._sayDog('steal');
    this.fx.burst({ x: d.x, y: 0.7, z: d.z }, 0xffd23f, 12, { speed: 2.4, up: 1.4, size: 0.1, life: 0.5 });
  }

  dropDogBall(nx = 0, nz = 0, inward = false) {
    const d = this.dog;
    if (!d.carrying) return;
    d.carrying = false;
    const bx = clamp(d.x + d.fx * 0.65, -COURT.halfL + 0.7, COURT.halfL - 0.7);
    const bz = clamp(d.z + d.fz * 0.65, -COURT.halfW + 0.7, COURT.halfW - 0.7);
    this.ball.pos.set(bx, 0.55, bz);
    this.ball.prev.copy(this.ball.pos);
    this.ball.group.position.copy(this.ball.pos);
    const px = inward ? -d.fx : nx;
    const pz = inward ? -d.fz : nz;
    this.ball.vel.set(px * 6 + rand(-2, 2), 2.6, pz * 6 + rand(-2, 2));
    this.ball.lastTouch = null;
    this.ball.lastKick = null;
    this.ball.looseTimer = 0.55;
    this.ball.goalCooldown = Math.max(this.ball.goalCooldown, 0.25);
  }

  dogEscape() {
    const d = this.dog;
    this.dropDogBall(0, 0, true);
    d.active = false;
    d.carrying = false;
    d.dead = false;
    this.dogGroup.visible = false;
    this.dogHpBar.visible = false;
    this.dogTag.visible = false;
    this.dogTimer = rand(28, 50);
  }

  hitDog(dog, source, itemType, nx, nz, charge = 1) {
    if (!dog || dog.dead || !dog.active) return;
    const def = itemType === 'tackle'
      ? { damage: 16, sound: 'hit' }
      : (ITEMS[itemType] || { damage: 10, sound: 'hit' });
    const attackerPower = source ? (source.damageMult || 1) : 1;
    const dmg = (def.damage || 10) * charge * attackerPower;
    dog.hp = Math.max(0, dog.hp - dmg);
    dog.stunTimer = Math.max(dog.stunTimer, itemType === 'tackle' ? 0.45 : 0.3);
    if (dog.carrying) this.dropDogBall(nx, nz);
    this._drawDogHp();
    this.fx.hit({ x: dog.x, y: 0.8, z: dog.z }, 0xffd23f, dmg >= 30);
    this.fx.blood({ x: dog.x, y: 0.6, z: dog.z }, { x: nx, z: nz }, Math.min(14, 5 + dmg * 0.2), dmg >= 30);
    this.fx.damage({ x: dog.x, y: 1.05, z: dog.z }, dmg, dmg >= 30 ? '#ff3b3b' : '#ffd23f', dmg >= 30);
    this.audio.hit(itemType === 'tackle' ? 'hit' : (def.sound || 'hit'));
    if (dog.hp > 0) this.audio.dogYelp(clamp(dmg / 22, 0.72, 1.25));
    if (source && source.humanSlot >= 0) this.input.rumble(source.humanSlot, 0.35, 0.25, 90);
    if (this.gameMode === 'practice' && source && source.humanSlot >= 0) this.onChallengeEvent('perro', 1);
    if (this.dogRig) this.dogRig.once(chance(0.5) ? 'Idle_HitReact_Left' : 'Idle_HitReact_Right', 0.06, 1.5);
    if (dog.lineCd <= 0) {
      this._sayDog('hit');
      dog.lineCd = 1.8;
    }
    if (dog.hp <= 0) this.killDog(dog, source);
  }

  killDog(dog, source) {
    if (dog.dead) return;
    const wasCarrying = dog.carrying;
    dog.dead = true;
    dog.deadTimer = 7;
    if (wasCarrying) this.dropDogBall(0, 0, true);
    dog.carrying = false;
    if (this.dogRig) {
      this.dogGroup.rotation.z = 0;
      this.dogGroup.position.y = 0;
      this.dogRig.once('Death', 0.08, 1);
    } else {
      this.dogGroup.rotation.z = Math.PI / 2;
      this.dogGroup.position.y = 0.12;
    }
    this.dogHpBar.visible = false;
    this.dogTag.visible = false;
    this.fx.blood({ x: dog.x, y: 0.7, z: dog.z }, { x: dog.fx, z: dog.fz }, 24, true);
    this.fx.damage({ x: dog.x, y: 1.05, z: dog.z }, dog.maxHp, '#ff3b3b', true);
    this._sayDog('kill');
    this.audio.dogYelp(1.35);
    this.camera.addTrauma(0.22);
    if (source && source.stats) source.stats.hits++;
  }

  updateDog(dt) {
    const d = this.dog;
    if (!d.active) {
      this.dogTimer -= dt;
      if (this.dogTimer <= 0) this.spawnDog();
      return;
    }
    d.lineCd = Math.max(0, d.lineCd - dt);
    if (d.dead) {
      d.deadTimer -= dt;
      if (this.dogRig) this.dogRig.update(dt);
      if (d.deadTimer <= 0) {
        d.active = false;
        this.dogGroup.visible = false;
        this.dogTimer = rand(28, 50);
      }
      return;
    }
    const startX = d.x;
    const startZ = d.z;
    d.t += dt;
    if (d.stunTimer > 0) {
      d.stunTimer -= dt;
    } else {
      let fled = false;
      for (const z of this.fartZones || []) {
        const fdx = d.x - z.x;
        const fdz = d.z - z.z;
        const fd = Math.hypot(fdx, fdz);
        if (fd >= 4.4) continue;
        d.fx = fd > 0.01 ? fdx / fd : 1;
        d.fz = fd > 0.01 ? fdz / fd : 0;
        d.x += d.fx * d.speed * 1.5 * dt;
        d.z += d.fz * d.speed * 1.5 * dt;
        if (d.carrying) this.dropDogBall(d.fx, d.fz);
        fled = true;
        break;
      }
      if (!fled) {
        const tx = d.carrying ? d.exitX : this.ball.pos.x;
        const tz = d.carrying ? d.exitZ : this.ball.pos.z;
        const dx = tx - d.x;
        const dz = tz - d.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.01) {
          d.fx = dx / dist;
          d.fz = dz / dist;
          d.dir = d.fx >= 0 ? 1 : -1;
          const speed = d.carrying ? d.speed * 1.15 : d.speed;
          d.x += d.fx * speed * dt;
          d.z += d.fz * speed * dt;
        }
        if (d.carrying) {
          d.carryTime += dt;
          this.ball.pos.set(d.x + d.fx * 0.7, 0.52 + Math.sin(d.t * 14) * 0.03, d.z + d.fz * 0.7);
          this.ball.vel.set(0, 0, 0);
          this.ball.group.position.copy(this.ball.pos);
          this.ball.lastTouch = null;
          if (d.carryTime > 5 || Math.abs(d.x) > COURT.halfL - 0.6 || Math.abs(d.z) > COURT.halfW - 0.6 || dist < 0.45) {
            this.dogEscape();
            return;
          }
        } else {
          const db = Math.hypot(this.ball.pos.x - d.x, this.ball.pos.z - d.z);
          if (db < 1.0 && this.ball.pos.y < 1.2 && !this.ball.inNet) this.dogGrab();
        }
      }
    }
    d.pos.set(d.x, 0, d.z);
    this.dogGroup.position.set(d.x, 0, d.z);
    if (!d.dead) this.dogGroup.rotation.y = Math.atan2(-d.fz, d.fx);
    if (this.dogRig) {
      const moved = Math.hypot(d.x - startX, d.z - startZ) / Math.max(dt, 0.0001);
      if (d.stunTimer <= 0) {
        if (moved > 0.35) this.dogRig.loop('Gallop', 0.12, Math.max(0.75, Math.min(1.8, moved / 4.8)));
        else this.dogRig.loop('Idle', 0.18, 1);
      }
      this.dogRig.update(dt);
    }

    // mordiscos y planchas contra el perro
    const dogPlayers = this.players;
    for (let pi = 0; pi < dogPlayers.length; pi++) {
      const p = dogPlayers[pi];
      if (p.dead) continue;
      const pd = Math.hypot(p.pos.x - d.x, p.pos.z - d.z);
      if (pd < 0.9 && p.stunTimer <= 0 && d.stunTimer <= 0 && p.tackleTimer <= 0) {
        p.stun(0.3, d.fx, d.fz, 3.2, this);
        if (d.lineCd <= 0) {
          let who = 'ALGUIEN';
          let alive = 0;
          for (let k = 0; k < dogPlayers.length; k++) if (!dogPlayers[k].dead) alive++;
          if (alive > 0) {
            let pickIdx = randInt(0, alive - 1);
            for (let k = 0; k < dogPlayers.length; k++) {
              if (dogPlayers[k].dead) continue;
              if (pickIdx-- === 0) { who = dogPlayers[k].cfg.name; break; }
            }
          }
          this._sayDog('bite', { p: who });
          d.lineCd = 2.4;
        }
      }
      if (p.tackleTimer > 0 && !p.tackleHit.has(d) && pd < 1.1 && d.stunTimer <= 0) {
        p.tackleHit.add(d);
        p.tackleHits = (p.tackleHits || 0) + 1;
        this.hitDog(d, p, 'tackle', d.fx, d.fz, p.tacklePower || 1);
      }
    }
  }

  // ---------------------------------------------------------
  updateHelmet(p) {
    if (p._helmetMesh && p.helmet <= 0) {
      p.group.userData.parts.head.remove(p._helmetMesh);
      disposeItemModel(p._helmetMesh);
      p._helmetMesh = null;
    }
  }

  nearestToBall(teamId) {
    let best = null, bd = 999;
    const pl = this.players;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i];
      if (p.teamId !== teamId || p.dead) continue;
      const d = dist2(p.pos, this.ball.pos);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  carrierOf(teamId) {
    let best = null, bd = 1.6;
    const pl = this.players;
    for (let i = 0; i < pl.length; i++) {
      const p = pl[i];
      if (p.teamId !== teamId || p.stunTimer > 0 || p.dead) continue;
      const d = dist2(p.pos, this.ball.pos);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  ballNear(p, range) {
    return dist2(p.pos, this.ball.pos) < range && this.ball.pos.y < 1.9;
  }

  // ---------------------------------------------------------
  // ---------------------------------------------------------
  //  Penales si quedan empatados al final
  // ---------------------------------------------------------
  startPenalties(standalone = false) {
    if (this.state === 'penalties') return;
    this.momentumTeam = -1;
    this.momentumTimer = 0;
    this.momentumChain = 0;
    this.counterTeam = -1;
    this.counterTimer = 0;
    this.input.clearTouch();
    this.clearNurses();
    this.audio?.whistle?.(true);
    this.audio?.crowdSwell?.(0.8);
    this.audio?.stopMusic?.();
    if (standalone) {
      this.say('¡TANDA DE PENALES!', 'Se define desde el punto penal', 'go');
      this.audio?.voice?.say('¡Tanda de penales! Se define desde el punto penal.', { priority: 2, rate: 1.06, pitch: 0.86 });
    } else {
      this.say('¡A PENALES!', 'Empate: se define desde el punto penal', 'go');
      this.audio?.voice?.say('¡Se terminó el tiempo y nos vamos a la tanda de penales!', { priority: 2, rate: 1.06, pitch: 0.82 });
    }
    // Los caídos reviven para poder cobrar los penales
    for (const p of this.players) {
      const x = -p.team.attack * 4.5 + (p.index - 2) * 1.1;
      const z = clamp(-8 + p.index * 3.4 + (p.teamId === 0 ? 0 : 1.2), -9.5, 9.5);
      p.revive(x, z, Math.atan2(p.team.attack, 0));
    }
    this.penalty = {
      scored: [0, 0], kicksTaken: [0, 0], turn: 0, sudden: false,
      phase: 'setup', timer: 1.3, charge: 0, aim: 0, resultTimer: 0,
      history: [[], []], kicker: null, keeper: null, result: null, keeperTargetZ: 0, resolved: false,
    };
    this.state = 'penalties';
    this.stateTime = 0;
    this.penaltyResult = null;
    this.penaltyWinner = null;
    this.excitement = 0.8;
    this.ui?.showHud(true);
    this.ui?.updatePenalty?.(this.penalty);
    this.setupPenaltyKick();
  }

  setupPenaltyKick() {
    const pn = this.penalty;
    if (!pn) return;
    const turn = pn.turn;
    const team = this.teams[turn];
    const kicker = team[(pn.kicksTaken[turn] || 0) % team.length] || team[0];
    const other = this.teams[1 - turn];
    const keeper = other.find((p) => p.isGK) || other[0];
    pn.kicker = kicker;
    pn.keeper = keeper;
    pn.phase = 'ready';
    pn.timer = 1.6;
    pn.charge = 0;
    pn.aim = 0;
    pn.result = null;
    pn.resultTimer = 0;
    pn.keeperTargetZ = 0;
    pn.keeperDive = false;
    pn.keeperKickZ = 0;
    pn.resolved = false;
    pn.flightTimer = 0;
    const attack = TEAMS[turn].attack;
    const goalX = attack * COURT.halfL;
    const spotX = goalX - attack * 9.5;

    // Posicionar a todos: pateador, arquero y resto mirando desde lejos
    for (const p of this.players) {
      if (p === kicker) {
        p.place(spotX - attack * 0.8, 0, Math.atan2(attack, 0));
        p.kickAnim = 0; p.charging = false; p.charge = 0; p.cover = false; p.dead = false;
      } else if (p === keeper) {
        p.place(goalX - attack * 0.72, 0, Math.atan2(-attack, 0));
        p.dead = false; p.cover = false;
        pn.keeperKickZ = p.pos.z;
      } else {
        const z = clamp(-8 + p.index * 3.4 + (p.teamId === 0 ? -0.8 : 0.8), -9.2, 9.2);
        p.place(-p.team.attack * 4.5 + (p.index - 2) * 0.9, z, Math.atan2(p.team.attack, 0));
        p.dead = false; p.cover = false;
      }
    }
    this.ball.reset();
    this.ball.pos.set(spotX, 0.225, 0);
    this.ball.vel.set(0, 0, 0);
    this.ball.curve = 0;
    this.ball.group.position.copy(this.ball.pos);
    this.ball.group.visible = true;
    this.ball.lastTouch = null;
    this.ball.lastKick = null;

    // Cámara detrás del pateador mirando al arco
    const camX = spotX - attack * 3.6;
    this.rig.snap(
      new THREE.Vector3(camX, 3.3, 2.9),
      new THREE.Vector3(goalX - attack * 0.6, 1.2, 0)
    );
    this.ui?.updatePenalty?.(pn);
  }

  takePenaltyShot() {
    const pn = this.penalty;
    if (!pn || pn.phase !== 'ready') return;
    const kicker = pn.kicker;
    const attack = TEAMS[pn.turn].attack;
    const goalX = attack * COURT.halfL;
    const humanEntry = this.humanEntries.find((e) => e.team === pn.turn);
    let aim = pn.aim;
    let power = pn.charge;
    if (!humanEntry) {
      const options = [-0.86, -0.48, 0, 0.48, 0.86];
      aim = pick(options) + rand(-0.08, 0.08);
      power = rand(0.65, 1);
    }
    aim = clamp(aim, -1, 1);
    power = clamp(power, 0.18, 1);
    const targetZ = clamp(aim * (COURT.goalW - 0.35), -COURT.goalW + 0.3, COURT.goalW - 0.3);
    const dx = goalX - this.ball.pos.x;
    const dz = targetZ - this.ball.pos.z;
    const dl = Math.hypot(dx, dz) || 1;
    const speed = 19 + power * 9;
    this.ball.vel.set((dx / dl) * speed, 1.0 + power * 1.7, (dz / dl) * speed);
    this.ball.curve = clamp(aim * 0.05, -0.12, 0.12);
    this.ball.lastTouch = kicker;
    this.ball.lastKick = kicker;
    kicker.kickAnim = 0.28;
    kicker.lastKickAt = this.time;
    this.audio.kick(1.1);
    this.camera.addTrauma(0.06);
    const skill = clamp(this.gkSkill ?? 0.85, 0.45, 1.15);
    // El arquero lee el disparo a veces y otras adivina un palo; así los penales
    // son convertibles y el margen depende de la dificultad.
    const readChance = 0.03 + skill * 0.10;
    let guess;
    if (Math.random() < readChance) {
      guess = targetZ + rand(-0.55, 0.55);
    } else {
      const r = Math.random();
      if (r < 0.34) guess = -COURT.goalW + rand(0.15, 0.75);
      else if (r < 0.68) guess = rand(-0.5, 0.5);
      else guess = COURT.goalW - rand(0.15, 0.75);
    }
    pn.keeperTargetZ = clamp(guess, -COURT.goalW - 0.15, COURT.goalW + 0.15);
    pn.keeperDive = true;
    pn.phase = 'flight';
    pn.flightTimer = 0;
    pn.kickPower = power;
    pn.result = null;
    pn.resolved = false;
    this.ui?.updatePenalty?.(pn);
  }

  finishPenaltyKick(result) {
    const pn = this.penalty;
    if (!pn || pn.phase === 'result') return;
    pn.phase = 'result';
    pn.result = result;
    pn.resultTimer = 1.6;
    pn.kicksTaken[pn.turn]++;
    const kicker = pn.kicker;
    if (result === 'goal') {
      pn.scored[pn.turn]++;
      pn.history[pn.turn].push('gol');
      this.say('¡GOL EN PENALES!', `${kicker?.cfg?.full || 'ALGUIEN'} · ${TEAMS[pn.turn].name}`, 'goal');
      this.audio?.voice?.say('¡Gol en la tanda de penales!', { priority: 3, rate: 1.08, pitch: 0.88 });
      this.audio.goal?.();
      this.fx.goalConfetti(
        { x: TEAMS[pn.turn].attack * (COURT.halfL - 0.8), y: 1.2, z: 0 },
        TEAMS[pn.turn].color
      );
      this.audio.crowdSwell?.(0.9);
      this.rig.punchFov?.(4);
    } else if (result === 'save') {
      pn.history[pn.turn].push('atajada');
      this.say(`¡ATAJÓ ${pn.keeper?.cfg?.full || 'EL ARQUERO'}!`, `PENAL PARA ${TEAMS[pn.turn].name}`, 'save');
      this.audio?.voice?.say('¡Atajada del arquero en los penales!', { priority: 3, rate: 1.08, pitch: 0.92 });
      this.audio.hit?.('hit');
      this.audio.crowdSwell?.(0.6);
      this.rig.punchFov?.(3);
    } else {
      pn.history[pn.turn].push('afuera');
      this.say('¡AFUERA!', `${kicker?.cfg?.full || 'ALGUIEN'} la mandó a pasear`, 'info');
      this.audio?.voice?.say('¡Afuera! Se le fue el penal.', { priority: 3, rate: 1.08, pitch: 0.8 });
      this.audio.ui?.();
      this.audio.crowdSwell?.(0.3);
    }
    this.ui?.updatePenalty?.(pn);
  }

  checkPenaltyWinner() {
    const pn = this.penalty;
    if (!pn) return null;
    const s = pn.scored;
    const k = pn.kicksTaken;
    if (k[0] < 5 || k[1] < 5) {
      const rem0 = Math.max(0, 5 - k[0]);
      const rem1 = Math.max(0, 5 - k[1]);
      if (s[0] > s[1] + rem1) return 0;
      if (s[1] > s[0] + rem0) return 1;
      return null;
    }
    if (k[0] === k[1]) {
      if (s[0] > s[1]) return 0;
      if (s[1] > s[0]) return 1;
    }
    return null;
  }

  advancePenalty() {
    const pn = this.penalty;
    if (!pn) return;
    const winner = this.checkPenaltyWinner();
    if (winner !== null) {
      const score = pn.scored.slice();
      this.penaltyResult = { score, winner, history: pn.history.map((h) => h.slice()) };
      this.penaltyWinner = winner;
      this.penalty = null;
      this.ui?.updatePenalty?.(null);
      this.audio.whistle(true);
      this.audio.crowdSwell(1);
      this.say(
        `¡${TEAMS[winner].name} GANA EN PENALES!`,
        `PENALES ${score[0]} - ${score[1]}`,
        'goal'
      );
      this.audio?.voice?.say(`¡${TEAMS[winner].name} gana en penales ${score[0]} a ${score[1]}!`, { priority: 3, rate: 1.06, pitch: 0.86 });
      this.endMatch();
      return;
    }
    pn.turn = 1 - pn.turn;
    if (pn.turn === 0) pn.sudden = pn.kicksTaken[0] >= 5 && pn.kicksTaken[1] >= 5;
    this.setupPenaltyKick();
  }

  updatePenalties(dt) {
    this.weather?.update?.(dt);
    this.fx.update(dt);
    this.audio.update(dt, false);
    this.arena?.update?.(dt, this.excitement, this.rig.camera.position.z);
    const pn = this.penalty;
    if (!pn) {
      this.ui?.frame(this, true);
      this.ui?.update(dt);
      return;
    }
    const turn = pn.turn;
    const attack = TEAMS[turn].attack;
    const goalX = attack * COURT.halfL;
    const kicker = pn.kicker;
    const keeper = pn.keeper;
    const humanEntry = this.humanEntries.find((e) => e.team === turn);
    this.rig.updatePenalty?.(dt, this.ball.pos, goalX, attack);
    this.updatePenaltyAim(pn, goalX, attack, humanEntry);

    if (pn.phase === 'ready') {
      if (humanEntry) {
        const it = this.input.get(humanEntry.slot);
        pn.aim = clamp(pn.aim + (it.mx || 0) * dt * 2.2, -1, 1);
        if (it.shootHeld) {
          pn.charge = Math.min(1, pn.charge + dt / 0.85);
        } else if (pn.charge > 0.07 || it.shootPressed) {
          if (pn.charge < 0.18) pn.charge = 0.22;
          this.takePenaltyShot();
        }
      } else {
        pn.timer -= dt;
        if (pn.timer <= 0.75) {
          const options = [-0.86, -0.48, 0, 0.48, 0.86];
          pn.aim = pick(options);
          pn.charge = Math.min(0.95, 0.55 + (1.6 - pn.timer) * 0.35);
        }
        if (pn.timer <= 0) this.takePenaltyShot();
      }
      if (pn.phase === 'ready' && kicker) {
        const targetZ = clamp(pn.aim * (COURT.goalW - 0.4), -COURT.goalW + 0.3, COURT.goalW - 0.3);
        kicker.face = dampAngle(kicker.face, Math.atan2(goalX - kicker.pos.x, targetZ - kicker.pos.z), 8, dt);
      }
      if (pn.phase === 'ready') {
        for (const p of this.players) p.update(dt, this, NEUTRAL);
        this.applyPenaltyKeeperPose(keeper, pn);
        this.ball.group.position.copy(this.ball.pos);
        this.ui?.frame(this, true);
        this.ui?.update(dt);
        return;
      }
    }

    if (pn.phase === 'flight') {
      pn.flightTimer += dt;
      if (keeper) {
        const dz = pn.keeperTargetZ - keeper.pos.z;
        const speed = 15 + (this.gkSkill || 0.85) * 4;
        const step = Math.sign(dz) * Math.min(Math.abs(dz), speed * dt);
        keeper.pos.z = clamp(keeper.pos.z + step, -COURT.goalW - 0.35, COURT.goalW + 0.35);
        keeper.face = Math.atan2(-attack, 0);
      }
      this.ball.update(dt, this);
      const b = this.ball;
      const keeperDist = keeper ? Math.hypot(b.pos.x - keeper.pos.x, b.pos.z - keeper.pos.z) : 99;
      const inMouth = Math.abs(b.pos.z) < COURT.goalW - 0.05 && b.pos.y < COURT.goalH - 0.04;
      const crossedLine = attack > 0 ? b.pos.x >= COURT.halfL - 0.18 : b.pos.x <= -COURT.halfL + 0.18;
      if (!pn.resolved && pn.flightTimer > 0.1 && keeper && keeperDist < 0.72 && b.pos.y < 2.35 && Math.abs(b.pos.x - goalX) < 2.2) {
        pn.resolved = true;
        b.vel.x = -attack * Math.max(5, Math.abs(b.vel.x) * 0.35);
        b.vel.y = 2.8;
        b.vel.z += rand(-2, 2);
        this.fx.hit({ x: b.pos.x, y: b.pos.y, z: b.pos.z }, 0xffffff, false);
        this.finishPenaltyKick('save');
      } else if (!pn.resolved && crossedLine && inMouth) {
        pn.resolved = true;
        this.finishPenaltyKick('goal');
      } else if (!pn.resolved && (pn.flightTimer > 1.65 || (crossedLine && !inMouth))) {
        pn.resolved = true;
        this.finishPenaltyKick('miss');
      }
      if (pn.phase === 'result') {
        for (const p of this.players) p.update(dt, this, NEUTRAL);
        this.applyPenaltyKeeperPose(keeper, pn);
        this.ui?.frame(this, true);
        this.ui?.update(dt);
        return;
      }
    }

    if (pn.phase === 'result') {
      for (const p of this.players) p.update(dt, this, NEUTRAL);
      this.applyPenaltyKeeperPose(keeper, pn);
      this.ball.update(dt, this);
      pn.resultTimer -= dt;
      if (pn.resultTimer <= 0) {
        this.advancePenalty();
        return;
      }
    }
    this.excitement = damp(this.excitement, 0, 0.8, dt);
    this.ui?.updatePenalty?.(pn);
    this.ui?.frame(this, true);
    this.ui?.update(dt);
  }

  // ---------------------------------------------------------
  //  Enfermera que revive a los caídos después de 1 minuto
  // ---------------------------------------------------------
  spawnNurse(target) {
    if (!target) return null;
    let model;
    try { model = makeNurseModel(); } catch (e) { model = null; }
    if (!model) {
      target.revive(target.pos.x, target.pos.z, target.face, 0.65);
      return null;
    }
    const side = target.pos.z >= 0 ? 1 : -1;
    const startX = clamp(target.pos.x, -12, 12);
    const startZ = side * (COURT.wallZ + 2.4);
    model.position.set(startX, 0, startZ);
    model.rotation.y = Math.atan2(target.pos.x - startX, target.pos.z - startZ);
    this.scene.add(model);
    const nurse = {
      model, target, x: startX, z: startZ, side,
      pos: new THREE.Vector3(startX, 0, startZ),
      exitX: startX, exitZ: startZ,
      phase: 'walk', timer: 0, fxTimer: 0, speed: 6.4,
      teamId: -1, isNurse: true, dead: false, stunTimer: 0,
      hp: 35, maxHp: 35, scared: false, item: null, itemUses: 0,
      cfg: { name: 'ENFERMERA', full: 'La Enfermera' },
    };
    const firstNurse = this.nurses.length === 0;
    this.nurses.push(nurse);
    const line = this.audio?.commentNurse?.(this.time);
    if (line || firstNurse) {
      this.say(
        '¡ENFERMERA AL RESCATE!',
        line ? `"${line}"` : `${target.cfg.full} tiene visita con jeringa y botiquín`,
        'info'
      );
    }
    this.audio?.crowdSwell?.(0.45);
    return nurse;
  }

  hitNurse(nurse, source, itemType = 'tackle', nx = 0, nz = 0, charge = 1) {
    if (!nurse || nurse.scared || nurse.phase === 'leave' || !nurse.model) return false;
    nurse.scared = true;
    nurse.hp = 0;
    nurse.phase = 'leave';
    nurse.timer = 4.0;
    nurse.exitX = nurse.x;
    nurse.exitZ = nurse.side * (COURT.wallZ + 3.2);
    const target = nurse.target;
    if (target && target.dead) target.reviveIn = Math.max(target.reviveIn || 0, 25);
    const def = itemType === 'tackle' ? { damage: 16, sound: 'hit' } : (ITEMS[itemType] || { damage: 10, sound: 'hit' });
    this.fx.hit({ x: nurse.x, y: 1.1, z: nurse.z }, 0xff7fa8, true);
    this.fx.wave({ x: nurse.x, z: nurse.z }, 0xff7fa8, 3.2);
    this.fx.dust({ x: nurse.x, y: 0.1, z: nurse.z }, { x: -nx, z: -nz }, 0xf7d6e0);
    this.audio?.hit?.(itemType === 'tackle' ? 'hit' : (def.sound || 'hit'));
    this.audio?.stun?.();
    this.camera?.addTrauma?.(0.25);
    if (source && source.humanSlot >= 0) {
      this.input.rumble(source.humanSlot, 0.4, 0.3, 120);
      source.stats.hits = (source.stats.hits || 0) + 1;
    }
    this.haptic?.(45);
    this.say(
      '¡ENFERMERA ASUSTADA!',
      `Salió corriendo sin curar a ${target?.cfg?.full || 'nadie'}`,
      'save'
    );
    this.audio?.voice?.say(
      `¡Enfermera asustada! No curó a ${target?.cfg?.full || 'nadie'}.`,
      { priority: 3, rate: 1.08, pitch: 0.94 }
    );
    this.audio?.crowdSwell?.(0.55);
    this.excitement = Math.min(1, this.excitement + 0.3);
    return true;
  }

  updateNurses(dt) {
    if (!this.nurses.length) return;
    for (let i = this.nurses.length - 1; i >= 0; i--) {
      const n = this.nurses[i];
      const model = n.model;
      const target = n.target;
      const ud = model.userData?.nurse;
      if (!n.scared && n.phase !== 'leave') {
        for (const p of this.players) {
          if (p.dead || p.stunTimer > 0 || p.tackleTimer <= 0) continue;
          const d = Math.hypot(p.pos.x - n.x, p.pos.z - n.z);
          if (d < 1.25 && !(p.tackleHit && p.tackleHit.has(n))) {
            p.tackleHit?.add(n);
            this.hitNurse(n, p, 'tackle', (n.x - p.pos.x) / (d || 1), (n.z - p.pos.z) / (d || 1), p.tacklePower || 1);
            break;
          }
        }
      }
      if (n.phase === 'walk') {
        const tx = target ? target.pos.x : n.x;
        const tz = target ? target.pos.z : n.z;
        const dx = tx - n.x, dz = tz - n.z;
        const d = Math.hypot(dx, dz);
        if (!target || !target.dead) {
          n.phase = 'leave';
          n.exitZ = n.side * (COURT.wallZ + 3.0);
        } else if (d < 1.25) {
          n.phase = 'heal';
          n.timer = 1.5;
          n.fxTimer = 0;
          model.rotation.y = Math.atan2(dx, dz);
          this.audio?.voice?.say(`¡Jeringa y botiquín para ${target.cfg.full}!`, { priority: 2, rate: 1.12, pitch: 0.9 });
        } else {
          const step = Math.min(d, n.speed * dt);
          n.x += (dx / d) * step;
          n.z += (dz / d) * step;
          model.rotation.y = Math.atan2(dx, dz);
          ud?.animate(dt, n.speed, false);
        }
        model.position.set(n.x, 0, n.z);
      } else if (n.phase === 'heal') {
        n.timer -= dt;
        if (target) {
          const dx = target.pos.x - n.x, dz = target.pos.z - n.z;
          model.rotation.y = Math.atan2(dx, dz);
        }
        ud?.animate(dt, 0, true);
        n.fxTimer -= dt;
        if (n.fxTimer <= 0 && target) {
          n.fxTimer = 0.18;
          this.fx.burst({ x: target.pos.x, y: 0.9, z: target.pos.z }, 0x7dff6a, 6, {
            speed: 1.8, up: 2.2, size: 0.11, life: 0.55, gravity: -1.5,
          });
          this.fx.burst({ x: target.pos.x, y: 1.1, z: target.pos.z }, 0xfff3d6, 4, {
            speed: 1.4, up: 2.0, size: 0.09, life: 0.5, gravity: -1,
          });
        }
        if (n.timer <= 0) {
          if (target && target.dead) {
            target.revive(target.pos.x, target.pos.z, target.face, 0.65);
            if (target.humanSlot >= 0) this.unlockAchievement('renacido');
            this.ui?.eventToast(`${target.cfg.full} REVIVIÓ · JERINGA Y BOTIQUÍN`);
            this.say('¡REVIVIÓ!', `${target.cfg.full} volvió con jeringa y botiquín`, 'save');
            this.audio?.voice?.say(`¡${target.cfg.full} revivió con jeringa y botiquín!`, { priority: 2, rate: 1.06, pitch: 0.86 });
            this.audio?.crowdSwell?.(0.7);
            this.fx.wave(target.pos, 0x7dff6a, 3.2);
          }
          n.phase = 'leave';
          n.timer = 0.8;
          n.exitZ = n.side * (COURT.wallZ + 3.0);
        }
      } else if (n.phase === 'leave') {
        n.timer -= dt;
        const dx = n.exitX - n.x, dz = n.exitZ - n.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.1) {
          const step = Math.min(d, n.speed * 1.15 * dt);
          n.x += (dx / d) * step;
          n.z += (dz / d) * step;
          model.rotation.y = Math.atan2(dx, dz);
          ud?.animate(dt, n.speed, false);
          model.position.set(n.x, 0, n.z);
        }
        if (d <= 0.2) {
          this.scene.remove(model);
          model.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose?.();
          });
          this.nurses.splice(i, 1);
        }
      }
      if (n.pos) n.pos.set(n.x, 0, n.z);
    }
  }

  clearNurses() {
    for (const n of this.nurses) {
      if (n.model) {
        this.scene.remove(n.model);
        n.model.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose?.();
        });
      }
    }
    this.nurses.length = 0;
  }

  // ---------------------------------------------------------
  //  Tutorial interactivo
  // ---------------------------------------------------------
  startTutorial() {
    if (this.netHost || this.netClient) return false;
    if (this.input.touchDevice && !this.input.slots.some((s) => s && s.type === 'touch')) {
      this.enableTouchPlayer(true);
    }
    if (!this.input.touchDevice && !this.input.slots[0]) {
      this.input.slots[0] = { type: 'key', km: 0 };
      this.onJoin(0);
    }
    if (this.input.joinedCount === 0) this.onJoin(0);
    if (this.input.joinedCount === 0) return false;
    this.gameMode = 'practice';
    this.tutorial = { step: 0, move: 0, done: false };
    this.ui?.refreshSettings?.();
    this.startMatch();
    this.audio.unlock();
    this.audio.ui();
    return true;
  }

  stopTutorial() {
    if (!this.tutorial) return;
    this.tutorial = null;
    this.ui?.updateTutorial?.(null);
    this.ui?.toast('TUTORIAL SALTADO · SEGUÍ JUGANDO LIBRE');
    this.audio.ui();
  }

  advanceTutorial() {
    const tut = this.tutorial;
    if (!tut || tut.done) return;
    tut.step++;
    tut.move = 0;
    if (tut.step >= TUTORIAL_STEPS.length) {
      tut.done = true;
      this.tutorial = null;
      this.ui?.updateTutorial?.(null);
      this.ui?.showBanner('¡TUTORIAL COMPLETADO!', 'Ya sabés moverte, disparar, pasar, usar objetos y cambiar de jugador', 'goal');
      this.audio.crowdSwell(0.8);
      this.audio.whistle(true);
      this.audio.voice?.say('¡Tutorial completado! Ahora a jugar callejero.', { priority: 2, rate: 1.05, pitch: 0.82 });
      this.ui?.refreshRecords?.();
      return;
    }
    this.ui?.updateTutorial?.(tut);
    this.audio.ui();
  }

  onTutorialEvent(type) {
    const tut = this.tutorial;
    if (!tut || tut.done) return;
    const step = TUTORIAL_STEPS[tut.step];
    if (!step || step.id !== type) return;
    this.advanceTutorial();
  }

  updateTutorialProgress(dt) {
    const tut = this.tutorial;
    if (!tut || tut.done || tut.step !== 0) return;
    const hp = this.humanEntries[0]?.player;
    if (!hp || hp.dead) return;
    if (Math.hypot(hp.vel.x, hp.vel.z) > 0.8) {
      tut.move += dt;
      if (tut.move >= 2.5) this.advanceTutorial();
    }
  }

  // ---------------------------------------------------------
  //  Penalty aim marker + keeper dive pose
  // ---------------------------------------------------------
  updatePenaltyAim(pn, goalX, attack, humanEntry) {
    const sprite = this.penaltyAim;
    if (!sprite) return;
    if (!pn || !humanEntry || !['ready', 'flight'].includes(pn.phase)) {
      sprite.visible = false;
      return;
    }
    const targetZ = clamp(pn.aim * (COURT.goalW - 0.45), -COURT.goalW + 0.3, COURT.goalW - 0.3);
    sprite.visible = true;
    sprite.position.set(goalX - attack * 0.08, 1.25, targetZ);
    const pulse = 1 + Math.sin(this.time * 9) * 0.06;
    sprite.scale.setScalar(1.05 * pulse);
    sprite.material.opacity = pn.phase === 'flight' ? 0.35 : 0.92;
  }

  applyPenaltyKeeperPose(keeper, pn) {
    if (!keeper || !pn) return;
    const parts = keeper.group?.userData?.parts;
    if (!parts?.bodyGroup) return;
    const dive = pn.phase === 'ready' ? 0 : (pn.phase === 'flight' ? clamp(pn.flightTimer / 0.34, 0, 1) : 1);
    if (dive <= 0) return;
    const dir = Math.sign(pn.keeperTargetZ - (pn.keeperKickZ ?? 0)) || (pn.keeperTargetZ >= 0 ? 1 : -1);
    parts.bodyGroup.rotation.z = -dir * dive * 1.12;
    parts.bodyGroup.position.x = dir * dive * 0.34;
    parts.bodyGroup.position.y = -dive * 0.26;
  }

  handleGlobalKey(e) {
    if (e.code === 'KeyM') {
      const m = this.audio.toggleMute();
      this.ui?.setMuted(m);
      this.ui?.toast(m ? 'SONIDO APAGADO' : 'SONIDO PRENDIDO');
    }
    if (e.code === 'KeyC') this.cycleCamera();
  }

  handleStart() {
    if (this.state === 'menu' && this.ui?.settingsOpen) {
      this.ui.closeSettings();
      return;
    }
    if (this.state === 'menu' && this.ui?.teamsOpen) {
      this.ui.closeTeams();
      return;
    }
    if (this.state === 'menu') this.startMatch();
    else if (this.state === 'ended') this.rematch();
    else if (this.state === 'replay') this.skipReplay();
  }

  // Lee los bordes de input del frame (pausa, start, saltar repetición).
  processInput() {
    if (this.netClient) {
      if (this.input.pausePressed || this.input.startPressed) this.net?.stop?.(true);
      return;
    }
    if (this.ui?.helpOpen) {
      if (this.input.startPressed || this.input.pausePressed) {
        this.ui.closeHelp();
        return;
      }
    }
    if (this.ui?.settingsOpen) {
      if (this.input.startPressed || this.input.pausePressed) {
        this.ui.closeSettings();
        return;
      }
    }
    if (this.state === 'menu') {
      // Con la grilla de equipos abierta, LB/LT no cambia el lado del jugador.
      const teamsOpen = !!this.ui?.teamsOpen;
      for (let slot = 0; slot < 4; slot++) {
        const toggle = this.input.consumeTeamToggle(slot);
        if (toggle && !teamsOpen) this.cycleTeam(slot);
      }
    }
    let consumed = false;
    if (this.state === 'replay' && (this.input.anyShootPressed || this.input.startPressed)) {
      this.skipReplay();
      consumed = true;
    }
    if (consumed) return;
    if (this.input.pausePressed) {
      this.handlePause();
      return;
    }
    if (this.input.startPressed) {
      if (this.state === 'paused') this.togglePause();
      else if (this.state === 'menu' || this.state === 'ended') this.handleStart();
      else if (['play', 'countdown', 'goal', 'penalties'].includes(this.state)) this.togglePause();
    }
  }

  handlePause() {
    if (this.state === 'ended') { this.toMenu(); return; }
    if (this.state === 'paused') this.togglePause();
    else if (['play', 'countdown', 'goal', 'replay', 'penalties'].includes(this.state)) this.togglePause();
  }
}
