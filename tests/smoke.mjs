// ============================================================
//  Pruebas de humo de TOLO CALLEJERO 3D (sin Android/Windows físico)
//  Uso: npm test  (requiere Chromium/Chrome y npm install)
// ============================================================
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? '/index.html' : urlPath;
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const chrome = process.env.CHROMIUM_PATH || ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].find((p) => fs.existsSync(p));
if (!chrome) { console.error('No se encontró Chromium/Chrome. Configurá CHROMIUM_PATH.'); process.exit(1); }

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required'],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`);
  if (!ok) process.exitCode = 1;
}
async function openPage(query = '?low=1&t=' + Date.now()) {
  const p = await browser.newPage();
  await p.setViewport({ width: 1200, height: 760 });
  p.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Permissions policy') && !m.text().includes('404')) errors.push('CONSOLE: ' + m.text());
  });
  await p.goto(base + '/index.html' + query, { waitUntil: 'domcontentloaded', timeout: 90000 });
  try {
    await p.waitForFunction('window.__TOLO__ && window.__TOLO__.game', { timeout: 60000 });
  } catch (e) {
    // Reintento único por si Chromium tarda en arrancar bajo carga.
    await p.goto(base + '/index.html' + query, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForFunction('window.__TOLO__ && window.__TOLO__.game', { timeout: 60000 });
  }
  await sleep(300);
  return p;
}

// 1) Arranque, carga, estadios y modos
let p = await openPage();
const boot = await p.evaluate(() => ({
  loadingHidden: document.getElementById('loading').classList.contains('hidden'),
  venues: [...new Set([...document.querySelectorAll('[data-setting="venue"]')].map((b) => b.dataset.value))],
  modes: [...document.querySelectorAll('[data-setting="mode"]')].map((b) => b.dataset.value),
  records: !!document.getElementById('records'),
  netBtn: !!document.getElementById('netBtn'),
}));
check('arranque y pantalla de carga', boot.loadingHidden);
check('8 estadios incluye Palo Grande', boot.venues.length === 8 && boot.venues.includes('palogrande'));
const bravolas = await p.evaluate(() => {
  const { game } = window.__TOLO__;
  const pl = game.players.find((x) => x.cfg.full === 'Andres Bravolas');
  const rosterText = document.getElementById('lineupsPreview')?.textContent || '';
  return {
    present: !!pl,
    team: pl?.teamId,
    bodyType: pl?.cfg.bodyType,
    size: pl?.cfg.size,
    skin: pl?.cfg.skin,
    build: pl?.cfg.build,
    active: game.players.filter((x) => x.teamId === 0).map((x) => x.cfg.full),
    rosterHas: rosterText.includes('Andres Bravolas'),
    benchTag: rosterText.includes('SUPLENTE'),
    edgarOnField: game.players.some((x) => x.cfg.full === 'Edgar Gajo'),
  };
});
check('nuevo jugador Andres Bravolas en Rojos Abericanos (gordo y moreno)', bravolas.present && bravolas.team === 0 && bravolas.bodyType === 'fat' && bravolas.size === 'big' && bravolas.skin === 0x7a4a33 && bravolas.build >= 1.1 && bravolas.active.includes('Andres Bravolas') && !bravolas.edgarOnField && bravolas.rosterHas && bravolas.benchTag, JSON.stringify(bravolas));
const teamsUi = await p.evaluate(() => ({
  cards: document.querySelectorAll('#teamsGrid0 .team-card').length,
  options: document.querySelectorAll('#netTeamA option').length,
}));
check('8 equipos seleccionables (incluye Morados y Dorados)', teamsUi.cards === 8 && teamsUi.options === 8, JSON.stringify(teamsUi));
const wizard = await p.evaluate(() => {
  const T = window.__TOLO__, { ui, game } = T;
  ui.openTeams();
  const s1 = {
    step1: !document.getElementById('teamsStep1').classList.contains('hidden'),
    step2: !document.getElementById('teamsStep2').classList.contains('hidden'),
    kicker: document.getElementById('teamsKicker').textContent,
  };
  document.getElementById('teamsNext').click();
  const s2 = {
    step1: !document.getElementById('teamsStep1').classList.contains('hidden'),
    step2: !document.getElementById('teamsStep2').classList.contains('hidden'),
    lineupCards: document.querySelectorAll('#lineupsPreview .lineup-card').length,
    lineupText: document.getElementById('lineupsPreview').textContent,
    kicker: document.getElementById('teamsKicker').textContent,
  };
  const click = (sel) => document.querySelector(sel).click();
  click('#teamsStep2 [data-setting="duration"][data-value="120"]');
  click('#teamsStep2 [data-setting="venue"][data-value="palogrande"]');
  click('#teamsStep2 [data-setting="weather"][data-value="lluvia"]');
  const picked = { duration: game.matchDuration, venue: game.venue, weather: game.weatherMode };
  const activeDur = document.querySelector('#teamsStep2 [data-setting="duration"][data-value="120"]').classList.contains('active');
  document.getElementById('teamsBack').click();
  const back = !document.getElementById('teamsStep1').classList.contains('hidden') && document.getElementById('teamsStep2').classList.contains('hidden');
  const hasPlay = !!document.getElementById('teamsPlay') && !document.getElementById('teamsPlay').disabled;
  ui.closeTeams();
  game.setDuration(180, false); game.setVenue('mercayork', false); game.setWeather('noche', false);
  return { s1, s2, picked, activeDur, back, hasPlay };
});
check('asistente de equipos: paso 1 equipos → paso 2 plantilla y partido', wizard.s1.step1 && !wizard.s1.step2 && wizard.s1.kicker.includes('PASO 1') && !wizard.s2.step1 && wizard.s2.step2 && wizard.s2.lineupCards === 2 && wizard.s2.lineupText.length > 60 && wizard.s2.kicker.includes('PASO 2') && wizard.picked.duration === 120 && wizard.picked.venue === 'palogrande' && wizard.picked.weather === 'lluvia' && wizard.activeDur && wizard.back && wizard.hasPlay, JSON.stringify(wizard));
const teamPicker = await p.evaluate(() => {
  const { ui, game } = window.__TOLO__;
  ui.openTeams();
  const orig = [...game.sideTeamIds];
  const showcase = document.getElementById('teamsShowcase');
  const showNames = [0, 1].map((side) => showcase.querySelectorAll('.sc-name')[side]?.textContent || '');
  const showcaseOk = showcase.querySelectorAll('.showcase-side').length === 2 && !!document.getElementById('teamsSwap');
  const target = [0, 1, 2, 3, 4, 5, 6, 7].find((i) => i !== orig[0]);
  document.querySelector(`#teamsGrid1 .team-card[data-team="${target}"]`).click();
  const pickedB = game.sideTeamIds[1] === target;
  const labelB = document.getElementById('teamEditorBtn').textContent.includes('EQUIPO B');
  document.getElementById('teamsSwap').click();
  const swapped = game.sideTeamIds[0] === target && game.sideTeamIds[1] === orig[0];
  document.getElementById('teamsSwap').click();
  if (game.sideTeamIds[1] !== orig[1]) document.querySelector(`#teamsGrid1 .team-card[data-team="${orig[1]}"]`).click();
  document.getElementById('teamsNext').click();
  document.getElementById('wizardStep1').click();
  const chipBack = !document.getElementById('teamsStep1').classList.contains('hidden') && document.getElementById('teamsStep2').classList.contains('hidden');
  ui.closeTeams();
  const restored = game.sideTeamIds[0] === orig[0] && game.sideTeamIds[1] === orig[1];
  const crests = !!document.querySelector('#sbCrestA svg') && !!document.querySelector('#sbCrestB svg');
  return { showcaseOk, showNames, pickedB, labelB, swapped, chipBack, restored, crests, orig, end: [...game.sideTeamIds] };
});
check('selector de equipos: escaparate, intercambio, foco por lado, chips y escudos en marcador', teamPicker.showcaseOk && teamPicker.showNames[0].length > 3 && teamPicker.showNames[1].length > 3 && teamPicker.pickedB && teamPicker.labelB && teamPicker.swapped && teamPicker.chipBack && teamPicker.restored && teamPicker.crests, JSON.stringify(teamPicker));
const textMigrate = await p.evaluate(() => {
  const { game } = window.__TOLO__;
  const prev = localStorage.getItem('tolo-settings');
  localStorage.setItem('tolo-settings', JSON.stringify({ settings: { subtitles: true }, settingsVersion: 1 }));
  game.audioSettings.subtitles = true;
  game.loadSettings();
  const subs = game.audioSettings.subtitles;
  const big = game.audioSettings.bigBanners;
  if (prev === null) localStorage.removeItem('tolo-settings'); else localStorage.setItem('tolo-settings', prev);
  game.audioSettings.subtitles = false;
  game.audioSettings.bigBanners = false;
  return { subs, big };
});
check('migración apaga textos de narración guardados por versiones anteriores', textMigrate.subs === false && textMigrate.big === false, JSON.stringify(textMigrate));
check('modos incluye Entrenamiento y Penales', boot.modes.includes('practice') && boot.modes.includes('penales'));
check('panel de récords y botón de red', boot.records && boot.netBtn);
const voiceCheck = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  if (!v.web || !window.speechSynthesis) return { skipped: true };
  const ss = window.speechSynthesis;
  const orig = ss.getVoices;
  const setVoices = (fn) => {
    try { ss.getVoices = fn; } catch (e) { /* probar defineProperty */ }
    try { Object.defineProperty(ss, 'getVoices', { value: fn, configurable: true }); } catch (e) { /* noop */ }
  };
  try {
    setVoices(() => [
      { name: 'Microsoft David - English (United States)', lang: 'en-US' },
      { name: 'Microsoft Zira - English (United States)', lang: 'en-US' },
    ]);
    v._loadVoices();
    const english = {
      voice: v.voice?.name || null,
      hasSpanish: v.hasSpanishVoice,
      info: v.getVoiceInfo(),
    };
    setVoices(() => [
      { name: 'Microsoft David - English (United States)', lang: 'en-US' },
      { name: 'Microsoft Sabina - Spanish (Mexico)', lang: 'es-MX' },
      { name: 'Microsoft Helena - Spanish (Spain)', lang: 'es-ES' },
    ]);
    v._loadVoices();
    const spanish = {
      voice: v.voice?.name || null,
      lang: v.voice?.lang || null,
      hasSpanish: v.hasSpanishVoice,
      info: v.getVoiceInfo(),
    };
    return { english, spanish };
  } finally {
    try { ss.getVoices = orig; } catch (e) { /* noop */ }
    try { Object.defineProperty(ss, 'getVoices', { value: orig, configurable: true }); } catch (e) { /* noop */ }
    v._loadVoices();
  }
});
check('voz en español: grabada, sin usar inglés y elige la voz española si existe', voiceCheck.skipped || (!voiceCheck.english.hasSpanish && voiceCheck.english.voice === null && voiceCheck.english.info.bank && voiceCheck.spanish.hasSpanish && voiceCheck.spanish.voice.includes('Sabina') && voiceCheck.spanish.lang === 'es-MX' && voiceCheck.spanish.info.spanish), JSON.stringify(voiceCheck));
const bankCheck = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const info = v.getVoiceInfo();
  const fixed = v.bank.resolve('¡A jugar!');
  const tpl = v.bank.resolve('¡Doblete de Vitor Tolo!');
  const goal = v.bank.resolve('¡Gooool de Jorge Nitales!');
  const pickup = v.bank.resolve('¡Vitor Tolo agarramela ver Gabriel Martillo!');
  const unknown = v.bank.resolve('Una frase inventada que no esta grabada.');
  return { bank: info.bank, clips: info.clips, templates: info.templates, fixed, tpl, goal, pickup, unknown };
});
check('voz grabada: frases fijas y plantillas se resuelven como clips sin TTS', bankCheck.bank && bankCheck.clips > 300 && bankCheck.templates > 50 && !!bankCheck.fixed?.length && bankCheck.tpl?.length >= 2 && bankCheck.goal?.length >= 2 && bankCheck.pickup?.length >= 3 && bankCheck.unknown === null, JSON.stringify(bankCheck));
const paloVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const orig = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  v.lastPickup = -99;
  const ok = v.pickup('Vitor Tolo', 'Palo Grueso', 100, 'palo');
  v.say = orig;
  return { ok, line: said[0] || '' };
});
check('frases al agarrar el Palo Grueso', paloVoice.ok && paloVoice.line.includes('palo') && (paloVoice.line.includes('Vitor Tolo') || paloVoice.line.includes('Ortencio')), paloVoice.line);
const pavoVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const orig = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  v.lastPickup = -99;
  const ok = v.pickup('Vitor Tolo', 'Presa de Pavo (Muslo)', 100, 'pavo');
  v.say = orig;
  const line = said[0] || '';
  return { ok, line, match: /Mamá, (esta|la) presa|Llegó el pavo|me lo dijo|Melin y Melame/.test(line) };
});
check('frases al agarrar la Presa de Pavo', pavoVoice.ok && pavoVoice.match, pavoVoice.line);
const bocinaVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const origPick = v._pick, origSay = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  const needles = ['agua por el patio', 'empujen los frijoles', 'florecen el Ortega'];
  const out = {};
  for (const needle of needles) {
    v._pick = (arr) => arr.find((x) => x.includes(needle)) || '';
    v.lastPickup = 200;
    v.pickup('Vitor Tolo', 'Bocina', 201, 'bocina');
    out[needle] = said[said.length - 1] || '';
  }
  v._pick = origPick; v.say = origSay;
  return out;
});
check('frases especiales al agarrar la Bocina', bocinaVoice['agua por el patio'].includes('A Vitor Tolo se le entra el agua por el patio') && bocinaVoice['empujen los frijoles'].includes('A Vitor Tolo le gusta que le empujen los frijoles') && bocinaVoice['florecen el Ortega'].includes('A Vitor Tolo le florecen el Ortega'), JSON.stringify(bocinaVoice));
const cascoVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const orig = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  v.lastPickup = 100;
  const ok = v.pickup('Vitor Tolo', 'Casco', 101, 'casco');
  v.say = orig;
  return { ok, line: said[0] || '' };
});
check('frases al agarrar el Casco', cascoVoice.ok && cascoVoice.line.toLowerCase() === 'saca las panochas, saca las panochas', cascoVoice.line);
const crucetaVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const origPick = v._pick, origSay = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  const needles = ['culo', 'Ortencio', 'sin esquinas', 'Anastasio'];
  const out = {};
  for (const needle of needles) {
    v._pick = (arr) => arr.find((x) => x.includes(needle)) || '';
    v.lastPickup = 300;
    v.pickup('Vitor Tolo', 'Cruceta', 301, 'cruceta');
    out[needle] = said[said.length - 1] || '';
  }
  v._pick = origPick; v.say = origSay;
  return out;
});
check('frases al agarrar la Cruceta', crucetaVoice.culo.includes('cruceta por el culo') && crucetaVoice.Ortencio.includes('cruceta en el Ortencio') && crucetaVoice['sin esquinas'].includes('sin esquinas con esa cruceta') && crucetaVoice.Anastasio.includes('Vitor Tolo te va a meter la cruceta por el Anastasio'), JSON.stringify(crucetaVoice));
const carryVoice = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  const v = game.audio.voice;
  const origSay = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  game.toMenu();
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  v.reset();
  const owner = game.humanEntries[0].player;
  for (const p of game.players) {
    p.dead = false; p.stunTimer = 0; p.ballLock = 0;
    if (p !== owner) p.place(-14, p.pos.z >= 0 ? 10 : -10, Math.PI / 2);
  }
  game.state = 'play';
  game.ball.looseTimer = 0; game.ball.vel.set(0, 0, 0);
  const attack = owner.team.attack;
  // por la orilla: pegado a la banda, en campo rival
  owner.place(2 * attack, 9.7, Math.PI / 2);
  game.ball.pos.set(2 * attack, 0.225, 9.7);
  game.voiceOwner = null; game.announcedOwner = null; game.voiceOwnerTimer = 0;
  for (let i = 0; i < 12; i++) game.updatePossession(0.05);
  const wingLine = said[said.length - 1] || '';
  // llegando al arco por el medio
  owner.place((17 - 4) * attack, 0.5, Math.PI / 2);
  game.ball.pos.set((17 - 4) * attack, 0.225, 0.5);
  game.voiceOwner = null; game.announcedOwner = null; game.voiceOwnerTimer = 0;
  game.time += 10;
  for (let i = 0; i < 12; i++) game.updatePossession(0.05);
  const goalLine = said[said.length - 1] || '';
  v.say = origSay;
  game.toMenu();
  game.setGameMode('practice', false);
  return { wingLine, goalLine, count: said.length };
});
check('frases al llevar el balón por la orilla y llegar al arco', carryVoice.wingLine.toLowerCase().includes('por la orilla, por la orilla, que se recupere portilla') && carryVoice.goalLine.toLowerCase().includes('por el medio, por el medio que portilla ya no tiene remedio'), JSON.stringify(carryVoice));
const gordoVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const origPick = v._pick, origSay = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  const out = {};
  for (const needle of ['rotico del culo', 'Maten a ese hijueputa']) {
    v._pick = (arr) => arr.find((x) => x.includes(needle)) || '';
    v.lastFatPossession = -99;
    out[needle] = v.fatPossession(600) ? said[said.length - 1] : '';
  }
  v._pick = origPick; v.say = origSay;
  return out;
});
check('frases cuando un gordito agarra la pelota', gordoVoice['rotico del culo'].includes('No le encuentran el rotico del culo al gordo') && gordoVoice['Maten a ese hijueputa'].includes('Maten a ese hijueputa'), JSON.stringify(gordoVoice));
const gordoInGame = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const v = game.audio.voice;
  const origSay = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  v.reset();
  const fat = game.players.find((p) => p.cfg.bodyType === 'fat' && !p.isGK);
  for (const p of game.players) {
    p.dead = false; p.stunTimer = 0; p.ballLock = 0;
    if (p !== fat) p.place(-14, p.pos.z >= 0 ? 10 : -10, Math.PI / 2);
  }
  game.state = 'play';
  game.ball.looseTimer = 0; game.ball.vel.set(0, 0, 0);
  fat.place(0, 0, Math.PI / 2);
  game.ball.pos.set(0, 0.225, 0);
  game.voiceOwner = null; game.announcedOwner = null; game.fatAnnouncedOwner = null; game.voiceOwnerTimer = 0;
  v.lastFatPossession = -99;
  for (let i = 0; i < 12; i++) game.updatePossession(0.05);
  const line = said[said.length - 1] || '';
  v.say = origSay;
  game.toMenu();
  game.setGameMode('practice', false);
  return { fat: fat.cfg.full, line, ok: /rotico del culo al gordo|Maten a ese hijueputa/.test(line) };
});
check('gordito con la pelota dispara la frase en el juego', gordoInGame.ok && gordoInGame.fat === 'Andres Bravolas', JSON.stringify(gordoInGame));
const moodVoice = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const orig = v.say;
  const said = [];
  v.say = (t) => { said.push(t); return true; };
  v.lastMood = -99;
  const ok = v.mood('empateAgonico', 100);
  v.mood('paliza', 101);
  v.say = orig;
  return { ok, line: said[0] || '', saidCount: said.length };
});
check('comentarista contextual de marcador', moodVoice.ok && moodVoice.saidCount === 1 && /Empate|recta final|partido/i.test(moodVoice.line), JSON.stringify(moodVoice));
const hitFlowers = await p.evaluate(() => {
  const v = window.__TOLO__.audio.voice;
  const origPick = v._pick, origSay = v.say;
  const seen = [];
  v.say = (t) => { seen.push(t); return true; };
  const needles = ['florecieron el Ortencio', 'florecieron el Ortega', 'florecieron el rasca y huele', 'hermana Zulay'];
  const out = {};
  for (const needle of needles) {
    v._pick = (arr) => arr.find((x) => x.includes(needle)) || '';
    v.lastHit = -99;
    v.hit(100, 'sarten', 'Vitor Tolo', 'Edgar Gajo');
    out[needle] = seen[seen.length - 1] || '';
  }
  v._pick = origPick; v.say = origSay;
  return out;
});
check('frases nuevas al pegarle a un jugador', hitFlowers['florecieron el Ortencio'].includes('Le florecieron el Ortencio a Vitor Tolo') && hitFlowers['florecieron el Ortega'].includes('Le florecieron el Ortega') && hitFlowers['florecieron el rasca y huele'].includes('Le florecieron el rasca y huele') && hitFlowers['hermana Zulay'].includes('La hermana Zulay se fue de culo padre'), JSON.stringify(hitFlowers));

