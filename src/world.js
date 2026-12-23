// ============================================================
//  Mundo: cancha de asfalto, rejas, arcos, tribuna, ciudad y luces
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COURT, TEAMS, SPONSORS, VENUES } from './const.js';
import {
  makeVenueCourtTexture, makeVenueWallTexture, buildVenueDecor, venueBanners, getVenue,
} from './venues.js';
import { canvasTexture, mat, basicMat } from './models.js';
import { rand, seeded, TAU, clamp } from './utils.js';

const NEON = ['#ff4b8a', '#38e8ff', '#ffd23f', '#9bff5a', '#c08bff'];

function makeCourtTexture() {
  const W = 1400, H = 950;
  return canvasTexture(W, H, (ctx, w, h) => {
    const r = seeded(1337);
    // asfalto base
    ctx.fillStyle = '#42474f';
    ctx.fillRect(0, 0, w, h);
    // manchas y parches
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(${20 + r() * 40 | 0},${22 + r() * 40 | 0},${28 + r() * 42 | 0},${0.05 + r() * 0.12})`;
      const bw = 30 + r() * 220, bh = 20 + r() * 130;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, bw / 2, bh / 2, r() * TAU, 0, TAU);
      ctx.fill();
    }
    // granulado
    for (let i = 0; i < 9000; i++) {
      const g = 40 + r() * 90;
      ctx.fillStyle = `rgba(${g},${g + 3},${g + 8},${0.08 + r() * 0.16})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    // grietas
    ctx.strokeStyle = 'rgba(15,16,20,0.55)';
    for (let i = 0; i < 14; i++) {
      let x = r() * w, y = r() * h;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const segs = 4 + (r() * 8 | 0);
      for (let s = 0; s < segs; s++) {
        x += (r() - 0.5) * 90;
        y += (r() - 0.4) * 70;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // líneas de la cancha
    ctx.strokeStyle = 'rgba(238,242,245,0.86)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.beginPath();
    ctx.moveTo(w / 2, 26);
    ctx.lineTo(w / 2, h - 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 126, 0, TAU);
    ctx.stroke();
    // punto central
    ctx.fillStyle = 'rgba(238,242,245,0.9)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 11, 0, TAU);
    ctx.fill();

    const goalH = (COURT.goalW * 2 / (COURT.halfW * 2)) * h;
    const boxH = goalH + 190;
    const boxD = 250;
    const smallH = goalH + 70;
    const smallD = 105;
    for (const side of [0, 1]) {
      const x0 = side === 0 ? 26 : w - 26;
      const dir = side === 0 ? 1 : -1;
      // área grande
      ctx.strokeRect(side === 0 ? x0 : x0 - boxD, h / 2 - boxH / 2, boxD, boxH);
      // área chica
      ctx.strokeRect(side === 0 ? x0 : x0 - smallD, h / 2 - smallH / 2, smallD, smallH);
      // punto penal
      ctx.beginPath();
      ctx.arc(x0 + dir * 330, h / 2, 9, 0, TAU);
      ctx.fill();
    }
    // arcos de esquina
    ctx.lineWidth = 7;
    for (const [cx, cy, a0] of [[26, 26, 0], [w - 26, 26, Math.PI / 2], [w - 26, h - 26, Math.PI], [26, h - 26, -Math.PI / 2]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 46, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }

    // graffiti
    const graffiti = [
      ['TOLO', 190, 150, 130, -0.16, '#ff4b8a'],
      ['SE VALE TODO', 560, 760, 86, 0.08, '#38e8ff'],
      ['DEVPAUL', 1020, 120, 74, -0.05, '#ffd23f'],
      ['BARRIO', 120, 800, 88, 0.12, '#9bff5a'],
      ['NO HAY FALTAS', 820, 560, 52, -0.1, '#c08bff'],
      ['CHLT', 650, 170, 118, 0.05, '#ffd23f'],
      ['LA COMBI COMPLETA', 430, 330, 54, -0.04, '#c08bff'],
      ['(CHO, CU, TE)', 570, 388, 42, -0.04, '#c08bff'],
      ['CON TODO Y POLAINAS', 900, 420, 52, 0.03, '#38e8ff'],
      ['MAESTRO EL BURRO', 1000, 700, 54, -0.04, '#9bff5a'],
    ];
    for (const [text, x, y, size, rot, color] of graffiti) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.font = `900 ${size}px Impact, Arial Black, sans-serif`;
      ctx.textAlign = 'left';
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
      ctx.globalAlpha = 0.36;
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.strokeText(text, 0, 0);
      ctx.restore();
    }
    // coronita
    ctx.save();
    ctx.translate(1220, 720);
    ctx.rotate(0.2);
    ctx.fillStyle = 'rgba(255,210,63,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -60); ctx.lineTo(30, -20); ctx.lineTo(60, -60);
    ctx.lineTo(90, -20); ctx.lineTo(120, -60); ctx.lineTo(120, 0); ctx.closePath();
    ctx.fill();
    ctx.restore();
    // mancha de aceite
    ctx.fillStyle = 'rgba(10,10,14,0.35)';
    ctx.beginPath();
    ctx.ellipse(1080, 420, 70, 34, 0.7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,140,160,0.12)';
    ctx.beginPath();
    ctx.ellipse(1060, 410, 40, 16, 0.7, 0, TAU);
    ctx.fill();
  });
}

function makeWallTexture() {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    const r = seeded(77);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#565a63');
    grad.addColorStop(1, '#343841');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // ladrillos
    ctx.strokeStyle = 'rgba(20,22,28,0.18)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      const off = (y / 26) % 2 ? 32 : 0;
      for (let x = off; x < w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
      }
    }
    // mural
    ctx.save();
    ctx.font = '900 116px Impact, Arial Black, sans-serif';
    ctx.fillStyle = 'rgba(255,75,138,0.6)';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 4;
    ctx.fillText('BARRIO', 36, 118);
    ctx.strokeText('BARRIO', 36, 118);
    ctx.font = '900 62px Impact, Arial Black, sans-serif';
    ctx.fillStyle = 'rgba(56,232,255,0.55)';
    ctx.fillText('TOLO CALLEJERO', 50, 190);
    ctx.font = '900 74px Impact, Arial Black, sans-serif';
    ctx.fillStyle = 'rgba(155,255,90,0.65)';
    ctx.strokeStyle = '#071600';
    ctx.lineWidth = 3;
    ctx.fillText('CHLT', 760, 92);
    ctx.strokeText('CHLT', 760, 92);
    ctx.font = '900 25px Impact, Arial Black, sans-serif';
    ctx.fillStyle = 'rgba(255,210,63,0.7)';
    ctx.fillText('LA COMBI COMPLETA (CHO, CU, TE)', 560, 154);
    ctx.fillStyle = 'rgba(255,75,138,0.7)';
    ctx.font = '900 30px Impact, Arial Black, sans-serif';
    ctx.fillText('MAESTRO EL BURRO', 620, 220);
    ctx.font = '900 17px Impact, Arial Black, sans-serif';
    ctx.fillStyle = 'rgba(255,75,138,0.72)';
    ctx.fillText('HAGALE DURO QUE LOS OLEOS LEVAS', 40, 218);
    ctx.fillStyle = 'rgba(255,210,63,0.72)';
    ctx.fillText('MAS MALOS QUE CORRETEAR A LA MAMA', 40, 238);
    ctx.fillText('CON EL PIPI EN LA MANO', 40, 254);
    ctx.fillStyle = 'rgba(155,255,90,0.72)';
    ctx.fillText('EL QUE HAGA GOL SE GANA UN TRABUCO', 620, 248);
    ctx.restore();
    // aerosol
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = NEON[(r() * NEON.length) | 0] + '33';
      ctx.beginPath();
      ctx.arc(r() * w, r() * h, 8 + r() * 40, 0, TAU);
      ctx.fill();
    }
    // gotas
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = NEON[(r() * NEON.length) | 0] + '55';
      ctx.fillRect(r() * w, r() * h, 2, 10 + r() * 40);
    }
  });
}

function makeChainTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(205,214,226,0.95)';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 18) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  }, 10, 3);
}

