// ============================================================
//  Banco de voz GRABADA (clips Opus en base64 generados offline)
//  Reproduce frases como grabaciones, sin depender de TTS en runtime.
//  - fixed: clip unico por frase exacta
//  - templates: arma la frase con clips por partes + clip del nombre/item/equipo
//  - si el texto no esta en la banca, devuelve null y el Commentator usa su TTS
// ============================================================
import { VOICE_BANK } from './voicebank-data.js';

const TABLE_FOR = { p: 'p', k: 'p', i: 'i', t: 't', n: 'n' };
const PLACEHOLDER_RE = /\{([a-z]+)\}/g;
const MAX_BUFFERS = 64;

export function normText(value) {
  return String(value == null ? '' : value)
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normKey(value) {
  return String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compileTemplate(tpl) {
  const re = new RegExp(PLACEHOLDER_RE.source, 'g');
  let rx = '^';
  let last = 0;
  let literalLen = 0;
  let m;
  const tables = [];
  while ((m = re.exec(tpl))) {
    const lit = tpl.slice(last, m.index);
    literalLen += lit.replace(/\s+/g, '').length;
    rx += escapeRegExp(lit) + '(.+?)';
    tables.push(TABLE_FOR[m[1]] || 'p');
    last = re.lastIndex;
  }
  const tail = tpl.slice(last);
  literalLen += tail.replace(/\s+/g, '').length;
  rx += escapeRegExp(tail) + '$';
  try {
    return { rx: new RegExp(rx, 'i'), tables, literalLen };
  } catch (e) {
    return null;
  }
}

export class RecordedVoiceBank {
  constructor() {
    this.enabled = !!(VOICE_BANK && VOICE_BANK.clips && Object.keys(VOICE_BANK.clips).length);
    this.clipCount = this.enabled ? Object.keys(VOICE_BANK.clips).length : 0;
    this.templateCount = 0;
    this._lookupCache = new Map();
    this._templates = [];
    if (this.enabled && Array.isArray(VOICE_BANK.templates)) {
      for (let i = 0; i < VOICE_BANK.templates.length; i++) {
        const item = VOICE_BANK.templates[i];
        if (!item || !item.t || !Array.isArray(item.parts)) continue;
        const c = compileTemplate(item.t);
        if (!c) continue;
        this._templates.push({ rx: c.rx, tables: c.tables, literalLen: c.literalLen, parts: item.parts });
      }
      // plantillas mas especificas primero
      this._templates.sort((a, b) => b.literalLen - a.literalLen);
      this.templateCount = this._templates.length;
    }
    this.ctx = null;
    this._buffers = new Map();
    this._decoding = new Map();
    this._sources = [];
    this._timer = null;
    this._token = 0;
  }

  // Devuelve un array de ids de clips (en orden) o null si no hay grabacion.
  resolve(text) {
    if (!this.enabled || !text) return null;
    const norm = normText(text);
    if (!norm) return null;
    const direct = VOICE_BANK.fixed[norm];
    if (direct) return [direct];
    if (this._lookupCache.has(norm)) return this._lookupCache.get(norm);

    let result = null;
    for (let ti = 0; ti < this._templates.length; ti++) {
      const tpl = this._templates[ti];
      const m = tpl.rx.exec(norm);
      if (!m) continue;
      const parts = tpl.parts;
      const out = [];
      let gi = 1;
      let ok = true;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (part.charAt(0) === '@') {
          const table = VOICE_BANK.vars[part.slice(1)] || {};
          const rawValue = gi < m.length ? m[gi] : null;
          gi++;
          const clip = rawValue != null ? table[normKey(rawValue)] : null;
          if (!clip) { ok = false; break; }
          out.push(clip);
        } else {
          out.push(part);
        }
      }
      if (ok && out.length) { result = out; break; }
    }
    if (this._lookupCache.size > 400) this._lookupCache.clear();
    this._lookupCache.set(norm, result);
    return result;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try { this.ctx.resume().catch(() => {}); } catch (e) { /* noop */ }
      }
      return this.ctx;
    }
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    // El audio grabado esta a 24 kHz: decodificar a la misma frecuencia
    // reduce a la mitad la memoria de los buffers (y se remuestrea al salir).
    try {
      this.ctx = new AC({ sampleRate: 24000, latencyHint: 'interactive' });
    } catch (e) {
      try {
        this.ctx = new AC();
      } catch (err) {
        this.ctx = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      try { this.ctx.resume().catch(() => {}); } catch (e) { /* noop */ }
    }
    return this.ctx;
  }

  _decodeBase64(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  _getBuffer(ctx, id) {
    const cached = this._buffers.get(id);
    if (cached) {
      this._buffers.delete(id);
      this._buffers.set(id, cached);
      return Promise.resolve(cached);
    }
    const pending = this._decoding.get(id);
    if (pending) return pending;
    const b64 = VOICE_BANK.clips[id];
    if (!b64) return Promise.resolve(null);
    const p = new Promise((resolve) => {
      let settled = false;
      const done = (buf) => {
        if (settled) return;
        settled = true;
        this._decoding.delete(id);
        if (buf) {
          this._buffers.set(id, buf);
          while (this._buffers.size > MAX_BUFFERS) {
            const first = this._buffers.keys().next().value;
            this._buffers.delete(first);
          }
        }
        resolve(buf || null);
      };
      let ab;
      try {
        ab = this._decodeBase64(b64);
      } catch (e) {
        done(null);
        return;
      }
      try {
        const ret = ctx.decodeAudioData(ab, (buf) => done(buf), () => done(null));
        if (ret && typeof ret.then === 'function') ret.then((buf) => done(buf), () => done(null));
      } catch (e) {
        done(null);
      }
    });
    this._decoding.set(id, p);
    return p;
  }

  _cancelCurrent() {
    this._token++;
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    for (let i = 0; i < this._sources.length; i++) {
      const node = this._sources[i];
      try { node.src.onended = null; node.src.stop(); node.src.disconnect(); node.gain.disconnect(); } catch (e) { /* noop */ }
    }
    this._sources.length = 0;
  }

  stop() {
    this._cancelCurrent();
  }

  // Decodifica en segundo plano clips de frases frecuentes (sin bloquear).
  warmUp(texts) {
    if (!this.enabled || !Array.isArray(texts)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const ids = [];
    const seen = new Set();
    for (let i = 0; i < texts.length; i++) {
      const parts = this.resolve(texts[i]);
      if (!parts) continue;
      for (let k = 0; k < parts.length; k++) {
        if (!seen.has(parts[k])) { seen.add(parts[k]); ids.push(parts[k]); }
      }
    }
    let idx = 0;
    const next = () => {
      if (idx >= ids.length) return;
      const id = ids[idx++];
      this._getBuffer(ctx, id).then(() => {
        setTimeout(next, 25);
      }, () => {
        setTimeout(next, 25);
      });
    };
    next();
  }

  // Reproduce la secuencia de clips sin huecos. Devuelve false si no hay audio.
  play(parts, volume, onEnd) {
    const ctx = this.ensureContext();
    if (!ctx || !parts || !parts.length) return false;
    this._cancelCurrent();
    const my = this._token;
    const vol = Math.max(0, Math.min(1, Number(volume) || 0));
    const pending = parts.map((id) => this._getBuffer(ctx, id));
    Promise.all(pending).then((buffers) => {
      if (my !== this._token) return;
      if (!buffers.length || buffers.some((b) => !b)) {
        if (onEnd) { try { onEnd(); } catch (e) { /* noop */ } }
        return;
      }
      const t0 = ctx.currentTime + 0.025;
      let t = t0;
      const nodes = [];
      for (let i = 0; i < buffers.length; i++) {
        const buf = buffers[i];
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.value = vol;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(t);
        t += buf.duration;
        nodes.push({ src, gain });
        this._sources.push({ src, gain });
      }
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (my !== this._token) return;
        if (this._timer) {
          clearTimeout(this._timer);
          this._timer = null;
        }
        for (let i = 0; i < nodes.length; i++) {
          try { nodes[i].src.onended = null; nodes[i].src.disconnect(); nodes[i].gain.disconnect(); } catch (e) { /* noop */ }
        }
        this._sources.length = 0;
        if (onEnd) { try { onEnd(); } catch (e) { /* noop */ } }
      };
      const last = nodes[nodes.length - 1];
      last.src.onended = finish;
      const totalMs = Math.max(200, (t - t0 + 0.35) * 1000) + 1200;
      this._timer = setTimeout(finish, totalMs);
    }).catch(() => {
      if (my === this._token && onEnd) { try { onEnd(); } catch (e) { /* noop */ } }
    });
    return true;
  }
}
