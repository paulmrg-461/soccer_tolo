// ============================================================
//  Lugares / estadios de barrio: MercaYork, PopaYork, Caucanistan,
//  Guatarilla, Tuquerres, Pichinguillo y El Chochal.
// ============================================================
import * as THREE from 'three';
import { COURT, VENUES } from './const.js';
import { canvasTexture } from './models.js';
import { rand, seeded, TAU, clamp } from './utils.js';

const FONT = 'Impact, Arial Black, sans-serif';

const THEMES = {
  mercayork: {
    court: {
      base: '#363d49', patchA: [32, 36, 44], patchB: [55, 62, 75], grain: [40, 70],
      line: 'rgba(240,244,248,0.86)', accent: '#ffd23f',
      graffiti: [
        ['MERCA YORK', 130, 150, 104, -0.16, '#ffd23f'],
        ['BIG APPLE', 600, 760, 84, 0.08, '#38e8ff'],
        ['DELI 24H', 940, 130, 72, -0.05, '#ff4b8a'],
        ['TAXI', 130, 800, 92, 0.12, '#ffd23f'],
        ['NO HAY FALTAS', 800, 540, 54, -0.1, '#c08bff'],
        ['SML', 640, 180, 112, 0.05, '#ff4b8a'],
        ['SUBWAY', 430, 340, 62, -0.04, '#9bff5a'],
        ['SE VALE TODO', 900, 430, 54, 0.03, '#38e8ff'],
        ['DEVPAUL', 1010, 720, 58, -0.04, '#ffd23f'],
      ],
    },
    wall: {
      bg1: '#5a2d26', bg2: '#371b18', style: 'brick',
      title: 'MERCA YORK', color: '#ffd23f', stroke: '#1a1200',
      sub: 'LA CAPITAL DEL REBUSQUE', sub2: 'DELI 24H · TAXI · SUBWAY · SML',
    },
    banners: [
      ['MERCA YORK', '#ffd23f', '#1a1200'],
      ['DELI 24H', '#38e8ff', '#00161a'],
      ['TAXI', '#ffd23f', '#07101a'],
      ['BIG APPLE', '#ff4b8a', '#16040b'],
    ],
    extras: [
      ['SUBWAY', '#9bff5a', '#071600'], ['SML', '#38e8ff', '#00161a'],
      ['SE VALE TODO', '#ffd23f', '#1a1200'], ['NO HAY FALTAS', '#ff4b8a', '#16040b'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#38e8ff', '#00161a'],
      ['TOLO CALLEJERO', '#ffd23f', '#1a1200'],
    ],
  },
  popayork: {
    court: {
      base: '#645f57', patchA: [88, 80, 68], patchB: [120, 108, 90], grain: [120, 170],
      line: 'rgba(255,252,242,0.9)', accent: '#e0662f',
      graffiti: [
        ['POPA YORK', 150, 160, 98, -0.14, '#ffd9a0'],
        ['PAN DE BONO', 520, 760, 82, 0.07, '#ff7a3d'],
        ['CLARO QUE SI', 900, 130, 72, -0.04, '#38e8ff'],
        ['LA CIUDAD BLANCA', 90, 800, 60, 0.1, '#fff2c9'],
        ['SABOR PAISA', 790, 540, 62, -0.09, '#ffd23f'],
        ['TOLO', 630, 180, 118, 0.05, '#ff9f6b'],
        ['EMPANADA', 380, 340, 66, -0.04, '#9bff5a'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#ffd9a0'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#ffd23f'],
      ],
    },
    wall: {
      bg1: '#e8e2d4', bg2: '#c8bfa8', style: 'adobe',
      title: 'POPA YORK', color: '#c84f24', stroke: '#fff7e6',
      sub: 'LA CIUDAD BLANCA DEL PAN DE BONO', sub2: 'ARQUERÍA · SOL · CAFÉ · FUTBOL',
    },
    banners: [
      ['POPA YORK', '#c84f24', '#fff2df'],
      ['PAN DE BONO', '#ffd23f', '#3b1a0a'],
      ['CLARO QUE SI', '#38e8ff', '#00161a'],
      ['LA CIUDAD BLANCA', '#fff2c9', '#5a2a18'],
    ],
    extras: [
      ['SABOR PAISA', '#ff7a3d', '#2b1206'], ['CAFÉ DE ALTURA', '#9bff5a', '#071600'],
      ['SE VALE TODO', '#ffd23f', '#1a1200'], ['NO HAY FALTAS', '#ff4b8a', '#16040b'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#38e8ff', '#00161a'],
      ['TOLO CALLEJERO', '#ffd23f', '#1a1200'],
    ],
  },
  caucanistan: {
    court: {
      base: '#454e42', patchA: [46, 62, 48], patchB: [80, 92, 70], grain: [65, 105],
      line: 'rgba(242,247,234,0.88)', accent: '#9bff5a',
      graffiti: [
        ['CAUCANISTAN', 110, 170, 98, -0.13, '#9bff5a'],
        ['TIERRA DEL CAUCA', 510, 760, 70, 0.07, '#ffd23f'],
        ['MONTAÑA', 930, 140, 82, -0.05, '#38e8ff'],
        ['AGUARDIENTE', 100, 800, 66, 0.1, '#ff8a3d'],
        ['CORAZON DEL CAUCA', 760, 540, 48, -0.08, '#c08bff'],
        ['TOLO', 650, 180, 118, 0.05, '#ffd23f'],
        ['EL PARAISO', 400, 340, 58, -0.04, '#9bff5a'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#38e8ff'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#ffd23f'],
      ],
    },
    wall: {
      bg1: '#315b4c', bg2: '#1b342e', style: 'andean',
      title: 'CAUCANISTAN', color: '#ffe14a', stroke: '#0b1f18',
      sub: 'TIERRA DE MONTAÑA Y AGUARDIENTE', sub2: 'EL CORAZÓN DEL CAUCA · SE VALE TODO',
    },
    banners: [
      ['CAUCANISTAN', '#ffe14a', '#0b1f18'],
      ['TIERRA DEL CAUCA', '#9bff5a', '#071600'],
      ['MONTAÑA', '#38e8ff', '#00161a'],
      ['EL PARAISO', '#ff8a3d', '#2b1206'],
    ],
    extras: [
      ['CAFÉ', '#ffd23f', '#1a1200'], ['SILVIO?', '#ff4b8a', '#16040b'],
      ['SE VALE TODO', '#9bff5a', '#071600'], ['NO HAY FALTAS', '#38e8ff', '#00161a'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#ffd23f', '#1a1200'],
      ['TOLO CALLEJERO', '#9bff5a', '#071600'],
    ],
  },
  guatarilla: {
    court: {
      base: '#575047', patchA: [62, 52, 38], patchB: [102, 88, 64], grain: [95, 140],
      line: 'rgba(255,248,232,0.9)', accent: '#ffd23f',
      graffiti: [
        ['GUATARILLA', 120, 160, 102, -0.15, '#ffd23f'],
        ['FIESTAS DE MI PUEBLO', 440, 760, 60, 0.06, '#ff4b8a'],
        ['MI PUEBLO', 930, 140, 84, -0.04, '#38e8ff'],
        ['LA GENTE BUENA', 100, 800, 58, 0.1, '#9bff5a'],
        ['TOLO', 650, 180, 118, 0.05, '#ff8a3d'],
        ['BANDA', 400, 340, 76, -0.04, '#c08bff'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#ffd23f'],
        ['SML', 780, 540, 62, -0.08, '#ff4b8a'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#38e8ff'],
      ],
    },
    wall: {
      bg1: '#f0c53c', bg2: '#d17e1e', style: 'painted',
      title: 'GUATARILLA', color: '#fff8ea', stroke: '#7a2a12',
      sub: 'FIESTAS DE MI PUEBLO', sub2: 'NARIÑO · LA GENTE BUENA · FUTBOL',
    },
    banners: [
      ['GUATARILLA', '#fff8ea', '#7a2a12'],
      ['FIESTAS DE MI PUEBLO', '#ff4b8a', '#16040b'],
      ['MI PUEBLO', '#38e8ff', '#00161a'],
      ['LA GENTE BUENA', '#9bff5a', '#071600'],
    ],
    extras: [
      ['BANDA', '#c08bff', '#160b1a'], ['SML', '#ffd23f', '#1a1200'],
      ['SE VALE TODO', '#38e8ff', '#00161a'], ['NO HAY FALTAS', '#ff4b8a', '#16040b'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#ffd23f', '#1a1200'],
      ['TOLO CALLEJERO', '#fff8ea', '#7a2a12'],
    ],
  },
  tuquerres: {
    court: {
      base: '#424b58', patchA: [40, 48, 62], patchB: [70, 82, 100], grain: [60, 100],
      line: 'rgba(236,244,255,0.9)', accent: '#38e8ff',
      graffiti: [
        ['TUQUERRES', 140, 150, 108, -0.14, '#9fe8ff'],
        ['TIERRA DE VOLCANES', 430, 760, 58, 0.07, '#ffd23f'],
        ['FRIO Y GOL', 900, 140, 82, -0.05, '#ff5b8d'],
        ['LANAS', 110, 800, 82, 0.1, '#c08bff'],
        ['TOLO', 640, 180, 118, 0.05, '#38e8ff'],
        ['NEVADO', 400, 340, 70, -0.04, '#ffffff'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#9bff5a'],
        ['SML', 790, 540, 62, -0.09, '#ffd23f'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#38e8ff'],
      ],
    },
    wall: {
      bg1: '#334a63', bg2: '#172536', style: 'volcano',
      title: 'TUQUERRES', color: '#c8f2ff', stroke: '#0a1724',
      sub: 'TIERRA DE VOLCANES Y LANAS', sub2: 'FRIO, NEVADO Y FUTBOL · NARIÑO',
    },
    banners: [
      ['TUQUERRES', '#c8f2ff', '#0a1724'],
      ['TIERRA DE VOLCANES', '#ffd23f', '#1a1200'],
      ['FRIO Y GOL', '#ff5b8d', '#16040b'],
      ['NEVADO', '#ffffff', '#17324a'],
    ],
    extras: [
      ['LANAS', '#c08bff', '#160b1a'], ['SML', '#38e8ff', '#00161a'],
      ['SE VALE TODO', '#9bff5a', '#071600'], ['NO HAY FALTAS', '#3a8cff', '#00102a'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#38e8ff', '#00161a'],
      ['TOLO CALLEJERO', '#c8f2ff', '#0a1724'],
    ],
  },
  pichinguillo: {
    court: {
      base: '#5a5038', patchA: [74, 58, 34], patchB: [112, 92, 56], grain: [110, 155],
      line: 'rgba(255,249,230,0.9)', accent: '#ffb03a',
      graffiti: [
        ['PICHINGUILLO', 110, 160, 96, -0.15, '#ffb03a'],
        ['CALOR DE PUEBLO', 480, 760, 62, 0.06, '#ffd23f'],
        ['A LA ORILLA DEL RIO', 860, 140, 48, -0.04, '#38e8ff'],
        ['PESCAO FRITO', 100, 800, 66, 0.1, '#9bff5a'],
        ['TOLO', 650, 180, 118, 0.05, '#ff5b8d'],
        ['PLAYA', 400, 340, 76, -0.04, '#38e8ff'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#ffd23f'],
        ['SML', 780, 540, 62, -0.08, '#ff8a3d'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#38e8ff'],
      ],
    },
    wall: {
      bg1: '#e98a2b', bg2: '#8a3d18', style: 'tropical',
      title: 'PICHINGUILLO', color: '#fff7da', stroke: '#4a1e0a',
      sub: 'CALOR DE PUEBLO · A LA ORILLA DEL RÍO', sub2: 'PESCAO FRITO · PALMAS · FUTBOL',
    },
    banners: [
      ['PICHINGUILLO', '#fff7da', '#4a1e0a'],
      ['CALOR DE PUEBLO', '#ffd23f', '#1a1200'],
      ['PESCAO FRITO', '#9bff5a', '#071600'],
      ['A LA ORILLA DEL RIO', '#38e8ff', '#00161a'],
    ],
    extras: [
      ['PLAYA', '#38e8ff', '#00161a'], ['SML', '#ff8a3d', '#2b1206'],
      ['SE VALE TODO', '#ffd23f', '#1a1200'], ['NO HAY FALTAS', '#ff4b8a', '#16040b'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#38e8ff', '#00161a'],
      ['TOLO CALLEJERO', '#fff7da', '#4a1e0a'],
    ],
  },
  elchochal: {
    court: {
      base: '#4b5342', patchA: [48, 58, 40], patchB: [80, 92, 62], grain: [80, 125],
      line: 'rgba(246,250,234,0.88)', accent: '#9bff5a',
      graffiti: [
        ['EL CHOCHAL', 140, 160, 104, -0.14, '#9bff5a'],
        ['FINCA Y GOL', 520, 760, 76, 0.07, '#ffd23f'],
        ['GUADUA', 920, 140, 84, -0.05, '#38e8ff'],
        ['LA FINCA', 100, 800, 78, 0.1, '#ffb03a'],
        ['TOLO', 650, 180, 118, 0.05, '#ffe14a'],
        ['CAFÉ', 400, 340, 80, -0.04, '#ff8a3d'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#9bff5a'],
        ['SML', 780, 540, 62, -0.08, '#ffd23f'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#38e8ff'],
      ],
    },
    wall: {
      bg1: '#3c7a46', bg2: '#1c3f25', style: 'green',
      title: 'EL CHOCHAL', color: '#f4ffd9', stroke: '#17351d',
      sub: 'FINCA, GUADUA Y FÚTBOL', sub2: 'COLOMBIA RURAL · SE VALE TODO',
    },
    banners: [
      ['EL CHOCHAL', '#f4ffd9', '#17351d'],
      ['FINCA Y GOL', '#ffd23f', '#1a1200'],
      ['GUADUA', '#9bff5a', '#071600'],
      ['CAFÉ DE FINCA', '#ffb03a', '#2b1206'],
    ],
    extras: [
      ['LA FINCA', '#ffb03a', '#2b1206'], ['SML', '#38e8ff', '#00161a'],
      ['SE VALE TODO', '#ffd23f', '#1a1200'], ['NO HAY FALTAS', '#ff4b8a', '#16040b'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#38e8ff', '#00161a'],
      ['TOLO CALLEJERO', '#9bff5a', '#071600'],
    ],
  },
  palogrande: {
    court: {
      base: '#4f5b3b', patchA: [70, 82, 48], patchB: [100, 110, 66], grain: [90, 140],
      line: 'rgba(250,255,236,0.9)', accent: '#ffe14a',
      graffiti: [
        ['PALO GRANDE', 110, 155, 100, -0.15, '#ffe14a'],
        ['EL QUE JUEGA AQUI ES LOCAL', 420, 770, 54, 0.07, '#ff9f43'],
        ['AQUI LE GUSTA JUGAR', 900, 140, 54, -0.05, '#38e8ff'],
        ['PALO', 110, 800, 92, 0.1, '#ff5b8d'],
        ['TOLO', 640, 180, 118, 0.05, '#ffe14a'],
        ['CANCHA DEL PALO', 380, 330, 58, -0.04, '#c08bff'],
        ['SE VALE TODO', 900, 430, 52, 0.03, '#9bff5a'],
        ['SML', 790, 540, 62, -0.09, '#ffd23f'],
        ['DEVPAUL', 1020, 720, 56, -0.04, '#38e8ff'],
      ],
    },
    wall: {
      bg1: '#5b7a3f', bg2: '#2a4020', style: 'palo',
      title: 'PALO GRANDE', color: '#ffe14a', stroke: '#172307',
      sub: 'LA CANCHA DEL PALO GRANDE', sub2: 'AQUÍ JUEGA EL QUE LE GUSTA · SE VALE TODO',
    },
    banners: [
      ['PALO GRANDE', '#ffe14a', '#1a2608'],
      ['EL PALO MANDA', '#ff9f43', '#2b1206'],
      ['AQUI LE GUSTA JUGAR', '#38e8ff', '#00161a'],
      ['CANCHA DEL PALO', '#c08bff', '#160b1a'],
    ],
    extras: [
      ['EL QUE JUEGA AQUI ES LOCAL', '#ffe14a', '#1a2608'], ['PALO', '#ff5b8d', '#16040b'],
      ['SE VALE TODO', '#9bff5a', '#071600'], ['NO HAY FALTAS', '#ff8a3d', '#2b1206'],
      ['LA COMBI COMPLETA', '#c08bff', '#160b1a'], ['DEVPAUL', '#38e8ff', '#00161a'],
      ['TOLO CALLEJERO', '#ffe14a', '#1a2608'],
    ],
  },
};

export function getVenue(id) {
  return VENUES.find((v) => v.id === id) || VENUES[0];
}

export function makeVenueCourtTexture(id) {
  const t = (THEMES[id] || THEMES.mercayork).court;
  const W = 1400, H = 950;
  return canvasTexture(W, H, (ctx, w, h) => {
    const r = seeded(1337);
    ctx.fillStyle = t.base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const c = i % 2 ? t.patchA : t.patchB;
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.05 + r() * 0.14})`;
      const bw = 30 + r() * 220, bh = 20 + r() * 130;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, bw / 2, bh / 2, r() * TAU, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 9000; i++) {
      const g = t.grain[0] + r() * (t.grain[1] - t.grain[0]);
      ctx.fillStyle = `rgba(${g | 0},${(g + 3) | 0},${(g + 8) | 0},${0.07 + r() * 0.15})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    ctx.strokeStyle = 'rgba(12,14,18,0.5)';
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
    // líneas de cancha
    ctx.strokeStyle = t.line;
    ctx.fillStyle = t.line;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.beginPath();
    ctx.moveTo(w / 2, 26); ctx.lineTo(w / 2, h - 26);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 126, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 11, 0, TAU); ctx.fill();
    const goalH = (COURT.goalW * 2 / (COURT.halfW * 2)) * h;
    const boxH = goalH + 190, boxD = 250, smallH = goalH + 70, smallD = 105;
    for (const side of [0, 1]) {
      const x0 = side === 0 ? 26 : w - 26;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(side === 0 ? x0 : x0 - boxD, h / 2 - boxH / 2, boxD, boxH);
      ctx.strokeRect(side === 0 ? x0 : x0 - smallD, h / 2 - smallH / 2, smallD, smallH);
      ctx.beginPath(); ctx.arc(x0 + dir * 330, h / 2, 9, 0, TAU); ctx.fill();
    }
    ctx.lineWidth = 7;
    for (const [cx, cy, a0] of [[26, 26, 0], [w - 26, 26, Math.PI / 2], [w - 26, h - 26, Math.PI], [26, h - 26, -Math.PI / 2]]) {
      ctx.beginPath(); ctx.arc(cx, cy, 46, a0, a0 + Math.PI / 2); ctx.stroke();
    }
    // graffiti del lugar
    for (const [text, x, y, size, rot, color] of t.graffiti) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.font = `900 ${size}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;
      ctx.strokeText(text, 0, 0);
      ctx.restore();
    }
    // mancha de aceite y coronita de barrio
    ctx.fillStyle = 'rgba(10,10,14,0.32)';
    ctx.beginPath(); ctx.ellipse(1080, 420, 70, 34, 0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(120,140,160,0.12)';
    ctx.beginPath(); ctx.ellipse(1060, 410, 40, 16, 0.7, 0, TAU); ctx.fill();
  });
}

function drawSpray(ctx, w, h, seed = 5) {
  const r = seeded(seed);
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = ['#ff4b8a', '#38e8ff', '#ffd23f', '#9bff5a', '#c08bff'][(r() * 5) | 0] + '33';
    ctx.beginPath(); ctx.arc(r() * w, r() * h, 8 + r() * 40, 0, TAU); ctx.fill();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = ['#ff4b8a', '#38e8ff', '#ffd23f', '#9bff5a', '#c08bff'][(r() * 5) | 0] + '44';
    ctx.fillRect(r() * w, r() * h, 2, 10 + r() * 40);
  }
}

export function makeVenueWallTexture(id) {
  const t = (THEMES[id] || THEMES.mercayork).wall;
  return canvasTexture(1024, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, t.bg1);
    grad.addColorStop(1, t.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const r = seeded(77);
    if (t.style === 'brick') {
      ctx.strokeStyle = 'rgba(15,12,12,0.25)'; ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 26) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        const off = (y / 26) % 2 ? 32 : 0;
        for (let x = off; x < w; x += 64) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
        }
      }
    } else if (t.style === 'adobe') {
      ctx.strokeStyle = 'rgba(140,95,55,0.22)'; ctx.lineWidth = 2;
      for (let y = 20; y < h; y += 36) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.fillStyle = '#b8542e';
      ctx.fillRect(0, 0, w, 18);
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = x % 64 ? '#d16a3c' : '#a94623';
        ctx.fillRect(x, 0, 30, 16);
      }
    } else if (t.style === 'andean') {
      ctx.fillStyle = '#3b6d57';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const cx = 80 + i * 210;
        ctx.moveTo(cx - 130, h); ctx.lineTo(cx, 70 + (i % 2) * 35); ctx.lineTo(cx + 130, h);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#2a5444';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const cx = 180 + i * 230;
        ctx.moveTo(cx - 120, h); ctx.lineTo(cx, 115 + (i % 2) * 25); ctx.lineTo(cx + 120, h);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(900, 62, 28, 0, TAU); ctx.fill();
    } else if (t.style === 'painted') {
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = ['#ff4b8a', '#38e8ff', '#9bff5a', '#c08bff', '#ffd23f'][i % 5];
        ctx.globalAlpha = 0.16;
        ctx.fillRect(i * 130 - 40, 0, 70, h);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = ['#ff4b8a', '#38e8ff', '#9bff5a', '#c08bff'][i % 4];
        ctx.beginPath();
        ctx.moveTo(40 + i * 74, 18); ctx.lineTo(58 + i * 74, 48); ctx.lineTo(22 + i * 74, 48); ctx.closePath(); ctx.fill();
      }
    } else if (t.style === 'volcano') {
      ctx.fillStyle = '#2b4964';
      ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(180, 96); ctx.lineTo(360, h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#213a52';
      ctx.beginPath(); ctx.moveTo(200, h); ctx.lineTo(470, 54); ctx.lineTo(740, h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath(); ctx.moveTo(390, 120); ctx.lineTo(470, 54); ctx.lineTo(555, 122); ctx.lineTo(510, 136); ctx.lineTo(470, 118); ctx.lineTo(430, 138); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1b3046';
      ctx.beginPath(); ctx.moveTo(600, h); ctx.lineTo(840, 110); ctx.lineTo(1040, h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(230,245,255,0.14)';
      for (let i = 0; i < 5; i++) ctx.fillRect(0, 150 + i * 20, w, 6);
    } else if (t.style === 'tropical') {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(860, 62, 42, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b7897';
      ctx.fillRect(0, 200, w, 56);
      ctx.fillStyle = '#38a8c9';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.ellipse(i * 230, 224 + (i % 2) * 10, 100, 10, 0, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#1d5a3a';
      for (const sx of [90, 240, 930]) {
        ctx.fillRect(sx, 80, 14, 130);
        for (let k = 0; k < 5; k++) {
          ctx.save();
          ctx.translate(sx + 8, 82);
          ctx.rotate(-0.9 + k * 0.45);
          ctx.beginPath(); ctx.ellipse(0, -44, 10, 46, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
      }
    } else if (t.style === 'green') {
      ctx.fillStyle = '#2d5e35';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(i * 340, h, 280, 120 + (i % 2) * 25, 0, Math.PI, TAU); ctx.fill();
      }
      ctx.fillStyle = '#5da14a';
      for (const bx of [70, 110, 150, 910, 950]) {
        ctx.fillRect(bx, 40, 9, 200);
        ctx.fillStyle = '#8bd16d';
        for (let y = 55; y < 230; y += 34) ctx.fillRect(bx - 4, y, 17, 4);
        ctx.fillStyle = '#5da14a';
      }
    }
    else if (t.style === 'palo') {
      // colinas, árbol gigante y palo totémico
      ctx.fillStyle = '#3f6b35';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(i * 340, h, 300, 110 + (i % 2) * 30, 0, Math.PI, TAU); ctx.fill();
      }
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(820, 30, 56, 226);
      ctx.fillRect(790, 80, 90, 16); ctx.fillRect(860, 110, 46, 12);
      ctx.fillStyle = '#2f6b37';
      for (const [cx, cy, r] of [[848, 48, 62], [790, 66, 46], [904, 70, 44], [858, 20, 48]]) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(660, 95, 28, 161);
      ctx.beginPath(); ctx.arc(674, 88, 34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(646, 125, 62, 12); ctx.fillRect(646, 170, 62, 12);
      ctx.fillStyle = '#9bff5a';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(674, 60); ctx.lineTo(704 + i * 18, 40 + i * 10); ctx.lineTo(690, 78); ctx.closePath(); ctx.fill();
      }
    }
    // título y subtítulos del lugar
    ctx.save();
    ctx.textAlign = 'left';
    ctx.lineWidth = 7;
    ctx.strokeStyle = t.stroke;
    ctx.font = `900 112px ${FONT}`;
    ctx.strokeText(t.title, 32, 116);
    ctx.fillStyle = t.color;
    ctx.fillText(t.title, 32, 116);
    ctx.lineWidth = 4;
    ctx.font = `900 42px ${FONT}`;
    ctx.strokeText(t.sub, 36, 176);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(t.sub, 36, 176);
    ctx.font = `900 24px ${FONT}`;
    ctx.fillStyle = t.color;
    ctx.fillText(t.sub2, 40, 222);
    ctx.restore();
    drawSpray(ctx, w, h, 9);
    // marco sucio
    const g2 = ctx.createLinearGradient(0, h - 26, 0, h);
    g2.addColorStop(0, 'rgba(0,0,0,0)');
    g2.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, h - 26, w, 26);
  });
}

// ------------------------------------------------------------
//  Helpers de decoración / skyline
// ------------------------------------------------------------
const _basicCache = new Map();
function basic(color, opts = {}) {
  const keys = Object.keys(opts);
  if (keys.length) return new THREE.MeshBasicMaterial({ color, fog: true, ...opts });
  const key = typeof color + ':' + String(color);
  let m = _basicCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, fog: true });
    m.userData.cachedMat = true;
    _basicCache.set(key, m);
  }
  return m;
}

function addBox(group, x, y, z, w, h, d, material, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  group.add(m);
  return m;
}

function facadeTexture(base, trim, seed, style = 'brick', lit = '#ffd66b') {
  return canvasTexture(256, 384, (ctx, w, h) => {
    const r = seeded(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    if (style === 'brick') {
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 18) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        const off = (y / 18) % 2 ? 20 : 0;
        for (let x = off; x < w; x += 40) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 18); ctx.stroke();
        }
      }
    } else if (style === 'wood') {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 22) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
    } else if (style === 'stone') {
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 30) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 12);
    // ventanas
    const cols = 3, rows = 5;
    const cw = w / (cols + 0.5), ch = (h - 60) / (rows + 0.4);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const wx = 18 + i * cw + (cw - 34) / 2;
        const wy = 28 + j * ch;
        if (j === rows - 1 && i === 1) {
          ctx.fillStyle = trim;
          ctx.fillRect(wx - 2, wy - 2, 46, ch + 12);
          ctx.fillStyle = '#2a1a12';
          ctx.fillRect(wx + 2, wy + 4, 38, ch + 6);
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath(); ctx.arc(wx + 30, wy + ch * 0.55, 3, 0, TAU); ctx.fill();
          continue;
        }
        ctx.fillStyle = trim;
        ctx.fillRect(wx - 3, wy - 3, 42, ch * 0.7 + 6);
        const on = r() > 0.36;
        ctx.fillStyle = on ? (r() > 0.25 ? lit : '#9fe8ff') : '#1a2230';
        ctx.fillRect(wx, wy, 36, ch * 0.7);
        if (style === 'colonial') {
          ctx.fillStyle = trim;
          ctx.fillRect(wx - 4, wy + ch * 0.7, 44, 5);
        }
      }
    }
    const g = ctx.createLinearGradient(0, h * 0.75, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeBuilding(g, x, z, w, h, d, base, trim, seed, style, lit, roof = '#20242d') {
  const tex = facadeTexture(base, trim, seed, style, lit);
  const wall = new THREE.MeshBasicMaterial({ map: tex, fog: true });
  addBox(g, x, 0, z, w, h, d, wall);
  addBox(g, x, h, z, w * 1.05, 0.45, d * 1.05, basic(roof));
  return h;
}

function makeHipRoof(g, x, y, z, w, d, roofH, color) {
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), basic(color));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w * 0.72, roofH, d * 0.72);
  roof.position.set(x, y + roofH / 2, z);
  g.add(roof);
  return roof;
}

function makeHouse(g, x, z, w, h, d, wallColor, roofColor, seed, style = 'colonial', lit = '#ffd66b', roofH = 1.4) {
  const trim = style === 'wood' ? '#2a1a10' : '#f2ead8';
  const tex = facadeTexture(wallColor, trim, seed, style, lit);
  const mat = new THREE.MeshBasicMaterial({ map: tex, fog: true });
  addBox(g, x, 0, z, w, h, d, mat);
  makeHipRoof(g, x, h, z, w * 1.08, d * 1.08, roofH, roofColor);
  return h + roofH;
}

function makeChurch(g, x, z, scale, wallColor, roofColor, towerColor) {
  const tex = facadeTexture(wallColor, '#f0e9d8', 31, 'colonial', '#ffe19a');
  const mat = new THREE.MeshBasicMaterial({ map: tex, fog: true });
  addBox(g, x, 0, z, 10 * scale, 8 * scale, 8 * scale, mat);
  makeHipRoof(g, x, 8 * scale, z, 10.8 * scale, 8.8 * scale, 2.2 * scale, roofColor);
  const tw = 4.2 * scale, th = 15 * scale;
  addBox(g, x - 3.8 * scale, 0, z - 0.5 * scale, tw, th, tw, basic(wallColor));
  addBox(g, x - 3.8 * scale, th, z - 0.5 * scale, tw * 0.98, 0.4 * scale, tw * 0.98, basic(roofColor));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(tw * 0.48, 12, 8), basic(towerColor));
  dome.position.set(x - 3.8 * scale, th + 0.4 * scale + tw * 0.35, z - 0.5 * scale);
  dome.scale.y = 0.75;
  g.add(dome);
  // cruz
  addBox(g, x - 3.8 * scale, th + tw * 0.75, z - 0.5 * scale, 0.22 * scale, 2.2 * scale, 0.22 * scale, basic('#f5e6b8'));
  addBox(g, x - 3.8 * scale - 0.6 * scale, th + tw * 0.75 + 1.2 * scale, z - 0.5 * scale, 1.35 * scale, 0.22 * scale, 0.22 * scale, basic('#f5e6b8'));
  // campanario oscuro
  addBox(g, x - 3.8 * scale, th * 0.62, z + tw / 2 + 0.02, tw * 0.6, 2.2 * scale, 0.1, basic('#2c2218'));
}

function makeMountain(g, x, z, radius, height, color, snow = false, segments = 6) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, segments, 1), basic(color));
  cone.position.set(x, height / 2, z);
  cone.rotation.y = rand(0, TAU);
  g.add(cone);
  if (snow) {
    const capH = height * 0.32;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.33, capH, segments, 1), basic('#eef6ff'));
    cap.position.set(x, height - capH / 2 + 0.04, z);
    cap.rotation.y = cone.rotation.y;
    g.add(cap);
  }
  return cone;
}

function makeTree(g, x, z, s = 1, trunkColor = '#5a3a22', leafColor = '#2f7a3d', leaf2 = '#4f9e4d') {
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 2.6 * s, 6), basic(trunkColor));
  tr.position.set(x, 1.3 * s, z);
  g.add(tr);
  const f1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25 * s, 0), basic(leafColor));
  f1.position.set(x, 3.3 * s, z);
  g.add(f1);
  const f2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 * s, 0), basic(leaf2));
  f2.position.set(x + 0.55 * s, 3.9 * s, z + 0.2 * s);
  g.add(f2);
}

function makePalm(g, x, z, s = 1, leafColor = '#2f8a4d') {
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push([x + Math.sin(t * 1.5) * 0.8 * s, t * 5.4 * s, z + Math.sin(t * 2) * 0.25 * s]);
  }
  const trunkCurve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.18 * s, 6, false), basic('#8a5a32'));
  g.add(trunk);
  const top = pts[pts.length - 1];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.34 * s, 2.9 * s, 4), basic(leafColor));
    leaf.scale.z = 0.25;
    leaf.position.set(top[0] + Math.cos(a) * 1.15 * s, top[1] + 0.2 * s, top[2] + Math.sin(a) * 1.15 * s);
    leaf.rotation.y = -a;
    leaf.rotation.z = Math.PI / 2 - 0.18;
    g.add(leaf);
  }
}

function makeBanana(g, x, z, s = 1) {
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 2.6 * s, 6), basic('#6a8f3d'));
  stem.position.set(x, 1.3 * s, z);
  g.add(stem);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 2.5 * s, 4), basic(i % 2 ? '#4fa34a' : '#3d8a3d'));
    leaf.scale.z = 0.18;
    leaf.position.set(x + Math.cos(a) * 0.9 * s, 2.7 * s, z + Math.sin(a) * 0.8 * s);
    leaf.rotation.y = -a;
    leaf.rotation.z = Math.PI / 2 - 0.35;
    g.add(leaf);
  }
}

function makeBamboo(g, x, z, s = 1) {
  for (let i = 0; i < 5; i++) {
    const bx = x + (i - 2) * 0.42 * s + rand(-0.12, 0.12);
    const h = (4.2 + i * 0.35) * s;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.08 * s, h, 5), basic(i % 2 ? '#7dbf4d' : '#5fa33a'));
    stalk.position.set(bx, h / 2, z + rand(-0.3, 0.3));
    g.add(stalk);
    for (let k = 0; k < 3; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.13 * s, 0.75 * s, 4), basic('#9be564'));
      leaf.scale.z = 0.3;
      leaf.position.set(bx + (k - 1) * 0.4 * s, h - 0.4 * s - k * 0.35 * s, z + 0.1);
      leaf.rotation.z = (k - 1) * 0.8;
      g.add(leaf);
    }
  }
}

function makeCow(g, x, z, s = 1, color = 0xf2ead8, spot = 0x2a2420) {
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.0 * s, 1.0 * s, 0.9 * s), basic(color));
  body.position.set(x, 1.1 * s, z); g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.6 * s, 0.55 * s, 0.5 * s), basic(color));
  head.position.set(x + 1.1 * s, 1.35 * s, z); g.add(head);
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.6 * s, 0.45 * s, 0.92 * s), basic(spot));
  patch.position.set(x - 0.35 * s, 1.25 * s, z); g.add(patch);
  for (const [dx, dz] of [[-0.7, -0.3], [-0.7, 0.3], [0.7, -0.3], [0.7, 0.3]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.75 * s, 0.18 * s), basic(0x3a2c22));
    leg.position.set(x + dx * s, 0.37 * s, z + dz * s); g.add(leg);
  }
}

function makeWaterTower(g, x, y, z, s = 1) {
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s, 0.9 * s, 1.8 * s, 10), basic('#5a3a26'));
  tank.position.set(x, y + 1.9 * s, z); g.add(tank);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.05 * s, 0.9 * s, 10), basic('#3a2a20'));
  top.position.set(x, y + 3.25 * s, z); g.add(top);
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 1.0 * s, 0.12 * s), basic('#2a2420'));
    leg.position.set(x + dx * s, y + 0.5 * s, z + dz * s); g.add(leg);
  }
}

function makeBillboard(g, text, fg, bg, width, height, x, y, z, ry = 0, frame = '#0a0e16') {
  const tex = canvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 7;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = Math.min(64, Math.floor(880 / Math.max(5, text.length)));
    ctx.font = `900 ${fs}px ${FONT}`;
    ctx.fillText(text, w / 2, h / 2 + 3);
  });
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = ry;
  const back = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, height + 0.25, 0.16), basic(frame));
  grp.add(back);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex, fog: true }));
  panel.position.z = 0.09;
  grp.add(panel);
  g.add(grp);
  return grp;
}

function makeSun(g, x, y, z, r, color) {
  const sun = new THREE.Mesh(new THREE.CircleGeometry(r, 24), basic(color));
  sun.position.set(x, y, z);
  sun.lookAt(0, 4, 0);
  g.add(sun);
}

// ------------------------------------------------------------
//  Backdrops por lugar
// ------------------------------------------------------------
function buildMercaYork(g) {
  const rows = [
    [-26, -26, 10, 20, 9, '#5a2f28', '#2a201e', 'brick', '#ffd66b'],
    [-14, -29, 10, 28, 9, '#343b4b', '#20242e', 'brick', '#ffe08a'],
    [0, -31, 12, 24, 10, '#6b3a2d', '#2b211d', 'brick', '#ffcf5a'],
    [13, -28, 9, 34, 9, '#2f3a4d', '#1f2633', 'brick', '#9fe8ff'],
    [25, -25, 10, 21, 9, '#4f2b25', '#271b18', 'brick', '#ffd66b'],
    [-31, -12, 9, 18, 9, '#3a3f4e', '#222631', 'brick', '#9fe8ff'],
    [-32, 3, 10, 25, 9, '#5a2e27', '#2b211d', 'brick', '#ffd66b'],
    [-30, 17, 9, 17, 9, '#343b4b', '#20242e', 'brick', '#ffe08a'],
    [31, -10, 9, 22, 9, '#5a2e27', '#2b211d', 'brick', '#ffd66b'],
    [32, 5, 10, 17, 9, '#2f3a4d', '#1f2633', 'brick', '#9fe8ff'],
    [30, 19, 9, 20, 9, '#4f2b25', '#271b18', 'brick', '#ffd66b'],
    [-14, 29, 10, 16, 9, '#3a3f4e', '#222631', 'brick', '#ffe08a'],
    [0, 31, 12, 22, 10, '#5a2e27', '#2b211d', 'brick', '#ffd66b'],
    [15, 29, 10, 18, 9, '#343b4b', '#20242e', 'brick', '#9fe8ff'],
  ];
  rows.forEach(([x, z, w, h, d, base, roof, style, lit], i) => {
    makeBuilding(g, x, z, w, h, d, base, '#1c1616', 20 + i, style, lit, roof);
  });
  makeWaterTower(g, -27, 20, -27, 1.1);
  makeWaterTower(g, 0, 24, -32, 1.2);
  makeWaterTower(g, 13, 34, -29, 1.0);
  makeWaterTower(g, 30, 21, 19, 1.0);
  makeBillboard(g, 'MERCA YORK', '#ffd23f', '#161018', 14, 2.6, 0, 24.5, -25.9);
  makeBillboard(g, 'DELI 24H', '#38e8ff', '#00161a', 8, 1.8, -14, 17.5, -24.4);
  makeBillboard(g, 'SUBWAY', '#9bff5a', '#071600', 7, 1.8, 13.5, 21, -23.5);
  makeBillboard(g, 'TAXI', '#101318', '#ffd23f', 6, 1.7, -25.5, 13.5, -21.4);
  makeBillboard(g, 'BIG APPLE', '#ff4b8a', '#16040b', 8, 1.8, 24, 12, 20.2, Math.PI);
  // semáforos en las esquinas de afuera
  for (const [x, z] of [[-23, -21.5], [23, -21.5]]) {
    addBox(g, x, 0, z, 0.16, 5.2, 0.16, basic('#22262e'));
    addBox(g, x, 4.2, z, 0.5, 1.4, 0.4, basic('#171a20'));
    for (let k = 0; k < 3; k++) {
      const c = ['#ff3b3b', '#ffd23f', '#37e06b'][k];
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), basic(c));
      dot.position.set(x, 5.3 - k * 0.4, z + 0.21);
      g.add(dot);
    }
  }
}

function buildPopaYork(g) {
  // casas blancas coloniales alrededor
  const houses = [
    [-27, -22, 9, 7, 8, '#f2ead8'], [-16, -23, 9, 8.5, 8, '#fff6e6'], [-5, -22, 8, 6.5, 8, '#f6ecd8'],
    [7, -23, 9, 8, 8, '#fff2df'], [18, -22, 8, 7, 8, '#f2ead8'], [28, -21, 8, 7.5, 8, '#fff6e6'],
    [-31, -8, 9, 7, 8, '#fff6e6'], [-32, 6, 9, 8, 8, '#f2ead8'], [-30, 20, 8, 7, 8, '#f6ecd8'],
    [31, -7, 9, 7, 8, '#f2ead8'], [32, 7, 9, 8, 8, '#fff6e6'], [30, 21, 8, 7, 8, '#fff2df'],
    [-16, 28, 9, 7, 8, '#fff6e6'], [-3, 29, 9, 7.5, 8, '#f2ead8'], [11, 28, 8, 7, 8, '#fff2df'],
  ];
  houses.forEach(([x, z, w, h, d, col], i) => {
    makeHouse(g, x, z, w, h, d, col, i % 2 ? '#c85a32' : '#b64c28', 50 + i, 'colonial', '#ffe6a8', 1.7);
  });
  makeChurch(g, -14, -25, 0.95, '#fff8ec', '#c85a32', '#ffd23f');
  // colinas lejanas
  makeMountain(g, -28, -45, 22, 16, '#6d8a86', false, 6);
  makeMountain(g, 20, -47, 26, 18, '#5e7779', false, 6);
  makeSun(g, -34, 22, -45, 4.5, '#ffe9a8');
  makeBillboard(g, 'POPA YORK', '#c84f24', '#fff2df', 12, 2.6, 13, 14.5, -25.2);
  makeBillboard(g, 'PAN DE BONO', '#ffd23f', '#3b1a0a', 7, 1.8, 15, 10, 29.2, Math.PI);
  makeBillboard(g, 'LA CIUDAD BLANCA', '#fff2c9', '#5a2a18', 9, 1.8, -14, 18, -28);
  makeBillboard(g, 'SABOR PAISA', '#ff7a3d', '#2b1206', 6.5, 1.6, 31.5, 10.5, 4, -Math.PI / 2);
}

function buildCaucanistan(g) {
  makeMountain(g, -30, -45, 24, 29, '#335f52', false, 6);
  makeMountain(g, 30, -47, 25, 32, '#3a6b5c', false, 6);
  makeMountain(g, 0, -52, 32, 42, '#416f68', true, 6);
  makeMountain(g, -8, -34, 16, 17, '#2f5649', false, 6);
  makeMountain(g, 15, -35, 17, 19, '#335d4e', false, 6);
  const houses = [
    [-25, -20, 8, 6.5, 7, '#f2c53d'], [-15, -22, 8, 7.5, 7, '#3d8bd9'], [-5, -20, 8, 6.5, 7, '#e85d8a'],
    [5, -21, 8, 7, 7, '#4caf50'], [15, -20, 8, 6.5, 7, '#f08a3c'], [25, -21, 8, 7, 7, '#f2ead8'],
    [-28, -6, 8, 6.5, 7, '#3d8bd9'], [-29, 9, 8, 7, 7, '#f2c53d'], [29, -5, 8, 7, 7, '#e85d8a'],
    [29, 10, 8, 6.5, 7, '#4caf50'], [-12, 25, 8, 6.5, 7, '#f08a3c'], [8, 26, 8, 7, 7, '#3d8bd9'],
  ];
  houses.forEach(([x, z, w, h, d, col], i) => {
    makeHouse(g, x, z, w, h, d, col, '#a6482a', 80 + i, 'colonial', '#ffe08a', 1.4);
  });
  makeChurch(g, -17, -24, 0.8, '#f7f0dc', '#a6482a', '#f2c53d');
  for (const [x, z] of [[-23, -16], [23, -15], [-25, 15], [24, 17]]) makeTree(g, x, z, 1.2, '#4a301e', '#285a36', '#3d7a42');
  makeBillboard(g, 'CAUCANISTAN', '#ffe14a', '#0b1f18', 14, 2.6, 0, 13.5, -26.3);
  makeBillboard(g, 'TIERRA DEL CAUCA', '#9bff5a', '#071600', 9, 1.8, -25, 11, 28.2, Math.PI);
  makeBillboard(g, 'CAFÉ', '#ffd23f', '#1a1200', 5.5, 1.6, 32.5, 9.5, 2, -Math.PI / 2);
}

function buildGuatarilla(g) {
  makeMountain(g, -32, -46, 22, 17, '#476f66', false, 6);
  makeMountain(g, 25, -48, 24, 19, '#3f665f', false, 6);
  const houses = [
    [-27, -21, 8, 6.5, 7, '#ffd23f'], [-17, -22, 8, 7.5, 7, '#38e8ff'], [-7, -21, 8, 6.5, 7, '#ff5b8d'],
    [4, -22, 8, 7, 7, '#9bff5a'], [14, -21, 8, 6.5, 7, '#ff8a3d'], [24, -22, 8, 7, 7, '#c08bff'],
    [-29, -7, 8, 6.5, 7, '#38e8ff'], [-30, 8, 8, 7, 7, '#ffd23f'], [-28, 21, 8, 6.5, 7, '#ff5b8d'],
    [30, -6, 8, 7, 7, '#9bff5a'], [30, 9, 8, 6.5, 7, '#ff8a3d'], [28, 22, 8, 7, 7, '#38e8ff'],
    [-14, 27, 8, 6.5, 7, '#ffd23f'], [0, 28, 8, 7, 7, '#ff5b8d'], [14, 27, 8, 6.5, 7, '#9bff5a'],
  ];
  houses.forEach(([x, z, w, h, d, col], i) => {
    makeHouse(g, x, z, w, h, d, col, i % 3 === 0 ? '#b64c28' : '#d16a3c', 110 + i, 'colonial', '#fff0a8', 1.4);
  });
  makeChurch(g, -15, -25, 0.9, '#f7f0dc', '#b64c28', '#38a8e8');
  for (const [x, z] of [[-24, -15], [24, -15], [-25, 15], [25, 16]]) makeTree(g, x, z, 1.1, '#5a3a22', '#2f7a3d', '#65b34d');
  makeBillboard(g, 'GUATARILLA', '#fff8ea', '#7a2a12', 13, 2.5, 0, 12.5, -25.6);
  makeBillboard(g, 'FIESTAS DE MI PUEBLO', '#ff4b8a', '#16040b', 10, 1.8, -21, 10.5, 28.5, Math.PI);
  makeBillboard(g, 'MI PUEBLO', '#38e8ff', '#00161a', 6.5, 1.6, 32.5, 9.5, 0, -Math.PI / 2);
}

function buildTuquerres(g) {
  makeMountain(g, 4, -46, 26, 38, '#3d4c5c', true, 6);
  makeMountain(g, -28, -44, 22, 24, '#34465a', false, 6);
  makeMountain(g, 32, -46, 20, 22, '#2e4054', false, 6);
  const houses = [
    [-26, -21, 8, 6.5, 7, '#f2f2ea'], [-16, -22, 8, 7, 7, '#cfe8ff'], [-6, -21, 8, 6.5, 7, '#ffd9a0'],
    [5, -22, 8, 7, 7, '#f2f2ea'], [15, -21, 8, 6.5, 7, '#cfe8ff'], [25, -22, 8, 7, 7, '#ffd9a0'],
    [-29, -6, 8, 6.5, 7, '#cfe8ff'], [-30, 9, 8, 7, 7, '#f2f2ea'], [-28, 22, 8, 6.5, 7, '#ffd9a0'],
    [30, -5, 8, 7, 7, '#f2f2ea'], [30, 10, 8, 6.5, 7, '#cfe8ff'], [28, 23, 8, 7, 7, '#ffd9a0'],
    [-14, 27, 8, 6.5, 7, '#cfe8ff'], [0, 28, 8, 7, 7, '#f2f2ea'], [14, 27, 8, 6.5, 7, '#ffd9a0'],
  ];
  houses.forEach(([x, z, w, h, d, col], i) => {
    makeHouse(g, x, z, w, h, d, col, i % 2 ? '#8f2f24' : '#3f5a7a', 140 + i, 'colonial', '#ffe6a8', 1.5);
  });
  makeChurch(g, -16, -25, 0.95, '#f4f6f8', '#8f2f24', '#d9dce2');
  for (const [x, z] of [[-24, -14], [24, -14], [-25, 15], [25, 16]]) makeTree(g, x, z, 1.25, '#3f2f22', '#285247', '#397065');
  makeBillboard(g, 'TUQUERRES', '#c8f2ff', '#0a1724', 12, 2.5, 0, 20.5, -27);
  makeBillboard(g, 'TIERRA DE VOLCANES', '#ffd23f', '#1a1200', 10, 1.8, 18, 10.5, 28.5, Math.PI);
  makeBillboard(g, 'FRIO Y GOL', '#ff5b8d', '#16040b', 6.5, 1.6, 32.5, 9.5, 0, -Math.PI / 2);
}

function buildPichinguillo(g) {
  // río detrás
  const river = new THREE.Mesh(new THREE.PlaneGeometry(76, 7), basic('#2f7fa8'));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.02, -30);
  g.add(river);
  const river2 = new THREE.Mesh(new THREE.PlaneGeometry(76, 1.2), basic('#5ab2d1'));
  river2.rotation.x = -Math.PI / 2;
  river2.position.set(0, 0.03, -29.5);
  g.add(river2);
  makeSun(g, -34, 22, -46, 5.5, '#ffe066');
  makeMountain(g, 28, -48, 22, 15, '#4d7a54', false, 6);
  makeMountain(g, -28, -47, 20, 13, '#456f4e', false, 6);
  const houses = [
    [-25, -23, 8, 5.2, 7, '#ffd23f', '#b64c28'], [-14, -24, 8, 6, 7, '#38e8ff', '#8a4a22'],
    [-3, -23, 8, 5.5, 7, '#ff8a3d', '#b64c28'], [8, -24, 8, 6, 7, '#ff5b8d', '#8a4a22'],
    [19, -23, 8, 5.5, 7, '#9bff5a', '#b64c28'], [29, -22, 8, 6, 7, '#ffd23f', '#8a4a22'],
    [-30, -8, 8, 5.5, 7, '#38e8ff', '#b64c28'], [-31, 8, 8, 5.8, 7, '#ff8a3d', '#8a4a22'],
    [-29, 22, 8, 5.5, 7, '#ff5b8d', '#b64c28'], [31, -7, 8, 6, 7, '#9bff5a', '#8a4a22'],
    [31, 9, 8, 5.5, 7, '#ffd23f', '#b64c28'], [29, 23, 8, 6, 7, '#38e8ff', '#8a4a22'],
    [-14, 28, 8, 5.5, 7, '#ff8a3d', '#b64c28'], [0, 29, 8, 6, 7, '#ffd23f', '#8a4a22'],
    [14, 28, 8, 5.5, 7, '#ff5b8d', '#b64c28'],
  ];
  houses.forEach(([x, z, w, h, d, col, roof], i) => {
    // casas de madera sobre zancos
    for (const [px, pz] of [[-w * 0.32, -d * 0.3], [w * 0.32, -d * 0.3], [-w * 0.32, d * 0.3], [w * 0.32, d * 0.3]]) {
      addBox(g, x + px, 0, z + pz, 0.25, 1.1, 0.25, basic('#4a3422'));
    }
    const tex = facadeTexture(col, '#3a2414', 170 + i, 'wood', '#ffe08a');
    const wall = new THREE.MeshBasicMaterial({ map: tex, fog: true });
    addBox(g, x, 1.0, z, w, h, d, wall);
    makeHipRoof(g, x, 1.0 + h, z, w * 1.1, d * 1.1, 1.5, roof);
  });
  for (const [x, z, s] of [[-24, -17, 1.15], [-11, -19, 1.0], [4, -18, 1.2], [18, -19, 1.05], [27, -17, 1.1],
    [-27, 2, 1.1], [-27, 16, 1.0], [28, 1, 1.15], [27, 16, 1.05], [-12, 23, 1.1], [6, 23, 1.2], [17, 23, 1.0]]) {
    makePalm(g, x, z, s);
  }
  for (const [x, z] of [[-19, -18], [11, -19], [22, 18], [-22, 19]]) makeBanana(g, x, z, 1.2);
  makeBillboard(g, 'PICHINGUILLO', '#fff7da', '#4a1e0a', 13, 2.5, 0, 12.5, -26.4);
  makeBillboard(g, 'CALOR DE PUEBLO', '#ffd23f', '#1a1200', 9, 1.8, -22, 10.5, 29.5, Math.PI);
  makeBillboard(g, 'PESCAO FRITO', '#9bff5a', '#071600', 7, 1.6, 32.5, 9.8, 1, -Math.PI / 2);
}

function buildElChochal(g) {
  // colinas verdes
  for (const [x, z, r, h, col] of [[-30, -48, 24, 18, '#326b3d'], [0, -52, 30, 22, '#2f623b'], [30, -48, 24, 17, '#3a7545'],
    [-48, 0, 18, 12, '#377040'], [48, 0, 18, 13, '#32683c']]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, TAU, 0, Math.PI / 2), basic(col));
    hill.scale.y = h / r;
    hill.position.set(x, 0, z);
    g.add(hill);
  }
  const finca = [
    [-14, -23, 10, 6.5, 8, '#f2ead8', '#a63d28'], [4, -24, 9, 6, 8, '#fff2dc', '#a63d28'],
    [20, -23, 8, 5.5, 7, '#e8dcc4', '#8a4a22'], [-29, -9, 8, 5.5, 7, '#fff2dc', '#a63d28'],
    [29, -7, 8, 6, 7, '#f2ead8', '#a63d28'], [-28, 18, 8, 5.5, 7, '#fff2dc', '#8a4a22'],
    [28, 18, 8, 5.5, 7, '#f2ead8', '#a63d28'], [-10, 28, 8, 5.5, 7, '#e8dcc4', '#8a4a22'],
    [8, 28, 8, 6, 7, '#f2ead8', '#a63d28'],
  ];
  finca.forEach(([x, z, w, h, d, col, roof], i) => {
    makeHouse(g, x, z, w, h, d, col, roof, 210 + i, 'colonial', '#ffe08a', 1.6);
  });
  for (const [x, z, s] of [[-23, -15, 1.3], [13, -16, 1.4], [24, -14, 1.2], [-25, 8, 1.25], [25, 8, 1.3],
    [-16, 22, 1.2], [16, 22, 1.35], [0, -17, 1.1]]) {
    makeTree(g, x, z, s, '#4a3220', '#2b6b37', '#4c8f4a');
  }
  for (const [x, z] of [[-21, -18], [-18, -17], [21, -17], [24, -18], [-23, 4], [23, 4]]) makeBamboo(g, x, z, 1.15);
  makeCow(g, 11, -18.5, 1.1);
  makeCow(g, -8, -18.5, 1.0, 0xd8c3a5);
  // cerca de guadua al frente del fondo
  for (let x = -20; x <= 20; x += 2.2) {
    addBox(g, x, 0, -17.2, 0.14, 2.0, 0.14, basic('#b8a05a'));
  }
  addBox(g, 0, 1.25, -17.2, 40, 0.15, 0.15, basic('#c7b068'));
  addBox(g, 0, 0.65, -17.2, 40, 0.15, 0.15, basic('#b8a05a'));
  makeBillboard(g, 'EL CHOCHAL', '#f4ffd9', '#17351d', 12, 2.5, 0, 13.5, -25.2);
  makeBillboard(g, 'FINCA Y GOL', '#ffd23f', '#1a1200', 8, 1.8, -22, 10.5, 29.5, Math.PI);
  makeBillboard(g, 'GUADUA', '#9bff5a', '#071600', 6.5, 1.6, 32.5, 9.8, 2, -Math.PI / 2);
}

function buildPaloGrande(g) {
  // colinas
  for (const [x, z, r, h, col] of [[-30, -46, 24, 18, '#326b3d'], [4, -52, 34, 26, '#2f623b'], [34, -46, 24, 17, '#3a7545']]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, TAU, 0, Math.PI / 2), basic(col));
    hill.scale.y = h / r; hill.position.set(x, 0, z); g.add(hill);
  }
  // el palo grande: tronco gigante con ramas y copa
  const trunkMat = basic('#6b4423');
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.6, 16, 12), trunkMat);
  trunk.position.set(8, 8, -23); g.add(trunk);
  for (const [a, len, y] of [[-0.7, 5.2, 10], [0.6, 4.6, 11.8], [0.1, 4.0, 13.5]]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, len, 8), trunkMat);
    br.position.set(8 + Math.sin(a) * len * 0.42, y, -23 + Math.cos(a) * 0.8);
    br.rotation.z = a * 0.9; br.rotation.x = 0.25; g.add(br);
  }
  for (const [dx, dy, dz, r, col] of [[0, 17, 0, 4.6, '#2f6b37'], [-3.8, 15.6, 0.5, 3.2, '#3d7a42'], [4.2, 15.2, -0.4, 3.4, '#4c8f4a'], [1.5, 19.5, 0.3, 3.0, '#5da14a']]) {
    const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), basic(col));
    canopy.position.set(8 + dx, dy, -23 + dz); g.add(canopy);
  }
  // palo totémico gigante con cintas
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 11.5, 10), basic('#8b5a2b'));
  pole.position.set(-12, 5.75, -21); g.add(pole);
  const poleBall = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), basic('#ffd23f'));
  poleBall.position.set(-12, 11.6, -21); g.add(poleBall);
  for (let i = 0; i < 3; i++) {
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.8), basic(['#ff5b8d', '#38e8ff', '#9bff5a'][i]));
    flag.position.set(-10.7, 9.8 - i * 1.6, -20.9); g.add(flag);
  }
  // casas de barrio
  const houses = [
    [-26, -22, 8, 6.5, 7, '#f2ead8', '#a6482a'], [-16, -23, 8, 7, 7, '#ffd9a0', '#8a4a22'],
    [-4, -23, 8, 6.5, 7, '#f2ead8', '#a6482a'], [20, -23, 8, 7, 7, '#ffd9a0', '#8a4a22'],
    [30, -21, 8, 6.5, 7, '#f2ead8', '#a6482a'], [-29, -7, 8, 6.5, 7, '#ffe6b0', '#b64c28'],
    [-30, 8, 8, 7, 7, '#f2ead8', '#8a4a22'], [-28, 21, 8, 6.5, 7, '#ffd9a0', '#a6482a'],
    [30, -6, 8, 7, 7, '#f2ead8', '#b64c28'], [31, 9, 8, 6.5, 7, '#ffe6b0', '#8a4a22'],
    [29, 22, 8, 7, 7, '#f2ead8', '#a6482a'], [-13, 28, 8, 6.5, 7, '#ffd9a0', '#8a4a22'],
    [1, 29, 8, 7, 7, '#f2ead8', '#b64c28'], [15, 28, 8, 6.5, 7, '#ffe6b0', '#8a4a22'],
  ];
  houses.forEach(([x, z, w, h, d, col, roof], i) => {
    makeHouse(g, x, z, w, h, d, col, roof, 240 + i, 'colonial', '#ffe08a', 1.5);
  });
  for (const [x, z, s] of [[-23, -17, 1.3], [-17, 16, 1.2], [23, 16, 1.25], [24, -17, 1.2], [-22, 2, 1.15]]) {
    makeTree(g, x, z, s, '#4a3220', '#2b6b37', '#4c8f4a');
  }
  // arco de palo en la entrada del fondo
  for (let x = -18; x <= -8; x += 2.0) addBox(g, x, 0, -17.2, 0.14, 2.0, 0.14, basic('#b8a05a'));
  addBox(g, -13, 1.25, -17.2, 12, 0.15, 0.15, basic('#c7b068'));
  addBox(g, -13, 0.65, -17.2, 12, 0.15, 0.15, basic('#b8a05a'));
  makeBillboard(g, 'PALO GRANDE', '#ffe14a', '#1a2608', 13, 2.6, 0, 13.5, -25.4);
  makeBillboard(g, 'AQUI LE GUSTA JUGAR', '#38e8ff', '#00161a', 10, 1.9, 0, 17.7, -25.2);
  makeBillboard(g, 'EL PALO MANDA', '#ff9f43', '#2b1206', 8, 1.8, -22, 10.5, 29.5, Math.PI);
  makeBillboard(g, 'CANCHA DEL PALO', '#c08bff', '#160b1a', 7, 1.6, 32.5, 9.8, 1, -Math.PI / 2);
}

const BUILDERS = {
  mercayork: buildMercaYork,
  popayork: buildPopaYork,
  caucanistan: buildCaucanistan,
  guatarilla: buildGuatarilla,
  tuquerres: buildTuquerres,
  pichinguillo: buildPichinguillo,
  elchochal: buildElChochal,
  palogrande: buildPaloGrande,
};

export function buildVenueDecor(group, id) {
  const theme = THEMES[id] || THEMES.mercayork;
  const builder = BUILDERS[id] || BUILDERS.mercayork;
  builder(group);
  return theme;
}

export function venueBanners(id) {
  const theme = THEMES[id] || THEMES.mercayork;
  return { banners: theme.banners, extras: theme.extras };
}
