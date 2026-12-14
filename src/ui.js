// ============================================================
//  Interfaz DOM: menú, HUD, pausa, fin, carteles y confeti
// ============================================================
import { TEAMS, TEAM_PRESETS, KEYMAPS, ITEMS, SLOT_CSS, COURT } from './const.js';
import { itemIcon } from './models.js';
import { formatTime, clamp, rand } from './utils.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(game) {
    this.game = game;
    this.menu = $('menu');
    this.hud = $('hud');
    this.pause = $('pause');
    this.end = $('end');
    this.goalOverlay = $('goalOverlay');
    this.replayTag = $('replayTag');
    this.countdown = $('countdown');
    this.toastEl = $('toast');
    this.banner = $('banner');
    this.bannerText = $('bannerText');
    this.bannerSub = $('bannerSub');
    this.flashEl = $('flash');
    this.confettiEl = $('confetti');
    this.cardsEl = $('cards');
    this.radar = $('radar');
    this.radarCtx = this.radar ? this.radar.getContext('2d') : null;
    this._radarAt = -1;
    this.powerMeters = $('powerMeters');
    this.powerRows = new Map();
    this.lobbyEl = $('lobbySlots');
    if (this.lobbyEl) {
      this.lobbyEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.team-btn');
        if (!btn) return;
        e.preventDefault();
        this.game.setTeam(parseInt(btn.dataset.slot, 10), parseInt(btn.dataset.team, 10));
      });
    }
    document.querySelectorAll('[data-setting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const setting = btn.dataset.setting;
        const value = btn.dataset.value;
        if (setting === 'duration') this.game.setDuration(parseInt(value, 10));
        else if (setting === 'difficulty') this.game.setDifficulty(value);
        this.refreshSettings();
        this.game.audio.ui();
      });
    });
    this.startBtn = $('startBtn');
    this.scoreA = $('scoreA');
    this.scoreB = $('scoreB');
    this.clock = $('clock');
    this.rulesTag = $('rulesTag');
    this.cameraTag = $('cameraTag');
    this.muteBtn = $('muteBtn');
    this.camBtn = $('camBtn');
    this.endTitle = $('endTitle');
    this.endScore = $('endScore');
    this.endStats = $('endStats');
    this.sbTeamA = $('sbTeamA');
    this.sbTeamB = $('sbTeamB');
    this.sbNameA = $('sbNameA');
    this.sbNameB = $('sbNameB');
    this.teamSelects = [$('teamSelect0'), $('teamSelect1')];
    this.teamSelects.forEach((sel, side) => {
      if (!sel) return;
      sel.innerHTML = TEAM_PRESETS.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
      sel.addEventListener('change', () => {
        this.game.setSideTeam(side, parseInt(sel.value, 10));
      });
    });
    this.endMvp = $('endMvp');
    this.endKicker = $('endKicker');
    this.goalName = $('goalName');
    this.goalTeam = $('goalTeam');
    this.touchEl = $('touch');
    this.touchStick = $('touchStick');
    this.touchKnob = $('touchKnob');
    this.touchDevice = !!(game && game.input && game.input.touchDevice);
    this._touchWasVisible = false;
    this._stickPointer = null;
    this._stickCenter = { x: 0, y: 0 };
    this._stickRadius = 42;

    if (this.touchDevice) {
      document.body.classList.add('touch');
      const note = document.querySelector('.lobby-note');
      if (note) {
        note.innerHTML = 'Modo táctil: <b>P1 ya está listo</b>. Cambiá de equipo con los <b>botones de cada equipo</b> y tocá JUGAR. También podés conectar un mando Xbox para sumar P2–P4.';
      }
    }
    this._setupTouch();

    this.bannerTimer = 0;
    this.toastTimer = 0;
    this.cards = [];
    this._lastScore = '';
    this._lastClock = '';
    this._lastSudden = null;

    this._bind();
  }

  _setupTouch() {
    if (!this.touchDevice || !this.touchStick || !this.touchEl || !this.touchKnob) return;
    const input = this.game.input;
    const stick = this.touchStick;
    const knob = this.touchKnob;

    const moveStick = (e) => {
      if (this._stickPointer !== e.pointerId) return;
      let dx = e.clientX - this._stickCenter.x;
      let dy = e.clientY - this._stickCenter.y;
      const len = Math.hypot(dx, dy);
      const max = this._stickRadius;
      if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
      input.setTouchAxis(dx / max, dy / max);
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };

    stick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._stickPointer = e.pointerId;
      const r = stick.getBoundingClientRect();
      this._stickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      this._stickRadius = Math.max(24, r.width * 0.32);
      try { stick.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      moveStick(e);
    });
    stick.addEventListener('pointermove', (e) => {
      if (this._stickPointer === e.pointerId) {
        e.preventDefault();
        moveStick(e);
      }
    });
    const endStick = (e) => {
      if (this._stickPointer !== e.pointerId) return;
      this._stickPointer = null;
      input.setTouchAxis(0, 0);
      knob.style.transform = 'translate(-50%, -50%)';
    };
    stick.addEventListener('pointerup', endStick);
    stick.addEventListener('pointercancel', endStick);
    stick.addEventListener('lostpointercapture', endStick);

    this.touchEl.querySelectorAll('[data-touch]').forEach((btn) => {
      const action = btn.dataset.touch;
      const down = (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.classList.add('active');
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
        if (action === 'shoot') {
          input.setTouchHeld('shoot', true);
          input.pressTouch('shoot');
        } else if (action === 'sprint') {
          input.setTouchHeld('sprint', true);
        } else if (action === 'long') {
          input.setTouchHeld('long', true);
          input.pressTouch('long');
        } else if (action === 'cross') {
          input.setTouchHeld('cross', true);
          input.pressTouch('cross');
        } else if (action === 'short') {
          input.pressTouch('short');
        } else if (action === 'switch') {
          input.pressTouch('switch');
        } else if (action === 'start') {
          input.pressTouch('start');
        } else if (action === 'cam') {
          this.game.cycleCamera();
        } else if (action === 'mute') {
          const m = this.game.audio.toggleMute();
          this.setMuted(m);
          this.toast(m ? 'SONIDO APAGADO' : 'SONIDO PRENDIDO');
        }
      };
      const up = () => {
        btn.classList.remove('active');
        if (action === 'shoot' || action === 'sprint' || action === 'long' || action === 'cross') {
          input.setTouchHeld(action, false);
        }
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  _enterFullscreen() {
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        const p = el.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* noop */ }
    setTimeout(() => {
      try {
        if (screen.orientation && screen.orientation.lock) {
          const p = screen.orientation.lock('landscape');
          if (p && p.catch) p.catch(() => {});
        }
      } catch (e) { /* noop */ }
    }, 250);
  }

  _resetStick() {
    this._stickPointer = null;
    if (this.game.input) this.game.input.setTouchAxis(0, 0);
    if (this.touchKnob) this.touchKnob.style.transform = 'translate(-50%, -50%)';
  }

  _bind() {
    this.startBtn.addEventListener('click', () => {
      this.game.audio.unlock();
      if (this.touchDevice) this._enterFullscreen();
      this.game.startMatch();
    });
    $('resumeBtn').addEventListener('click', () => this.game.togglePause());
    $('restartBtn').addEventListener('click', () => {
      this.hidePause();
      this.game.startMatch();
    });
    $('pauseMenuBtn').addEventListener('click', () => {
      this.hidePause();
      this.game.toMenu();
    });
    $('rematchBtn').addEventListener('click', () => this.game.rematch());
    $('endMenuBtn').addEventListener('click', () => this.game.toMenu());
    this.muteBtn.addEventListener('click', () => {
      const m = this.game.audio.toggleMute();
      this.setMuted(m);
      this.toast(m ? 'SONIDO APAGADO' : 'SONIDO PRENDIDO');
    });
    this.camBtn.addEventListener('click', () => this.game.cycleCamera());
    const fullBtn = $('fullBtn');
    if (fullBtn) fullBtn.addEventListener('click', () => this._enterFullscreen());
  }

  // ---------------------------------------------------------
  hidePowerMeters() {
    if (this.powerMeters) this.powerMeters.classList.add('hidden');
  }

  refreshTeamSelects() {
    this.teamSelects.forEach((sel, side) => {
      if (sel) sel.value = String(this.game.sideTeamIds[side]);
    });
  }

  setTeamNames() {
    if (this.sbNameA) this.sbNameA.textContent = TEAMS[0].name;
    if (this.sbNameB) this.sbNameB.textContent = TEAMS[1].name;
    if (this.sbTeamA) this.sbTeamA.style.setProperty('--team-color', TEAMS[0].css);
    if (this.sbTeamB) this.sbTeamB.style.setProperty('--team-color', TEAMS[1].css);
  }

  refreshSettings() {
    const duration = this.game.matchDuration;
    const difficulty = this.game.difficulty;
    document.querySelectorAll('[data-setting="duration"]').forEach((btn) => {
      btn.classList.toggle('active', parseInt(btn.dataset.value, 10) === duration);
    });
    document.querySelectorAll('[data-setting="difficulty"]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === difficulty);
    });
  }

  showMenu() {
    this.hidePowerMeters();
    this.refreshSettings();
    this.refreshTeamSelects();
    this.setTeamNames();
    this.menu.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.end.classList.add('hidden');
    this.goalOverlay.classList.add('hidden');
    this.replayTag.classList.add('hidden');
    this.countdown.classList.add('hidden');
    this.banner.classList.add('hidden');
    this.bannerTimer = 0;
    this.toastEl.classList.add('hidden');
    this.toastTimer = 0;
    this.renderLobby(this.game.lobbyInfo());
    this.setMuted(this.game.audio.muted);
    this.setCameraMode(this.game.rig.mode);
  }

  hideMenu() {
    this.menu.classList.add('hidden');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  showHud(show) {
    this.hud.classList.toggle('hidden', !show);
  }

  renderLobby(lobby) {
    if (!this.lobbyEl) return;
    const counts = [0, 0];
    lobby.forEach((x) => { if (x) counts[x.team]++; });
    this.lobbyEl.innerHTML = lobby.map((info, i) => {
      const km = KEYMAPS[i];
      if (!info) {
        if (this.touchDevice && i === 0) {
          return `
            <div class="slot">
              <div class="slot-num">P1</div>
              <div class="slot-main">
                <div class="slot-title">TÁCTIL</div>
                <div class="slot-sub">Pulsá JUGAR para entrar</div>
              </div>
              <div class="slot-key">▶</div>
            </div>`;
        }
        if (this.touchDevice) {
          return `
            <div class="slot">
              <div class="slot-num">P${i + 1}</div>
              <div class="slot-main">
                <div class="slot-title">LIBRE</div>
                <div class="slot-sub">Mando Xbox opcional para sumar</div>
              </div>
              <div class="slot-key">PAD</div>
            </div>`;
        }
        return `
          <div class="slot">
            <div class="slot-num">P${i + 1}</div>
            <div class="slot-main">
              <div class="slot-title">LIBRE</div>
              <div class="slot-sub">Pulsá ${km.shootLabel} (tiro) o un botón del gamepad</div>
            </div>
            <div class="slot-key">${km.shootLabel}</div>
          </div>`;
      }
      const teamName = TEAMS[info.team].name;
      return `
        <div class="slot joined team${info.team}" style="--team-color:${TEAMS[info.team].css}">
          <div class="slot-num">P${info.slot + 1}</div>
          <div class="slot-main">
            <div class="slot-title">${teamName}</div>
            <div class="slot-sub">${info.label} · LISTO</div>
            <div class="team-pick">
              <button type="button" class="team-btn team0 ${info.team === 0 ? 'active' : ''}" style="--team-color:${TEAMS[0].css}" data-slot="${info.slot}" data-team="0">${TEAMS[0].short}</button>
              <button type="button" class="team-btn team1 ${info.team === 1 ? 'active' : ''}" style="--team-color:${TEAMS[1].css}" data-slot="${info.slot}" data-team="1">${TEAMS[1].short}</button>
            </div>
          </div>
          <div class="slot-key">✓</div>
        </div>`;
    }).join('');
    const total = counts[0] + counts[1];
    this.startBtn.textContent = total === 0 ? (this.touchDevice ? 'JUGAR' : 'ÚNETE PARA JUGAR') : 'JUGAR';
    this.startBtn.removeAttribute('disabled');
  }

  denyStart() {
    if (!this.startBtn) return;
    this.startBtn.classList.remove('denied');
    void this.startBtn.offsetWidth;
    this.startBtn.classList.add('denied');
    const prev = this.startBtn.textContent;
    this.startBtn.textContent = '¡UNITE PRIMERO!';
    this.game.audio.ui();
    clearTimeout(this._denyTimer);
    this._denyTimer = setTimeout(() => {
      this.startBtn.textContent = this.game.input.joinedCount ? 'JUGAR' : 'ÚNETE PARA JUGAR';
      this.startBtn.classList.remove('denied');
    }, 1200);
  }

  setHumanCards(entries) {
    this.cards = [];
    this.cardsEl.innerHTML = '';
    this.powerMeters.innerHTML = '';
    this.powerRows = new Map();
    for (const e of entries) {
      const p = e.player;
      const div = document.createElement('div');
      div.className = `card team${e.team} slot${e.slot}`;
      div.style.setProperty('--slot-color', SLOT_CSS[e.slot]);
      div.innerHTML = `
        <div class="card-top">
          <span class="pbadge">P${e.slot + 1}</span>
          <span class="pname">${p.cfg.name}</span>
          <span class="hpnum">${Math.ceil(p.hp)}</span>
        </div>
        <div class="hpbar"><i></i></div>
        <div class="card-bottom">
          <span class="item-slot none">SIN OBJETO</span>
          <span class="stam"><i></i></span>
        </div>`;
      this.cardsEl.appendChild(div);
      const row = document.createElement('div');
      row.className = 'pm hidden';
      row.style.setProperty('--slot-color', SLOT_CSS[e.slot]);
      row.innerHTML = `
        <span class="pm-name">P${e.slot + 1}</span>
        <div class="pm-bar"><i></i></div>
        <span class="pm-word">SUAVE</span>`;
      this.powerMeters.appendChild(row);
      this.powerRows.set(e.slot, {
        row,
        bar: row.querySelector('.pm-bar i'),
        word: row.querySelector('.pm-word'),
      });
      this.cards.push({
        div, player: p,
        hp: div.querySelector('.hpbar i'),
        hpnum: div.querySelector('.hpnum'),
        item: div.querySelector('.item-slot'),
        stam: div.querySelector('.stam i'),
        lastItem: null,
        lastHp: -1,
        lastStam: -1,
        lastDead: null,
      });
    }
  }

  drawRadar(game) {
    const ctx = this.radarCtx;
    if (!ctx) return;
    const w = this.radar.width;
    const h = this.radar.height;
    const pad = 8;
    const X = (x) => pad + ((x + COURT.halfL) / (COURT.halfL * 2)) * (w - pad * 2);
    const Y = (z) => pad + ((z + COURT.halfW) / (COURT.halfW * 2)) * (h - pad * 2);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(7,10,19,0.72)';
    ctx.fillRect(0, 0, w, h);

    // cancha
    ctx.strokeStyle = 'rgba(205,220,245,0.38)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.beginPath();
    ctx.moveTo(w / 2, pad);
    ctx.lineTo(w / 2, h - pad);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.13, 0, Math.PI * 2);
    ctx.stroke();
    // arcos
    const goalH = (COURT.goalW * 2 / (COURT.halfW * 2)) * (h - pad * 2);
    ctx.strokeStyle = 'rgba(255,210,63,0.55)';
    ctx.strokeRect(pad, h / 2 - goalH / 2, 3, goalH);
    ctx.strokeStyle = 'rgba(56,232,255,0.55)';
    ctx.strokeRect(w - pad - 3, h / 2 - goalH / 2, 3, goalH);

    // jugadores
    for (const p of game.players) {
      const x = X(p.pos.x);
      const y = Y(p.pos.z);
      ctx.globalAlpha = p.dead ? 0.28 : 1;
      ctx.fillStyle = TEAMS[p.teamId].css;
      ctx.beginPath();
      ctx.arc(x, y, p.isGK ? 3.1 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (!p.dead && p.humanSlot >= 0) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = SLOT_CSS[p.humanSlot];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, 4.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // el pelado
    if (game.streaker) {
      const s = game.streaker;
      const sx = X(s.pos.x);
      const sy = Y(s.pos.z);
      ctx.globalAlpha = s.dead ? 0.3 : 1;
      ctx.fillStyle = '#d9a077';
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // pelota
    const bx = X(game.ball.pos.x);
    const by = Y(game.ball.pos.z);
    ctx.fillStyle = '#fff6cf';
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  frame(game) {
    let anyPower = false;
    if (this._radarAt < 0 || game.time < this._radarAt || game.time - this._radarAt > 0.07) {
      this._radarAt = game.time;
      this.drawRadar(game);
    }
    for (const c of this.cards) {
      const p = c.player;
      const meter = this.powerRows.get(p.humanSlot);
      if (!meter) continue;
      const charging = !p.dead && p.charging && p.charge > 0.01;
      meter.row.classList.toggle('hidden', !charging);
      if (charging) {
        anyPower = true;
        const v = clamp(p.charge, 0, 1);
        meter.bar.style.width = `${v * 100}%`;
        meter.bar.style.background = v > 0.9 ? '#ff3b3b' : v > 0.62 ? '#ffd23f' : '#7dff6a';
        meter.word.textContent = v > 0.9 ? 'BOMBAZO' : v > 0.62 ? 'DURO' : v > 0.3 ? 'MEDIO' : 'SUAVE';
      }
    }
    this.powerMeters.classList.toggle('hidden', !anyPower);

    this.scoreA.textContent = game.score[0];
    this.scoreB.textContent = game.score[1];
    const timeStr = formatTime(game.matchTime);
    if (timeStr !== this._lastClock) {
      this.clock.textContent = timeStr;
      this._lastClock = timeStr;
    }
    if (game.sudden !== this._lastSudden) {
      this.rulesTag.textContent = game.sudden ? 'MUERTE SÚBITA' : 'SIN REGLAS';
      this.rulesTag.classList.toggle('sudden', game.sudden);
      this._lastSudden = game.sudden;
    }

    for (const c of this.cards) {
      const p = c.player;
      const hp = Math.ceil(p.hp);
      if (hp !== c.lastHp) {
        const ratio = p.hp / p.maxHp;
        c.hpnum.textContent = hp;
        c.hp.style.width = `${clamp((p.hp / p.maxHp) * 100, 0, 100)}%`;
        c.div.classList.toggle('low', ratio <= 0.58 && ratio > 0.3);
        c.div.classList.toggle('critical', ratio <= 0.3);
        c.lastHp = hp;
      }
      if (p.dead !== c.lastDead) {
        c.div.classList.toggle('dead', p.dead);
        c.lastDead = p.dead;
      }
      const itemKey = p.item ? `${p.item}:${p.itemUses}` : 'none';
      if (itemKey !== c.lastItem) {
        if (p.item) {
          const def = ITEMS[p.item];
          c.item.classList.remove('none');
          c.item.style.borderColor = def.color + '88';
          c.item.innerHTML = `${itemIcon(p.item, 18)}<b>x${p.itemUses}</b>`;
        } else {
          c.item.classList.add('none');
          c.item.style.borderColor = '';
          c.item.textContent = p.dead ? 'CAÍDO' : 'SIN OBJETO';
        }
        c.lastItem = itemKey;
      }
      const stam = Math.round(p.stamina);
      if (Math.abs(stam - c.lastStam) > 2) {
        c.stam.style.width = `${stam}%`;
        c.stam.style.background = stam < 25 ? '#ff8a3d' : '#38e8ff';
        c.lastStam = stam;
      }
    }

    // charge visual en la tarjeta
    for (const c of this.cards) {
      const p = c.player;
      const charging = p.charging || (p.crossMode && p.actionCharge > 0.1);
      c.item.style.boxShadow = charging ? `0 0 12px ${p.crossMode ? '#ff8a3d' : '#ffffff'}88` : '';
    }
  }

  // ---------------------------------------------------------
  showBanner(text, sub = '', tone = 'normal') {
    this.bannerText.textContent = text;
    this.bannerSub.textContent = sub || '';
    this.banner.className = `banner ${tone}`;
    this.banner.classList.remove('hidden');
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
    this.bannerTimer = tone === 'goal' ? 3.2 : tone === 'death' ? 3 : 2.3;
  }

  hideBanner() {
    this.banner.classList.add('hidden');
    this.bannerTimer = 0;
  }

  toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('hidden');
    this.toastEl.style.animation = 'none';
    void this.toastEl.offsetWidth;
    this.toastEl.style.animation = '';
    this.toastTimer = 2.5;
  }

  showCountdown(n) {
    this.countdown.textContent = n;
    this.countdown.classList.remove('hidden');
    this.countdown.style.animation = 'none';
    void this.countdown.offsetWidth;
    this.countdown.style.animation = '';
  }

  hideCountdown() {
    this.countdown.classList.add('hidden');
  }

  showGoal(name, teamId, own) {
    this.hidePowerMeters();
    this.goalName.textContent = name;
    this.goalTeam.textContent = `${TEAMS[teamId].name}${own ? ' · EN PROPIA' : ''}`;
    this.goalOverlay.classList.toggle('own', !!own);
    this.goalOverlay.classList.remove('hidden');
  }

  hideGoal() {
    this.goalOverlay.classList.add('hidden');
  }

  showReplay() {
    this.hidePowerMeters();
    this.replayTag.classList.remove('hidden');
  }

  hideReplay() {
    this.replayTag.classList.add('hidden');
  }

  showPause() {
    this.hidePowerMeters();
    this.pause.classList.remove('hidden');
    this.setMuted(this.game.audio.muted);
    this.setCameraMode(this.game.rig.mode);
  }

  hidePause() {
    this.pause.classList.add('hidden');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  showEnd(data) {
    this.hidePowerMeters();
    this.showHud(false);
    this.end.classList.remove('hidden');
    this.endKicker.textContent = data.sudden ? 'MUERTE SÚBITA' : 'FIN DEL PARTIDO';
    this.endTitle.textContent = data.winner < 0 ? 'EMPATE' : `GANAN ${TEAMS[data.winner].name}`;
    this.endScore.textContent = `${data.score[0]} - ${data.score[1]}`;

    const value = (s) => s.goals * 6 + (s.kills || 0) * 4 + s.hits + (s.saves || 0) * 2 + (s.dead ? 0 : 1);
    const mvp = data.stats.length
      ? data.stats.slice().sort((a, b) => value(b) - value(a))[0]
      : null;
    if (this.endMvp) {
      this.endMvp.classList.toggle('hidden', !mvp);
      if (mvp) {
        const saves = mvp.saves ? ` · <b>${mvp.saves}</b> ATAJADAS` : '';
        this.endMvp.innerHTML = `
          <span class="mvp-crown">👑</span>
          <span class="mvp-label">FIGURA DEL PARTIDO</span>
          <span class="mvp-name">P${mvp.slot + 1} · ${mvp.name}</span>
          <span class="mvp-line"><b>${mvp.goals}</b> GOLES · <b>${mvp.hits}</b> GOLPES · <b>${mvp.kills || 0}</b> BAJAS${saves}</span>`;
      }
    }
    this.endStats.innerHTML = data.stats.map((s) => `
      <div class="stat-row team${s.team}${s.dead ? ' dead' : ''}${s === mvp ? ' mvp' : ''}">
        <span class="sr-team"></span>
        <span class="sr-name">${s === mvp ? '👑 ' : ''}P${s.slot + 1} · ${s.name}</span>
        <span class="sr-stat"><b>${s.goals}</b> GOL · <b>${s.hits}</b> GOLPES · <b>${s.kills || 0}</b> BAJAS${s.saves ? ` · <b>${s.saves}</b> ATAJADAS` : ''}</span>
      </div>`).join('');
    if (!data.stats.length) this.endStats.innerHTML = '';
  }

  hideEnd() {
    this.end.classList.add('hidden');
    this.showHud(true);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  setScore(score, time, sudden) {
    this.setTeamNames();
    this.scoreA.textContent = score[0];
    this.scoreB.textContent = score[1];
    this.clock.textContent = formatTime(time);
    this.rulesTag.textContent = sudden ? 'MUERTE SÚBITA' : 'SIN REGLAS';
    this.rulesTag.classList.toggle('sudden', !!sudden);
  }

  setCameraMode(mode) {
    const name = ['CALLE', 'FIFA STREET', 'TV'][mode] || 'CALLE';
    if (this.cameraTag) this.cameraTag.textContent = `CÁMARA: ${name}`;
    if (this.camBtn) this.camBtn.textContent = `CÁMARA: ${name}`;
  }

  setMuted(m) {
    if (this.muteBtn) this.muteBtn.textContent = `SONIDO: ${m ? 'OFF' : 'ON'}`;
  }

  flash(color, strength = 0.35) {
    this.flashEl.style.background = color;
    this.flashEl.style.transition = 'none';
    this.flashEl.style.opacity = String(strength);
    void this.flashEl.offsetWidth;
    this.flashEl.style.transition = 'opacity 0.42s ease-out';
    this.flashEl.style.opacity = '0';
  }

  confetti() {
    const colors = ['#ff4b42', '#4b8cff', '#ffd23f', '#9bff5a', '#38e8ff', '#ff4b8a', '#ffffff'];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('div');
      p.className = 'confetti-piece';
      p.style.left = `${rand(0, 100)}%`;
      p.style.background = colors[(Math.random() * colors.length) | 0];
      p.style.animationDuration = `${rand(1.8, 3.2)}s`;
      p.style.animationDelay = `${rand(0, 0.5)}s`;
      p.style.setProperty('--dx', `${rand(-140, 140)}px`);
      p.style.width = `${rand(5, 11)}px`;
      p.style.height = `${rand(10, 20)}px`;
      p.style.transform = `rotate(${rand(0, 180)}deg)`;
      this.confettiEl.appendChild(p);
      setTimeout(() => p.remove(), 4200);
    }
  }

  update(dt) {
    if (this.touchDevice && this.touchEl) {
      const input = this.game.input;
      const hasTouch = input.slots.some((s) => s && s.type === 'touch');
      const show = hasTouch && ['play', 'countdown', 'goal', 'replay'].includes(this.game.state);
      this.touchEl.classList.toggle('hidden', !show);
      if (!show && this._touchWasVisible) {
        input.clearTouch();
        this._resetStick();
        this.touchEl.querySelectorAll('.tbtn.active').forEach((b) => b.classList.remove('active'));
      }
      this._touchWasVisible = show;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.hideBanner();
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.add('hidden');
    }
  }
}
