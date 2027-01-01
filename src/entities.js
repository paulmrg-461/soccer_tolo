// ============================================================
//  Entidades: jugadores, pelota y objetos recogibles
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COURT, ITEMS, TEAMS, SLOT_COLORS, SIZE_PROFILES } from './const.js';
import { makeCharacter, makeBall, makeItemModel, disposeItemModel, makeNameTag, mat } from './models.js';
import { applyRigKick } from './rigged.js';
import { clamp, damp, dampAngle, rand, TAU } from './utils.js';

const P_RADIUS = 0.46;
const SHOCK_AXIS_X = new THREE.Vector3(1, 0, 0);
const SHOCK_AXIS_Z = new THREE.Vector3(0, 0, 1);
const SHOCK_Q = new THREE.Quaternion();
// Dirección temporal para el polvo (fx.dust copia x/z en el acto).
const _dustDir = { x: 0, z: 0 };
const _shotDir = { x: 0, z: 0 };
const _shotOpts = { charged: 0, kind: 'shot', curve: 0 };
const _headerOpts = { kind: 'header', curve: 0 };
const _bicycleOpts = { kind: 'bicycle', curve: 0 };

export class Player {
  constructor({ cfg, teamId, index, humanSlot, scene }) {
    this.cfg = cfg;
    this.teamId = teamId;
    this.team = TEAMS[teamId];
    this.index = index;
    this.humanSlot = humanSlot; // 0..3 o -1 para IA
    this.isGK = !!cfg.gk;
    const profile = SIZE_PROFILES[cfg.size] || SIZE_PROFILES.normal;
    this.size = cfg.size || 'normal';
    this.bodyType = cfg.bodyType || 'normal';
    this.profile = profile;
    this.bodyScale = profile.scale;
    // complexión: el gordito pesa y empuja más pero arranca/gira más pesado;
    // el flaco es más liviano y ágil (paridad con la versión Unity).
    this.bodyMass = this.bodyType === 'fat' ? 1.18 : this.bodyType === 'thin' ? 0.9 : 1;
    const bodySpeed = this.bodyType === 'fat' ? 0.97 : this.bodyType === 'thin' ? 1.03 : 1;
    const bodyAccel = this.bodyType === 'fat' ? 0.95 : this.bodyType === 'thin' ? 1.04 : 1;
    const bodyTurn = this.bodyType === 'fat' ? 0.95 : this.bodyType === 'thin' ? 1.04 : 1;
    this.damageMult = profile.damage;
    this.damageTaken = profile.damageTaken;
    this.knockResist = profile.knockResist;
    this.stunResist = profile.stunResist;
    this.accel = profile.accel * bodyAccel;
    this.turnRate = profile.turn * bodyTurn;
    this.staminaDrain = profile.staminaDrain * (this.bodyType === 'fat' ? 1.12 : this.bodyType === 'thin' ? 0.9 : 1);
    this.staminaRegen = profile.staminaRegen * (this.bodyType === 'fat' ? 0.92 : this.bodyType === 'thin' ? 1.08 : 1);
    this.chargeRate = profile.chargeRate;
    this.shotPower = profile.shotPower;
    this.control = profile.control;
    this.tackleCdMult = profile.tackleCd;
    this.baseSpeed = profile.baseSpeed * bodySpeed;
    this.sprintSpeed = profile.sprintSpeed * bodySpeed;
    this.radius = P_RADIUS * this.bodyScale;
    this.group = makeCharacter(cfg, teamId, {
      showTag: humanSlot >= 0,
      tag: humanSlot >= 0 ? `P${humanSlot + 1}` : '',
    });
    this.rig = this.group.userData.rig || null;
    scene.add(this.group);
    // cuerpo más grande o más chico; los marcadores acompañan la escala
    const parts = this.group.userData.parts;
    parts.bodyGroup.scale.setScalar(this.bodyScale);
    parts.tag.position.y = 2.36 * this.bodyScale;
    parts.stars.position.y = 1.96 * this.bodyScale;
    parts.shadow.scale.setScalar(this.bodyScale);
    parts.shadow.visible = false;
    parts.ring.scale.setScalar(this.bodyScale);
    parts.chargeRing.scale.setScalar(this.bodyScale);
    // marcador de control: anillo exterior + flecha flotante por slot
    const slotColor = humanSlot >= 0 ? SLOT_COLORS[humanSlot] : this.team.accent;
    const selectorRingMat = new THREE.MeshBasicMaterial({
      color: slotColor, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide,
    });
    selectorRingMat.forceSinglePass = true;
    const selectorRing = new THREE.Mesh(new THREE.RingGeometry(0.84, 0.95, 32), selectorRingMat);
    selectorRing.rotation.x = -Math.PI / 2;
    selectorRing.position.y = 0.022;
    selectorRing.scale.setScalar(this.bodyScale);
    selectorRing.visible = false;
    this.group.add(selectorRing);
    const selectorArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.23, 0.44, 4),
      new THREE.MeshBasicMaterial({
        color: slotColor, transparent: true, opacity: 0, depthWrite: false,
      })
    );
    selectorArrow.rotation.x = Math.PI;
    selectorArrow.rotation.y = Math.PI / 4;
    selectorArrow.position.y = 3.14 * this.bodyScale;
    selectorArrow.visible = false;
    this.group.add(selectorArrow);
    this.selectorRing = selectorRing;
    this.selectorArrow = selectorArrow;
    // Anillo interior + anillo exterior de control fusionados en una sola
    // geometría (1 draw por jugador controlado); selectorRing queda como
    // referencia ligera sin render para conservar la API de actualización.
    if (parts.ring?.geometry && selectorRing.geometry) {
      const inner = parts.ring.geometry.clone();
      inner.translate(0, 0, 0.018);
      const outer = selectorRing.geometry.clone();
      outer.translate(0, 0, 0.022);
      const mergedRing = mergeGeometries([inner, outer], false);
      inner.dispose();
      outer.dispose();
      if (mergedRing) {
        const oldRingGeo = parts.ring.geometry;
        parts.ring.geometry = mergedRing;
        parts.ring.position.y = 0;
        parts.ring.rotation.x = -Math.PI / 2;
        const owned = this.group.userData?.owned;
        if (owned?.geometries) {
          const gi = owned.geometries.indexOf(oldRingGeo);
          if (gi >= 0) owned.geometries.splice(gi, 1);
          owned.geometries.push(mergedRing);
        }
        oldRingGeo?.dispose?.();
        this.group.remove(selectorRing);
        selectorRing.geometry.dispose?.();
      }
    }
    // material propio para el flash de golpe (no compartir con el resto del equipo).
    // Conserva los hooks del shader (decals fusionados en Kit_all).
    const torsoPart = this.group.userData.parts.torso;
    if (torsoPart?.material) {
      const srcMat = torsoPart.material;
      const torsoMat = srcMat.clone();
      if (srcMat.onBeforeCompile && srcMat.customProgramCacheKey) {
        torsoMat.onBeforeCompile = srcMat.onBeforeCompile;
        torsoMat.customProgramCacheKey = srcMat.customProgramCacheKey;
      }
      torsoMat.emissive = new THREE.Color(0xffffff);
      torsoMat.emissiveIntensity = 0;
      torsoPart.material = torsoMat;
    }
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3();
    this.face = this.teamId === 0 ? Math.PI / 2 : -Math.PI / 2;
    this.aimX = 0;
    this.aimZ = 0;
    this.stamina = 100;
    this.staminaBlocked = false;
    this._sprintRamp = 0;
    this._pivotTimer = 0;
    this._jostleTimer = 0;
    this._jostleX = 0;
    this._jostleZ = 0;
    this._bodyRoll = 0;
    this._bodyRollVel = 0;
    this._bodyPitch = 0;
    this._bodyPitchVel = 0;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.helmet = 0;
    this.item = null;
    this.itemUses = 0;
    this.itemCooldown = 0;
    this.equipTimer = 0;
    this.charge = 0;
    this.charging = false;
    this.kickAnim = 0;
    this.itemAnim = 0;
    this.tackleTimer = 0;
    this.tackleCd = 0;
    this.fartCharge = 0;
    this.fartCd = 0;
    this.celebrateTimer = 0;
    this.saveAnim = 0;
    this.saveDir = 0;
    this.headerCd = 0;
    this.oneTwo = null;
    this.paredTimer = 0;
    this.tackleDirX = 0;
    this.tackleDirZ = 0;
    this.dashTimer = 0;
    this.dashCd = 0;
    this.dashX = 0;
    this.dashZ = 0;
    this.dribbleWindow = 0;
    this.dribbleCd = 0;
    this.tackleHit = null;
    this.animPhase = rand(0, TAU);
    this.stepTimer = 0;
    this.lastKickAt = -10;
    this.lastSaveAt = -10;
    this.stats = { goals: 0, assists: 0, hits: 0, items: 0, tackles: 0, saves: 0, kills: 0, deaths: 0 };
    this.maxHp = profile.hp;
    this.hp = this.maxHp;
    this.lowHealthSaid = false;
    this.dead = false;
    this.cover = false;
    this.coverLock = 0;
    const coverMat = new THREE.MeshBasicMaterial({
      color: 0x7fe0ff, transparent: true, opacity: 0.1, depthWrite: false,
      side: THREE.DoubleSide,
    });
    coverMat.forceSinglePass = true;
    this.coverShield = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 10), coverMat);
    this.coverShield.position.y = 1.0 * this.bodyScale;
    this.coverShield.scale.setScalar(this.bodyScale);
    this.coverShield.visible = false;
    this.group.add(this.coverShield);

    // barra de vida flotante
    this.hpCanvas = document.createElement('canvas');
    this.hpCanvas.width = 128;
    this.hpCanvas.height = 22;
    this.hpTex = new THREE.CanvasTexture(this.hpCanvas);
    this.hpTex.colorSpace = THREE.SRGBColorSpace;
    this.hpBar = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.hpTex, transparent: true, depthWrite: false, depthTest: false,
    }));
    this.hpBar.position.y = 2.10 * this.bodyScale;
    this.hpBar.scale.set(1.25, 0.21, 1);
    this.hpBar.visible = false;
    this.group.add(this.hpBar);
    this._drawHp();

    // barra de stamina flotante (solo jugadores controlados)
    this.stamCanvas = document.createElement('canvas');
    this.stamCanvas.width = 128;
    this.stamCanvas.height = 14;
    this.stamTex = new THREE.CanvasTexture(this.stamCanvas);
    this.stamTex.colorSpace = THREE.SRGBColorSpace;
    this.stamBar = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.stamTex, transparent: true, depthWrite: false, depthTest: false,
    }));
    this.stamBar.position.y = 1.94 * this.bodyScale;
    this.stamBar.scale.set(1.08, 0.12, 1);
    this.stamBar.visible = false;
    this.group.add(this.stamBar);
    this._lastStaminaDraw = -1;
    this._drawStamina();

    // marca de chumado
    this.deadMark = makeNameTag('CHUMADO', '#ff4b42');
    this.deadMark.scale.set(1.1, 0.42, 1);
    this.deadMark.position.y = 1.25 * this.bodyScale;
    this.deadMark.visible = false;
    this.group.add(this.deadMark);

    this.aiTimer = 0;
    this.aiState = null;
    this.runPhase = rand(0, TAU);
    this.shotHold = false;
    this._prevShootHeld = false;
    this._prevPass = false;
    this._prevShort = false;
    this._prevItem = false;
    this._prevLong = false;
    this._prevCross = false;
    this.bufShort = 0;
    this.bufLong = 0;
    this.bufCross = 0;
    this.actionCharge = 0;
    this.crossMode = null;
    this._tackleActive = false;
    this.tackleHits = 0;
    this.tacklePower = 1;
    this._heldModel = null;
    this.isHuman = humanSlot >= 0;
    this.inputLabel = '';
    this.hitFlash = 0;
    this.shockTimer = 0;
    this.switchFlash = 0;
    this.pendingFace = null;
    this.footstep = 0;
    this.reaction = rand(0.12, 0.28);
    this.deathTwist = 0;
    this.reviveIn = 0;
    this._game = null;
    this.knockActive = false;
    this._knockInit = false;
    this.knockY = 0;
    this.knockVy = 0;
    this.knockBounces = 0;
    this.knockLanded = true;
    this.knockForce = 0;
    this.knockDirX = 0;
    this.knockDirZ = 0;
    this._fallX = 0;
    this._fallZ = 0;
    this._fallYaw = 0;
    this.knockTiltX = 0;
    this.knockTiltZ = 0;
    this._knockRecover = 0;
    this._stunElapsed = 0;
    this._deadSlideT = 0;
    this._knockLandEvent = false;
    this._knockBounceEvent = false;
  }

  _resetKnock() {
    this.knockActive = false;
    this._knockInit = false;
    this.knockY = 0;
    this.knockVy = 0;
    this.knockBounces = 0;
    this.knockLanded = true;
    this.knockForce = 0;
    this.knockDirX = 0;
    this.knockDirZ = 0;
    this._fallX = 0;
    this._fallZ = 0;
    this._fallYaw = 0;
    this.knockTiltX = 0;
    this.knockTiltZ = 0;
    this._knockRecover = 0;
    this._stunElapsed = 0;
    this._deadSlideT = 0;
    this._knockLandEvent = false;
    this._knockBounceEvent = false;
  }

  get pos2() { return { x: this.pos.x, z: this.pos.z }; }
  get speed2() { return Math.hypot(this.vel.x, this.vel.z); }
  get forward() {
    const f = this._fwd || (this._fwd = { x: 0, z: 0 });
    f.x = Math.sin(this.face);
    f.z = Math.cos(this.face);
    return f;
  }

  reset(x, z, face) {
    this.dead = false;
    this.hp = this.maxHp;
    this._resetKnock();
    this.shockTimer = 0;
    this.deathTwist = 0;
    this.reviveIn = 0;
    this.celebrateTimer = 0;
    this.saveAnim = 0;
    this.saveDir = 0;
    this.headerCd = 0;
    this.oneTwo = null;
    this.paredTimer = 0;
    if (this.rig) this.rig.reset();
    this.lowHealthSaid = false;
    this.cover = false;
    this.coverLock = 0;
    this.deadMark.visible = false;
    this.hpBar.visible = false;
    this.stamBar.visible = false;
    this._drawHp();
    this.switchFlash = 0;
    this.place(x, z, face);
    this.stats = { goals: 0, assists: 0, hits: 0, items: 0, tackles: 0, saves: 0, kills: 0, deaths: 0 };
    this.setItem(null);
    this.itemUses = 0;
  }

  // Revivir para penales conservando estadísticas del partido
  revive(x, z, face, hpRatio = 1) {
    this.dead = false;
    this.hp = Math.max(1, Math.round(this.maxHp * Math.max(0.25, Math.min(1, hpRatio))));
    this._resetKnock();
    this.reviveIn = 0;
    this.cover = false;
    this.coverShield.visible = false;
    this.helmet = 0;
    this.shockTimer = 0;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.deathTwist = 0;
    this.celebrateTimer = 0;
    this.saveAnim = 0;
    this.saveDir = 0;
    this.headerCd = 0;
    this.oneTwo = null;
    this.paredTimer = 0;
    this.charging = false;
    this.charge = 0;
    this.crossMode = null;
    this.actionCharge = 0;
    this.fartCharge = 0;
    this.tackleTimer = 0;
    this.tackleCd = 0;
    this.dashTimer = 0;
    this.ballLock = 0;
    this._reviveT = 0;
    this.vel.set(0, 0, 0);
    this.deadMark.visible = false;
    this.hpBar.visible = false;
    this.stamBar.visible = false;
    this.setItem(null);
    if (this.rig) this.rig.reset();
    this._drawHp();
    this.place(x, z, face);
    this.group.userData.parts.bodyGroup.rotation.set(0, 0, 0);
    this.group.userData.parts.bodyGroup.position.set(0, 0, 0);
    this.group.userData.parts.stars.visible = false;
  }

  // Reposicionar sin borrar estadísticas, vida ni objetos (para el saque del medio)
  place(x, z, face) {
    if (this.dead) return;
    this._resetKnock();
    this.pos.set(x, 0, z);
    this.vel.set(0, 0, 0);
    this.face = face;
    this.aimX = 0;
    this.aimZ = 0;
    this.group.position.set(x, 0, z);
    this.group.rotation.y = face;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.shockTimer = 0;
    this.helmet = 0;
    this.ballLock = 0;
    this.charge = 0;
    this.charging = false;
    this.tackleTimer = 0;
    this.tackleCd = 0;
    this.fartCharge = 0;
    this.fartCd = 0;
    this.celebrateTimer = 0;
    this.saveAnim = 0;
    this.saveDir = 0;
    this.headerCd = 0;
    this.oneTwo = null;
    this.paredTimer = 0;
    this.tackleDirX = 0;
    this.tackleDirZ = 0;
    this.dashTimer = 0;
    this.dashCd = 0;
    this.dashX = 0;
    this.dashZ = 0;
    this.dribbleWindow = 0;
    this.dribbleCd = 0;
    this.itemCooldown = 0;
    this.itemAnim = 0;
    this.kickAnim = 0;
    this.stamina = 100;
    this.staminaBlocked = false;
    this._sprintRamp = 0;
    this._pivotTimer = 0;
    this._skidTimer = 0;
    this._jostleTimer = 0;
    this._jostleX = 0;
    this._jostleZ = 0;
    this._bodyRoll = 0;
    this._bodyRollVel = 0;
    this._bodyPitch = 0;
    this._bodyPitchVel = 0;
    this.lastSaveAt = -10;
    this.cover = false;
    this.coverLock = 0;
    this.coverShield.visible = false;
    this.actionCharge = 0;
    this.crossMode = null;
    this.bufShort = 0;
    this.bufLong = 0;
    this.bufCross = 0;
    this._prevShort = false;
    this._prevLong = false;
    this._prevCross = false;
    this._prevItem = false;
    this._tackleActive = false;
    this.aiTimer = 0;
    this.aiState = null;
    this.pendingFace = null;
    this.group.userData.parts.bodyGroup.rotation.set(0, 0, 0);
    this.group.userData.parts.bodyGroup.position.set(0, 0, 0);
    this.group.userData.parts.stars.visible = false;
    this._updateVisual(0.016, 0);
  }

  _drawStamina() {
    const ctx = this.stamCanvas.getContext('2d');
    const w = this.stamCanvas.width, h = this.stamCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(5,8,14,0.82)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(220,235,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    const ratio = clamp(this.stamina / 100, 0, 1);
    ctx.fillStyle = ratio > 0.5 ? '#38e8ff' : ratio > 0.25 ? '#ffd23f' : '#ff4b42';
    ctx.fillRect(3, 3, (w - 6) * ratio, h - 6);
    this.stamTex.needsUpdate = true;
  }

  _drawHp() {
    const ctx = this.hpCanvas.getContext('2d');
    const w = this.hpCanvas.width, h = this.hpCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(5,8,14,0.8)';
    ctx.fillRect(0, 0, w, h);
    const ratio = clamp(this.hp / this.maxHp, 0, 1);
    const col = ratio > 0.6 ? '#7dff6a' : ratio > 0.3 ? '#ffd23f' : '#ff4b42';
    ctx.fillStyle = col;
    ctx.fillRect(3, 3, (w - 6) * ratio, h - 6);
    ctx.strokeStyle = this.team.accent === 0xffd23f ? '#ffd23f' : '#38e8ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    this.hpTex.needsUpdate = true;
    this.hpBar.visible = this.hp < this.maxHp && !this.dead;
  }

  takeDamage(amount, source, game) {
    if (this.dead) return false;
    let dmg = amount * (this.damageTaken || 1);
    if (this.cover) dmg *= 0.35;
    if (this.helmet > 0) dmg = 0;
    this.hp = Math.max(0, this.hp - dmg);
    this._drawHp();
    this.hitFlash = Math.max(this.hitFlash, 0.18);
    if (this.hp <= 0) {
      this.die(source, game);
      return true;
    }
    if (game) game.checkLowHealth(this);
    return false;
  }

  die(source, game) {
    if (this.dead) return;
    this.dead = true;
    this.hp = 0;
    this.cover = false;
    this.coverShield.visible = false;
    this.helmet = 0;
    this.stunTimer = 0;
    this.charging = false;
    this.charge = 0;
    this.tackleTimer = 0;
    this.itemCooldown = 0;
    this.deadMark.visible = true;
    this.hpBar.visible = false;
    this.setItem(null);
    this.itemUses = 0;
    this.stats.deaths++;
    this.reviveIn = 60;
    // caída física: conserva el impulso del golpe y cae según la dirección;
    // si murió por daño directo (rayo) cae hacia atrás.
    if (!this._knockInit) {
      this._initKnock(-Math.sin(this.face), -Math.cos(this.face), 3.2);
      this.vel.set(this.knockDirX * 2.6, 0, this.knockDirZ * 2.6);
    } else {
      this.knockVy = Math.max(this.knockVy, 2.3);
      this.knockLanded = false;
      this._deadSlideT = 0;
    }
    this.deathTwist = this._fallYaw * 0.85 + rand(-0.16, 0.16);
    if (game) {
      this.group.userData.parts.stars.visible = false;
    }
  }

  setItem(type) {
    if (this._heldModel) {
      this.group.userData.parts.itemAnchor.remove(this._heldModel);
      disposeItemModel(this._heldModel);
      this._heldModel = null;
    }
    this.item = type;
    if (type) {
      const m = makeItemModel(type, 0.9);
      m.rotation.set(-0.35, 0, 0.35);
      m.position.set(0, -0.02, 0.12);
      this.group.userData.parts.itemAnchor.add(m);
      this._heldModel = m;
    }
  }

  addItem(type) {
    if (this.item) return false;
    this.setItem(type);
    this.itemUses = ITEMS[type].uses;
    this.itemCooldown = 0;
    this.stats.items++;
    return true;
  }

  stun(dur, kx = 0, kz = 0, force = 5, game = null) {
    if (this.dead) return false;
    if (this.stunTimer > 0) return false;
    if (this.helmet > 0) {
      this.helmet = 0;
      this.hitFlash = 0.28;
      return false;
    }
    if (this.cover) {
      dur *= 0.35;
      force *= 0.4;
      this.coverLock = 0.8;
    }
    this.stunTimer = Math.max(this.stunTimer, dur * (this.stunResist || 1));
    const mag = Math.hypot(kx, kz);
    let dx, dz;
    if (mag > 1e-4) { dx = kx / mag; dz = kz / mag; }
    else { dx = -Math.sin(this.face); dz = -Math.cos(this.face); }
    const resist = this.knockResist || 1;
    this.vel.set(kx * force * resist, 0, kz * force * resist);
    if (mag <= 1e-4) this.vel.set(dx * force * 0.35 * resist, 0, dz * force * 0.35 * resist);
    this._initKnock(dx, dz, force);
    this.charging = false;
    this.charge = 0;
    this.actionCharge = 0;
    this.tackleTimer = 0;
    this.hitFlash = 0.2;
    return true;
  }

  // Prepara la caída física: dirección local, vuelo con gravedad/rebote y
  // giro del cuerpo para que el golpe se sienta direccional y con peso.
  _initKnock(dx, dz, force) {
    const sf = Math.sin(this.face), cf = Math.cos(this.face);
    const lf = dx * sf + dz * cf;
    const lr = dx * cf - dz * sf;
    let yaw = Math.atan2(-dx, -dz) - this.face;
    while (yaw > Math.PI) yaw -= TAU;
    while (yaw < -Math.PI) yaw += TAU;
    this.knockActive = true;
    this._knockInit = true;
    this.knockDirX = dx;
    this.knockDirZ = dz;
    this.knockForce = force;
    this._fallX = lf;
    this._fallZ = -lr;
    this._fallYaw = yaw;
    this._stunElapsed = 0;
    this._deadSlideT = 0;
    this.knockY = 0;
    this.knockVy = force > 1.4 ? Math.min(4.1, 1.25 + force * 0.42) : Math.min(1.4, force * 0.55);
    this.knockBounces = 0;
    this.knockLanded = this.knockVy <= 0.05;
    this.knockTiltX = 0;
    this.knockTiltZ = 0;
    this._knockLandEvent = false;
    this._knockBounceEvent = false;
  }

  _updateKnockPhysics(dt) {
    if (!this.knockActive || this.knockLanded) return;
    this.knockVy -= 17.5 * dt;
    this.knockY += this.knockVy * dt;
    if (this.knockY > 0) return;
    this.knockY = 0;
    if (this.knockVy < -1.6 && this.knockBounces < 1) {
      this.knockVy = -this.knockVy * 0.3;
      this.knockBounces++;
      this.vel.x *= 0.72;
      this.vel.z *= 0.72;
      this._knockBounceEvent = true;
      return;
    }
    this.knockVy = 0;
    this.knockLanded = true;
    this._knockLandEvent = true;
  }

  _updateKnockPose(dt, dead, rigged) {
    if (!this.knockActive) {
      this._knockRecover = damp(this._knockRecover || 0, 0, 14, dt);
      this.knockTiltX = damp(this.knockTiltX, 0, 12, dt);
      this.knockTiltZ = damp(this.knockTiltZ, 0, 12, dt);
      return;
    }
    const game = this._game;
    if (this._knockLandEvent) {
      this._knockLandEvent = false;
      if (game) {
        game.fx?.dust?.(this.pos, null, 0xd6c2a4);
        if (this.knockForce > 2.6) game.audio?.bounce?.(0.24);
      }
    }
    if (this._knockBounceEvent) {
      this._knockBounceEvent = false;
      if (game) game.fx?.dust?.(this.pos, null, 0xd6c2a4);
    }
    let recover = 1;
    if (!dead) {
      const t = clamp(this.stunTimer / 0.24, 0, 1);
      recover = t * t * (3 - 2 * t);
    }
    this._knockRecover = recover;
    const tx = this._fallX * recover;
    const tz = this._fallZ * recover;
    const rate = rigged ? 10 : 13;
    this.knockTiltX = damp(this.knockTiltX, tx, rate, dt);
    this.knockTiltZ = damp(this.knockTiltZ, tz, rate, dt);
  }

  update(dt, game, intent, skipVisual = false) {
    this.itemCooldown = Math.max(0, this.itemCooldown - dt);
    this.paredTimer = Math.max(0, this.paredTimer - dt);
    this.equipTimer = Math.max(0, this.equipTimer - dt);
    this.kickAnim = Math.max(0, this.kickAnim - dt);
    this.itemAnim = Math.max(0, this.itemAnim - dt);
    this.tackleCd = Math.max(0, this.tackleCd - dt);
    this.fartCd = Math.max(0, this.fartCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this._skidTimer = Math.max(0, (this._skidTimer || 0) - dt);
    this._pivotTimer = Math.max(0, (this._pivotTimer || 0) - dt);
    this._jostleTimer = Math.max(0, (this._jostleTimer || 0) - dt);
    this.dribbleCd = Math.max(0, this.dribbleCd - dt);
    this.dribbleWindow = Math.max(0, this.dribbleWindow - dt);
    this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    this.saveAnim = Math.max(0, this.saveAnim - dt);
    this.headerCd = Math.max(0, this.headerCd - dt);
    const wasTackling = this.tackleTimer > 0;
    this.tackleTimer = Math.max(0, this.tackleTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.shockTimer = Math.max(0, this.shockTimer - dt);
    this.switchFlash = Math.max(0, this.switchFlash - dt);
    this.ballLock = Math.max(0, this.ballLock - dt);
    if (this.helmet > 0) this.helmet = Math.max(0, this.helmet - dt);

    this.coverLock = Math.max(0, this.coverLock - dt);

    this._game = game;
    // muerto: el cuerpo cae con el impulso del golpe, rebota y queda tirado
    if (this.dead) {
      this.cover = false;
      this._updateKnockPhysics(dt);
      if (this._deadSlideT < 1.15) {
        this._deadSlideT += dt;
        const drag = this.knockY > 0.01 ? 1.0 : 4.6;
        this.vel.multiplyScalar(Math.exp(-drag * dt));
        if (Math.abs(this.vel.x) + Math.abs(this.vel.z) > 0.03) {
          this.pos.addScaledVector(this.vel, dt);
          this._clampPos();
        } else {
          this.vel.set(0, 0, 0);
        }
      } else {
        this.vel.set(0, 0, 0);
      }
      if (!skipVisual) this._updateVisual(dt, 0);
      return;
    }

    // electrocutado por un rayo: temblequea, no responde y pierde vida
    if (this.shockTimer > 0) {
      this.cover = false;
      this.charging = false;
      this.charge = 0;
      this.crossMode = null;
      this.actionCharge = 0;
      this.fartCharge = 0;
      this.tackleTimer = 0;
      this._tackleActive = false;
      this.vel.multiplyScalar(Math.exp(-8 * dt));
      this.pos.addScaledVector(this.vel, dt);
      this._clampPos();
      if (!skipVisual) this._updateVisual(dt, 0);
      return;
    }

    const playing = game.state === 'play';
    const locked = !playing || this.stunTimer > 0;

    // Buffer corto de acciones: si apretás pase/plancha durante un aturdimiento,
    // se ejecuta apenas te recuperás en vez de perderse.
    const wasShort = !!this._prevShort;
    const wasLong = !!this._prevLong;
    const wasCrossHeld = !!this._prevCross;
    const shortNow = !!intent.shortPressed && !wasShort;
    const longNow = !!intent.longPressed && !wasLong;
    const crossNow = !!intent.crossPressed && !wasCrossHeld;
    const crossReleaseNow = !intent.crossHeld && wasCrossHeld;
    this._prevShort = !!intent.shortPressed;
    this._prevLong = !!intent.longPressed;
    this._prevCross = !!intent.crossHeld;
    this.bufShort = Math.max(0, this.bufShort - dt);
    this.bufLong = Math.max(0, this.bufLong - dt);
    this.bufCross = Math.max(0, this.bufCross - dt);
    if (playing) {
      if (shortNow) this.bufShort = 0.18;
      if (longNow) this.bufLong = 0.18;
      if (crossNow) this.bufCross = 0.18;
    } else {
      this.bufShort = 0;
      this.bufLong = 0;
      this.bufCross = 0;
    }

    // fin de plancha: si fue brutal y no acertó, queda pagando
    if (wasTackling && this.tackleTimer <= 0 && this._tackleActive) {
      this._tackleActive = false;
      if (this.tackleBrutal && this.tackleHits === 0) {
        this.stun(0.55, this.forward.x, this.forward.z, 2.2, game);
        game.say('¡SE LA COMBIÓ!', `${this.cfg.name} quedó tirado.`, 'info');
      }
    }

    // aturdimiento: deriva con fricción, vuela un poco con gravedad y rebota
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this._stunElapsed += dt;
      this._updateKnockPhysics(dt);
      const drag = this.knockY > 0.02 ? 1.1 : 4.3;
      this.vel.multiplyScalar(Math.exp(-drag * dt));
      this.pos.addScaledVector(this.vel, dt);
      this._clampPos();
      if (!skipVisual) this._updateVisual(dt, 0);
      this.charging = false;
      this.charge = 0;
      this.crossMode = null;
      this.actionCharge = 0;
      if (this.stunTimer <= 0) {
        this.knockActive = false;
        this.vel.set(0, 0, 0);
      }
      return;
    }

    let mx = intent.mx || 0;
    let mz = intent.mz || 0;
    if (locked) { mx = 0; mz = 0; }
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    this.aimX = mx;
    this.aimZ = mz;

    const nearBall = game.ballNear(this, 1.9);
    const enemyPossession = game.possessionTeam !== null && game.possessionTeam !== this.teamId;
    // cancha mojada (lluvia): menos agarre, frenadas más largas y arranque más suave
    const wet = (game.weatherMode === 'lluvia' || game.resolvedWeather === 'lluvia') ? 1 : 0;
    // malherido: cojea y pierde algo de reacción
    const limping = this.hp > 0 && this.hp <= this.maxHp * 0.3 ? 1 : 0;

    // X: disparo si está cerca de la pelota, cubrirse si no la tiene (o si la tiene el rival)
    this.cover = !locked && !!intent.shootHeld && this.coverLock <= 0 && (!nearBall || enemyPossession);

    // Botón táctil PEDO: dispara el pedo directo con un toque.
    const directFart = !locked && this.humanSlot >= 0 && !!intent.fartPressed &&
      !this.charging && !this.cover && this.tackleTimer <= 0 && this.fartCd <= 0;
    if (directFart) {
      this.fartCharge = 0;
      this.fartCd = 6;
      game.fart(this);
    } else {
      // LT + RT sostenidos (teclado/mando): cargar un pedo que espanta rivales
      const fartCombo = !locked && this.humanSlot >= 0 && !!intent.switchHeld && !!intent.sprint &&
        !this.charging && !this.cover && this.tackleTimer <= 0 && !intent.shootHeld;
      if (fartCombo && this.fartCd <= 0) {
        this.fartCharge += dt;
        if (this.fartCharge >= 0.85) {
          this.fartCharge = 0;
          this.fartCd = 6;
          game.fart(this);
        }
      } else {
        this.fartCharge = Math.max(0, this.fartCharge - dt * 3);
      }
    }

    // LT/LB con pelota: amague rápido hacia donde apuntás
    const hasBall = nearBall && game.possessionTeam === this.teamId && !locked && !this.cover;
    if (hasBall && intent.switchPressed && !intent.sprint && this.dashCd <= 0 && this.tackleTimer <= 0 && this.stamina > 12) {
      let dx = mx, dz = mz;
      const dl = Math.hypot(dx, dz);
      if (dl < 0.2) { dx = this.forward.x; dz = this.forward.z; }
      else { dx /= dl; dz /= dl; }
      this.dashX = dx;
      this.dashZ = dz;
      this.dashTimer = 0.22;
      this.dashCd = 1.15;
      this.dribbleWindow = 0.6;
      this.stamina = Math.max(0, this.stamina - 12);
      this.charging = false;
      this.charge = 0;
      this.crossMode = null;
      this.actionCharge = 0;
      this.cover = false;
      this.switchFlash = 0.3;
      game.audio.whoosh?.(0.6);
      _dustDir.x = dx; _dustDir.z = dz;
      game.fx.dust(this.pos, _dustDir, this.team.accent);
      game.camera.addTrauma(0.06);
    }

    // stamina / sprint
    const wantSprint = !!intent.sprint && !this.charging && !this.cover;
    if (this.staminaBlocked && this.stamina > 22) this.staminaBlocked = false;
    let maxSpeed = this.baseSpeed;
    const moving = Math.hypot(mx, mz) > 0.08;
    if (wantSprint && moving && this.stamina > 0 && !this.staminaBlocked) {
      // El sprint arranca con un cambio de ritmo y va soltando piernas: el
      // cuerpo tarda ~0.5 s en llegar a velocidad máxima.
      this._sprintRamp = Math.min(1, (this._sprintRamp || 0) + dt / 0.5);
      const ease = 1 - (1 - this._sprintRamp) * (1 - this._sprintRamp);
      const rampEase = 0.12 + 0.88 * ease;
      maxSpeed = this.baseSpeed + (this.sprintSpeed - this.baseSpeed) * rampEase * (maxSpeed / Math.max(this.baseSpeed, 0.01));
      this.stamina = Math.max(0, this.stamina - (this.staminaDrain || 25) * dt);
      if (this.stamina <= 0.5) this.staminaBlocked = true;
    } else {
      this._sprintRamp = Math.max(0, (this._sprintRamp || 0) - dt / 0.28);
      // Recupera más rápido parado que trotando; agotado arrastra las piernas.
      const regenMul = moving ? 0.68 : 1.12;
      this.stamina = Math.min(100, this.stamina + (this.staminaRegen || 19) * regenMul * dt);
    }
    if (this.staminaBlocked || this.stamina < 24) {
      maxSpeed *= 0.88 + 0.12 * clamp(this.stamina / 24, 0, 1);
    }
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      maxSpeed *= 0.46;
    }
    if (this.humanSlot >= 0 && this.stamina < 99.5) {
      this.stamBar.visible = true;
      const val = Math.round(this.stamina);
      if (Math.abs(val - this._lastStaminaDraw) >= 2) {
        this._lastStaminaDraw = val;
        this._drawStamina();
      }
    } else {
      this.stamBar.visible = false;
    }
    if (this.charging) maxSpeed *= 0.55;
    if (this.cover) maxSpeed *= 0.62;
    if (this.crossMode && this.actionCharge > 0.4) maxSpeed *= 0.75;
    if (this.isGK && game.state === 'play') maxSpeed *= 0.95;
    if (this.humanSlot < 0) maxSpeed *= game.aiSpeed || 1;
    maxSpeed *= game.momentumSpeedMult?.(this.teamId) || 1;
    maxSpeed *= game.counterSpeedMult?.(this.teamId) || 1;
    if (this.paredTimer > 0) maxSpeed *= 1.12;
    // llevar la pelota pegada al pie cuesta un poquito de velocidad
    if (hasBall) maxSpeed *= 0.975;
    if (wet) maxSpeed *= 1 - 0.025 * wet;
    if (limping) maxSpeed *= 0.92;

    const prevSpeed = this.speed2;
    // tackle lunge / amague
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vel.set(this.dashX * 12.5, 0, this.dashZ * 12.5);
    } else if (this.tackleTimer > 0) {
      const fade = 0.72 + 0.28 * clamp(this.tackleTimer / 0.32, 0, 1);
      const boost = (13.5 + (this.tacklePower - 1) * 4.5) * fade * (1 + 0.08 * wet);
      const tx = this.tackleDirX || this.forward.x;
      const tz = this.tackleDirZ || this.forward.z;
      this.vel.set(tx * boost, 0, tz * boost);
    } else {
      const curSpeed = Math.hypot(this.vel.x, this.vel.z);
      let accelRate = (this.accel || 11) * (1 - 0.11 * wet) * (1 - 0.1 * limping);
      let dotDir = 1;
      if (moving && curSpeed > 1.2) {
        const inLen = Math.hypot(mx, mz) || 1;
        const nx = mx / inLen, nz = mz / inLen;
        dotDir = (this.vel.x * nx + this.vel.z * nz) / curSpeed;
        // En recta acelera más; al girar brusco planta el pie y frena el envión.
        accelRate *= dotDir > 0.35 ? 1.08 : (dotDir > -0.2 ? 0.88 : 0.64);
        if (curSpeed > 5.2) accelRate *= 0.92;
        if (curSpeed > 4.8 - 0.9 * wet && dotDir < 0.05 && (this._skidTimer || 0) <= 0) {
          this._skidTimer = 0.32;
          this._pivotTimer = Math.max(this._pivotTimer || 0, dotDir < -0.25 ? 0.2 : 0.13);
          // frenar en seco el envión: girar 180° cuesta más que un quiebre de 90°
          this.vel.multiplyScalar(dotDir < -0.25 ? 0.86 : 0.94);
          // plantar el pie y frenar en seco también gasta piernas
          this.stamina = Math.max(0, this.stamina - (dotDir < -0.25 ? 2.4 : 1.4));
          if (this.stamina <= 0.5) this.staminaBlocked = true;
          _dustDir.x = -this.vel.x; _dustDir.z = -this.vel.z;
          game.fx.dust(this.pos, _dustDir, 0xc8b79c);
          game.audio.bounce?.(dotDir < -0.25 ? 0.16 : 0.1);
        }
        if ((this._skidTimer || 0) > 0 && dotDir < 0.2) this.vel.multiplyScalar(1 - 1.1 * dt);
      } else if (!moving) {
        // Frenada con peso: a más velocidad menos agarre de frenado, así que
        // el cuerpo desliza antes de clavar los pies; al trote responde directo.
        accelRate *= (0.5 + 0.36 * clamp(1 - curSpeed / 8, 0, 1)) * (1 - 0.25 * wet);
        if (curSpeed > 6.2 && (this._skidTimer || 0) <= 0) {
          this._skidTimer = 0.3;
          _dustDir.x = -this.vel.x; _dustDir.z = -this.vel.z;
          game.fx.dust(this.pos, _dustDir, 0xc8b79c);
          game.audio.bounce?.(0.12);
        }
      } else {
        // primer paso explosivo desde parado
        accelRate *= 1.12;
      }
      if ((this._pivotTimer || 0) > 0) accelRate *= 0.74;
      // piernas cansadas: por debajo de 24 de stamina también cuesta arrancar
      if (this.staminaBlocked || this.stamina < 24) accelRate *= 0.86 + 0.14 * clamp(this.stamina / 24, 0, 1);
      // después de un choque de hombro queda un instante desbalanceado
      const jostleMove = clamp((this._jostleTimer || 0) / 0.22, 0, 1);
      if (jostleMove > 0) accelRate *= 1 - 0.15 * jostleMove;
      if (wantSprint && moving && this.stamina > 0 && !this.staminaBlocked) accelRate *= 1.06;

      if (moving) {
        // Inercia vectorial: el avance acelera rápido, pero la componente
        // lateral del cuerpo tarda en morir (curva real, no giro de robot).
        const len = Math.hypot(mx, mz) || 1;
        const dx = mx / len, dz = mz / len;
        let vf = this.vel.x * dx + this.vel.z * dz;
        let vlx = this.vel.x - dx * vf, vlz = this.vel.z - dz * vf;
        const tF = 1 - Math.exp(-accelRate * dt);
        const latGrip = accelRate * ((curSpeed > 5.5 || (this._pivotTimer || 0) > 0) ? 0.58 : 0.76) * (1 - 0.26 * wet);
        const tL = 1 - Math.exp(-latGrip * dt);
        vf += (maxSpeed - vf) * tF;
        vlx *= (1 - tL); vlz *= (1 - tL);
        this.vel.x = dx * vf + vlx;
        this.vel.z = dz * vf + vlz;
      } else {
        const t = 1 - Math.exp(-accelRate * dt);
        this.vel.x += (0 - this.vel.x) * t;
        this.vel.z += (0 - this.vel.z) * t;
      }
    }
    this.pos.addScaledVector(this.vel, dt);
    this._clampPos();
    const accelNow = clamp(((this.speed2 - prevSpeed) / Math.max(dt, 0.001)) / 18, -1, 1);
    this._accelKick = damp(this._accelKick || 0, accelNow, 6, dt);


    // orientación
    let fx = 0, fz = 0;
    if (intent.faceX || intent.faceZ) {
      fx = intent.faceX; fz = intent.faceZ;
    } else if (moving) {
      fx = mx; fz = mz;
    } else if (game.ball && this === game.nearestToBall(this.teamId)) {
      fx = game.ball.pos.x - this.pos.x;
      fz = game.ball.pos.z - this.pos.z;
    } else {
      const goalX = this.team.attack * COURT.halfL;
      fx = goalX - this.pos.x;
      fz = -this.pos.z * 0.2;
    }
    if (this.charging && intent.aimGoal) {
      const goalX = this.team.attack * COURT.halfL;
      fx = goalX - this.pos.x;
      fz = clamp(-this.pos.z, -4, 4);
    }
    if (this.crossMode && this.humanSlot >= 0) {
      const al = Math.hypot(this.aimX || 0, this.aimZ || 0);
      if (al > 0.25) { fx = this.aimX / al; fz = this.aimZ / al; }
    }
    if (this.tackleTimer > 0) {
      fx = (this.tackleDirX || this.forward.x);
      fz = (this.tackleDirZ || this.forward.z);
    }
    if (this.dashTimer > 0) { fx = this.dashX; fz = this.dashZ; }
    if (fx || fz) {
      const target = Math.atan2(fx, fz);
      // A sprint cuesta más girar el cuerpo; cuando planta el pie en el pivote
      // recupera agilidad para cambiar de dirección.
      const speedTurn = 1 - 0.32 * clamp(this.speed2 / Math.max(this.sprintSpeed || 8.5, 0.01), 0, 1);
      const plantTurn = (this._pivotTimer || 0) > 0 ? 1.18 : 1;
      const actionTurn = this.charging ? 0.88 : (this.crossMode ? 0.92 : 1);
      const tiredTurn = (this.staminaBlocked || this.stamina < 24) ? 0.92 + 0.08 * clamp(this.stamina / 24, 0, 1) : 1;
      const jostleTurn = 1 - 0.12 * clamp((this._jostleTimer || 0) / 0.22, 0, 1);
      const carryTurn = hasBall ? 0.95 : 1;
      const limpTurn = 1 - 0.06 * limping;
      if (this.charging) { /* el cuerpo queda plantado */ }
      const turnRateNow = this.turnRate || 14;
      const turnMul = speedTurn * plantTurn * actionTurn * tiredTurn * jostleTurn * carryTurn * limpTurn;
      this.face = dampAngle(this.face, target, locked ? 5 : turnRateNow * turnMul, dt);
    }

    // acciones (FIFA: A corto, Y largo, X tiro, B centro/objeto/plancha)
    const shortEdge = this.bufShort > 0;
    const longEdge = this.bufLong > 0;
    const itemEdge = !!intent.itemPressed && !this._prevItem;
    const crossEdge = this.bufCross > 0;
    const crossRelease = crossReleaseNow;
    this._prevItem = !!intent.itemPressed;

    if (!locked) {
      // Cabezazo / chilena: X rápido con la pelota en el aire
      let didHeader = false;
      if (intent.shootPressed && nearBall && !this.isGK && this.headerCd <= 0 &&
          game.ball.pos.y > 1.05 && game.ball.pos.y < 2.5) {
        this.doHeader(game, intent);
        didHeader = true;
      }
      // X sostenido cerca de la pelota = carga de tiro
      if (!didHeader && intent.shootHeld && nearBall && !this.cover && this.headerCd <= 0) {
        this.charging = true;
        this.charge = Math.min(1, this.charge + (dt / 0.9) * (this.chargeRate || 1));
      }
      if (!intent.shootHeld && this.charging) {
        this.releaseShot(game, intent);
      }

      if (shortEdge && nearBall) {
        this.bufShort = 0;
        this.doPass(game, intent);
      }
      if (longEdge && nearBall) {
        this.bufLong = 0;
        this.doLongPass(game, intent);
      }
      if (itemEdge) this.useAction(game, 0.3);

      // B: centro si tiene la pelota; si no, objeto o plancha (sostenido = guascazo/planchazo brutal)
      const canCross = nearBall && !enemyPossession;
      if (crossEdge) {
        this.bufCross = 0;
        if (canCross) {
          this.doCross(game);
          this.crossMode = null;
          this.actionCharge = 0;
        } else if (this.item) {
          this.crossMode = 'item';
          this.actionCharge = 0;
        } else {
          this.crossMode = 'tackle';
          this.actionCharge = 0;
        }
      }
      if (this.crossMode && intent.crossHeld) {
        this.actionCharge = Math.min(1, this.actionCharge + dt / 0.8);
      }
      if (crossEdge && !intent.crossHeld && !canCross) {
        // toque rapidito
        if (this.item) this.useAction(game, 0.15);
        else this.startTackle(game, 0.15);
        this.crossMode = null;
        this.actionCharge = 0;
      }
      if (crossRelease && this.crossMode) {
        const ch = this.actionCharge;
        if (this.crossMode === 'item') this.useAction(game, ch);
        else if (this.crossMode === 'tackle') this.startTackle(game, ch);
        this.crossMode = null;
        this.actionCharge = 0;
      }

      if (intent.forceShot && game.ballNear(this, 1.9)) {
        this.face = Math.atan2(this.team.attack * COURT.halfL - this.pos.x, -this.pos.z * 0.5);
        this.charge = clamp(intent.forceShot, 0.25, 1);
        this.releaseShot(game, intent);
        intent.forceShot = 0;
      }
      if (intent.forceClear && game.ballNear(this, 2.2)) {
        this.face = Math.atan2(this.team.attack, 0);
        game.clearBall(this);
        this.kickAnim = 0.26;
        this.aiShootCd = 0.8;
        intent.forceClear = false;
      }
    } else {
      this.charging = false;
      this.charge = 0;
      this.cover = false;
      this.crossMode = null;
      this.actionCharge = 0;
    }

    // ¿Se pasó a un rival con la pelota? (dribble / amague)
    if (playing && nearBall && !this.cover && game.possessionTeam === this.teamId && this.dribbleCd <= 0) {
      const spd = this.speed2;
      if (spd > 1.6) {
        const vx = this.vel.x / spd;
        const vz = this.vel.z / spd;
        const maxDist = this.dribbleWindow > 0 ? 1.9 : 1.5;
        const players = game.players;
        for (let pi = 0; pi < players.length; pi++) {
          const opp = players[pi];
          if (opp.teamId === this.teamId || opp.dead) continue;
          const dx = opp.pos.x - this.pos.x;
          const dz = opp.pos.z - this.pos.z;
          const d = Math.hypot(dx, dz);
          if (d > maxDist) continue;
          const ahead = dx * vx + dz * vz;
          if (ahead < -0.08) {
            this.dribbleCd = 1.8;
            this.dribbleWindow = 0;
            game.onDribblePast(this, opp);
            break;
          }
        }
      }
    }

    // pasos / polvo
    const sp = this.speed2;
    if (sp > 2.2 && playing) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = this.isGK ? 0.3 : 0.26 - Math.min(0.08, sp * 0.008);
        _dustDir.x = this.vel.x; _dustDir.z = this.vel.z;
        game.fx.dust(this.pos, _dustDir, wet ? 0x9fb7c9 : (this.isGK ? 0x9fd8ff : 0xbfae94));
        if (sp > 5.5 && Math.random() < 0.4) game.audio.bounce(0.18);
      }
    }

    if (!skipVisual) this._updateVisual(dt, sp);
  }

  releaseShot(game, intent = null) {
    this.charging = false;
    const power = this.charge;
    this.charge = 0;
    this.oneTwo = null;
    if (this.stunTimer > 0) return;
    if (!game.ballNear(this, 1.95)) return;
    if (game.ball.pos.y > 1.8) return;

    const goalX = this.team.attack * COURT.halfL;
    const centerZ = clamp(
      -game.ball.pos.z * 0.7,
      -COURT.goalW + 0.55,
      COURT.goalW - 0.55
    );
    let curve = 0;
    let dx, dz;
    if (this.humanSlot >= 0) {
      // Tiro al arco: el stick elige el palo; sin stick, apunta al centro.
      const al = intent ? Math.hypot(intent.mx || 0, intent.mz || 0) : 0;
      let targetZ = centerZ;
      let side = 0;
      if (al > 0.25) {
        const cgx = goalX - game.ball.pos.x;
        const cgz = centerZ - game.ball.pos.z;
        const cl = Math.hypot(cgx, cgz) || 1;
        const cNx = cgx / cl, cNz = cgz / cl;
        const latX = -cNz, latZ = cNx;
        side = (intent.mx / al) * latX + (intent.mz / al) * latZ;
        if (game.audioSettings && game.audioSettings.aimAssist) {
          side = (side >= 0 ? 1 : -1) * 0.88;
        }
        // A más carga, el stick lleva el disparo más cerca del palo.
        targetZ = clamp(
          centerZ + side * (COURT.goalW - 0.62 + power * 0.14),
          -COURT.goalW + 0.5,
          COURT.goalW - 0.5
        );
      }
      const tx = goalX - game.ball.pos.x;
      const tz = targetZ - game.ball.pos.z;
      const dl = Math.hypot(tx, tz) || 1;
      dx = tx / dl; dz = tz / dl;
      // Efecto Magnus: el lado elegido con el stick también curva la pelota.
      curve = clamp(side * (0.07 + power * 0.18), -0.34, 0.34);
    } else {
      const f = this.forward;
      dx = f.x; dz = f.z;
      // asistencia de puntería hacia el arco rival para la IA
      const gx = goalX - game.ball.pos.x;
      const gz = centerZ - game.ball.pos.z;
      const gl = Math.hypot(gx, gz) || 1;
      const gNx = gx / gl, gNz = gz / gl;
      const dot = dx * gNx + dz * gNz;
      if (dot > 0.35) {
        const w = 0.45 * (dot - 0.35) / 0.65;
        const ndx = dx * (1 - w) + gNx * w;
        const ndz = dz * (1 - w) + gNz * w;
        const l = Math.hypot(ndx, ndz) || 1;
        dx = ndx / l; dz = ndz / l;
      }
    }
    const volley = !this.isGK && game.ball.pos.y > 0.55;
    // Carga completa = BOMBAZO: más velocidad y trayectoria más plana (más
    // difícil de atajar), con el bonus de volea si le pega en el aire.
    const sweet = power >= 0.9 ? 1.13 : 1;
    // piernas cansadas pegan más débil; desbalanceado por un choque sale mordido y más alto
    const tired = 1 - clamp(this.stamina / 24, 0, 1);
    const off = clamp((this._jostleTimer || 0) / 0.22, 0, 1);
    const shotPower = (10.2 + power * 18.4) * (this.shotPower || 1) * (volley ? 1.12 : 1) *
      (game.momentumShotMult?.(this.teamId) || 1) * sweet * (1 - 0.12 * tired) * (1 - 0.1 * off);
    const lift = (0.85 + power * 2.3 - (sweet > 1 ? 0.25 : 0)) * (volley ? 1.15 : 1) * (1 + 0.25 * off) + (this.isGK ? 1.6 : 0);
    _shotDir.x = dx; _shotDir.z = dz;
    _shotOpts.charged = power; _shotOpts.curve = curve;
    game.kickBall(this, _shotDir, shotPower, lift, _shotOpts);
    this.kickAnim = 0.26;
    this.lastKickAt = game.time;
    this.stats.shots = (this.stats.shots || 0) + 1;
    if (this.humanSlot >= 0) game.onTutorialEvent?.('shot');
  }

  doHeader(game, intent = null) {
    if (this.stunTimer > 0 || this.dead) return;
    this.charging = false;
    this.charge = 0;
    this.oneTwo = null;
    this.headerCd = 0.45;
    const goalX = this.team.attack * COURT.halfL;
    const centerZ = clamp(-game.ball.pos.z * 0.6, -COURT.goalW + 0.55, COURT.goalW - 0.55);
    let dx, dz;
    if (this.humanSlot >= 0 && intent) {
      const al = Math.hypot(intent.mx || 0, intent.mz || 0);
      let targetZ = centerZ;
      if (al > 0.25) {
        const cgx = goalX - game.ball.pos.x;
        const cgz = centerZ - game.ball.pos.z;
        const cl = Math.hypot(cgx, cgz) || 1;
        const latX = -cgz / cl, latZ = cgx / cl;
        let side = (intent.mx / al) * latX + (intent.mz / al) * latZ;
        if (game.audioSettings && game.audioSettings.aimAssist) side = (side >= 0 ? 1 : -1) * 0.88;
        targetZ = clamp(centerZ + side * (COURT.goalW - 0.7), -COURT.goalW + 0.55, COURT.goalW - 0.55);
      }
      const tx = goalX - game.ball.pos.x;
      const tz = targetZ - game.ball.pos.z;
      const dl = Math.hypot(tx, tz) || 1;
      dx = tx / dl; dz = tz / dl;
    } else {
      const f = this.forward;
      dx = f.x; dz = f.z;
    }
    const bicycle = game.ball.pos.y > 1.7;
    const power = (bicycle ? 17 : 13.5) * (this.shotPower || 1) * (game.momentumShotMult?.(this.teamId) || 1);
    const lift = bicycle ? 2.0 : -2.2;
    _shotDir.x = dx; _shotDir.z = dz;
    game.kickBall(this, _shotDir, power, lift, bicycle ? _bicycleOpts : _headerOpts);
    this.kickAnim = 0.3;
    this.lastKickAt = game.time;
    this.stats.shots = (this.stats.shots || 0) + 1;
    if (this.humanSlot >= 0) game.onTutorialEvent?.('shot');
  }

  doPass(game, intent = null) {
    if (!game.ballNear(this, 1.95) || this.stunTimer > 0) return;
    this.charging = false;
    this.charge = 0;
    game.passBall(this, intent);
    this.kickAnim = 0.18;
    this.lastKickAt = game.time;
  }

  doLongPass(game, intent = null) {
    if (!game.ballNear(this, 1.95) || this.stunTimer > 0) return;
    this.charging = false;
    this.charge = 0;
    game.longPass(this, intent);
    this.kickAnim = 0.22;
    this.lastKickAt = game.time;
  }

  doCross(game) {
    if (!game.ballNear(this, 1.95) || this.stunTimer > 0) return;
    this.charging = false;
    this.charge = 0;
    game.crossBall(this);
    this.kickAnim = 0.24;
    this.lastKickAt = game.time;
  }

  useAction(game, charge = 0.2) {
    if (this.stunTimer > 0 || this.dead) return;
    this.charging = false;
    this.charge = 0;
    if (this.item && this.itemCooldown <= 0) {
      const type = this.item;
      const def = ITEMS[type];
      game.useItem(this, type, charge);
      const consume = charge > 0.5 && this.itemUses >= 2 ? 2 : 1;
      this.itemCooldown = def.cooldown * (1 + charge * 0.45);
      this.itemAnim = 0.34;
      this.itemUses -= consume;
      if (this.itemUses <= 0) this.setItem(null);
      return;
    }
    if (!this.item) this.startTackle(game, charge);
  }

  startTackle(game, charge = 0.2) {
    if (this.tackleCd > 0 || this.stunTimer > 0 || this.dead) return;
    const ch = clamp(charge, 0.1, 1);
    // lanzarse en plancha gasta piernas (más si es cargada)
    this.stamina = Math.max(0, this.stamina - (3 + ch * 5));
    if (this.stamina <= 0.5) this.staminaBlocked = true;
    // con lluvia la plancha desliza más lejos y cuesta un poco más recuperarse
    const wetSlide = (game.weatherMode === 'lluvia' || game.resolvedWeather === 'lluvia') ? 1 : 0;
    this.tackleTimer = (0.24 + ch * 0.26) * (1 + 0.16 * wetSlide);
    this.tackleCd = (1.1 + ch * 0.6) * (this.tackleCdMult || 1) * (1 + 0.06 * wetSlide);
    this.tackleBrutal = ch >= 0.45;
    this.tacklePower = 1 + ch * 1.15;
    this.tackleHits = 0;
    if (this.tackleHit) this.tackleHit.clear();
    else this.tackleHit = new Set();
    const al = Math.hypot(this.aimX || 0, this.aimZ || 0);
    if (al > 0.25) {
      this.tackleDirX = this.aimX / al;
      this.tackleDirZ = this.aimZ / al;
    } else {
      const f = this.forward;
      this.tackleDirX = f.x;
      this.tackleDirZ = f.z;
    }
    this.face = Math.atan2(this.tackleDirX, this.tackleDirZ);
    this._tackleActive = true;
    this._tackleBallHit = false;
    this.charging = false;
    this.charge = 0;
    this.stats.tackles++;
    game.audio.whoosh?.(ch);
    game.fx.wave(this.pos, this.tackleBrutal ? 0xff6a3d : 0xffffff, 1.6 + ch * 3);
    if (this.tackleBrutal) {
      game.camera.addTrauma(0.12);
    }
  }

  // Resorte ligeramente subamortiguado para el balanceo del torso: el cuerpo
  // entra al quiebre, se pasa un poco y se asienta (peso real, no robot).
  _integrateBodyRoll(dt, target) {
    const steps = Math.max(1, Math.ceil(dt / 0.016));
    const h = dt / steps;
    let x = this._bodyRoll || 0, v = this._bodyRollVel || 0;
    for (let i = 0; i < steps; i++) {
      v += (-118 * (x - target) - 14.5 * v) * h;
      x = clamp(x + v * h, -0.38, 0.38);
    }
    this._bodyRoll = x;
    this._bodyRollVel = v;
    return x;
  }

  // Segundo resorte para el cabeceo del torso (arranque/frenada/plancha).
  _integrateBodyPitch(dt, target) {
    const steps = Math.max(1, Math.ceil(dt / 0.016));
    const h = dt / steps;
    let x = this._bodyPitch || 0, v = this._bodyPitchVel || 0;
    for (let i = 0; i < steps; i++) {
      v += (-132 * (x - target) - 15 * v) * h;
      x = clamp(x + v * h, -0.5, 0.5);
    }
    this._bodyPitch = x;
    this._bodyPitchVel = v;
    return x;
  }

  _clampPos() {
    const limX = COURT.halfL - 0.5;
    const limZ = COURT.halfW - 0.5;
    this.pos.x = clamp(this.pos.x, -limX, limX);
    this.pos.z = clamp(this.pos.z, -limZ, limZ);
  }

  // Escribe la pose de repetición en un buffer reutilizado (sin allocations).
  replayPoseInto(out) {
    const parts = this.group.userData.parts;
    out[0] = this.pos.x; out[1] = this.pos.z; out[2] = this.group.rotation.y;
    out[3] = parts.bodyGroup.rotation.x; out[4] = parts.bodyGroup.rotation.y; out[5] = parts.bodyGroup.position.y;
    out[6] = parts.leftThigh.rotation.x; out[7] = parts.rightThigh.rotation.x;
    out[8] = parts.leftShin.rotation.x; out[9] = parts.rightShin.rotation.x;
    out[10] = parts.leftUpperArm.rotation.x; out[11] = parts.rightUpperArm.rotation.x;
    out[12] = parts.leftUpperArm.rotation.z; out[13] = parts.rightUpperArm.rotation.z;
    out[14] = parts.leftForearm.rotation.x; out[15] = parts.rightForearm.rotation.x;
    out[16] = parts.head.rotation.x;
    out[17] = this.stunTimer > 0 ? 1 : 0;
    out[18] = this.dead ? 1 : 0;
    if (this.rig) {
      const rig = this.rig;
      out[19] = Math.max(0, rig.clipNames.indexOf(rig.currentName || 'Idle_Loop'));
      out[20] = rig.currentAction ? rig.currentAction.time : 0;
      out[21] = this.kickAnim;
      out[22] = this.cover ? 1 : 0;
    } else {
      out[19] = 0; out[20] = 0; out[21] = 0; out[22] = 0;
    }
  }

  applyReplayRig(pa, pb, k) {
    const rig = this.rig;
    if (!rig) return;
    const idx = pa[19] | 0;
    const name = rig.clipNames[idx] || 'Idle_Loop';
    const act = rig.actions[name];
    if (!act) return;
    const loop = /_Loop$/.test(name);
    if (rig.replayAction !== act) {
      rig.mixer.stopAllAction();
      act.reset();
      act.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      act.clampWhenFinished = !loop;
      act.setEffectiveWeight(1);
      act.paused = false;
      act.play();
      rig.replayAction = act;
      rig.currentAction = act;
      rig.currentName = name;
    }
    const dur = act.getClip().duration;
    const tA = pa[20] ?? 0;
    const tB = pb[20] ?? tA;
    const idxB = pb[19] ?? idx;
    const t = idxB === idx ? tA + (tB - tA) * k : tA;
    act.paused = false;
    act.time = loop ? clamp(t, 0, dur) : clamp(t, 0, Math.max(0, dur - 0.001));
    rig.mixer.update(0);
    const kickA = pa[21] ?? 0;
    const kickB = pb[21] ?? kickA;
    applyRigKick(rig, kickA + (kickB - kickA) * k);
  }

  _updateVisual(dt, speed) {
    if (this.rig) return this._updateRiggedVisual(dt, speed);
    return this._updateVisualProcedural(dt, speed);
  }

  // Actualiza el mixer de animación a 30 Hz para jugadores de IA (el
  // controlado mantiene 60 Hz). Acumula dt para no perder velocidad de clip.
  _updateRigMixer(rig, dt) {
    let acc = (this._rigMixAccum || 0) + dt;
    const every = this.humanSlot >= 0 ? 0 : 1 / 30;
    if (every > 0 && acc < every) {
      this._rigMixAccum = acc;
      return false;
    }
    this._rigMixAccum = 0;
    rig.mixer.update(acc > 0 ? acc : dt);
    return true;
  }

  _updateRiggedVisual(dt, speed) {
    const parts = this.group.userData.parts;
    const rig = this.rig;
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = this.face;
    this._updateKnockPose(dt, this.dead, true);

    if (speed > 0.4 && this.stunTimer <= 0) {
      this.animPhase += dt * (6.2 + speed * 1.15);
    } else {
      this.animPhase += dt * 1.5;
    }

    if (rig.replayAction) {
      rig.mixer.stopAllAction();
      rig.replayAction = null;
      rig.currentAction = null;
      rig.currentName = null;
      rig.oneShotTimer = 0;
      rig.oneShotName = null;
      rig.hitActive = false;
      rig.swingActive = false;
    }

    // caído: Death01 queda tirado en el piso estorbando (también tras una repetición)
    if (this.dead) {
      if (!rig.deadPlayed) {
        rig.deadPlayed = true;
        rig.playDead(false, rand(0.82, 1.02));
      } else if (rig.currentName !== 'Death01' || rig.currentAction !== rig.actions['Death01']) {
        rig.playDead(true, 0.9);
      }
      parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, 0, 10, dt);
      parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, this.deathTwist || this._fallYaw || 0, 10, dt);
      parts.bodyGroup.rotation.z = 0;
      parts.bodyGroup.position.x = 0;
      parts.bodyGroup.position.y = damp(parts.bodyGroup.position.y, this.knockY, 18, dt);
      this._updateRigMixer(rig, dt);
      parts.stars.visible = false;
      parts.chargeRing.visible = false;
      parts.shadow.material.opacity = 0.28;
      parts.ring.visible = true;
      parts.ring.material.opacity = 0.22;
      parts.ring.scale.setScalar(this.bodyScale);
      parts.ring.material.color.setHex(0xff4b42);
      parts.tag.visible = false;
      this.selectorRing.visible = false;
      this.selectorArrow.visible = false;
      this.coverShield.visible = false;
      this.deadMark.visible = true;
      this.deadMark.position.y = 1.15 * this.bodyScale + Math.sin(this.animPhase * 2) * 0.04;
      this.animPhase += dt * 2;
      this.hpBar.visible = false;
      this.stamBar.visible = false;
      parts.torso.material.emissiveIntensity = 0;
      return;
    }

    // festejo de gol: bailecito con salto
    if (this.celebrateTimer > 0 && this.stunTimer <= 0) {
      parts.stars.visible = false;
      parts.chargeRing.visible = false;
      parts.tag.visible = false;
      this.selectorRing.visible = false;
      this.selectorArrow.visible = false;
      this.coverShield.visible = false;
      rig.playLoop('Dance_Loop', 0.12, 1.25);
      parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, 0, 10, dt);
      parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, 0, 10, dt);
      parts.bodyGroup.rotation.z = 0;
      parts.bodyGroup.position.x = 0;
      parts.bodyGroup.position.y = damp(
        parts.bodyGroup.position.y, Math.abs(Math.sin(this.animPhase * 4.2)) * 0.14 * this.bodyScale, 12, dt
      );
      if (this._updateRigMixer(rig, dt)) applyRigKick(rig, 0);
      parts.shadow.material.opacity = 0.34;
      parts.ring.visible = false;
      parts.ring.material.opacity = 0;
      this.hpBar.visible = false;
      this.stamBar.visible = false;
      parts.torso.material.emissiveIntensity = 0;
      return;
    }

    // aturdimiento: primero reacción al golpe, luego caída Death01; el cuerpo
    // vuela/rebota/gira según la dirección del impacto y se levanta al final.
    if (this.stunTimer > 0) {
      if (!rig.stunPlayed) {
        rig.stunPlayed = true;
        rig.stunPhase = 0;
        rig.playOnce('Hit_Chest', 0.04, 1.55);
      }
      if (rig.stunPhase === 0 && (this._stunElapsed >= 0.12 || this.stunTimer < 0.45)) {
        rig.stunPhase = 1;
        rig.playOnce('Death01', 0.06, 1.32);
      }
      const recoil = this._knockRecover != null ? this._knockRecover : 1;
      const forceK = Math.min(1, this.knockForce / 2.2);
      parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, this.knockTiltX * 0.36, 12, dt);
      parts.bodyGroup.rotation.y = damp(
        parts.bodyGroup.rotation.y,
        this._fallYaw * recoil * (this.knockLanded ? 0.95 : 0.55) * forceK,
        10, dt
      );
      parts.bodyGroup.rotation.z = damp(parts.bodyGroup.rotation.z, this.knockTiltZ * 0.36, 12, dt);
      parts.bodyGroup.position.x = 0;
      parts.bodyGroup.position.y = damp(parts.bodyGroup.position.y, this.knockY, 20, dt);
      if (this._updateRigMixer(rig, dt)) applyRigKick(rig, this.kickAnim);
      parts.stars.visible = true;
      parts.stars.rotation.y += dt * 5;
      const stars = parts.stars.children;
      for (let i = 0; i < stars.length; i++) {
        const a = (i / 3) * TAU + this.animPhase;
        stars[i].position.set(Math.cos(a) * 0.32, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.32);
      }
    } else {
      if (rig.stunPlayed) {
        rig.stunPlayed = false;
        rig.stunPhase = 0;
        rig.oneShotTimer = 0;
        rig.oneShotName = null;
      }
      parts.stars.visible = false;

      // reacción a golpes
      const hitNow = this.hitFlash > 0.15;
      if (hitNow && !rig.hitActive) {
        rig.hitActive = true;
        rig.playOnce('Hit_Chest', 0.06, 1.5);
      } else if (!hitNow) {
        rig.hitActive = false;
      }

      // swing de objeto
      const swingNow = this.itemAnim > 0.26;
      if (swingNow && !rig.swingActive) {
        rig.swingActive = true;
        rig.playOnce('Punch_Cross', 0.06, 2.4);
      } else if (!swingNow) {
        rig.swingActive = false;
      }

      if (rig.oneShotTimer > 0) rig.oneShotTimer = Math.max(0, rig.oneShotTimer - dt);
      const busy = rig.oneShotTimer > 0;

      let desired = 'Idle_Loop';
      let ts = 1;
      if (this.cover) {
        desired = 'Crouch_Idle_Loop';
        ts = 1.35;
      } else if (this.tackleTimer > 0) {
        desired = 'Crouch_Idle_Loop';
        ts = 1.5;
      } else if (speed > 0.35) {
        if (speed > (this.baseSpeed || 5.4) * 1.08) {
          desired = 'Sprint_Loop';
          ts = clamp(speed / 6.6, 0.75, 1.55);
        } else if (speed > 2.1) {
          desired = 'Jog_Fwd_Loop';
          ts = clamp(speed / 4.3, 0.65, 1.5);
        } else {
          desired = 'Walk_Loop';
          ts = clamp(speed / 2.0, 0.7, 1.5);
        }
      }
      if (!busy) {
        rig.oneShotName = null;
        rig.playLoop(desired, 0.16, ts);
      }

      const pivotAmt = clamp((this._pivotTimer || 0) / 0.2, 0, 1);
      const jostleAmt = clamp((this._jostleTimer || 0) / 0.22, 0, 1);
      const jostleLat = (this._jostleX || 0) * Math.cos(this.face) - (this._jostleZ || 0) * Math.sin(this.face);
      const jostleFwd = (this._jostleX || 0) * Math.sin(this.face) + (this._jostleZ || 0) * Math.cos(this.face);
      const lean = clamp(speed / 14, 0, 0.16) + (this.charging ? 0.05 : 0) + (this._accelKick || 0) * 0.14 - pivotAmt * 0.05 + jostleFwd * 0.05 * jostleAmt;
      parts.bodyGroup.rotation.x = this._integrateBodyPitch(dt, lean * 0.7 + (this.tackleTimer > 0 ? 0.45 : 0));
      parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, 0, 10, dt);
      parts.bodyGroup.position.y = damp(parts.bodyGroup.position.y, -pivotAmt * 0.03 - jostleAmt * 0.02, 12, dt);
      const rigUpdated = this._updateRigMixer(rig, dt);
      if (rigUpdated) applyRigKick(rig, this.kickAnim);
      if (this.shockTimer > 0) {
        const j = Math.sin(this.shockTimer * 82);
        const j2 = Math.sin(this.shockTimer * 57 + 1.3);
        parts.bodyGroup.rotation.z = j * 0.12;
        parts.bodyGroup.position.x = j2 * 0.05;
        parts.bodyGroup.rotation.x += j2 * 0.07;
        if (rigUpdated) {
          if (rig.bones.spine) rig.bones.spine.quaternion.multiply(SHOCK_Q.setFromAxisAngle(SHOCK_AXIS_Z, j * 0.09));
          if (rig.bones.thighR) rig.bones.thighR.quaternion.multiply(SHOCK_Q.setFromAxisAngle(SHOCK_AXIS_X, j2 * 0.14));
          if (rig.bones.calfR) rig.bones.calfR.quaternion.multiply(SHOCK_Q.setFromAxisAngle(SHOCK_AXIS_X, j * 0.16));
        }
      } else if (this.stunTimer > 0) {
        // conservar la inclinación de la caída mientras está aturdido
      } else if (this.saveAnim > 0) {
        const phase = clamp(1 - this.saveAnim / 0.55, 0, 1);
        const tilt = Math.sin(phase * Math.PI);
        parts.bodyGroup.rotation.z = -this.saveDir * tilt * 1.25;
        parts.bodyGroup.position.x = this.saveDir * tilt * 0.36;
      } else {
        const lateral = this.vel.x * Math.cos(this.face) - this.vel.z * Math.sin(this.face);
        const limpSway = (this.hp > 0 && this.hp <= this.maxHp * 0.3)
          ? Math.sin(this.animPhase * 2) * 0.055 * clamp(speed / 5, 0, 1) : 0;
        const rollT = clamp(-lateral * (0.032 + speed * 0.0012), -0.24, 0.24) + (this.tackleTimer > 0 ? -0.16 : 0)
          + pivotAmt * clamp(-lateral * 0.018, -0.1, 0.1) + clamp(-jostleLat * 0.12 * jostleAmt, -0.16, 0.16) + limpSway;
        parts.bodyGroup.rotation.z = this._integrateBodyRoll(dt, rollT);
        parts.bodyGroup.position.x = 0;
      }
    }

    // cubrirse con X
    this.coverShield.visible = this.cover;
    if (this.cover) {
      this.coverShield.material.opacity = 0.1 + Math.sin(this.animPhase * 4) * 0.04;
      this.coverShield.scale.setScalar(1 + Math.sin(this.animPhase * 3) * 0.04);
    } else {
      this.coverShield.scale.setScalar(1);
    }

    // anillo de jugador humano + marcador de control
    const controlColor = this.humanSlot >= 0 ? SLOT_COLORS[this.humanSlot] : this.team.accent;
    const isControlled = this.humanSlot >= 0;
    const switchGlow = this.switchFlash > 0 ? Math.min(1, this.switchFlash / 0.45) : 0;
    const pulse = Math.sin(this.animPhase * 2.2);
    parts.ring.visible = isControlled;
    parts.ring.material.opacity = isControlled
      ? 0.55 + Math.sin(this.animPhase * 1.5) * 0.12 + switchGlow * 0.42
      : 0.0;
    parts.ring.scale.setScalar(this.bodyScale * (1 + switchGlow * 0.6));
    parts.ring.material.color.setHex(controlColor);
    parts.tag.visible = isControlled;

    this.selectorRing.visible = isControlled;
    this.selectorArrow.visible = isControlled;
    if (isControlled) {
      this.selectorRing.material.color.setHex(controlColor);
      this.selectorRing.material.opacity = 0.24 + (pulse * 0.5 + 0.5) * 0.18 + switchGlow * 0.4;
      this.selectorRing.scale.setScalar(this.bodyScale * (1 + pulse * 0.025 + switchGlow * 0.35));
      this.selectorArrow.material.color.setHex(controlColor);
      this.selectorArrow.position.y = 3.14 * this.bodyScale + Math.sin(this.animPhase * 2.6) * 0.09;
      this.selectorArrow.rotation.y += dt * 1.5;
      this.selectorArrow.material.opacity = 0.78 + Math.sin(this.animPhase * 3.2) * 0.18;
    }

    // carga
    const chargeVal = this.charging ? this.charge : this.actionCharge;
    const showCharge = (this.charging && this.charge > 0.02) || (this.crossMode && this.actionCharge > 0.02);
    parts.chargeRing.visible = !!showCharge;
    if (parts.chargeRing.visible) {
      const s = (0.55 + chargeVal * 0.7) * this.bodyScale;
      parts.chargeRing.scale.setScalar(s);
      parts.chargeRing.material.opacity = 0.35 + chargeVal * 0.6;
      parts.chargeRing.material.color.setHex(
        this.crossMode
          ? (chargeVal > 0.62 ? 0xff2b2b : 0xff8a3d)
          : (chargeVal > 0.92 ? 0xff3b3b : this.team.accent)
      );
      parts.chargeRing.rotation.z += dt * 2.5;
    }

    const shocked = this.shockTimer > 0;
    parts.torso.material.emissive.setHex(shocked ? 0x9be8ff : 0xffffff);
    parts.torso.material.emissiveIntensity = shocked
      ? 0.85 + Math.sin(this.shockTimer * 70) * 0.55
      : (this.hitFlash > 0 ? this.hitFlash * 3 : 0);
    parts.shadow.material.opacity = 0.34;
  }

  _updateVisualProcedural(dt, speed) {
    const parts = this.group.userData.parts;
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = this.face;
    this._updateKnockPose(dt, this.dead, false);

    // caído: queda en el piso estorbando, no desaparece
    if (this.dead) {
      parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, this.knockTiltX * 1.5, 10, dt);
      parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, this.deathTwist || 0, 10, dt);
      parts.bodyGroup.rotation.z = damp(parts.bodyGroup.rotation.z, this.knockTiltZ * 1.35, 10, dt);
      parts.bodyGroup.position.x = 0;
      parts.bodyGroup.position.y = damp(parts.bodyGroup.position.y, 0.22 + this.knockY, 12, dt);
      parts.leftThigh.rotation.x = 0.35;
      parts.rightThigh.rotation.x = -0.12;
      parts.leftShin.rotation.x = 0.55;
      parts.rightShin.rotation.x = 0.18;
      parts.leftUpperArm.rotation.x = 0.65;
      parts.rightUpperArm.rotation.x = -0.55;
      parts.leftForearm.rotation.x = -0.2;
      parts.rightForearm.rotation.x = -0.3;
      parts.stars.visible = false;
      parts.chargeRing.visible = false;
      parts.shadow.material.opacity = 0.28;
      parts.ring.visible = true;
      parts.ring.material.opacity = 0.22;
      parts.ring.scale.setScalar(this.bodyScale);
      parts.ring.material.color.setHex(0xff4b42);
      parts.tag.visible = false;
      this.selectorRing.visible = false;
      this.selectorArrow.visible = false;
      this.coverShield.visible = false;
      this.deadMark.visible = true;
      this.deadMark.position.y = 1.15 * this.bodyScale + Math.sin(this.animPhase * 2) * 0.04;
      this.animPhase += dt * 2;
      this.hpBar.visible = false;
      this.stamBar.visible = false;
      parts.torso.material.emissiveIntensity = 0;
      return;
    }

    if (this.celebrateTimer > 0 && this.stunTimer <= 0) {
      const hop = Math.abs(Math.sin(this.animPhase * 4.2));
      parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, 0, 10, dt);
      parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, 0, 10, dt);
      parts.bodyGroup.rotation.z = 0;
      parts.bodyGroup.position.y = damp(parts.bodyGroup.position.y, hop * 0.16 * this.bodyScale, 12, dt);
      parts.leftUpperArm.rotation.x = -2.4 + Math.sin(this.animPhase * 6) * 0.35;
      parts.rightUpperArm.rotation.x = -2.4 - Math.sin(this.animPhase * 6) * 0.35;
      parts.leftUpperArm.rotation.z = 0.35;
      parts.rightUpperArm.rotation.z = -0.35;
      parts.leftForearm.rotation.x = -0.35;
      parts.rightForearm.rotation.x = -0.35;
      parts.leftThigh.rotation.x = Math.sin(this.animPhase * 4.2) * 0.25;
      parts.rightThigh.rotation.x = -Math.sin(this.animPhase * 4.2) * 0.25;
      parts.leftShin.rotation.x = 0.2;
      parts.rightShin.rotation.x = 0.2;
      parts.stars.visible = false;
      parts.chargeRing.visible = false;
      parts.tag.visible = false;
      this.selectorRing.visible = false;
      this.selectorArrow.visible = false;
      this.coverShield.visible = false;
      parts.ring.visible = false;
      parts.ring.material.opacity = 0;
      this.hpBar.visible = false;
      this.stamBar.visible = false;
      parts.torso.material.emissiveIntensity = 0;
      return;
    }

    const run = clamp(speed / 6.4, 0, 1.25);
    if (speed > 0.4 && this.stunTimer <= 0) {
      this.animPhase += dt * (6.2 + speed * 1.15);
    } else {
      this.animPhase += dt * 1.5;
    }

    const stride = Math.sin(this.animPhase);
    const step = Math.cos(this.animPhase);
    const pivotAmt = clamp((this._pivotTimer || 0) / 0.2, 0, 1);
    const jostleAmt = clamp((this._jostleTimer || 0) / 0.22, 0, 1);
    const jostleLat = (this._jostleX || 0) * Math.cos(this.face) - (this._jostleZ || 0) * Math.sin(this.face);
    const jostleFwd = (this._jostleX || 0) * Math.sin(this.face) + (this._jostleZ || 0) * Math.cos(this.face);
    const lean = clamp(speed / 14, 0, 0.16) + (this.charging ? 0.05 : 0) + (this._accelKick || 0) * 0.14 - pivotAmt * 0.05 + jostleFwd * 0.05 * jostleAmt;

    // piernas con rodilla
    parts.leftThigh.rotation.x = -stride * 0.70 * run;
    parts.rightThigh.rotation.x = stride * 0.70 * run;
    parts.leftShin.rotation.x = 0.055 + Math.max(0, -stride) * 0.95 * run;
    parts.rightShin.rotation.x = 0.055 + Math.max(0, stride) * 0.95 * run;

    // brazos con codo, balanceo opuesto
    parts.leftUpperArm.rotation.x = stride * 0.55 * run;
    parts.rightUpperArm.rotation.x = -stride * 0.55 * run;
    parts.leftUpperArm.rotation.z = 0.09 + Math.abs(stride) * 0.03;
    parts.rightUpperArm.rotation.z = -0.09 - Math.abs(stride) * 0.03;
    parts.leftForearm.rotation.x = -0.20 - Math.max(0, stride) * 0.55 * run;
    parts.rightForearm.rotation.x = -0.20 - Math.max(0, -stride) * 0.55 * run;

    // torso
    parts.bodyGroup.rotation.x = this._integrateBodyPitch(dt, lean + (this.tackleTimer > 0 ? 0.55 : 0));
    parts.bodyGroup.position.y = damp(
      parts.bodyGroup.position.y,
      Math.abs(Math.sin(this.animPhase * 2)) * 0.03 * run - pivotAmt * 0.045 - jostleAmt * 0.025,
      12, dt
    );
    parts.bodyGroup.rotation.y = damp(parts.bodyGroup.rotation.y, 0, 10, dt);
    {
      const lateralP = this.vel.x * Math.cos(this.face) - this.vel.z * Math.sin(this.face);
      const limpSway = (this.hp > 0 && this.hp <= this.maxHp * 0.3)
        ? Math.sin(this.animPhase * 2) * 0.06 * clamp(speed / 5, 0, 1) : 0;
      const rollP = clamp(-lateralP * (0.032 + speed * 0.0012), -0.24, 0.24) + (this.tackleTimer > 0 ? -0.16 : 0) + pivotAmt * clamp(-lateralP * 0.018, -0.1, 0.1)
        + clamp(-jostleLat * 0.12 * jostleAmt, -0.16, 0.16) + limpSway;
      parts.bodyGroup.rotation.z = this._integrateBodyRoll(dt, rollP);
    }
    parts.head.rotation.x = damp(parts.head.rotation.x, -lean * 0.55, 8, dt);

    // sostener objeto
    if (this.item) {
      parts.rightUpperArm.rotation.x = -0.45;
      parts.rightUpperArm.rotation.z = -0.22;
      parts.rightForearm.rotation.x = -1.15;
    }
    if (this.itemAnim > 0) {
      const t = 1 - this.itemAnim / 0.34;
      parts.rightUpperArm.rotation.x = -0.65;
      parts.rightForearm.rotation.x = -1.05 - Math.sin(t * Math.PI) * 1.55;
      parts.rightUpperArm.rotation.z = -0.35;
      parts.bodyGroup.rotation.y = Math.sin(t * Math.PI) * 0.28;
    }

    // patada
    if (this.kickAnim > 0) {
      const t = 1 - this.kickAnim / 0.26;
      const k = Math.sin(t * Math.PI);
      parts.rightThigh.rotation.x = -1.15 * k;
      parts.rightShin.rotation.x = 0.12 + 0.65 * (1 - k);
      parts.leftUpperArm.rotation.x = -0.65 * k;
      parts.rightUpperArm.rotation.x = 0.35 * k;
    }

    // cubrirse con X
    this.coverShield.visible = this.cover;
    if (this.cover) {
      parts.leftUpperArm.rotation.x = -1.95;
      parts.rightUpperArm.rotation.x = -1.95;
      parts.leftForearm.rotation.x = -1.15;
      parts.rightForearm.rotation.x = -1.15;
      parts.leftUpperArm.rotation.z = 0.24;
      parts.rightUpperArm.rotation.z = -0.24;
      parts.bodyGroup.rotation.x = 0.16;
      this.coverShield.material.opacity = 0.1 + Math.sin(this.animPhase * 4) * 0.04;
      this.coverShield.scale.setScalar(1 + Math.sin(this.animPhase * 3) * 0.04);
    } else {
      this.coverShield.scale.setScalar(1);
    }

    // aturdimiento: el cuerpo cae en la dirección del golpe con rebote
    if (this.stunTimer > 0) {
      const fallAmt = Math.min(1, Math.hypot(this.knockTiltX, this.knockTiltZ));
      parts.bodyGroup.rotation.x = damp(parts.bodyGroup.rotation.x, this.knockTiltX * 1.45, 13, dt);
      parts.bodyGroup.rotation.z = damp(parts.bodyGroup.rotation.z, this.knockTiltZ * 1.3, 13, dt);
      parts.bodyGroup.position.y = damp(parts.bodyGroup.position.y, 0.2 * fallAmt + this.knockY, 13, dt);
      parts.leftThigh.rotation.x = 0.25;
      parts.rightThigh.rotation.x = -0.18;
      parts.leftShin.rotation.x = 0.6;
      parts.rightShin.rotation.x = 0.4;
      parts.leftUpperArm.rotation.x = -0.85;
      parts.rightUpperArm.rotation.x = -0.7;
      parts.leftForearm.rotation.x = -0.4;
      parts.rightForearm.rotation.x = -0.45;
      parts.stars.visible = true;
      parts.stars.rotation.y += dt * 5;
      const stars = parts.stars.children;
      for (let i = 0; i < stars.length; i++) {
        const a = (i / 3) * TAU + this.animPhase;
        stars[i].position.set(Math.cos(a) * 0.32, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.32);
      }
    } else {
      parts.stars.visible = false;
    }

    // anillo de jugador humano + marcador de control bien visible
    const controlColor = this.humanSlot >= 0 ? SLOT_COLORS[this.humanSlot] : this.team.accent;
    const isControlled = this.humanSlot >= 0;
    const switchGlow = this.switchFlash > 0 ? Math.min(1, this.switchFlash / 0.45) : 0;
    const pulse = Math.sin(this.animPhase * 2.2);
    parts.ring.visible = isControlled;
    parts.ring.material.opacity = isControlled
      ? 0.55 + Math.sin(this.animPhase * 1.5) * 0.12 + switchGlow * 0.42
      : 0.0;
    parts.ring.scale.setScalar(this.bodyScale * (1 + switchGlow * 0.6));
    parts.ring.material.color.setHex(controlColor);
    parts.tag.visible = isControlled;

    this.selectorRing.visible = isControlled;
    this.selectorArrow.visible = isControlled;
    if (isControlled) {
      this.selectorRing.material.color.setHex(controlColor);
      this.selectorRing.material.opacity = 0.24 + (pulse * 0.5 + 0.5) * 0.18 + switchGlow * 0.4;
      this.selectorRing.scale.setScalar(this.bodyScale * (1 + pulse * 0.025 + switchGlow * 0.35));
      this.selectorArrow.material.color.setHex(controlColor);
      this.selectorArrow.position.y = 3.14 * this.bodyScale + Math.sin(this.animPhase * 2.6) * 0.09;
      this.selectorArrow.rotation.y += dt * 1.5;
      this.selectorArrow.material.opacity = 0.78 + Math.sin(this.animPhase * 3.2) * 0.18;
    }

    // carga
    const chargeVal = this.charging ? this.charge : this.actionCharge;
    const showCharge = (this.charging && this.charge > 0.02) || (this.crossMode && this.actionCharge > 0.02);
    parts.chargeRing.visible = !!showCharge;
    if (parts.chargeRing.visible) {
      const s = (0.55 + chargeVal * 0.7) * this.bodyScale;
      parts.chargeRing.scale.setScalar(s);
      parts.chargeRing.material.opacity = 0.35 + chargeVal * 0.6;
      parts.chargeRing.material.color.setHex(
        this.crossMode
          ? (chargeVal > 0.62 ? 0xff2b2b : 0xff8a3d)
          : (chargeVal > 0.92 ? 0xff3b3b : this.team.accent)
      );
      parts.chargeRing.rotation.z += dt * 2.5;
    }

    // electrocución: tembleque y brillo azul; estirada del arquero al atajar
    if (this.shockTimer > 0) {
      const j = Math.sin(this.shockTimer * 82);
      const j2 = Math.sin(this.shockTimer * 57 + 1.3);
      parts.bodyGroup.rotation.z = j * 0.12;
      parts.bodyGroup.position.x = j2 * 0.05;
      parts.bodyGroup.rotation.x += j2 * 0.07;
    } else if (this.stunTimer > 0) {
      // conservar la inclinación de la caída
    } else if (this.saveAnim > 0) {
      const phase = clamp(1 - this.saveAnim / 0.55, 0, 1);
      const tilt = Math.sin(phase * Math.PI);
      parts.bodyGroup.rotation.z = -this.saveDir * tilt * 1.25;
      parts.bodyGroup.position.x = this.saveDir * tilt * 0.36;
    } else {
      parts.bodyGroup.rotation.z = 0;
      parts.bodyGroup.position.x = 0;
    }

    // flash de golpe / electrocución
    const shocked = this.shockTimer > 0;
    parts.torso.material.emissive.setHex(shocked ? 0x9be8ff : 0xffffff);
    parts.torso.material.emissiveIntensity = shocked
      ? 0.85 + Math.sin(this.shockTimer * 70) * 0.55
      : (this.hitFlash > 0 ? this.hitFlash * 3 : 0);
    parts.shadow.material.opacity = 0.34;
  }
}

