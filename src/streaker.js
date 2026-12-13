// ============================================================
//  El Pelado: hincha desnudo que se mete a la cancha
//  Corre, se puede golpear y queda tirado como obstáculo.
// ============================================================
import * as THREE from 'three';
import { COURT } from './const.js';
import { makeCharacter, makeNameTag } from './models.js';
import { clamp, dist2, rand, TAU } from './utils.js';

export class Streaker {
  constructor(scene) {
    this.scene = scene;
    this.cfg = {
      name: 'PELADO', full: 'El Pelado', kind: 'streaker',
      skin: 0xd9a077, hair: 0x24170f, eyeColor: 0x2a1a12,
      shirt: 0xd9a077, shorts: 0xd9a077, socks: 0xd9a077,
      shoe: 0x2a2f38, shoeAccent: 0xffffff,
      build: 1.06, number: 0, nude: true,
    };
    this.group = makeCharacter(this.cfg, 0, { showTag: false });
    this.group.userData.parts.torso.material =
      this.group.userData.parts.torso.material.clone();
    this.group.userData.parts.torso.material.emissive = new THREE.Color(0xffffff);
    this.group.userData.parts.torso.material.emissiveIntensity = 0;

    this.nameTag = makeNameTag('PELADO', '#ffd23f');
    this.nameTag.position.y = 2.34;
    this.nameTag.scale.set(1.3, 0.48, 1);
    this.group.add(this.nameTag);

    this.deadMark = makeNameTag('PELADO', '#ff4b42');
    this.deadMark.position.y = 1.2;
    this.deadMark.scale.set(1.1, 0.42, 1);
    this.deadMark.visible = false;
    this.group.add(this.deadMark);

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.face = 0;
    this.hp = 48;
    this.maxHp = 48;
    this.dead = false;
    this.stunTimer = 0;
    this.hitFlash = 0;
    this.humanSlot = -1;
    this.helmet = 0;
    this.item = null;
    this.itemUses = 0;
    this.teamId = -1;
    this.isGK = false;
    this.stats = { hits: 0, kills: 0, deaths: 0 };
    this.animPhase = rand(0, TAU);
    this.life = rand(8, 13);
    this.leaving = false;
    this.remove = false;
    this.side = 1;
    this.speed = 5.5;
    this.group.visible = false;
    scene.add(this.group);
  }

  spawn(side = 1) {
    this.side = side;
    this.pos.set(rand(-8, 8), 0, side * (COURT.wallZ + 0.65));
    this.vel.set(0, 0, 0);
    this.hp = this.maxHp;
    this.dead = false;
    this.stunTimer = 0;
    this.hitFlash = 0;
    this.life = rand(8, 13);
    this.leaving = false;
    this.remove = false;
    this.pickTarget();
    this.face = Math.atan2(this.target.x - this.pos.x, this.target.z - this.pos.z);
    this.group.visible = true;
    this.nameTag.visible = true;
    this.deadMark.visible = false;
    const parts = this.group.userData.parts;
    parts.bodyGroup.rotation.set(0, 0, 0);
    parts.bodyGroup.position.set(0, 0, 0);
    this._updateVisual(0.016, 0);
  }

  pickTarget() {
    this.target.set(rand(-10, 10), 0, rand(-6.5, 6.5));
  }

  stun(duration, nx, nz, knock = 4, game) {
    if (this.dead) return;
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.vel.x = nx * knock;
    this.vel.z = nz * knock;
    this.hitFlash = 0.25;
    if (game) game.fx.hit({ x: this.pos.x, y: 1.2, z: this.pos.z }, 0xffd23f, false);
  }

  takeDamage(amount) {
    if (this.dead) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.25;
    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.hp = 0;
    this.vel.set(0, 0, 0);
    this.stunTimer = 0;
    this.stats.deaths++;
    this.nameTag.visible = false;
    this.deadMark.visible = true;
  }

  update(dt, game) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.stunTimer = Math.max(0, this.stunTimer - dt);

    if (this.dead) {
      this.vel.set(0, 0, 0);
      this._updateVisual(dt, 0);
      return;
    }

