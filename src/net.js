// ============================================================
//  Multijugador local: WiFi/LAN (TCP) y Bluetooth (RFCOMM) en Android
//  El host corre la simulación y manda snapshots; el invitado manda inputs.
//  En navegador/escritorio se usa un canal local de demostración (BroadcastChannel).
// ============================================================
import { TEAM_PRESETS } from './const.js';

export const NET_PORT = 8765;
const DEMO_CHANNEL = 'tolo-net-demo-v1';

export class NetManager {
  constructor(game) {
    this.game = game;
    this.role = null;          // 'host' | 'join'
    this.transport = null;     // 'lan' | 'bt' | 'demo'
    this.connected = false;
    this.status = 'DESCONECTADO';
    this.bridge = (typeof window !== 'undefined' && window.AndroidNet) ? window.AndroidNet : null;
    this.bc = null;
    this.snapTimer = 0;
    this.inputTimer = 0;
    this.localSlot = 0;
    this.remoteSlot = 1;
    this._pend = this._blankInput();
    this._closing = false;
    this._target = null;
    this.ping = null;
    this.pingTimer = 0;
    this.reconnectLeft = 0;
    this.reconnectTimer = 0;
    this._pausedForReconnect = false;
    this._wasDisconnected = false;
    this.onStatus = null;
    this.onConnected = null;
    if (this.bridge) {
      window.__TOLO_NET_EMIT__ = (event, data) => this._onBridgeEvent(event, data);
    }
  }

  _blankInput() {
    return {
      mx: 0, mz: 0, shootHeld: false, shootPressed: false,
      shortPressed: false, longPressed: false, longHeld: false,
      crossPressed: false, crossHeld: false, itemPressed: false,
      sprint: false, switchPressed: false, switchHeld: false,
      fartPressed: false, fartHeld: false,
    };
  }

  isAndroid() { return !!this.bridge; }

  localIp() {
    // En Android se usa el puente nativo; en navegador la IP no es un servidor TCP real
    if (this.bridge) {
      try { return this.bridge.getLocalIp?.() || '---'; } catch (e) { return '---'; }
    }
    return 'DEMO LOCAL';
  }

  listBt() {
    if (!this.bridge) return [];
    try { return JSON.parse(this.bridge.listPairedBluetooth?.() || '[]'); } catch (e) { return []; }
  }

  setStatus(text) {
    this.status = text;
    this.onStatus?.(text);
    this.game?.ui?.setNetStatus?.(text);
  }

  _sendRaw(obj) {
    const line = JSON.stringify(obj);
    if (this.bridge) {
      try { this.bridge.send(line); } catch (e) { this.setStatus('ERROR AL ENVIAR'); }
      return;
    }
    if (this.bc) this.bc.postMessage(obj);
  }

  send(obj) { this._sendRaw(obj); }

  sendChat(text) {
    const clean = String(text || '').trim().slice(0, 60);
    if (!clean || !this.connected) return false;
    this.send({ type: 'chat', text: clean });
    this.game?.ui?.toast?.(`P1: ${clean}`);
    return true;
  }

  hostLan(port = NET_PORT) {
    this._closeTransport();
    this.role = 'host';
    this.transport = 'lan';
    this._target = null;
    this.connected = false;
    this._closing = false;
    this._pausedForReconnect = false;
    this.reconnectLeft = 0;
    this.ping = null;
    if (this.bridge) {
      try { this.bridge.startLanServer(port); this.setStatus(`ESCUCHANDO EN WIFI · PUERTO ${port}`); }
      catch (e) { this.setStatus('ERROR WIFI: ' + (e?.message || e)); }
    } else {
      this._startDemoHost();
      this.setStatus('DEMO LOCAL: ESPERANDO OTRA PESTAÑA...');
    }
    this.game?.ui?.onNetConnected?.();
  }

