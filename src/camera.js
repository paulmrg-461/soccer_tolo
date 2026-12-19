// ============================================================
//  Cámara dinámica estilo FIFA Street (3 modos) + trauma shake
// ============================================================
import * as THREE from 'three';
import { damp, clamp, TAU } from './utils.js';
import { CAMERA_MODES } from './const.js';

const ZERO_BALL_VEL = { x: 0, z: 0 };

export class CameraRig {
  constructor(aspect) {
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.1, 220);
    this.mode = 0; // 0 calle, 1 fifa, 2 tv
    this.pos = new THREE.Vector3(0, 8, 20);
    this.target = new THREE.Vector3(0, 1, 0);
    this.desiredPos = new THREE.Vector3();
    this.desiredTarget = new THREE.Vector3();
    this._look = new THREE.Vector3();
    this.trauma = 0;
    this.shakeEnabled = true;
    this.time = 0;
    this.fovKick = 0;
    this.roll = 0;
    this.zoom = 1;
    this._initialized = false;
    this.orbitTime = 0;
    this.lastAttack = 1;
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.target);
  }

  setMode(mode) {
    const n = CAMERA_MODES.length;
    this.mode = ((mode % n) + n) % n;
  }

  setZoom(z) {
    this.zoom = clamp(Number(z) || 1, 0.78, 1.35);
  }

  cycleMode() {
    this.setMode(this.mode + 1);
    return this.mode;
  }

  updatePenalty(dt, ball, goalX, attack) {
    this.time += dt;
    this.camera.up.set(0, 1, 0);
    this.trauma = Math.max(0, this.trauma - dt * 1.35);
    this.fovKick = damp(this.fovKick, 0, 5, dt);
    const dir = attack || Math.sign(goalX) || 1;
    const bz = ball?.z || 0;
    const by = ball?.y || 0.225;
    this.desiredPos.set(
      goalX - dir * 13.0,
      3.25 + by * 0.1,
      2.9 + bz * 0.12
    );
    this.desiredTarget.set(
      goalX - dir * 0.6,
      1.15 + by * 0.22,
      clamp(bz * 0.55, -2.5, 2.5)
    );
    this._follow(dt, 2.8);
    const targetFov = 56 + this.fovKick + this.trauma * 2.5;
    const newFov = damp(this.camera.fov, targetFov, 3.2, dt);
    if (Math.abs(newFov - this.camera.fov) > 0.002) {
      this.camera.fov = newFov;
      this.camera.updateProjectionMatrix();
    }
    this._applyShake(dt);
  }

  snap(pos, target) {
    this.pos.copy(pos);
    this.target.copy(target);
    this.camera.position.copy(pos);
    this.camera.lookAt(target);
    this._initialized = true;
  }

  addTrauma(amount) {
    if (!this.shakeEnabled) return;
    this.trauma = clamp(this.trauma + amount, 0, 1);
  }

  punchFov(amount) {
    if (!this.shakeEnabled) return;
    this.fovKick = clamp(this.fovKick + amount, -8, 10);
  }

  update(dt, ctx) {
    this.time += dt;
    this.orbitTime += dt;
    this.camera.up.set(0, 1, 0);
    // trauma decae en tiempo real (game-feel)
    this.trauma = Math.max(0, this.trauma - dt * 1.35);
    this.fovKick = damp(this.fovKick, 0, 5, dt);

    const ball = ctx.ballPos;
    const vel = ctx.ballVel || ZERO_BALL_VEL;
    const speed = Math.hypot(vel.x, vel.z);
    const state = ctx.state;
    const aspect = this.camera.aspect;

    if (state === 'menu') {
      const a = this.orbitTime * 0.09;
      this.desiredPos.set(Math.cos(a) * 21, 7.2 + Math.sin(a * 0.7) * 0.8, Math.sin(a) * 21);
      this.desiredTarget.set(0, 1.2, 0);
      this._follow(dt, 2.4);
      if (Math.abs(this.camera.fov - 52) > 0.01) {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
      }
      this._applyShake(0);
      return;
    }

    if (state === 'goal') {
      const a = this.orbitTime * 1.35;
      this.desiredPos.set(
        ball.x + Math.cos(a) * 8.5,
        4.1 + Math.sin(a * 0.8) * 1.1,
        ball.z + Math.sin(a) * 8.5
      );
      this.desiredTarget.copy(ball).setY(1.0);
      this._follow(dt, 4.2);
      const goalFov = damp(this.camera.fov, 52, 4, dt);
      if (Math.abs(goalFov - this.camera.fov) > 0.002) {
        this.camera.fov = goalFov;
        this.camera.updateProjectionMatrix();
      }
      this._applyShake(dt);
      return;
    }

    if (state === 'replay') {
      const a = this.orbitTime * 0.62;
      const towardCenter = ball.x >= 0 ? -1 : 1;
      this.desiredPos.set(
        ball.x + towardCenter * (9.4 + Math.sin(a) * 1.5),
        4.1 + Math.sin(a * 0.9) * 0.8,
        ball.z + Math.cos(a) * 7.2
      );
      this.desiredTarget.copy(ball).setY(0.8);
      this._follow(dt, 3.7);
      const replayFov = damp(this.camera.fov, 49, 3, dt);
      if (Math.abs(replayFov - this.camera.fov) > 0.002) {
        this.camera.fov = replayFov;
        this.camera.updateProjectionMatrix();
      }
      this._applyShake(dt);
      return;
    }

    let fov = 56;
    if (this.mode === 0) {
      // 3/4 callejero, sigue el largo de la cancha y se acerca al área
      const ballX = clamp(ball.x, -17, 17);
      const ballZ = clamp(ball.z, -11.5, 11.5);
      const closeness = 1 - Math.min(1, Math.abs(ballX) / 20) * 0.16;
      this.desiredPos.set(
        ballX * 0.45 - 1.6 + Math.sin(this.time * 0.21) * 0.5,
        (10.15 + Math.abs(ballX) * 0.03 + ball.y * 0.45) * closeness,
        11.7 + ballZ * 0.04
      );
      this.desiredTarget.set(
        ballX + vel.x * 0.12,
        0.75 + ball.y * 0.6,
        ballZ + vel.z * 0.1
      );
      fov = 62 + Math.min(8, speed * 0.4);
      this._follow(dt, 3.6);
    } else if (this.mode === 1) {
      // detrás del balón, estilo FIFA Street (se clava y sube cerca de los arcos)
      const dir = ctx.attackDir || 1;
      let camX = ball.x - dir * (15.6 + Math.min(1.4, speed * 0.05));
      const extra = Math.max(0, Math.abs(camX) - 20);
      camX = clamp(camX, -20, 20);
      const lift = Math.max(0, Math.abs(camX) - 17.2);
      this.desiredPos.set(
        camX,
        9.6 + lift * 0.55 + extra * 0.25 + ball.y * 0.5,
        ball.z + 2.4 + lift * 0.35 + clamp(vel.z * 0.1, -1.2, 1.2)
      );
      this.desiredTarget.set(
        ball.x + dir * 5.4 + vel.x * 0.09,
        0.9 + ball.y * 0.5,
        ball.z + clamp(vel.z * 0.16, -2, 2)
      );
      fov = 59 + Math.min(8, speed * 0.45);
      this._follow(dt, 3.2);
    } else if (this.mode === 2) {
      // TV táctica: cenital amplia para ver todo el barrio
      const bx = ball.x * 0.3;
      this.camera.up.set(0, 0, -1);
      this.desiredPos.set(bx, 38, 0.7);
      this.desiredTarget.set(bx, 0, 0);
      fov = 55;
      this._follow(dt, 2.6);
    } else {
      // BANDA: cámara lateral de transmisión, sigue el balón de costado
      const bx = clamp(ball.x, -17, 17);
      const closeness = 1 - Math.min(1, Math.abs(ball.x) / 22) * 0.08;
      this.desiredPos.set(
        bx * 0.72 + vel.x * 0.04,
        (6.3 + Math.abs(ball.x) * 0.02 + ball.y * 0.3) * closeness,
        18.6 + ball.z * 0.07 + clamp(vel.z * 0.05, -0.8, 0.8)
      );
      this.desiredTarget.set(
        bx * 0.86 + vel.x * 0.06,
        0.9 + ball.y * 0.45,
        ball.z * 0.35 + clamp(vel.z * 0.06, -1.2, 1.2)
      );
      fov = 48 + Math.min(6, speed * 0.32);
      this._follow(dt, 3.0);
    }

    if (Math.abs(this.zoom - 1) > 0.001) {
      const dx = this.desiredPos.x - this.desiredTarget.x;
      const dy = this.desiredPos.y - this.desiredTarget.y;
      const dz = this.desiredPos.z - this.desiredTarget.z;
      this.desiredPos.set(
        this.desiredTarget.x + dx * this.zoom,
        this.desiredTarget.y + dy * this.zoom,
        this.desiredTarget.z + dz * this.zoom
      );
    }
    // no meterse abajo del piso ni fuera del mundo
    this.desiredPos.y = Math.max(2.2, this.desiredPos.y);
    this.desiredPos.x = clamp(this.desiredPos.x, -34, 34);
    this.desiredPos.z = clamp(this.desiredPos.z, -34, 34);

    const targetFov = fov + this.fovKick + this.trauma * 2.5;
    const newFov = damp(this.camera.fov, targetFov, 3.2, dt);
    if (Math.abs(newFov - this.camera.fov) > 0.002) {
      this.camera.fov = newFov;
      this.camera.updateProjectionMatrix();
    }
    this._applyShake(dt);

    // roll suave por movimiento lateral
    const lateral = vel.z * 0.0035;
    this.roll = damp(this.roll, clamp(-lateral, -0.045, 0.045), 4, dt);
    this.camera.rotateZ(this.roll);
  }

  _follow(dt, rate) {
    const t = 1 - Math.exp(-rate * dt);
    this.pos.lerp(this.desiredPos, t);
    this.target.lerp(this.desiredTarget, 1 - Math.exp(-(rate + 1.4) * dt));
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.target);
  }

  _applyShake(dt) {
    if (this.trauma <= 0.001) return;
    const s = this.trauma * this.trauma;
    const t = this.time * 31;
    const ox = Math.sin(t * 1.7) * 0.42 * s;
    const oy = Math.sin(t * 2.3 + 1.1) * 0.3 * s;
    const oz = Math.sin(t * 1.3 + 2.2) * 0.3 * s;
    this.camera.position.x += ox;
    this.camera.position.y += oy;
    this.camera.position.z += oz;
    const look = this._look.set(
      this.target.x + Math.sin(t * 1.9) * 0.22 * s,
      this.target.y + Math.sin(t * 2.7) * 0.16 * s,
      this.target.z + Math.cos(t * 2.1) * 0.22 * s
    );
    this.camera.lookAt(look);
    this.camera.rotateZ(Math.sin(t * 1.15) * 0.012 * s + this.roll);
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