// 2) Palo Grande + entrenamiento + frase
await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  window.__said = [];
  game.audio.voice.say = (text) => { window.__said.push(text); return true; };
  game.setGameMode('practice', false);
  game.setVenue('palogrande', false);
  game.input.slots[0] = { type: 'key', km: 0 };
  game.onJoin(0); game.setTeam(0, 0);
  game.startMatch();
});
const paloStart = await p.evaluate(() => ({
  venue: window.__TOLO__.game.venue,
  banner: document.getElementById('bannerText').textContent,
  bannerHidden: document.getElementById('banner').classList.contains('hidden'),
  said: window.__said.slice(),
}));
check('Palo Grande carga en arena', paloStart.venue === 'palogrande');
check('frase “le gusta jugar en el Palo Grande”', paloStart.banner.includes('le gusta jugar en el Palo Grande') && paloStart.said.some((s) => s.includes('le gusta jugar en el Palo Grande')), paloStart.banner);
check('los avisos grandes están ocultos (solo narración)', paloStart.bannerHidden === true);
const practice = await p.evaluate(() => {
  const T = window.__TOLO__, { game, renderer } = T;
  renderer.setAnimationLoop(null);
  T.step(4.4);
  const humanTeam = game.humanEntries[0].team;
  const enemies = game.players.filter((p) => p.teamId !== humanTeam && !p.isGK);
  return {
    state: game.state, mode: game.gameMode, matchTime: game.matchTime,
    clock: document.getElementById('clock').textContent, clockCls: document.getElementById('clock').className,
    passive: enemies.every((p) => p.aiIntent && p.aiIntent.mx === 0 && p.aiIntent.mz === 0),
  };
});
check('modo entrenamiento sin reloj', practice.state === 'play' && practice.mode === 'practice' && practice.matchTime === 0 && practice.clock === 'PRÁCTICA' && !practice.clockCls.includes('clock-low'));
check('rivales de campo pasivos en entrenamiento', practice.passive);
const chal = await p.evaluate(() => {
  const { game, ui } = window.__TOLO__;
  game.onChallengeEvent('goles', 3);
  ui.frame(game);
  const out = {
    id: game.challenge.id,
    done: game.challenge.done,
    medal: game.challenge.medal,
    saved: game.records.medals?.goles,
    panel: !document.getElementById('challenge').classList.contains('hidden'),
    medalTxt: document.getElementById('chMedal').textContent,
  };
  game.nextChallenge();
  out.next = game.challenge.id;
  return out;
});
check('desafío de entrenamiento con medalla', chal.id === 'goles' && chal.done && chal.medal === 'oro' && chal.saved === 'oro' && chal.panel && chal.medalTxt.includes('ORO') && chal.next === 'dribles');
const chalPlancha = await p.evaluate(() => {
  const { game, ui } = window.__TOLO__;
  game.startChallenge(4);
  const id = game.challenge.id;
  game.onChallengeEvent('planchas', 3);
  ui.frame(game);
  return { id, done: game.challenge.done, medal: game.challenge.medal, txt: document.getElementById('chTitle').textContent };
});
check('desafío de planchas callejeras', chalPlancha.id === 'planchas' && chalPlancha.done && chalPlancha.medal === 'oro' && chalPlancha.txt.includes('PLANCHAS'), JSON.stringify(chalPlancha));
const chalExtras = await p.evaluate(() => {
  const { game, ui } = window.__TOLO__;
  game.startChallenge(5);
  const idBajas = game.challenge.id;
  const titleBajas = game.challenge.title;
  const human = game.humanEntries[0]?.player;
  const victim = game.players.find((p) => p.teamId !== human.teamId && !p.isGK);
  victim.dead = false; victim.hp = victim.maxHp; victim.stunTimer = 0;
  game.onKill(victim, human);
  const progreso = game.challenge.progress;
  game.onChallengeEvent('bajas', 2);
  ui.frame(game);
  const doneBajas = game.challenge.done;
  const medalBajas = game.challenge.medal;
  game.startChallenge(6);
  const idAsist = game.challenge.id;
  const titleAsist = game.challenge.title;
  game.onChallengeEvent('asistencias', 2);
  ui.frame(game);
  return { idBajas, titleBajas, progreso, doneBajas, medalBajas, idAsist, titleAsist, doneAsist: game.challenge.done };
});
check('desafíos nuevos de bajas y asistencias', chalExtras.idBajas === 'bajas' && chalExtras.titleBajas.includes('MATÓN') && chalExtras.progreso === 1 && chalExtras.doneBajas && chalExtras.medalBajas === 'oro' && chalExtras.idAsist === 'asistencias' && chalExtras.titleAsist.includes('PASE DE GOL') && chalExtras.doneAsist, JSON.stringify(chalExtras));

