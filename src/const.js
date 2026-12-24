// ============================================================
//  TOLO CALLEJERO 3D — constantes del juego
//  Creado por DevPaul
// ============================================================

export const COURT = {
  halfL: 17,        // eje X: de -17 a +17 (largo)
  halfW: 11.5,      // eje Z: de -11.5 a +11.5 (ancho)
  goalW: 2.75,      // medio ancho del arco (Z)
  goalH: 2.35,      // alto del travesaño
  goalDepth: 1.55,  // profundidad de la red
  wallX: 18.9,      // muro detrás de cada arco
  wallZ: 12.25,     // reja lateral
  wallH: 4.6,
};

export const MATCH_SECONDS = 180;
export const MAX_HUMANS = 4;
export const MAX_PER_TEAM = 2;
export const RULES_TEXT = 'SE VALE TODO EN ESTE SÁNDWICH DE SALCHICHA';

export const DOG_LINES = {
  spawn: ['¡Cojan al Trosky!'],
  steal: ['¡Sueltala perro care caballo!', '¡No vas a romper la bola que mas no hay!', '¡Tragatela toda perra!'],
  hit: ['¡Perro desgraciado!', '¡Perro infeliz!'],
  bite: ['¡Mordele el ortencio al {p}!', '¡Ojala le muerda las polainas a {p}!'],
  kill: ['¡Perro desgraciado!', '¡Perro infeliz!', '¡Tragatela toda perra!'],
};

export const FART_PHRASES = [
  '¡Salve el alma, porque el cuerpo ya está podrido!',
  '¡Cochino hijueputa!',
  '¡Me hizo llorar ese pedo!',
  '¡Sin cagarse, eso no es leal!',
  '¡Se cagaron y no fue de la risa!',
  '¡Hacete coger puntos!',
  '¡Se derrando, mano!',
  '¡Anda limpiate!',
  '¡El joyeye está llorando!',
  '¡Si el gato ronrronea es porque quiere leche!',
];

// Sponsors que se anuncian al empezar el partido.
export const SPONSORS = [
  { name: 'MECHAS EL OTRO', sub: 'CON EL PATROCINIO DE', line: 'Con el patrocinio de Mechas el Otro.' },
  { name: 'LÁCTEOS BARMELAS', sub: 'PRUEBA EL MEJOR QUESO BARMELAS', line: 'Lácteos Barmelas: prueba el mejor queso Barmelas.' },
  { name: 'MASMELOS JALO', sub: 'DULCE COMO EL BARRIO', line: 'Masmelos Jalo.' },
  { name: 'AREPA NOCHAS', sub: 'AREPAS PARA TODA LA CANCHA', line: 'Arepa Nochas.' },
  { name: 'PANADERÍA LA OCHO', sub: 'LOS MEJORES PAN OCHOS DE LA CIUDAD', line: 'Panadería la Ocho: los mejores pan ochos de la ciudad.' },
];

// Perfiles de cuerpo: los grandes aguantan y pegan más; los hábiles corren y controlan mejor.
export const SIZE_PROFILES = {
  big: {
    label: 'GRANDE', scale: 1.11,
    hp: 145, damage: 1.22, damageTaken: 0.84, knockResist: 0.72, stunResist: 0.84,
    baseSpeed: 5.85, sprintSpeed: 8.10, accel: 9.5, turn: 11.5,
    staminaDrain: 29, staminaRegen: 17, chargeRate: 0.90, shotPower: 1.12,
    control: 1.07, tackleCd: 1.12,
  },
  normal: {
    label: '', scale: 1,
    hp: 120, damage: 1, damageTaken: 1, knockResist: 1, stunResist: 1,
    baseSpeed: 6.15, sprintSpeed: 8.55, accel: 11, turn: 14,
    staminaDrain: 25, staminaRegen: 19, chargeRate: 1, shotPower: 1,
    control: 1, tackleCd: 1,
  },
  small: {
    label: 'HÁBIL', scale: 0.89,
    hp: 100, damage: 0.90, damageTaken: 1.08, knockResist: 1.12, stunResist: 1.08,
    baseSpeed: 6.55, sprintSpeed: 9.10, accel: 13, turn: 17,
    staminaDrain: 21, staminaRegen: 23, chargeRate: 1.15, shotPower: 0.92,
    control: 0.92, tackleCd: 0.88,
  },
};

// Colores por slot humano: así se distingue P1, P2, P3 y P4 aunque
// compartan equipo. El marcador 3D y la tarjeta usan el mismo color.
export const SLOT_COLORS = [0x4b8cff, 0xffd23f, 0xff5b8d, 0x9bff5a];
export const SLOT_CSS = ['#4b8cff', '#ffd23f', '#ff5b8d', '#9bff5a'];

export const TEAMS = [
  {
    id: 0,
    name: 'ROJOS ABERICANOS',
    short: 'ROJOS',
    color: 0xe8352f,
    dark: 0x8f1512,
    light: 0xff6a5e,
    accent: 0xffd23f,
    css: '#ff4b42',
    cssDark: '#7d1210',
    attack: 1, // ataca hacia +X
  },
  {
    id: 1,
    name: 'AZULES SML',
    short: 'AZULES',
    color: 0x2f6df6,
    dark: 0x123a8f,
    light: 0x6fa2ff,
    accent: 0x38e8ff,
    css: '#4b8cff',
    cssDark: '#10276b',
    attack: -1, // ataca hacia -X
  },
];

