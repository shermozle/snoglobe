/* =====================================================================
   MusicBox — tinkly music-box synthesizer playing public domain Xmas carols.
   Melody + celesta accompaniment data in carols.js (public domain / CC0).
   Uses Web Audio metal-tine partials + stereo ping-pong echo.
   ===================================================================== */
const MusicBox = {
  fx: null,
  ctx: null,
  bus: null,
  built: false,
  playing: false,
  timer: null,
  songIdx: 0,
  lastSongIdx: -1,
  song: null,
  loopStart: 0,
  loopIdx: 0,
  targetLoops: 1,
  ptr: 0,
  everStarted: false,
  onSongChange: null,

  ensureBus() {
    if (this.built) return;
    if (!this.fx) return;
    this.fx.init();
    if (!this.fx.ctx) return;
    const ctx = this.fx.ctx;
    this.ctx = ctx;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(this.fx.master);

    // Stereo ping-pong echo (wet signal also goes to master, not gated by bus on stop)
    this.wet = ctx.createGain();
    this.wet.gain.value = 0;
    this.wet.connect(this.fx.master);

    const delayL = ctx.createDelay(2.0); delayL.delayTime.value = 0.28;
    const delayR = ctx.createDelay(2.0); delayR.delayTime.value = 0.41;
    const fb = ctx.createGain(); fb.gain.value = 0.30;
    const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 3200;

    this.bus.connect(delayL);
    delayL.connect(delayR);
    delayR.connect(damp);
    damp.connect(fb);
    fb.connect(delayL);

    let outL, outR;
    if (ctx.createStereoPanner) {
      outL = ctx.createStereoPanner(); outL.pan.value = -0.6;
      outR = ctx.createStereoPanner(); outR.pan.value = 0.6;
      delayL.connect(outL); outL.connect(this.wet);
      delayR.connect(outR); outR.connect(this.wet);
    } else {
      delayL.connect(this.wet); delayR.connect(this.wet);
    }
    this.built = true;
  },

  // A single music-box metal tine pluck (fundamental + octave + metallic 2.76x bar mode)
  playTine(midi, when, velScale, durBeats, secPerBeat) {
    if (!this.ctx || velScale <= 0) return;
    const ctx = this.ctx;
    when = Math.max(when, ctx.currentTime + 0.005);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const peak = 0.30 * velScale;
    const ring = Math.min(2.8, Math.max(1.2, durBeats * secPerBeat * 1.3 + 1.0));

    const partials = [
      [1.0, peak, ring * 0.30],
      [2.0, peak * 0.30, 0.22],
      [2.756, peak * 0.12, 0.08],
      [5.12, peak * 0.035, 0.02] // crisp metallic attack "plink"
    ];
    for (const [ratio, amp, tau] of partials) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq * ratio, when);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(amp, when + 0.004);
      g.gain.setTargetAtTime(0.00001, when + 0.004, tau);
      o.connect(g);
      g.connect(this.bus);
      o.start(when);
      o.stop(when + Math.max(0.4, tau * 6 + 0.05));
    }
  },

  prepareSong(idx) {
    this.songIdx = idx;
    this.song = XMAS_CAROLS[idx];
    this.ptr = 0;
    this.loopIdx = 0;
    const durSec = this.song.beats * 60 / this.song.bpm;
    this.targetLoops = Math.max(1, Math.min(3, Math.round(42 / durSec)));
    this.lastSongIdx = idx;
  },

  randomSongIndex() {
    if (XMAS_CAROLS.length <= 1) return 0;
    let i = Math.floor(Math.random() * XMAS_CAROLS.length);
    while (i === this.lastSongIdx) {
      i = Math.floor(Math.random() * XMAS_CAROLS.length);
    }
    return i;
  },

  currentTitle() {
    return this.song ? this.song.title : '';
  },

  tick() {
    if (!this.playing || !this.ctx || !this.song) return;
    if (this.ctx.state !== 'running') {
      // Hold timing cursor ahead of frozen context while autoplay is locked
      this.loopStart = this.ctx.currentTime + 0.12;
      return;
    }
    const now = this.ctx.currentTime;
    const lookahead = now + 0.32;
    const secPerBeat = 60 / this.song.bpm;
    const evs = this.song.events;

    // Recover cleanly from background-tab timer throttling (no catch-up avalanche)
    if (this.ptr < evs.length) {
      const nextEvTime = this.loopStart + evs[this.ptr][0] * secPerBeat;
      if (nextEvTime < now - 0.3) {
        this.loopStart = now + 0.06;
      }
    }

    while (this.ptr < evs.length) {
      const ev = evs[this.ptr];
      const t = this.loopStart + ev[0] * secPerBeat;
      if (t >= lookahead) break;
      this.playTine(ev[2], t, ev[3], ev[1], secPerBeat);
      this.ptr++;
    }

    const loopEnd = this.loopStart + this.song.beats * secPerBeat;
    if (this.ptr >= evs.length && loopEnd < lookahead) {
      this.loopStart = loopEnd;
      this.loopIdx++;
      this.ptr = 0;
      if (this.loopIdx >= this.targetLoops) {
        this.prepareSong(this.randomSongIndex());
        this.loopStart = loopEnd + 0.05;
        if (this.onSongChange) this.onSongChange(this.currentTitle());
      }
    }
  },

  start(fx) {
    if (fx) this.fx = fx;
    this.ensureBus();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});

    const now = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(0.72, now, 0.08);
    this.wet.gain.cancelScheduledValues(now);
    this.wet.gain.setTargetAtTime(0.28, now, 0.1);

    const idx = this.everStarted ? this.randomSongIndex() : 0;
    this.everStarted = true;
    this.prepareSong(idx);

    this.playing = true;
    this.fx.musicOn = true;
    this.loopStart = now + 0.1;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 60);
    this.tick();
    if (this.onSongChange) this.onSongChange(this.currentTitle());
  },

  stop() {
    this.playing = false;
    if (this.fx) this.fx.musicOn = false;
    clearInterval(this.timer);
    this.timer = null;
    if (this.ctx && this.bus) {
      const now = this.ctx.currentTime;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(0, now, 0.08);
      this.wet.gain.cancelScheduledValues(now);
      this.wet.gain.setTargetAtTime(0, now, 0.15);
    }
  },

  next() {
    if (!this.playing || !this.ctx) return;
    this.prepareSong(this.randomSongIndex());
    this.loopStart = this.ctx.currentTime + 0.12;
    this.loopIdx = 0;
    if (this.onSongChange) this.onSongChange(this.currentTitle());
  }
};