    if (this.stunTimer > 0) {
      this.vel.multiplyScalar(Math.exp(-4 * dt));
      this.pos.addScaledVector(this.vel, dt);
      this.pos.x = clamp(this.pos.x, -COURT.halfL + 0.5, COURT.halfL - 0.5);
      this.pos.z = clamp(this.pos.z, -COURT.wallZ - 1.5, COURT.wallZ + 1.5);
      this._updateVisual(dt, 0);
      return;
    }

    this.life -= dt;
    if (!this.leaving && this.life <= 0) {
      this.leaving = true;
      this.target.set(rand(-10, 10), 0, this.side * (COURT.wallZ + 2.2));
    }
    if (this.leaving && Math.abs(this.pos.z) > COURT.wallZ + 1.2) {
      this.remove = true;
      return;
    }
    if (!this.leaving && dist2(this.pos, this.target) < 1.4) this.pickTarget();

    const dx = this.target.x - this.pos.x;
    const dz = this.target.z - this.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    this.vel.x = (dx / d) * this.speed;
    this.vel.z = (dz / d) * this.speed;
    this.pos.addScaledVector(this.vel, dt);
    this.pos.x = clamp(this.pos.x, -COURT.halfL + 0.5, COURT.halfL - 0.5);
    this.pos.z = clamp(this.pos.z, -COURT.wallZ - 1.5, COURT.wallZ + 1.5);
    this.face = Math.atan2(dx, dz);
    this._updateVisual(dt, this.speed);
  }

  _updateVisual(dt, speed) {
    const parts = this.group.userData.parts;
    this.group.position.set(this.pos.x, 0, this.pos.z);
    this.group.rotation.y = this.face;

    if (this.dead) {
      parts.bodyGroup.rotation.x = clamp(parts.bodyGroup.rotation.x - dt * 8, -1.52, 0);
      parts.bodyGroup.position.y = 0.24;
      parts.leftThigh.rotation.x = 0.35;
      parts.rightThigh.rotation.x = -0.12;
      parts.leftShin.rotation.x = 0.55;
      parts.rightShin.rotation.x = 0.18;
      parts.leftUpperArm.rotation.x = 0.65;
      parts.rightUpperArm.rotation.x = -0.55;
      parts.leftForearm.rotation.x = -0.2;
      parts.rightForearm.rotation.x = -0.3;
      parts.shadow.material.opacity = 0.28;
      parts.ring.material.opacity = 0;
      parts.tag.visible = false;
      this.nameTag.visible = false;
      this.deadMark.visible = true;
      this.deadMark.position.y = 1.2 + Math.sin(this.animPhase * 2) * 0.04;
      this.animPhase += dt * 2;
      return;
    }

    this.animPhase += dt * (6 + speed * 1.15);
    const sw = Math.sin(this.animPhase);
    parts.leftThigh.rotation.x = sw * 0.8;
    parts.rightThigh.rotation.x = -sw * 0.8;
    parts.leftShin.rotation.x = Math.max(0, -sw) * 0.6;
    parts.rightShin.rotation.x = Math.max(0, sw) * 0.6;
    parts.leftUpperArm.rotation.x = -sw * 0.75;
    parts.rightUpperArm.rotation.x = sw * 0.75;
    parts.leftForearm.rotation.x = -0.15;
    parts.rightForearm.rotation.x = -0.15;
    parts.bodyGroup.position.y = Math.abs(Math.sin(this.animPhase * 2)) * 0.04;
    parts.bodyGroup.rotation.x = 0.06;
    parts.ring.material.opacity = 0;
    parts.tag.visible = false;
    parts.chargeRing.visible = false;
    parts.stars.visible = false;
    parts.shadow.material.opacity = 0.24;
    parts.torso.material.emissiveIntensity = this.hitFlash > 0 ? 0.55 : 0;
    this.nameTag.visible = true;
    this.nameTag.position.y = 2.34 + Math.sin(this.animPhase * 2) * 0.03;
    this.deadMark.visible = false;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