// Cada equipo: 4 jugadores de campo + 1 arquero.
// Cada plantel mezcla GRANDES (fuerza y aguante) y HÁBILES (velocidad y control).
export const ROSTER = [
  [
    {
      name: 'VITOR TOLO', full: 'Vitor Tolo', kind: 'vitor', size: 'big', bodyType: 'normal',
      skin: 0xe0b088, hair: 0x24170f, eyeColor: 0x3a2416,
      acc: 'gorra', accColor: 0xffd23f, hairStyle: 'straight', build: 1.07,
      shirt: 0xe8352f, shorts: 0x1b2436, socks: 0xf4f4f4, shoe: 0xf5f5f5, shoeAccent: 0xffd23f,
      mustache: true, number: 7,
    },
    {
      name: 'JORGE NITALES', full: 'Jorge Nitales', kind: 'jorge', size: 'small', bodyType: 'thin',
      skin: 0x4b2d1d, hair: 0x17110c, eyeColor: 0x2d2018,
      acc: 'visor', accColor: 0x38e8ff, hairStyle: 'receding', build: 0.98,
      shirt: 0xe8352f, shorts: 0x3a4759, socks: 0xf4f4f4, shoe: 0x5c6b7a, shoeAccent: 0x38e8ff,
      visor: true, number: 3,
    },
    {
      name: 'JUANCA CORRALES', full: 'Juanca Corrales', kind: 'juanca', size: 'normal', bodyType: 'normal',
      skin: 0xf2c9a7, hair: 0x4a3524, eyeColor: 0x3d2a1c,
      acc: 'auriculares', accColor: 0x222831, hairStyle: 'bald', build: 0.98,
      shirt: 0xe8352f, shorts: 0x1f2a44, socks: 0xf4f4f4, shoe: 0x2e8b57, shoeAccent: 0xff5b8d,
      tie: true, number: 11,
    },
    {
      name: 'ANDRES BRAVOLAS', full: 'Andres Bravolas', kind: 'andres', size: 'big', bodyType: 'fat',
      skin: 0x7a4a33, hair: 0x17110c, eyeColor: 0x2a1a12,
      acc: 'ninguno', accColor: 0xffd23f, hairStyle: 'short', build: 1.12,
      shirt: 0xe8352f, shorts: 0x1b2436, socks: 0xf4f4f4, shoe: 0xf5f5f5, shoeAccent: 0xffd23f,
      beard: true, number: 14,
    },
    {
      name: 'EDGAR GAJO', full: 'Edgar Gajo', kind: 'edgar', size: 'big', bodyType: 'fat', bench: true,
      skin: 0x6b3f28, hair: 0x120e0c, eyeColor: 0x4a2b20,
      acc: 'ninguno', accColor: 0x9aa0a8, hairStyle: 'afro', build: 1.02,
      shirt: 0xe8352f, shorts: 0x2b2b38, socks: 0xf4f4f4, shoe: 0x8a5a2b, shoeAccent: 0xf4f4f4,
      glasses: true, beard: true, number: 10,
    },
    {
      name: 'LOLA MERA', full: 'Lola Mera', kind: 'lola', gk: true, size: 'small', bodyType: 'normal', gender: 'female',
      skin: 0x3f2619, hair: 0x141210, eyeColor: 0x2b3b70,
      acc: 'dreads', accColor: 0x38e8ff, hairStyle: 'afro', build: 1.0,
      shirt: 0xe8352f, shorts: 0x2b1a4a, socks: 0xf4f4f4, shoe: 0x38e8ff, shoeAccent: 0xffffff,
      number: 1,
    },
  ],
  [
    {
      name: 'CILIA PRETEL GALLO', full: 'Cilia Pretel Gallo', kind: 'cilia', size: 'small', bodyType: 'thin', gender: 'female',
      skin: 0xffe0c8, hair: 0x8a2f3d, eyeColor: 0x4a2b20,
      acc: 'ruleros', accColor: 0xff77c8, hairStyle: 'straight', build: 0.94,
      shirt: 0x2f6df6, shorts: 0x2b2b38, socks: 0xf4f4f4, shoe: 0xff77c8, shoeAccent: 0xffffff,
      glasses: true, number: 8,
    },
    {
      name: 'DAVINCHO CHITO', full: 'Davincho Chito', kind: 'davincho', size: 'normal', bodyType: 'normal',
      skin: 0x392317, hair: 0x0f0c0a, eyeColor: 0x2a1a10,
      acc: 'gorra', accColor: 0x38e8ff, hairStyle: 'afro', build: 1.01,
      shirt: 0x2f6df6, shorts: 0x171d2b, socks: 0xf4f4f4, shoe: 0xffd23f, shoeAccent: 0xffffff,
      glasses: true, beard: true, number: 9,
    },
    {
      name: 'ELSA POLINDO', full: 'Elsa Polindo', kind: 'elsa', size: 'small', bodyType: 'thin', gender: 'female',
      skin: 0xffe6d0, hair: 0xd8dce2, eyeColor: 0x5a3b2a,
      acc: 'rodete', accColor: 0x9aa0a8, hairStyle: 'long', build: 0.95,
      shirt: 0x2f6df6, shorts: 0x2b2b38, socks: 0xf4f4f4, shoe: 0x8a5a2b, shoeAccent: 0xf4f4f4,
      glasses: true, number: 10,
    },
    {
      name: 'AQUILES CASTRO', full: 'Aquiles Castro', kind: 'aquiles', size: 'big', bodyType: 'fat',
      skin: 0x4e2f20, hair: 0x141414, eyeColor: 0x1a120e,
      acc: 'mascara', accColor: 0x38e8ff, hairStyle: 'bald', build: 1.05,
      shirt: 0x2f6df6, shorts: 0x101623, socks: 0xf4f4f4, shoe: 0x38e8ff, shoeAccent: 0xffd23f,
      mask: true, number: 5,
    },
    {
      name: 'ROSA MESA', full: 'Rosa Mesa', kind: 'rosa', gk: true, size: 'big', bodyType: 'fat', gender: 'female',
      skin: 0x7a4a33, hair: 0x1a120e, eyeColor: 0x2f5d2a,
      acc: 'orejas', accColor: 0x38e8ff, hairStyle: 'afro', build: 1.0,
      shirt: 0x2f6df6, shorts: 0x1b2440, socks: 0xf4f4f4, shoe: 0x38e8ff, shoeAccent: 0xffffff,
      number: 1,
    },
  ],
];

