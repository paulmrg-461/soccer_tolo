// ============================================================
//  Grabador de repeticiones: captura el canvas durante el replay
//  y guarda un WebM para descargar o compartir.
// ============================================================
export class ReplayRecorder {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.recorder = null;
    this.stream = null;
    this.chunks = [];
    this.lastBlob = null;
    this.lastUrl = null;
    this.mime = '';
    this.recording = false;
    this.error = null;
    this.buf = null;
    this.bctx = null;
    this.track = null;
  }

  update() {
    const replay = this.game && this.game.state === 'replay';
    if (replay && !this.recording && !this.recorder) this.start();
    else if (!replay && this.recording) this.stop();
  }

  capture() {
    if (!this.recording || !this.bctx || !this.canvas) return;
    try {
      this.bctx.drawImage(this.canvas, 0, 0, this.buf.width, this.buf.height);
      if (this.track && this.track.requestFrame) this.track.requestFrame();
    } catch (e) { /* noop */ }
  }

  start() {
    if (!this.canvas || typeof window.MediaRecorder === 'undefined') {
      this.error = 'MediaRecorder no disponible';
      return;
    }
    try {
      // Copiamos a un canvas 2D intermedio para que captureStream funcione parejo
      // en Chrome, Electron y WebView (el canvas WebGL se limpia tras cada frame).
      const w = Math.min(960, this.canvas.width || 960);
      const h = Math.max(2, Math.round((this.canvas.height || 540) * (w / (this.canvas.width || 960))));
      const buf = document.createElement('canvas');
      buf.width = w; buf.height = h;
      const bctx = buf.getContext('2d');
      if (!bctx) throw new Error('Canvas 2D no disponible');
      this.buf = buf; this.bctx = bctx;
      this.capture();
      let stream;
      let manual = false;
      try {
        stream = buf.captureStream(0);
        const track = stream.getVideoTracks()[0];
        if (track && track.requestFrame) { this.track = track; manual = true; }
        else stream = buf.captureStream(30);
      } catch (e) { stream = buf.captureStream(30); }
      const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
      const mime = types.find((t) => window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(t)) || '';
      const options = { videoBitsPerSecond: 3200000 };
      if (mime) options.mimeType = mime;
      const rec = new MediaRecorder(stream, options);
      this.chunks = [];
      this.recording = true;
      this.mime = mime;
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) this.chunks.push(e.data);
      };
      rec.onstop = () => {
        this.recording = false;
        this.recorder = null;
        try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* noop */ }
        this.stream = null;
        this.buf = null; this.bctx = null; this.track = null;
        try {
          const blob = new Blob(this.chunks, { type: mime || 'video/webm' });
          if (!blob.size) return;
          if (this.lastUrl) URL.revokeObjectURL(this.lastUrl);
          this.lastBlob = blob;
          this.lastUrl = URL.createObjectURL(blob);
          this.game.lastReplay = {
            blob,
            url: this.lastUrl,
            filename: `tolo-gol-${Date.now()}.webm`,
            mime: blob.type || 'video/webm',
          };
          this.game.ui?.onReplayReady?.();
        } catch (e) { this.error = String(e); }
      };
      this.stream = stream;
      this.recorder = rec;
      rec.start(100);
    } catch (e) {
      this.error = String(e?.message || e);
      this.recording = false;
      this.recorder = null;
      try { if (this.stream) this.stream.getTracks().forEach((t) => t.stop()); } catch (err) { /* noop */ }
      this.stream = null;
    }
  }

  stop() {
    this.recording = false;
    try {
      if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    } catch (e) { /* noop */ }
  }
}
