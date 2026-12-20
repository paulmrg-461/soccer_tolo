// ============================================================
//  Interfaz DOM: menú, HUD, pausa, fin, carteles y confeti
// ============================================================
import { TEAMS, TEAM_PRESETS, KEYMAPS, ITEMS, SLOT_CSS, COURT, RULES_TEXT, VENUES, CAMERA_MODES } from './const.js';
import { itemIcon } from './models.js';
import { applyKeyRemaps, resetKeyRemaps, keyLabel } from './input.js';
import { formatTime, clamp, rand } from './utils.js';

const $ = (id) => document.getElementById(id);

// Conjuntos de estados reutilizados: evitan crear arrays literales en cada frame.
const LIVE_STATES = new Set(['play', 'countdown', 'goal']);
const HUD_ACTIVE_STATES = new Set(['play', 'paused', 'countdown', 'goal']);
const TOUCH_SHOW_STATES = new Set(['play', 'countdown', 'goal', 'replay', 'penalties']);

const TEAM_QUICK_COLORS = [
  '#ff4b42', '#ff8a2a', '#ffd23f', '#7dff6a', '#2fa84f', '#38e8ff',
  '#4b8cff', '#7b5cff', '#ff5b8d', '#a855f7', '#f4f2ea', '#1b2436',
];
const TEAM_ACCENT_COLORS = [
  '#ffd23f', '#38e8ff', '#ff4b42', '#7dff6a', '#ff5b8a', '#ff8a3d', '#ffffff', '#9bff5a',
];
const TEAM_CREST_OPTIONS = [
  { value: 'auto', label: 'AUTO' },
  { value: 'ball', label: 'PELOTA' },
  { value: 'star', label: 'ESTRELLA' },
  { value: 'bolt', label: 'RAYO' },
  { value: 'skull', label: 'CALAVERA' },
  { value: 'fire', label: 'FUEGO' },
  { value: 'crown', label: 'CORONA' },
  { value: 'heart', label: 'CORAZÓN' },
];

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
    this.momentumTag = $('momentumTag');
    this._lastMomentumKey = '';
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
        const freeEl = e.target.closest('.slot.free');
        if (freeEl) {
          e.preventDefault();
          const slot = parseInt(freeEl.dataset.slot, 10);
          if (this.touchDevice) {
            if (slot === 0) this.game.enableTouchPlayer();
          } else if (!this.game.input.slots[slot]) {
            this.game.input.slots[slot] = { type: 'key', km: slot };
            this.game.onJoin(slot);
            this.game.audio.unlock();
          }
          return;
        }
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
        else if (setting === 'weather') this.game.setWeather(value);
        else if (setting === 'venue') this.game.setVenue(value);
        else if (setting === 'mode') this.game.setGameMode(value);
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
    this.venueTag = $('venueTag');
    this.muteBtn = $('muteBtn');
    this.camBtn = $('camBtn');
    this.pauseScore = $('pauseScore');
    this.pauseClock = $('pauseClock');
    this.pauseSideA = $('pauseSideA');
    this.pauseSideB = $('pauseSideB');
    this.pauseCrestA = $('pauseCrestA');
    this.pauseCrestB = $('pauseCrestB');
    this.pauseNameA = $('pauseNameA');
    this.pauseNameB = $('pauseNameB');
    this.pauseStats = $('pauseStats');
    this.endTitle = $('endTitle');
    this.endScore = $('endScore');
    this.endStats = $('endStats');
    this.sbTeamA = $('sbTeamA');
    this.sbTeamB = $('sbTeamB');
    this.sbCrestA = $('sbCrestA');
    this.sbCrestB = $('sbCrestB');
    this.sbNameA = $('sbNameA');
    this.sbNameB = $('sbNameB');
    this.teamsModal = $('teamsModal');
    this.teamsBtn = $('teamsBtn');
    this.teamsDone = $('teamsDone');
    this.teamsClose = $('teamsClose');
    this.teamsGrids = [$('teamsGrid0'), $('teamsGrid1')];
    this.lineupsPreview = $('lineupsPreview');
    this.teamsKicker = $('teamsKicker');
    this.teamsTitle = $('teamsTitle');
    this.teamsStep1 = $('teamsStep1');
    this.teamsStep2 = $('teamsStep2');
    this.teamsNext = $('teamsNext');
    this.teamsBack = $('teamsBack');
    this.teamsPlay = $('teamsPlay');
    this.teamsShowcase = $('teamsShowcase');
    this.teamsPanels = [...document.querySelectorAll('.teams-pick-panel')];
    this.teamsSideNames = [$('teamsSide0Name'), $('teamsSide1Name')];
    this.wizardStep1 = $('wizardStep1');
    this.wizardStep2 = $('wizardStep2');
    this.teamsStep = 1;
    this.matchSideA = $('matchSideA');
    this.matchSideB = $('matchSideB');
    this.matchCrestA = $('matchCrestA');
    this.matchCrestB = $('matchCrestB');
    this.matchNameA = $('matchNameA');
    this.matchNameB = $('matchNameB');
    this.teamsOpen = false;
    this.settingsModal = $('settingsModal');
    this.settingsBtn = $('settingsBtn');
    this.pauseSettingsBtn = $('pauseSettingsBtn');
    this.pauseMeta = $('pauseMeta');
    this.helpModal = $('helpModal');
    this.helpBtn = $('helpBtn');
    this.pauseHelpBtn = $('pauseHelpBtn');
    this.helpClose = $('helpClose');
    this.helpDone = $('helpDone');
    this.helpOpen = false;
    this.settingsClose = $('settingsClose');
    this.settingsDone = $('settingsDone');
    this.testSound = $('testSound');
    this.testVoice = $('testVoice');
    this.voiceStatus = $('voiceStatus');
    this.gpuStatus = $('gpuStatus');
    this.optVoice = $('optVoice');
    this.optSubtitles = $('optSubtitles');
    this.optBigBanners = $('optBigBanners');
    this.optQuality = $('optQuality');
    this.optFpsLimit = $('optFpsLimit');
    this.optCamera = $('optCamera');
    this.optAutoSwitch = $('optAutoSwitch');
    this.camZoom = $('camZoom');
    this.camZoomVal = $('camZoomVal');
    this.subtitleEl = $('subtitle');
    this.subtitleTimer = 0;
    this.tutorialBox = $('tutorialBox');
    this.tbStep = $('tbStep');
    this.tbDesc = $('tbDesc');
    this.tbBar = $('tbBar');
    this.tbSkip = $('tbSkip');
    this.tutorialBtn = $('tutorialBtn');
    this.achievementsBtn = $('achievementsBtn');
    this.achievementsModal = $('achievementsModal');
    this.achievementsClose = $('achievementsClose');
    this.achievementsDone = $('achievementsDone');
    this.achievementsListEl = $('achievementsList');
    this.achievementsOpen = false;
    this.quickChat = $('quickChat');
    this.endSummary = $('endSummary');
    this.matchHistoryEl = $('matchHistory');
    this.careerLine = $('careerLine');
    this.settingsOpen = false;
    this.volMusic = $('volMusic');
    this.volSfx = $('volSfx');
    this.volVoice = $('volVoice');
    this.volMusicVal = $('volMusicVal');
    this.volSfxVal = $('volSfxVal');
    this.volVoiceVal = $('volVoiceVal');
    this.optBlood = $('optBlood');
    this.optParticles = $('optParticles');
    this.optShake = $('optShake');
    this.optAimAssist = $('optAimAssist');
    this.optBattery = $('optBattery');
    this.optFps = $('optFps');
    this.optPerf = $('optPerf');
    this.optHaptics = $('optHaptics');
    this.optColorblind = $('optColorblind');
    this.optReduceMotion = $('optReduceMotion');
    this.optLefty = $('optLefty');
    this.touchSizeEl = $('touchSize');
    this.touchOpacityEl = $('touchOpacity');
    this.touchSizeVal = $('touchSizeVal');
    this.touchOpacityVal = $('touchOpacityVal');
    this.remapBtn = $('remapBtn');
    this.resetRecordsBtn = $('resetRecordsBtn');
    this.resetSettingsBtn = $('resetSettingsBtn');
    this.remapModal = $('remapModal');
    this.remapClose = $('remapClose');
    this.remapTabs = $('remapTabs');
    this.remapGrid = $('remapGrid');
    this.remapStatus = $('remapStatus');
    this.remapReset = $('remapReset');
    this.remapDone = $('remapDone');
    this.recordsEl = $('records');
    this.fpsTag = $('fpsTag');
    this.netTag = $('netTag');
    this.challengeEl = $('challenge');
    this.chTitle = $('chTitle');
    this.chDesc = $('chDesc');
    this.chBar = $('chBar');
    this.chProgress = $('chProgress');
    this.chTime = $('chTime');
    this.chMedal = $('chMedal');
    this.chNext = $('chNext');
    this.penaltyEl = $('penaltyPanel');
    this.ppA = $('ppA');
    this.ppB = $('ppB');
    this.ppMarks = $('ppMarks');
    this.ppTurn = $('ppTurn');
    this.ppHint = $('ppHint');
    this.ppPower = $('ppPower');
    this._penaltyKey = '';
    this.netTeamA = $('netTeamA');
    this.netTeamB = $('netTeamB');
    this.netVenue = $('netVenue');
    this.netWeather = $('netWeather');
    this.netDuration = $('netDuration');
    this.teamEditorBtn = $('teamEditorBtn');
    this.teamEditorModal = $('teamEditorModal');
    this.teamEditorClose = $('teamEditorClose');
    this.teamEditorTabs = $('teamEditorTabs');
    this.teamEditorPreview = $('teamEditorPreview');
    this.teamEditorApply = $('teamEditorApply');
    this.teamEditorReset = $('teamEditorReset');
    this.teamEditorDone = $('teamEditorDone');
    this.editTeamName = $('editTeamName');
    this.editTeamShort = $('editTeamShort');
    this.editTeamColor = $('editTeamColor');
    this.editTeamAccent = $('editTeamAccent');
    this.editTeamCrest = $('editTeamCrest');
    this.teamColorSwatches = $('teamColorSwatches');
    this.teamAccentSwatches = $('teamAccentSwatches');
    this.teamCrestGrid = $('teamCrestGrid');
    this.teamEditorStatus = $('teamEditorStatus');
    this.shareReplayBtn = $('shareReplayBtn');
    this.shareReplayEndBtn = $('shareReplayEndBtn');
    this.teamEditorOpen = false;
    this.teamEditorSide = 0;
    this.netPing = null;
    this.netBtn = $('netBtn');
    this.netModal = $('netModal');
    this.netClose = $('netClose');
    this.netTabWifi = $('netTabWifi');
    this.netTabBt = $('netTabBt');
    this.netWifiPane = $('netWifiPane');
    this.netBtPane = $('netBtPane');
    this.netHostWifi = $('netHostWifi');
    this.netJoinWifi = $('netJoinWifi');
    this.netHostAddr = $('netHostAddr');
    this.netIpInfo = $('netIpInfo');
    this.netHostBt = $('netHostBt');
    this.netRefreshBt = $('netRefreshBt');
    this.netBtList = $('netBtList');
    this.netStatus = $('netStatus');
    this.netStartBtn = $('netStartBtn');
    this.netStopBtn = $('netStopBtn');
    this.remapOpen = false;
    this.remapSlot = 0;
    this.remapWait = null;
    this.netOpen = false;
    this.netTab = 'wifi';
    this.settingsFocus = -1;
    this.cupInfo = $('cupInfo');
    this.rematchBtn = $('rematchBtn');
    this.navSide = 0;
    this.navTeam = 0;
    this._navTimer = 0;
    this._navLastX = 0;
    this._navLastY = 0;
    if (this.teamsBtn) this.teamsBtn.addEventListener('click', () => this.openTeams());
    if (this.teamsDone) this.teamsDone.addEventListener('click', () => this.closeTeams());
    if (this.teamsNext) this.teamsNext.addEventListener('click', () => this.showTeamsStep(2));
    if (this.teamsBack) this.teamsBack.addEventListener('click', () => this.showTeamsStep(1));
    if (this.teamsPlay) this.teamsPlay.addEventListener('click', () => {
      this.closeTeams();
      this.game.audio.unlock();
      if (this.touchDevice) this._enterFullscreen();
      this.game.startMatch();
    });
    if (this.wizardStep1) this.wizardStep1.addEventListener('click', () => { if (this.teamsStep !== 1) this.showTeamsStep(1); });
    if (this.wizardStep2) this.wizardStep2.addEventListener('click', () => { if (this.teamsStep !== 2) this.showTeamsStep(2); });
    if (this.teamsShowcase) {
      this.teamsShowcase.addEventListener('click', (e) => {
        if (!e.target.closest('#teamsSwap')) return;
        if (!this.game.swapSideTeams()) { this.renderTeamBoard(); return; }
        this.navSide = 0;
        this.navTeam = this.game.sideTeamIds[0] || 0;
        this.renderTeamBoard();
      });
    }
    if (this.teamsClose) this.teamsClose.addEventListener('click', () => this.closeTeams());
    if (this.teamsModal) {
      this.teamsModal.addEventListener('click', (e) => {
        if (e.target === this.teamsModal) this.closeTeams();
      });
    }
    if (this.matchSideA) this.matchSideA.addEventListener('click', () => this.openTeams());
    if (this.matchSideB) this.matchSideB.addEventListener('click', () => this.openTeams());
    this.teamsGrids.forEach((grid, side) => {
      if (!grid) return;
      grid.addEventListener('click', (e) => {
        const card = e.target.closest('.team-card');
        if (!card) return;
        this.navSide = side;
        this.navTeam = parseInt(card.dataset.team, 10);
        this.game.setSideTeam(side, this.navTeam);
        this.renderTeamBoard();
      });
    });
    this._onTeamsKey = (e) => this.handleTeamsKey(e);
    window.addEventListener('keydown', this._onTeamsKey, true);
    [this.wizardStep1, this.wizardStep2].forEach((chip, idx) => {
      if (!chip) return;
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          this.showTeamsStep(idx + 1);
        }
      });
    });
    this._onSettingsKey = (e) => {
      if (this.achievementsOpen) {
        if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.closeAchievements();
        }
        return;
      }
      if (this.remapOpen) {
        this._handleRemapKey(e);
        return;
      }
      if (this.netOpen && e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeNet();
        return;
      }
      if (!this.settingsOpen) return;
      const nav = this._settingsNavables();
      if (!nav.length) return;
      if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeSettings();
        return;
      }
      const active = nav[Math.max(0, Math.min(nav.length - 1, this.settingsFocus))];
      const isRange = active && active.tagName === 'INPUT' && active.type === 'range';
      const isSelect = active && active.tagName === 'SELECT';
      let handled = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS' || (e.code === 'Tab' && !e.shiftKey)) {
        this._focusSettings(this.settingsFocus + 1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || (e.code === 'Tab' && e.shiftKey)) {
        this._focusSettings(this.settingsFocus - 1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (isRange) this._adjustFocusedSetting(-5); else if (isSelect) this._adjustFocusedSetting(-1); else this._focusSettings(this.settingsFocus - 1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (isRange) this._adjustFocusedSetting(5); else if (isSelect) this._adjustFocusedSetting(1); else this._focusSettings(this.settingsFocus + 1);
      } else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
        this._activateFocusedSetting();
      } else {
        handled = false;
      }
      if (handled) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener('keydown', this._onSettingsKey, true);
    this._onHelpKey = (e) => {
      if (this.helpOpen) {
        if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyH') {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.closeHelp();
        }
        return;
      }
      if (e.code === 'KeyH' && !this.teamsOpen && !this.settingsOpen &&
          (this.game.state === 'menu' || this.game.state === 'paused')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.openHelp();
      }
    };
    window.addEventListener('keydown', this._onHelpKey, true);
    if (this.helpBtn) this.helpBtn.addEventListener('click', () => this.openHelp());
    if (this.pauseHelpBtn) this.pauseHelpBtn.addEventListener('click', () => this.openHelp());
    if (this.helpClose) this.helpClose.addEventListener('click', () => this.closeHelp());
    if (this.helpDone) this.helpDone.addEventListener('click', () => this.closeHelp());
    if (this.helpModal) this.helpModal.addEventListener('click', (e) => { if (e.target === this.helpModal) this.closeHelp(); });
    if (this.settingsBtn) this.settingsBtn.addEventListener('click', () => this.openSettings());
    if (this.pauseSettingsBtn) this.pauseSettingsBtn.addEventListener('click', () => this.openSettings());
    if (this.settingsClose) this.settingsClose.addEventListener('click', () => this.closeSettings());
    if (this.settingsDone) this.settingsDone.addEventListener('click', () => this.closeSettings());
    if (this.testSound) this.testSound.addEventListener('click', () => {
      this.game.audio.unlock();
      this.game.audio.kick(1);
      this.toast('SONIDO DE PRUEBA');
    });
    if (this.testVoice) this.testVoice.addEventListener('click', () => {
      const voice = this.game.audio.voice;
      this.game.audio.unlock();
      const info = voice.getVoiceInfo();
      if (info.bank) {
        voice.say('Probando la voz del comentarista en español.', { priority: 3, rate: 1.05, pitch: 0.82 });
        this.toast(`VOZ DE PRUEBA · GRABACIONES EN ESPAÑOL (${info.clips} CLIPS)`);
      } else if (info.native || info.spanish || info.fallback) {
        voice.say('Probando la voz del comentarista en español.', { priority: 3, rate: 1.05, pitch: 0.82 });
        this.toast(`VOZ DE PRUEBA · ${info.native ? 'ANDROID' : info.spanish ? (info.voice || 'SISTEMA EN ESPAÑOL') : 'INTERNA EN ESPAÑOL'}`);
      } else {
        this.toast('SIN VOCES DISPONIBLES');
      }
    });
    if (this.settingsModal) {
      this.settingsModal.addEventListener('click', (e) => { if (e.target === this.settingsModal) this.closeSettings(); });
    }
    const bindSlider = (el, label, key) => {
      if (!el) return;
      el.addEventListener('input', () => {
        const val = clamp(parseInt(el.value, 10) / 100, 0, 1);
        this.game.setSetting(key, val);
        if (label) label.textContent = `${Math.round(val * 100)}%`;
      });
    };
    bindSlider(this.volMusic, this.volMusicVal, 'music');
    bindSlider(this.volSfx, this.volSfxVal, 'sfx');
    bindSlider(this.volVoice, this.volVoiceVal, 'voice');
    const bindToggle = (el, key) => {
      if (!el) return;
      el.addEventListener('change', () => this.game.setSetting(key, !!el.checked));
    };
    bindToggle(this.optBlood, 'blood');
    bindToggle(this.optParticles, 'particles');
    bindToggle(this.optShake, 'shake');
    bindToggle(this.optAimAssist, 'aimAssist');
    bindToggle(this.optBattery, 'batterySaver');
    bindToggle(this.optFps, 'showFps');
    bindToggle(this.optPerf, 'performance');
    bindToggle(this.optHaptics, 'haptics');
    bindToggle(this.optColorblind, 'colorblind');
    bindToggle(this.optReduceMotion, 'reducedMotion');
    bindToggle(this.optLefty, 'lefty');
    bindToggle(this.optSubtitles, 'subtitles');
    bindToggle(this.optBigBanners, 'bigBanners');
    bindToggle(this.optAutoSwitch, 'autoSwitch');
    if (this.optCamera) this.optCamera.addEventListener('change', () => {
      this.game.setSetting('camMode', this.optCamera.value);
      if (this.optCamera.value !== 'auto') {
        const cm = Number(this.optCamera.value);
        if (Number.isInteger(cm)) {
          this.game.rig.setMode(cm);
          this.setCameraMode(cm);
        }
      }
      this.game.audio.ui();
    });
    if (this.optQuality) this.optQuality.addEventListener('change', () => {
      this.game.setSetting('quality', this.optQuality.value);
      this.game.audio.ui();
    });
    if (this.optFpsLimit) this.optFpsLimit.addEventListener('change', () => {
      this.game.setSetting('fpsLimit', parseInt(this.optFpsLimit.value, 10) || 0);
      this.game.audio.ui();
    });
    if (this.optVoice) this.optVoice.addEventListener('change', () => {
      this.game.setSetting('voiceName', this.optVoice.value || '');
      this.game.audio.voice?.say('Voz en español seleccionada.', { priority: 3, rate: 1.05, pitch: 0.82 });
      this.game.audio.ui();
    });
    if (this.camZoom) this.camZoom.addEventListener('input', () => {
      const val = clamp(parseInt(this.camZoom.value, 10) / 100, 0.8, 1.3);
      this.game.setSetting('camZoom', val);
      if (this.camZoomVal) this.camZoomVal.textContent = `${Math.round(val * 100)}%`;
    });
    if (this.tutorialBtn) this.tutorialBtn.addEventListener('click', () => {
      if (this.game.startTutorial()) this.game.audio.ui();
    });
    if (this.achievementsBtn) this.achievementsBtn.addEventListener('click', () => this.openAchievements());
    if (this.achievementsClose) this.achievementsClose.addEventListener('click', () => this.closeAchievements());
    if (this.achievementsDone) this.achievementsDone.addEventListener('click', () => this.closeAchievements());
    if (this.achievementsModal) this.achievementsModal.addEventListener('click', (e) => { if (e.target === this.achievementsModal) this.closeAchievements(); });
    if (this.tbSkip) this.tbSkip.addEventListener('click', () => this.game.stopTutorial?.());
    if (this.quickChat) {
      this.quickChat.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-chat]');
        if (!btn) return;
        const msgs = ['¡Pasala!', '¡Vamos!', '¡Buena!'];
        this.game.net?.sendChat?.(msgs[parseInt(btn.dataset.chat, 10)] || msgs[0]);
      });
    }
    const bindTouchSlider = (el, label, key, min, max, def) => {
      if (!el) return;
      el.value = String(Math.round((this.game.audioSettings[key] ?? def) * 100));
      if (label) label.textContent = `${el.value}%`;
      el.addEventListener('input', () => {
        const val = clamp(parseInt(el.value, 10) / 100, min, max);
        this.game.setSetting(key, val);
        if (label) label.textContent = `${Math.round(val * 100)}%`;
      });
    };
    bindTouchSlider(this.touchSizeEl, this.touchSizeVal, 'touchSize', 0.8, 1.4, 1);
    bindTouchSlider(this.touchOpacityEl, this.touchOpacityVal, 'touchOpacity', 0.3, 1, 0.75);
    if (this.remapBtn) this.remapBtn.addEventListener('click', () => this.openRemap());
    if (this.remapClose) this.remapClose.addEventListener('click', () => this.closeRemap());
    if (this.remapDone) this.remapDone.addEventListener('click', () => this.closeRemap());
    if (this.remapReset) this.remapReset.addEventListener('click', () => {
      resetKeyRemaps();
      this.game.keyRemaps = {};
      this.game.saveSettings();
      this.renderRemapGrid();
      this.refreshKeyboardHelp();
      this.remapStatus.textContent = 'TECLAS RESTABLECIDAS A P1–P4';
      this.game.audio.ui();
    });
    if (this.remapModal) this.remapModal.addEventListener('click', (e) => { if (e.target === this.remapModal) this.closeRemap(); });
    if (this.resetRecordsBtn) this.resetRecordsBtn.addEventListener('click', () => {
      this.game.records = { played: 0, wins: 0, goals: 0, streak: 0, bestStreak: 0, cups: 0, mvps: 0, medals: {}, history: [], achievements: {}, venuesVisited: [], career: { assists: 0, saves: 0, kills: 0, cleanSheets: 0, penaltiesWon: 0 } };
      this.game.saveSettings();
      this.refreshRecords();
      this.toast('RÉCORDS BORRADOS');
      this.game.audio.ui();
    });
    if (this.resetSettingsBtn) this.resetSettingsBtn.addEventListener('click', () => this.resetSettings());
    this._bindNet();
    if (this.chNext) this.chNext.addEventListener('click', () => {
      this.game.nextChallenge?.();
    });
    if (this.shareReplayBtn) this.shareReplayBtn.addEventListener('click', () => this.shareLastReplay());
    if (this.shareReplayEndBtn) this.shareReplayEndBtn.addEventListener('click', () => this.shareLastReplay());
    this._bindTeamEditor();
    this.populateNetConfig();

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
    this.applyVisualSettings();
    this.refreshRecords();
    this.refreshKeyboardHelp();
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
          input.setTouchHeld('switch', true);
          input.pressTouch('switch');
        } else if (action === 'start') {
          input.pressTouch('start');
        } else if (action === 'fart') {
          input.setTouchHeld('fart', true);
          input.pressTouch('fart');
        } else if (action === 'mute') {
          const m = this.game.audio.toggleMute();
          this.setMuted(m);
          this.toast(m ? 'SONIDO APAGADO' : 'SONIDO PRENDIDO');
        }
      };
      const up = () => {
        btn.classList.remove('active');
        if (action === 'shoot' || action === 'sprint' || action === 'long' || action === 'cross' || action === 'switch' || action === 'fart') {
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
    if (this.rematchBtn) this.rematchBtn.addEventListener('click', () => this.game.rematch());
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

  teamCrest(team, size = 34) {
    const accent = '#' + (team.accent >>> 0).toString(16).padStart(6, '0');
    const label = String(team.short || '').slice(0, 3);
    let icon = '';
    const crest = team.crest && team.crest !== 'auto' ? team.crest : null;
    if (crest === 'ball') {
      icon = `<circle cx="32" cy="46" r="11" fill="#fff"/><path d="M32 36l5 4-2 6h-6l-2-6z" fill="#1b2436"/><path d="M21 44l4 2M43 44l-4 2M27 56l2-4M37 56l-2-4" stroke="#1b2436" stroke-width="2"/>`;
    } else if (crest === 'star') {
      icon = `<path d="M32 34l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="#fff"/>`;
    } else if (crest === 'bolt') {
      icon = `<path d="M36 33L23 49h8l-3 11 14-18h-8z" fill="#fff"/>`;
    } else if (crest === 'skull') {
      icon = `<circle cx="32" cy="44" r="10" fill="#fff"/><rect x="27" y="51" width="10" height="7" rx="2" fill="#fff"/><circle cx="28" cy="44" r="2.2" fill="#1b2436"/><circle cx="36" cy="44" r="2.2" fill="#1b2436"/><path d="M30 51h4" stroke="#1b2436" stroke-width="1.6"/>`;
    } else if (crest === 'fire') {
      icon = `<path d="M32 33c5 6 10 8 8 16-1 5-5 8-8 8s-7-3-8-8c-1-5 2-7 4-11 1 4 3 5 4 7 2-4 2-8 0-12z" fill="#ffd23f"/><path d="M32 45c2 3 4 4 3 7-1 3-2 4-3 4s-3-1-3-4c0-2 1-3 2-4 1 1 1 2 1 2 1-2 1-3 0-5z" fill="#ff7a1a"/>`;
    } else if (crest === 'crown') {
      icon = `<path d="M20 54l-2-14 8 6 6-10 6 10 8-6-2 14z" fill="#ffd23f"/><circle cx="32" cy="38" r="2" fill="#fff"/>`;
    } else if (crest === 'heart') {
      icon = `<path d="M32 58C20 48 14 42 14 35a9 9 0 0 1 18-2 9 9 0 0 1 18 2c0 7-6 13-18 23z" fill="#fff"/>`;
    } else if (String(team.short).includes('AZUL')) {
      icon = `<path d="M12 46q8-7 16 0t16 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M12 53q8-7 16 0t16 0" fill="none" stroke="#e8fbff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
    } else if (String(team.short).includes('ROJO')) {
      icon = `<path d="M32 36l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="#fff"/>`;
    } else if (String(team.short).includes('VERDE')) {
      icon = `<ellipse cx="32" cy="49" rx="15" ry="8" fill="#fff"/><path d="M20 48q6-9 12 0t12 0" fill="none" stroke="#2fa84f" stroke-width="2"/><path d="M24 44l2-5M32 43v-6M40 44l-2-5" stroke="#2fa84f" stroke-width="2" stroke-linecap="round"/>`;
    } else if (String(team.short).includes('AMARI')) {
      icon = `<ellipse cx="32" cy="48" rx="9" ry="6" fill="#fff"/><path d="M27 44h10M27 50h10" stroke="#2a2f38" stroke-width="2"/><path d="M22 43l-6-5M42 43l6-5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    } else if (String(team.short).includes('NARANJA')) {
      icon = `<circle cx="32" cy="46" r="8" fill="#fff"/><path d="M32 32v7M32 53v7M18 46h7M39 46h7M22 36l5 5M42 36l-5 5M22 56l5-5M42 56l-5-5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
    } else {
      icon = `<path d="M32 58C20 48 14 42 14 35a9 9 0 0 1 18-2 9 9 0 0 1 18 2c0 7-6 13-18 23z" fill="#fff"/>`;
    }
    return `<svg viewBox="0 0 64 74" width="${size}" height="${Math.round(size * 74 / 64)}" aria-hidden="true">
      <path d="M32 2L60 12v26c0 17-15 28-28 32C19 66 4 55 4 38V12z" fill="${team.css}" stroke="${accent}" stroke-width="3"/>
      <path d="M32 8L54 16v21c0 13-11 23-22 27C21 60 10 50 10 37V16z" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.5"/>
      <text x="32" y="29" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="12" font-weight="900" fill="#fff">${label}</text>
      ${icon}
    </svg>`;
  }

  renderTeamBoard() {
    if (!this.game.sideTeamIds) return;
    if (!Number.isInteger(this.navTeam)) this.navTeam = this.game.sideTeamIds[this.navSide] || 0;
    if (this.navSide < 0 || this.navSide > 1) this.navSide = 0;
    if (this.navTeam < 0 || this.navTeam >= TEAM_PRESETS.length) this.navTeam = 0;
    this.teamsGrids.forEach((grid, side) => {
      if (!grid) return;
      grid.innerHTML = TEAM_PRESETS.map((team, i) => {
        const used = this.game.sideTeamIds[1 - side] === i;
        const selected = this.game.sideTeamIds[side] === i;
        const cls = [
          'team-card',
          selected ? 'active' : '',
          this.navSide === side && this.navTeam === i ? 'focused' : '',
          used ? 'used' : '',
        ].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" style="--team-color:${team.css}" data-side="${side}" data-team="${i}" aria-pressed="${selected}" title="${team.name}${used ? ' · ya está en el rival' : ''}">
          ${selected ? '<span class="team-card-check" aria-hidden="true">✓</span>' : ''}
          ${used ? '<span class="team-card-used">ENFRENTE</span>' : ''}
          <span class="team-crest">${this.teamCrest(team, 40)}</span>
          <span class="team-card-name">${team.short}</span>
        </button>`;
      }).join('');
    });
    this.teamsPanels.forEach((panel, side) => {
      if (!panel) return;
      panel.classList.toggle('focused-side', this.navSide === side);
      panel.style.setProperty('--team-color', TEAMS[side].css);
    });
    this.teamsSideNames.forEach((el, side) => {
      if (el) el.textContent = TEAMS[side].name;
    });
    if (this.teamEditorBtn) {
      this.teamEditorBtn.textContent = `PERSONALIZAR EQUIPO ${this.navSide === 1 ? 'B' : 'A'} · COLORES / ESCUDO`;
    }
    this.renderTeamsShowcase();
    this.renderLineupsPreview();
    this.updateMatchup();
  }

  renderTeamsShowcase() {
    if (!this.teamsShowcase) return;
    const card = (side) => {
      const team = TEAMS[side];
      const roster = team.roster || [];
      const bigs = roster.filter((p) => p.size === 'big').length;
      const smalls = roster.filter((p) => p.size === 'small').length;
      const meta = [
        roster.length ? `${roster.length} JUGADORES` : '',
        bigs ? `${bigs} GRANDE${bigs > 1 ? 'S' : ''}` : '',
        smalls ? `${smalls} HÁBIL${smalls > 1 ? 'ES' : ''}` : '',
      ].filter(Boolean).join(' · ');
      return `<div class="showcase-side${this.navSide === side ? ' focus' : ''}" style="--team-color:${team.css}">
        <span class="sc-tag">EQUIPO ${side === 0 ? 'A' : 'B'}</span>
        <span class="sc-crest">${this.teamCrest(team, 62)}</span>
        <span class="sc-name">${team.name}</span>
        <span class="sc-short" style="background:${team.css}">${team.short}</span>
        <span class="sc-meta">${meta || 'PLANTILLA COMPLETA'}</span>
      </div>`;
    };
    const copa = this.game.gameMode === 'copa';
    this.teamsShowcase.innerHTML = `${card(0)}<button type="button" id="teamsSwap" class="sc-swap" ${copa ? 'disabled' : ''} title="${copa ? 'En copa el rival se sortea' : 'Intercambiar equipos A ↔ B'}" aria-label="Intercambiar equipos">⇄<small>CAMBIAR</small></button>${card(1)}`;
  }

  renderLineupsPreview() {
    if (!this.lineupsPreview) return;
    this.lineupsPreview.innerHTML = [0, 1].map((side) => {
      const team = TEAMS[side];
      return `<div class="lineup-card" style="--team-color:${team.css}">
        <div class="lineup-head">${this.teamCrest(team, 34)}<div class="lineup-head-text"><span class="lineup-tag">EQUIPO ${side === 0 ? 'A' : 'B'}</span><span class="lineup-head-name">${team.name}</span></div></div>
        <div class="lineup-list">${team.roster.map((p) => `
          <div class="lineup-player">
            <span class="lp-num">${p.number || ''}</span>
            <span>${p.full}</span>
            ${p.size === 'big' ? '<span class="lp-size big">GRANDE</span>' : p.size === 'small' ? '<span class="lp-size small">HÁBIL</span>' : ''}
            ${p.gk ? '<span class="lp-gk">ARQ</span>' : p.bench ? '<span class="lp-bench">SUPLENTE</span>' : ''}
          </div>`).join('')}</div>
      </div>`;
    }).join('');
  }

  updateMatchup() {
    if (this.matchNameA) this.matchNameA.textContent = TEAMS[0].name;
    if (this.matchNameB) this.matchNameB.textContent = TEAMS[1].name;
    if (this.matchSideA) this.matchSideA.style.setProperty('--team-color', TEAMS[0].css);
    if (this.matchSideB) this.matchSideB.style.setProperty('--team-color', TEAMS[1].css);
    if (this.matchCrestA) this.matchCrestA.innerHTML = this.teamCrest(TEAMS[0], 24);
    if (this.matchCrestB) this.matchCrestB.innerHTML = this.teamCrest(TEAMS[1], 24);
  }

  refreshTeamSelects() {
    this.renderTeamBoard();
    this.updateMatchup();
  }

  showTeamsStep(step = 1) {
    this.teamsStep = step === 2 ? 2 : 1;
    const isTwo = this.teamsStep === 2;
    if (this.teamsStep1) this.teamsStep1.classList.toggle('hidden', isTwo);
    if (this.teamsStep2) this.teamsStep2.classList.toggle('hidden', !isTwo);
    if (this.wizardStep1) {
      this.wizardStep1.classList.toggle('active', !isTwo);
      this.wizardStep1.classList.toggle('done', isTwo);
    }
    if (this.wizardStep2) this.wizardStep2.classList.toggle('active', isTwo);
    if (this.teamsKicker) this.teamsKicker.textContent = isTwo ? 'PASO 2 DE 2 · PLANTILLA Y PARTIDO' : 'PASO 1 DE 2 · EQUIPOS';
    if (this.teamsTitle) this.teamsTitle.textContent = isTwo ? 'PLANTILLA Y CONDICIONES' : 'ELEGÍ LOS EQUIPOS';
    if (isTwo) {
      this.renderLineupsPreview();
      this.refreshSettings();
    }
    const panel = this.teamsModal?.querySelector('.teams-panel');
    if (panel) panel.scrollTop = 0;
    this.game.audio.ui();
  }

  openTeams() {
    if (this.game.state !== 'menu' || !this.teamsModal) return;
    this.teamsOpen = true;
    this.navSide = 0;
    this.navTeam = this.game.sideTeamIds[0] || 0;
    this.teamsModal.classList.remove('hidden');
    this.showTeamsStep(1);
    this.renderTeamBoard();
    this.game.audio.ui();
  }

  closeTeams() {
    if (!this.teamsOpen) return;
    this.teamsOpen = false;
    if (this.teamsModal) this.teamsModal.classList.add('hidden');
    this.game.audio.ui();
  }

  refreshSettingsPanel() {
    const s = this.game.audioSettings || {};
    const setSlider = (el, label, key) => {
      if (el) el.value = String(Math.round((s[key] ?? 0) * 100));
      if (label) label.textContent = `${Math.round((s[key] ?? 0) * 100)}%`;
    };
    setSlider(this.volMusic, this.volMusicVal, 'music');
    setSlider(this.volSfx, this.volSfxVal, 'sfx');
    setSlider(this.volVoice, this.volVoiceVal, 'voice');
    if (this.optBlood) this.optBlood.checked = s.blood !== false;
    if (this.optParticles) this.optParticles.checked = s.particles !== false;
    if (this.optShake) this.optShake.checked = s.shake !== false;
    if (this.optAimAssist) this.optAimAssist.checked = !!s.aimAssist;
    if (this.optBattery) this.optBattery.checked = !!s.batterySaver;
    if (this.optFps) this.optFps.checked = !!s.showFps;
    if (this.optPerf) this.optPerf.checked = !!s.performance;
    if (this.optHaptics) this.optHaptics.checked = s.haptics !== false;
    if (this.optColorblind) this.optColorblind.checked = !!s.colorblind;
    if (this.optReduceMotion) this.optReduceMotion.checked = !!s.reducedMotion;
    if (this.optLefty) this.optLefty.checked = !!s.lefty;
    if (this.touchSizeEl) {
      this.touchSizeEl.value = String(Math.round((s.touchSize ?? 1) * 100));
      if (this.touchSizeVal) this.touchSizeVal.textContent = `${this.touchSizeEl.value}%`;
    }
    if (this.touchOpacityEl) {
      this.touchOpacityEl.value = String(Math.round((s.touchOpacity ?? 0.75) * 100));
      if (this.touchOpacityVal) this.touchOpacityVal.textContent = `${this.touchOpacityEl.value}%`;
    }
    if (this.optSubtitles) this.optSubtitles.checked = s.subtitles === true;
    if (this.optBigBanners) this.optBigBanners.checked = s.bigBanners === true;
    if (this.optQuality) this.optQuality.value = s.quality || 'auto';
    if (this.optFpsLimit) {
      const zeroOpt = this.optFpsLimit.querySelector('option[value="0"]');
      if (zeroOpt) zeroOpt.textContent = this.game.input?.touchDevice ? 'AUTO (30 FPS EN TÁCTIL)' : 'SIN LÍMITE';
      this.optFpsLimit.value = String(s.fpsLimit || 0);
    }
    if (this.optCamera) this.optCamera.value = s.camMode === 'auto' || s.camMode === undefined ? 'auto' : String(s.camMode);
    if (this.optAutoSwitch) this.optAutoSwitch.checked = s.autoSwitch !== false;
    if (this.camZoom) {
      this.camZoom.value = String(Math.round((s.camZoom ?? 1) * 100));
      if (this.camZoomVal) this.camZoomVal.textContent = `${this.camZoom.value}%`;
    }
    if (this.optVoice) {
      const voice = this.game.audio.voice;
      const list = voice.getSpanishVoices?.() || [];
      const cur = s.voiceName || '';
      this.optVoice.innerHTML = '<option value="">AUTOMÁTICA (ESPAÑOL)</option>' +
        list.map((v) => `<option value="${String(v.name).replace(/"/g, '&quot;')}">${v.name} · ${v.lang}</option>`).join('');
      this.optVoice.value = cur;
    }
    if (this.voiceStatus) {
      const info = this.game.audio.voice.getVoiceInfo();
      if (info.bank) {
        this.voiceStatus.textContent = `VOZ: GRABACIONES EN ESPAÑOL · ${info.clips} clips`;
        this.voiceStatus.classList.remove('warn');
      } else if (info.native) {
        this.voiceStatus.textContent = 'VOZ: TTS NATIVO DE ANDROID';
        this.voiceStatus.classList.remove('warn');
      } else if (info.spanish) {
        this.voiceStatus.textContent = `VOZ: ${info.voice} · ${info.lang || 'ES'}`;
        this.voiceStatus.classList.remove('warn');
      } else if (info.fallback) {
        this.voiceStatus.textContent = 'VOZ: INTERNA EN ESPAÑOL (RESPALDO)';
        this.voiceStatus.classList.remove('warn');
      } else {
        this.voiceStatus.textContent = 'SIN VOCES DISPONIBLES';
        this.voiceStatus.classList.add('warn');
      }
    }
    if (this.gpuStatus) {
      const gpu = this.game.gpuInfo || null;
      if (gpu && gpu.renderer) {
        const label = String(gpu.renderer).replace(/^ANGLE \(/, '').replace(/\)$/, '');
        const soft = /swiftshader|basic render|llvmpipe|software/i.test(label);
        this.gpuStatus.textContent = `GPU: ${label}`;
        this.gpuStatus.classList.toggle('warn', soft);
      } else {
        this.gpuStatus.textContent = 'GPU: SIN DATOS';
      }
    }
  }

  openAchievements() {
    if (!this.achievementsModal || !this.achievementsListEl) return;
    this.achievementsOpen = true;
    const defs = this.game.achievementsList || [];
    const unlocked = this.game.records?.achievements || {};
    const total = defs.length;
    const have = defs.filter((d) => unlocked[d.id]).length;
    const icons = {
      primerGol: '⚽', hatTrick: '🎩', maton: '💥', campeon: '🏆', penalero: '🥅',
      muro: '🧱', renacido: '💉', viajero: '🗺️', resbalon: '🍌', planchero: '🛝', asistidor: '🤝',
      // compatibilidad por si se agregan más
    };
    this.achievementsListEl.innerHTML = `<div class="ach-progress">DESBLOQUEADOS: ${have}/${total}</div>` + defs.map((d) => {
      const ok = !!unlocked[d.id];
      return `<div class="ach-item ${ok ? '' : 'locked'}">
        <span class="ach-icon">${ok ? (icons[d.id] || '🏅') : '🔒'}</span>
        <div><div class="ach-name">${ok ? '' : 'BLOQUEADO · '}${d.name}</div><div class="ach-desc">${d.desc}</div></div>
      </div>`;
    }).join('');
    this.achievementsModal.classList.remove('hidden');
    this.game.audio.ui();
  }

  closeAchievements() {
    if (!this.achievementsOpen) return;
    this.achievementsOpen = false;
    if (this.achievementsModal) this.achievementsModal.classList.add('hidden');
    this.game.audio.ui();
  }

  resetSettings() {
    const defaults = {
      music: 0.7, sfx: 0.85, voice: 0.95, blood: true, particles: true, shake: true,
      aimAssist: !!this.game.input?.touchDevice, batterySaver: false, showFps: false,
      haptics: true, performance: false, quality: 'auto', fpsLimit: this.game.input?.touchDevice ? 30 : 0, camMode: 'auto', autoSwitch: true, camZoom: 1,
      subtitles: false, bigBanners: false, voiceName: '', colorblind: false, reducedMotion: false,
      touchSize: 1, touchOpacity: 0.75, lefty: false,
    };
    for (const k of Object.keys(this.game.audioSettings)) {
      if (k in defaults) this.game.audioSettings[k] = defaults[k];
    }
    Object.assign(this.game.audioSettings, defaults);
    this.game.applySettings();
    this.game.saveSettings();
    this.refreshSettings();
    this.refreshSettingsPanel();
    this.applyVisualSettings();
    this.toast('AJUSTES RESTABLECIDOS');
    this.game.audio.ui();
  }

  openSettings() {
    if (!this.settingsModal) return;
    if (this.remapOpen) this.closeRemap();
    this.settingsOpen = true;
    this.refreshSettingsPanel();
    this.settingsModal.classList.remove('hidden');
    this.settingsFocus = -1;
    const panel = this.settingsModal?.querySelector('.settings-panel');
    if (panel) panel.scrollTop = 0;
    this._focusSettings(0);
    this.game.audio.ui();
  }

  closeSettings() {
    if (this.remapOpen) this.closeRemap();
    if (!this.settingsOpen) return;
    this.settingsOpen = false;
    this.settingsModal.querySelectorAll('.nav-focus').forEach((el) => el.classList.remove('nav-focus'));
    if (this.settingsModal) this.settingsModal.classList.add('hidden');
    this.game.audio.ui();
  }

  _settingsNavables() {
    if (!this.settingsModal) return [];
    return Array.from(this.settingsModal.querySelectorAll('input, select, button:not(.modal-close)'))
      .filter((el) => !el.disabled && el.offsetParent !== null && !el.closest('.hidden'));
  }

  _focusSettings(idx) {
    const nav = this._settingsNavables();
    if (!nav.length) return;
    this.settingsFocus = ((idx % nav.length) + nav.length) % nav.length;
    nav.forEach((el, i) => el.classList.toggle('nav-focus', i === this.settingsFocus));
    const el = nav[this.settingsFocus];
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }

  _adjustFocusedSetting(delta) {
    const nav = this._settingsNavables();
    const el = nav[Math.max(0, Math.min(nav.length - 1, this.settingsFocus))];
    if (!el) return;
    if (el.tagName === 'SELECT') {
      const opts = el.options;
      if (!opts || !opts.length) return;
      const step = delta > 0 ? 1 : -1;
      const next = (el.selectedIndex + step + opts.length) % opts.length;
      if (next === el.selectedIndex) return;
      el.selectedIndex = next;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      this.game.audio.ui();
      return;
    }
    if (el.tagName !== 'INPUT' || el.type !== 'range') return;
    const min = Number(el.min || 0), max = Number(el.max || 100);
    const val = Math.max(min, Math.min(max, Number(el.value) + delta));
    if (val === Number(el.value)) return;
    el.value = String(val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    this.game.audio.ui();
  }

  _activateFocusedSetting() {
    const nav = this._settingsNavables();
    const el = nav[Math.max(0, Math.min(nav.length - 1, this.settingsFocus))];
    if (!el) return;
    if (el.tagName === 'INPUT' && el.type === 'checkbox') {
      el.checked = !el.checked;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (el.tagName === 'SELECT') {
      this._adjustFocusedSetting(1);
      return;
    } else if (el.tagName === 'BUTTON') {
      el.click();
    }
    this.game.audio.ui();
  }

  applyVisualSettings() {
    const s = this.game.audioSettings || {};
    document.body.classList.toggle('colorblind', !!s.colorblind);
    document.body.classList.toggle('reduce-motion', !!s.reducedMotion);
    document.body.classList.toggle('lefty', !!s.lefty);
    const size = clamp(Number(s.touchSize) || 1, 0.8, 1.4);
    const op = clamp(s.touchOpacity ?? 0.75, 0.3, 1);
    document.documentElement.style.setProperty('--touch-scale', String(size));
    document.documentElement.style.setProperty('--touch-opacity', String(op));
    if (this.fpsTag) {
      this.fpsTag.classList.toggle('hidden', !s.showFps);
    }
    if (!s.subtitles && this.subtitleEl) {
      this.subtitleEl.classList.add('hidden');
      this.subtitleTimer = 0;
    }
    if (!s.bigBanners) {
      if (this.banner) this.banner.classList.add('hidden');
      this.bannerTimer = 0;
      if (this.goalOverlay) this.goalOverlay.classList.add('hidden');
    }
  }

  refreshRecords() {
    if (!this.recordsEl) return;
    const r = this.game.records || {};
    if (!r.played) {
      this.recordsEl.innerHTML = 'RÉCORDS: <b>JUGÁ TU PRIMER PARTIDO</b> · SE GUARDAN EN ESTE DISPOSITIVO';
      if (this.matchHistoryEl) { this.matchHistoryEl.classList.add('hidden'); this.matchHistoryEl.innerHTML = ''; }
      if (this.careerLine) { this.careerLine.classList.add('hidden'); this.careerLine.innerHTML = ''; }
      return;
    }
    const medals = Object.keys(r.medals || {}).length;
    const ach = Object.keys(r.achievements || {}).length;
    const achTotal = this.game.achievementsList?.length || 11;
    this.recordsEl.innerHTML = `RÉCORDS: <b>${r.played || 0}</b> PARTIDOS · <b>${r.wins || 0}</b> VICTORIAS · <b>${r.goals || 0}</b> GOLES · MEJOR RACHA <b>${r.bestStreak || 0}</b> · <b>${r.cups || 0}</b> COPA${r.cups === 1 ? '' : 'S'} · <b>${medals}</b>/${this.game.challengeCount || 7} MEDALLAS · <b>${ach}</b>/${achTotal} LOGROS`;
    if (this.matchHistoryEl) {
      const hist = (r.history || []).slice(0, 4);
      this.matchHistoryEl.classList.toggle('hidden', hist.length === 0);
      if (hist.length) {
        const fmtRes = (h) => {
          const res = h.winner < 0 ? 'EMPATE' : `GANA ${h.winner === 0 ? h.teams[0] : h.teams[1]}`;
          return `ÚLTIMOS: <b>${h.teams[0]} ${h.score[0]} - ${h.score[1]} ${h.teams[1]}</b> (${res}${h.mode === 'copa' ? ' · COPA' : h.mode === 'penales' ? ' · PENALES' : ''})`;
        };
        this.matchHistoryEl.innerHTML = hist.map(fmtRes).join('<br>');
      }
    }
    if (this.careerLine) {
      const c = r.career || { assists: 0, saves: 0, kills: 0, cleanSheets: 0, penaltiesWon: 0 };
      this.careerLine.classList.remove('hidden');
      const rank = this.game.careerRank?.() || 'PATEADOR DE BARRIO';
      this.careerLine.innerHTML = `<b>RANGO: ${rank}</b> · CARRERA: <b>${c.assists || 0}</b> ASIST · <b>${c.saves || 0}</b> ATAJADAS · <b>${c.kills || 0}</b> BAJAS · <b>${c.cleanSheets || 0}</b> VALLAS INVICTAS${c.penaltiesWon ? ` · <b>${c.penaltiesWon}</b> PENALES GANADOS` : ''}`;
    }
  }

  refreshKeyboardHelp() {
    const el = document.querySelector('.keyboard-help');
    if (!el) return;
    el.innerHTML = [0, 1, 2, 3].map((i) => {
      const km = KEYMAPS[i];
      return `<b>P${i + 1}</b> ${km.up}/${km.left}/${km.down}/${km.right} · <b>${km.shootLabel}</b>=X · ${km.shortLabel}=A · ${km.longLabel}=Y · ${km.crossLabel}=B`;
    }).join('<br>');
  }

  openRemap() {
    if (!this.remapModal) return;
    this.remapOpen = true;
    this.remapSlot = 0;
    this.remapWait = null;
    this.remapModal.classList.remove('hidden');
    this.renderRemapTabs();
    this.renderRemapGrid();
    this.remapStatus.textContent = 'ELEGÍ UNA ACCIÓN Y PRESIONÁ LA NUEVA TECLA';
    this.game.audio.ui();
  }

  closeRemap() {
    if (!this.remapOpen) return;
    this.remapOpen = false;
    this.remapWait = null;
    if (this.remapModal) this.remapModal.classList.add('hidden');
    this.refreshSettingsPanel();
    this.game.audio.ui();
  }

  renderRemapTabs() {
    if (!this.remapTabs) return;
    this.remapTabs.innerHTML = [0, 1, 2, 3].map((i) =>
      `<button type="button" class="test-sound-btn ${i === this.remapSlot ? 'active' : ''}" data-slot="${i}">P${i + 1}</button>`
    ).join('');
    this.remapTabs.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        this.remapSlot = parseInt(b.dataset.slot, 10);
        this.remapWait = null;
        this.renderRemapTabs();
        this.renderRemapGrid();
        this.remapStatus.textContent = `ELEGÍ UNA ACCIÓN DE P${this.remapSlot + 1} Y PRESIONÁ LA NUEVA TECLA`;
        this.game.audio.ui();
      });
    });
  }

  renderRemapGrid() {
    if (!this.remapGrid) return;
    const km = KEYMAPS[this.remapSlot];
    const actions = [
      ['up', 'ARRIBA'], ['down', 'ABAJO'], ['left', 'IZQUIERDA'], ['right', 'DERECHA'],
      ['shoot', 'TIRO / ENTRAR'], ['short', 'PASE CORTO'], ['long', 'PASE LARGO'],
      ['cross', 'CENTRO / OBJETO'], ['sprint', 'SPRINT'], ['switch', 'CAMBIAR / AMAGUE'],
    ];
    this.remapGrid.innerHTML = actions.map(([action, label]) => `
      <div class="remap-row">
        <span>${label}</span>
        <button type="button" class="remap-key ${this.remapWait === this.remapSlot + ':' + action ? 'waiting' : ''}" data-action="${action}">${this.remapWait === this.remapSlot + ':' + action ? 'PRESIONÁ...' : keyLabel(km[action])}</button>
      </div>`).join('');
    this.remapGrid.querySelectorAll('.remap-key').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.remapWait = `${this.remapSlot}:${btn.dataset.action}`;
        this.renderRemapGrid();
        const [, action] = this.remapWait.split(':');
        this.remapStatus.textContent = `P${this.remapSlot + 1} · ${action.toUpperCase()} · PRESIONÁ UNA TECLA (ESC CANCELA)`;
        this.game.audio.ui();
      });
    });
  }

  _handleRemapKey(e) {
    if (!this.remapOpen) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'Backspace') {
      if (this.remapWait) {
        this.remapWait = null;
        this.renderRemapGrid();
        this.remapStatus.textContent = 'CAMBIO CANCELADO';
      } else {
        this.closeRemap();
      }
      return;
    }
    if (e.repeat || !this.remapWait) return;
    if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight'].includes(e.code)) {
      // permitir modificadores como teclas de sprint/cambio
    }
    const [slotStr, action] = this.remapWait.split(':');
    const slot = parseInt(slotStr, 10);
    const remaps = this.game.keyRemaps || (this.game.keyRemaps = {});
    const slotMap = remaps[slot] || (remaps[slot] = {});
    const oldCode = KEYMAPS[slot][action];
    const actions = ['up', 'down', 'left', 'right', 'shoot', 'short', 'long', 'cross', 'sprint', 'switch'];
    for (const other of actions) {
      if (other !== action && KEYMAPS[slot][other] === e.code) slotMap[other] = oldCode;
    }
    slotMap[action] = e.code;
    applyKeyRemaps(remaps);
    this.game.saveSettings();
    this.remapWait = null;
    this.renderRemapGrid();
    this.refreshKeyboardHelp();
    this.remapStatus.textContent = `P${slot + 1} · ${action.toUpperCase()} = ${keyLabel(e.code)} · GUARDADO`;
    this.game.audio.ui();
  }

  _bindNet() {
    if (this.netBtn) this.netBtn.addEventListener('click', () => this.openNet());
    if (this.netClose) this.netClose.addEventListener('click', () => this.closeNet());
    if (this.netModal) this.netModal.addEventListener('click', (e) => { if (e.target === this.netModal) this.closeNet(); });
    const showTab = (tab) => {
      this.netTab = tab;
      if (this.netTabWifi) this.netTabWifi.classList.toggle('active', tab === 'wifi');
      if (this.netTabBt) this.netTabBt.classList.toggle('active', tab === 'bt');
      if (this.netWifiPane) this.netWifiPane.classList.toggle('hidden', tab !== 'wifi');
      if (this.netBtPane) this.netBtPane.classList.toggle('hidden', tab !== 'bt');
      if (tab === 'bt') this.refreshNetBtList();
    };
    if (this.netTabWifi) this.netTabWifi.addEventListener('click', () => showTab('wifi'));
    if (this.netTabBt) this.netTabBt.addEventListener('click', () => showTab('bt'));
    if (this.netHostWifi) this.netHostWifi.addEventListener('click', () => {
      if (this.game.net) this.game.net.hostLan(8765);
    });
    if (this.netJoinWifi) this.netJoinWifi.addEventListener('click', () => {
      const addr = this.netHostAddr ? this.netHostAddr.value.trim() : '';
      try { if (addr) localStorage.setItem('tolo-last-host', addr); } catch (e) { /* noop */ }
      if (this.game.net) this.game.net.joinLan(addr);
    });
    if (this.netHostBt) this.netHostBt.addEventListener('click', () => {
      if (this.game.net) this.game.net.hostBt();
    });
    if (this.netRefreshBt) this.netRefreshBt.addEventListener('click', () => this.refreshNetBtList());
    if (this.netStartBtn) this.netStartBtn.addEventListener('click', () => {
      if (this.game.net && this.game.net.startHostMatch(this.getNetConfig())) this.closeNet();
    });
    if (this.netStopBtn) this.netStopBtn.addEventListener('click', () => {
      if (this.game.net) this.game.net.stop(true);
      this.setNetStatus('DESCONECTADO');
      if (this.netStartBtn) this.netStartBtn.disabled = true;
    });
  }

  openNet() {
    if (!this.netModal) return;
    this.netOpen = true;
    try {
      const last = localStorage.getItem('tolo-last-host');
      if (last && this.netHostAddr) this.netHostAddr.value = last;
    } catch (e) { /* noop */ }
    this.populateNetConfig();
    this.netModal.classList.remove('hidden');
    if (this.netIpInfo) {
      const ip = this.game.net?.localIp?.() || '---';
      const android = this.game.net?.isAndroid?.();
      this.netIpInfo.textContent = android ? `IP local: ${ip}:8765` : `DEMO LOCAL (navegador)`;
    }
    if (this.netStartBtn) this.netStartBtn.disabled = !(this.game.net && this.game.net.role === 'host' && this.game.net.connected);
    this.refreshNetBtList();
    this.game.audio.ui();
  }

  closeNet() {
    if (!this.netOpen) return;
    this.netOpen = false;
    if (this.netModal) this.netModal.classList.add('hidden');
    this.game.audio.ui();
  }

  setNetStatus(text) {
    if (this.netStatus) this.netStatus.textContent = text || 'DESCONECTADO';
  }

  setNetPing(ms) {
    this.netPing = ms;
    if (!this.netTag) return;
    if (ms == null) this.netTag.classList.add('hidden');
    else {
      this.netTag.textContent = `RED · ${ms} ms`;
      this.netTag.classList.remove('hidden');
    }
  }

  populateNetConfig() {
    if (this.netTeamA) {
      this.netTeamA.innerHTML = TEAM_PRESETS.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
      this.netTeamA.value = String(this.game.sideTeamIds?.[0] ?? 1);
    }
    if (this.netTeamB) {
      this.netTeamB.innerHTML = TEAM_PRESETS.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
      this.netTeamB.value = String(this.game.sideTeamIds?.[1] ?? 0);
      if (this.netTeamB.value === this.netTeamA?.value && this.netTeamA) {
        this.netTeamB.value = String((Number(this.netTeamA.value) + 1) % TEAM_PRESETS.length);
      }
    }
    if (this.netVenue) {
      this.netVenue.innerHTML = VENUES.map((v) => `<option value="${v.id}">${v.full}</option>`).join('');
      this.netVenue.value = this.game.venue || VENUES[0].id;
    }
    if (this.netWeather) this.netWeather.value = this.game.weatherMode || 'noche';
    if (this.netDuration) this.netDuration.value = String(this.game.matchDuration || 180);
  }

  getNetConfig() {
    return {
      teamA: parseInt(this.netTeamA?.value ?? this.game.sideTeamIds[0], 10),
      teamB: parseInt(this.netTeamB?.value ?? this.game.sideTeamIds[1], 10),
      venue: this.netVenue?.value || this.game.venue,
      weather: this.netWeather?.value || this.game.weatherMode,
      duration: parseInt(this.netDuration?.value || this.game.matchDuration, 10),
    };
  }

  updateChallenge(ch) {
    if (!this.challengeEl) return;
    if (!ch || this.game.gameMode !== 'practice') {
      this.challengeEl.classList.add('hidden');
      return;
    }
    this.challengeEl.classList.remove('hidden');
    if (this.chTitle) this.chTitle.textContent = ch.title;
    if (this.chDesc) this.chDesc.textContent = ch.desc;
  }

  renderTeamEditorControls() {
    if (this.teamColorSwatches) {
      this.teamColorSwatches.innerHTML = TEAM_QUICK_COLORS.map((c) =>
        `<button type="button" class="te-swatch" data-color="${c}" style="--sw:${c}" title="${c.toUpperCase()}" aria-label="Color principal ${c}"></button>`).join('');
      this.teamColorSwatches.addEventListener('click', (e) => {
        const b = e.target.closest('.te-swatch');
        if (!b || !this.editTeamColor) return;
        this.editTeamColor.value = b.dataset.color;
        this.markTeamEditorDirty();
        this.game.audio.ui();
      });
    }
    if (this.teamAccentSwatches) {
      this.teamAccentSwatches.innerHTML = TEAM_ACCENT_COLORS.map((c) =>
        `<button type="button" class="te-swatch" data-color="${c}" style="--sw:${c}" title="${c.toUpperCase()}" aria-label="Color de acento ${c}"></button>`).join('');
      this.teamAccentSwatches.addEventListener('click', (e) => {
        const b = e.target.closest('.te-swatch');
        if (!b || !this.editTeamAccent) return;
        this.editTeamAccent.value = b.dataset.color;
        this.markTeamEditorDirty();
        this.game.audio.ui();
      });
    }
    if (this.teamCrestGrid) {
      this.teamCrestGrid.innerHTML = TEAM_CREST_OPTIONS.map((o) =>
        `<button type="button" class="te-crest-btn" data-crest="${o.value}" title="${o.label}"><span class="te-crest-icon"></span><small>${o.label}</small></button>`).join('');
      this.teamCrestGrid.addEventListener('click', (e) => {
        const b = e.target.closest('.te-crest-btn');
        if (!b || !this.editTeamCrest) return;
        this.editTeamCrest.value = b.dataset.crest;
        this.markTeamEditorDirty();
        this.game.audio.ui();
      });
    }
  }

  setTeamEditorStatus(text, ok = false) {
    if (!this.teamEditorStatus) return;
    this.teamEditorStatus.textContent = text;
    this.teamEditorStatus.classList.toggle('ok', !!ok);
  }

  markTeamEditorDirty() {
    this.updateTeamEditorPreview();
    if (this.teamEditorOpen) this.setTeamEditorStatus('CAMBIOS SIN APLICAR · TOCÁ APLICAR PARA GUARDAR');
  }

  _bindTeamEditor() {
    if (this.teamEditorBtn) this.teamEditorBtn.addEventListener('click', () => this.openTeamEditor(this.navSide || 0));
    if (this.teamEditorClose) this.teamEditorClose.addEventListener('click', () => this.closeTeamEditor());
    if (this.teamEditorDone) this.teamEditorDone.addEventListener('click', () => this.closeTeamEditor());
    if (this.teamEditorModal) this.teamEditorModal.addEventListener('click', (e) => { if (e.target === this.teamEditorModal) this.closeTeamEditor(); });
    if (this.teamEditorTabs) {
      this.teamEditorTabs.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        this.loadTeamEditorFields(parseInt(b.dataset.side, 10));
      }));
    }
    const onField = () => this.markTeamEditorDirty();
    [this.editTeamName, this.editTeamShort, this.editTeamColor, this.editTeamAccent, this.editTeamCrest].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', onField);
      el.addEventListener('change', onField);
    });
    this.renderTeamEditorControls();
    if (this.teamEditorApply) this.teamEditorApply.addEventListener('click', () => this.applyTeamEditor());
    if (this.teamEditorReset) this.teamEditorReset.addEventListener('click', () => {
      this.game.resetCustomTeam(this.teamEditorSide);
      this.loadTeamEditorFields(this.teamEditorSide);
      this.toast(`EQUIPO ${this.teamEditorSide === 0 ? 'A' : 'B'} RESTABLECIDO`);
      this.game.audio.ui();
    });
  }

  openTeamEditor(side = 0) {
    if (!this.teamEditorModal) return;
    this.teamEditorOpen = true;
    this.teamEditorModal.classList.remove('hidden');
    this.loadTeamEditorFields(side);
    this.game.audio.ui();
  }

  closeTeamEditor() {
    if (!this.teamEditorOpen) return;
    this.teamEditorOpen = false;
    if (this.teamEditorModal) this.teamEditorModal.classList.add('hidden');
    this.game.audio.ui();
  }

  loadTeamEditorFields(side) {
    this.teamEditorSide = side === 1 ? 1 : 0;
    if (this.teamEditorTabs) {
      this.teamEditorTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', Number(b.dataset.side) === this.teamEditorSide));
    }
    const team = TEAMS[this.teamEditorSide];
    const custom = this.game.customTeams?.[this.teamEditorSide];
    if (this.editTeamName) this.editTeamName.value = team.name;
    if (this.editTeamShort) this.editTeamShort.value = team.short;
    if (this.editTeamColor) this.editTeamColor.value = /^#[0-9a-f]{6}$/i.test(team.css) ? team.css : '#ff4b42';
    if (this.editTeamAccent) this.editTeamAccent.value = '#' + (team.accent >>> 0).toString(16).padStart(6, '0');
    if (this.editTeamCrest) this.editTeamCrest.value = custom?.crest || team.crest || 'auto';
    this.updateTeamEditorPreview();
    this.setTeamEditorStatus(`EQUIPO ${this.teamEditorSide === 0 ? 'A' : 'B'} · ELEGÍ COLORES Y ESCUDO`);
  }

  teamEditorData() {
    return {
      name: this.editTeamName?.value || '',
      short: this.editTeamShort?.value || '',
      color: this.editTeamColor?.value || '#ff4b42',
      accent: this.editTeamAccent?.value || '#ffd23f',
      crest: this.editTeamCrest?.value || 'auto',
    };
  }

  updateTeamEditorPreview() {
    if (!this.teamEditorPreview) return;
    const d = this.teamEditorData();
    const color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#ff4b42';
    const accent = /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent : '#ffd23f';
    const crest = d.crest || 'auto';
    const accentNum = parseInt(accent.slice(1), 16);
    const previewTeam = { name: d.name || 'EQUIPO', short: d.short || d.name || 'EQUIPO', css: color, accent: accentNum, crest };
    if (this.teamEditorModal) this.teamEditorModal.style.setProperty('--edit-color', color);
    const sideLabel = this.teamEditorSide === 1 ? 'EQUIPO B' : 'EQUIPO A';
    this.teamEditorPreview.innerHTML = `
      <span class="te-preview-tag">${sideLabel} · VISTA PREVIA</span>
      <span class="te-preview-crest">${this.teamCrest(previewTeam, 90)}</span>
      <div class="preview-name" style="color:${color}">${d.name || 'EQUIPO'}</div>
      <span class="te-preview-short" style="background:${color}">${d.short || d.name || 'EQUIPO'}</span>
      <span class="te-preview-colors"><span style="background:${color}"></span><span style="background:${accent}"></span></span>`;
    this.teamColorSwatches?.querySelectorAll('.te-swatch').forEach((b) => {
      b.classList.toggle('active', String(b.dataset.color).toLowerCase() === color.toLowerCase());
    });
    this.teamAccentSwatches?.querySelectorAll('.te-swatch').forEach((b) => {
      b.classList.toggle('active', String(b.dataset.color).toLowerCase() === accent.toLowerCase());
    });
    this.teamCrestGrid?.querySelectorAll('.te-crest-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.crest === crest);
      const icon = b.querySelector('.te-crest-icon');
      if (icon) icon.innerHTML = this.teamCrest({ name: '', short: 'T', css: color, accent: accentNum, crest: b.dataset.crest }, 22);
    });
  }

  applyTeamEditor() {
    const d = this.teamEditorData();
    if (!d.name.trim()) { this.toast('PONELE UN NOMBRE AL EQUIPO'); return; }
    this.game.setCustomTeam(this.teamEditorSide, d);
    this.toast(`EQUIPO ${this.teamEditorSide === 0 ? 'A' : 'B'} ACTUALIZADO`);
    this.setTeamEditorStatus('CAMBIOS APLICADOS ✓', true);
    this.game.audio.ui();
  }

  shareLastReplay() {
    const rep = this.game.lastReplay;
    if (!rep || !rep.blob) { this.toast('TODAVÍA NO HAY REPETICIÓN GRABADA'); return; }
    const filename = rep.filename || 'tolo-gol.webm';
    const bridge = window.AndroidMedia;
    if (bridge && bridge.shareReplay) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const b64 = String(reader.result || '').split(',')[1] || '';
          bridge.shareReplay(b64, filename);
          this.toast('ABRIENDO COMPARTIR...');
        } catch (e) { this.toast('NO SE PUDO COMPARTIR'); }
      };
      reader.readAsDataURL(rep.blob);
      return;
    }
    try {
      const file = new File([rep.blob], filename, { type: rep.blob.type || 'video/webm' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'TOLO CALLEJERO 3D', text: '¡Gol callejero!' })
          .then(() => this.toast('REPETICIÓN COMPARTIDA'))
          .catch(() => {});
        return;
      }
    } catch (e) { /* seguimos con descarga */ }
    const a = document.createElement('a');
    a.href = rep.url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    this.toast(`REPETICIÓN DESCARGADA: ${filename}`);
  }

  onReplayReady() {
    if (this.shareReplayBtn) this.shareReplayBtn.disabled = false;
    if (this.shareReplayEndBtn) this.shareReplayEndBtn.disabled = false;
    this.toast('REPETICIÓN LISTA · COMPARTIR GOL');
  }

  onNetConnected() {
    if (!this.game.net) return;
    const host = this.game.net.role === 'host';
    if (this.netStartBtn) this.netStartBtn.disabled = !host || !this.game.net.connected;
    this.setNetStatus(host ? 'RIVAL CONECTADO · LISTO PARA INICIAR' : 'CONECTADO · ESPERANDO AL HOST...');
  }

  refreshNetBtList() {
    if (!this.netBtList) return;
    const list = this.game.net?.listBt?.() || [];
    if (!list.length) {
      this.netBtList.innerHTML = `<div class="net-help">${this.game.net?.isAndroid?.() ? 'No hay dispositivos Bluetooth emparejados. Emparejalos en Ajustes de Android.' : 'Bluetooth nativo disponible en el APK de Android.'}</div>`;
      return;
    }
    this.netBtList.innerHTML = list.map((d) => `<button type="button" class="net-bt-item" data-address="${d.address}">${d.name} · ${d.address}</button>`).join('');
    this.netBtList.querySelectorAll('.net-bt-item').forEach((b) => {
      b.addEventListener('click', () => {
        if (this.game.net) this.game.net.joinBt(b.dataset.address);
      });
    });
  }

  handleTeamsKey(e) {
    if (!this.teamsOpen) return;
    if (this.teamsStep === 2) {
      if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.showTeamsStep(1);
      } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeTeams();
      }
      return;
    }
    let handled = true;
    switch (e.code) {
      case 'ArrowLeft': case 'KeyA': this.navMove(-1, 0); break;
      case 'ArrowRight': case 'KeyD': this.navMove(1, 0); break;
      case 'ArrowUp': case 'KeyW': this.navMove(0, -1); break;
      case 'ArrowDown': case 'KeyS': this.navMove(0, 1); break;
      case 'Enter': case 'NumpadEnter': case 'Space': this.navSelect(); break;
      case 'Escape': case 'Backspace': this.closeTeams(); break;
      default: handled = false;
    }
    if (handled) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }

  navMove(dx, dy) {
    if (!this.teamsOpen) return;
    if (dx) this.navTeam = (this.navTeam + dx + TEAM_PRESETS.length) % TEAM_PRESETS.length;
    if (dy) {
      this.navSide = (this.navSide + dy + 2) % 2;
      this.navTeam = this.game.sideTeamIds[this.navSide] || 0;
    }
    this.renderTeamBoard();
    this.game.audio.ui();
  }

  navSelect() {
    if (!this.teamsOpen) return;
    this.game.setSideTeam(this.navSide, this.navTeam);
    this.renderTeamBoard();
  }

  _findPadSlot() {
    const slots = this.game.input.slots;
    if (!slots) return -1;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (s && s.type === 'pad') return i;
    }
    return -1;
  }

  _pollMenuNav(dt) {
    if (this.settingsOpen) { this._pollSettingsGamepad(dt); return; }
    if (this.remapOpen || this.netOpen || this.helpOpen) return;
    if (this.game.state !== 'menu') return;
    const input = this.game.input;
    const slot = this._findPadSlot();
    if (slot < 0) return;
    const it = input.get(slot);
    if (!this.teamsOpen) {
      if (it.longPressed) this.openTeams();
      return;
    }
    if (it.crossPressed) {
      if (this.teamsStep === 2) this.showTeamsStep(1);
      else this.closeTeams();
      return;
    }
    if (it.shortPressed) this.navSelect();
    const dev = input.slots[slot];
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[dev.pad];
    if (!pad) return;
    let x = Math.abs(pad.axes[0] || 0) > 0.55 ? Math.sign(pad.axes[0]) : 0;
    let y = Math.abs(pad.axes[1] || 0) > 0.55 ? Math.sign(pad.axes[1]) : 0;
    if (pad.buttons && pad.buttons[14] && pad.buttons[14].pressed) x = -1;
    if (pad.buttons && pad.buttons[15] && pad.buttons[15].pressed) x = 1;
    if (pad.buttons && pad.buttons[12] && pad.buttons[12].pressed) y = -1;
    if (pad.buttons && pad.buttons[13] && pad.buttons[13].pressed) y = 1;
    this._navTimer = Math.max(0, this._navTimer - dt);
    if (x || y) {
      if (this._navTimer <= 0 || x !== this._navLastX || y !== this._navLastY) {
        this.navMove(x, y);
        this._navTimer = 0.22;
      }
      this._navLastX = x;
      this._navLastY = y;
    } else {
      this._navLastX = 0;
      this._navLastY = 0;
      this._navTimer = 0;
    }
  }

  _pollSettingsGamepad(dt) {
    const input = this.game.input;
    const slot = this._findPadSlot();
    if (slot < 0) return;
    const it = input.get(slot);
    if (it.crossPressed) { this.closeSettings(); return; }
    if (it.shortPressed) { this._activateFocusedSetting(); return; }
    const nav = this._settingsNavables();
    if (!nav.length) return;
    const active = nav[Math.max(0, Math.min(nav.length - 1, this.settingsFocus))];
    const isRange = active && active.tagName === 'INPUT' && active.type === 'range';
    const isSelect = active && active.tagName === 'SELECT';
    const x = Math.abs(it.mx) > 0.55 ? Math.sign(it.mx) : 0;
    const y = Math.abs(it.mz) > 0.55 ? Math.sign(it.mz) : 0;
    this._navTimer = Math.max(0, this._navTimer - dt);
    if (x || y) {
      if (this._navTimer <= 0 || x !== this._navLastX || y !== this._navLastY) {
        if (isRange && x) this._adjustFocusedSetting(x * 5);
        else if (isSelect && x) this._adjustFocusedSetting(x);
        else if (y || x) this._focusSettings(this.settingsFocus + (y || x));
        this._navTimer = 0.2;
        this.game.audio.ui();
      }
      this._navLastX = x;
      this._navLastY = y;
    } else {
      this._navLastX = 0;
      this._navLastY = 0;
      this._navTimer = 0;
    }
  }

  setTeamNames() {
    if (this.sbNameA) this.sbNameA.textContent = TEAMS[0].name;
    if (this.sbNameB) this.sbNameB.textContent = TEAMS[1].name;
    if (this.sbTeamA) this.sbTeamA.style.setProperty('--team-color', TEAMS[0].css);
    if (this.sbTeamB) this.sbTeamB.style.setProperty('--team-color', TEAMS[1].css);
    if (this.sbCrestA) this.sbCrestA.innerHTML = this.teamCrest(TEAMS[0], 28);
    if (this.sbCrestB) this.sbCrestB.innerHTML = this.teamCrest(TEAMS[1], 28);
  }

  refreshSettings() {
    const duration = this.game.matchDuration;
    const difficulty = this.game.difficulty;
    const weather = this.game.weatherMode;
    const mode = this.game.gameMode;
    const venue = this.game.venue;
    document.querySelectorAll('[data-setting="duration"]').forEach((btn) => {
      btn.classList.toggle('active', parseInt(btn.dataset.value, 10) === duration);
    });
    document.querySelectorAll('[data-setting="difficulty"]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === difficulty);
    });
    document.querySelectorAll('[data-setting="weather"]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === weather);
    });
    document.querySelectorAll('[data-setting="mode"]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === mode);
    });
    document.querySelectorAll('[data-setting="venue"]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === venue);
    });
    if (this.game.venueInfo) this.setVenueName(this.game.venueInfo());
  }

  setVenueName(venue) {
    if (!venue) return;
    if (this.venueTag) this.venueTag.textContent = `ESTADIO: ${venue.full}`;
  }

  refreshCup() {
    if (!this.cupInfo) return;
    const g = this.game;
    if (g.gameMode !== 'copa') {
      this.cupInfo.classList.add('hidden');
      this.cupInfo.innerHTML = '';
      return;
    }
    this.cupInfo.classList.remove('hidden');
    const t = g.tournament;
    if (!t) {
      this.cupInfo.innerHTML = '<div class="cup-title">COPA DEL BARRIO</div><div class="cup-line">8 EQUIPOS · CUARTOS, SEMIFINAL Y FINAL · ENTRÁ PARA SORTEAR EL CUADRO</div>';
      return;
    }
    const human = TEAM_PRESETS[t.humanPreset];
    const opp = TEAM_PRESETS[g.cupOpponent()];
    const stageLabel = { quarter: 'CUARTOS DE FINAL', semi: 'SEMIFINAL', final: 'FINAL' }[t.stage] || 'CUARTOS DE FINAL';
    if (t.done) {
      let line;
      if (t.result === 'champion') line = '¡CAMPEÓN DE LA COPA DEL BARRIO!';
      else if (t.result === 'runnerup') line = `SUBCAMPEÓN · LA COPA SE LA LLEVÓ ${TEAM_PRESETS[t.finalOpp].short}`;
      else {
        const lastStage = t.lastMatch?.stage || 'quarter';
        const label = lastStage === 'quarter' ? 'CUARTOS DE FINAL' : 'SEMIFINAL';
        line = `ELIMINADO EN ${label} · PASÓ ${TEAM_PRESETS[g.cupOpponent()].short}`;
      }
      this.cupInfo.innerHTML = `<div class="cup-title">COPA DEL BARRIO · ${human.short}</div><div class="cup-line">${line}</div><small>JUGÁ OTRA COPA PARA REVANCHA</small>`;
      return;
    }
    let extra;
    if (t.stage === 'quarter') extra = `8 EQUIPOS · SI GANÁS VAS A SEMIFINALES`;
    else if (t.stage === 'semi') extra = `SI GANÁS VAS A LA FINAL · RIVAL: ${TEAM_PRESETS[t.finalOpp].short}`;
    else extra = `TU EQUIPO ${human.short} VS ${opp.short} · A TODO O NADA`;
    this.cupInfo.innerHTML = `<div class="cup-title">COPA DEL BARRIO · ${stageLabel}</div><div class="cup-line"><b style="color:${human.css}">${human.short}</b> VS <b style="color:${opp.css}">${opp.short}</b></div><small>${extra}</small>`;
  }

  showMenu() {
    this.closeAchievements();
    this.hidePowerMeters();
    this.refreshRecords();
    this.applyVisualSettings();
    this.refreshSettings();
    this.refreshSettingsPanel();
    this.refreshTeamSelects();
    this.setTeamNames();
    this.menu.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.end.classList.add('hidden');
    this.goalOverlay.classList.add('hidden');
    this.replayTag.classList.add('hidden');
    this.countdown.classList.add('hidden');
    this.updatePenalty(null);
    this.banner.classList.add('hidden');
    this.bannerTimer = 0;
    this.toastEl.classList.add('hidden');
    this.toastTimer = 0;
    if (this.subtitleEl) this.subtitleEl.classList.add('hidden');
    if (this.endSummary) this.endSummary.classList.add('hidden');
    if (this.quickChat) this.quickChat.classList.add('hidden');
    this.updateTutorial(null);
    this.renderLobby(this.game.lobbyInfo());
    this.setMuted(this.game.audio.muted);
    this.setCameraMode(this.game.rig.mode);
  }

  hideMenu() {
    this.closeTeams();
    this.closeSettings();
    this.closeHelp();
    this.menu.classList.add('hidden');
    if (this.toastEl) this.toastEl.classList.add('hidden');
    this.toastTimer = 0;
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
            <div class="slot free" data-slot="${i}">
              <div class="slot-num">P1</div>
              <div class="slot-main">
                <div class="slot-title">TÁCTIL</div>
                <div class="slot-sub">Tocá acá o pulsá JUGAR para entrar</div>
              </div>
              <div class="slot-key">▶</div>
            </div>`;
        }
        if (this.touchDevice) {
          return `
            <div class="slot free" data-slot="${i}">
              <div class="slot-num">P${i + 1}</div>
              <div class="slot-main">
                <div class="slot-title">LIBRE</div>
                <div class="slot-sub">Mando Xbox opcional para sumar</div>
              </div>
              <div class="slot-key">PAD</div>
            </div>`;
        }
        return `
          <div class="slot free" data-slot="${i}">
            <div class="slot-num">P${i + 1}</div>
            <div class="slot-main">
              <div class="slot-title">LIBRE</div>
              <div class="slot-sub">Pulsá ${km.shootLabel} (tiro) o hacé clic acá</div>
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
    this.startBtn.textContent = total === 0 ? (this.touchDevice ? 'JUGAR' : 'JUGAR 1 JUGADOR') : 'JUGAR';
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
      this.startBtn.textContent = this.game.input.joinedCount ? 'JUGAR' : (this.touchDevice ? 'JUGAR' : 'JUGAR 1 JUGADOR');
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
        </div>
        <div class="ability-row">
          <span class="ab ab-dash" title="LT con pelota: amague rápido. Defendiendo: cambia de jugador.">LT AMAGUE</span>
          <span class="ab ab-fart" title="${this.touchDevice ? 'Botón PEDO en pantalla: tocá para echarlo.' : 'Mantené LT + RT para cargar el pedo.'}">${this.touchDevice ? 'PEDO' : 'LT+RT PEDO'}</span>
        </div>
        <div class="card-tip"></div>`;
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
        vis: null,
        pctKey: -1,
        colKey: -1,
        wordKey: -1,
      });
      this.cards.push({
        div, player: p,
        hp: div.querySelector('.hpbar i'),
        hpnum: div.querySelector('.hpnum'),
        item: div.querySelector('.item-slot'),
        stam: div.querySelector('.stam i'),
        dash: div.querySelector('.ab-dash'),
        fart: div.querySelector('.ab-fart'),
        tip: div.querySelector('.card-tip'),
        lastDashTxt: null,
        lastDashCls: null,
        lastDashLeft: -1,
        lastDashNoAir: false,
        lastFartTxt: null,
        lastFartCls: null,
        lastFartLeft: -1,
        lastFartPct: -1,
        lastItemType: undefined,
        lastItemUses: -1,
        lastItem: null,
        lastHp: -1,
        lastStam: -1,
        lastDead: null,
        lastTip: null,
        lastTipWarn: null,
      });
    }
  }

  drawRadar(game) {
    const ctx = this.radarCtx;
    if (!ctx) return;
    const w = this.radar.width;
    const h = this.radar.height;
    const pad = 8;
    const bboxW = w - pad * 2, bboxH = h - pad * 2;
    const kx = bboxW / (COURT.halfL * 2);
    const ky = bboxH / (COURT.halfW * 2);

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
    const players = game.players;
    for (let pi = 0; pi < players.length; pi++) {
      const p = players[pi];
      const x = pad + (p.pos.x + COURT.halfL) * kx;
      const y = pad + (p.pos.z + COURT.halfW) * ky;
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
      const sx = pad + (s.pos.x + COURT.halfL) * kx;
      const sy = pad + (s.pos.z + COURT.halfW) * ky;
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

    // el perro Trosky
    if (game.dog && game.dog.active) {
      const dx = pad + (game.dog.x + COURT.halfL) * kx;
      const dy = pad + (game.dog.z + COURT.halfW) * ky;
      ctx.globalAlpha = game.dog.dead ? 0.35 : 1;
      ctx.fillStyle = '#d9a26a';
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // pelota
    const bx = pad + (game.ball.pos.x + COURT.halfL) * kx;
    const by = pad + (game.ball.pos.z + COURT.halfW) * ky;
    ctx.fillStyle = '#fff6cf';
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  _tipFor(p, game, out) {
    if (!out) out = {};
    if (p.dead) {
      if (game.gameMode === 'practice') {
        const left = Math.max(0, Math.ceil(2.2 - (p._reviveT || 0)));
        out.text = `CHUMADO · VOLVÉS EN ${left}s`; out.warn = true; return out;
      }
      if (game.nurses?.some((n) => n.target === p)) {
        out.text = 'ENFERMERA EN CAMINO...'; out.warn = false; return out;
      }
      const left = Math.max(0, Math.ceil(p.reviveIn ?? 60));
      out.text = `CHUMADO · ENFERMERA EN ${left}s`; out.warn = true; return out;
    }
    if (p.stunTimer > 0) { out.text = 'ATURDIDO...'; out.warn = true; return out; }
    if (p.fartCharge > 0.02) {
      const pct = Math.min(99, Math.round((p.fartCharge / 0.85) * 100));
      out.text = `CARGANDO PEDO · ${pct}%`; out.warn = false; return out;
    }
    if (p.fartCd > 0 && p.humanSlot >= 0) {
      const it = game.input.get(p.humanSlot);
      if (this.touchDevice || (it.switchHeld && it.sprint)) {
        out.text = `PEDO EN RECARGA · ${Math.ceil(p.fartCd)}s`; out.warn = true; return out;
      }
    }
    if (p.charging) {
      const word = p.charge > 0.9 ? 'BOMBAZO' : p.charge > 0.62 ? 'DURO' : p.charge > 0.3 ? 'MEDIO' : 'SUAVE';
      out.text = `SOLTÁ X · ${word}`; out.warn = p.charge > 0.9; return out;
    }
    if (p.crossMode === 'item') { out.text = 'SOLTÁ B · GOLPE FUERTE'; out.warn = true; return out; }
    if (p.crossMode === 'tackle') { out.text = 'SOLTÁ B · PLANCHA'; out.warn = true; return out; }
    if (p.staminaBlocked) { out.text = 'SIN AIRE · RECUPERÁ'; out.warn = true; return out; }
    const hasBall = game.possessionOwner === p || game.ballNear(p, 1.9);
    if (p.item && p.itemCooldown <= 0 && !hasBall) {
      const def = ITEMS[p.item];
      const uses = p.itemUses > 1 ? ` x${p.itemUses}` : '';
      out.text = `B USAR ${def._upper || (def._upper = def.name.toUpperCase())}${uses}`; out.warn = false; return out;
    }
    if (hasBall) {
      if (p.isGK) {
        out.text = this.touchDevice ? 'A PASAR · Y LARGO' : 'A PASAR · Y LARGO · X DESPEJAR'; out.warn = false; return out;
      }
      if (p.oneTwo && p.oneTwo.timer > 0) {
        out.text = this.touchDevice ? 'PARED · A DEVOLVER · X TIRAR' : 'PARED · A DEVOLVER · X TIRAR · B CENTRO'; out.warn = false; return out;
      }
      out.text = this.touchDevice ? 'X TIRAR · A PASAR · B CENTRO' : 'X TIRAR · A PASAR · Y LARGO · B CENTRO'; out.warn = false; return out;
    }
    if (p.paredTimer > 0.05) { out.text = '¡PARED! CORRÉ AL ATAQUE'; out.warn = false; return out; }
    const swTarget = game.findSwitchTarget?.(p.humanSlot);
    const swTxt = swTarget ? `LT → ${swTarget.cfg.name}` : 'LT CAMBIA';
    if (game.possessionTeam === p.teamId) {
      out.text = this.touchDevice ? `APOYÁ · ${swTxt}` : `APOYÁ · RT SPRINT · ${swTxt}`; out.warn = false; return out;
    }
    out.text = `B PLANCHA · X CUBRIRTE · ${swTxt}`; out.warn = false; return out;
  }

  frame(game, throttleUi = false) {
    let touchSlot = !!game.input?.touchDevice;
    if (!touchSlot && game.input?.slots) {
      for (let i = 0; i < game.input.slots.length; i++) {
        const sl = game.input.slots[i];
        if (sl && sl.type === 'touch') { touchSlot = true; break; }
      }
    }
    const radarEvery = touchSlot ? 0.12 : 0.07;
    if (this._radarAt < 0 || game.time < this._radarAt || game.time - this._radarAt > radarEvery) {
      this._radarAt = game.time;
      this.drawRadar(game);
    }
    // El resto del HUD (tarjetas, reloj, marcador, power meters, momentum)
    // se refresca a 20 Hz; el radar va a ~14 Hz y lo tactil/immediate se mantiene.
    const uiNow = game.time;
    const lastUi = this._lastUiFrameAt ?? -999;
    if (throttleUi && uiNow > lastUi && uiNow - lastUi < 0.05) return;
    this._lastUiFrameAt = uiNow;
    let anyPower = false;
    const cards = this.cards;
    for (let ci = 0; ci < cards.length; ci++) {
      const c = cards[ci];
      const p = c.player;
      const meter = this.powerRows.get(p.humanSlot);
      if (!meter) continue;
      const charging = !p.dead && p.charging && p.charge > 0.01;
      if (meter.vis !== charging) {
        meter.vis = charging;
        meter.row.classList.toggle('hidden', !charging);
      }
      if (charging) {
        anyPower = true;
        const v = clamp(p.charge, 0, 1);
        const pctKey = Math.round(v * 1000);
        if (meter.pctKey !== pctKey) {
          meter.pctKey = pctKey;
          meter.bar.style.width = `${v * 100}%`;
        }
        const colKey = v > 0.9 ? 2 : v > 0.62 ? 1 : 0;
        if (meter.colKey !== colKey) {
          meter.colKey = colKey;
          meter.bar.style.background = colKey === 2 ? '#ff3b3b' : colKey === 1 ? '#ffd23f' : '#7dff6a';
        }
        const wordKey = v > 0.9 ? 3 : v > 0.62 ? 2 : v > 0.3 ? 1 : 0;
        if (meter.wordKey !== wordKey) {
          meter.wordKey = wordKey;
          meter.word.textContent = wordKey === 3 ? 'BOMBAZO' : wordKey === 2 ? 'DURO' : wordKey === 1 ? 'MEDIO' : 'SUAVE';
        }
      }
    }
    const pmHidden = !anyPower;
    if (pmHidden !== this._lastPowerHidden) {
      this.powerMeters.classList.toggle('hidden', pmHidden);
      this._lastPowerHidden = pmHidden;
    }

    this.refreshMomentum();
    if (game.score[0] !== this._lastScoreA || game.score[1] !== this._lastScoreB) {
      this._lastScoreA = game.score[0];
      this._lastScoreB = game.score[1];
      this.scoreA.textContent = game.score[0];
      this.scoreB.textContent = game.score[1];
    }
    const practice = game.gameMode === 'practice';
    const penaltyMode = game.gameMode === 'penales';
    const specialClock = practice || penaltyMode;
    const clockMode = practice ? 'P' : penaltyMode ? 'N' : 'T';
    const clockSec = specialClock ? -1 : Math.ceil(game.matchTime);
    if (clockMode !== this._lastClockMode || clockSec !== this._lastClockSec) {
      this._lastClockMode = clockMode;
      this._lastClockSec = clockSec;
      const timeStr = practice ? 'PRÁCTICA' : penaltyMode ? 'PENALES' : formatTime(game.matchTime);
      this.clock.textContent = timeStr;
      this.clock.classList.toggle('practice', specialClock);
    }
    if (game.sudden !== this._lastSudden || game.gameMode !== this._lastMode) {
      this.rulesTag.textContent = penaltyMode ? 'TANDA DE PENALES' : game.sudden ? 'MUERTE SÚBITA' : RULES_TEXT;
      this.rulesTag.classList.toggle('sudden', !!game.sudden && !penaltyMode);
      this._lastSudden = game.sudden;
      this._lastMode = game.gameMode;
    }
    if (this.clock) {
      const lowTime = !specialClock && (game.state === 'play' || game.state === 'countdown') && !game.sudden && game.matchTime <= 15;
      if (this._lastClockLow !== lowTime) { this._lastClockLow = lowTime; this.clock.classList.toggle('clock-low', lowTime); }
    }

    for (let ci = 0; ci < cards.length; ci++) {
      const c = cards[ci];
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
      // Comparación por primitivos: evita template strings en cada tick del HUD.
      if (p.item !== c.lastItemType || p.itemUses !== c.lastItemUses) {
        c.lastItemType = p.item;
        c.lastItemUses = p.itemUses;
        if (p.item) {
          const def = ITEMS[p.item];
          c.item.classList.remove('none');
          c.item.style.borderColor = def.color + '88';
          c.item.title = def.desc;
          const dmg = def.damage > 0 ? `<span class="item-dmg">${def.damage} DAÑO</span>` : '';
          c.item.innerHTML = `${itemIcon(p.item, 18)}<b>x${p.itemUses}</b>${dmg}`;
        } else {
          c.item.classList.add('none');
          c.item.style.borderColor = '';
          c.item.textContent = p.dead ? 'CHUMADO' : 'SIN OBJETO';
        }
      }
      const stam = Math.round(p.stamina);
      if (Math.abs(stam - c.lastStam) > 2) {
        c.stam.style.width = `${stam}%`;
        c.stam.style.background = stam < 25 ? '#ff8a3d' : '#38e8ff';
        c.lastStam = stam;
      }
      const dashLeft = p.dashCd > 0.05 ? Math.ceil(p.dashCd) : 0;
      const noAir = !dashLeft && p.stamina <= 12;
      const dashCls = dashLeft > 0 ? 'cd' : (noAir ? 'warn' : '');
      if (dashLeft !== c.lastDashLeft || noAir !== c.lastDashNoAir || dashCls !== c.lastDashCls) {
        c.lastDashLeft = dashLeft;
        c.lastDashNoAir = noAir;
        c.lastDashCls = dashCls;
        const dashTxt = dashLeft > 0 ? `AMAGUE ${dashLeft}s` : (noAir ? 'AMAGUE SIN AIRE' : 'LT AMAGUE');
        if (c.dash) {
          c.dash.textContent = dashTxt;
          c.dash.classList.toggle('cd', dashCls === 'cd');
          c.dash.classList.toggle('warn', dashCls === 'warn');
        }
      }
      const fartLeft = p.fartCd > 0.05 ? Math.ceil(p.fartCd) : 0;
      let fartCls;
      let fartPct = -1;
      if (fartLeft > 0) {
        fartCls = 'cd';
      } else if (p.fartCharge > 0.02) {
        fartPct = Math.min(99, Math.round((p.fartCharge / 0.85) * 100));
        fartCls = 'active';
      } else {
        fartCls = '';
      }
      if (fartLeft !== c.lastFartLeft || fartPct !== c.lastFartPct || fartCls !== c.lastFartCls) {
        c.lastFartLeft = fartLeft;
        c.lastFartPct = fartPct;
        c.lastFartCls = fartCls;
        let fartTxt;
        if (fartLeft > 0) fartTxt = `PEDO ${fartLeft}s`;
        else if (fartPct >= 0) fartTxt = `PEDO ${fartPct}%`;
        else fartTxt = this.touchDevice ? 'PEDO' : 'LT+RT PEDO';
        if (c.fart) {
          c.fart.textContent = fartTxt;
          c.fart.classList.toggle('cd', fartCls === 'cd');
          c.fart.classList.toggle('active', fartCls === 'active');
        }
      }
    }

    // ayuda contextual por jugador: se recalcula a 10 Hz (evita strings y
    // busquedas de jugador en cada frame; sólo escribe el DOM si cambia).
    const tipNow = game.time;
    if (tipNow - (this._lastTipFrameAt ?? -999) >= 0.1 || tipNow < (this._lastTipFrameAt ?? -999)) {
      this._lastTipFrameAt = tipNow;
      for (let ci = 0; ci < cards.length; ci++) {
        const c = cards[ci];
        const tipData = c.tipData || (c.tipData = { text: '', warn: false });
        const tip = this._tipFor(c.player, game, tipData);
        const warn = !!tip.warn;
        if (tip.text !== c.lastTip || warn !== c.lastTipWarn) {
          c.tip.textContent = tip.text;
          c.tip.classList.toggle('warn', warn);
          c.lastTip = tip.text;
          c.lastTipWarn = warn;
        }
      }
    }

    // barra de potencia del penal en curso
    if (this.ppPower && this.penaltyEl && !this.penaltyEl.classList.contains('hidden')) {
      const pn = game.state === 'penalties' ? game.penalty : null;
      const v = pn && pn.phase === 'ready' ? clamp(pn.charge || 0, 0, 1) : 0;
      const widthPct = Math.round(v * 100);
      if (widthPct !== this._lastPpPowerW) {
        this.ppPower.style.width = `${widthPct}%`;
        this.ppPower.style.background = v > 0.85 ? '#ff3b3b' : v > 0.55 ? '#ffd23f' : '#7dff6a';
        this._lastPpPowerW = widthPct;
      }
      const active = !!pn && v > 0.01;
      if (active !== this._lastPpActive) {
        this.ppPower.parentElement?.classList.toggle('active', active);
        this._lastPpActive = active;
      }
    }

    // panel de desafío en entrenamiento
    if (this.challengeEl) {
      const ch = game.challenge;
      const show = game.gameMode === 'practice' && !!ch && !this.hud.classList.contains('hidden') &&
        HUD_ACTIVE_STATES.has(game.state);
      if (this._lastChallengeShow !== show) {
        this._lastChallengeShow = show;
        this.challengeEl.classList.toggle('hidden', !show);
      }
      if (ch && show) {
        if (this.chTitle && this.chTitle.textContent !== ch.title) this.chTitle.textContent = ch.title;
        if (this.chDesc && this.chDesc.textContent !== ch.desc) this.chDesc.textContent = ch.desc;
        const timeKey = ch.done ? (ch.won ? 1 : 2) : Math.ceil(ch.timeLeft);
        if (this._chTimeKey !== timeKey) {
          this._chTimeKey = timeKey;
          if (this.chTime) this.chTime.textContent = ch.done ? (ch.won ? '✔ LISTO' : '✖ TIEMPO') : `${timeKey}s`;
        }
        const progKey = Math.round(clamp(ch.progress / Math.max(0.001, ch.target), 0, 1) * 100);
        if (this._chProgKey !== progKey || this._chProgNum !== ch.progress || this._chProgTarget !== ch.target) {
          this._chProgKey = progKey;
          this._chProgNum = ch.progress;
          this._chProgTarget = ch.target;
          const txt = `${ch.progress}/${ch.target}`;
          if (this.chProgress) this.chProgress.textContent = txt;
          if (this.chBar) this.chBar.style.width = `${progKey}%`;
        }
        if (this.chMedal) {
          const hint = { perro: 'GOLPEÁ A TROSKY', planchas: 'HACÉ PLANCHAS', goles: 'METÉ GOLES', dribles: 'SUPERÁ RIVALES', objetos: 'GOLPEÁ CON OBJETOS', bajas: 'DEJÁ CHUMADOS A 3', asistencias: 'DÁ ASISTENCIAS' }[ch.id] || 'EN JUEGO';
          const medalDone = !!ch.done;
          const medalWon = medalDone && !!ch.won;
          if (this._chMedalKey !== ch.id || this._chMedalDone !== ch.done || this._chMedalWon !== ch.won || this._chMedalName !== ch.medal || this._chMedalHint !== hint) {
            this._chMedalKey = ch.id;
            this._chMedalDone = ch.done;
            this._chMedalWon = ch.won;
            this._chMedalName = ch.medal;
            this._chMedalHint = hint;
            this.chMedal.textContent = medalDone ? (medalWon ? `MEDALLA ${ch.medal ? ch.medal.toUpperCase() : ''}` : 'FALLÓ') : hint;
          }
        }
        if (this.chNext) {
          const nextTxt = ch.done ? 'SIGUIENTE DESAFÍO ▶' : 'SALTAR DESAFÍO ▶';
          if (this._chNextTxt !== nextTxt) { this._chNextTxt = nextTxt; this.chNext.textContent = nextTxt; }
        }
      }
    }

    // charge visual en la tarjeta (solo escribe estilo cuando cambia)
    for (let ci = 0; ci < cards.length; ci++) {
      const c = cards[ci];
      const p = c.player;
      const charging = p.charging || (p.crossMode && p.actionCharge > 0.1);
      const glowKey = charging ? (p.crossMode ? 'o' : 'w') : '';
      if (glowKey !== c.lastGlowKey) {
        c.item.style.boxShadow = charging ? `0 0 12px ${p.crossMode ? '#ff8a3d' : '#ffffff'}88` : '';
        c.lastGlowKey = glowKey;
      }
      const opKey = p.itemCooldown > 0.15 ? '0.5' : '1';
      if (opKey !== c.lastItemOp) {
        c.item.style.opacity = opKey;
        c.lastItemOp = opKey;
      }
    }
  }

  refreshMomentum() {
    if (!this.momentumTag) return;
    const g = this.game;
    const live = LIVE_STATES.has(g.state);
    const momActive = g.momentumTeam >= 0 && g.momentumTimer > 0 && live;
    const counterActive = g.counterTeam >= 0 && g.counterTimer > 0 && live;
    if (!momActive && !counterActive) {
      if (!this.momentumTag.classList.contains('hidden')) {
        this.momentumTag.classList.add('hidden');
        this._lastMomMode = 0;
        this._lastMomTeam = -1;
      }
      return;
    }
    const mode = momActive ? 1 : 2;
    const teamId = momActive ? g.momentumTeam : g.counterTeam;
    const chain = momActive ? g.momentumChain : 0;
    const sec = Math.max(1, Math.ceil(momActive ? g.momentumTimer : g.counterTimer));
    if (mode === this._lastMomMode && teamId === this._lastMomTeam && chain === this._lastMomChain && sec === this._lastMomSec) return;
    this._lastMomMode = mode;
    this._lastMomTeam = teamId;
    this._lastMomChain = chain;
    this._lastMomSec = sec;
    const team = TEAMS[teamId];
    const text = momActive
      ? `${team.short} EN RACHA${chain > 1 ? ` x${chain}` : ''} · ${sec}s`
      : `${team.short} CONTRAGOLPE · ${sec}s`;
    this.momentumTag.textContent = text;
    this.momentumTag.classList.toggle('counter', !momActive);
    this.momentumTag.style.setProperty('--momentum-color', team.css);
    this.momentumTag.classList.remove('hidden');
  }

  // ---------------------------------------------------------
  showBanner(text, sub = '', tone = 'normal') {
    // Los carteles grandes vienen apagados por defecto: el comentarista narra
    // por voz. Se conserva el texto en el DOM y se pueden prender en Ajustes.
    this.bannerText.textContent = text;
    this.bannerSub.textContent = sub || '';
    const enabled = this.game.audioSettings?.bigBanners === true;
    if (!enabled) {
      this.banner.className = `banner ${tone} hidden`;
      this.bannerTimer = 0;
      return;
    }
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

  eventToast(text) {
    // Avisos cortos de juego (objetos, revivir, etc.). Apagados por defecto:
    // el comentarista ya lo narra por voz. Se prenden con CARTELES Y AVISOS.
    if (this.game.audioSettings?.bigBanners !== true) return;
    this.toast(text);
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
    // El gol se canta por voz; el cartel gigante solo aparece si se prende en Ajustes.
    if (this.game.audioSettings?.bigBanners !== true) {
      this.goalOverlay.classList.add('hidden');
      return;
    }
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
    if (this.shareReplayBtn) this.shareReplayBtn.disabled = !this.game.lastReplay?.blob;
    this.setMuted(this.game.audio.muted);
    this.setCameraMode(this.game.rig.mode);

    const game = this.game;
    if (this.pauseScore) this.pauseScore.textContent = `${game.score[0]} - ${game.score[1]}`;
    if (this.pauseClock) this.pauseClock.textContent = game.gameMode === 'practice' ? 'PRÁCTICA' : game.gameMode === 'penales' ? 'PENALES' : formatTime(game.matchTime);
    if (this.pauseNameA) this.pauseNameA.textContent = TEAMS[0].name;
    if (this.pauseNameB) this.pauseNameB.textContent = TEAMS[1].name;
    if (this.pauseSideA) this.pauseSideA.style.setProperty('--team-color', TEAMS[0].css);
    if (this.pauseSideB) this.pauseSideB.style.setProperty('--team-color', TEAMS[1].css);
    if (this.pauseCrestA) this.pauseCrestA.innerHTML = this.teamCrest(TEAMS[0], 26);
    if (this.pauseCrestB) this.pauseCrestB.innerHTML = this.teamCrest(TEAMS[1], 26);
    if (this.pauseMeta) {
      const modeLabel = game.gameMode === 'copa' ? 'COPA DEL BARRIO' : game.gameMode === 'practice' ? 'ENTRENAMIENTO' : game.gameMode === 'penales' ? 'TANDA DE PENALES' : 'AMISTOSO';
      this.pauseMeta.textContent = `${game.venueLabel()} · ${game.weatherLabel()} · ${modeLabel} · ${game.difficulty.toUpperCase()}`;
    }
    if (this.pauseStats) {
      const teamStats = [0, 1].map((t) => ({
        shots: game.players.filter((p) => p.teamId === t).reduce((a, p) => a + (p.stats.shots || 0), 0),
        saves: game.players.filter((p) => p.teamId === t).reduce((a, p) => a + (p.stats.saves || 0), 0),
      }));
      const poss = game.possessionSeconds || [1, 1];
      const totalPoss = poss[0] + poss[1];
      const pct = totalPoss > 0 ? [Math.round((poss[0] / totalPoss) * 100), Math.round((poss[1] / totalPoss) * 100)] : [50, 50];
      const teamRow = `
        <span class="pause-stat team-stat"><b>POSESIÓN</b> ${pct[0]}% - ${pct[1]}%</span>
        <span class="pause-stat team-stat"><b>TIROS</b> ${teamStats[0].shots} - ${teamStats[1].shots}</span>
        <span class="pause-stat team-stat"><b>ATAJADAS</b> ${teamStats[0].saves} - ${teamStats[1].saves}</span>`;
      this.pauseStats.innerHTML = teamRow + game.humanEntries.map((e) => {
        const st = e.player.stats;
        return `<span class="pause-stat" style="--slot-color:${SLOT_CSS[e.slot]}">
          <b>P${e.slot + 1}</b> ${st.goals} G${st.assists ? ` · ${st.assists} ASIST` : ''} · ${st.hits} GOLPES${st.kills ? ` · ${st.kills} BAJAS` : ''}
        </span>`;
      }).join('');
    }

    this.pause.classList.remove('hidden');
  }

  hidePause() {
    this.closeSettings();
    this.closeHelp();
    this.pause.classList.add('hidden');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  openHelp() {
    if (!this.helpModal) return;
    if (this.teamsOpen) this.closeTeams();
    if (this.settingsOpen) this.closeSettings();
    this.helpOpen = true;
    this.helpModal.classList.remove('hidden');
    this.game.audio.ui();
  }

  closeHelp() {
    if (!this.helpOpen) return;
    this.helpOpen = false;
    if (this.helpModal) this.helpModal.classList.add('hidden');
    this.game.audio.ui();
  }

  showEnd(data) {
    this.hidePowerMeters();
    this.closeHelp();
    this.refreshRecords();
    if (this.shareReplayEndBtn) this.shareReplayEndBtn.disabled = !this.game.lastReplay?.blob;
    this.showHud(false);
    this.end.classList.remove('hidden');
    const cup = data.cup || null;
    if (cup) {
      const rivalShort = TEAMS[1 - cup.humanSide]?.short || 'RIVAL';
      const cupStageLabel = { quarter: 'CUARTOS DE FINAL', semi: 'SEMIFINAL', final: 'FINAL' }[cup.stage] || 'COPA';
      if (cup.result === 'advanced') {
        this.endKicker.textContent = `COPA DEL BARRIO · ${cupStageLabel}`;
        this.endTitle.textContent = cup.nextStage === 'semi' ? '¡A SEMIFINALES!' : '¡A LA FINAL!';
      } else if (cup.result === 'champion') {
        this.endKicker.textContent = 'COPA DEL BARRIO · CAMPEÓN';
        this.endTitle.textContent = '¡CAMPEÓN DE LA COPA!';
      } else if (cup.result === 'runnerup') {
        this.endKicker.textContent = 'COPA DEL BARRIO · FINAL';
        this.endTitle.textContent = `SUBCAMPEÓN · GANA ${rivalShort}`;
      } else {
        this.endKicker.textContent = `COPA DEL BARRIO · ${cupStageLabel}`;
        this.endTitle.textContent = `AFUERA · GANA ${rivalShort}`;
      }
      if (this.rematchBtn) {
        this.rematchBtn.textContent = cup.result === 'advanced'
          ? (cup.nextStage === 'semi' ? 'JUGAR SEMIFINAL' : 'JUGAR LA FINAL')
          : cup.result === 'eliminated' ? 'REINTENTAR COPA' : 'NUEVA COPA';
      }
    } else if (data.penalty) {
      const standalonePen = this.game.gameMode === 'penales';
      this.endKicker.textContent = standalonePen ? 'TANDA DE PENALES' : 'DEFINIDO EN PENALES';
      this.endTitle.textContent = data.winner < 0 ? 'EMPATE'
        : standalonePen ? `¡GANA ${TEAMS[data.winner].name}!` : `GANAN ${TEAMS[data.winner].name}`;
      if (this.rematchBtn) this.rematchBtn.textContent = 'REVANCHA';
    } else {
      this.endKicker.textContent = data.sudden ? 'MUERTE SÚBITA' : 'FIN DEL PARTIDO';
      this.endTitle.textContent = data.winner < 0 ? 'EMPATE' : `GANAN ${TEAMS[data.winner].name}`;
      if (this.rematchBtn) this.rematchBtn.textContent = 'REVANCHA';
    }
    const standalonePen = this.game.gameMode === 'penales' && !!data.penalty;
    this.endScore.textContent = data.penalty
      ? (standalonePen
        ? `PENALES ${data.penalty.score[0]} - ${data.penalty.score[1]}`
        : `${data.score[0]} - ${data.score[1]} · PENALES ${data.penalty.score[0]} - ${data.penalty.score[1]}`)
      : `${data.score[0]} - ${data.score[1]}`;
    if (this.endSummary) {
      const ts = data.teamStats;
      if (standalonePen) {
        this.endSummary.classList.add('hidden');
        this.endSummary.innerHTML = '';
      } else if (ts) {
        this.endSummary.classList.remove('hidden');
        const p0 = Math.max(0, Math.min(100, ts.possessionPct[0]));
        this.endSummary.innerHTML = `
          <div class="es-item"><b>POSESIÓN</b><span>${ts.possessionPct[0]}% - ${ts.possessionPct[1]}%</span></div>
          <div class="es-item"><b>TIROS</b><span>${ts.shots[0]} - ${ts.shots[1]}</span></div>
          <div class="es-item"><b>ATAJADAS</b><span>${ts.saves[0]} - ${ts.saves[1]}</span></div>
          <div class="es-item"><b>BAJAS</b><span>${ts.kills[0]} - ${ts.kills[1]}</span></div>
          <div class="es-poss-bar" aria-hidden="true"><i style="width:${p0}%;background:${TEAMS[0].css}"></i><i style="width:${100 - p0}%;background:${TEAMS[1].css}"></i></div>`;
      } else {
        this.endSummary.classList.add('hidden');
        this.endSummary.innerHTML = '';
      }
    }

    if (standalonePen) {
      if (this.endMvp) {
        this.endMvp.classList.add('hidden');
        this.endMvp.innerHTML = '';
      }
      const winName = data.winner >= 0 ? TEAMS[data.winner].name : 'EMPATE';
      const history = data.penalty.history || [[], []];
      const endRow = (side) => {
        const marks = history[side] || [];
        const total = Math.max(5, marks.length);
        const html = Array.from({ length: total }, (_, i) => {
          const h = marks[i];
          const cls = h === 'gol' ? 'gol' : h === 'atajada' ? 'atajada' : h === 'afuera' ? 'afuera' : 'pend';
          return `<i class="pp-mark ${cls}"></i>`;
        }).join('');
        return `<div class="pp-end-row"><span class="pp-end-team" style="color:${TEAMS[side].css}">${TEAMS[side].short}</span><div class="pp-end-marks">${html}</div><b>${data.penalty.score[side]}</b></div>`;
      };
      this.endStats.innerHTML = `<div class="pp-end-card">${endRow(0)}${endRow(1)}</div><div class="cup-end-note">TANDA DE PENALES: ${data.penalty.score[0]} - ${data.penalty.score[1]}${data.winner >= 0 ? ` · ${winName} SE LLEVA LA TANDA` : ''}</div>`;
    } else {
      const value = (s) => s.goals * 6 + (s.assists || 0) * 2 + (s.kills || 0) * 4 + s.hits + (s.saves || 0) * 2 + (s.dead ? 0 : 1);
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
            <span class="mvp-line"><b>${mvp.goals}</b> GOLES${mvp.assists ? ` · <b>${mvp.assists}</b> ASIST` : ''} · <b>${mvp.hits}</b> GOLPES · <b>${mvp.kills || 0}</b> BAJAS${saves}</span>`;
        }
      }
      this.endStats.innerHTML = data.stats.map((s) => `
        <div class="stat-row team${s.team}${s.dead ? ' dead' : ''}${s === mvp ? ' mvp' : ''}">
          <span class="sr-team"></span>
          <span class="sr-name">${s === mvp ? '👑 ' : ''}P${s.slot + 1} · ${s.name}</span>
          <span class="sr-stat"><b>${s.goals}</b> GOL${s.assists ? ` · <b>${s.assists}</b> ASIST` : ''} · <b>${s.hits}</b> GOLPES · <b>${s.kills || 0}</b> BAJAS${s.saves ? ` · <b>${s.saves}</b> ATAJADAS` : ''}</span>
        </div>`).join('');
      if (!data.stats.length) this.endStats.innerHTML = '';
      if (data.penalty) {
        this.endStats.innerHTML += `<div class="cup-end-note">PENALES: ${data.penalty.score[0]} - ${data.penalty.score[1]} · LOS CHUMADOS REVIVIERON PARA COBRAR</div>`;
      }
    }
    if (cup) {
      let note = '';
      const stageLabel = { quarter: 'CUARTOS DE FINAL', semi: 'SEMIFINAL', final: 'FINAL' }[cup.stage] || 'LA COPA';
      if (cup.result === 'advanced') {
        const nextLabel = cup.nextStage === 'semi' ? 'SEMIFINAL' : 'FINAL';
        note = `PRÓXIMO RIVAL EN ${nextLabel}: ${cup.nextOpponent || 'A SORTEAR'}`;
      } else if (cup.result === 'champion') note = `¡${cup.humanTeam} LEVANTA LA COPA DEL BARRIO!`;
      else if (cup.result === 'runnerup') note = `LA COPA SE LA LLEVÓ ${cup.opponentTeam}`;
      else note = `TE ELIMINÓ ${cup.opponentTeam} EN ${stageLabel}`;
      this.endStats.innerHTML += `<div class="cup-end-note">${note}</div>`;
    }
  }

  hideEnd() {
    this.refreshRecords();
    this.end.classList.add('hidden');
    this.showHud(true);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  updatePenalty(pn) {
    if (!this.penaltyEl) return;
    if (!pn) {
      if (!this.penaltyEl.classList.contains('hidden')) this.penaltyEl.classList.add('hidden');
      this._penaltyKey = '';
      return;
    }
    this.penaltyEl.classList.remove('hidden');
    this.penaltyEl.classList.toggle('compact', pn.phase !== 'result');
    this._lastPpPowerW = -1;
    const scored = pn.scored || [0, 0];
    const kicks = pn.kicksTaken || pn.kicks || [0, 0];
    const history = pn.history || [[], []];
    const key = `${scored.join('-')}|${kicks.join('-')}|${pn.turn}|${pn.phase}|${pn.kicker?.cfg?.full || ''}|${history.map((h) => h.join(',')).join(';')}|${pn.sudden ? 1 : 0}`;
    if (key === this._penaltyKey) return;
    this._penaltyKey = key;
    this.ppA.textContent = scored[0];
    this.ppB.textContent = scored[1];
    const total = Math.max(5, kicks[0], kicks[1], ...[0, 1].map((t) => history[t].length));
    const markHtml = (side) => {
      const marks = [];
      for (let i = 0; i < total; i++) {
        const h = history[side][i];
        const cls = h === 'gol' ? 'gol' : h === 'atajada' ? 'atajada' : h === 'afuera' ? 'afuera' : (i < (kicks[side] || 0) ? 'fallado' : 'pend');
        marks.push(`<i class="pp-mark ${cls}"></i>`);
      }
      return marks.join('');
    };
    const sideLabel = (t) => `<span class="pp-side" style="color:${TEAMS[t].css}">${String(TEAMS[t].short || (t === 0 ? 'A' : 'B')).slice(0, 3)}</span>`;
    this.ppMarks.innerHTML = `<div class="pp-row">${sideLabel(0)}${markHtml(0)}</div><div class="pp-row">${sideLabel(1)}${markHtml(1)}</div>`;
    const team = TEAMS[pn.turn || 0];
    const kicker = pn.kicker?.cfg?.full || 'PATEADOR';
    const phaseTxt = pn.phase === 'result'
      ? (pn.result === 'goal' ? '¡GOL!' : pn.result === 'save' ? '¡ATAJADA!' : '¡AFUERA!')
      : (pn.phase === 'flight' ? 'EN EL AIRE...' : 'PREPARANDO...');
    this.ppTurn.innerHTML = `<b style="color:${team.css}">${team.short || team.name}</b> · ${kicker} · ${phaseTxt}${pn.sudden ? ' · MUERTE SÚBITA' : ''}`;
    if (pn.phase === 'result') {
      this.ppHint.textContent = pn.result === 'goal' ? 'GOL EN PENALES' : pn.result === 'save' ? 'EL ARQUERO DIJO NO' : 'SE FUE POR UN PELO';
    } else {
      const humanTurn = this.game.humanEntries.some((e) => e.team === pn.turn);
      if (!humanTurn) {
        this.ppHint.textContent = 'TURNO DEL RIVAL · TU ARQUERO SE ESTIRA SOLO';
      } else {
        this.ppHint.textContent = this.touchDevice
          ? 'Mové el joystick · mantené DISPARO · soltá para patear'
          : 'Mové ←/→ · mantené DISPARO · soltá para patear';
      }
    }
  }

  setScore(score, time, sudden) {
    this.setTeamNames();
    this.scoreA.textContent = score[0];
    this.scoreB.textContent = score[1];
    const penaltyMode = this.game.gameMode === 'penales';
    this.clock.textContent = penaltyMode ? 'PENALES' : formatTime(time);
    this.clock.classList.toggle('practice', penaltyMode);
    this.rulesTag.textContent = penaltyMode ? 'TANDA DE PENALES' : sudden ? 'MUERTE SÚBITA' : RULES_TEXT;
    this.rulesTag.classList.toggle('sudden', !!sudden && !penaltyMode);
    this._lastSudden = sudden;
    this._lastMode = this.game.gameMode;
  }

  setCameraMode(mode) {
    const name = CAMERA_MODES[mode]?.name || 'CALLE';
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
    const count = (this.game.input?.touchDevice || this.game.audioSettings?.reducedMotion) ? 34 : 90;
    for (let i = 0; i < count; i++) {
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

  showSubtitle(text) {
    if (!this.subtitleEl || !text) return;
    if (this.game.audioSettings?.subtitles !== true) return;
    this.subtitleEl.textContent = text;
    this.subtitleEl.classList.remove('hidden');
    this.subtitleTimer = Math.min(4.2, 1.8 + String(text).length * 0.045);
  }

  updateTutorial(tut) {
    if (!this.tutorialBox) return;
    if (!tut) {
      this.tutorialBox.classList.add('hidden');
      return;
    }
    const steps = [
      ['1/5 · MOVETE', 'Usá WASD / stick / joystick para correr por la cancha'],
      ['2/5 · DISPARÁ', 'Acercate a la pelota y mantené X / DISPARO para cargar y soltar'],
      ['3/5 · PASÁ', 'Con la pelota, tocá A / PASE para dársela a un compañero'],
      ['4/5 · AGARRÁ UN OBJETO', 'Caminá sobre un objeto brillante para juntarlo'],
      ['5/5 · CAMBIÁ DE JUGADOR', 'Pulsá LT / CAMBIO para cambiar de jugador en defensa'],
    ];
    const st = steps[Math.max(0, Math.min(steps.length - 1, tut.step))];
    this.tutorialBox.classList.remove('hidden');
    if (this.tbStep) this.tbStep.textContent = st[0];
    if (this.tbDesc) this.tbDesc.textContent = st[1];
    const pct = tut.step === 0 ? Math.min(1, (tut.move || 0) / 2.5) : 1;
    if (this.tbBar) this.tbBar.style.width = `${((tut.step + pct) / steps.length) * 100}%`;
  }

  update(dt) {
    this._pollMenuNav(dt);
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0 && this.subtitleEl) this.subtitleEl.classList.add('hidden');
    }
    if (this.quickChat) {
      const show = !!(this.game.net && this.game.net.connected);
      if (show !== this._quickChatShown) {
        this._quickChatShown = show;
        this.quickChat.classList.toggle('hidden', !show);
      }
    }
    if (this.game.tutorial) this.updateTutorial(this.game.tutorial);
    if (this.touchDevice && this.touchEl) {
      const input = this.game.input;
      let hasTouch = false;
      for (let i = 0; i < input.slots.length; i++) { const sl = input.slots[i]; if (sl && sl.type === 'touch') { hasTouch = true; break; } }
      const st = this.game.state;
      const show = hasTouch && TOUCH_SHOW_STATES.has(st);
      if (show !== this._touchWasVisible) {
        this.touchEl.classList.toggle('hidden', !show);
        if (!show) {
          input.clearTouch();
          this._resetStick();
          this.touchEl.querySelectorAll('.tbtn.active').forEach((b) => b.classList.remove('active'));
        }
        this._touchWasVisible = show;
      }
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