// ============================================================
//  Equipos seleccionables
// ============================================================
const STYLE_VERDE = {
  name: 'VERDES PANADERAS', short: 'VERDES',
  color: 0x2fa84f, dark: 0x145c2a, light: 0x7dff9a,
  accent: 0xffd23f, css: '#3fbf63', cssDark: '#145c2a',
};
const STYLE_AMARILLO = {
  name: 'AMARILLOS BUCARACHESTER', short: 'AMARILLOS',
  color: 0xffd23f, dark: 0x8a6a00, light: 0xffe98a,
  accent: 0x2f6df6, css: '#ffd23f', cssDark: '#8a6a00',
};
const STYLE_ROSA = {
  name: 'ROSADAS PAISA FE', short: 'PAISA FE',
  color: 0xff5b8d, dark: 0x8f1d47, light: 0xff9fbd,
  accent: 0x38e8ff, css: '#ff5b8d', cssDark: '#8f1d47',
};
const STYLE_NARANJA = {
  name: 'NARANJAS CALLEJERAS', short: 'NARANJAS',
  color: 0xff8a2a, dark: 0x8a3d00, light: 0xffc46b,
  accent: 0xffffff, css: '#ff8a2a', cssDark: '#8a3d00',
};
const STYLE_MORADO = {
  name: 'MORADOS DEL BARRIO', short: 'MORADOS',
  color: 0x8b5cf6, dark: 0x3b1d7a, light: 0xc4b5fd,
  accent: 0x38e8ff, css: '#8b5cf6', cssDark: '#3b1d7a',
};
const STYLE_DORADO = {
  name: 'DORADOS DEL CHOCO', short: 'DORADOS',
  color: 0xffb703, dark: 0x8a5a00, light: 0xffe08a,
  accent: 0x1b2440, css: '#ffb703', cssDark: '#8a5a00',
};

const NEW_SKINS = [0x4b2d1d, 0xffe0c8, 0x6b3f28, 0xf2c9a7, 0x3a2318, 0xc98d63, 0xffe6d0, 0x5c3622];
const NEW_HAIRS = [0x24170f, 0x2a1a12, 0x3a2416, 0x17110c, 0x141414, 0x8a2f3d, 0xd8dce2];
let newPlayerSeq = 0;
function makeNewPlayer(name, team, opts = {}) {
  const i = newPlayerSeq++;
  return {
    name: name.toUpperCase(), full: name, kind: 'callejero',
    skin: opts.skin ?? NEW_SKINS[i % NEW_SKINS.length],
    hair: opts.hair ?? NEW_HAIRS[i % NEW_HAIRS.length],
    eyeColor: 0x2a1a12,
    acc: opts.acc || 'ninguno', accColor: opts.accColor || team.accent,
    hairStyle: opts.hairStyle || 'short', build: opts.build || 1,
    size: opts.size || 'normal', bodyType: opts.bodyType || 'normal',
    shirt: team.color, shorts: team.dark, socks: 0xf4f4f4,
    shoe: opts.shoe || 0x2a2f38, shoeAccent: opts.shoeAccent || team.accent,
    glasses: !!opts.glasses, beard: !!opts.beard, mustache: !!opts.mustache,
    number: opts.number ?? ((i % 11) + 2), gk: !!opts.gk, gender: opts.gender || 'male',
  };
}

