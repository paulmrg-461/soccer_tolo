// ============================================================
//  Input: teclado para 4 + gamepads (hot-join)
//  Acciones por intención, no por tecla (input-systems)
// ============================================================
import { KEYMAPS } from './const.js';
import { clamp } from './utils.js';

const MOVE_CODES = new Set();
for (const km of KEYMAPS) {
  for (const k of ['up', 'down', 'left', 'right', 'shoot', 'short', 'long', 'cross', 'sprint', 'switch', 'join']) {
    if (km[k]) MOVE_CODES.add(km[k]);
  }
}
MOVE_CODES.add('Enter');
MOVE_CODES.add('NumpadEnter');
MOVE_CODES.add('Escape');
MOVE_CODES.add('KeyP');
MOVE_CODES.add('KeyM');
MOVE_CODES.add('KeyC');
MOVE_CODES.add('KeyR');

const DEADZONE = 0.18;
const CURVE = 1.25;
const DEFAULT_KEYMAPS = KEYMAPS.map((km) => ({ ...km }));
const REMAP_ACTIONS = ['up', 'down', 'left', 'right', 'shoot', 'short', 'long', 'cross', 'sprint', 'switch'];

function rebuildMoveCodes() {
  MOVE_CODES.clear();
  for (const km of KEYMAPS) {
    for (const k of ['up', 'down', 'left', 'right', 'shoot', 'short', 'long', 'cross', 'sprint', 'switch', 'join']) {
      if (km[k]) MOVE_CODES.add(km[k]);
    }
  }
  for (const c of ['Enter', 'NumpadEnter', 'Escape', 'KeyP', 'KeyM', 'KeyC', 'KeyR', 'KeyH']) MOVE_CODES.add(c);
}

export function keyLabel(code) {
  if (!code) return '—';
  const map = {
    Space: 'ESPACIO', ShiftLeft: 'LSHIFT', ShiftRight: 'RSHIFT', ControlLeft: 'LCTRL', ControlRight: 'RCTRL',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadAdd: 'NUM+', NumpadEnter: 'NUM ENTER',
    Enter: 'ENTER', Tab: 'TAB', AltLeft: 'LALT', AltRight: 'RALT', CapsLock: 'CAPS', Backspace: 'BACKSPACE',
  };
  if (map[code]) return map[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'NUM' + code.slice(6);
  return code.toUpperCase();
}

export function applyKeyRemaps(remaps = {}) {
  for (const km of KEYMAPS) {
    const orig = DEFAULT_KEYMAPS[KEYMAPS.indexOf(km)];
    for (const action of REMAP_ACTIONS) if (orig[action]) km[action] = orig[action];
    km.join = km.shoot;
    km.shootLabel = keyLabel(km.shoot);
    km.shortLabel = keyLabel(km.short);
    km.longLabel = keyLabel(km.long);
    km.crossLabel = keyLabel(km.cross);
    km.sprintLabel = keyLabel(km.sprint);
    km.switchLabel = keyLabel(km.switch);
  }
  for (const [slotKey, map] of Object.entries(remaps || {})) {
    const slot = Number(slotKey);
    const km = KEYMAPS[slot];
    if (!km || !map || typeof map !== 'object') continue;
    for (const action of REMAP_ACTIONS) {
      if (typeof map[action] === 'string' && map[action]) km[action] = map[action];
    }
    km.join = km.shoot;
    km.shootLabel = keyLabel(km.shoot);
    km.shortLabel = keyLabel(km.short);
    km.longLabel = keyLabel(km.long);
    km.crossLabel = keyLabel(km.cross);
    km.sprintLabel = keyLabel(km.sprint);
    km.switchLabel = keyLabel(km.switch);
  }
  rebuildMoveCodes();
}

export function resetKeyRemaps() {
  applyKeyRemaps({});
}

export function getDefaultKeymap(slot) {
  return { ...DEFAULT_KEYMAPS[slot] };
}

export function detectTouch() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.get('touch') === '1') return true;
    if (params.get('touch') === '0') return false;
    // La app Android fuerza el modo táctil (WebView no siempre reporta pointer:coarse).
    if (window.__TOLO_FORCE_TOUCH__ === true) return true;
    if (/Android/i.test(navigator.userAgent || '')) return true;
    return window.matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints || 0) > 0;
  } catch (e) {
    return false;
  }
}

