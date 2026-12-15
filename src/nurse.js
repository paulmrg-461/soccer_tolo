// ============================================================
//  Enfermera del barrio: entra con jeringa y botiquín a revivir
//  a los jugadores caídos después de 1 minuto.
// ============================================================
import * as THREE from 'three';

function m(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.65, metalness: opts.metalness ?? 0,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function add(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

export function makeNurseModel() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const skin = m(0xf2c6a6, { roughness: 0.55 });
  const dress = m(0xf7f7fb, { roughness: 0.5 });
  const dressAccent = m(0xff4b6a, { roughness: 0.45 });
  const shoe = m(0xffffff, { roughness: 0.35 });
  const hair = m(0xf0c75a, { roughness: 0.5 });
  const dark = m(0x2a2230, { roughness: 0.7 });
  const red = m(0xe5354e, { roughness: 0.45 });
  const steel = m(0xd9e1ec, { roughness: 0.2, metalness: 0.85 });
  const liquid = m(0x65e86b, { roughness: 0.3, emissive: 0x1f8a36, emissiveIntensity: 0.8 });

  // piernas con medias y zapatos
  const legs = new THREE.Group();
  body.add(legs);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.13, 0.86, 0);
    const thigh = add(leg, new THREE.CylinderGeometry(0.085, 0.07, 0.44, 10), skin, 0, -0.22, 0);
    const stocking = add(leg, new THREE.CylinderGeometry(0.088, 0.074, 0.34, 10), m(0xf2f2f8, { roughness: 0.6 }), 0, -0.52, 0);
    const shoeMesh = add(leg, new THREE.BoxGeometry(0.16, 0.09, 0.27), shoe, 0, -0.77, 0.05);
    leg.userData = { thigh, stocking, shoeMesh };
    legs.add(leg);
  }
  // falda / vestido ajustado (estilizado, no explícito)
  add(body, new THREE.CylinderGeometry(0.21, 0.29, 0.42, 16), dress, 0, 0.95, 0);
  add(body, new THREE.CylinderGeometry(0.235, 0.205, 0.38, 16), dress, 0, 1.32, 0);
  add(body, new THREE.CylinderGeometry(0.238, 0.238, 0.07, 16), dressAccent, 0, 1.07, 0);
  add(body, new THREE.BoxGeometry(0.26, 0.08, 0.1), dress, 0, 1.47, 0.14);
  // escote y cuello
  add(body, new THREE.CylinderGeometry(0.105, 0.13, 0.12, 12), skin, 0, 1.56, 0);
  // cabeza, pelo y gorrita con cruz roja
  const head = new THREE.Group();
  head.position.set(0, 1.76, 0);
  body.add(head);
  const skull = add(head, new THREE.SphereGeometry(0.17, 16, 12), skin, 0, 0, 0);
  skull.scale.set(1, 1.12, 0.95);
  // pelo largo peinado hacia atrás
  add(head, new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hair, 0, 0.04, -0.03);
  add(head, new THREE.CylinderGeometry(0.08, 0.11, 0.34, 10), hair, 0, -0.13, -0.14, 0.25, 0, 0);
  // ojos, labios
  for (const sx of [-1, 1]) add(head, new THREE.SphereGeometry(0.024, 8, 6), dark, sx * 0.06, 0.02, 0.15);
  add(head, new THREE.BoxGeometry(0.09, 0.022, 0.025), red, 0, -0.065, 0.165);
  // gorra de enfermera con cruz
  add(head, new THREE.CylinderGeometry(0.14, 0.16, 0.09, 14), dress, 0, 0.17, 0.01);
  add(head, new THREE.BoxGeometry(0.055, 0.03, 0.02), red, 0, 0.17, 0.15);
  add(head, new THREE.BoxGeometry(0.03, 0.055, 0.02), red, 0, 0.17, 0.151);
  // brazos
  const arms = new THREE.Group();
  body.add(arms);
  const armR = new THREE.Group();
  armR.position.set(0.25, 1.42, 0);
  const armRUpper = add(armR, new THREE.CylinderGeometry(0.065, 0.055, 0.34, 10), skin, 0, -0.17, 0);
  const armRFore = new THREE.Group();
  armRFore.position.set(0, -0.34, 0);
  add(armRFore, new THREE.CylinderGeometry(0.055, 0.045, 0.3, 10), skin, 0, -0.15, 0);
  add(armRFore, new THREE.SphereGeometry(0.055, 10, 8), skin, 0, -0.31, 0);
  armR.add(armRFore);
  // jeringa gigante en la mano derecha
  const syringe = new THREE.Group();
  syringe.position.set(0, -0.34, 0.12);
  syringe.rotation.x = Math.PI * 0.45;
  add(syringe, new THREE.CylinderGeometry(0.035, 0.035, 0.25, 10), steel, 0, 0.12, 0);
  add(syringe, new THREE.CylinderGeometry(0.026, 0.026, 0.14, 10), liquid, 0, 0.12, 0);
  add(syringe, new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), steel, 0, 0.36, 0);
  add(syringe, new THREE.CylinderGeometry(0.045, 0.045, 0.025, 10), red, 0, -0.02, 0);
  add(syringe, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), steel, 0, -0.14, 0);
  add(syringe, new THREE.BoxGeometry(0.09, 0.018, 0.09), steel, 0, -0.26, 0);
  armRFore.add(syringe);
  armR.add(armRFore);
  arms.add(armR);

  const armL = new THREE.Group();
  armL.position.set(-0.25, 1.42, 0);
  const armLUpper = add(armL, new THREE.CylinderGeometry(0.065, 0.055, 0.34, 10), skin, 0, -0.17, 0);
  const armLFore = new THREE.Group();
  armLFore.position.set(0, -0.34, 0);
  add(armLFore, new THREE.CylinderGeometry(0.055, 0.045, 0.3, 10), skin, 0, -0.15, 0);
  add(armLFore, new THREE.SphereGeometry(0.055, 10, 8), skin, 0, -0.31, 0);
  // botiquín en la mano izquierda
  const kit = new THREE.Group();
  kit.position.set(0, -0.44, 0.14);
  add(kit, new THREE.BoxGeometry(0.36, 0.25, 0.13), dress, 0, 0, 0);
  add(kit, new THREE.BoxGeometry(0.38, 0.27, 0.04), dressAccent, 0, 0, 0.055);
  add(kit, new THREE.BoxGeometry(0.16, 0.05, 0.02), red, 0, 0, 0.08);
  add(kit, new THREE.BoxGeometry(0.05, 0.16, 0.02), red, 0, 0, 0.081);
  add(kit, new THREE.TorusGeometry(0.06, 0.016, 6, 12, Math.PI), steel, 0, 0.13, 0);
  armLFore.add(kit);
  armL.add(armLFore);
  arms.add(armL);

  group.userData.nurse = {
    body, legL: legs.children[0], legR: legs.children[1], armL, armR, armRFore, armLFore, head, syringe, kit,
    phase: 0,
    animate(dt, speed = 0, healing = false) {
      this.phase += dt * (healing ? 4.5 : 2.2 + speed * 2.2);
      const sw = Math.sin(this.phase) * (speed > 0.2 ? 0.55 : 0.08);
      if (this.legL) this.legL.rotation.x = sw;
      if (this.legR) this.legR.rotation.x = -sw;
      body.position.y = healing ? 0 : Math.abs(Math.sin(this.phase * 2)) * 0.025;
      body.scale.setScalar(0.86);
      if (healing) {
        body.rotation.x = 0.18 + Math.sin(this.phase) * 0.04;
        armR.rotation.x = -1.15 - Math.sin(this.phase * 2.2) * 0.45;
        armRFore.rotation.x = -0.55 - Math.sin(this.phase * 2.2) * 0.35;
        armL.rotation.x = -0.85;
        armLFore.rotation.x = -0.45;
      } else {
        body.rotation.x = 0.03;
        armR.rotation.x = 0.22 + sw * 0.45;
        armRFore.rotation.x = -0.35;
        armL.rotation.x = -0.25 - sw * 0.35;
        armLFore.rotation.x = -0.55;
      }
      head.rotation.y = healing ? Math.sin(this.phase * 0.8) * 0.12 : 0;
    },
  };
  group.usersData = group.userData;
  group.visible = true;
  return group;
}