const VERDE_ROSTER = [
  makeNewPlayer('Hetor Toleado Rico', STYLE_VERDE, { bodyType: 'fat', hairStyle: 'receding', hair: 0x2a1a12, skin: 0xd0a37c, number: 7, mustache: true, build: 1.04, size: 'big' }),
  makeNewPlayer('Juan Erexion', STYLE_VERDE, { bodyType: 'thin', hair: 0x100c0a, skin: 0x3f2519, number: 10, glasses: true, hairStyle: 'afro', size: 'small' }),
  makeNewPlayer('Larry Capija', STYLE_VERDE, { bodyType: 'normal', hairStyle: 'bald', hair: 0x4a2f1c, skin: 0xf7d3b5, number: 5, beard: true, size: 'normal' }),
  makeNewPlayer('Larry Canonga', STYLE_VERDE, { bodyType: 'fat', hairStyle: 'straight', hair: 0x120e0c, skin: 0x5c3622, number: 9, build: 1.06, size: 'big' }),
  makeNewPlayer('Mari Conazo', STYLE_VERDE, { bodyType: 'normal', hair: 0x2a1a12, skin: 0xffe3cc, number: 1, gk: true, hairStyle: 'long', build: 0.95, size: 'small' , gender: 'female'}),
];
const AMARILLO_ROSTER = [
  makeNewPlayer('Elver Gadura', STYLE_AMARILLO, { bodyType: 'fat', hairStyle: 'afro', hair: 0x0d0b0a, skin: 0x3a2318, number: 7, mustache: true, size: 'big' }),
  makeNewPlayer('Steven Oso', STYLE_AMARILLO, { bodyType: 'fat', hair: 0x6b4a2e, skin: 0xffe0c4, number: 3, glasses: true, hairStyle: 'straight', size: 'big' }),
  makeNewPlayer('Luchin Bolanos', STYLE_AMARILLO, { bodyType: 'thin', hairStyle: 'bald', hair: 0x0b0a09, skin: 0x2f1c14, number: 11, build: 1.02, size: 'small' }),
  makeNewPlayer('Gabriel Cholillo', STYLE_AMARILLO, { bodyType: 'normal', hairStyle: 'receding', hair: 0x24170f, skin: 0xb57a52, number: 9, beard: true, size: 'normal' }),
  makeNewPlayer('Yola Rayo', STYLE_AMARILLO, { bodyType: 'thin', hair: 0x1a120e, skin: 0x8a5738, number: 1, gk: true, hairStyle: 'bun', build: 0.96, size: 'small' , gender: 'female'}),
];
const ROSA_ROSTER = [
  makeNewPlayer('Benito Camelo', STYLE_ROSA, { bodyType: 'thin', hairStyle: 'straight', hair: 0x3a2416, skin: 0xffead4, number: 9, glasses: true, size: 'small' }),
  makeNewPlayer('Robert Galarga', STYLE_ROSA, { bodyType: 'fat', hairStyle: 'afro', hair: 0x100c0a, skin: 0x3c2318, number: 10, mustache: true, size: 'big' }),
  makeNewPlayer('Elsa Capunta', STYLE_ROSA, { bodyType: 'fat', hair: 0x1a120e, skin: 0xd9a077, number: 1, gk: true, hairStyle: 'long', build: 0.95, size: 'big', gender: 'female' }),
  makeNewPlayer('Yositoko Tukuka', STYLE_ROSA, { bodyType: 'normal', hairStyle: 'bun', hair: 0x0d0b0a, skin: 0x3a2418, number: 5, size: 'normal', gender: 'female' }),
  makeNewPlayer('Ailen Tejas', STYLE_ROSA, { bodyType: 'thin', hair: 0x18110c, skin: 0xffe4cf, number: 3, hairStyle: 'straight', size: 'small', gender: 'female' }),
];
const MORADO_ROSTER = [
  makeNewPlayer('Elba Ginon', STYLE_MORADO, { bodyType: 'thin', hair: 0x14100c, skin: 0x6b3f28, number: 7, hairStyle: 'long', size: 'small', gender: 'female' }),
  makeNewPlayer('Elvio Lao', STYLE_MORADO, { bodyType: 'normal', hairStyle: 'receding', hair: 0x1a120e, skin: 0xc98d63, number: 10, beard: true, size: 'normal' }),
  makeNewPlayer('Kerry Copito', STYLE_MORADO, { bodyType: 'thin', hairStyle: 'straight', hair: 0x24170f, skin: 0xf7d2b2, number: 5, glasses: true, size: 'small', gender: 'female' }),
  makeNewPlayer('Zoila Cerda', STYLE_MORADO, { bodyType: 'fat', hairStyle: 'afro', hair: 0x0d0b0a, skin: 0x3a2318, number: 9, size: 'big', gender: 'female' }),
  makeNewPlayer('Monica Galindo', STYLE_MORADO, { bodyType: 'fat', hair: 0x2a1a12, skin: 0x5e3a24, number: 1, hairStyle: 'bun', size: 'big', gk: true, gender: 'female' }),
];
const DORADO_ROSTER = [
  makeNewPlayer('Paco Gerte', STYLE_DORADO, { bodyType: 'fat', hairStyle: 'afro', hair: 0x0e0c0a, skin: 0x4b2d1d, number: 7, mustache: true, size: 'big' }),
  makeNewPlayer('Rosa Melpito', STYLE_DORADO, { bodyType: 'thin', hair: 0x120e0c, skin: 0xd9a077, number: 10, hairStyle: 'long', size: 'small', gender: 'female' }),
  makeNewPlayer('Susana Oria', STYLE_DORADO, { bodyType: 'normal', hairStyle: 'straight', hair: 0x2a1a12, skin: 0x8a5738, number: 5, size: 'normal', gender: 'female' }),
  makeNewPlayer('Teodoro Elano', STYLE_DORADO, { bodyType: 'thin', hairStyle: 'bald', hair: 0x0d0b0a, skin: 0x3a2418, number: 9, glasses: true, size: 'small' }),
  makeNewPlayer('Rosa Melcacho', STYLE_DORADO, { bodyType: 'fat', hair: 0x18110c, skin: 0xc98d63, number: 1, hairStyle: 'bun', size: 'big', gk: true, gender: 'female' }),
];
const NARANJA_ROSTER = [
  makeNewPlayer('Alma Marcela Gozo', STYLE_NARANJA, { bodyType: 'normal', hairStyle: 'bun', hair: 0x0e0c0a, skin: 0x5a3521, number: 7, size: 'normal', gender: 'female' }),
  makeNewPlayer('Ema Maria Rico', STYLE_NARANJA, { bodyType: 'thin', hair: 0x0c0a09, skin: 0x342017, number: 10, hairStyle: 'long', size: 'small', gender: 'female' }),
  makeNewPlayer('Ana Lisa Melano', STYLE_NARANJA, { bodyType: 'normal', hairStyle: 'straight', hair: 0x2a1a12, skin: 0xf7d2b2, number: 5, size: 'normal', gender: 'female' }),
  makeNewPlayer('Cesar Noso', STYLE_NARANJA, { bodyType: 'fat', hairStyle: 'afro', hair: 0x1a120e, skin: 0x5a3521, number: 9, mustache: true, size: 'big' }),
  makeNewPlayer('Debora Melo', STYLE_NARANJA, { bodyType: 'fat', hair: 0x120e0c, skin: 0x5e3a24, number: 1, gk: true, hairStyle: 'bun', size: 'big', gender: 'female' }),
];