// 3) Mecánicas: efecto, cabezazo, globo, festejo
const mech = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  const pl = game.humanEntries[0].player;
  const enemy = game.players.find((p) => p.teamId !== pl.teamId && !p.isGK);
  game.ball.reset(); game.ball.pos.set(0, 1.2, 0); game.ball.vel.set(0, 0, 0);
  game.kickBall(pl, { x: 1, z: 0 }, 18, 2, { curve: 0.3 });
  T.step(0.25);
  const curve = { velZ: +game.ball.vel.z.toFixed(2), curve: +game.ball.curve.toFixed(3) };
  enemy.dead = false; enemy.hp = enemy.maxHp; enemy.stunTimer = 0; enemy.slowTimer = 0;
  enemy.place(1.6, 0, 0);
  pl.place(0, 0, Math.PI / 2); pl.aimX = 0; pl.aimZ = 0;
  game.useItem(pl, 'globo', 0.8);
  const globo = { slow: +enemy.slowTimer.toFixed(2), hp: Math.round(enemy.hp) };
  pl.headerCd = 0; pl.charging = false;
  game.ball.pos.set(0.6, 1.35, 0); game.ball.vel.set(0, 0, 0); game.ball.lastKick = null;
  pl.update(1 / 60, game, { mx: 0, mz: 0, shootHeld: false, shootPressed: true, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false });
  const header = { kicked: game.ball.lastKick === pl, velY: +game.ball.vel.y.toFixed(2) };
  // Cáscara de plátano: se tira al piso y hace resbalar al rival que la pisa
  pl.place(0, 0, Math.PI / 2);
  enemy.dead = false; enemy.hp = enemy.maxHp; enemy.stunTimer = 0; enemy.slowTimer = 0; enemy.vel.set(0, 0, 0);
  enemy.place(3.8, 0, 0);
  game.useItem(pl, 'banana', 1);
  const bananaZones = game.tripZones.length;
  T.step(0.6);
  const banana = { zones: bananaZones, enemyStun: enemy.stunTimer > 0.2, left: game.tripZones.length };
  // Bocina: bocinazo en área que aturde y empuja pelota/rivales
  pl.place(0, 0, Math.PI / 2);
  enemy.dead = false; enemy.hp = enemy.maxHp; enemy.stunTimer = 0; enemy.vel.set(0, 0, 0);
  enemy.place(2.2, 0, 0);
  game.ball.pos.set(1.5, 0.225, 0.4); game.ball.vel.set(0, 0, 0);
  game.useItem(pl, 'bocina', 1);
  const bocina = { stun: +enemy.stunTimer.toFixed(2), hp: Math.round(enemy.hp), maxHp: enemy.maxHp, ballV: +Math.hypot(game.ball.vel.x, game.ball.vel.z).toFixed(1) };
  pl.place(-10, 0, Math.PI / 2); game.ball.lastTouch = pl; game.state = 'play';
  game.scoreGoal(pl.teamId);
  T.step(0.2);
  const cel = { timer: +pl.celebrateTimer.toFixed(2), anim: pl.rig?.currentName || null };
  return { curve, globo, header, banana, bocina, cel };
});
check('efecto Magnus curva la pelota', mech.curve.velZ > 0.3 && mech.curve.curve > 0);
check('globo de agua moja y frena', mech.globo.slow > 0.5 && mech.globo.hp < 100);
check('cabezazo remata pelota aérea', mech.header.kicked && mech.header.velY < 0);
check('cáscara de plátano hace resbalar rival', mech.banana.zones === 1 && mech.banana.enemyStun && mech.banana.left === 0, JSON.stringify(mech.banana));
check('bocina aturde en área y empuja pelota y rival', mech.bocina.stun > 0.5 && mech.bocina.hp < mech.bocina.maxHp && mech.bocina.ballV > 5, JSON.stringify(mech.bocina));
check('festejo de gol con Dance_Loop', mech.cel.timer > 0 && mech.cel.anim === 'Dance_Loop', mech.cel.anim);
const dynamics = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui } = T;
  game.toMenu();
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const team = pl.teamId;
  game.ball.lastTouch = pl;
  game.scoreGoal(team);
  ui.frame(game);
  const out = {
    team: game.momentumTeam,
    timer: +game.momentumTimer.toFixed(1),
    chain: game.momentumChain,
    speedMult: +game.momentumSpeedMult(team).toFixed(3),
    shotMult: +game.momentumShotMult(team).toFixed(3),
    otherMult: game.momentumShotMult(1 - team),
    tagVisible: !document.getElementById('momentumTag').classList.contains('hidden'),
    tagText: document.getElementById('momentumTag').textContent,
  };
  game.state = 'play'; game.ball.lastTouch = pl;
  game.scoreGoal(team);
  ui.frame(game);
  out.chain2 = game.momentumChain;
  out.timer2 = +game.momentumTimer.toFixed(1);
  out.tag2 = document.getElementById('momentumTag').textContent;
  out.speed2 = +game.momentumSpeedMult(team).toFixed(3);
  game.state = 'play';
  game.momentumTimer = 0.01; T.step(0.1);
  out.expired = game.momentumTeam === -1 && game.momentumSpeedMult(team) === 1;
  game.clearPickups();
  game.crowdGiftTimer = 0;
  const before = game.pickups.length;
  game.updateCrowdGifts(0.1);
  out.gift = game.pickups.length === before + 1;
  game.toMenu();
  game.setGameMode('practice', false);
  return out;
});
check('equipo en racha tras gol y regalos de la tribuna', dynamics.team === 0 || dynamics.team === 1 ? dynamics.timer > 0 && dynamics.chain === 1 && dynamics.speedMult > 1.05 && dynamics.shotMult > 1.07 && dynamics.otherMult === 1 && dynamics.tagVisible && dynamics.tagText.includes('RACHA') && dynamics.chain2 === 2 && dynamics.timer2 > dynamics.timer && dynamics.tag2.includes('x2') && dynamics.speed2 > dynamics.speedMult && dynamics.expired && dynamics.gift : false, JSON.stringify(dynamics));
const paredTest = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui } = T;
  game.toMenu();
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const human = game.humanEntries[0].player;
  const team = human.teamId;
  const mates = game.teams[team].filter((p) => p !== human && !p.isGK && !p.dead);
  const mate = mates[0];
  human.place(0, 0, Math.PI / 2);
  mate.place(4, 0, 0);
  for (const other of mates.slice(1)) other.place(-12, other.index % 2 ? 6 : -6, Math.PI / 2);
  game.ball.pos.set(0, 0.225, 0); game.ball.vel.set(0, 0, 0);
  game.ball.lastTouch = human; game.lastParedAt = -10;
  human.oneTwo = null; mate.oneTwo = null;
  game.passBall(human, { mx: 1, mz: 0 });
  const first = { oneTwo: mate.oneTwo?.with === human, timer: mate.oneTwo?.timer || 0 };
  game.ball.pos.set(4, 0.225, 0); game.ball.vel.set(0, 0, 0);
  game.ball.lastTouch = mate;
  game.passBall(mate, null);
  const tip = ui._tipFor(human, game).text;
  const out = {
    first,
    humanTimer: +human.paredTimer.toFixed(2),
    mateTimer: +mate.paredTimer.toFixed(2),
    lastPared: +game.lastParedAt.toFixed(2),
    returnedToHuman: game.lastPass?.player === mate,
    tip,
  };
  game.toMenu();
  game.setGameMode('practice', false);
  return out;
});
check('pared callejera: devolución automática, impulso y aviso', paredTest.first.oneTwo && paredTest.first.timer > 1.5 && paredTest.humanTimer > 1.5 && paredTest.mateTimer > 0.5 && paredTest.returnedToHuman && paredTest.tip.includes('PARED'), JSON.stringify(paredTest));

// 4) Perro: escapa con pelota, muere con sartén y suena chillido
const dog = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.state = 'play';
  const pl = game.humanEntries[0].player;
  for (const o of game.players) { if (o !== pl) o.stunTimer = 999; }
  pl.place(0, 0, -10.5);
  game.spawnDog();
  const d = game.dog; d.stunTimer = 0; d.speed = 5.5; d.x = 0; d.z = 0;
  game.ball.pos.set(0, 0.225, 0); game.ball.vel.set(0, 0, 0); game.ball.lastKick = null;
  game.dogGrab();
  let t = 0;
  while (d.carrying && t < 5) { T.step(0.1); t += 0.1; }
  const escape = { t: +t.toFixed(1), carrying: d.carrying, active: d.active, ballV: +game.ball.vel.length().toFixed(2) };
  let yelps = 0;
  game.audio.unlock();
  const origYelp = game.audio.dogYelp.bind(game.audio);
  game.audio.dogYelp = (...a) => { yelps++; return origYelp(...a); };
  game.spawnDog();
  const d2 = game.dog; d2.x = 0; d2.z = 0; d2.stunTimer = 0; d2.hp = d2.maxHp;
  game.ball.pos.set(0, 0.225, 0); game.ball.vel.set(0, 0, 0); game.dogGrab();
  game.hitDog(d2, pl, 'sarten', 1, 0, 1);
  return { maxHp: d2.maxHp, escape, killed: d2.dead, dropped: !d2.carrying, yelps };
});
check('perro escapa y no traba la pelota', dog.escape.carrying === false && dog.escape.t < 5 && dog.escape.ballV > 1);
check('perro fácil de matar (32 vida, sartén)', dog.maxHp === 32 && dog.killed && dog.dropped);
check('chillido al golpear al perro', dog.yelps === 1);
const streaker = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.state = 'play';
  const run = (kind) => {
    const ok = game.spawnStreaker(kind);
    const s = game.streaker;
    const x0 = s.pos.x, z0 = s.pos.z;
    const mixer0 = s.rig?.mixer?.time || 0;
    T.step(0.5);
    const moved = Math.hypot(s.pos.x - x0, s.pos.z - z0);
    const out = {
      ok, kind: s.kind, label: s.label, rigged: !!s.rig, moved: +moved.toFixed(2),
      anim: s.rig?.currentName || null,
      mixerAdv: +((s.rig?.mixer?.time || 0) - mixer0).toFixed(2),
      bodyY: +s.group.userData.parts.bodyGroup.position.y.toFixed(3),
    };
    // también se le puede pegar y matar dentro de la cancha
    const attacker = game.players[0];
    game.hitPlayer(s, attacker, 'sarten', 1, 0, 1);
    T.step(0.2);
    out.dead = s.dead;
    out.hp = s.hp;
    out.deathAnim = s.rig?.currentName || null;
    out.deadTag = s.deadMark.visible;
    game.clearStreaker();
    return out;
  };
  return { pelado: run('pelado'), abuela: run('abuela') };
});
const streakOk = (r) => r.ok && r.rigged && r.moved > 1 && r.anim === 'Sprint_Loop' && r.mixerAdv > 0.1 && Math.abs(r.bodyY) < 0.001;
const streakDeadOk = (r) => r.dead && r.hp === 0 && r.deathAnim === 'Death01' && r.deadTag;
check('pelado y abuela corren, se les pega y se mueren', streakOk(streaker.pelado) && streakOk(streaker.abuela) && streakDeadOk(streaker.pelado) && streakDeadOk(streaker.abuela) && streaker.pelado.label === 'PELADO' && streaker.abuela.label === 'ABUELA' && streaker.abuela.kind === 'abuela', JSON.stringify(streaker));

const cameraModes = await p.evaluate(() => {
  const T = window.__TOLO__, { game, rig } = T;
  rig.setMode(0);
  T.ui.setCameraMode(0);
  const modes = [], names = [];
  for (let i = 0; i < 4; i++) {
    game.cycleCamera();
    modes.push(rig.mode);
    names.push(document.getElementById('cameraTag').textContent);
  }
  rig.setMode(0); T.ui.setCameraMode(0);
  game.audioSettings.camMode = 'auto';
  game.saveSettings();
  return { modes, names };
});
check('4 modos de cámara incluye BANDA', cameraModes.modes.join(',') === '1,2,3,0' && cameraModes.names[2].includes('BANDA') && cameraModes.names[0].includes('FIFA'), JSON.stringify(cameraModes));
const playerSwitch = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.state = 'play';
  for (const pl of game.players) pl.stunTimer = 0;
  const e = game.humanEntries.find((x) => x.slot === 0);
  const cur = e.player;
  const team = cur.teamId;
  const mate = game.teams[team].find((pl) => pl !== cur && !pl.isGK && !pl.dead);
  game.possessionTeam = team;
  game.possessionOwner = mate;
  game.autoSwitchLock[0] = 0;
  const ok = game.switchPlayer(0);
  const switched = e.player !== cur && e.player.teamId === team;
  const lock = game.autoSwitchLock[0];
  const blockedWithBall = (() => {
    game.possessionOwner = e.player;
    game.autoSwitchLock[0] = 0;
    return game.switchPlayer(0) === false;
  })();
  return { ok, switched, lock, blockedWithBall };
});
check('selección manual de jugador y bloqueo con pelota', playerSwitch.ok && playerSwitch.switched && playerSwitch.lock > 1 && playerSwitch.blockedWithBall, JSON.stringify(playerSwitch));
await p.close();