function makeScoreTexture() {
  return canvasTexture(1024, 300, (ctx, w, h) => {
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1d2a3f';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
}

export function makeSky(scene, opts = {}) {
  const lowPower = !!opts.lowPower;
  scene.background = new THREE.Color(0x070a13);
  scene.fog = new THREE.Fog(0x0a0e18, 48, 110);

  const skyDomeGeo = new THREE.SphereGeometry(120, 24, 16);
  const skyDomeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x05060f) },
      mid: { value: new THREE.Color(0x161a33) },
      hor: { value: new THREE.Color(0x3a2338) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 hor;
      varying vec3 vDir;
      void main() {
        float y = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.28, y));
        c = mix(c, top, smoothstep(0.25, 0.85, y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(skyDomeGeo, skyDomeMat));

  // estrellas
  const starPos = [];
  const starCount = lowPower ? 170 : 420;
  for (let i = 0; i < starCount; i++) {
    const a = rand(0, TAU), r = rand(50, 105);
    const y = rand(12, 80);
    starPos.push(Math.cos(a) * r, y, Math.sin(a) * r);
  }
  // luna + estrellas en un solo Points (aKind: 0 estrella procedural, 1 luna)
  const moonTex = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,248,220,1)');
    g.addColorStop(0.5, 'rgba(255,240,190,0.85)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const moonPos = [-38, 34, -68];
  const totalSky = starCount + 1;
  const skyPos = new Float32Array(totalSky * 3);
  const skyCol = new Float32Array(totalSky * 4);
  const skySize = new Float32Array(totalSky);
  const skyKind = new Float32Array(totalSky);
  const starCol = new THREE.Color(0xbfd4ff);
  for (let i = 0; i < starCount; i++) {
    skyPos[i * 3] = starPos[i * 3]; skyPos[i * 3 + 1] = starPos[i * 3 + 1]; skyPos[i * 3 + 2] = starPos[i * 3 + 2];
    skyCol[i * 4] = starCol.r; skyCol[i * 4 + 1] = starCol.g; skyCol[i * 4 + 2] = starCol.b; skyCol[i * 4 + 3] = 0.75;
    skySize[i] = 0.28;
    skyKind[i] = 0;
  }
  skyPos[starCount * 3] = moonPos[0]; skyPos[starCount * 3 + 1] = moonPos[1]; skyPos[starCount * 3 + 2] = moonPos[2];
  skyCol[starCount * 4] = 1; skyCol[starCount * 4 + 1] = 1; skyCol[starCount * 4 + 2] = 1; skyCol[starCount * 4 + 3] = 1;
  skySize[starCount] = 14;
  skyKind[starCount] = 1;
  const skyGeo = new THREE.BufferGeometry();
  skyGeo.setAttribute('position', new THREE.BufferAttribute(skyPos, 3));
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCol, 4));
  skyGeo.setAttribute('aPointSize', new THREE.BufferAttribute(skySize, 1));
  skyGeo.setAttribute('aKind', new THREE.BufferAttribute(skyKind, 1));
  const skyUniforms = {
    uStarAlpha: { value: 0.75 },
    uMoonAlpha: { value: 1 },
  };
  const skyMat = new THREE.PointsMaterial({
    map: moonTex, color: 0xffffff, size: 1, transparent: true, opacity: 1,
    depthWrite: false, vertexColors: true, sizeAttenuation: true,
  });
  skyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uStarAlpha = skyUniforms.uStarAlpha;
    shader.uniforms.uMoonAlpha = skyUniforms.uMoonAlpha;
    shader.vertexShader = 'attribute float aPointSize;\nattribute float aKind;\nvarying float vKind;\n' + shader.vertexShader
      .replace('gl_PointSize = size;', 'gl_PointSize = size * aPointSize * projectionMatrix[1][1];')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvKind = aKind;');
    shader.fragmentShader = 'uniform float uStarAlpha;\nuniform float uMoonAlpha;\nvarying float vKind;\n' + shader.fragmentShader.replace(
      '#include <map_particle_fragment>',
      `vec2 p = vec2( gl_PointCoord.x, 1.0 - gl_PointCoord.y );\n\tif ( vKind > 0.5 ) {\n\t\tdiffuseColor *= texture2D( map, p );\n\t\tdiffuseColor.a *= uMoonAlpha;\n\t} else {\n\t\tfloat d = length( gl_PointCoord - vec2( 0.5 ) );\n\t\tdiffuseColor *= vec4( 1.0, 1.0, 1.0, smoothstep( 0.5, 0.08, d ) * uStarAlpha );\n\t}`
    );
  };
  skyMat.customProgramCacheKey = () => 'toloSkyMoon';
  const skyPoints = new THREE.Points(skyGeo, skyMat);
  skyPoints.frustumCulled = false;
  scene.add(skyPoints);

  // edificios lejanos
  const winTex = canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#10131f';
    ctx.fillRect(0, 0, w, h);
    for (let y = 10; y < h; y += 22) {
      for (let x = 8; x < w; x += 20) {
        if (Math.random() < 0.32) {
          ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,205,110,0.8)' : 'rgba(120,180,255,0.55)';
          ctx.fillRect(x, y, 7, 10);
        }
      }
    }
  });
  const city = new THREE.Group();
  const rr = seeded(2024);
  const cityCount = lowPower ? 8 : 16;
  const bldMat = new THREE.MeshStandardMaterial({
    color: 0x151a28, roughness: 0.95, metalness: 0.05,
    emissive: 0x0a0d16, emissiveIntensity: 0.6,
  });
  const winMat = lowPower ? null : new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < cityCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bw = 5 + rr() * 7;
    const bh = 8 + rr() * 16;
    const bd = 5 + rr() * 5;
    const geo = new THREE.BoxGeometry(bw, bh, bd);
    const b = new THREE.Mesh(geo, bldMat);
    b.position.set(-40 + i * 5.5 + rr() * 3, bh / 2 - 0.5, side * (38 + rr() * 14));
    city.add(b);
    // ventanas emisivas como plano (en móvil nos ahorramos 16 draw calls)
    if (!lowPower) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.92, bh * 0.9), winMat);
      win.position.set(b.position.x, b.position.y, b.position.z - side * (bd / 2 + 0.05));
      win.rotation.y = side > 0 ? Math.PI : 0;
      city.add(win);
    }
  }
  // Todos los edificios (y sus ventanas) comparten material: 1 draw por lote.
  mergeStaticMeshes(city);
  scene.add(city);
  return {
    skyMat: skyDomeMat, skyDomeMat, skyPoints, skyMoonMat: skyMat, city,
    setLook(stars, moon) {
      skyUniforms.uStarAlpha.value = stars != null ? stars : 1;
      skyUniforms.uMoonAlpha.value = moon != null ? moon : 1;
      skyPoints.visible = (stars > 0.001) || (moon > 0.001);
    },
  };
}

function makeGoal(parent, side) {
  const sx = side === 0 ? -1 : 1;
  const x = sx * COURT.halfL;
  const zH = COURT.goalW;
  const h = COURT.goalH;
  const depth = COURT.goalDepth;
  const group = new THREE.Group();
  const frameMat = mat(0xf2f2f2, { roughness: 0.45 });
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, h, 10);
  for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(x, h / 2, sz * zH);
    post.castShadow = true;
    group.add(post);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, zH * 2, 10), frameMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(x, h, 0);
  bar.castShadow = true;
  group.add(bar);

  // red
  const netMat = new THREE.LineBasicMaterial({ color: 0xf2f6ff, transparent: true, opacity: 0.38 });
  const verts = [];
  const bx = x + sx * depth;
  const addLine = (x1, y1, z1, x2, y2, z2) => verts.push(x1, y1, z1, x2, y2, z2);
  const step = 0.34;
  // fondo
  for (let zz = -zH; zz <= zH + 0.01; zz += step) addLine(bx, 0.02, zz, bx, h, zz);
  for (let yy = 0.02; yy <= h; yy += step) addLine(bx, yy, -zH, bx, yy, zH);
  // laterales
  for (const sz of [-1, 1]) {
    for (let yy = 0.02; yy <= h; yy += step) addLine(x, yy, sz * zH, bx, yy, sz * zH);
    for (let xx = x; sx > 0 ? xx <= bx : xx >= bx; xx += sx * step) {
      addLine(xx, 0.02, sz * zH, xx, h, sz * zH);
    }
  }
  // techo
  for (let zz = -zH; zz <= zH; zz += step) addLine(x, h, zz, bx, h, zz);
  for (let xx = x; sx > 0 ? xx <= bx : xx >= bx; xx += sx * step) addLine(xx, h, -zH, xx, h, zH);

  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const net = new THREE.LineSegments(netGeo, netMat);
  group.add(net);

  // postes de atrás
  for (const sz of [-1, 1]) {
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 8), mat(0xc7ced8, { metalness: 0.4, roughness: 0.5 }));
    back.position.set(bx, h / 2, sz * zH);
    group.add(back);
  }
  const topBack = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, zH * 2, 8), mat(0xc7ced8, { metalness: 0.4, roughness: 0.5 }));
  topBack.rotation.x = Math.PI / 2;
  topBack.position.set(bx, h, 0);
  group.add(topBack);

  // cinta de color en ambos postes: una sola malla por arco (se repinta viva)
  const tapeColor = side === 0 ? TEAMS[0].accent : TEAMS[1].accent;
  const tapeMeshes = [];
  const tapeGeo = new THREE.CylinderGeometry(0.076, 0.076, 0.28, 10);
  const tapeL = tapeGeo.clone(); tapeL.translate(0, 0, -zH);
  const tapeR = tapeGeo.clone(); tapeR.translate(0, 0, zH);
  tapeGeo.dispose();
  const tapeMerged = mergeGeometries([tapeL, tapeR], false);
  tapeL.dispose(); tapeR.dispose();
  const tape = new THREE.Mesh(tapeMerged || new THREE.CylinderGeometry(0.076, 0.076, 0.28, 10), mat(tapeColor, { roughness: 0.6 }));
  tape.position.set(x, 0.35, 0);
  tape.userData.noMerge = true;
  group.add(tape);
  tapeMeshes.push(tape);
  group.userData.tapeMeshes = tapeMeshes;

  parent.add(group);
  return group;
}