export const TEAM_PRESETS = [
  { ...TEAMS[1], roster: ROSTER[1] },              // Azules SML
  { ...TEAMS[0], roster: ROSTER[0] },              // Rojos Abericanos
  { ...STYLE_VERDE, roster: VERDE_ROSTER },        // Verdes Panaderas
  { ...STYLE_AMARILLO, roster: AMARILLO_ROSTER },  // Amarillos Bucarachester
  { ...STYLE_ROSA, roster: ROSA_ROSTER },          // Rosadas Paisa Fe
  { ...STYLE_NARANJA, roster: NARANJA_ROSTER },    // Naranjas Callejeras
  { ...STYLE_MORADO, roster: MORADO_ROSTER },      // Morados del Barrio
  { ...STYLE_DORADO, roster: DORADO_ROSTER },      // Dorados del Choco
];

export const VENUES = [
  { id: 'mercayork', name: 'MercaYork', full: 'MERCA YORK', sub: 'La capital del rebusque' },
  { id: 'popayork', name: 'PopaYork', full: 'POPA YORK', sub: 'La ciudad blanca' },
  { id: 'caucanistan', name: 'Caucanistan', full: 'CAUCANISTAN', sub: 'Corazón de montaña' },
  { id: 'guatarilla', name: 'Guatarilla', full: 'GUATARILLA', sub: 'Fiestas de mi pueblo' },
  { id: 'tuquerres', name: 'Tuquerres', full: 'TUQUERRES', sub: 'Tierra de volcanes' },
  { id: 'pichinguillo', name: 'Pichinguillo', full: 'PICHINGUILLO', sub: 'Calor de pueblo' },
  { id: 'elchochal', name: 'El Chochal', full: 'EL CHOCHAL', sub: 'Finca, guadua y fútbol' },
  { id: 'palogrande', name: 'Palo Grande', full: 'PALO GRANDE', sub: 'La cancha del palo' },
];

export const GOAL_PHRASES = [
  '¡Sacalo marrano!',
  '¡Yo ya me chume!',
  '¡Bienvenidos a la Patria Milagro!',
  '¡Hoy me emborracho, picho y peleo!',
  '¡Te comiste ese gol con papas a la francesa y salsa rosada!',
  '¡Sacale la una!',
  '¡Hetor Tolazo...!',
  '¡Tócámela a ver, Gabriel!',
  '¡Sácamela a ver, Gabriel!',
  '¡Pónemela a ver, Gabriel!',
  '¡Muéstramela a ver, Gabriel!',
  '¡Métemela a ver, Gabriel!',
  '¡Ven a Mbappé y se hacen popó!',
  '¡Manos de mantequilla!',
  '¡Se chumó hasta la pecueca!',
  '¡Le rebota una mortadela en las patas!',
  '¡Cristo Lolaver!',
  '¡Verdad de Cristo!',
  '¡Un diablo se cayó al agua!',
  '¡Messi Medio sin Chumar!',
  '¡Messi Medio sin Campurrear!',
  '¡Boris el Animal!',
  '¡Ese gol lo gritó hasta el perro!',
  '¡La clavó donde el arquero no madruga!',
  '¡Eso fue un misil con arepa!',
  '¡Se cayó el estadio y el arquero también!',
  '¡Le pegó con ganas de cobrar quincena!',
  '¡Hasta el palo se quedó mirando!',
  '¡Gol de barrio, con polvo y todo!',
  '¡Se metió como el bus en hora pico!',
  '¡La puso en el único hueco que había!',
];