// 5) Ajustes, remap, récords y navegación
p = await openPage();
await p.evaluate(() => { window.__TOLO__.renderer.setAnimationLoop(null); });
await p.click('#settingsBtn');
await sleep(120);
await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
const navFocus = await p.evaluate(() => window.__TOLO__.ui.settingsFocus);
await p.evaluate(() => {
  const change = (id, val) => { const el = document.getElementById(id); el.checked = val; el.dispatchEvent(new Event('change', { bubbles: true })); };
  const input = (id, val) => { const el = document.getElementById(id); el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); };
  change('optColorblind', true); change('optReduceMotion', true); change('optLefty', true); change('optAimAssist', true); change('optBattery', true); change('optFps', true);
  input('touchSize', 130); input('touchOpacity', 55);
  document.getElementById('remapBtn').click();
});
await sleep(120);
await p.click('.remap-key[data-action="short"]');
await sleep(80);
await p.keyboard.press('k');
await sleep(100);
const settings = await p.evaluate(() => ({
  remapOpen: window.__TOLO__.ui.remapOpen,
  short: window.__TOLO__.game.keyRemaps[0]?.short,
  bodyCls: document.body.className,
  scale: getComputedStyle(document.documentElement).getPropertyValue('--touch-scale').trim(),
  aim: window.__TOLO__.game.audioSettings.aimAssist,
  battery: window.__TOLO__.game.audioSettings.batterySaver,
  pr: window.__TOLO__.renderer.getPixelRatio(),
}));
check('navegación de ajustes con teclado', navFocus === 2, 'focus=' + navFocus);
check('modo alto contraste/zurdo/reducir movimiento', settings.bodyCls.includes('colorblind') && settings.bodyCls.includes('lefty') && settings.bodyCls.includes('reduce-motion'));
check('tamaño táctil y asistencia de tiro', settings.scale === '1.3' && settings.aim === true);
check('ahorro de batería baja pixel ratio', settings.battery === true && settings.pr === 1);
const perfMode = await p.evaluate(() => {
  const T = window.__TOLO__;
  const el = document.getElementById('optPerf');
  el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true }));
  T.game.setSetting('batterySaver', false);
  const on = { perf: T.game.audioSettings.performance, pr: T.renderer.getPixelRatio(), shadows: T.renderer.shadowMap.enabled };
  el.checked = false; el.dispatchEvent(new Event('change', { bubbles: true }));
  const off = { perf: T.game.audioSettings.performance, pr: T.renderer.getPixelRatio() };
  return { on, off };
});
check('modo rendimiento baja resolución y sombras', perfMode.on.perf && perfMode.on.pr < 1 && perfMode.on.shadows === false && !perfMode.off.perf && perfMode.off.pr === 1, JSON.stringify(perfMode));
const moreSettings = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  const setSel = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); };
  const setRange = (id, val) => { const el = document.getElementById(id); el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); };
  setSel('optQuality', 'bajo');
  const bajo = { q: game.audioSettings.quality, pr: T.renderer.getPixelRatio(), shadows: T.renderer.shadowMap.enabled };
  setSel('optFpsLimit', '30');
  const fpsLimit = game.audioSettings.fpsLimit;
  setRange('camZoom', 120);
  const camZoom = { z: game.audioSettings.camZoom, rig: T.rig.zoom, grad: document.getElementById('camZoomVal').textContent };
  const sub = document.getElementById('subtitle');
  T.ui.showSubtitle('Prueba de subtítulo');
  const subtitleOff = { hidden: sub.classList.contains('hidden'), setting: game.audioSettings.subtitles };
  const optSub = document.getElementById('optSubtitles');
  const optBig = document.getElementById('optBigBanners');
  const textDefaults = { subChecked: optSub.checked, bigChecked: optBig?.checked === true, sub: game.audioSettings.subtitles, big: game.audioSettings.bigBanners };
  optSub.checked = true; optSub.dispatchEvent(new Event('change', { bubbles: true }));
  T.ui.showSubtitle('Prueba de subtítulo');
  const subtitle = { text: sub.textContent, visible: !sub.classList.contains('hidden') };
  const toastEl = document.getElementById('toast');
  toastEl.classList.add('hidden');
  T.ui.eventToast('EVENTO OCULTO');
  const eventOff = toastEl.classList.contains('hidden');
  optBig.checked = true; optBig.dispatchEvent(new Event('change', { bubbles: true }));
  T.ui.showBanner('CARTEL DE PRUEBA', 'PRUEBA', 'goal');
  const banner = document.getElementById('banner');
  const bannerOn = { visible: !banner.classList.contains('hidden'), text: document.getElementById('bannerText').textContent, setting: game.audioSettings.bigBanners };
  T.ui.eventToast('EVENTO PRENDIDO');
  const eventOn = { visible: !toastEl.classList.contains('hidden'), text: toastEl.textContent };
  optSub.checked = false; optSub.dispatchEvent(new Event('change', { bubbles: true }));
  optBig.checked = false; optBig.dispatchEvent(new Event('change', { bubbles: true }));
  T.ui.hideBanner();
  toastEl.classList.add('hidden');
  const textOffAgain = { subHidden: sub.classList.contains('hidden'), bannerHidden: banner.classList.contains('hidden'), sub: game.audioSettings.subtitles, big: game.audioSettings.bigBanners };
  setSel('optCamera', '3');
  const camSel = { mode: T.rig.mode, tag: document.getElementById('cameraTag').textContent, setting: game.audioSettings.camMode };
  const autoSw = document.getElementById('optAutoSwitch');
  autoSw.checked = false; autoSw.dispatchEvent(new Event('change', { bubbles: true }));
  const autoSwitchOff = game.audioSettings.autoSwitch === false;
  autoSw.checked = true; autoSw.dispatchEvent(new Event('change', { bubbles: true }));
  setSel('optCamera', 'auto');
  setSel('optQuality', 'auto'); setSel('optFpsLimit', '0'); setRange('camZoom', 100);
  return { bajo, fpsLimit, camZoom, subtitleOff, textDefaults, subtitle, eventOff, bannerOn, eventOn, textOffAgain, optVoice: !!document.getElementById('optVoice'), optSubtitles: !!document.getElementById('optSubtitles'), optBigBanners: !!document.getElementById('optBigBanners'), camSel, autoSwitchOff };
});
check('calidad, FPS, zoom y textos de narración opcionales (apagados por defecto)', moreSettings.bajo.q === 'bajo' && moreSettings.bajo.pr < 1 && moreSettings.bajo.shadows === false && moreSettings.fpsLimit === 30 && Math.abs(moreSettings.camZoom.z - 1.2) < 0.001 && moreSettings.camZoom.rig === 1.2 && moreSettings.camZoom.grad === '120%' && moreSettings.textDefaults.sub === false && moreSettings.textDefaults.big === false && !moreSettings.textDefaults.subChecked && !moreSettings.textDefaults.bigChecked && moreSettings.subtitleOff.hidden && moreSettings.subtitleOff.setting === false && moreSettings.subtitle.visible && moreSettings.subtitle.text.includes('subtítulo') && moreSettings.eventOff === true && moreSettings.bannerOn.visible && moreSettings.bannerOn.text.includes('CARTEL DE PRUEBA') && moreSettings.bannerOn.setting === true && moreSettings.eventOn.visible && moreSettings.eventOn.text.includes('EVENTO PRENDIDO') && moreSettings.textOffAgain.subHidden && moreSettings.textOffAgain.bannerHidden && !moreSettings.textOffAgain.sub && !moreSettings.textOffAgain.big && moreSettings.optVoice && moreSettings.optSubtitles && moreSettings.optBigBanners, JSON.stringify(moreSettings));
check('cámara seleccionable y auto-cambio configurable', moreSettings.camSel.mode === 3 && moreSettings.camSel.tag.includes('BANDA') && moreSettings.camSel.setting === '3' && moreSettings.autoSwitchOff, JSON.stringify({ camSel: moreSettings.camSel, autoSwitchOff: moreSettings.autoSwitchOff }));
check('remapeo de tecla P1', settings.remapOpen && settings.short === 'KeyK');
const touchLayout = await p.evaluate(() => {
  const actions = [...document.querySelectorAll('#touchActions [data-touch]')].map((b) => b.dataset.touch);
  const btnInfo = [...document.querySelectorAll('#touchActions .tbtn')].map((b) => {
    const cs = getComputedStyle(b);
    return { action: b.dataset.touch, pos: cs.position, fixed: cs.position === 'fixed' };
  });
  const fart = document.querySelector('#touchActions [data-touch="fart"]');
  return {
    actions,
    fartText: fart ? fart.textContent.trim() : '',
    hasCam: actions.includes('cam'),
    hasSprint: actions.includes('sprint'),
    hasFart: actions.includes('fart'),
    fixedCount: btnInfo.filter((b) => b.fixed).length,
    allButtons: btnInfo.length,
  };
});
check('controles táctiles sin cámara/RT y con botón PEDO directo', !touchLayout.hasCam && !touchLayout.hasSprint && touchLayout.hasFart && touchLayout.fartText.includes('PEDO') && touchLayout.fixedCount === 0 && touchLayout.allButtons === 8, JSON.stringify(touchLayout));
const resetSets = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui } = T;
  game.setSetting('fpsLimit', 60);
  game.setSetting('camZoom', 1.2);
  const hasBtn = !!document.getElementById('resetSettingsBtn');
  ui.resetSettings();
  return { hasBtn, fpsLimit: game.audioSettings.fpsLimit, camZoom: game.audioSettings.camZoom, quality: game.audioSettings.quality, toast: document.getElementById('toast').textContent };
});
check('restablecer ajustes a valores por defecto', resetSets.hasBtn && resetSets.fpsLimit === 0 && resetSets.camZoom === 1 && resetSets.quality === 'auto' && resetSets.toast.includes('RESTABLECIDOS'), JSON.stringify(resetSets));
await p.evaluate(() => { document.getElementById('remapDone').click(); document.getElementById('settingsDone').click(); });
const finalTen = await p.evaluate(async () => {
  const T = window.__TOLO__, { game } = T;
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  game.score = [1, 1]; game.matchTime = 10.1; T.step(0.25);
  const out = { tick: game._lastTickSecond, banner: document.getElementById('bannerText').textContent };
  game.toMenu();
  return out;
});
check('aviso y conteo de últimos 10 segundos', finalTen.tick === 10 && finalTen.banner.includes('ÚLTIMOS 10 SEGUNDOS'), JSON.stringify(finalTen));
const pauseUi = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  game.togglePause();
  const chips = [...document.querySelectorAll('#pauseStats .pause-stat.team-stat')].map((e) => e.textContent.trim());
  const out = { visible: !document.getElementById('pause').classList.contains('hidden'), chips };
  game.togglePause();
  game.toMenu();
  return out;
});
check('pausa con estadísticas de equipo separadas', pauseUi.visible && pauseUi.chips.length === 3 && pauseUi.chips.join('|').includes('POSESIÓN') && pauseUi.chips.join('|').includes('TIROS') && pauseUi.chips.join('|').includes('ATAJADAS'), JSON.stringify(pauseUi));
const rec = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.6);
  const humanTeam = game.humanEntries[0].team;
  game.score = humanTeam === 0 ? [3, 1] : [1, 3];
  game.endMatch();
  return {
    records: { ...game.records },
    text: document.getElementById('records').textContent,
    history: game.records.history?.length || 0,
    summary: document.getElementById('endSummary').innerHTML,
    summaryVisible: !document.getElementById('endSummary').classList.contains('hidden'),
    career: document.getElementById('careerLine')?.textContent || '',
  };
});
check('récords locales se guardan al terminar', rec.records.played === 1 && rec.records.wins === 1 && rec.records.goals === 3 && rec.text.includes('1'));
check('resumen final con posesión/tiros, barra y historial', rec.history === 1 && rec.summaryVisible && rec.summary.includes('POSESIÓN') && rec.summary.includes('TIROS') && rec.summary.includes('ATAJADAS') && rec.summary.includes('es-poss-bar'), rec.summary.slice(0, 90));
check('estadísticas de carrera y rango visibles', rec.career.includes('CARRERA') && rec.career.includes('RANGO') && rec.career.includes('BARRIO'), rec.career.slice(0, 90));
const ach = await p.evaluate(() => {
  const { game, ui } = window.__TOLO__;
  const a = game.unlockAchievement('renacido');
  const b = game.unlockAchievement('renacido');
  ui.refreshRecords();
  const raw = JSON.parse(localStorage.getItem('tolo-settings') || '{}');
  return { a, b, saved: !!raw.records?.achievements?.renacido, total: game.achievementsList.length, text: document.getElementById('records').textContent };
});
check('logros persistentes y visibles en récords', ach.a && !ach.b && ach.saved && ach.total === 11 && ach.text.includes('LOGROS'), ach.text.slice(-42));
const achModal = await p.evaluate(() => {
  const { ui } = window.__TOLO__;
  ui.openAchievements();
  const modal = document.getElementById('achievementsModal');
  const items = modal.querySelectorAll('.ach-item');
  const unlocked = modal.querySelectorAll('.ach-item:not(.locked)');
  const text = document.getElementById('achievementsList').textContent;
  const out = { open: !modal.classList.contains('hidden'), items: items.length, unlocked: unlocked.length, hasProgress: text.includes('DESBLOQUEADOS:'), hasLocked: text.includes('BLOQUEADO') };
  ui.closeAchievements();
  out.closed = modal.classList.contains('hidden');
  return out;
});
check('modal de logros con bloqueados y desbloqueados', achModal.open && achModal.closed && achModal.items === 11 && achModal.unlocked >= 1 && achModal.hasProgress && achModal.hasLocked, JSON.stringify(achModal));
const edit = await p.evaluate(() => {
  const { game, ui } = window.__TOLO__;
  game.toMenu();
  ui.openTeams();
  ui.openTeamEditor(0);
  const colorSwatches = document.querySelectorAll('#teamColorSwatches .te-swatch').length;
  const accentSwatches = document.querySelectorAll('#teamAccentSwatches .te-swatch').length;
  const crestBtns = document.querySelectorAll('#teamCrestGrid .te-crest-btn').length;
  document.querySelector('#teamColorSwatches .te-swatch[data-color="#38e8ff"]').click();
  const swatchColor = document.getElementById('editTeamColor').value;
  document.querySelector('#teamAccentSwatches .te-swatch[data-color="#ff8a3d"]').click();
  const swatchAccent = document.getElementById('editTeamAccent').value;
  document.querySelector('#teamCrestGrid .te-crest-btn[data-crest="bolt"]').click();
  const crestPick = document.getElementById('editTeamCrest').value;
  const pickActive = document.querySelectorAll('#teamCrestGrid .te-crest-btn.active').length === 1 && document.querySelectorAll('#teamColorSwatches .te-swatch.active').length === 1;
  const statusDirty = document.getElementById('teamEditorStatus').textContent.includes('SIN APLICAR');
  document.getElementById('editTeamName').value = 'LOS TOLOS';
  document.getElementById('editTeamShort').value = 'TOLOS';
  document.getElementById('editTeamColor').value = '#00ff88';
  document.getElementById('editTeamAccent').value = '#ff00ff';
  document.getElementById('editTeamCrest').value = 'star';
  ui.updateTeamEditorPreview();
  ui.applyTeamEditor();
  const statusOk = document.getElementById('teamEditorStatus').textContent.includes('APLICADOS');
  const out = {
    name: game.players[0].team.name,
    shirt: '#' + (game.players[0].cfg.shirt >>> 0).toString(16).padStart(6, '0'),
    crest: game.players[0].team.crest,
    matchName: document.getElementById('matchNameA').textContent,
    preview: document.getElementById('teamEditorPreview').innerHTML.includes('M32 34'),
    ui: { colorSwatches, accentSwatches, crestBtns, swatchColor, swatchAccent, crestPick, pickActive, statusDirty, statusOk },
  };
  ui.applyTeamEditorReset ? null : null;
  game.resetCustomTeam(0);
  ui.closeTeamEditor();
  ui.closeTeams();
  out.reset = game.players[0].team.name;
  return out;
});
check('editor de equipo visual aplica color/escudo/nombre', edit.name === 'LOS TOLOS' && edit.shirt === '#00ff88' && edit.crest === 'star' && edit.matchName === 'LOS TOLOS' && edit.preview && edit.reset === 'ROJOS ABERICANOS' && edit.ui.colorSwatches === 12 && edit.ui.accentSwatches === 8 && edit.ui.crestBtns === 8 && edit.ui.swatchColor === '#38e8ff' && edit.ui.swatchAccent === '#ff8a3d' && edit.ui.crestPick === 'bolt' && edit.ui.pickActive && edit.ui.statusDirty && edit.ui.statusOk, JSON.stringify(edit));
const owned = await p.evaluate(() => {
  const g = window.__TOLO__.game;
  const old = g.players[0];
  const ref = old.group.userData.owned;
  const had = ref ? ref.geometries.length : 0;
  g.buildPlayers();
  g.assignHumans();
  g.placeMenuFormation();
  return { had, after: ref ? ref.geometries.length : -1 };
});
check('libera recursos al reconstruir jugadores', owned.had > 0 && owned.after === 0, JSON.stringify(owned));
const kitMerge = await p.evaluate(() => {
  const g = window.__TOLO__.game;
  let kitAll = 0, kitOld = 0, decals = 0, skinned = 0, vertexColors = false;
  g.players[0].group.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    skinned++;
    if (o.name === 'Kit_all') { kitAll++; vertexColors = !!o.material?.vertexColors; }
    if (/^Kit_(?!all)/.test(o.name)) kitOld++;
    if (o.name === 'Decals_all') decals++;
  });
  return { kitAll, kitOld, decals, skinned, vertexColors };
});
check('ropa fusionada en una SkinnedMesh y decals en un atlas', kitMerge.kitAll === 1 && kitMerge.kitOld === 0 && kitMerge.decals === 1 && kitMerge.vertexColors, JSON.stringify(kitMerge));
const cupSave = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('copa', false);
  game.input.slots[0] = { type: 'key', km: 0 };
  game.onJoin(0);
  game.setGameMode('copa', true);
  game.saveSettings();
  const raw = JSON.parse(localStorage.getItem('tolo-settings') || '{}');
  const out = {
    saved: !!(raw.tournament && Array.isArray(raw.tournament.rivals) && raw.tournament.rivals.length === 7 && Number.isInteger(raw.tournament.sfOpp) && Number.isInteger(raw.tournament.finalOpp)),
    stage: raw.tournament?.stage,
    sideSaved: Array.isArray(raw.sideTeamIds) && raw.sideTeamIds.length === 2,
    lastHost: (() => { try { localStorage.setItem('tolo-last-host', '192.168.0.5:8765'); return localStorage.getItem('tolo-last-host'); } catch (e) { return null; } })(),
  };
  game.setGameMode('friendly', false);
  game.toMenu();
  return out;
});
check('copa de 8 equipos y lado guardados en almacenamiento', cupSave.saved && cupSave.sideSaved && cupSave.stage === 'quarter' && cupSave.lastHost === '192.168.0.5:8765', JSON.stringify(cupSave));
const cupPage = await openPage();
const cupFlow = await cupPage.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  T.renderer.setAnimationLoop(null);
  const loaded = {
    mode: game.gameMode, stage: game.tournament?.stage,
    rivals: game.tournament?.rivals?.length, hasSfOpp: Number.isInteger(game.tournament?.sfOpp),
    hasFinalOpp: Number.isInteger(game.tournament?.finalOpp),
  };
  game.input.slots[0] = { type: 'key', km: 0 };
  game.onJoin(0);
  game.startMatch(); T.step(3.2);
  const ht = game.humanEntries[0].team;
  const win = () => { game.score = ht === 0 ? [2, 0] : [0, 2]; game.endMatch(); };
  win();
  const q = { stage: game.tournament?.stage, kicker: document.getElementById('endKicker').textContent, title: document.getElementById('endTitle').textContent, note: document.querySelector('#endStats .cup-end-note')?.textContent || '', btn: document.getElementById('rematchBtn').textContent };
  game.ui.hideEnd(); game.rematch(); T.step(3.2);
  win();
  const s = { stage: game.tournament?.stage, title: document.getElementById('endTitle').textContent, btn: document.getElementById('rematchBtn').textContent };
  game.ui.hideEnd(); game.rematch(); T.step(3.2);
  win();
  const f = { done: !!game.tournament?.done, result: game.tournament?.result, title: document.getElementById('endTitle').textContent, cups: game.records.cups || 0, ach: !!game.records.achievements?.campeon };
  return { loaded, q, s, f, ops: { oppQ: q.note.includes('SEMIFINAL'), oppS: s.btn === 'JUGAR LA FINAL' } };
});
check('copa guardada se carga al reabrir', cupFlow.loaded.mode === 'copa' && cupFlow.loaded.stage === 'quarter' && cupFlow.loaded.rivals === 7 && cupFlow.loaded.hasSfOpp && cupFlow.loaded.hasFinalOpp, JSON.stringify(cupFlow.loaded));
check('copa avanza cuartos → semifinal → final → campeón', cupFlow.q.stage === 'semi' && cupFlow.q.title.includes('SEMIFINALES') && cupFlow.q.note.includes('SEMIFINAL') && cupFlow.s.stage === 'final' && cupFlow.s.btn === 'JUGAR LA FINAL' && cupFlow.f.done && cupFlow.f.result === 'champion' && cupFlow.f.title.includes('CAMPEÓN') && cupFlow.f.cups >= 1 && cupFlow.f.ach, JSON.stringify(cupFlow));
await cupPage.close();
const tut = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui } = T;
  const started = game.startTutorial();
  const box = document.getElementById('tutorialBox');
  const vis = !box.classList.contains('hidden');
  const step1 = document.getElementById('tbStep').textContent;
  game.advanceTutorial(); // pasa de MOVETE a DISPARÁ
  const step2 = document.getElementById('tbStep').textContent;
  game.onTutorialEvent('shot');
  game.onTutorialEvent('pass');
  game.onTutorialEvent('item');
  game.onTutorialEvent('switch');
  const done = game.tutorial === null;
  const banner = document.getElementById('bannerText').textContent;
  const hiddenAfter = box.classList.contains('hidden');
  game.toMenu();
  return { started, vis, step1, step2, done, banner, hiddenAfter };
});
check('tutorial interactivo de 5 pasos', tut.started && tut.vis && tut.step1.includes('MOVETE') && tut.step2.includes('DISPARÁ') && tut.done && tut.banner.includes('TUTORIAL COMPLETADO') && tut.hiddenAfter, JSON.stringify(tut));