export class Ball {
  constructor(scene) {
    this.group = makeBall();
    scene.add(this.group);
    this.mesh = this.group.userData.ballMesh;
    this.shadow = this.group.userData.shadow;
    this.pos = new THREE.Vector3(0, 0.225, 0);
    this.vel = new THREE.Vector3();
    this.prev = new THREE.Vector3();
    this.radius = 0.225;
    this.lastTouch = null;
    this.lastKick = null;
    this.spinAxis = new THREE.Vector3(1, 0, 0);
    this.inNet = false;
    this.goalCooldown = 0;
    this.looseTimer = 0;
    this.curve = 0;
    this.trail = null;
    this._trailT = 0;
  }

  reset() {
    this.pos.set(0, 0.225, 0);
    this.vel.set(0, 0, 0);
    this.prev.copy(this.pos);
    this.lastTouch = null;
    this.lastKick = null;
    this.inNet = false;
    this.goalCooldown = 0;
    this.looseTimer = 0;
    this.curve = 0;
    this.group.position.copy(this.pos);
    this.group.visible = true;
    this.mesh.rotation.set(0, 0, 0);
    this.shadow.visible = true;
    if (this.trail) { this.trail.points.length = 0; this.trail.line.visible = false; }
  }

  update(dt, game) {
    this.prev.copy(this.pos);
    this.goalCooldown = Math.max(0, this.goalCooldown - dt);
    this.looseTimer = Math.max(0, this.looseTimer - dt);

    if (this.pos.y > this.radius + 0.001 || this.vel.y > 0.001) {
      this.vel.y -= 19.8 * dt;
    }
    const airSpeed = Math.hypot(this.vel.x, this.vel.z);
    // Efecto Magnus: el efecto crece con la velocidad del disparo (más
    // curva en bombazos) y el giro se desgasta con el aire.
    if (Math.abs(this.curve) > 0.001 && this.pos.y > this.radius + 0.05) {
      if (airSpeed > 1) {
        const nx = this.vel.x / airSpeed, nz = this.vel.z / airSpeed;
        const magnus = this.curve * (0.85 * airSpeed + 0.014 * airSpeed * airSpeed);
        this.vel.x += -nz * magnus * dt;
        this.vel.z += nx * magnus * dt;
        this.curve *= Math.exp(-(0.18 + airSpeed * 0.006) * dt);
      }
    } else if (this.curve) {
      this.curve *= Math.exp(-1.6 * dt);
    }
    this.pos.addScaledVector(this.vel, dt);

    // piso
    if (this.pos.y < this.radius) {
      this.pos.y = this.radius;
      if (this.vel.y < -1.2) {
        this.vel.y = -this.vel.y * 0.58;
        this.vel.x *= 0.93;
        this.vel.z *= 0.93;
        this.curve *= 0.35;
        game.audio.bounce(clamp(Math.abs(this.vel.y) / 7, 0, 1));
        game.fx.dust(this.pos, null, 0xd4cbb8);
        if (Math.abs(this.vel.y) < 1.5) this.vel.y = 0;
      } else {
        this.vel.y = 0;
      }
      // rodadura
      const friction = Math.exp(-1.18 * dt);
      this.vel.x *= friction;
      this.vel.z *= friction;
    } else {
      const air = Math.exp(-(0.055 + Math.min(0.16, airSpeed * 0.002)) * dt);
      this.vel.x *= air;
      this.vel.z *= air;
    }

    // rebotes en rejas / muros
    const bx = COURT.halfL - this.radius;
    const bz = COURT.halfW - this.radius;
    if (Math.abs(this.pos.z) > bz) {
      this.pos.z = Math.sign(this.pos.z) * bz;
      this.vel.z *= -0.72;
      game.audio.bounce(0.5);
      _dustDir.x = 0; _dustDir.z = Math.sign(this.vel.z);
      game.fx.dust(this.pos, _dustDir);
    }
    const inGoalMouth = Math.abs(this.pos.z) < COURT.goalW - 0.06 && this.pos.y < COURT.goalH - 0.02;
    const limitX = inGoalMouth ? COURT.wallX - 0.55 : bx;
    if (Math.abs(this.pos.x) > limitX) {
      this.pos.x = Math.sign(this.pos.x) * limitX;
      this.vel.x *= -0.6;
      game.audio.bounce(0.35);
    }
    // postes y travesaño (rebote seco)
    const nearGoalX = Math.abs(this.pos.x) - bx;
    const nearPost = Math.abs(nearGoalX) < 0.3 &&
      Math.abs(Math.abs(this.pos.z) - COURT.goalW) < 0.22 && this.pos.y < COURT.goalH;
    const nearBar = Math.abs(nearGoalX) < 0.3 && Math.abs(this.pos.z) < COURT.goalW - 0.04 &&
      Math.abs(this.pos.y - COURT.goalH) < 0.16;
    if ((nearPost || nearBar) && this.vel.x * Math.sign(this.pos.x) > 0.2) {
      if (this.goalCooldown <= 0) {
        game.audio.post();
        game.camera.addTrauma(nearBar ? 0.42 : 0.35);
        game.fx.hit(this.pos, 0xffffff, false);
        this.goalCooldown = 0.4;
      }
      if (nearBar) { this.vel.x *= -0.6; this.vel.y = -Math.abs(this.vel.y) * 0.5 - 0.4; }
      else { this.vel.x *= -0.75; this.vel.z *= -0.45; }
    }

    // techo invisible de seguridad (la pelota jamás sale)
    if (this.pos.y > 9) { this.pos.y = 9; this.vel.y = Math.min(0, this.vel.y); }
    if (Math.abs(this.pos.x) > 19.2 || Math.abs(this.pos.z) > 12.6) {
      this.pos.set(0, 0.225, 0);
      this.vel.set(0, 0, 0);
    }

    // rotación visual
    const sp = Math.hypot(this.vel.x, this.vel.z);
    if (sp > 0.05) {
      this.spinAxis.set(this.vel.z, 0, -this.vel.x).normalize();
      this.mesh.rotateOnWorldAxis(this.spinAxis, (sp * dt) / this.radius);
    }
    this.group.position.copy(this.pos);
    this.shadow.position.y = 0.012;
    this.shadow.scale.setScalar(1);
    const h = clamp(1 - this.pos.y / 3.5, 0.25, 1);
    this.shadow.material.opacity = 0.34 * h;
    this.shadow.position.x = 0;
    this.shadow.position.z = 0;
    this.shadow.scale.setScalar(1 + this.pos.y * 0.18);

    if (this.trail) {
      this._trailT += dt;
      if (sp > 5 && this._trailT > 0.016) {
        this._trailT = 0;
        game.fx.pushTrail(this.trail, this.pos);
      } else if (sp <= 5 && this.trail.points.length > 0) {
        game.fx.clearTrail(this.trail);
      }
    }
  }
}