export const ITEMS = {
  martillo: {
    id: 'martillo', name: 'Martillo', emoji: '🔨', color: '#ffb347',
    uses: 2, cooldown: 0.55, range: 2.35, arc: Math.PI * 0.85,
    knock: 9.5, stun: 1.25, damage: 34, anim: 'swing', sound: 'hammer',
    desc: 'Mazazo con onda de choque. También manda la pelota a la luna.',
  },
  cadena: {
    id: 'cadena', name: 'Cadena', emoji: '⛓️', color: '#b9c3d1',
    uses: 3, cooldown: 0.45, range: 3.3, arc: Math.PI * 0.5,
    knock: 3.5, stun: 0.45, damage: 12, slow: 2.3, anim: 'whip', sound: 'chain',
    desc: 'Látigo de eslabones: enreda y frena al rival por 2 segundos.',
  },
  extintor: {
    id: 'extintor', name: 'Extintor', emoji: '🧯', color: '#ff5b4a',
    uses: 2, cooldown: 0.7, range: 3.6, arc: Math.PI * 0.55,
    knock: 6.5, stun: 0.35, damage: 10, smoke: true, anim: 'spray', sound: 'spray',
    desc: 'Nube de polvo: empuja a todos y deja humo en la cancha.',
  },
  silla: {
    id: 'silla', name: 'Silla', emoji: '🪑', color: '#ff8a3d',
    uses: 1, cooldown: 0.8, range: 2.05, arc: Math.PI * 0.95,
    knock: 13, stun: 1.9, damage: 48, anim: 'smash', sound: 'chair', breakable: true,
    desc: 'Sillazo de barrio. Se rompe, pero vale cada astilla.',
  },
  casco: {
    id: 'casco', name: 'Casco', emoji: '🪖', color: '#9be564',
    uses: 1, cooldown: 0.4, range: 1.7, arc: Math.PI * 0.8,
    knock: 5.5, stun: 0.7, damage: 0, equip: 12, anim: 'headbutt', sound: 'helmet',
    desc: 'Te lo pones: aguanta un golpe y después sirve de cabezazo.',
  },
  palo: {
    id: 'palo', name: 'Palo Grueso', emoji: '🏏', color: '#c98b4b',
    uses: 3, cooldown: 0.4, range: 2.9, arc: Math.PI * 0.42,
    knock: 7, stun: 0.85, damage: 22, anim: 'poke', sound: 'stick',
    desc: 'Alcance largo y castigo corto. El clásico palo grueso del patio.',
  },
  pavo: {
    id: 'pavo', name: 'Presa de Pavo (Muslo)', emoji: '🍗', color: '#d4924a',
    uses: 2, cooldown: 0.55, range: 2.5, arc: Math.PI * 0.75,
    knock: 7.5, stun: 1.0, damage: 26, anim: 'swing', sound: 'hit', ballPower: 14,
    desc: 'Muslo de pavo bien cargado: pega como mazo y alimenta la fiesta.',
  },
  bolillo: {
    id: 'bolillo', name: 'Bolillo de Tombo', emoji: '🪵', color: '#d0a25a',
    uses: 3, cooldown: 0.45, range: 2.7, arc: Math.PI * 0.45,
    knock: 8.5, stun: 1.0, damage: 32, anim: 'swing', sound: 'baton', ballPower: 18,
    desc: 'Macana de tombo: madera dura, alcance medio y planazo con autoridad.',
  },
  pepino: {
    id: 'pepino', name: 'Pepino Cohombro Grande', emoji: '🥒', color: '#4caf50',
    uses: 2, cooldown: 0.55, range: 2.7, arc: Math.PI * 0.8,
    knock: 8, stun: 1.1, damage: 28, anim: 'swing', sound: 'pepino', ballPower: 14,
    desc: 'Cohombro gigante: pega fuerte, incomoda y peligra el ortencio.',
  },
  mortadela: {
    id: 'mortadela', name: 'Mortadela', emoji: '🥩', color: '#ff8fa3',
    uses: 2, cooldown: 0.65, range: 10, arc: Math.PI * 0.5,
    knock: 5.5, stun: 1.1, damage: 20, anim: 'throw', sound: 'hit',
    desc: 'Embutido volador: pega a distancia y rebota en las patas.',
  },
  taser: {
    id: 'taser', name: 'Taser', emoji: '⚡', color: '#ffe14a',
    uses: 3, cooldown: 0.55, range: 2.7, arc: Math.PI * 0.7,
    knock: 2.2, stun: 1.8, damage: 20, zap: true, anim: 'zap', sound: 'zap',
    desc: 'Electrocutá al rival por un instante. Solo un instante. Bueno, dos.',
  },
  chancla: {
    id: 'chancla', name: 'Chancla', emoji: '🩴', color: '#38e8ff',
    uses: 5, cooldown: 0.28, range: 2.2, arc: Math.PI * 0.7,
    knock: 4.2, stun: 0.55, damage: 14, anim: 'slap', sound: 'slap', ballPower: 12,
    desc: 'El chancletazo clásico: rapidito, humillante y con poco daño.',
  },
  ladrillo: {
    id: 'ladrillo', name: 'Ladrillo', emoji: '🧱', color: '#c0543a',
    uses: 1, cooldown: 0.85, range: 2.0, arc: Math.PI * 0.85,
    knock: 12, stun: 1.5, damage: 42, anim: 'smash', sound: 'brick', ballPower: 18,
    desc: 'Pesado y brutal. Un solo ladrillazo y se acabó la discusión.',
  },
  pescado: {
    id: 'pescado', name: 'Pescado', emoji: '🐟', color: '#8fb8d8',
    uses: 3, cooldown: 0.45, range: 2.7, arc: Math.PI * 0.55,
    knock: 5.2, stun: 0.9, damage: 24, slow: 1.1, anim: 'swing', sound: 'fish', ballPower: 13,
    desc: 'Pescado de la plaza: pega rico y deja al rival con olor y freno.',
  },
  sarten: {
    id: 'sarten', name: 'Sartén', emoji: '🍳', color: '#c9d1dc',
    uses: 2, cooldown: 0.65, range: 2.4, arc: Math.PI * 0.8,
    knock: 9.5, stun: 1.25, damage: 36, anim: 'swing', sound: 'pan', ballPower: 20,
    desc: 'Sartenazo de hierro. Hace ruido, deja marca y manda la pelota lejos.',
  },
  manguera: {
    id: 'manguera', name: 'Manguera', emoji: '🪢', color: '#38d18a',
    uses: 4, cooldown: 0.45, range: 3.8, arc: Math.PI * 0.45,
    knock: 8, stun: 0.3, damage: 8, slow: 0.6, anim: 'whip', sound: 'hose', ballPower: 6,
    desc: 'Alcance largo y poco daño: empuja, moja y deja la cancha resbalosa.',
  },
  rastrillo: {
    id: 'rastrillo', name: 'Rastrillo', emoji: '🧑‍🌾', color: '#b07a4a',
    uses: 3, cooldown: 0.5, range: 3.0, arc: Math.PI * 0.5,
    knock: 6, stun: 0.9, damage: 18, anim: 'poke', sound: 'rake', ballPower: 9,
    desc: 'Rastrillazo de jardín: peina al rival y le deja la pelota servida.',
  },
  globo: {
    id: 'globo', name: 'Globo de Agua', emoji: '💧', color: '#38bdf8',
    uses: 2, cooldown: 0.6, range: 4.2, arc: Math.PI * 0.9,
    knock: 5.5, stun: 0.6, damage: 8, slow: 1.5, anim: 'throw', sound: 'splash', ballPower: 7,
    desc: 'Globo de agua: moja, empuja y deja resbaladizo al rival.',
  },
  bomba: {
    id: 'bomba', name: 'Bomba de Humo', emoji: '💣', color: '#9ca3af',
    uses: 2, cooldown: 0.7, range: 4.4, arc: Math.PI,
    knock: 3.5, stun: 1.1, damage: 4, slow: 0.5, anim: 'throw', sound: 'smoke', ballPower: 5,
    desc: 'Bomba de humo: nube espesa que aturde y desorienta.',
  },
  bocina: {
    id: 'bocina', name: 'Bocina', emoji: '📣', color: '#ffd23f',
    uses: 2, cooldown: 0.75, range: 4.2, arc: Math.PI * 2,
    knock: 8.2, stun: 1.25, damage: 12, anim: 'shout', sound: 'horn', ballPower: 18,
    desc: 'Bocinazo de barrio: aturde a todos los que estén cerca y empuja la pelota y a los rivales.',
  },
  banana: {
    id: 'banana', name: 'Cáscara de Plátano', emoji: '🍌', color: '#ffe14a',
    uses: 2, cooldown: 0.55, range: 4.6, arc: Math.PI * 0.85,
    knock: 1.5, stun: 1.25, damage: 0, slow: 0, anim: 'throw', sound: 'hit', ballPower: 2,
    desc: 'La tirás al piso: queda ahí un rato y hace resbalar al que la pise.',
  },
  cruceta: {
    id: 'cruceta', name: 'Cruceta', emoji: '🛠️', color: '#b8c2d0',
    uses: 3, cooldown: 0.62, range: 2.85, arc: Math.PI * 0.55,
    knock: 11, stun: 1.35, damage: 38, anim: 'swing', sound: 'wrench', ballPower: 17,
    desc: 'Llave de cruz para desmontar llantas: pesada, metálica y con planazo que manda la pelota lejos.',
  },
};