// 5b) Enfermera revive caídos tras 1 min y penales solo si quedan empatados
const pen = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui, audio, renderer } = T;
  renderer.setAnimationLoop(null);
  const said = [];
  audio.voice.say = (text) => { said.push(text); return true; };
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 };
  game.onJoin(0); game.setTeam(0, 0);
  game.startMatch();
  T.step(3.4);
  // Si no están empatados, el tiempo termina el partido sin penales
  game.score = [2, 1]; game.matchTime = 0.05; T.step(0.2);
  const nonTie = game.state === 'ended' && !game.penalty;
  ui.hideEnd(); game.rematch(); T.step(3.4);
  // Todos caídos con empate: esperan a la enfermera (no saltan directo a penales)
  game.score = [1, 1];
  for (const pl of game.players) { pl.pos.set(0, 0, 0); pl.group.position.set(0, 0, 0); pl.die(null, game); }
  T.step(0.2);
  const waitNurse = game.state === 'play' && !game.penalty;
  for (const pl of game.players) pl.reviveIn = 0.05;
  T.step(0.1);
  const nurses = game.nurses.length;
  const visible = !!game.nurses[0]?.model?.visible;
  const nurseLine = said.find((t) => /salchicha|frenos|churro|el burro|baldosa|profesor|magistrado/.test(t)) || '';
  const nurseBanner = document.getElementById('bannerSub').textContent;
  let steps = 0;
  // sin tackles al azar de la IA: asustar a la enfermera suma 25 s de espera y vuelve inestable la prueba
  game.hitNurse = () => false;
  const n0 = game.nurses[0];
  let leaveDrift = 0;
  while ((game.players.some((pl) => pl.dead) || game.nurses.length) && steps < 400) {
    const before = n0.phase === 'leave' ? Math.abs(n0.x - n0.exitX) : null;
    T.step(0.05); steps++;
    if (before !== null) leaveDrift = Math.max(leaveDrift, Math.abs(n0.x - n0.exitX) - before);
  }
  delete game.hitNurse;
  const exitGap = Math.hypot(n0.x - n0.exitX, n0.z - n0.exitZ);
  const allRevived = game.players.every((pl) => !pl.dead && pl.hp > 0);
  // Tiempo agotado en empate -> penales, reviviendo a todos para cobrar
  game.score = [1, 1];
  game.ball.reset();
  game.matchTime = 0.02; T.step(0.05);
  const inPen = game.state === 'penalties' && !document.getElementById('penaltyPanel').classList.contains('hidden');
  const penScene = Number.isFinite(game.ball.pos.x) && Number.isFinite(game.rig.camera.position.x) && Number.isFinite(game.rig.camera.position.y) && Number.isFinite(game.rig.camera.position.z);
  const revivedForPen = game.players.every((pl) => !pl.dead && pl.hp > 0);
  let guard = 0;
  while (game.state === 'penalties' && guard < 12) {
    const pn = game.penalty;
    game.finishPenaltyKick(pn.turn === 0 ? 'goal' : 'miss');
    pn.resultTimer = 0.01;
    T.step(0.05);
    guard++;
  }
  const out = {
    nonTie, waitNurse, nurses, visible, allRevived, steps, leaveDrift, exitGap,
    nurseLine, nurseBanner, nurseGone: game.nurses.length === 0,
    inPen, penScene, revivedForPen,
    stateEnd: game.state,
    endTitle: document.getElementById('endTitle').textContent,
    endKicker: document.getElementById('endKicker').textContent,
    endScore: document.getElementById('endScore').textContent,
    endNote: document.querySelector('#endStats .cup-end-note')?.textContent || '',
    panelHidden: document.getElementById('penaltyPanel').classList.contains('hidden'),
    winner: game.penaltyResult?.winner,
  };
  ui.hideEnd();
  game.toMenu();
  return out;
});
check('tiempo agotado sin empate no va a penales', pen.nonTie);
check('caídos esperan a la enfermera tras 1 minuto', pen.waitNurse && pen.nurses > 0 && pen.visible && pen.allRevived && pen.nurseGone && pen.leaveDrift < 0.001 && pen.exitGap < 0.5, `${pen.nurses} enfermeras, steps=${pen.steps}, wait=${pen.waitNurse}, vis=${pen.visible}, revived=${pen.allRevived}, gone=${pen.nurseGone}, ${pen.nurseLine}`);
check('comentaristas dicen frases de la enfermera', !!pen.nurseLine && pen.nurseBanner.includes(pen.nurseLine), pen.nurseLine);
check('penales solo con empate, escena válida y reviven a los caídos', pen.inPen && pen.penScene && pen.revivedForPen && pen.stateEnd === 'ended' && pen.endKicker === 'DEFINIDO EN PENALES' && pen.winner === 0 && pen.endScore.includes('PENALES 3 - 0') && pen.endNote.includes('PENALES') && pen.panelHidden, `${pen.endTitle} · ${pen.endScore}`);
const penMode = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui } = T;
  game.setGameMode('penales', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(0.2);
  const started = game.state === 'penalties' && !!game.penalty && !document.getElementById('penaltyPanel').classList.contains('hidden');
  const sceneFinite = Number.isFinite(game.ball.pos.x) && Number.isFinite(game.rig.camera.position.x) && Number.isFinite(game.rig.camera.position.y) && Number.isFinite(game.rig.target.x);
  const clock = document.getElementById('clock').textContent;
  const rule = document.getElementById('rulesTag').textContent;
  const modeBtn = !!document.querySelector('[data-setting="mode"][data-value="penales"]');
  const hintHuman = document.getElementById('ppHint').textContent;
  const first = game.penalty;
  game.finishPenaltyKick('goal'); first.resultTimer = 0.01; T.step(0.05);
  const hintRival = document.getElementById('ppHint').textContent;
  let guard = 0;
  while (game.state === 'penalties' && guard < 12) {
    const pn = game.penalty;
    game.finishPenaltyKick(pn.turn === 0 ? 'goal' : 'miss');
    pn.resultTimer = 0.01;
    T.step(0.05);
    guard++;
  }
  const out = {
    started, sceneFinite, clock, rule, modeBtn, ended: game.state === 'ended',
    endKicker: document.getElementById('endKicker').textContent,
    endTitle: document.getElementById('endTitle').textContent,
    endScore: document.getElementById('endScore').textContent,
    endNote: document.querySelector('#endStats .cup-end-note')?.textContent || '',
    mvpHidden: document.getElementById('endMvp').classList.contains('hidden'),
    hintHuman, hintRival,
    endCardMarks: document.querySelectorAll('#endStats .pp-end-card .pp-mark').length,
    historyMode: game.records.history?.[0]?.mode,
    historyScore: game.records.history?.[0]?.score,
  };
  ui.hideEnd(); game.toMenu(); game.setGameMode('friendly', false);
  return out;
});
check('modo Tanda de Penales independiente', penMode.started && penMode.sceneFinite && penMode.clock === 'PENALES' && penMode.rule === 'TANDA DE PENALES' && penMode.modeBtn && penMode.hintHuman.includes('Mové') && penMode.hintRival.includes('RIVAL') && penMode.ended && penMode.endKicker === 'TANDA DE PENALES' && penMode.endTitle.includes('GANA') && penMode.endScore.includes('PENALES') && penMode.endNote.includes('TANDA DE PENALES') && penMode.endCardMarks >= 6 && penMode.mvpHidden && penMode.historyMode === 'penales' && penMode.historyScore?.[0] === 3, JSON.stringify(penMode));
const penBalance = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.setGameMode('penales', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(0.2);
  const origRandom = Math.random;
  let seed = 1234567;
  Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  let goals = 0, saves = 0, misses = 0;
  for (let i = 0; i < 30; i++) {
    const pn = game.penalty;
    pn.phase = 'ready'; pn.result = null; pn.resolved = false; pn.kicksTaken = [0, 0];
    pn.scored = [0, 0]; pn.history = [[], []];
    game.setupPenaltyKick();
    pn.aim = i % 2 === 0 ? 0.95 : -0.95;
    pn.charge = 0.85;
    game.takePenaltyShot();
    let guard = 0;
    while (pn.phase !== 'result' && guard < 60) { T.step(0.05); guard++; }
    if (pn.result === 'goal') goals++; else if (pn.result === 'save') saves++; else misses++;
  }
  Math.random = origRandom;
  game.toMenu(); game.setGameMode('friendly', false);
  return { goals, saves, misses };
});
check('penales: se puede convertir con regularidad', penBalance.goals >= 10 && penBalance.saves >= 3, JSON.stringify(penBalance));
const nurseHit = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 };
  game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  game.state = 'play';
  const pl = game.humanEntries[0].player;
  const victim = game.players.find((pl2) => pl2 !== pl && !pl2.isGK);
  victim.pos.set(0, 0, 0); victim.group.position.set(0, 0, 0); victim.die(null, game);
  victim.reviveIn = 0.05;
  T.step(0.1);
  const nurse = game.nurses[0];
  const spawned = !!nurse;
  if (nurse) game.hitPlayer(nurse, pl, 'chancla', 1, 0, 1);
  const scared = !!(nurse && nurse.scared && nurse.phase === 'leave');
  const rev = victim.reviveIn;
  let steps = 0;
  while (game.nurses.length && steps < 160) { T.step(0.05); steps++; }
  const out = {
    spawned, scared, reviveIn: rev,
    stillDead: victim.dead,
    nurseGone: game.nurses.length === 0,
    banner: document.getElementById('bannerText').textContent,
  };
  game.toMenu();
  return out;
});
check('se puede golpear a la enfermera para que no cure', nurseHit.spawned && nurseHit.scared && nurseHit.reviveIn >= 20 && nurseHit.stillDead && nurseHit.nurseGone && nurseHit.banner.includes('ENFERMERA ASUSTADA'), JSON.stringify(nurseHit));
const counterTest = await p.evaluate(() => {
  const T = window.__TOLO__, { game, ui } = T;
  game.toMenu();
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const gk = game.players.find((p) => p.isGK && p.teamId === 1);
  for (const p of game.players) { p.dead = false; p.stunTimer = 0; if (p !== gk) p.place(-12, 9, 0); }
  gk.place(0, 0, 0);
  gk.lastSaveAt = -10;
  game.ball.pos.set(0.5, 0.225, 0); game.ball.vel.set(-12 * gk.team.attack, 0, 0);
  game.ball.lastTouch = null; game.ball.lastKick = null; game.state = 'play';
  const savesBefore = gk.stats.saves || 0;
  game.resolveBallInteractions(0.016);
  ui.frame(game);
  const out = {
    save: (gk.stats.saves || 0) === savesBefore + 1,
    team: game.counterTeam,
    expected: gk.teamId,
    timer: +game.counterTimer.toFixed(1),
    mult: game.counterSpeedMult(gk.teamId),
    other: game.counterSpeedMult(1 - gk.teamId),
    tag: document.getElementById('momentumTag').textContent,
    visible: !document.getElementById('momentumTag').classList.contains('hidden'),
    parryX: +game.ball.vel.x.toFixed(2),
    parrySpeed: +Math.hypot(game.ball.vel.x, game.ball.vel.z).toFixed(1),
  };
  game.counterTimer = 0.01; game.state = 'play'; T.step(0.1);
  out.expired = game.counterTeam === -1 && game.counterSpeedMult(gk.teamId) === 1;
  game.toMenu();
  game.setGameMode('practice', false);
  return out;
});
check('contragolpe tras atajada del arquero', counterTest.save && counterTest.team === counterTest.expected && counterTest.timer > 4 && counterTest.mult > 1.08 && counterTest.other === 1 && counterTest.visible && counterTest.tag.includes('CONTRAGOLPE') && counterTest.parryX < -1 && counterTest.parrySpeed > 4 && counterTest.expired, JSON.stringify(counterTest));