function makeCrowd(parent, lowPower = false) {
  const count = 240;
  const bodyGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.52, 6);
  const headGeo = new THREE.SphereGeometry(0.135, 7, 6);
  const hairGeo = new THREE.SphereGeometry(0.15, 7, 4, 0, TAU, 0, Math.PI * 0.56);
  const armGeo = new THREE.BoxGeometry(0.05, 0.28, 0.05);
  // Cuerpo, cabeza, pelo y ambos brazos comparten UNA InstancedMesh: cada
  // vértice lleva su parte (aPart) y el shader aplica ancho/pelo/brazos con
  // atributos por instancia (4 draws -> 1 draw y un solo buffer de matrices).
  const partDefs = [
    { geo: bodyGeo, id: 0 },
    { geo: headGeo, id: 1 },
    { geo: hairGeo, id: 2 },
    { geo: armGeo, id: 3 },
    { geo: armGeo, id: 4 },
  ];
  const partGeos = [];
  for (const part of partDefs) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    }
    const n = g.attributes.position.count;
    const pid = new Float32Array(n);
    pid.fill(part.id);
    g.setAttribute('aPart', new THREE.BufferAttribute(pid, 1));
    partGeos.push(g);
  }
  const geo = mergeGeometries(partGeos, false);
  for (const g of partGeos) g.dispose();
  for (const part of partDefs) part.geo.dispose();

  const aWidth = new Float32Array(count);
  const aHairS = new Float32Array(count);
  const aRaise = new Float32Array(count * 2);
  const iBody = new Float32Array(count * 3);
  const iSkin = new Float32Array(count * 3);
  const iHair = new Float32Array(count * 3);
  const raiseAttr = new THREE.InstancedBufferAttribute(aRaise, 2);
  raiseAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aWidth', new THREE.InstancedBufferAttribute(aWidth, 1));
  geo.setAttribute('aHairS', new THREE.InstancedBufferAttribute(aHairS, 1));
  geo.setAttribute('aRaise', raiseAttr);
  geo.setAttribute('iBodyColor', new THREE.InstancedBufferAttribute(iBody, 3));
  geo.setAttribute('iSkinColor', new THREE.InstancedBufferAttribute(iSkin, 3));
  geo.setAttribute('iHairColor', new THREE.InstancedBufferAttribute(iHair, 3));

  const crowdMat = new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: new THREE.Vector3(9, 20, 10).normalize() },
    },
    vertexShader: `
      attribute float aPart;
      attribute float aWidth;
      attribute float aHairS;
      attribute vec2 aRaise;
      attribute vec3 iBodyColor;
      attribute vec3 iSkinColor;
      attribute vec3 iHairColor;
      uniform vec3 uLightDir;
      varying vec3 vColor;
      void main() {
        vec3 p = position;
        vec3 n = normal;
        vec3 col;
        if (aPart < 0.5) {
          p.xz *= aWidth;
          p.y += 0.26;
          n.xz /= aWidth;
          col = iBodyColor;
        } else if (aPart < 1.5) {
          p.y += 0.62;
          col = iSkinColor;
        } else if (aPart < 2.5) {
          p *= aHairS;
          p.y += 0.67;
          col = iHairColor;
        } else {
          float sx = aPart < 3.5 ? -1.0 : 1.0;
          float a = sx * (sx < 0.0 ? aRaise.x : aRaise.y);
          float c = cos(a);
          float sn = sin(a);
          p.xz *= 0.9;
          p = vec3(c * p.x - sn * p.y, sn * p.x + c * p.y, p.z);
          n = vec3(c * n.x - sn * n.y, sn * n.x + c * n.y, n.z);
          p.x += sx * 0.19 * aWidth;
          p.y += 0.55;
          col = iSkinColor;
        }
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
        vec3 nw = normalize((modelMatrix * instanceMatrix * vec4(n, 0.0)).xyz);
        float ndl = max(dot(nw, uLightDir), 0.0);
        float h = nw.y * 0.5 + 0.5;
        vec3 amb = mix(vec3(0.05, 0.045, 0.06), vec3(0.42, 0.48, 0.62), h);
        vColor = col * (amb + vec3(1.0, 1.0, 1.0) * ndl * 0.92);
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const palette = [
    0xff4b42, 0x4b8cff, 0xffd23f, 0x9bff5a, 0xc08bff, 0xff8a3d, 0xe8e8e8,
    0x38e8ff, 0xff5b8d, 0x2fa84f, 0x8b5cf6, 0x22d3ee, 0xf97316, 0x1f2937,
    0xb91c1c, 0xeab308, 0x0ea5e9, 0x84cc16,
  ];
  const skinTones = [0x3b2418, 0x4b2d1d, 0x6b3f28, 0x8c5a3c, 0xb57a52, 0xc98d63, 0xd9a077, 0xe0b088, 0xf2c9a7, 0xffe0c8];
  const hairColors = [0x17110c, 0x24170f, 0x2a1a12, 0x3a2416, 0x5a3a22, 0x8a5a32, 0xd8b36a, 0xb8bcc4, 0x8a2f3d, 0xffd23f, 0x38e8ff, 0xff4b8a];
  const data = [];
  const dummy = new THREE.Object3D();
  const rr = seeded(99);
  const tmpCol = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const side = i < count / 2 ? -1 : 1;
    const perSide = count / 2;
    const row = Math.floor((i % perSide) / 30);
    const col = i % 30;
    const x = -20.2 + col * 1.36 + (row % 2 ? 0.55 : 0) + rr() * 0.35;
    const z = side * (13.35 + row * 1.15 + rr() * 0.3);
    const s = 0.80 + rr() * 0.42;
    const w = 0.82 + rr() * 0.46;
    const skin = skinTones[(rr() * skinTones.length) | 0];
    const hairS = rr() < 0.16 ? 0.001 : 0.82 + rr() * 0.32;
    const d = {
      x, z, s, w, skin, hairS, phase: rr() * TAU, side, row,
      style: (rr() * 4) | 0, cheer: 0.75 + rr() * 0.5,
    };
    data.push(d);
    aWidth[i] = w;
    aHairS[i] = hairS;
    tmpCol.setHex(palette[(rr() * palette.length) | 0]);
    iBody[i * 3] = tmpCol.r; iBody[i * 3 + 1] = tmpCol.g; iBody[i * 3 + 2] = tmpCol.b;
    tmpCol.setHex(skin);
    iSkin[i * 3] = tmpCol.r; iSkin[i * 3 + 1] = tmpCol.g; iSkin[i * 3 + 2] = tmpCol.b;
    tmpCol.setHex(hairColors[(rr() * hairColors.length) | 0]);
    iHair[i * 3] = tmpCol.r; iHair[i * 3 + 1] = tmpCol.g; iHair[i * 3 + 2] = tmpCol.b;
    dummy.position.set(x, 0, z);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    // Guardamos la matriz base (se completa al crear la malla instanciada).
    d._m = dummy.matrix.clone();
  }

  const crowdMesh = new THREE.InstancedMesh(geo, crowdMat, count);
  crowdMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crowdMesh.castShadow = false;
  crowdMesh.frustumCulled = false;
  for (let i = 0; i < count; i++) crowdMesh.setMatrixAt(i, data[i]._m);
  parent.add(crowdMesh);

  const dummy2 = new THREE.Object3D();
  let t = 0;
  function update(dt, excitement) {
    t += dt;
    const ex = Math.max(0, Math.min(1.2, excitement));
    for (let i = 0; i < count; i++) {
      const d = data[i];
      const wave = Math.max(0, Math.sin(t * 4.6 - (d.x + 20) * 0.15 + (d.side > 0 ? 0.8 : 0)));
      const styleJump = d.style === 3 ? 1.35 : 1;
      const jump = ex * Math.max(0, Math.sin(t * 6.5 + d.phase)) * 0.24 * d.cheer * styleJump + ex * wave * 0.08;
      const bob = Math.sin(t * 1.6 + d.phase) * 0.022 + jump;
      dummy2.position.set(d.x, bob, d.z);
      dummy2.scale.set(d.s, d.s, d.s);
      dummy2.updateMatrix();
      crowdMesh.setMatrixAt(i, dummy2.matrix);

      // Brazos: 4 estilos de hinchada (aplauso arriba, saludo, ola, saltarín)
      let raiseL, raiseR;
      const swing = Math.sin(t * 7 + d.phase) * 0.2 * ex;
      if (d.style === 0) {
        raiseL = raiseR = 0.22 + ex * 1.75 * d.cheer + swing;
      } else if (d.style === 1) {
        const up = d.phase > Math.PI ? 1 : -1;
        raiseL = up > 0 ? 0.22 + ex * 1.8 : 0.18 + ex * 0.3;
        raiseR = up < 0 ? 0.22 + ex * 1.8 : 0.18 + ex * 0.3;
        raiseL += swing * up;
        raiseR -= swing * up;
      } else if (d.style === 2) {
        raiseL = 0.35 + ex * (1.15 + Math.sin(t * 5 + d.phase) * 0.55);
        raiseR = 0.35 + ex * (1.15 - Math.sin(t * 5 + d.phase) * 0.55);
      } else {
        raiseL = raiseR = 0.3 + ex * 1.95 * d.cheer + swing;
      }
      aRaise[i * 2] = raiseL;
      aRaise[i * 2 + 1] = raiseR;
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    raiseAttr.needsUpdate = true;
  }
  return { update };
}

function makeProps(parent, lowPower = false, lampGlowOut = null) {
  const props = new THREE.Group();
  const rr = seeded(4242);
  const darkMetal = mat(0x2c313a, { metalness: 0.5, roughness: 0.5 });
  const plastic = [0xff8a3d, 0x38e8ff, 0xffd23f, 0x9bff5a];
  // tachos
  for (const [x, z] of [[-21, -11], [21, 10], [-20, 12], [19, -12.6], [-11, 13.8], [13, 14.2]]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.95, 10), darkMetal);
    can.position.set(x, 0.48, z);
    can.castShadow = true;
    props.add(can);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 10), mat(0x454b56, { metalness: 0.4 }));
    lid.position.set(x, 0.98, z);
    props.add(lid);
  }
  // conos
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 7), mat(0xff6a2a, { roughness: 0.7 }));
    c.position.set(-23 + rr() * 46, 0.25, (rr() > 0.5 ? 1 : -1) * (12.9 + rr() * 2.5));
    props.add(c);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.34), mat(0x23262d));
    base.position.copy(c.position).setY(0.025);
    props.add(base);
  }
  // cajones / banquetas
  for (const [x, z, s] of [[-22.5, 8, 1], [22, -7, 1.2], [0, 15.2, 1.5], [-8, -14.5, 0.9]]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 0.75 * s, 0.9 * s), mat(0x6b4a2b, { roughness: 0.9 }));
    crate.position.set(x, 0.375 * s, z);
    crate.rotation.y = rr() * 1.2;
    crate.castShadow = true;
    props.add(crate);
  }
  // llantas
  for (const [x, z] of [[-18.2, 14.5], [17.5, 15.1], [-24, 3]]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 7, 14), mat(0x16171b, { roughness: 0.95 }));
    tire.position.set(x, 0.14, z);
    tire.rotation.x = Math.PI / 2;
    props.add(tire);
  }
  // banquetas de utilería
  for (const [x, z] of [[-14, 15], [14, 15.5]]) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.5), mat(0x7a4f2b));
    seat.position.y = 0.46;
    bench.add(seat);
    for (const sx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.42), darkMetal);
      leg.position.set(sx, 0.23, 0);
      bench.add(leg);
    }
    bench.position.set(x, 0, z);
    props.add(bench);
  }
  // tachos de pintura / aerosol
  for (let i = 0; i < 8; i++) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 7), mat(plastic[(rr() * plastic.length) | 0]));
    can.position.set(-24 + rr() * 48, 0.1, (rr() > 0.5 ? 1 : -1) * (13 + rr() * 3));
    props.add(can);
  }
  // torres de luz (4 halos en un solo Points)
  const lampGroup = new THREE.Group();
  const lampGlowPos = [];
  for (const [x, z] of [[-18, -13.5], [18, -13.5], [-18, 14], [18, 14]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.5, 8), darkMetal);
    pole.position.set(x, 4.25, z);
    pole.castShadow = false;
    lampGroup.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.4), darkMetal);
    arm.position.set(x, 8.2, z + (z > 0 ? -0.7 : 0.7));
    lampGroup.add(arm);
    const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.35), mat(0xfff2c9, { emissive: 0xffe9a8, emissiveIntensity: 2.4 }));
    lightBox.position.set(x, 8.1, z + (z > 0 ? -1.25 : 1.25));
    lampGroup.add(lightBox);
    lampGlowPos.push(lightBox.position.x, lightBox.position.y, lightBox.position.z);
  }
  if (lampGlowPos.length && lampGlowOut) {
    for (let i = 0; i < lampGlowPos.length; i++) lampGlowOut.push(lampGlowPos[i]);
  }
  if (lowPower) {
    // En móvil dejamos solo las torres de luz (menos draw calls y menos calor).
    parent.add(lampGroup);
  } else {
    props.add(lampGroup);
    parent.add(props);
  }
}

let _glowTex = null;
function glowTexture() {
  if (_glowTex) return _glowTex;
  _glowTex = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  return _glowTex;
}

// Fusiona mallas estáticas que comparten material (estadio, graderías, árboles,
// edificios del fondo). Reduce drásticamente los draw calls sin cambiar el look.
function _mergeStaticGeometry(mesh, rootInv, out) {
  mesh.updateWorldMatrix(true, false);
  out.multiplyMatrices(rootInv, mesh.matrixWorld);
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  geo.applyMatrix4(out);
  for (const key of Object.keys(geo.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') geo.deleteAttribute(key);
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  }
  geo.morphAttributes = {};
  return geo;
}

// Empaqueta texturas repetidas de carteles/fachadas del estadio en atlas y
// fusiona las mallas en una sola por categoria (edificios, banners, vallas).
function atlasArenaTextures(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = {
    buildings: { transparent: false, side: THREE.FrontSide, entries: [] },
    planesT: { transparent: true, side: THREE.DoubleSide, entries: [] },
    planesO: { transparent: false, side: THREE.FrontSide, entries: [] },
  };
  const visit = (obj) => {
    if (obj.isMesh && !obj.isInstancedMesh && !obj.isSkinnedMesh && !Array.isArray(obj.material) && obj.visible !== false && !obj.userData?.noAtlas) {
      const m = obj.material;
      const img = m?.map?.image;
      const geo = obj.geometry;
      if (m && m.isMeshBasicMaterial && img && img.width && img.height && m.opacity === 1 && !obj.userData?.noMerge) {
        let key = null;
        if (geo?.type === 'BoxGeometry' && img.width === 256 && img.height === 384 && !m.transparent && m.side === THREE.FrontSide) key = 'buildings';
        else if (geo?.type === 'PlaneGeometry' && m.transparent && m.side === THREE.DoubleSide && m.depthWrite !== false) key = 'planesT';
        else if (geo?.type === 'PlaneGeometry' && !m.transparent && m.side === THREE.FrontSide && m.depthWrite !== false) key = 'planesO';
        if (key) buckets[key].entries.push({ mesh: obj, img, matrix: inv.clone().multiply(obj.matrixWorld) });
      }
    }
    for (let i = 0; i < obj.children.length; i++) visit(obj.children[i]);
  };
  visit(root);
  for (const key of Object.keys(buckets)) {
    const b = buckets[key];
    if (b.entries.length < 2) continue;
    const W = 2048;
    let x = 0, y = 0, rowH = 0;
    const placed = [];
    for (const ent of b.entries) {
      const w = ent.img.width, h = ent.img.height;
      if (x + w > W && x > 0) { x = 0; y += rowH; rowH = 0; }
      placed.push({ ent, x, y, w, h });
      x += w;
      if (h > rowH) rowH = h;
    }
    let H = 1;
    const Hraw = Math.max(1, y + rowH);
    while (H < Hraw) H <<= 1;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    for (const p of placed) ctx.drawImage(p.ent.img, p.x, p.y, p.w, p.h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({
      map: tex, side: b.side, transparent: b.transparent, depthWrite: true,
    });
    const geos = [];
    const uPad = 0.4 / W, vPad = 0.4 / H;
    for (const p of placed) {
      const src = p.ent.mesh.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
      }
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      g.clearGroups();
      const uv = g.attributes.uv;
      const u0 = p.x / W + uPad, u1 = (p.x + p.w) / W - uPad;
      const v0 = 1 - (p.y + p.h) / H + vPad, v1 = 1 - p.y / H - vPad;
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i), v = uv.getY(i);
        uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
      }
      g.applyMatrix4(p.ent.matrix);
      g.morphAttributes = {};
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    if (!merged) { for (const g of geos) g.dispose(); continue; }
    for (const g of geos) g.dispose();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.userData.noMerge = true;
    mesh.frustumCulled = false;
    for (const p of placed) p.ent.mesh.parent?.remove(p.ent.mesh);
    root.add(mesh);
  }
}

function mergeStaticMeshes(root, exclude = null) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const skip = exclude && exclude.length ? new Set(exclude.filter(Boolean)) : null;
  const buckets = new Map();
  const visit = (obj, excluded) => {
    if (skip && skip.has(obj)) excluded = true;
    if (!excluded && obj.isMesh && !obj.isInstancedMesh && !obj.isSkinnedMesh && !Array.isArray(obj.material) &&
        obj.material && !obj.userData.noMerge) {
      let b = buckets.get(obj.material);
      if (!b) buckets.set(obj.material, b = []);
      b.push(obj);
    }
    for (let i = 0; i < obj.children.length; i++) visit(obj.children[i], excluded);
  };
  visit(root, false);
  for (const [material, list] of buckets) {
    if (list.length < 2) continue;
    const geos = [];
    for (let i = 0; i < list.length; i++) geos.push(_mergeStaticGeometry(list[i], inv, rel));
    const merged = mergeGeometries(geos, false);
    if (!merged) { for (let i = 0; i < geos.length; i++) geos[i].dispose(); continue; }
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = list.some((m) => m.castShadow);
    mesh.receiveShadow = list.some((m) => m.receiveShadow);
    merged.computeBoundingSphere();
    for (let i = 0; i < list.length; i++) if (list[i].parent) list[i].parent.remove(list[i]);
    root.add(mesh);
  }
}

// Fusiona todos los LineSegments estáticos compatibles del estadio (las dos
// redes de arco) en un solo draw con el mismo material equivalente.
function mergeStaticLines(root, exclude = null) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const skip = exclude && exclude.length ? new Set(exclude.filter(Boolean)) : null;
  const buckets = new Map();
  const visit = (obj, excluded) => {
    if (skip && skip.has(obj)) excluded = true;
    if (!excluded && obj.isLineSegments && obj.visible && !obj.userData.noMerge && obj.material &&
        !Array.isArray(obj.material) && obj.material.isLineBasicMaterial) {
      const m = obj.material;
      const key = `${m.color.getHex()}|${m.transparent ? 1 : 0}|${m.opacity}|${m.depthWrite ? 1 : 0}|${m.blending}|${m.toneMapped ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { mat: m, list: [] });
      b.list.push(obj);
    }
    for (let i = 0; i < obj.children.length; i++) visit(obj.children[i], excluded);
  };
  visit(root, false);
  const rel = new THREE.Matrix4();
  for (const b of buckets.values()) {
    if (b.list.length < 2) continue;
    const geos = [];
    for (const line of b.list) {
      const src = line.geometry;
      if (!src?.attributes?.position) continue;
      const g = new THREE.BufferGeometry();
      const pos = src.attributes.position;
      const n = pos.count;
      const pts = new Float32Array(n * 3);
      const v = new THREE.Vector3();
      line.updateWorldMatrix(true, false);
      rel.multiplyMatrices(inv, line.matrixWorld);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(rel);
        pts[i * 3] = v.x; pts[i * 3 + 1] = v.y; pts[i * 3 + 2] = v.z;
      }
      g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      geos.push(g);
    }
    const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    for (const g of geos) if (g !== merged) g.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mat = b.mat.clone();
    const line = new THREE.LineSegments(merged, mat);
    line.frustumCulled = false;
    line.userData.noMerge = true;
    for (const old of b.list) old.parent?.remove(old);
    root.add(line);
  }
}