  joinLan(addr) {
    let host = String(addr || '').trim();
    let port = NET_PORT;
    if (!host) { this.setStatus('ESCRIBÍ LA IP DEL HOST'); return; }
    if (host.includes(':')) {
      const idx = host.lastIndexOf(':');
      const p = parseInt(host.slice(idx + 1), 10);
      if (p > 0 && p < 65536) port = p;
      host = host.slice(0, idx);
    }
    this._closeTransport();
    this.role = 'join';
    this.transport = 'lan';
    this._target = { transport: 'lan', host, port };
    this.connected = false;
    this._closing = false;
    this.reconnectLeft = 0;
    this._wasDisconnected = false;
    this.ping = null;
    if (this.bridge) {
      try { this.bridge.connectLan(host, port); this.setStatus(`CONECTANDO A ${host}:${port}...`); }
      catch (e) { this.setStatus('ERROR WIFI: ' + (e?.message || e)); }
    } else {
      this._startDemoJoin();
      this.setStatus('DEMO LOCAL: CONECTANDO...');
    }
  }

  hostBt() {
    if (!this.bridge) { this.setStatus('BLUETOOTH DISPONIBLE SOLO EN EL APK ANDROID'); return; }
    this._closeTransport();
    this.role = 'host';
    this.transport = 'bt';
    this._target = null;
    this.connected = false;
    this._closing = false;
    this._pausedForReconnect = false;
    this.reconnectLeft = 0;
    this.ping = null;
    try { this.bridge.startBluetoothServer(); this.setStatus('ESCUCHANDO BLUETOOTH...'); }
    catch (e) { this.setStatus('ERROR BLUETOOTH: ' + (e?.message || e)); }
  }

  joinBt(address) {
    if (!this.bridge) { this.setStatus('BLUETOOTH DISPONIBLE SOLO EN EL APK ANDROID'); return; }
    this._closeTransport();
    this.role = 'join';
    this.transport = 'bt';
    this._target = { transport: 'bt', address };
    this.connected = false;
    this._closing = false;
    this.reconnectLeft = 0;
    this._wasDisconnected = false;
    this.ping = null;
    try { this.bridge.connectBluetooth(address); this.setStatus('CONECTANDO POR BLUETOOTH...'); }
    catch (e) { this.setStatus('ERROR BLUETOOTH: ' + (e?.message || e)); }
  }