// 4d) Tiro cargado: el bombazo sale más rápido, más plano (por velocidad) y con más comba
const shotPhys = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('friendly', false);
  game.input.slots[0] = { type: 'key', km: 0 };
  game.onJoin(0);
  game.setTeam(0, 0);
  game.startMatch();
  T.step(3.4);
  const pl = game.players.find((p) => p.humanSlot === 0 && p.teamId === 0);
  const gk = game.players.find((p) => p.isGK && p.teamId === 1);
  for (const q of game.players) { q.dead = false; q.stunTimer = 0; if (q !== pl && q !== gk) q.place(-12, 9, 0); }
  const kick = (power) => {
    game.state = 'play';
    game.score = [0, 0];
    gk.dead = false; gk.stunTimer = 0; gk.place(15.85, 0, 0); gk.lastSaveAt = -10;
    pl.dead = false; pl.stunTimer = 0; pl.place(9, 0, Math.PI / 2);
    pl.charging = true; pl.charge = power;
    game.ball.reset();
    game.ball.pos.set(9.5, 0.225, 0);
    game.ball.vel.set(0, 0, 0);
    game.ball.lastKick = null;
    game.ball.looseTimer = 0;
    pl.releaseShot(game, { mx: 0, mz: 1 });
    const sp = Math.hypot(game.ball.vel.x, game.ball.vel.z);
    return { speed: +sp.toFixed(1), curve: +game.ball.curve.toFixed(3), lift: +game.ball.vel.y.toFixed(2), ratio: +(game.ball.vel.y / sp).toFixed(3) };
  };
  const mid = kick(0.5);
  const bomb = kick(1.0);
  game.toMenu();
  game.setGameMode('practice', false);
  return { mid, bomb };
});
check('bombazo cargado es más rápido, más plano y con más comba que un tiro medio', shotPhys.bomb.speed > shotPhys.mid.speed * 1.45 && shotPhys.bomb.speed >= 28 && shotPhys.bomb.ratio < shotPhys.mid.ratio && shotPhys.bomb.curve > shotPhys.mid.curve, JSON.stringify(shotPhys));

const moveReal2 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz, sprint = false) => ({ ...base, mx, mz, sprint });
  const reset = (x, z, face) => {
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0; pl.stamina = 100; pl.staminaBlocked = false;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0;
    pl.place(x, z, face); pl.vel.set(0, 0, 0);
  };
  // 1) sprint progresivo: arranca con cambio de ritmo y acelera hasta tope
  reset(0, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) pl.update(1 / 60, game, intent(0, 1, true));
  const sprintEarly = { speed: pl.speed2, ramp: pl._sprintRamp };
  for (let i = 0; i < 42; i++) pl.update(1 / 60, game, intent(0, 1, true));
  const sprintLate = { speed: pl.speed2, ramp: pl._sprintRamp, max: pl.sprintSpeed };
  // 2) giro de 90° a velocidad: planta el pie, conserva inercia lateral y describe curva
  reset(0, 0, Math.PI / 2);
  pl.vel.set(8, 0, 0);
  pl.update(1 / 60, game, intent(0, 1, false));
  pl.update(1 / 60, game, intent(0, 1, false));
  const turnEarly = { vx: pl.vel.x, vz: pl.vel.z, pivot: pl._pivotTimer, skid: pl._skidTimer };
  for (let i = 0; i < 18; i++) pl.update(1 / 60, game, intent(0, 1, false));
  const turnLate = { vx: pl.vel.x, vz: pl.vel.z };
  // 3) frenada con peso desde sprint: desliza, levanta polvo y después se detiene
  reset(0, 0, Math.PI / 2);
  pl.vel.set(0, 0, 7.6);
  for (let i = 0; i < 6; i++) pl.update(1 / 60, game, intent(0, 0, false));
  const brakeSlide = { speed: pl.speed2, skid: pl._skidTimer, accelKick: pl._accelKick };
  for (let i = 0; i < 55; i++) pl.update(1 / 60, game, intent(0, 0, false));
  const brakeRest = { speed: pl.speed2 };
  reset(0, 0, Math.PI / 2);
  game.toMenu();
  return { sprintEarly, sprintLate, turnEarly, turnLate, brakeSlide, brakeRest };
});
check('movimiento realista 2: sprint progresivo, inercia lateral al girar, planta el pie y frenada con peso', moveReal2.sprintLate.ramp > 0.95 && moveReal2.sprintEarly.ramp < 0.45 && moveReal2.sprintLate.speed > moveReal2.sprintEarly.speed * 1.25 && moveReal2.turnEarly.pivot > 0 && moveReal2.turnEarly.skid > 0 && Math.abs(moveReal2.turnEarly.vx) > 2.0 && moveReal2.turnEarly.vz > 0.25 && moveReal2.turnLate.vz > moveReal2.turnLate.vx * 1.4 && moveReal2.brakeSlide.skid > 0 && moveReal2.brakeSlide.speed > 3.2 && moveReal2.brakeSlide.accelKick < -0.05 && moveReal2.brakeRest.speed < 0.7, JSON.stringify(moveReal2));

const moveReal3 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz, sprint = false) => ({ ...base, mx, mz, sprint });
  const reset = (x, z, face, stamina = 100) => {
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl.place(x, z, face); pl.vel.set(0, 0, 0);
    pl.stamina = stamina; pl.staminaBlocked = false;
  };
  // 1) a sprint el cuerpo gira más lento que al trote (sin plantar el pie)
  reset(0, 0, Math.PI / 2);
  pl.vel.set(2.0, 0, 0);
  const f0low = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 1, false));
  const turnLow = Math.abs(pl.face - f0low);
  reset(0, 0, Math.PI / 2);
  pl.vel.set(8.5, 0, 0);
  const f0high = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 1, false));
  const turnHigh = Math.abs(pl.face - f0high);
  // 2) piernas cansadas: por debajo de 24 de stamina el arranque es más pesado
  reset(0, 0, Math.PI / 2, 100);
  for (let i = 0; i < 5; i++) pl.update(1 / 60, game, intent(0, 1, false));
  const freshSpeed = pl.speed2;
  reset(0, 0, Math.PI / 2, 5);
  for (let i = 0; i < 5; i++) pl.update(1 / 60, game, intent(0, 1, false));
  const tiredSpeed = pl.speed2;
  // 3) hombro a hombro con peso corporal: el grandote corre al chiquito
  const big = game.players.find((p) => p.size === 'big' && !p.isGK && p !== pl) || game.players.find((p) => p.size === 'big');
  const small = game.players.find((p) => p.size === 'small' && !p.isGK && p !== big) || game.players.find((p) => p.size === 'small' && p !== big);
  const rad = ((big.radius || 0.42) + (small.radius || 0.42)) * 0.978;
  for (const q of [big, small]) { q.dead = false; q.stunTimer = 0; q.slowTimer = 0; q.tackleTimer = 0; q.vel.set(0, 0, 0); q._jostleTimer = 0; }
  big.place(0, 0, Math.PI / 2); small.place(rad - 0.08, 0, -Math.PI / 2);
  big.vel.set(6.2, 0, 0);
  const bigX0 = big.pos.x, smallX0 = small.pos.x, bigV0 = big.vel.x;
  game.resolvePlayerCollisions();
  const bigMove = Math.abs(big.pos.x - bigX0), smallMove = Math.abs(small.pos.x - smallX0);
  const bigSlow = bigV0 - big.vel.x, smallKick = small.vel.x;
  const jostle = { a: big._jostleTimer || 0, b: small._jostleTimer || 0, ax: big._jostleX || 0, bx: small._jostleX || 0 };
  reset(0, 0, Math.PI / 2);
  game.toMenu();
  return { turnLow, turnHigh, freshSpeed, tiredSpeed, bigMove, smallMove, bigSlow, smallKick, jostle, scales: [big.bodyScale, small.bodyScale] };
});
check('movimiento realista 3: giro más pesado a sprint, fatiga en el arranque y choque hombro a hombro según peso corporal', moveReal3.turnHigh > 0.02 && moveReal3.turnHigh < moveReal3.turnLow * 0.93 && moveReal3.tiredSpeed < moveReal3.freshSpeed * 0.96 && moveReal3.smallMove > moveReal3.bigMove * 1.2 && moveReal3.bigSlow > 0.2 && moveReal3.smallKick > moveReal3.bigSlow * 1.1 && moveReal3.jostle.a > 0 && moveReal3.jostle.b > 0 && moveReal3.jostle.ax < 0 && moveReal3.jostle.bx > 0, JSON.stringify({ turnLow: +moveReal3.turnLow.toFixed(3), turnHigh: +moveReal3.turnHigh.toFixed(3), fresh: +moveReal3.freshSpeed.toFixed(2), tired: +moveReal3.tiredSpeed.toFixed(2), bigMove: +moveReal3.bigMove.toFixed(4), smallMove: +moveReal3.smallMove.toFixed(4), bigSlow: +moveReal3.bigSlow.toFixed(2), smallKick: +moveReal3.smallKick.toFixed(2), jostle: moveReal3.jostle, scales: moveReal3.scales }));

const moveReal4 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz, extra = {}) => ({ ...base, mx, mz, ...extra });
  const reset = (face = Math.PI / 2) => {
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0; pl.stamina = 100; pl.staminaBlocked = false;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0;
    pl.place(0, 0, face); pl.vel.set(0, 0, 0);
  };
  // 1) quiebre a 180° frena más el envión que un quiebre de 90°
  reset();
  pl.vel.set(8, 0, 0);
  pl.update(1 / 60, game, intent(0, 1, { shootHeld: false })); // 90° hacia +z
  const speedPerp = pl.speed2;
  reset();
  pl.vel.set(8, 0, 0);
  pl.update(1 / 60, game, intent(-1, 0, { shootHeld: false })); // 180° hacia -x
  const speedRev = pl.speed2;
  const pivot = { perp: speedPerp, rev: speedRev, timer: pl._pivotTimer };
  // 2) el torso entra al quiebre con resorte propio: se inclina, se pasa y se asienta
  reset();
  pl.vel.set(8, 0, 0);
  for (let i = 0; i < 4; i++) pl.update(1 / 60, game, intent(0, 1));
  const rollEarly = pl._bodyRoll;
  const rollVel = pl._bodyRollVel;
  for (let i = 0; i < 10; i++) pl.update(1 / 60, game, intent(0, 1));
  const rollPeak = pl._bodyRoll;
  // al seguir derecho el resorte lo devuelve cerca de cero con un pequeño rebote
  for (let i = 0; i < 70; i++) pl.update(1 / 60, game, intent(1, 0));
  const rollSettled = pl._bodyRoll;
  // 3) cargando el disparo el cuerpo gira más plantado
  reset();
  pl.vel.set(2, 0, 0);
  const f0 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 1));
  const turnFree = Math.abs(pl.face - f0);
  reset();
  pl.vel.set(2, 0, 0); pl.charging = true; pl.charge = 0.5;
  const c0 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 1, { shootHeld: true }));
  const turnCharge = Math.abs(pl.face - c0);
  reset();
  game.toMenu();
  return { pivot, rollEarly, rollPeak, rollVel, rollSettled, turnFree, turnCharge };
});
check('movimiento realista 4: freno al revertir 180°, balanceo del torso con resorte y giro plantado al cargar el disparo', moveReal4.pivot.perp > 5 && moveReal4.pivot.rev < moveReal4.pivot.perp * 0.93 && moveReal4.pivot.timer > 0 && Math.abs(moveReal4.rollEarly) > 0.003 && Math.abs(moveReal4.rollPeak) > 0.04 && Math.abs(moveReal4.rollVel) > 0.15 && Math.abs(moveReal4.rollSettled) < 0.05 && moveReal4.turnFree > 0.02 && moveReal4.turnCharge < moveReal4.turnFree * 0.95, JSON.stringify({ perp: +moveReal4.pivot.perp.toFixed(2), rev: +moveReal4.pivot.rev.toFixed(2), rollEarly: +moveReal4.rollEarly.toFixed(3), rollPeak: +moveReal4.rollPeak.toFixed(3), rollVel: +moveReal4.rollVel.toFixed(3), rollSettled: +moveReal4.rollSettled.toFixed(3), turnFree: +moveReal4.turnFree.toFixed(3), turnCharge: +moveReal4.turnCharge.toFixed(3) }));