// Fusiona mallas opacas sin textura (MeshBasic/MeshStandard) en pocos lotes
// con color por vértice, agrupadas por perfil de sombreado. Convierte decenas
// de materiales de color plano del estadio en 2-5 draw calls.
function mergeOpaqueVertexColor(root, exclude = null) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const skip = exclude && exclude.length ? new Set(exclude.filter(Boolean)) : null;
  const buckets = new Map();
  const visit = (obj, excluded) => {
    if (skip && skip.has(obj)) excluded = true;
    if (!excluded && obj.isMesh && !obj.isInstancedMesh && !obj.isSkinnedMesh && !Array.isArray(obj.material) &&
        obj.visible !== false && obj.material && !obj.userData.noMerge) {
      const m = obj.material;
      const geo = obj.geometry;
      if (geo?.attributes?.position && !(geo.morphAttributes && Object.keys(geo.morphAttributes).length)) {
        const base = {
          transparent: m.transparent, opacity: m.opacity, side: m.side ?? THREE.FrontSide,
          depthWrite: m.depthWrite, flatShading: !!m.flatShading,
        };
        let kind = null, key = null, params = null;
        if (m.isMeshBasicMaterial && !m.map && !m.transparent && m.opacity === 1 && m.colorWrite !== false &&
            m.depthWrite !== false && !m.vertexColors && m.alphaTest === 0 &&
            m.blending === THREE.NormalBlending && m.side === THREE.FrontSide &&
            !m.polygonOffset && m.toneMapped !== false) {
          kind = 'basic';
          key = `basic|${m.depthTest}|${m.fog}`;
          params = { side: m.side, depthWrite: m.depthWrite, depthTest: m.depthTest, fog: m.fog };
        } else if (m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.map &&
            !m.transparent && m.opacity === 1 && !m.vertexColors && m.alphaTest === 0 &&
            m.blending === THREE.NormalBlending && !m.polygonOffset) {
          if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.001 && m.depthWrite !== false) {
            // Materiales emisivos sin textura (luces/cajas brillantes): se
            // hornean al mismo lote basic con color por vértice brillante.
            if (m.side === THREE.FrontSide && m.depthWrite === true) {
              kind = 'basic';
              key = `basic|${m.depthTest}|${m.fog}`;
              params = { side: m.side, depthWrite: m.depthWrite, depthTest: m.depthTest, fog: m.fog };
            }
          } else {
            const r = Math.round((m.roughness ?? 0.82) * 2) / 2;
            const mt = Math.round((m.metalness ?? 0) * 2) / 2;
            const e = Math.round((m.envMapIntensity ?? 1) * 2) / 2;
            kind = 'std';
            key = `std|${r}|${mt}|${e}|${m.side}|${m.flatShading ? 1 : 0}`;
            params = { roughness: r, metalness: mt, envMapIntensity: e, side: m.side, flatShading: !!m.flatShading };
          }
        }
        if (kind) {
          let b = buckets.get(key);
          if (!b) buckets.set(key, b = { kind, params, cast: false, receive: false, list: [] });
          b.cast = b.cast || !!obj.castShadow;
          b.receive = b.receive || !!obj.receiveShadow;
          b.list.push(obj);
        }
      }
    }
    for (let i = 0; i < obj.children.length; i++) visit(obj.children[i], excluded);
  };
  visit(root, false);
  for (const b of buckets.values()) {
    if (b.list.length < 2) continue;
    const geos = [];
    for (const mesh of b.list) {
      const src = mesh.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      mesh.updateWorldMatrix(true, false);
      rel.multiplyMatrices(inv, mesh.matrixWorld);
      g.applyMatrix4(rel);
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      const srcMat = mesh.material;
      const c = srcMat.color || new THREE.Color(0xffffff);
      let cr = c.r, cg = c.g, cb = c.b;
      if (b.kind === 'basic' && srcMat.isMeshStandardMaterial && srcMat.emissive) {
        const ei = srcMat.emissiveIntensity ?? 1;
        cr = Math.min(2, cr * 0.55 + srcMat.emissive.r * ei * 0.65);
        cg = Math.min(2, cg * 0.55 + srcMat.emissive.g * ei * 0.65);
        cb = Math.min(2, cb * 0.55 + srcMat.emissive.b * ei * 0.65);
      }
      for (let i = 0; i < n; i++) {
        col[i * 3] = cr; col[i * 3 + 1] = cg; col[i * 3 + 2] = cb;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.morphAttributes = {};
      geos.push(g);
    }
    const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (!merged) { for (const g of geos) g.dispose(); continue; }
    for (const g of geos) if (g !== merged) g.dispose();
    merged.computeBoundingSphere();
    const mat = b.kind === 'basic'
      ? new THREE.MeshBasicMaterial({ vertexColors: true, ...b.params })
      : new THREE.MeshStandardMaterial({ vertexColors: true, ...b.params });
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mesh.userData.noMerge = true;
    mesh.frustumCulled = false;
    for (const old of b.list) old.parent?.remove(old);
    root.add(mesh);
  }
}