export const ITEM_POOL = [
  'martillo', 'cadena', 'extintor', 'silla', 'casco', 'palo', 'pavo', 'taser', 'mortadela',
  'chancla', 'ladrillo', 'pescado', 'sarten', 'manguera', 'rastrillo', 'bolillo', 'pepino',
  'globo', 'bomba', 'banana', 'bocina', 'cruceta',
];

// Teclado para 4 jugadores. El gamepad Xbox usa el esquema FIFA:
// A pase corto · B centro / planchazo / objeto · X disparo / cubrirse · Y pase largo / sale el arquero.
export const KEYMAPS = [
  {
    join: 'Space', shoot: 'Space', short: 'KeyE', long: 'KeyR', cross: 'KeyQ', sprint: 'ShiftLeft', switch: 'KeyF',
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
    label: 'WASD',
    shootLabel: 'ESPACIO', shortLabel: 'E', longLabel: 'R', crossLabel: 'Q', sprintLabel: 'SHIFT',
  },
  {
    join: 'Period', shoot: 'Period', short: 'Comma', long: 'ShiftRight', cross: 'Slash', sprint: 'ControlRight', switch: 'Backslash',
    up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
    label: 'FLECHAS',
    shootLabel: 'PUNTO', shortLabel: ',', longLabel: 'RSHIFT', crossLabel: '/', sprintLabel: 'RCTRL',
  },
  {
    join: 'KeyU', shoot: 'KeyU', short: 'KeyO', long: 'KeyY', cross: 'KeyP', sprint: 'KeyH', switch: 'KeyN',
    up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL',
    label: 'IJKL',
    shootLabel: 'U', shortLabel: 'O', longLabel: 'Y', crossLabel: 'P', sprintLabel: 'H',
  },
  {
    join: 'Numpad0', shoot: 'Numpad0', short: 'Numpad1', long: 'Numpad2', cross: 'Numpad3', sprint: 'Numpad7', switch: 'NumpadAdd',
    up: 'Numpad8', down: 'Numpad5', left: 'Numpad4', right: 'Numpad6',
    label: 'NUMPAD',
    shootLabel: 'NUM0', shortLabel: 'NUM1', longLabel: 'NUM2', crossLabel: 'NUM3', sprintLabel: 'NUM7',
  },
];