  _startDemoHost() {
    try {
      this.bc = new BroadcastChannel(DEMO_CHANNEL);
      this.bc.onmessage = (e) => {
        const msg = e.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'discover') { this.bc?.postMessage({ type: 'host', role: 'host' }); return; }
        if (msg.type === 'join') {
          this.bc?.postMessage({ type: 'welcome' });
          this._opened();
          return;
        }
        this._onLine(msg);
      };
    } catch (e) { this.setStatus('SIN SOPORTE DE RED LOCAL EN ESTE NAVEGADOR'); }
  }

  _startDemoJoin() {
    try {
      this.bc = new BroadcastChannel(DEMO_CHANNEL);
      this.bc.onmessage = (e) => {
        const msg = e.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'host') {
          if (!this.connected) this.bc?.postMessage({ type: 'join' });
          return;
        }
        if (msg.type === 'welcome') {
          if (!this.connected) this._opened();
          return;
        }
        if (msg.type === 'hostLeft') { this._handleDisconnect('HOST DESCONECTADO'); return; }
        this._onLine(msg);
      };
      setTimeout(() => { if (!this.connected) this.bc?.postMessage({ type: 'join' }); }, 120);
    } catch (e) { this.setStatus('SIN SOPORTE DE RED LOCAL EN ESTE NAVEGADOR'); }
  }

  _onBridgeEvent(event, data) {
    if (event === 'open') {
      this._opened();
    } else if (event === 'line') {
      try { this._onLine(JSON.parse(data)); } catch (e) { /* línea inválida */ }
    } else if (event === 'status') {
      this.setStatus(String(data || ''));
    } else if (event === 'error') {
      this.setStatus('ERROR: ' + (data || 'RED'));
    } else if (event === 'closed') {
      if (this._closing) return;
      if (this.role === 'host') this._peerLostHost();
      else if (this.role === 'join') this._peerLostJoin();
      else this._handleDisconnect('DESCONECTADO');
    }
  }

  _opened() {
    if (this.connected) return;
    const wasDisconnected = this._wasDisconnected;
    this._wasDisconnected = false;
    this.connected = true;
    if (this.role === 'join') {
      this.send({ type: 'hello', name: 'TOLO', resume: wasDisconnected });
      this.setStatus(wasDisconnected ? 'RECONECTADO · ESPERANDO AL HOST...' : 'CONECTADO · ESPERANDO AL HOST...');
    } else if (this.game?.netHost) {
      if (this._pausedForReconnect) {
        this._pausedForReconnect = false;
        this.reconnectLeft = 0;
        if (this.game.state === 'paused') this.game.togglePause();
        this.setStatus('RIVAL RECONECTADO · PARTIDA REANUDADA');
        this.game.ui?.toast?.('RIVAL RECONECTADO');
      } else {
        this.setStatus('RIVAL CONECTADO · LISTO PARA INICIAR');
      }
    } else {
      this.setStatus('RIVAL CONECTADO · LISTO PARA INICIAR');
    }
    this.onConnected?.();
    this.game?.ui?.onNetConnected?.();
  }

  _peerLostHost() {
    const g = this.game;
    this.connected = false;
    this.ping = null;
    g?.ui?.setNetPing?.(null);
    if (g?.input) g.input.setRemoteInput(this.remoteSlot, this._blankInput());
    if (g?.netHost) {
      this._wasDisconnected = true;
      this._pausedForReconnect = true;
      this.reconnectLeft = 15;
      if (['play', 'countdown', 'goal', 'replay'].includes(g.state)) {
        g.togglePause();
      }
      this.setStatus('RIVAL DESCONECTADO · ESPERANDO RECONEXIÓN (15s)...');
      g.ui?.toast?.('RIVAL DESCONECTADO · RECONECTANDO...');
    } else {
      this.setStatus('ESPERANDO RIVAL EN WIFI...');
    }
    g?.ui?.onNetConnected?.();
  }

  _peerLostJoin() {
    const g = this.game;
    this.connected = false;
    this.ping = null;
    g?.ui?.setNetPing?.(null);
    if (!g?.netClient) {
      this._handleDisconnect('HOST DESCONECTADO');
      return;
    }
    this._wasDisconnected = true;
    this.reconnectLeft = 14;
    this.reconnectTimer = 0;
    this.setStatus('CONEXIÓN PERDIDA · RECONECTANDO...');
    g.ui?.toast?.('RECONECTANDO AL HOST...');
  }

  _handleDisconnect(reason) {
    const wasInNet = this.game && (this.game.netHost || this.game.netClient);
    this._closing = true;
    this._closeTransport();
    this.role = null;
    this.connected = false;
    this._closing = false;
    this.ping = null;
    this.reconnectLeft = 0;
    this._pausedForReconnect = false;
    if (this.game) {
      this.game.netHost = false;
      this.game.netClient = false;
      this.game._netSnap = null;
      this.game.input?.clearRemoteInput(this.remoteSlot);
      this.game.ui?.setNetPing?.(null);
      if (wasInNet && this.game.state !== 'menu') this.game.toMenu();
      this.game.ui?.setNetStatus?.('DESCONECTADO');
      if (this.game.ui?.netStartBtn) this.game.ui.netStartBtn.disabled = true;
      if (reason) this.game.ui?.toast?.(reason);
    }
    this.setStatus('DESCONECTADO');
  }

  _onLine(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ping') {
      this.send({ type: 'pong', t: msg.t });
      return;
    }
    if (msg.type === 'pong') {
      if (typeof msg.t === 'number') {
        this.ping = Math.max(0, Math.round(performance.now() - msg.t));
        this.game?.ui?.setNetPing?.(this.ping);
      }
      return;
    }
    if (msg.type === 'chat') {
      const who = this.role === 'host' ? 'P2' : 'P1';
      this.game?.ui?.toast?.(`${who}: ${String(msg.text || '').slice(0, 60)}`);
      return;
    }
    if (this.role === 'host') {
      if (msg.type === 'hello') {
        this.send({ type: 'welcome', resumed: !!msg.resume });
        if (this.game?.netHost) {
          try { this.send({ type: 'state', snapshot: this.game.makeNetSnapshot() }); } catch (e) { /* noop */ }
        }
      } else if (msg.type === 'input' && msg.input) {
        this.game?.input?.setRemoteInput(this.remoteSlot, msg.input);
      } else if (msg.type === 'leave') {
        this._closing = true;
        this._closeTransport();
        this._closing = false;
        this._handleDisconnect('RIVAL DESCONECTADO');
      }
      return;
    }
    if (this.role === 'join') {
      if (msg.type === 'welcome') {
        if (!this.connected) this._opened();
      } else if (msg.type === 'start') {
        this._clientStart(msg);
      } else if (msg.type === 'state' && msg.snapshot) {
        this.game?.applyNetSnapshot?.(msg.snapshot);
      } else if (msg.type === 'leave' || msg.type === 'end') {
        this._handleDisconnect('EL HOST CERRÓ LA PARTIDA');
      }
    }
  }

  startHostMatch(config = {}) {
    if (this.role !== 'host' || !this.connected || !this.game) return false;
    const g = this.game;
    g.ui?.closeNet?.();
    if (!g.input.slots[0]) {
      g.input.slots[0] = g.input.touchDevice ? { type: 'touch' } : { type: 'key', km: 0 };
    }
    const teamCount = TEAM_PRESETS.length;
    let teamA = Number.isInteger(config.teamA) ? config.teamA : g.sideTeamIds[0];
    let teamB = Number.isInteger(config.teamB) ? config.teamB : g.sideTeamIds[1];
    if (teamA < 0 || teamA >= teamCount) teamA = g.sideTeamIds[0];
    if (teamB < 0 || teamB >= teamCount) teamB = g.sideTeamIds[1];
    if (teamA === teamB) teamB = (teamA + 1) % teamCount;
    g.sideTeamIds = [teamA, teamB];
    g.applyActiveTeams();
    g.buildPlayers();
    if (config.venue) g.setVenue(config.venue, false);
    if (config.weather) g.setWeather(config.weather, false);
    if (config.duration) g.setDuration(config.duration, false);
    g.gameMode = 'friendly';
    g.lobbyTeams = [0, 1, null, null];
    g.netHost = true;
    g.netClient = false;
    g.startMatch();
    // asegurar que la entrada local siga en slot 0 y la remota en slot 1
    g.input.setRemoteInput(this.remoteSlot, this._blankInput());
    this.send({
      type: 'start',
      venue: g.venue,
      weather: g.weatherMode,
      teamA: g.sideTeamIds[0],
      teamB: g.sideTeamIds[1],
      duration: g.matchDuration,
      difficulty: g.difficulty,
    });
    this.setStatus('PARTIDA EN RED INICIADA · ENVIANDO ESTADO');
    return true;
  }

  _clientStart(msg) {
    const g = this.game;
    if (!g) return;
    g.ui?.closeNet?.();
    if (!g.input.slots[0]) {
      g.input.slots[0] = g.input.touchDevice ? { type: 'touch' } : { type: 'key', km: 0 };
    }
    g.startNetClient(msg);
    this.setStatus('EN PARTIDA · JUGÁS COMO P2');
    this.game.ui?.toast?.(`EN RED · SOS P2 · ${g.venueLabel()}`);
  }

  update(dt) {
    const g = this.game;
    if (!g) return;
    if (this.connected) {
      this.pingTimer -= dt;
      if (this.pingTimer <= 0) {
        this.pingTimer = 1.0;
        try { this.send({ type: 'ping', t: performance.now() }); } catch (e) { /* noop */ }
      }
    }
    if (this._pausedForReconnect) {
      this.reconnectLeft -= dt;
      this.setStatus(`RIVAL DESCONECTADO · ESPERANDO RECONEXIÓN (${Math.max(0, Math.ceil(this.reconnectLeft))}s)...`);
      if (this.reconnectLeft <= 0) {
        this._pausedForReconnect = false;
        this._closing = true;
        this._closeTransport();
        this._closing = false;
        this._handleDisconnect('RIVAL NO VOLVIÓ');
      }
      return;
    }
    if (this.role === 'join' && !this.connected && this.reconnectLeft > 0) {
      this.reconnectLeft -= dt;
      this.reconnectTimer -= dt;
      if (this.reconnectTimer <= 0) {
        this.reconnectTimer = 1.8;
        this.setStatus(`CONEXIÓN PERDIDA · RECONECTANDO (${Math.max(0, Math.ceil(this.reconnectLeft))}s)...`);
        const target = this._target;
        try {
          if (target && this.bridge) {
            if (target.transport === 'lan') this.bridge.connectLan(target.host, target.port);
            else this.bridge.connectBluetooth(target.address);
          } else if (target) {
            this._closeTransport();
            this._startDemoJoin();
          }
        } catch (e) { /* reintentar */ }
      }
      if (this.reconnectLeft <= 0) {
        this._handleDisconnect('NO SE PUDO RECONECTAR');
      }
      return;
    }
    if (this.role === 'host' && this.connected && g.netHost) {
      if (['countdown', 'play', 'goal', 'replay', 'penalties', 'ended'].includes(g.state)) {
        this.snapTimer -= dt;
        if (this.snapTimer <= 0) {
          this.snapTimer = 0.045;
          try {
            this.send({ type: 'state', snapshot: g.makeNetSnapshot() });
          } catch (e) { /* noop */ }
        }
      }
    } else if (this.role === 'join' && this.connected && g.netClient) {
      // Capturar bordes de botones locales aunque el envío sea a 30 Hz
      const it = g.input.get(this.localSlot);
      const p = this._pend;
      p.mx = it.mx; p.mz = it.mz;
      p.shootHeld = it.shootHeld; p.longHeld = it.longHeld; p.crossHeld = it.crossHeld;
      p.sprint = it.sprint; p.switchHeld = it.switchHeld; p.fartHeld = !!it.fartHeld;
      if (it.shootPressed) p.shootPressed = true;
      if (it.shortPressed) p.shortPressed = true;
      if (it.longPressed) p.longPressed = true;
      if (it.crossPressed) p.crossPressed = true;
      if (it.switchPressed) p.switchPressed = true;
      if (it.fartPressed) p.fartPressed = true;
      this.inputTimer -= dt;
      if (this.inputTimer <= 0) {
        this.inputTimer = 0.033;
        const payload = { ...p };
        p.shootPressed = false; p.shortPressed = false; p.longPressed = false;
        p.crossPressed = false; p.switchPressed = false; p.fartPressed = false;
        this.send({ type: 'input', input: payload });
      }
    }
  }

  _closeTransport() {
    if (this.bridge) {
      try { this.bridge.stop(); } catch (e) { /* noop */ }
    }
    if (this.bc) {
      try { this.bc.close(); } catch (e) { /* noop */ }
      this.bc = null;
    }
  }

  stop(notify = true) {
    const g = this.game;
    if (notify && this.connected) {
      try { this.send({ type: this.role === 'host' ? 'leave' : 'leave' }); } catch (e) { /* noop */ }
    }
    const wasInNet = g && (g.netHost || g.netClient);
    this._closing = true;
    this._closeTransport();
    this._closing = false;
    this.role = null;
    this.connected = false;
    this.ping = null;
    this.reconnectLeft = 0;
    this._pausedForReconnect = false;
    this._wasDisconnected = false;
    if (g) {
      g.netHost = false;
      g.netClient = false;
      g._netSnap = null;
      g.input?.clearRemoteInput(this.remoteSlot);
      g.ui?.setNetPing?.(null);
      if (g.ui?.netStartBtn) g.ui.netStartBtn.disabled = true;
      if (notify && wasInNet && g.state !== 'menu') g.toMenu();
    }
    this.setStatus('DESCONECTADO');
  }
}