export function makeArena(scene, renderer, sky = null, opts = {}) {
  const lowPower = !!opts.lowPower;
  const root = new THREE.Group();
  root.name = 'arenaRoot';
  scene.add(root);
  let current = null;
  let venueId = null;

  function disposeGroup(group) {
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
      for (const m of mats) {
        if (!m || m.userData?.cachedMat) continue;
        for (const key of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'bumpMap']) {
          const tex = m[key];
          if (tex && tex !== _glowTex) tex.dispose?.();
        }
        m.dispose?.();
      }
    });
  }

  function build(id) {
    const arena = new THREE.Group();
    arena.name = `venue-${id}`;
    root.add(arena);
    const venue = getVenue(id);

    // piso exterior
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 70),
      new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.98 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    ground.userData.noMerge = true;
    arena.add(ground);

    // cancha con el estilo del lugar
    const courtTex = makeVenueCourtTexture(id);
    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(COURT.halfL * 2, COURT.halfW * 2),
      new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.88, metalness: 0.02 })
    );
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0;
    court.receiveShadow = true;
    court.userData.noMerge = true;
    arena.add(court);

    // marco de la cancha (cordón)
    const curbMat = mat(0x5a5f69, { roughness: 0.9 });
    for (const sz of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(COURT.halfL * 2 + 0.6, 0.12, 0.2), curbMat);
      curb.position.set(0, 0.06, sz * (COURT.halfW + 0.1));
      arena.add(curb);
    }
    for (const sx of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, COURT.halfW * 2 + 0.6), curbMat);
      curb.position.set(sx * (COURT.halfL + 0.1), 0.06, 0);
      arena.add(curb);
    }

    // muros de los extremos con el mural del lugar (material y textura
    // compartidos para fusionar ambos muros y ahorrar una textura)
    const wallTex = makeVenueWallTexture(id);
    wallTex.needsUpdate = true;
    const wallBoxMat = new THREE.MeshStandardMaterial({ color: 0x4a4e57, roughness: 0.95 });
    const wallMuralMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
    for (const sx of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 27), wallBoxMat);
      wall.position.set(sx * COURT.wallX, 2.6, 0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      arena.add(wall);
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(26.6, 5.1), wallMuralMat);
      mural.position.set(sx * (COURT.wallX - 0.27), 2.55, 0);
      mural.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      arena.add(mural);
    }

    // rejas laterales
    const chainTex = makeChainTexture();
    const chainMat = new THREE.MeshStandardMaterial({
      map: chainTex, transparent: true, alphaTest: 0.18, opacity: 0.48,
      side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4, depthWrite: false,
    });
    const fences = {};
    for (const sz of [-1, 1]) {
      const fenceGroup = new THREE.Group();
      const fence = new THREE.Mesh(new THREE.PlaneGeometry(38, 3.7), chainMat);
      fence.position.set(0, 1.85, sz * COURT.wallZ);
      fenceGroup.add(fence);
      const railMat = mat(0x39404b, { metalness: 0.6, roughness: 0.4 });
      const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 38, 8), railMat);
      topRail.rotation.z = Math.PI / 2;
      topRail.position.set(0, 3.72, sz * COURT.wallZ);
      fenceGroup.add(topRail);
      for (let x = -18; x <= 18; x += 6) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.9, 7), railMat);
        post.position.set(x, 1.95, sz * COURT.wallZ);
        post.castShadow = false;
        fenceGroup.add(post);
      }
      // Fusionar postes y travesaño de cada reja (se ocultan/muestran por grupo).
      mergeStaticMeshes(fenceGroup);
      arena.add(fenceGroup);
      fences[sz > 0 ? 'south' : 'north'] = fenceGroup;
    }

    // banderas / carteles callejeros del lugar en la reja del fondo
    const { banners, extras } = venueBanners(id);
    banners.forEach(([text, fg, bg], i) => {
      const tex = canvasTexture(512, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = fg;
        ctx.lineWidth = 7;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = fg;
        const size = Math.min(62, Math.floor(900 / Math.max(5, text.length)));
        ctx.font = `900 ${size}px Impact, Arial Black, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, w / 2, h / 2 + 3);
      });
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 0.78),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
      );
      banner.position.set(-10.2 + i * 6.8, 2.55, -COURT.wallZ + 0.10);
      arena.add(banner);
    });

    // fila de patrocinadores arriba de la reja del fondo
    const sponsorColors = ['#ffd23f', '#ff8a9b', '#ff5b8d', '#9bff5a', '#ffb347'];
    SPONSORS.forEach((sponsor, i) => {
      const fg = sponsorColors[i % sponsorColors.length];
      const tex = canvasTexture(512, 96, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#07101a';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = fg;
        ctx.lineWidth = 5;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = fg;
        const size = Math.min(48, Math.floor(780 / Math.max(5, sponsor.name.length)));
        ctx.font = `900 ${size}px Impact, Arial Black, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sponsor.name, w / 2, h / 2 + 2);
      });
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 0.55),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
      );
      board.position.set(-13.2 + i * 6.6, 3.36, -COURT.wallZ + 0.11);
      arena.add(board);
    });

    // segunda fila de letreros propios del lugar
    const extraSpots = [
      [-7.2, 1.82, 2.2, 0.65],
      [0, 1.82, 3.0, 0.65],
      [7.4, 1.82, 4.7, 0.68],
      [-13.2, 1.82, 3.5, 0.62],
      [13.4, 1.82, 5.7, 0.62],
      [-14.0, 2.45, 4.6, 0.52],
      [14.0, 2.45, 3.2, 0.52],
    ];
    extras.forEach(([text, fg, bg], i) => {
      const [x, y, pw, ph] = extraSpots[i % extraSpots.length];
      const tex = canvasTexture(512, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = fg;
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = fg;
        const size = Math.min(58, Math.floor(900 / Math.max(5, text.length)));
        ctx.font = `900 ${size}px Impact, Arial Black, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, w / 2, h / 2 + 3);
      });
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(pw, ph),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
      );
      banner.position.set(x, y, -COURT.wallZ + 0.10);
      arena.add(banner);
    });

    // fondo temático del lugar (edificios, montañas, casas, río, finca...)
    buildVenueDecor(arena, id);

    // arcos
    const goals = [makeGoal(arena, 0), makeGoal(arena, 1)];
    // Cintas de ambos arcos: una sola malla con color por vértice (1 draw).
    const tapeMerged = (() => {
      const parts = [], ranges = [];
      let offset = 0;
      for (let side = 0; side < 2; side++) {
        const tape = goals[side].userData?.tapeMeshes?.[0];
        if (!tape) continue;
        tape.updateMatrix();
        const src = tape.geometry;
        const g = src.index ? src.toNonIndexed() : src.clone();
        g.applyMatrix4(tape.matrix);
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        if (!g.attributes.normal) g.computeVertexNormals();
        const n = g.attributes.position.count;
        const col = new Float32Array(n * 3);
        const color = new THREE.Color(TEAMS[side].accent);
        for (let i = 0; i < n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        parts.push(g);
        ranges.push({ side, start: offset, count: n });
        offset += n;
        tape.parent?.remove(tape);
        goals[side].userData.tapeMeshes = [];
      }
      const merged = parts.length ? mergeGeometries(parts, false) : null;
      for (const g of parts) g.dispose();
      if (!merged) return null;
      const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
      mesh.userData.noMerge = true;
      arena.add(mesh);
      return { mesh, ranges };
    })();

    // tablones bajos a los costados de cada arco (la cancha está cerrada)
    const boardMat = mat(0x2b303a, { roughness: 0.85 });
    const boardLen = COURT.halfW - COURT.goalW;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 1.35, boardLen - 0.1),
          boardMat
        );
        board.position.set(sx * COURT.halfL, 0.675, sz * (COURT.goalW + boardLen / 2));
        board.castShadow = true;
        board.receiveShadow = true;
        arena.add(board);
        const tape = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.09, boardLen - 0.1),
          mat(sx === 1 ? TEAMS[1].accent : TEAMS[0].accent, { roughness: 0.6 })
        );
        tape.position.set(sx * COURT.halfL, 1.34, sz * (COURT.goalW + boardLen / 2));
        arena.add(tape);
      }
    }

    // tribuna
    const crowd = makeCrowd(arena, lowPower);
    // gradas simples
    for (const sz of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(40, 0.4 + row * 0.28, 1.1),
          mat(0x2b2f38, { roughness: 0.95 })
        );
        step.position.set(0, 0.2 + row * 0.14, sz * (13.2 + row * 1.15));
        step.receiveShadow = true;
        arena.add(step);
      }
    }

    // cartel TOLO con el nombre del lugar
    const signTex = canvasTexture(1024, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const title = 'TOLO CALLEJERO';
      const baseSize = 150;
      ctx.font = `900 ${baseSize}px Impact, Arial Black, sans-serif`;
      const measured = ctx.measureText(title).width;
      const fitSize = measured > 930 ? Math.floor(baseSize * 930 / measured) : baseSize;
      ctx.font = `900 ${fitSize}px Impact, Arial Black, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#0a0d14';
      ctx.strokeText(title, w / 2, 104);
      const g = ctx.createLinearGradient(0, 40, 0, 180);
      g.addColorStop(0, '#fff3b0');
      g.addColorStop(0.5, '#ffd23f');
      g.addColorStop(1, '#ff7a3d');
      ctx.fillStyle = g;
      ctx.fillText(title, w / 2, 104);
      ctx.font = '900 34px Impact, Arial Black, sans-serif';
      ctx.fillStyle = '#38e8ff';
      ctx.fillText(`3D  ·  ${venue.full}  ·  DEVPAUL`, w / 2, 205);
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.9),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false })
    );
    sign.position.set(0, 9.2, -COURT.wallZ - 1.1);
    arena.add(sign);

    // luces
    const hemi = new THREE.HemisphereLight(0x7f95ff, 0x3a2a22, 1.12);
    arena.add(hemi);
    const ambient = new THREE.AmbientLight(0x5a6a88, 0.35);
    arena.add(ambient);
    const dir = new THREE.DirectionalLight(0xd6e4ff, 2.7);
    dir.position.set(9, 20, 10);  dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -26;
    dir.shadow.camera.right = 26;
    dir.shadow.camera.top = 22;
    dir.shadow.camera.bottom = -22;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 60;
    dir.shadow.bias = -0.0006;
    dir.shadow.normalBias = 0.025;
    arena.add(dir);

    // En móvil usamos solo 3 luces (hemisphere + ambient + directional):
    // menos cálculos por píxel y menos calor.
    const fill = lowPower ? null : new THREE.DirectionalLight(0x8fb4ff, 0.88);
    if (fill) {
      fill.position.set(-8, 9, 20);
      arena.add(fill);
    }

    const rim = lowPower ? null : new THREE.DirectionalLight(0x9cc0ff, 0.85);
    if (rim) {
      rim.position.set(-10, 11, -19);
      arena.add(rim);
    }

    const warmA = lowPower ? null : new THREE.PointLight(0xffb46b, 95, 34, 2);
    if (warmA) {
      warmA.position.set(-12, 8.5, 8);
      arena.add(warmA);
    }
    const warmB = lowPower ? null : new THREE.PointLight(0x8fb4ff, 80, 34, 2);
    if (warmB) {
      warmB.position.set(12, 8.5, -7);
      arena.add(warmB);
    }
    const redLight = lowPower ? null : new THREE.PointLight(0xff3b3b, 18, 14, 2);
    if (redLight) {
      redLight.position.set(-COURT.halfL - 0.8, 2.2, 0);
      arena.add(redLight);
    }
    const blueLight = lowPower ? null : new THREE.PointLight(0x3b8bff, 18, 14, 2);
    if (blueLight) {
      blueLight.position.set(COURT.halfL + 0.8, 2.2, 0);
      arena.add(blueLight);
    }

    // Polvo flotante + 4 halos de torres de luz en un solo Points (aKind:
    // 0 polvo animado por vertex shader, 1 halo aditivo fijo).
    const dustPositions = [];
    for (let i = 0; i < 160; i++) {
      dustPositions.push(rand(-22, 22), rand(0.5, 8), rand(-14, 14));
    }
    const lampGlowPos = [];
    makeProps(arena, lowPower, lampGlowPos);
    const dustCount = 160;
    const lampCount = lampGlowPos.length / 3;
    const fxTotal = dustCount + lampCount;
    const fxPos = new Float32Array(fxTotal * 3);
    const fxCol = new Float32Array(fxTotal * 4);
    const fxSize = new Float32Array(fxTotal);
    const fxKind = new Float32Array(fxTotal);
    const dustCol = new THREE.Color(0xffe9c9);
    const lampCol = new THREE.Color(0xffe9a8);
    for (let i = 0; i < dustCount; i++) {
      fxPos[i * 3] = dustPositions[i * 3];
      fxPos[i * 3 + 1] = dustPositions[i * 3 + 1];
      fxPos[i * 3 + 2] = dustPositions[i * 3 + 2];
      fxCol[i * 4] = dustCol.r; fxCol[i * 4 + 1] = dustCol.g; fxCol[i * 4 + 2] = dustCol.b; fxCol[i * 4 + 3] = 1;
      fxSize[i] = 0.045;
      fxKind[i] = 0;
    }
    for (let i = 0; i < lampCount; i++) {
      const k = dustCount + i;
      fxPos[k * 3] = lampGlowPos[i * 3];
      fxPos[k * 3 + 1] = lampGlowPos[i * 3 + 1];
      fxPos[k * 3 + 2] = lampGlowPos[i * 3 + 2];
      fxCol[k * 4] = lampCol.r; fxCol[k * 4 + 1] = lampCol.g; fxCol[k * 4 + 2] = lampCol.b; fxCol[k * 4 + 3] = 1;
      fxSize[k] = 2.6;
      fxKind[k] = 1;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(fxCol, 4));
    dustGeo.setAttribute('aPointSize', new THREE.BufferAttribute(fxSize, 1));
    dustGeo.setAttribute('aKind', new THREE.BufferAttribute(fxKind, 1));
    const dustTimeUniform = { value: 0 };
    const dustOpacityUniform = { value: 0.35 };
    const lampOpacityUniform = { value: 0.30 };
    const dustMat = new THREE.PointsMaterial({
      map: glowTexture(), color: 0xffffff, size: 1, transparent: true, opacity: 1,
      depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, sizeAttenuation: true,
    });
    dustMat.onBeforeCompile = (shader) => {
      shader.uniforms.uDustTime = dustTimeUniform;
      shader.uniforms.uDustOpacity = dustOpacityUniform;
      shader.uniforms.uLampOpacity = lampOpacityUniform;
      shader.vertexShader = 'attribute float aPointSize;\nattribute float aKind;\nvarying float vKind;\nuniform float uDustTime;\n' +
        shader.vertexShader
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            if ( aKind < 0.5 ) {
              float angD = uDustTime * 0.01;
              float cD = cos( angD ), sD = sin( angD );
              transformed.xz = vec2( cD * transformed.x + sD * transformed.z, -sD * transformed.x + cD * transformed.z );
              transformed.y += sin( uDustTime * 0.2 ) * 0.15;
            }
            vKind = aKind;`)
          .replace('gl_PointSize = size;', 'gl_PointSize = size * aPointSize;');
      shader.fragmentShader = 'uniform float uDustOpacity;\nuniform float uLampOpacity;\nvarying float vKind;\n' +
        shader.fragmentShader.replace(
          '#include <map_particle_fragment>',
          `vec4 fxTex = texture2D( map, gl_PointCoord );
           diffuseColor *= fxTex;
           diffuseColor.a *= ( vKind > 0.5 ) ? uLampOpacity : uDustOpacity;`
        );
    };
    dustMat.customProgramCacheKey = () => 'toloArenaDustLamps';
    dustMat.userData.dustOpacityUniform = dustOpacityUniform;
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    arena.add(dust);

    // marcador 3D
    const scoreTex = makeScoreTexture();
    const scoreCanvas = scoreTex.image;
    const scoreTex2 = new THREE.CanvasTexture(scoreCanvas);
    scoreTex2.colorSpace = THREE.SRGBColorSpace;
    const scoreMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 2.7),
      new THREE.MeshBasicMaterial({ map: scoreTex2 })
    );
    scoreMesh.position.set(0, 6.1, -COURT.wallZ - 0.7);
    scoreMesh.userData.noAtlas = true;
    scoreMesh.userData.noMerge = true;
    arena.add(scoreMesh);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(9.7, 3.1, 0.18),
      mat(0x0b0f18, { roughness: 0.6, metalness: 0.3 })
    );
    frame.position.set(0, 6.1, -COURT.wallZ - 0.85);
    arena.add(frame);

    let lastScoreKey = '';
    function updateScore(scoreA, scoreB, time, state) {
      const key = `${scoreA}|${scoreB}|${time}|${state}|${TEAMS[0].short}|${TEAMS[1].short}`;
      if (key === lastScoreKey) return;
      lastScoreKey = key;
      const ctx = scoreCanvas.getContext('2d');
      const w = scoreCanvas.width, h = scoreCanvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0b0f1a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#24344f';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 50px Impact, Arial Black, sans-serif';
      ctx.fillStyle = TEAMS[0].css;
      ctx.fillText(TEAMS[0].short, w * 0.24, 62);
      ctx.fillStyle = TEAMS[1].css;
      ctx.fillText(TEAMS[1].short, w * 0.76, 62);
      ctx.font = '900 130px Arial Black, Arial, sans-serif';
      ctx.fillStyle = '#f4f7ff';
      ctx.fillText(`${scoreA}`, w * 0.32, 160);
      ctx.fillStyle = '#7d8798';
      ctx.fillText('-', w * 0.5, 160);
      ctx.fillStyle = '#f4f7ff';
      ctx.fillText(`${scoreB}`, w * 0.68, 160);
      ctx.font = '900 62px "Courier New", monospace';
      ctx.fillStyle = state === 'sudden' ? '#ffd23f' : '#9bff5a';
      ctx.fillText(state === 'sudden' ? 'MUERTE SÚBITA' : time, w * 0.5, 248);
      scoreTex2.needsUpdate = true;
    }

    let dustT = 0;
    let crowdAcc = 0;
    let crowdWasExcited = false;
    function update(dt, excitement, cameraZ = 0) {
      dustT += dt;
      dustTimeUniform.value = dustT;
      if (fences.south) fences.south.visible = cameraZ <= COURT.wallZ - 0.2;
      if (fences.north) fences.north.visible = cameraZ >= -COURT.wallZ + 0.2;
      // La hinchada se anima a 30 Hz máx (24 Hz en móvil). En móvil, si está
      // tranquila, se congela: cero CPU/GPU de hinchada hasta que pasa algo.
      if (excitement > 0.05) {
        crowdWasExcited = true;
        crowdAcc += dt;
        const excitedEvery = lowPower ? 1 / 24 : 1 / 30;
        if (crowdAcc >= excitedEvery) {
          crowd.update(crowdAcc, excitement);
          crowdAcc = 0;
        }
      } else if (lowPower) {
        if (crowdWasExcited) {
          crowdWasExcited = false;
          crowdAcc = 0;
          crowd.update(1 / 60, 0);
        }
      } else {
        // En calma alcanza con 20 Hz para el balanceo de la hinchada.
        crowdAcc += dt;
        if (crowdAcc >= 1 / 20) {
          crowd.update(crowdAcc, 0);
          crowdAcc = 0;
        }
      }
    }

    function updateTeamColors() {
      if (!tapeMerged?.mesh) return;
      const attr = tapeMerged.mesh.geometry.attributes.color;
      if (!attr) return;
      for (const r of tapeMerged.ranges) {
        const c = new THREE.Color(TEAMS[r.side].accent);
        for (let i = r.start; i < r.start + r.count; i++) attr.setXYZ(i, c.r, c.g, c.b);
      }
      attr.needsUpdate = true;
    }

    // Atlas de fachadas/carteles repetidos y luego fusión por material
    // (sin tocar rejas dinámicas).
    atlasArenaTextures(arena);
    mergeStaticMeshes(arena);
    mergeOpaqueVertexColor(arena);
    mergeStaticLines(arena);
    // Transparentes a doble cara: un solo pase (ahorra el pase de caras traseras).
    arena.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || !o.material) return;
      const m = o.material;
      if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true;
    });

    // Optimización: casi todo el estadio es estático; congelamos sus matrices
    // para no recalcularlas en cada frame (solo el polvo se mueve).
    arena.traverse((o) => {
      if (o === dust) return;
      if (o.matrixAutoUpdate) {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
      }
    });

    return {
      group: arena, update, updateScore, updateTeamColors, crowd, dir, hemi, ambient, fill, rim,
      warmA, warmB, redLight, blueLight, scoreMesh, court, ground, dust,
    };
  }

  function setVenue(id) {
    const next = VENUES.some((v) => v.id === id) ? id : VENUES[0].id;
    if (next === venueId && current) return false;
    if (current) {
      root.remove(current.group);
      disposeGroup(current.group);
      current = null;
    }
    current = build(next);
    venueId = next;
    if (sky?.city) sky.city.visible = next === 'mercayork';
    return true;
  }

  const api = {
    scene, renderer, setVenue,
    get venue() { return venueId; },
    get group() { return current?.group; },
    get crowd() { return current?.crowd; },
    get dir() { return current?.dir; },
    get hemi() { return current?.hemi; },
    get ambient() { return current?.ambient; },
    get fill() { return current?.fill; },
    get rim() { return current?.rim; },
    get warmA() { return current?.warmA; },
    get warmB() { return current?.warmB; },
    get redLight() { return current?.redLight; },
    get blueLight() { return current?.blueLight; },
    get scoreMesh() { return current?.scoreMesh; },
    get court() { return current?.court; },
    get ground() { return current?.ground; },
    get dust() { return current?.dust; },
    update(...args) { current?.update(...args); },
    updateScore(...args) { current?.updateScore(...args); },
    updateTeamColors() { current?.updateTeamColors(); },
  };

  setVenue('mercayork');
  return api;
}

// ============================================================
//  Clima: noche, atardecer y lluvia (con respaldo visual)
// ============================================================
const WEATHER_PRESETS = {
  noche: {
    top: 0x05060f, mid: 0x161a33, hor: 0x3a2338,
    bg: 0x070a13, fog: 0x0a0e18, fogNear: 48, fogFar: 110,
    stars: 0.75, moon: 1, exposure: 1.28,
    hemiSky: 0x7f95ff, hemiGround: 0x3a2a22, hemiInt: 1.12,
    ambient: 0x5a6a88, ambientInt: 0.35,
    dir: 0xd6e4ff, dirInt: 2.7,
    fill: 0x8fb4ff, fillInt: 0.88,
    rim: 0x9cc0ff, rimInt: 0.85,
    warmA: 0xffb46b, warmAInt: 95, warmB: 0x8fb4ff, warmBInt: 80,
    courtColor: 0xffffff, courtRough: 0.88, courtMetal: 0.02,
    groundColor: 0x23262d, groundRough: 0.98,
    dust: 0.35, rain: false,
  },
  atardecer: {
    top: 0x24164f, mid: 0x9e3f66, hor: 0xffa25a,
    bg: 0x2a1730, fog: 0x7c3c55, fogNear: 56, fogFar: 120,
    stars: 0.12, moon: 0, exposure: 1.36,
    hemiSky: 0xffb27d, hemiGround: 0x4a2a22, hemiInt: 1.15,
    ambient: 0x8a5a6a, ambientInt: 0.32,
    dir: 0xffd0a0, dirInt: 2.75,
    fill: 0xff9a7a, fillInt: 0.72,
    rim: 0xc78bff, rimInt: 0.78,
    warmA: 0xff9a52, warmAInt: 110, warmB: 0xff7a9c, warmBInt: 70,
    courtColor: 0xffe1c2, courtRough: 0.8, courtMetal: 0.06,
    groundColor: 0x2e2528, groundRough: 0.92,
    dust: 0.5, rain: false,
  },
  lluvia: {
    top: 0x141b2a, mid: 0x303d55, hor: 0x66758d,
    bg: 0x141b28, fog: 0x3c485e, fogNear: 30, fogFar: 86,
    stars: 0, moon: 0.12, exposure: 1.12,
    hemiSky: 0x9fb7d8, hemiGround: 0x2a2d36, hemiInt: 1.02,
    ambient: 0x506078, ambientInt: 0.42,
    dir: 0xb9cbe8, dirInt: 1.85,
    fill: 0x7f9ec4, fillInt: 0.62,
    rim: 0x8098bd, rimInt: 0.55,
    warmA: 0xffb46b, warmAInt: 70, warmB: 0x8fb4ff, warmBInt: 60,
    courtColor: 0xaeb9ca, courtRough: 0.34, courtMetal: 0.34,
    groundColor: 0x1a1e26, groundRough: 0.42,
    dust: 0.12, rain: true,
  },
};

export function makeWeather(scene, sky, arena, renderer, opts = {}) {
  const lowPower = !!opts.lowPower;
  const skyMat = sky?.skyMat;
  const PRESETS = WEATHER_PRESETS;
  const rainCount = lowPower ? 240 : 520;
  const rainPos = new Float32Array(rainCount * 6);
  const drops = [];
  for (let i = 0; i < rainCount; i++) {
    drops.push({
      x: rand(-26, 26), y: rand(0, 18), z: rand(-18, 18),
      len: rand(0.45, 0.95), speed: rand(17, 26),
    });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xaecbff, transparent: true, opacity: 0.34, depthWrite: false,
  });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  let current = 'noche';
  let presetNow = PRESETS.noche;
  let flashVal = 0;
  const baseBg = new THREE.Color(0x070a13);
  const flashWhite = new THREE.Color(0xdff4ff);
  const flashBg = new THREE.Color(0x070a13);
  const baseHor = new THREE.Color(0x3a2338);

  function applyFlash() {
    const p = presetNow || PRESETS.noche;
    const k = clamp(flashVal, 0, 1.4);
    if (renderer) renderer.toneMappingExposure = (p.exposure || 1.2) + k * 1.15;
    if (arena) {
      if (arena.hemi) arena.hemi.intensity = p.hemiInt * (1 + k * 1.8);
      if (arena.dir) arena.dir.intensity = p.dirInt * (1 + k * 2.6);
      if (arena.ambient) arena.ambient.intensity = p.ambientInt * (1 + k * 2.2);
    }
    if (scene.background && scene.background.isColor) {
      flashBg.copy(baseBg).lerp(flashWhite, Math.min(0.72, k * 0.85));
      scene.background.copy(flashBg);
    }
    if (skyMat) {
      skyMat.uniforms.hor.value.copy(baseHor).lerp(flashWhite, Math.min(0.65, k * 0.75));
    }
  }

  function writeDrop(i, d) {
    const o = i * 6;
    rainPos[o] = d.x; rainPos[o + 1] = d.y; rainPos[o + 2] = d.z;
    rainPos[o + 3] = d.x + 0.16; rainPos[o + 4] = d.y + d.len; rainPos[o + 5] = d.z + 0.04;
  }
  function resetDrop(d, high = false) {
    d.x = rand(-26, 26);
    d.z = rand(-18, 18);
    d.y = high ? rand(10, 20) : rand(-2, 18);
  }
  for (let i = 0; i < rainCount; i++) writeDrop(i, drops[i]);
  rainGeo.attributes.position.needsUpdate = true;

  function set(mode) {
    const p = PRESETS[mode] || PRESETS.noche;
    current = PRESETS[mode] ? mode : 'noche';
    presetNow = p;
    flashVal = 0;
    baseBg.setHex(p.bg);
    baseHor.setHex(p.hor);
    if (skyMat) {
      skyMat.uniforms.top.value.setHex(p.top);
      skyMat.uniforms.mid.value.setHex(p.mid);
      skyMat.uniforms.hor.value.setHex(p.hor);
    }
    if (sky?.setLook) sky.setLook(p.stars, p.moon);
    scene.background.setHex(p.bg);
    if (scene.fog) {
      scene.fog.color.setHex(p.fog);
      scene.fog.near = p.fogNear;
      scene.fog.far = p.fogFar;
    }
    if (renderer) renderer.toneMappingExposure = p.exposure;
    if (arena) {
      const setLight = (light, hex, intensity) => {
        if (!light) return;
        if (hex !== undefined && hex !== null) light.color.setHex(hex);
        if (intensity !== undefined) light.intensity = intensity;
      };
      setLight(arena.hemi, p.hemiSky, p.hemiInt);
      if (arena.hemi) arena.hemi.groundColor.setHex(p.hemiGround);
      setLight(arena.ambient, p.ambient, p.ambientInt);
      setLight(arena.dir, p.dir, p.dirInt);
      setLight(arena.fill, p.fill, p.fillInt);
      setLight(arena.rim, p.rim, p.rimInt);
      setLight(arena.warmA, p.warmA, p.warmAInt);
      setLight(arena.warmB, p.warmB, p.warmBInt);
      if (arena.court?.material) {
        arena.court.material.color.setHex(p.courtColor);
        arena.court.material.roughness = p.courtRough;
        arena.court.material.metalness = p.courtMetal;
      }
      if (arena.ground?.material) {
        arena.ground.material.color.setHex(p.groundColor);
        arena.ground.material.roughness = p.groundRough;
      }
      if (arena.dust?.material) {
        if (arena.dust.material.userData) arena.dust.material.userData.dustOpacityUniform.value = p.dust;
      }
    }
    rain.visible = !!p.rain;
    rainMat.opacity = current === 'lluvia' ? 0.34 : 0;
  }

  function flash(strength = 1) {
    if (current !== 'lluvia') return;
    flashVal = Math.max(flashVal, Math.min(1.4, strength));
    applyFlash();
  }

  function update(dt) {
    const d = Math.min(dt, 0.05);
    if (flashVal > 0) {
      flashVal = Math.max(0, flashVal - d * 4.6);
      applyFlash();
    }
    if (!rain.visible) return;
    for (let i = 0; i < rainCount; i++) {
      const drop = drops[i];
      drop.y -= drop.speed * d;
      drop.x -= 2.4 * d;
      if (drop.y < -1.2) resetDrop(drop, true);
      const o = i * 6;
      const x = drop.x, y = drop.y, z = drop.z;
      rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z;
      rainPos[o + 3] = x + 0.16; rainPos[o + 4] = y + drop.len; rainPos[o + 5] = z + 0.04;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  set('noche');
  return { set, update, flash, get mode() { return current; } };
}