export const BANNERS = {
  gol: [
    '¡GOOOL DE {p}!', '¡{p} LA CLAVÓ AL ÁNGULO!', '¡QUÉ GOLAZO, {p}!',
    '¡{p} ROMPIÓ LA RED!', '¡ENTRÓ COMO TREN, {p}!',
  ],
  golPropio: [
    '¡GOL EN PROPIA DE {p}!', '¡{p} LA EMPUJÓ PARA ADENTRO!', '¡AY, {p}! ¡EN TU ARCO!',
  ],
  martillo: ['¡MARTILLAZO DE {p}!', '¡{p} REPARTIÓ ALUMBRADO!', '¡PLOMO Y MARTILLO, {p}!'],
  cadena: ['¡CADENAZO DE {p}!', '¡{p} LO DEJÓ ATADO!', '¡ESCLAVO DE LA CADENA, {p}!'],
  extintor: ['¡{p} LO LLENÓ DE POLVO!', '¡FFFFSSHHH, {p}!', '¡{p} APAGÓ AL RIVAL!'],
  silla: ['¡SILLAZO DE {p}!', '¡{p} TIRÓ LA SILLA!', '¡SE ROMPIÓ TODA, {p}!'],
  casco: ['¡{p} SE PUSO EL CASCO!', '¡CABEZAZO CON CASCO, {p}!', '¡{p} ANDA BLINDADO!'],
  palo: ['¡PALO GRUESO DE {p}!', '¡{p} MIDIÓ EL ALCANCE!', '¡TOMA PALO GRUESO, {p}!'],
  pavo: ['¡PRESAZO DE {p}!', '¡{p} LE METIÓ EL MUSLO DE PAVO!', '¡QUÉ PRESA, {p}!'],
  bolillo: ['¡BOLILLAZO DE {p}!', '¡{p} SACÓ EL BOLILLO!', '¡TOMA MACANA, {p}!'],
  pepino: ['¡PEPINAZO DE {p}!', '¡{p} SACÓ EL PEPINO!', '¡CUIDADO CON ESE PEPINO, {p}!'],
  taser: ['¡{p} LO ELECTROCUTÓ!', '¡BZZZT! ¡{p} ANDA CON CORRIENTE!', '¡{p} LO DEJÓ TEMBLANDO!'],
  tackle: ['¡{p} BARRÓ LA CANCHA!', '¡{p} FUE CON TODO!', '¡QUÉ TACKLE, {p}!'],
  save: ['¡ATAJADAAA DE {p}!', '¡{p} VOLÓ Y LA SACÓ!', '¡MANOS DE TITANIO, {p}!'],
  poste: ['¡AL PALO!', '¡EL PALO SALVÓ AL ARQUERO!', '¡TRAVESAÑO Y AFUERA!'],
  afuera: ['¡A LA LUNA!', '¡SE FUE A BUSCAR EL COLECTIVO!', '¡NI CERCA, HERMANO!'],
  robo: ['¡{p} LE ROBÓ LA PELOTA!', '¡QUÉ ROBITO, {p}!'],
  perro: ['¡SE SOLTÓ CHOCOLATE!', '¡PERRO EN LA CANCHA!', '¡CHOCOLATE OTRA VEZ!'],
  streaker: ['¡SE METIÓ UN PELADO!', '¡UN PELADO EN LA CANCHA!', '¡AGARREN AL PELADO!'],
  abuela: ['¡SE METIÓ LA ABUELA!', '¡LA ABUELA EN LA CANCHA!', '¡AGARREN A LA ABUELA!'],
  bird: ['¡SE METIÓ EL PÁJARO QUEMA MAÍZ!', '¡SE METIÓ EL PÁJARO QUE MEA GARRAS!', '¡SE METIÓ EL PÁJARO QUE MEA BRASAS!', '¡SE METIÓ EL PÁJARO CON SUELAS!'],
  mortadela: ['¡MORTADELAZO DE {p}!', '¡{p} LE TIRÓ LA MORTADELA!', '¡LE REBOTÓ EN LAS PATAS!'],
  chancla: ['¡CHANCLETAZO DE {p}!', '¡ES QUE USTE LE PEGA MUY DURO CON ESA CHANCLA!', '¡SONÓ LA CHANCLA, {p}!'],
  ladrillo: ['¡LADRILLAZO DE {p}!', '¡{p} LE TIRÓ EL LADRILLO!', '¡LE DIO CON TODO, {p}!'],
  pescado: ['¡PESCADO PODRIDO DE {p}!', '¡{p} LE TIRÓ EL PESCADO!', '¡QUÉ PESCADO, {p}!'],
  sarten: ['¡SARTENAZO DE {p}!', '¡{p} LE DIO CON LA SARTÉN!', '¡SONÓ EL HIERRO, {p}!'],
  manguera: ['¡MANGUERAZO DE {p}!', '¡{p} LO MOJÓ TODO!', '¡AGUA VA, {p}!'],
  rastrillo: ['¡RASTRILLAZO DE {p}!', '¡{p} LE METIÓ EL RASTRILLO!', '¡QUEDÓ PEINADO, {p}!'],
  killed: ['¡{k} MANDÓ A {p} AL HOSPITAL!', '¡{p} NO SE LEVANTA MÁS!', '¡{k} LO BORRÓ DE LA CANCHA!', '¡{k} SE CHUMÓ A {p}!'],
  bocina: ['¡BOCINAZO DE {p}!', '¡{p} DESPERTÓ AL BARRIO ENTERO!', '¡CORNETA VA, {p}!'],
  cruceta: ['¡CRUCETAZO DE {p}!', '¡{p} LE METIÓ LA CRUCETA!', '¡LE DESMONTRÓ HASTA LAS LLANTAS, {p}!'],
  brutal: ['¡PLANCHAZO BRUTAL DE {p}!', '¡{p} FUE CON TODO!', '¡SE LLEVÓ TODO, {p}!'],
  cover: ['¡{p} SE CUBRE!', '¡AGUANTÁ, {p}!'],
  gkRush: ['¡SALE EL ARQUERO!', '¡EL ARQUERO VA CON TODO!'],
  inicio: ['¡A JUGAR!', '¡QUE EMPIECE EL DESCONTROL!', '¡SE VALE TODO, SIN PIEDAD!'],
};

export const COMMENTS = {
  pickup: ['¡{p} AGARRÓ {i}!', '¡{i} PARA {p}!', '¡{p} SE ARMA CON {i}!'],
  countdown: ['3', '2', '1'],
};

export const CAMERA_MODES = [
  { id: 'calle', name: 'CALLE' },
  { id: 'fifa', name: 'FIFA STREET' },
  { id: 'tv', name: 'TV' },
  { id: 'banda', name: 'BANDA' },
];