const moveReal5 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz, extra = {}) => ({ ...base, mx, mz, ...extra });
  const parkBall = () => { game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null; };
  const reset = (face = 0, stamina = 100) => {
    parkBall();
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0;
    pl.place(0, 0, face); pl.vel.set(0, 0, 0);
    pl.stamina = stamina; pl.staminaBlocked = false;
  };
  // 1) después de un choque de hombro el cuerpo queda un instante desbalanceado
  reset(0);
  for (let i = 0; i < 5; i++) pl.update(1 / 60, game, intent(0, 1));
  const freeSpeed = pl.speed2;
  reset(0); pl._jostleTimer = 0.22; pl._jostleX = 1; pl._jostleZ = 0;
  for (let i = 0; i < 5; i++) pl.update(1 / 60, game, intent(0, 1));
  const jostleSpeed = pl.speed2;
  // 2) y también gira más lento mientras se recompone
  reset(0); pl.vel.set(0, 0, 2);
  const f0 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnFree = Math.abs(pl.face - f0);
  reset(0); pl.vel.set(0, 0, 2); pl._jostleTimer = 0.22; pl._jostleX = 1; pl._jostleZ = 0;
  const f1 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnJostle = Math.abs(pl.face - f1);
  // 3) piernas cansadas también giran más pesado
  reset(0, 100); pl.vel.set(0, 0, 2);
  const f2 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnFresh = Math.abs(pl.face - f2);
  reset(0, 5); pl.vel.set(0, 0, 2);
  const f3 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnTired = Math.abs(pl.face - f3);
  // 4) llevar la pelota pegada al pie resta un poco de velocidad
  reset(0);
  for (let i = 0; i < 30; i++) pl.update(1 / 60, game, intent(0, 1));
  const runFree = pl.speed2;
  reset(0);
  game.ball.pos.set(0, 0.225, 0.7);
  game.possessionTeam = pl.teamId; game.possessionOwner = pl;
  for (let i = 0; i < 30; i++) pl.update(1 / 60, game, intent(0, 1));
  const runCarry = pl.speed2;
  // 5) resorte de cabeceo: se inclina al arrancar y frena hacia atrás al parar
  reset(0); parkBall();
  let pitchAccel = 0;
  for (let i = 0; i < 25; i++) { pl.update(1 / 60, game, intent(0, 1)); pitchAccel = Math.max(pitchAccel, pl._bodyPitch); }
  let pitchStopMin = 0;
  for (let i = 0; i < 25; i++) { pl.update(1 / 60, game, intent(0, 0)); pitchStopMin = Math.min(pitchStopMin, pl._bodyPitch); }
  for (let i = 0; i < 35; i++) pl.update(1 / 60, game, intent(0, 0));
  const pitchSettled = pl._bodyPitch;
  reset(0);
  game.toMenu();
  return { freeSpeed, jostleSpeed, turnFree, turnJostle, turnFresh, turnTired, runFree, runCarry, pitchAccel, pitchStopMin, pitchSettled };
});
check('movimiento realista 5: desequilibrio tras choque, fatiga al girar, peso de llevar la pelota y resorte de cabeceo del torso', moveReal5.jostleSpeed < moveReal5.freeSpeed * 0.95 && moveReal5.turnJostle < moveReal5.turnFree * 0.97 && moveReal5.turnTired < moveReal5.turnFresh * 0.98 && moveReal5.runCarry < moveReal5.runFree * 0.99 && moveReal5.pitchAccel > 0.01 && moveReal5.pitchStopMin < -0.003 && Math.abs(moveReal5.pitchSettled) < 0.02, JSON.stringify({ freeSpeed: +moveReal5.freeSpeed.toFixed(2), jostleSpeed: +moveReal5.jostleSpeed.toFixed(2), turnFree: +moveReal5.turnFree.toFixed(3), turnJostle: +moveReal5.turnJostle.toFixed(3), turnFresh: +moveReal5.turnFresh.toFixed(3), turnTired: +moveReal5.turnTired.toFixed(3), runFree: +moveReal5.runFree.toFixed(2), runCarry: +moveReal5.runCarry.toFixed(2), pitchAccel: +moveReal5.pitchAccel.toFixed(3), pitchStopMin: +moveReal5.pitchStopMin.toFixed(3), pitchSettled: +moveReal5.pitchSettled.toFixed(3) }));

const moveReal6 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz) => ({ ...base, mx, mz });
  const parkBall = () => { game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null; };
  const reset = (stamina = 100) => {
    parkBall();
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0;
    pl.place(0, 0, 0); pl.vel.set(0, 0, 0);
    pl.stamina = stamina; pl.staminaBlocked = false;
  };
  // 1) plantar y frenar un quiebre brusco gasta más stamina que seguir derecho
  reset(100); pl.vel.set(8, 0, 0);
  pl.update(1 / 60, game, intent(0, 1));
  const staminaCut = pl.stamina;
  reset(100); pl.vel.set(2, 0, 0);
  pl.update(1 / 60, game, intent(0, 1));
  const staminaStraight = pl.stamina;
  // 2) llevar la pelota también hace girar un poco más pesado
  reset(100); pl.vel.set(0, 0, 2);
  const f0 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnFree = Math.abs(pl.face - f0);
  reset(100);
  game.ball.pos.set(0, 0.225, 0.7); game.possessionTeam = pl.teamId; game.possessionOwner = pl;
  pl.vel.set(0, 0, 2);
  const f1 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnCarry = Math.abs(pl.face - f1);
  reset(100);
  game.toMenu();
  return { staminaCut, staminaStraight, turnFree, turnCarry };
});
check('movimiento realista 6: el quiebre brusco gasta stamina y llevar la pelota hace girar más pesado', moveReal6.staminaStraight - moveReal6.staminaCut > 0.8 && moveReal6.staminaCut < 99 && moveReal6.turnFree > 0.02 && moveReal6.turnCarry < moveReal6.turnFree * 0.98, JSON.stringify({ staminaCut: +moveReal6.staminaCut.toFixed(2), staminaStraight: +moveReal6.staminaStraight.toFixed(2), turnFree: +moveReal6.turnFree.toFixed(3), turnCarry: +moveReal6.turnCarry.toFixed(3) }));

const moveReal7 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const oldWeather = game.weatherMode, oldResolved = game.resolvedWeather;
  const setWet = (on) => {
    game.weatherMode = on ? 'lluvia' : (oldWeather === 'lluvia' ? 'noche' : oldWeather);
    game.resolvedWeather = on ? 'lluvia' : (oldResolved === 'lluvia' ? 'noche' : oldResolved);
  };
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz) => ({ ...base, mx, mz });
  const parkBall = () => { game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null; };
  const reset = (face = 0) => {
    parkBall();
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0;
    pl.place(0, 0, face); pl.vel.set(0, 0, 0); pl.stamina = 100; pl.staminaBlocked = false;
  };
  // 1) cancha mojada: menos arranque
  setWet(false); reset();
  for (let i = 0; i < 10; i++) pl.update(1 / 60, game, intent(0, 1));
  const dryAccel = pl.speed2;
  setWet(true); reset();
  for (let i = 0; i < 10; i++) pl.update(1 / 60, game, intent(0, 1));
  const wetAccel = pl.speed2;
  // 2) mojada: conserva más el deslizamiento lateral
  setWet(false); reset(0); pl.vel.set(8, 0, 0);
  for (let i = 0; i < 12; i++) pl.update(1 / 60, game, intent(0, 1));
  const dryVx = pl.vel.x;
  setWet(true); reset(0); pl.vel.set(8, 0, 0);
  for (let i = 0; i < 12; i++) pl.update(1 / 60, game, intent(0, 1));
  const wetVx = pl.vel.x;
  // 3) mojada: frena más largo
  setWet(false); reset(0); pl.vel.set(0, 0, 7.6);
  for (let i = 0; i < 6; i++) pl.update(1 / 60, game, intent(0, 0));
  const dryBrake = pl.speed2;
  setWet(true); reset(0); pl.vel.set(0, 0, 7.6);
  for (let i = 0; i < 6; i++) pl.update(1 / 60, game, intent(0, 0));
  const wetBrake = pl.speed2;
  setWet(false); game.weatherMode = oldWeather; game.resolvedWeather = oldResolved;
  reset(); game.toMenu();
  return { dryAccel, wetAccel, dryVx, wetVx, dryBrake, wetBrake };
});
check('movimiento realista 7: con lluvia la cancha mojada arranca menos, desliza más y frena más largo', moveReal7.wetAccel < moveReal7.dryAccel * 0.96 && moveReal7.wetVx > moveReal7.dryVx * 1.05 && moveReal7.wetBrake > moveReal7.dryBrake * 1.05, JSON.stringify({ dryAccel: +moveReal7.dryAccel.toFixed(2), wetAccel: +moveReal7.wetAccel.toFixed(2), dryVx: +moveReal7.dryVx.toFixed(2), wetVx: +moveReal7.wetVx.toFixed(2), dryBrake: +moveReal7.dryBrake.toFixed(2), wetBrake: +moveReal7.wetBrake.toFixed(2) }));

const moveReal8 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const oldWeather = game.weatherMode, oldResolved = game.resolvedWeather;
  const setWet = (on) => {
    game.weatherMode = on ? 'lluvia' : (oldWeather === 'lluvia' ? 'noche' : oldWeather);
    game.resolvedWeather = on ? 'lluvia' : (oldResolved === 'lluvia' ? 'noche' : oldResolved);
  };
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: true, switchPressed: false, switchHeld: false };
  const parkBall = () => { game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null; };
  const reset = () => {
    parkBall();
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0; pl._stepFxTimer = 0;
    pl.place(0, 0, 0); pl.vel.set(0, 0, 0); pl.stamina = 100; pl.staminaBlocked = false;
  };
  const origDust = game.fx.dust.bind(game.fx);
  let calls = [];
  game.fx.dust = (pos, dir, color) => { calls.push(color); return origDust(pos, dir, color); };
  setWet(false); reset(); calls = [];
  for (let i = 0; i < 60; i++) pl.update(1 / 60, game, { ...base, mx: 0, mz: 1 });
  const dryCalls = calls.slice();
  setWet(true); reset(); calls = [];
  for (let i = 0; i < 60; i++) pl.update(1 / 60, game, { ...base, mx: 0, mz: 1 });
  const wetCalls = calls.slice();
  game.fx.dust = origDust;
  setWet(false); game.weatherMode = oldWeather; game.resolvedWeather = oldResolved;
  reset(); game.toMenu();
  return { dryCalls, wetCalls };
});
check('movimiento realista 8: las pisadas levantan polvo y con lluvia salpican agua', moveReal8.dryCalls.length >= 2 && moveReal8.dryCalls.every((c) => c === 0xbfae94) && moveReal8.wetCalls.length >= 2 && moveReal8.wetCalls.every((c) => c === 0x9fb7c9), JSON.stringify({ dry: moveReal8.dryCalls, wet: moveReal8.wetCalls }));

const moveReal9 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const intent = (mx, mz) => ({ ...base, mx, mz });
  const reset = (hpFactor = 1) => {
    game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null;
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0;
    pl.place(0, 0, 0); pl.vel.set(0, 0, 0); pl.stamina = 100; pl.staminaBlocked = false;
    pl.hp = pl.maxHp * hpFactor; pl.lowHealthSaid = false;
  };
  reset(1);
  for (let i = 0; i < 30; i++) pl.update(1 / 60, game, intent(0, 1));
  const fullSpeed = pl.speed2;
  reset(0.2);
  for (let i = 0; i < 30; i++) pl.update(1 / 60, game, intent(0, 1));
  const limpSpeed = pl.speed2;
  reset(1); pl.vel.set(0, 0, 2);
  const f0 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnFull = Math.abs(pl.face - f0);
  reset(0.2); pl.vel.set(0, 0, 2);
  const f1 = pl.face;
  for (let i = 0; i < 3; i++) pl.update(1 / 60, game, intent(1, 0));
  const turnLimp = Math.abs(pl.face - f1);
  reset(1); game.toMenu();
  return { fullSpeed, limpSpeed, turnFull, turnLimp };
});
check('movimiento realista 9: malherido el jugador cojea y pierde arranque y giro', moveReal9.limpSpeed < moveReal9.fullSpeed * 0.97 && moveReal9.turnLimp < moveReal9.turnFull * 0.97, JSON.stringify({ fullSpeed: +moveReal9.fullSpeed.toFixed(2), limpSpeed: +moveReal9.limpSpeed.toFixed(2), turnFull: +moveReal9.turnFull.toFixed(3), turnLimp: +moveReal9.turnLimp.toFixed(3) }));