function stick(x, y) {
  const mag = Math.hypot(x, y);
  if (mag <= DEADZONE) return { x: 0, y: 0, len: 0 };
  const scaled = Math.min((mag - DEADZONE) / (1 - DEADZONE), 1);
  const m = Math.pow(scaled, CURVE) / mag;
  return { x: x * m, y: y * m, len: Math.min(scaled, 1) };
}

export class InputManager {
  constructor(onJoin) {
    this.onJoin = onJoin || (() => {});
    this.held = new Set();
    this.just = new Set();
    this.slots = [null, null, null, null]; // {type:'key', km} | {type:'pad', pad} | {type:'touch'}
    this.pads = new Map(); // padIndex -> {prev:[], connected}
    this.touchDevice = detectTouch();
    this.touch = {
      mx: 0, mz: 0,
      shoot: false, long: false, cross: false, sprint: false, switch: false, fart: false,
    };
    this.touchJust = new Set();
    this.teamToggleSlots = new Set();
    this.startEdge = false;
    this.pauseEdge = false;
    this.anyShootEdge = false;
    this.joinEnabled = true;
    this.rumbleEnabled = true;
    this.remoteInputs = {};
    this._intents = [{}, {}, {}, {}];

    this._onKeyDown = (e) => {
      const code = e.code;
      if (MOVE_CODES.has(code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.just.add(code);
        // hot-join de teclado: cada jugador tiene su tecla de tiro.
        // Si ya está dentro, volver a pulsarla cambia de equipo.
        KEYMAPS.forEach((km, i) => {
          if (code !== km.join && code !== km.shoot) return;
          const slot = this.slots[i];
          if (slot) {
            if (slot.type === 'key' && code === km.shoot) {
              this.teamToggleSlots.add(i);
            }
          } else if (this.joinEnabled) {
            this.slots[i] = { type: 'key', km: i };
            this.onJoin(i, 'key');
          }
        });
      }
      this.held.add(code);
    };

    this._onKeyUp = (e) => {
      this.held.delete(e.code);
    };

    this._onBlur = () => {
      this.held.clear();
      this.clearTouch();
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  get joinedCount() {
    return this.slots.filter(Boolean).length;
  }

  freeSlot() {
    return this.slots.findIndex((s) => !s);
  }

  isJoined(slot) {
    return !!this.slots[slot];
  }

  // Llamado una vez por frame, antes de leer acciones.
  update() {
    this.startEdge = false;
    this.pauseEdge = false;
    this.anyShootEdge = false;

    if (this.just.has('Enter') || this.just.has('NumpadEnter')) {
      this.startEdge = true;
    }
    if (this.just.has('Escape')) {
      this.pauseEdge = true;
    }

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (!pad || !pad.connected) {
        this.pads.delete(i);
        continue;
      }
      let rec = this.pads.get(i);
      if (!rec) {
        rec = { prev: new Array(pad.buttons.length).fill(false), axesPrev: [0, 0], just: {} };
        this.pads.set(i, rec);
      }
      const b = pad.buttons;
      const just = rec.just || (rec.just = {});
      just[0] = this._edge(rec, b, 0);
      just[1] = this._edge(rec, b, 1);
      just[2] = this._edge(rec, b, 2);
      just[3] = this._edge(rec, b, 3);
      just[4] = this._edge(rec, b, 4);
      just[6] = this._edge(rec, b, 6);
      just[9] = this._edge(rec, b, 9);

      // unirse con cualquier botón de cara (A/B/X/Y) o Start
      const joinBtn = this.joinEnabled && (just[0] || just[1] || just[2] || just[3] || just[9]);
      let assigned = false;
      for (let s = 0; s < this.slots.length; s++) {
        const sl = this.slots[s];
        if (sl && sl.type === 'pad' && sl.pad === i) { assigned = true; break; }
      }
      if (!assigned && joinBtn) {
        const slot = this.freeSlot();
        if (slot >= 0) {
          this.slots[slot] = { type: 'pad', pad: i };
          this.onJoin(slot, 'pad');
        }
      }
      if (assigned) {
        if (rec.just[9]) this.startEdge = true;
        if (rec.just[0] || rec.just[1] || rec.just[2] || rec.just[3]) {
          this.anyShootEdge = true;
        }
        // LB/LT en el menú cambia de lado; A/Y/B quedan para la grilla.
        if (rec.just[4] || rec.just[6]) {
          const slot = this.slots.findIndex((s) => s && s.type === 'pad' && s.pad === i);
          if (slot >= 0) this.teamToggleSlots.add(slot);
        }
      }
      // guardar estados
      for (let k = 0; k < b.length; k++) rec.prev[k] = !!(b[k] && b[k].pressed);
      rec.axesPrev[0] = pad.axes[0] || 0;
      rec.axesPrev[1] = pad.axes[1] || 0;
    }

    for (const km of KEYMAPS) {
      if (this.just.has(km.shoot)) this.anyShootEdge = true;
    }

    if (this.touchJust.has('start')) this.startEdge = true;
    if (this.touchJust.has('shoot')) this.anyShootEdge = true;
  }

  _edge(rec, buttons, idx) {
    const btn = buttons[idx];
    const now = !!(btn && btn.pressed);
    const was = !!rec.prev[idx];
    return now && !was;
  }

  endFrame() {
    this.just.clear();
    this.touchJust.clear();
    this.teamToggleSlots.clear();
  }

  consumeTeamToggle(slot) {
    if (!this.teamToggleSlots.has(slot)) return false;
    this.teamToggleSlots.delete(slot);
    return true;
  }

  // ---------------------------------------------------------
  // Controles táctiles (un solo jugador en pantalla)
  // ---------------------------------------------------------
  setTouchAxis(x, z) {
    this.touch.mx = clamp(x, -1, 1);
    this.touch.mz = clamp(z, -1, 1);
  }

  setTouchHeld(action, held) {
    if (action in this.touch) this.touch[action] = !!held;
  }

  pressTouch(action) {
    this.touchJust.add(action);
    if (action in this.touch) this.touch[action] = true;
  }

  clearTouch() {
    this.touch.mx = 0;
    this.touch.mz = 0;
    this.touch.shoot = false;
    this.touch.long = false;
    this.touch.cross = false;
    this.touch.sprint = false;
    this.touch.switch = false;
    this.touch.fart = false;
    this.touchJust.clear();
  }

  setRemoteInput(slot, data) {
    if (!data) { delete this.remoteInputs[slot]; return; }
    this.remoteInputs[slot] = data;
  }

  clearRemoteInput(slot) {
    delete this.remoteInputs[slot];
  }

  // Acción cruda de un slot (0..3). Devuelve intención neutral si está libre.
  // Reutiliza un objeto por slot para no generar basura en cada frame.
  get(slot) {
    const out = this._intents[slot] || (this._intents[slot] = {});
    out.mx = 0; out.mz = 0; out.moveLen = 0;
    out.shootHeld = false; out.shootPressed = false;
    out.shortPressed = false; out.longPressed = false; out.longHeld = false;
    out.crossPressed = false; out.crossHeld = false;
    out.itemPressed = false; out.sprint = false;
    out.switchPressed = false; out.switchHeld = false;
    out.fartHeld = false; out.fartPressed = false;
    out.isPad = false; out.isTouch = false; out.isRemote = false; out.pause = false;

    // Entrada remota (multijugador en red): el host recibe los botones del invitado
    const rem = this.remoteInputs[slot];
    if (rem) {
      if (!this._remotePrev) this._remotePrev = [];
      const prev = this._remotePrev[slot] || (this._remotePrev[slot] = {});
      const rx = Number(rem.mx) || 0;
      const rz = Number(rem.mz) || 0;
      out.mx = clamp(rx, -1, 1);
      out.mz = clamp(rz, -1, 1);
      out.moveLen = Math.min(1, Math.hypot(rx, rz));
      out.shootHeld = !!rem.shootHeld;
      out.shootPressed = !!rem.shootHeld && !prev.shootHeld;
      out.shortPressed = !!rem.shortPressed;
      out.longPressed = !!rem.longPressed;
      out.longHeld = !!rem.longHeld;
      out.crossPressed = !!rem.crossPressed;
      out.crossHeld = !!rem.crossHeld;
      out.itemPressed = !!rem.itemPressed;
      out.sprint = !!rem.sprint;
      out.switchPressed = !!rem.switchPressed;
      out.switchHeld = !!rem.switchHeld;
      out.fartHeld = !!rem.fartHeld;
      out.fartPressed = !!rem.fartPressed && !prev.fartPressed;
      out.isRemote = true;
      prev.shootHeld = out.shootHeld;
      prev.fartPressed = out.fartPressed;
      return out;
    }
    const s = this.slots[slot];
    if (!s) return out;

    if (s.type === 'key') {
      const km = KEYMAPS[s.km];
      let x = 0, z = 0;
      if (this.held.has(km.left)) x -= 1;
      if (this.held.has(km.right)) x += 1;
      if (this.held.has(km.up)) z -= 1;
      if (this.held.has(km.down)) z += 1;
      const l = Math.hypot(x, z);
      if (l > 1) { x /= l; z /= l; }
      out.mx = x;
      out.mz = z;
      out.moveLen = Math.min(l, 1);
      out.shootHeld = this.held.has(km.shoot);
      out.shootPressed = this.just.has(km.shoot);
      out.shortPressed = this.just.has(km.short);
      out.longPressed = this.just.has(km.long);
      out.longHeld = this.held.has(km.long);
      out.crossPressed = this.just.has(km.cross);
      out.crossHeld = this.held.has(km.cross);
      out.sprint = this.held.has(km.sprint);
      out.switchPressed = this.just.has(km.switch);
      out.switchHeld = this.held.has(km.switch);
    } else if (s.type === 'touch') {
      const t = this.touch;
      out.mx = t.mx;
      out.mz = t.mz;
      out.moveLen = Math.min(1, Math.hypot(t.mx, t.mz));
      out.shootHeld = t.shoot;
      out.shootPressed = this.touchJust.has('shoot');
      out.shortPressed = this.touchJust.has('short');
      out.longPressed = this.touchJust.has('long');
      out.longHeld = t.long;
      out.crossPressed = this.touchJust.has('cross');
      out.crossHeld = t.cross;
      out.sprint = t.sprint;
      out.switchPressed = this.touchJust.has('switch');
      out.switchHeld = !!t.switch;
      out.fartPressed = this.touchJust.has('fart');
      out.fartHeld = !!t.fart;
      out.isTouch = true;
    } else {
      const pad = (navigator.getGamepads ? navigator.getGamepads() : [])[s.pad];
      if (!pad) return out;
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      const mag = Math.hypot(ax, ay);
      if (mag <= DEADZONE) {
        out.mx = 0; out.mz = 0; out.moveLen = 0;
      } else {
        const scaled = Math.min((mag - DEADZONE) / (1 - DEADZONE), 1);
        const m = Math.pow(scaled, CURVE) / mag;
        out.mx = ax * m;
        out.mz = ay * m;
        out.moveLen = Math.min(scaled, 1);
      }
      out.isPad = true;
      const b = pad.buttons;
      const rec = this.pads.get(s.pad);
      const rj = rec && rec.just;
      // Xbox: A=0 pase corto, B=1 centro/planchazo/objeto, X=2 disparo/cubrirse, Y=3 pase largo/arquero
      out.shootHeld = !!(b[2] && b[2].pressed);
      out.shootPressed = !!(rj && rj[2]);
      out.shortPressed = !!(rj && rj[0]);
      out.longHeld = !!(b[3] && b[3].pressed);
      out.longPressed = !!(rj && rj[3]);
      out.crossHeld = !!(b[1] && b[1].pressed);
      out.crossPressed = !!(rj && rj[1]);
      out.sprint = !!((b[7] && b[7].pressed) || (b[5] && b[5].pressed));
      // LT (o LB) cambia al jugador más cercano cuando se defiende
      out.switchPressed = !!(rj && (rj[6] || rj[4]));
      out.switchHeld = !!((b[6] && b[6].pressed) || (b[4] && b[4].pressed));
      // Botón de pánico: start también pausa
      if (rj && rj[9]) out.pause = true;
    }
    return out;
  }

  get startPressed() { return this.startEdge; }
  get pausePressed() { return this.pauseEdge; }
  get anyShootPressed() { return this.anyShootEdge; }

  rumble(slot, weak = 0.4, strong = 0.3, ms = 120) {
    if (this.rumbleEnabled === false) return;
    const s = this.slots[slot];
    if (!s || s.type !== 'pad') return;
    const pad = (navigator.getGamepads ? navigator.getGamepads() : [])[s.pad];
    const actuator = pad && pad.vibrationActuator;
    if (!actuator || !actuator.playEffect) return;
    try {
      actuator.playEffect('dual-rumble', {
        startDelay: 0, duration: ms,
        weakMagnitude: weak, strongMagnitude: strong,
      }).catch(() => {});
    } catch (e) { /* sin rumble, no pasa nada */ }
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
