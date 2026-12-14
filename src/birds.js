// ============================================================
//  Pájaros que cruzan el cielo del barrio
//  Uno de la bandada vuela con zapatillas.
// ============================================================
import * as THREE from 'three';
import { rand, TAU } from './utils.js';
import { makeBirdModel } from './creatures.js';

const BIRD_COLORS = [0x171a21, 0x242832, 0x3a3f4a, 0x4a3f35];

function makeBird(withShoes = false) {
  const model = makeBirdModel(withShoes);
  if (model) {
    model.userData.wings = [];
    return model;
  }
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: BIRD_COLORS[Math.floor(rand(0, BIRD_COLORS.length))],
    roughness: 0.82,
    emissive: 0x080a0e,
    emissiveIntensity: 0.4,
  });
  const beakMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xff4b42, roughness: 0.5 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), bodyMat);
  body.scale.set(0.9, 0.7, 1.8);
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 5), bodyMat);
  head.position.set(0, 0.12, 0.28);
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.1, 0.43);
  g.add(beak);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.28), bodyMat);
  tail.position.set(0, 0.02, -0.32);
  tail.rotation.x = -0.25;
  g.add(tail);

  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.13, 0.05, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 0.28), bodyMat);
    wing.position.x = sx * 0.26;
    pivot.add(wing);
    g.add(pivot);
    wings.push({ pivot, sx });
  }
  g.userData.wings = wings;
  g.userData.withShoes = withShoes;

  if (withShoes) {
    for (const sx of [-1, 1]) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.2), shoeMat);
      shoe.position.set(sx * 0.08, -0.17, 0.08);
      g.add(shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.21), soleMat);
      sole.position.set(sx * 0.08, -0.215, 0.08);
      g.add(sole);
    }
  }
  return g;
}

export class BirdFlock {
  constructor(scene) {
    this.scene = scene;
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.speed = rand(6, 10);
    this.baseZ = rand(-10, 10);
    this.baseY = rand(8, 13.5);
    this.t = 0;
    this.remove = false;
    this.birds = [];
    const count = 3 + Math.floor(rand(0, 4));
    for (let i = 0; i < count; i++) {
      const bird = makeBird(i === 0);
      bird.scale.setScalar(rand(0.75, 1.15));
      bird.position.set(
        -this.dir * 32 + rand(-2, 2),
        this.baseY + rand(-1.5, 1.5),
        this.baseZ + rand(-4, 4)
      );
      bird.rotation.y = this.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      bird.userData.phase = rand(0, TAU);
      bird.userData.bob = rand(0.1, 0.35);
      this.scene.add(bird);
      this.birds.push(bird);
    }
  }

  update(dt) {
    this.t += dt;
    let alive = 0;
    for (const bird of this.birds) {
      if (!bird.parent) continue;
      bird.position.x += this.dir * this.speed * dt;
      bird.position.y += Math.sin(this.t * 2.2 + bird.userData.phase) * bird.userData.bob * dt;
      const flap = Math.sin(this.t * 11 + bird.userData.phase) * 0.9;
      for (const w of bird.userData.wings) {
        w.pivot.rotation.z = w.sx * flap;
      }
      if (bird.userData.creatureModel && bird.userData.birdRoot) {
        const root = bird.userData.birdRoot;
        const wing = Math.sin(this.t * 12 + bird.userData.phase);
        root.rotation.z = wing * 0.16;
        root.rotation.x = Math.sin(this.t * 2.2 + bird.userData.phase) * 0.07;
        root.scale.z = 1.35 * (0.8 + 0.28 * Math.abs(wing));
      }
      if (Math.abs(bird.position.x) > 38) {
        this.scene.remove(bird);
        if (!bird.userData.creatureModel) {
          bird.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose();
          });
        }
      } else {
        alive++;
      }
    }
    if (!alive) this.remove = true;
  }

  dispose() {
    for (const bird of this.birds) {
      if (!bird.parent) continue;
      this.scene.remove(bird);
      if (!bird.userData.creatureModel) {
        bird.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
      }
    }
    this.birds.length = 0;
  }
}