// Lote instanciado único para anillos y haces de todos los objetos recogibles:
// anillo + haz fusionados con color/alfa por vértice (1 draw en vez de 2).
let _pickupFxGeo = null, _pickupFxMat = null;
export function createPickupFxBatch(maxCount = 16) {
  if (!_pickupFxGeo) {
    const paint = (geo, alpha) => {
      const n = geo.attributes.position.count;
      const col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        col[i * 4] = 1; col[i * 4 + 1] = 1; col[i * 4 + 2] = 1; col[i * 4 + 3] = alpha;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      return geo;
    };
    const ring = new THREE.RingGeometry(0.42, 0.52, 24).toNonIndexed();
    ring.rotateX(-Math.PI / 2);
    ring.translate(0, 0.025, 0);
    paint(ring, 0.55);
    const beam = new THREE.CylinderGeometry(0.34, 0.5, 1.5, 10, 1, true).toNonIndexed();
    beam.translate(0, 0.8, 0);
    paint(beam, 0.12);
    _pickupFxGeo = mergeGeometries([ring, beam], false);
    ring.dispose(); beam.dispose();
    _pickupFxMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, vertexColors: true, transparent: true, opacity: 1,
      side: THREE.DoubleSide, depthWrite: false,
    });
    _pickupFxMat.forceSinglePass = true;
  }
  const cap = Math.max(1, maxCount);
  const root = new THREE.Group();
  root.name = 'pickupFx';
  const fx = new THREE.InstancedMesh(_pickupFxGeo, _pickupFxMat, cap);
  fx.frustumCulled = false;
  fx.castShadow = false;
  fx.count = 0;
  fx.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(fx);
  root.userData = { fx };
  return root;
}

// Plantilla por tipo de objeto: se construye/fusiona UNA vez y se reutiliza
// como fuente de geometría para el lote dinámico (sin geometría ni merge por
// pickup individual; los modelos compartidos quedan en capa 2 como ancla).
const _pickupTemplates = new Map();
function pickupTemplate(type) {
  let model = _pickupTemplates.get(type);
  if (!model) {
    model = makeItemModel(type, 1.0);
    model.position.y = 0.62;
    model.rotation.z = 0.15;
    model.traverse((o) => { if (o.isMesh) o.layers.set(2); });
    _pickupTemplates.set(type, model);
  }
  return model;
}

export class Pickup {
  constructor(type, pos, scene) {
    this.type = type;
    this.def = ITEMS[type];
    this.pos = new THREE.Vector3(pos.x, 0, pos.z);
    this.group = new THREE.Group();
    this.group.position.set(pos.x, 0, pos.z);
    this.model = pickupTemplate(type);

    scene.add(this.group);
    this.age = 0;
    this.phase = rand(0, TAU);
    this.active = true;
  }

  update(dt) {
    this.age += dt;
    this.phase += dt;
  }

  dispose(scene) {
    scene.remove(this.group);
    this.active = false;
  }
}

export { P_RADIUS };