const moveReal10 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const fat = game.players.find((p) => p.cfg?.bodyType === 'fat');
  const thin = game.players.find((p) => p.cfg?.bodyType === 'thin');
  const ratio = (p) => ({
    mass: +p.bodyMass.toFixed(2),
    speed: +(p.sprintSpeed / p.profile.sprintSpeed).toFixed(3),
    accel: +(p.accel / p.profile.accel).toFixed(3),
    turn: +(p.turnRate / p.profile.turn).toFixed(3),
  });
  game.toMenu();
  return { fat: fat ? ratio(fat) : null, thin: thin ? ratio(thin) : null };
});
check('movimiento realista 10: la complexión pesa (gordito más pesado y lento, flaco más liviano y ágil)', !!moveReal10.fat && !!moveReal10.thin && moveReal10.fat.mass > moveReal10.thin.mass * 1.2 && moveReal10.fat.mass > 1 && moveReal10.thin.mass < 1 && moveReal10.fat.speed < 1 && moveReal10.thin.speed > 1 && moveReal10.fat.accel < moveReal10.thin.accel && moveReal10.fat.turn < moveReal10.thin.turn, JSON.stringify(moveReal10));

const moveReal11 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const oldWeather = game.weatherMode, oldResolved = game.resolvedWeather;
  const setWet = (on) => {
    game.weatherMode = on ? 'lluvia' : (oldWeather === 'lluvia' ? 'noche' : oldWeather);
    game.resolvedWeather = on ? 'lluvia' : (oldResolved === 'lluvia' ? 'noche' : oldResolved);
  };
  const base = { mx: 0, mz: 0, shootHeld: false, shootPressed: false, shortPressed: false, longPressed: false, crossPressed: false, crossHeld: false, itemPressed: false, sprint: false, switchPressed: false, switchHeld: false };
  const reset = () => {
    game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null;
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.tackleCd = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0;
    pl.place(0, 0, 0); pl.vel.set(0, 0, 0); pl.stamina = 100; pl.staminaBlocked = false; pl.hp = pl.maxHp;
  };
  const run = (wet) => {
    setWet(wet); reset();
    pl.startTackle(game, 0.5);
    const timer0 = pl.tackleTimer, cd0 = pl.tackleCd;
    const x0 = pl.pos.x, z0 = pl.pos.z;
    for (let i = 0; i < 12; i++) pl.update(1 / 60, game, base);
    return { timer: timer0, cd: cd0, dist: Math.hypot(pl.pos.x - x0, pl.pos.z - z0), speed: pl.speed2 };
  };
  const dry = run(false);
  const wet = run(true);
  setWet(false); game.weatherMode = oldWeather; game.resolvedWeather = oldResolved;
  reset(); game.toMenu();
  return { dry, wet };
});
check('movimiento realista 11: con lluvia la plancha desliza más lejos, dura más y recupera más lento', moveReal11.wet.timer > moveReal11.dry.timer * 1.12 && moveReal11.wet.cd > moveReal11.dry.cd * 1.04 && moveReal11.wet.dist > moveReal11.dry.dist * 1.04, JSON.stringify({ dry: { timer: +moveReal11.dry.timer.toFixed(2), cd: +moveReal11.dry.cd.toFixed(2), dist: +moveReal11.dry.dist.toFixed(2) }, wet: { timer: +moveReal11.wet.timer.toFixed(2), cd: +moveReal11.wet.cd.toFixed(2), dist: +moveReal11.wet.dist.toFixed(2) } }));

const moveReal12 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const fat = game.players.find((p) => p.cfg?.bodyType === 'fat');
  const thin = game.players.find((p) => p.cfg?.bodyType === 'thin');
  const ratio = (p) => ({
    drain: +(p.staminaDrain / p.profile.staminaDrain).toFixed(3),
    regen: +(p.staminaRegen / p.profile.staminaRegen).toFixed(3),
  });
  game.toMenu();
  return { fat: fat ? ratio(fat) : null, thin: thin ? ratio(thin) : null };
});
check('movimiento realista 12: la complexión también cambia el aguante (gordito gasta más y recupera menos; flaco aguanta más)', !!moveReal12.fat && !!moveReal12.thin && moveReal12.fat.drain > moveReal12.thin.drain * 1.1 && moveReal12.fat.regen < moveReal12.thin.regen * 0.95, JSON.stringify(moveReal12));

const moveReal13 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const reset = (stamina = 100) => {
    game.ball.pos.set(18, 0.225, 18); game.ball.vel.set(0, 0, 0); game.possessionTeam = null; game.possessionOwner = null;
    pl.dead = false; pl.stunTimer = 0; pl.slowTimer = 0; pl.shockTimer = 0; pl.cover = false; pl.charging = false;
    pl.tackleTimer = 0; pl.tackleCd = 0; pl.dashTimer = 0; pl.coverLock = 0;
    pl._sprintRamp = 0; pl._pivotTimer = 0; pl._skidTimer = 0; pl._accelKick = 0; pl._jostleTimer = 0;
    pl._bodyRoll = 0; pl._bodyRollVel = 0; pl._bodyPitch = 0; pl._bodyPitchVel = 0;
    pl.place(0, 0, 0); pl.vel.set(0, 0, 0); pl.stamina = stamina; pl.staminaBlocked = false; pl.hp = pl.maxHp;
  };
  reset(100); pl.startTackle(game, 0.2);
  const lightCost = 100 - pl.stamina;
  reset(100); pl.startTackle(game, 0.9);
  const heavyCost = 100 - pl.stamina;
  reset(2); pl.startTackle(game, 1);
  const exhausted = { stamina: pl.stamina, blocked: pl.staminaBlocked };
  reset(100); game.toMenu();
  return { lightCost, heavyCost, exhausted };
});
check('movimiento realista 13: la plancha gasta stamina y una cargada gasta más; si no queda aire queda bloqueado', moveReal13.lightCost >= 3.5 && moveReal13.heavyCost > moveReal13.lightCost * 1.5 && moveReal13.exhausted.stamina === 0 && moveReal13.exhausted.blocked, JSON.stringify({ lightCost: +moveReal13.lightCost.toFixed(2), heavyCost: +moveReal13.heavyCost.toFixed(2), exhausted: moveReal13.exhausted }));

const moveReal14 = await p.evaluate(() => {
  const T = window.__TOLO__, { game } = T;
  game.toMenu();
  game.setGameMode('practice', false);
  game.input.slots[0] = { type: 'key', km: 0 }; game.onJoin(0); game.setTeam(0, 0);
  game.startMatch(); T.step(3.4);
  const pl = game.humanEntries[0].player;
  const shoot = (stamina, jostle, charge = 0.6) => {
    pl.dead = false; pl.stunTimer = 0; pl.place(0, 0, 0); pl.vel.set(0, 0, 0);
    pl.stamina = stamina; pl._jostleTimer = jostle; pl.charge = charge; game.hitStop = 0;
    game.ball.pos.set(0.5, 0.225, 0); game.ball.vel.set(0, 0, 0);
    pl.releaseShot(game);
    return { speed: Math.hypot(game.ball.vel.x, game.ball.vel.z), lift: game.ball.vel.y, hitStop: game.hitStop };
  };
  const fresh = shoot(100, 0), tired = shoot(0, 0), off = shoot(100, 0.22), tiredBomb = shoot(0, 0, 1);
  game.toMenu();
  return { fresh, tired, off, tiredBomb };
});
check('movimiento realista 14: cansado patea más débil y desbalanceado el tiro sale mordido y más alto', moveReal14.fresh.speed > 15 && moveReal14.tired.speed < moveReal14.fresh.speed * 0.92 && moveReal14.off.speed < moveReal14.fresh.speed * 0.94 && moveReal14.off.lift > moveReal14.fresh.lift * 1.15 && moveReal14.tiredBomb.hitStop >= 0.05, JSON.stringify(moveReal14));

await p.close();

// 6) Multijugador local de demostración (host + invitado)
const host = await openPage();
const client = await openPage();
await host.evaluate(() => { const T = window.__TOLO__; T.renderer.setAnimationLoop(null); T.game.setVenue('palogrande', false); T.net.hostLan(8765); });
await sleep(200);
await client.evaluate(() => { const T = window.__TOLO__; T.renderer.setAnimationLoop(null); T.net.joinLan('demo'); });
await sleep(350);
const connected = await host.evaluate(() => window.__TOLO__.net.connected) && await client.evaluate(() => window.__TOLO__.net.connected);
await host.evaluate(() => {
  document.getElementById('netTeamA').value = '2';
  document.getElementById('netTeamB').value = '3';
  document.getElementById('netVenue').value = 'palogrande';
  document.getElementById('netWeather').value = 'atardecer';
  document.getElementById('netDuration').value = '120';
  window.__TOLO__.net.startHostMatch(window.__TOLO__.ui.getNetConfig());
});
for (let i = 0; i < 26; i++) {
  await host.evaluate(() => window.__TOLO__.step(0.15));
  await sleep(15);
  await client.evaluate(() => window.__TOLO__.step(0.15));
  await sleep(10);
}
const netState = await host.evaluate(() => {
  const g = window.__TOLO__.game;
  return { state: g.state, netHost: g.netHost, remoteSlot: g.humanEntries.some((e) => e.slot === 1), venue: g.venue };
}).then(async (h) => ({ host: h, client: await client.evaluate(() => ({ state: window.__TOLO__.game.state, netClient: window.__TOLO__.game.netClient, venue: window.__TOLO__.game.venue })) }));
check('conexión red local host/invitado', connected);
await host.evaluate(() => window.__TOLO__.net.sendChat('¡Vaya!'));
await sleep(150);
const chatToast = await client.evaluate(() => document.getElementById('toast').textContent);
check('chat rápido en red', chatToast.includes('P1: ¡Vaya!'), chatToast);
check('partida en red sincronizada', netState.host.state === 'play' && netState.client.state === 'play' && netState.host.netHost && netState.client.netClient && netState.client.venue === 'palogrande');
const guestSide = await client.evaluate(() => {
  const g = window.__TOLO__.game;
  return {
    entrySlot: g.humanEntries[0]?.slot,
    entryTeam: g.humanEntries[0]?.team,
    playerTeam: g.humanEntries[0]?.player?.teamId,
    cards: document.querySelectorAll('#cards .card').length,
  };
});
check('invitado se muestra como P2 en su equipo', guestSide.entrySlot === 1 && guestSide.entryTeam === 1 && guestSide.playerTeam === 1 && guestSide.cards === 1, JSON.stringify(guestSide));
const netCfg = await host.evaluate(() => ({ teamA: window.__TOLO__.game.sideTeamIds[0], teamB: window.__TOLO__.game.sideTeamIds[1], duration: window.__TOLO__.game.matchDuration, ping: window.__TOLO__.net.ping, tag: document.getElementById('netTag').textContent }))
  .then(async (h) => ({ host: h, client: await client.evaluate(() => ({ teamA: window.__TOLO__.game.sideTeamIds[0], teamB: window.__TOLO__.game.sideTeamIds[1], duration: window.__TOLO__.game.matchDuration, weather: window.__TOLO__.game.weatherMode })) }));
check('configuración de red host→invitado', netCfg.host.teamA === 2 && netCfg.host.teamB === 3 && netCfg.client.teamA === 2 && netCfg.client.teamB === 3 && netCfg.client.duration === 120 && netCfg.client.weather === 'atardecer' && typeof netCfg.host.ping === 'number' && netCfg.host.tag.includes('ms'), JSON.stringify(netCfg));
const beforePos = await host.evaluate(() => window.__TOLO__.game.players.find((p) => p.humanSlot === 1)?.pos.toArray().map((v) => +v.toFixed(2)));
await client.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', key: 'd', bubbles: true })));
for (let i = 0; i < 12; i++) {
  await client.evaluate(() => window.__TOLO__.step(0.05)); await sleep(25);
  await host.evaluate(() => window.__TOLO__.step(0.05)); await sleep(15);
}
await client.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD', key: 'd', bubbles: true })));
const afterPos = await host.evaluate(() => window.__TOLO__.game.players.find((p) => p.humanSlot === 1)?.pos.toArray().map((v) => +v.toFixed(2)));
check('entrada del invitado mueve su jugador en el host', !!beforePos && !!afterPos && (Math.abs(beforePos[0] - afterPos[0]) + Math.abs(beforePos[2] - afterPos[2]) > 0.1), JSON.stringify({ beforePos, afterPos }));
// simular corte y reconexión automática
await client.evaluate(() => window.__TOLO__.net._onBridgeEvent('closed', ''));
await host.evaluate(() => window.__TOLO__.net._onBridgeEvent('closed', ''));
const lost = await host.evaluate(() => ({ state: window.__TOLO__.game.state, waiting: window.__TOLO__.net._pausedForReconnect }));
for (let i = 0; i < 14; i++) {
  await client.evaluate(() => window.__TOLO__.step(0.15)); await sleep(30);
  await host.evaluate(() => window.__TOLO__.step(0.15)); await sleep(25);
  if (i === 5) await sleep(220);
}
const resumed = await host.evaluate(() => ({ connected: window.__TOLO__.net.connected, state: window.__TOLO__.game.state, waiting: window.__TOLO__.net._pausedForReconnect }))
  .then(async (h) => ({ host: h, client: await client.evaluate(() => ({ connected: window.__TOLO__.net.connected, state: window.__TOLO__.game.state, netClient: window.__TOLO__.game.netClient })) }));
check('reconexión automática reanuda la partida', lost.state === 'paused' && lost.waiting && resumed.host.connected && resumed.client.connected && resumed.host.state === 'play' && resumed.client.state === 'play' && !resumed.host.waiting);
await host.evaluate(() => window.__TOLO__.net.stop(true));
await sleep(200);
const clientAfter = await client.evaluate(() => ({ state: window.__TOLO__.game.state, netClient: window.__TOLO__.game.netClient }));
check('cortar red vuelve al menú', clientAfter.state === 'menu' && !clientAfter.netClient);
await host.close(); await client.close();

check('sin errores de consola/página', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
server.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} pruebas OK`);
process.exit(failed.length ? 1 : 0);
