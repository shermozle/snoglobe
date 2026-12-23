/* =====================================================================
   THE SNOGLOBE — Simon, Holly, Louis, Ruby & Foxie
   A physics-driven family snow globe. No dependencies, pure Canvas + WebAudio.
   ===================================================================== */
(() => {
  'use strict';

  // ---------------------------------------------------------------------
  // Geometry & constants (logical coordinate space: 1000 x 1000)
  // ---------------------------------------------------------------------
  const W = 1000, H = 1000;
  const CX = 500, CY = 454, R = 360;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(window.innerWidth, window.innerHeight) < 900);
  const PERF_PARTICLE_SCALE = IS_MOBILE ? 0.75 : 1;

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }
  function hslHex(h, s, l) {
    // h in degrees
    h = ((h % 360) + 360) % 360;
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
    return '#' + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
  }

  // ---------------------------------------------------------------------
  // Colour themes
  // ---------------------------------------------------------------------
  const THEMES = [
    { id: 'arctic', name: 'Arctic Classic', liquid: '#4fb3ff', accent: '#ffd166', sparkles: ['#ffffff', '#ffd166', '#9be2ff', '#ffe8a3', '#c9f2ff'] },
    { id: 'swiftie', name: 'Swiftie Lavender', liquid: '#a678ff', accent: '#ff7ac6', sparkles: ['#ff9ed2', '#e6c8ff', '#ffffff', '#ffd1f0', '#c4b5fd'] },
    { id: 'cranberry', name: 'Mulled Cranberry', liquid: '#d6336c', accent: '#ffcf56', sparkles: ['#ffd166', '#ff8fa3', '#fff3c4', '#ff4d6d', '#ffe3b3'] },
    { id: 'stout', name: 'Brewery Stout', liquid: '#d9822b', accent: '#ffe08a', sparkles: ['#ffe08a', '#ffb347', '#fff6db', '#d9822b', '#ffcb69'] },
    { id: 'bush', name: 'Aussie Eucalyptus', liquid: '#2ec4b6', accent: '#ff7b54', sparkles: ['#7bf1a8', '#ffd166', '#ff7b54', '#e0fffb', '#ffffff'] },
    { id: 'bubblegum', name: 'Chaos Bubblegum', liquid: '#ff4fa3', accent: '#00e5ff', sparkles: ['#00e5ff', '#ffe600', '#ff70b8', '#7bffcb', '#ffffff'] },
    { id: 'rainbow', name: 'Rainbow Rave', rainbow: true, liquid: '#4fb3ff', accent: '#ffd166', sparkles: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff70b8'] }
  ];
  let themeIndex = 0;
  let liquidColor = THEMES[0].liquid;
  let accentColor = THEMES[0].accent;
  let rainbowMode = false;

  // ---------------------------------------------------------------------
  // Cast definitions
  // ---------------------------------------------------------------------
  const CAST_DEFS = [
    {
      id: 'louis', name: 'Louis', role: 'Burritos & Solder',
      outfits: [
        { src: 'assets/louis.webp', pivotX: 0.49, hatX: 0.51, hatScale: 0.30 },
        { src: 'assets/louis_solder.webp', pivotX: 0.58, hatX: 0.69, hatScale: 0.23, scaleH: 1.04, label: 'Solder Master' }
      ],
      hx: 272, hy: 722, drawH: 282,
      hatStyle: 'santa',
      bubbleColor: '#ff9f5a',
      quotes: [
        'Hold my burrito.', 'Do not lick the solder. Or the snow.', 'My circuits are freezing!',
        'This globe needs a USB-C port.', 'Burrito > snow. Every time.', 'Who unplugged winter?!'
      ],
      ambient: ['Careful, I solder for a living!', 'Is this gluten-free snow?']
    },
    {
      id: 'holly', name: 'Holly', role: 'Red Glasses & Pints',
      outfits: [
        { src: 'assets/holly.webp', pivotX: 0.5, hatX: 0.516, hatScale: 0.32 },
        { src: 'assets/holly_beer.webp', pivotX: 0.48, hatX: 0.47, hatScale: 0.31, label: 'Cheers Mode' }
      ],
      hx: 730, hy: 722, drawH: 270,
      hatStyle: 'santa',
      bubbleColor: '#ffd166',
      quotes: [
        'Cheers! *clinks glass*', 'Is it beer o’clock yet?', 'My red glasses are fogging up!',
        'Cable car to the North Pole?!', 'This is a brewery emergency!', 'Snowpocalypse? Pintpocalypse.'
      ],
      ambient: ['Anyone else thirsty?', 'Love the kegs… I mean snow!']
    },
    {
      id: 'ruby', name: 'Ruby', role: 'Ham & Cake',
      outfits: [
        { src: 'assets/ruby.webp', pivotX: 0.53, hatX: 0.486, hatScale: 0.27, label: 'Ham Mode' },
        { src: 'assets/ruby_cake.webp', pivotX: 0.52, hatX: 0.56, hatScale: 0.23, label: 'Cake Mode' }
      ],
      hx: 600, hy: 738, drawH: 288,
      hatStyle: 'santa',
      bubbleColor: '#ff7ac6',
      quotes: [
        'Shake it off!!', 'I knew you were trouble when you shook me.', 'Christmas ham is my personality now.',
        'Merry Ham-mas!!', 'Swiftie snowstorm activated!', 'Lamington in a blizzard? Yes please.', 'Friendship bracelets for everyone!'
      ],
      ambient: ['The snow matches my era.', 'More sparkles please!']
    },
    {
      id: 'simon', name: 'Simon', role: 'Burger Tee & Dog Dad',
      outfits: [
        { src: 'assets/simon.webp', pivotX: 0.30, hatX: 0.33, hatScale: 0.33 },
        { src: 'assets/simon_hat.webp', pivotX: 0.46, hatX: 0.51, hatScale: 0.34, scaleH: 0.80, noSanta: true, label: 'Bucket Hat Mode' }
      ],
      hx: 394, hy: 722, drawH: 296,
      hatStyle: 'santa',
      bubbleColor: '#6ee7b7',
      quotes: [
        'REGURGITATOR!!', 'Who put me in a snow globe?!', 'Foxie! It’s a giant snowball!',
        'Is this burger-flavoured snow?', 'Glasses fogging up…', 'I paid for business class, not snow class.'
      ],
      ambient: ['Anyone seen my hat?', 'Brrrr-grrr.']
    },
    {
      id: 'foxie', name: 'Foxie', role: 'Chief Chaos Officer',
      isDog: true,
      outfits: [
        { src: 'assets/foxie.webp', pivotX: 0.62, hatX: 0.27, hatScale: 0.44, hatYFrac: 0.15 }
      ],
      hx: 505, hy: 716, drawH: 152,
      hatStyle: 'reindeer',
      bubbleColor: '#ffb78a',
      quotes: [
        'BORK BORK BLIZZARD!', 'WOOF! Is snow a treat?!', 'ZOOMIES TIME!!', 'Throw the tennis ball!!',
        'I dig this. Literally.', '*happy dog noises*'
      ],
      ambient: ['Squirrel?!', 'Sniff sniff… snow.']
    }
  ];

  // ---------------------------------------------------------------------
  // DOM references
  // ---------------------------------------------------------------------
  const canvas = document.getElementById('globeCanvas');
  const ctx = canvas.getContext('2d');
  const wrap = document.getElementById('globeWrap');
  const snowRange = document.getElementById('snowRange');
  const glitterRange = document.getElementById('glitterRange');
  const snowLabel = document.getElementById('snowLabel');
  const glitterLabel = document.getElementById('glitterLabel');
  const snowBadge = document.getElementById('snowBadge');
  const glitterBadge = document.getElementById('glitterBadge');
  const meterFill = document.getElementById('meterFill');
  const meterText = document.getElementById('meterText');
  const banner = document.getElementById('shakeBanner');
  const toastEl = document.getElementById('toast');
  const colorLiquid = document.getElementById('colorLiquid');
  const colorAccent = document.getElementById('colorAccent');
  const swatchGrid = document.getElementById('swatchGrid');
  const castList = document.getElementById('castList');
  const chkLabels = document.getElementById('chkLabels');

  // ---------------------------------------------------------------------
  // Asset loading & sticker-outline sprite baking
  // ---------------------------------------------------------------------
  const images = {};
  const cast = [];
  const SPRITE_PAD = 14;

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load ' + src));
      img.src = src;
    });
  }

  // Bake a crisp cream-white die-cut sticker outline around a cutout + hit mask
  function bakeSprite(img) {
    const maxDim = 420;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const cw = w + SPRITE_PAD * 2, ch = h + SPRITE_PAD * 2;

    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d');

    // Draw union of offsets onto an outline canvas
    const oc = document.createElement('canvas');
    oc.width = cw; oc.height = ch;
    const og = oc.getContext('2d');
    const outlineR = Math.max(3, Math.round(w * 0.011));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      og.drawImage(img, SPRITE_PAD + Math.cos(a) * outlineR, SPRITE_PAD + Math.sin(a) * outlineR, w, h);
    }
    og.globalCompositeOperation = 'source-in';
    og.fillStyle = '#fffaf0';
    og.fillRect(0, 0, cw, ch);
    og.globalCompositeOperation = 'source-over';

    // Slight soft shadow baked into sprite
    g.shadowColor = 'rgba(15, 28, 52, 0.35)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 5;
    g.drawImage(oc, 0, 0);
    g.shadowColor = 'transparent';
    g.drawImage(img, SPRITE_PAD, SPRITE_PAD, w, h);

    // Hit mask (small alpha grid)
    const hw = 110, hh = Math.max(1, Math.round(ch * (hw / cw)));
    const hc = document.createElement('canvas');
    hc.width = hw; hc.height = hh;
    const hg = hc.getContext('2d');
    hg.drawImage(c, 0, 0, hw, hh);
    const data = hg.getImageData(0, 0, hw, hh).data;

    return { canvas: c, w: cw, h: ch, iw: w, ih: h, pad: SPRITE_PAD, hit: data, hw, hh };
  }

  // Pre-render glowing star/sparkle sprites for glitter (avoids per-frame shadowBlur!)
  const sparkleCache = new Map();
  function getSparkleSprite(color) {
    if (sparkleCache.has(color)) return sparkleCache.get(color);
    const s = 48;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const g = c.getContext('2d');
    // outer glow
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, rgba(color, 0.85));
    grad.addColorStop(0.35, rgba(color, 0.32));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    // 4-point star core
    g.translate(s / 2, s / 2);
    g.fillStyle = color;
    g.beginPath();
    const R1 = 13, r1 = 3.2;
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? R1 : r1;
      const a = (i * Math.PI) / 4;
      if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    g.closePath();
    g.fill();
    // bright white center
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 3.2, 0, Math.PI * 2);
    g.fill();
    sparkleCache.set(color, c);
    return c;
  }

  // Soft snow puff sprite
  const snowSprite = (() => {
    const s = 64;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.42, 'rgba(248,252,255,0.95)');
    grad.addColorStop(0.75, 'rgba(220,240,255,0.35)');
    grad.addColorStop(1, 'rgba(220,240,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    return c;
  })();

  // ---------------------------------------------------------------------
  // Audio engine (Web Audio API, all synthesized)
  // ---------------------------------------------------------------------
  const AudioFX = {
    ctx: null, master: null, noiseNode: null, noiseGain: null, noiseFilter: null,
    enabled: true, musicOn: false, musicTimer: null, musicStep: 0,

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.75;
      this.master.connect(this.ctx.destination);

      // Continuous filtered noise for snow swoosh
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
      }
      this.noiseNode = this.ctx.createBufferSource();
      this.noiseNode.buffer = buf;
      this.noiseNode.loop = true;
      this.noiseFilter = this.ctx.createBiquadFilter();
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.value = 700;
      this.noiseFilter.Q.value = 0.8;
      this.noiseGain = this.ctx.createGain();
      this.noiseGain.gain.value = 0;
      this.noiseNode.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.master);
      this.noiseNode.start();
    },

    updateSwoosh(intensity) {
      if (!this.ctx || !this.noiseGain) return;
      const t = this.ctx.currentTime;
      const g = this.enabled ? clamp(intensity, 0, 1.4) * 0.42 : 0;
      this.noiseGain.gain.setTargetAtTime(g, t, 0.07);
      this.noiseFilter.frequency.setTargetAtTime(450 + intensity * 1300, t, 0.08);
    },

    tone(type, f0, f1, dur, vol = 0.2, delay = 0) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    },

    bell(freq, delay = 0, vol = 0.18) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const car = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const mg = this.ctx.createGain();
      const g = this.ctx.createGain();
      car.frequency.value = freq;
      mod.frequency.value = freq * 2.01;
      mg.gain.setValueAtTime(freq * 1.4, t);
      mg.gain.exponentialRampToValueAtTime(1, t + 0.8);
      mod.connect(mg); mg.connect(car.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      car.connect(g); g.connect(this.master);
      mod.start(t); car.start(t);
      mod.stop(t + 1.35); car.stop(t + 1.35);
    },

    clink() {
      this.tone('sine', 2350, 2280, 0.25, 0.13);
      this.tone('sine', 3680, 3600, 0.18, 0.08);
      this.tone('triangle', 920, 700, 0.12, 0.14);
    },

    boing(pitch = 1) {
      this.tone('sine', 210 * pitch, 520 * pitch, 0.11, 0.18);
      this.tone('sine', 520 * pitch, 170 * pitch, 0.22, 0.15, 0.1);
    },

    bark() {
      for (let i = 0; i < 2; i++) {
        const d = i * 0.17;
        this.tone('sawtooth', 420, 190, 0.11, 0.16, d);
        this.tone('triangle', 780, 330, 0.1, 0.14, d);
      }
    },

    zap() {
      for (let i = 0; i < 5; i++) this.tone('square', rand(900, 2200), rand(300, 900), 0.045, 0.06, i * 0.05);
    },

    whistle() {
      this.tone('sine', 600, 1450, 0.32, 0.14);
      this.tone('sine', 1450, 520, 0.36, 0.12, 0.34);
    },

    chime() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.bell(f, i * 0.055, 0.13));
    },

    fanfare() {
      [392, 523.25, 659.25, 783.99, 659.25, 783.99].forEach((f, i) => {
        this.tone('sawtooth', f, f, i === 5 ? 0.55 : 0.15, 0.075, i * 0.12);
        this.bell(f * 2, i * 0.12, 0.09);
      });
      // party blower
      this.tone('triangle', 320, 880, 0.5, 0.1, 0.72);
    },

    toggleMusic(on) {
      if (typeof MusicBox === 'undefined') return;
      if (on) MusicBox.start(this);
      else MusicBox.stop();
    }
  };

  // ---------------------------------------------------------------------
  // Characters runtime state
  // ---------------------------------------------------------------------
  const outfitsCache = new Map();
  function getBakedSprite(src) { return outfitsCache.get(src); }

  function initCast() {
    for (const def of CAST_DEFS) {
      const o = Object.assign({}, def, {
        outfitIndex: 0,
        ox: 0, oy: 0, vx: 0, vy: 0,
        angle: 0, va: 0,
        squash: 1, vsq: 0,
        hatAngle: 0, vHat: 0,
        excitement: 0,
        speech: null,
        hatOverride: null,
        blinkPhase: Math.random() * 10
      });
      cast.push(o);
    }
  }
  const byId = id => cast.find(c => c.id === id);

  function getOutfit(c) { return c.outfits[c.outfitIndex]; }

  function characterMetrics(c) {
    const o = getOutfit(c);
    const spr = getBakedSprite(o.src);
    if (!spr) return null;
    const h = c.drawH * (o.scaleH || 1);
    const w = h * (spr.iw / spr.ih);
    return { o, spr, w, h };
  }

  // Hit-test in character local space
  function hitCharacter(c, lx, ly) {
    const m = characterMetrics(c);
    if (!m) return false;
    // draw transform: translate(ox, oy) rotate(angle) scale(sq, sq) -> image drawn at (-w*pivotX, -h)
    const { w, h, spr } = m;
    const x = lx + w * m.o.pivotX;
    const y = ly + h;
    if (x < -4 || x > w + 4 || y < -4 || y > h + 4) return false;
    // convert into sprite canvas coords
    const sx = x / w * spr.iw + spr.pad;
    const sy = y / h * spr.ih + spr.pad;
    const mx = Math.floor(sx / spr.w * spr.hw);
    const my = Math.floor(sy / spr.h * spr.hh);
    const idx = (my * spr.hw + mx) * 4 + 3;
    return (spr.hit[idx] || 0) > 60;
  }

  // ---------------------------------------------------------------------
  // Particles: snow & glitter (pooled)
  // ---------------------------------------------------------------------
  const MAX_SNOW = 1350;
  const MAX_GLIT = 900;
  const TOTAL_P = MAX_SNOW + MAX_GLIT;
  const particles = new Array(TOTAL_P);
  for (let i = 0; i < TOTAL_P; i++) {
    particles[i] = {
      type: i < MAX_SNOW ? 'snow' : 'glitter',
      active: false, x: 0, y: 0, vx: 0, vy: 0, z: 1, size: 2,
      angle: 0, va: 0, phase: Math.random() * 100,
      colorIdx: i % 6, rest: 0, onGround: false, fade: 1
    };
  }

  function randomPointInGlobe(margin = 20) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * (R - margin);
    return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  }

  function spawnParticle(p, fromTop = true) {
    p.active = true;
    p.z = rand(0.58, 1.32);
    p.onGround = false;
    p.rest = 0;
    p.fade = 1;
    p.angle = Math.random() * Math.PI * 2;
    p.va = rand(-3, 3);
    if (fromTop) {
      // spawn near upper cap of the circle
      const x = rand(CX - R * 0.72, CX + R * 0.72);
      const dy = Math.sqrt(Math.max(10, (R - 12) * (R - 12) - (x - CX) * (x - CX)));
      p.x = x;
      p.y = CY - dy + rand(0, 40);
    } else {
      const [x, y] = randomPointInGlobe(15);
      p.x = x; p.y = y;
    }
    p.vx = rand(-20, 20);
    p.vy = rand(-10, 35);
    if (p.type === 'snow') p.size = rand(2.2, 5.8) * p.z;
    else p.size = rand(4.5, 10.5) * p.z;
  }

  // Prop bodies (tennis balls & festive flying props)
  const props = [];
  function addTennisBall(x, y, vx = 0, vy = 0) {
    if (props.filter(p => p.kind === 'ball').length >= 9) return;
    props.push({ kind: 'ball', x, y, vx, vy, r: 15, rot: Math.random() * 6, vrot: rand(-6, 6), life: 13 });
  }
  const restingBall = { x: 436, y: 824 };

  function addFlyingProp(kind, x, y) {
    props.push({ kind, x, y, vx: rand(-260, 260), vy: rand(-420, -140), r: 20, life: 4.5, rot: rand(-0.5, 0.5), vrot: rand(-4, 4), confetti: true });
  }

  // ---------------------------------------------------------------------
  // Scene physics state
  // ---------------------------------------------------------------------
  let snowVal = 45, glitterVal = 20;
  let customAccentSparkle = false;
  let gx = 0, gy = 0, gvx = 0, gvy = 0, gAngle = 0, gAngleV = 0;
  let shakeEnergy = 0;      // 0..~2
  let meter = 0;            // 0..100
  let megaCooldown = 0;
  let megaTimer = 0;
  let autoShakeTime = 0, autoShakePower = 0;
  let time = 0;
  let globalHatMode = 'festive';
  let showLabels = true;
  let lastChatter = 4;
  let snowAccum = 0;        // extra snowbank depth from settled flakes

  const pointer = {
    down: false, id: null,
    startX: 0, startY: 0, lastX: 0, lastY: 0, lastT: 0,
    moved: 0, downTime: 0
  };

  function snowSurfaceY(x) {
    // snowdrift mound across bottom of globe (stays above pedestal collar at y=762)
    const dx = (x - CX) / R;
    const base = 702 + 14 * dx * dx;
    return base - snowAccum - Math.sin((x - 200) * 0.011) * 3;
  }

  function triggerShake(power = 1, dur = 1.2, addMeter = 25) {
    AudioFX.init();
    autoShakeTime = Math.max(autoShakeTime, dur);
    autoShakePower = Math.max(autoShakePower, power);
    meter = clamp(meter + addMeter, 0, 100);
    gAngleV += rand(-3, 3) * power;
    cast.forEach(c => {
      c.vx += rand(-260, 260) * power;
      c.vy += rand(-360, -80) * power;
      c.va += rand(-8, 8) * power;
      c.vHat += rand(-14, 14) * power;
      c.excitement = Math.max(c.excitement, 0.7);
    });
    for (let i = 0; i < TOTAL_P; i++) {
      const p = particles[i];
      if (p.active && p.onGround) {
        p.onGround = false;
        p.vy = rand(-340, -120) * power;
        p.vx = rand(-220, 220) * power;
      }
    }
    AudioFX.clink();
    dismissHint();
  }

  function startMegaBlizzard() {
    megaTimer = 3.6;
    megaCooldown = 5.5;
    meter = 0;
    banner.textContent = pick(['🌪️ MEGA BLIZZARD!!', '❄️ SNOWPOCALYPSE!', '🚨 PURE FAMILY CHAOS!']);
    banner.classList.add('show');
    setTimeout(() => banner.classList.remove('show'), 3200);
    AudioFX.fanfare();
    showToast('🌪️ MEGA BLIZZARD! Foxie has lost the plot!');
    // launch tennis balls and themed flying props
    for (let i = 0; i < 7; i++) {
      addTennisBall(CX + rand(-150, 150), CY - 120 + rand(-40, 40), rand(-400, 400), rand(-350, 50));
    }
    for (let i = 0; i < 26; i++) {
      const kinds = ['burger', 'star', 'heart', 'spark'];
      addFlyingProp(kinds[i % 4], CX + rand(-160, 160), CY + rand(-120, 60));
    }
    // Everyone yells!
    cast.forEach((c, idx) => {
      setTimeout(() => say(c, pick(c.quotes), 2.8), idx * 340);
      c.vy -= rand(260, 480);
      c.vx += rand(-380, 380);
      c.va += rand(-10, 10);
    });
  }

  function say(c, text, dur = 2.8) {
    // limit simultaneous bubbles to 2
    const talking = cast.filter(x => x.speech && x !== c);
    if (talking.length >= 2) talking[0].speech = null;
    c.speech = { text, t: 0, dur };
  }

  let toastTimeout = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  let hintDismissed = false;
  function dismissHint() {
    if (hintDismissed) return;
    hintDismissed = true;
    document.getElementById('hintPill').style.opacity = '0.45';
  }

  function pokeCharacter(c, fromRoster = false) {
    AudioFX.init();
    c.excitement = 1;
    c.vy -= rand(320, 470);
    c.vx += rand(-170, 170);
    c.va += rand(-7, 7);
    c.vHat += rand(-18, 18);
    c.squash = 0.86; c.vsq = 2.5;

    say(c, pick(c.quotes), 3.1);

    // signature effects + sounds per family member
    const m = characterMetrics(c);
    const headX = c.hx + c.ox;
    const headY = c.hy + c.oy - c.drawH * 0.8;

    if (c.id === 'foxie') {
      AudioFX.bark();
      addTennisBall(c.hx + c.ox + 20, c.hy + c.oy - 40, rand(-300, 300), -380);
      // golden sparkle burst
      burstSparkles(headX, headY, 16);
    } else if (c.id === 'louis') {
      AudioFX.zap();
      for (let i = 0; i < 5; i++) addFlyingProp('spark', headX + rand(-30, 30), headY);
    } else if (c.id === 'holly') {
      AudioFX.clink();
      setTimeout(() => AudioFX.clink(), 110);
      for (let i = 0; i < 14; i++) addFlyingProp('foam', headX + rand(-40, 40), headY + 30);
    } else if (c.id === 'simon') {
      AudioFX.whistle();
      for (let i = 0; i < 5; i++) addFlyingProp('burger', headX, headY - 20);
    } else if (c.id === 'ruby') {
      AudioFX.chime();
      for (let i = 0; i < 14; i++) addFlyingProp(i % 2 ? 'heart' : 'star', headX, headY);
      burstSparkles(headX, headY, 22);
    }
    if (fromRoster) flashCastRow(c.id);
  }

  function flashCastRow(id) {
    const row = document.querySelector(`.cast-row[data-id="${id}"]`);
    if (!row) return;
    row.classList.remove('excited');
    void row.offsetWidth;
    row.classList.add('excited');
  }

  // Instant sparkle particles (short-lived, separate from ambient pool)
  const bursts = [];
  function burstSparkles(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(60, 280);
      bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1, maxLife: rand(0.6, 1.3), color: pick(getSparkleColors()) });
    }
  }
  function getSparkleColors() {
    if (customAccentSparkle) {
      return [accentColor, liquidColor, '#ffffff', accentColor, shadeColor(accentColor, 0.35), liquidColor];
    }
    return THEMES[themeIndex].sparkles;
  }

  // ---------------------------------------------------------------------
  // Update loop (physics)
  // ---------------------------------------------------------------------
  let lastFrame = performance.now();
  let prevGvx = 0, prevGvy = 0;
  const activeParticles = new Array(TOTAL_P);
  let nActiveParticles = 0;

  function update(dt) {
    time += dt;

    // Rainbow colour cycling
    if (rainbowMode) {
      const h = (time * 28) % 360;
      liquidColor = hslHex(h, 85, 60);
      accentColor = hslHex(h + 70, 95, 65);
      if (Math.floor(time * 20) % 2 === 0) {
        colorLiquid.value = liquidColor;
        colorAccent.value = accentColor;
        document.documentElement.style.setProperty('--liquid', liquidColor);
        document.documentElement.style.setProperty('--accent', accentColor);
      }
    }

    megaCooldown = Math.max(0, megaCooldown - dt);
    if (megaTimer > 0) {
      megaTimer -= dt;
      autoShakeTime = Math.max(autoShakeTime, 0.15);
      autoShakePower = 2.3;
      meter = 0;
    }

    // Automated shake acceleration (button / mega / phone)
    let axIn = 0, ayIn = 0;
    if (autoShakeTime > 0) {
      autoShakeTime -= dt;
      const p = autoShakePower * clamp(autoShakeTime * 3, 0, 1);
      axIn += (Math.sin(time * 53) * 2100 + Math.cos(time * 31.7) * 1500) * p;
      ayIn += (Math.cos(time * 61) * 2200 + Math.sin(time * 41.3) * 1300) * p;
      shakeEnergy = Math.min(2, shakeEnergy + p * dt * 5);
      if (autoShakeTime <= 0) autoShakePower = 0;
    }

    // Globe spring-damper (anchored to rest position, dragged towards pointer)
    let targetGX = 0, targetGY = 0;
    if (pointer.down) {
      targetGX = clamp((pointer.lastX - pointer.startX) * 0.32, -78, 78);
      targetGY = clamp((pointer.lastY - pointer.startY) * 0.32, -78, 78);
    }
    const kSpring = pointer.down ? 95 : 62;
    const damp = pointer.down ? 11 : 7.5;
    const axGlobe = (targetGX - gx) * kSpring - gvx * damp + axIn;
    const ayGlobe = (targetGY - gy) * kSpring - gvy * damp + ayIn;

    gvx += axGlobe * dt;
    gvy += ayGlobe * dt;
    gx += gvx * dt;
    gy += gvy * dt;

    // Tilt spring
    const targetAngle = clamp(-gvx * 0.0011 + (pointer.down ? (pointer.lastX - pointer.startX) * 0.0016 : 0), -0.26, 0.26);
    gAngleV += ((targetAngle - gAngle) * 70 - gAngleV * 8) * dt;
    gAngle += gAngleV * dt;

    // Inertial acceleration imparted onto water content
    const instAx = (gvx - prevGvx) / Math.max(dt, 0.001);
    const instAy = (gvy - prevGvy) / Math.max(dt, 0.001);
    prevGvx = gvx; prevGvy = gvy;
    const fluidAx = clamp(-instAx * 0.85, -6000, 6000);
    const fluidAy = clamp(-instAy * 0.85, -6000, 6000);

    // Shake energy & meter
    const speed = Math.hypot(gvx, gvy);
    shakeEnergy = Math.max(shakeEnergy * Math.exp(-dt * 1.7), Math.min(2, speed / 520));
    if (speed > 240) meter = clamp(meter + (speed / 650) * dt * 26, 0, 100);
    else meter = Math.max(0, meter - dt * (megaTimer > 0 ? 0 : 11));

    if (meter >= 99.5 && megaCooldown <= 0) startMegaBlizzard();

    // Swoosh audio
    AudioFX.updateSwoosh(shakeEnergy * 0.85 + (autoShakeTime > 0 ? 0.35 : 0));

    // --- Particles ---
    const activeSnowCount = Math.round(snowVal / 100 * MAX_SNOW * PERF_PARTICLE_SCALE);
    const activeGlitCount = Math.round(glitterVal / 100 * MAX_GLIT * PERF_PARTICLE_SCALE);
    const dragSnow = Math.exp(-2.1 * dt);
    const dragGlit = Math.exp(-1.6 * dt);
    const gravSnowDt = 68 * dt, gravGlitDt = 95 * dt;
    const swirlBase = gAngleV * 38, swirlAmp = shakeEnergy * 160;
    const turbAmp = shakeEnergy * 260, timeSway = time * 2.3;
    let settledNow = 0;
    nActiveParticles = 0;

    for (let i = 0; i < TOTAL_P; i++) {
      const p = particles[i];
      const isSnow = p.type === 'snow';
      const wantActive = isSnow ? i < activeSnowCount : (i - MAX_SNOW) < activeGlitCount;
      if (!wantActive) { p.active = false; continue; }
      if (!p.active) spawnParticle(p, Math.random() < 0.55);
      activeParticles[nActiveParticles++] = p;

      if (p.onGround) {
        p.rest += dt;
        // Shake wakes resting particles up!
        if (shakeEnergy > 0.22 || speed > 150) {
          p.onGround = false;
          p.vy = rand(-480, -120) * (0.6 + shakeEnergy * 0.5);
          p.vx = rand(-260, 260) * (0.6 + shakeEnergy * 0.5);
          p.rest = 0;
        } else if (p.rest > 5.5) {
          p.fade -= dt * 0.8;
          if (p.fade <= 0) { spawnParticle(p, true); }
          continue;
        } else {
          settledNow++;
          continue;
        }
      }

      // Gravity reduced by water buoyancy, drag, flutter, turbulence
      p.vy += (isSnow ? gravSnowDt : gravGlitDt);
      p.vx += fluidAx * dt * (0.65 / p.z);
      p.vy += fluidAy * dt * (0.65 / p.z);

      // Vortex swirl around globe center during shaking
      const dxC = p.x - CX, dyC = p.y - CY;
      const swirl = (swirlBase + swirlAmp * Math.sin(timeSway + dyC * 0.01));
      p.vx += (-dyC / R * swirl) * dt * 4.2;
      p.vy += (dxC / R * swirl) * dt * 2.6;

      // Gentle ambient flutter & turbulent curl (skip trig turbulence when calm!)
      const flutter = Math.sin(time * (1.6 + p.z) + p.phase) * 24;
      let turbX = 0, turbY = 0;
      if (shakeEnergy > 0.03) {
        turbX = Math.sin(p.y * 0.025 + time * 7) * Math.cos(p.x * 0.02 - time * 5) * turbAmp;
        turbY = Math.cos(p.x * 0.03 + time * 6) * (turbAmp * 0.69);
      }
      p.vx += (flutter + turbX) * dt;
      p.vy += turbY * dt * 0.5;

      // Fluid drag (precomputed per frame)
      const drag = isSnow ? dragSnow : dragGlit;
      p.vx *= drag; p.vy *= drag;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.va * dt * (1 + shakeEnergy * 3);

      // Circle glass wall collision (squared distance avoids hypot on every particle)
      const dx = p.x - CX, dy = p.y - CY;
      const maxD = R - 10;
      const d2 = dx * dx + dy * dy;
      if (d2 > maxD * maxD) {
        const dist = Math.sqrt(d2);
        const nx = dx / dist, ny = dy / dist;
        p.x = CX + nx * maxD;
        p.y = CY + ny * maxD;
        const vn = p.vx * nx + p.vy * ny;
        if (vn > 0) {
          p.vx -= 1.45 * vn * nx;
          p.vy -= 1.45 * vn * ny;
        }
      }

      // Snow surface landing
      const floorY = Math.min(746, snowSurfaceY(p.x));
      if (p.y >= floorY && p.vy >= -10) {
        p.y = floorY - rand(0, 3);
        p.onGround = true;
        p.rest = rand(0, 1.5); // staggered settle time
        p.vx = 0; p.vy = 0;
      }
    }

    snowAccum = lerp(snowAccum, Math.min(14, settledNow * 0.012), dt * 0.5);

    // --- Characters bobble physics ---
    for (const c of cast) {
      const k = c.isDog ? 130 : 85;   // spring stiffness back to home spot
      const d = 6.5;                  // damping (low enough for hilarious wobble)
      const stiffnessAngle = c.isDog ? 95 : 62;

      // inertial pseudo-forces from globe motion
      const fx = fluidAx * 0.26 + (-gx * 120) + Math.sin(time * 3.1 + c.hx) * 18;
      const fy = fluidAy * 0.26 - (gy + Math.max(0, gy)) * 40;

      c.vx += (-k * c.ox - d * c.vx) * dt + fx * dt;
      c.vy += (-k * 1.25 * c.oy - d * 1.15 * c.vy) * dt + fy * dt - 95 * dt; // slight gravity tug

      // Clamp offset so nobody leaves the glass or gets too far from home
      c.ox += c.vx * dt;
      c.oy += c.vy * dt;
      if (c.oy > 18) { c.oy = 18; if (c.vy > 120) { c.vsq = c.vy * 0.004; c.vy = -c.vy * 0.45; } else c.vy = 0; }
      if (c.oy < -235) { c.oy = -235; c.vy = Math.abs(c.vy) * 0.6; }
      c.ox = clamp(c.ox, -95, 95);

      // Angular spring around base
      const angTarget = clamp(-c.vx * 0.0024 - gAngle * 1.25, -0.85, 0.85);
      const wobbleForce = (angTarget - c.angle) * stiffnessAngle - c.va * 3.2;
      c.va += wobbleForce * dt;
      // extra shake torque
      c.va += (-gAngleV * 1.8 + rand(-1, 1) * shakeEnergy * 26) * dt * 3;
      c.angle += c.va * dt;
      c.angle = clamp(c.angle, -1.05, 1.05);

      // Hat secondary spring (floppy Santa tip / antlers)
      c.vHat += (-110 * c.hatAngle - 5.5 * c.vHat - c.va * 38) * dt;
      c.hatAngle += c.vHat * dt;
      c.hatAngle = clamp(c.hatAngle, -0.65, 0.65);

      // Squash & stretch spring
      c.vsq += ((1 - c.squash) * 180 - c.vsq * 11) * dt;
      c.squash += c.vsq * dt;
      c.squash = clamp(c.squash, 0.8, 1.2);

      c.excitement = Math.max(0, c.excitement - dt * 0.55);
      if (c.excitement > 0.2) {
        c.angle += Math.sin(time * 26 + c.hx) * 0.006 * c.excitement;
      }

      if (c.speech) {
        c.speech.t += dt;
        if (c.speech.t > c.speech.dur) c.speech = null;
      }
    }

    // Ambient chatter & occasional playful moments
    lastChatter -= dt;
    if (lastChatter <= 0) {
      lastChatter = rand(11, 19);
      if (shakeEnergy > 0.7) {
        const c = pick(cast);
        say(c, pick(['Aaaah my snowglobe legs!!', 'CHILL OUT!!', 'It’s snowing sideways!', 'FOXIE HAS THE ZOOMIES!']), 2.3);
      } else {
        const c = pick(cast);
        say(c, pick(c.ambient), 3.0);
      }
    }

    // Props physics
    for (let i = props.length - 1; i >= 0; i--) {
      const b = props[i];
      b.vy += (b.confetti ? 120 : 430) * dt;
      b.vx += fluidAx * dt * 0.45;
      b.vy += fluidAy * dt * 0.45;
      b.vx *= Math.exp(-1.5 * dt);
      b.vy *= Math.exp(-(b.confetti ? 1.8 : 0.4) * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vrot * dt;

      // keep inside glass
      const dx = b.x - CX, dy = b.y - CY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > R - b.r - 4) {
        const nx = dx / dist, ny = dy / dist;
        b.x = CX + nx * (R - b.r - 4);
        b.y = CY + ny * (R - b.r - 4);
        const vn = b.vx * nx + b.vy * ny;
        if (vn > 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; b.vx *= 0.85; }
      }
      const floorY = snowSurfaceY(b.x) - b.r * 0.5;
      if (b.y > floorY) {
        b.y = floorY;
        b.vy = -Math.abs(b.vy) * (b.kind === 'ball' ? 0.68 : 0.25);
        b.vx *= 0.88;
        if (Math.abs(b.vy) < 18) b.vy = 0;
      }
      if (b.life !== undefined) {
        b.life -= dt;
        if (b.life <= 0) props.splice(i, 1);
      }
    }

    // Foam rises instead of falls
    for (const b of props) {
      if (b.kind === 'foam') {
        b.vy -= 260 * dt; // counteract gravity -> float upward
        b.vx += Math.sin(time * 9 + b.x) * 90 * dt;
      }
    }

    // Resting tennis ball beside Foxie jiggles with shake
    restingBall.x = 436 + gx * 0.06 + Math.sin(time * 37) * shakeEnergy * 6;
    restingBall.y = snowSurfaceY(436) - 10 + Math.min(0, Math.cos(time * 41) * shakeEnergy * -14);

    // Bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.vy += 180 * dt; b.vx *= Math.exp(-2 * dt);
      b.life -= dt / b.maxLife;
      if (b.life <= 0) bursts.splice(i, 1);
    }

    updateMeterUI();
  }

  // ---------------------------------------------------------------------
  // Rendering — Inside the snow globe
  // ---------------------------------------------------------------------

  // Cached static background inside globe (mountains, bridge, trees, hills)
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 900; bgCanvas.height = 900;
  let bgDirty = true;

  function drawPine(g, x, yBase, h, w, dark) {
    // snowy pine tree
    g.save();
    g.translate(x, yBase);
    const layers = 3;
    for (let i = 0; i < layers; i++) {
      const yy = -h * (0.1 + i * 0.26);
      const hh = h * (0.52 - i * 0.1);
      const ww = w * (1 - i * 0.24);
      g.fillStyle = dark ? '#234b4a' : '#2d6660';
      g.beginPath();
      g.moveTo(0, yy - hh);
      g.lineTo(ww * 0.5, yy);
      g.lineTo(-ww * 0.5, yy);
      g.closePath();
      g.fill();
      // snow cap
      g.fillStyle = 'rgba(240, 249, 255, 0.88)';
      g.beginPath();
      g.moveTo(0, yy - hh);
      g.lineTo(ww * 0.30, yy - hh * 0.40);
      g.quadraticCurveTo(ww * 0.1, yy - hh * 0.5, 0, yy - hh * 0.36);
      g.quadraticCurveTo(-ww * 0.12, yy - hh * 0.52, -ww * 0.30, yy - hh * 0.40);
      g.closePath();
      g.fill();
    }
    // trunk
    g.fillStyle = '#4a3228';
    g.fillRect(-w * 0.05, -h * 0.1, w * 0.1, h * 0.12);
    g.restore();
  }

  function buildStaticBackdrop() {
    const g = bgCanvas.getContext('2d');
    g.clearRect(0, 0, 900, 900);
    // Draw in logical 1000x1000 coords scaled by 0.9 (bgCanvas is 900x900, logical origin -50,-50)
    g.save();
    g.scale(0.9, 0.9);
    g.translate(50, 50);

    // Distant Half Dome & Yosemite mountains
    g.fillStyle = 'rgba(135, 165, 205, 0.42)';
    g.beginPath();
    g.moveTo(110, 650);
    g.lineTo(200, 520); g.lineTo(265, 550);
    g.lineTo(335, 460); // ridge up
    g.quadraticCurveTo(390, 425, 425, 455); // Half Dome rounded shoulder!
    g.lineTo(448, 560);
    g.lineTo(530, 500);
    g.lineTo(640, 575);
    g.lineTo(730, 505); g.lineTo(865, 640);
    g.closePath();
    g.fill();
    // snow highlights on peaks
    g.fillStyle = 'rgba(245, 251, 255, 0.55)';
    g.beginPath();
    g.moveTo(335, 460); g.quadraticCurveTo(390, 425, 425, 455); g.lineTo(412, 478);
    g.quadraticCurveTo(385, 455, 362, 476); g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(182, 542); g.lineTo(200, 520); g.lineTo(224, 535); g.lineTo(205, 536); g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(706, 532); g.lineTo(730, 505); g.lineTo(758, 530); g.closePath(); g.fill();

    // Golden Gate Bridge silhouette (international orange, softened in mist)
    const bridgeCol = 'rgba(224, 92, 68, 0.88)';
    const deckY = 636;
    const t1x = 228, t2x = 412, towerTop = 505;
    g.strokeStyle = bridgeCol;
    g.fillStyle = bridgeCol;
    g.lineWidth = 5;
    // towers
    for (const tx of [t1x, t2x]) {
      g.fillRect(tx - 10, towerTop, 6, deckY + 60 - towerTop);
      g.fillRect(tx + 4, towerTop, 6, deckY + 60 - towerTop);
      for (let y = towerTop + 14; y < deckY - 4; y += 22) g.fillRect(tx - 10, y, 20, 4.5);
    }
    // main deck
    g.fillRect(130, deckY, 410, 7);
    // suspension cables (parabolic curves)
    g.lineWidth = 3.2;
    const cable = (x0, y0, x1, y1, sag) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2, y1 + sag, x1, y1);
      g.stroke();
    };
    // left side span
    cable(130, 612, t1x, towerTop + 6, 18);
    // center span hangs between tower tops
    g.beginPath();
    g.moveTo(t1x, towerTop + 6);
    g.quadraticCurveTo((t1x + t2x) / 2, deckY - 4, t2x, towerTop + 6);
    g.stroke();
    cable(t2x, towerTop + 6, 540, 614, 18);
    // vertical suspenders
    g.lineWidth = 1.4;
    for (let x = t1x + 8; x < t2x - 4; x += 12) {
      const u = (x - t1x) / (t2x - t1x);
      const cy = (1 - u) * (1 - u) * (towerTop + 6) + 2 * (1 - u) * u * (deckY - 4) + u * u * (towerTop + 6);
      g.beginPath(); g.moveTo(x, cy); g.lineTo(x, deckY); g.stroke();
    }

    // Back snow hill
    const hillGrad = g.createLinearGradient(0, 640, 0, 820);
    hillGrad.addColorStop(0, '#f4faff');
    hillGrad.addColorStop(1, '#cfe4f7');
    g.fillStyle = hillGrad;
    g.beginPath();
    g.moveTo(100, 800);
    g.quadraticCurveTo(290, 668, 510, 684);
    g.quadraticCurveTo(730, 670, 900, 800);
    g.closePath();
    g.fill();

    // Snowy pines flanking the family (left & right clusters)
    const pines = [
      [160, 726, 130, 68, true], [196, 720, 96, 52, false], [130, 748, 95, 52, false],
      [812, 722, 134, 70, true], [858, 748, 105, 56, true], [785, 726, 88, 46, false],
      [236, 706, 64, 34, false], [762, 704, 66, 36, false]
    ];
    pines.forEach(p => drawPine(g, ...p));

    g.restore();
    bgDirty = false;
  }

  // Cached wooden pedestal & brass nameplate
  const pedestalCanvas = document.createElement('canvas');
  pedestalCanvas.width = 1000; pedestalCanvas.height = 1000;

  function buildPedestal() {
    const g = pedestalCanvas.getContext('2d');
    g.clearRect(0, 0, 1000, 1000);

    // Soft table shadow under base
    g.save();
    g.filter = 'blur(14px)';
    g.fillStyle = 'rgba(0, 0, 0, 0.55)';
    g.beginPath();
    g.ellipse(500, 968, 330, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Neck below glass (gold collar cradling the bottom of the sphere)
    const collarGrad = g.createLinearGradient(140, 0, 860, 0);
    collarGrad.addColorStop(0, '#6e4c12');
    collarGrad.addColorStop(0.22, '#d9ae4f');
    collarGrad.addColorStop(0.38, '#fff3c4');
    collarGrad.addColorStop(0.55, '#e5c167');
    collarGrad.addColorStop(0.82, '#9e7526');
    collarGrad.addColorStop(1, '#573b0d');
    g.fillStyle = collarGrad;
    g.beginPath();
    g.moveTo(303, 762);
    g.lineTo(697, 762);
    g.quadraticCurveTo(710, 792, 776, 806);
    g.lineTo(224, 806);
    g.quadraticCurveTo(290, 792, 303, 762);
    g.closePath();
    g.fill();

    // Main turned mahogany base silhouette
    g.save();
    g.beginPath();
    g.moveTo(220, 800);
    g.bezierCurveTo(164, 828, 128, 876, 136, 926);
    g.bezierCurveTo(140, 958, 200, 978, 500, 980);
    g.bezierCurveTo(800, 978, 860, 958, 864, 926);
    g.bezierCurveTo(872, 876, 836, 828, 780, 800);
    g.closePath();
    g.clip();

    const wood = g.createLinearGradient(128, 0, 872, 0);
    wood.addColorStop(0, '#2b130b');
    wood.addColorStop(0.14, '#5a2817');
    wood.addColorStop(0.32, '#8b4325');
    wood.addColorStop(0.43, '#a5532f');
    wood.addColorStop(0.62, '#76341d');
    wood.addColorStop(0.85, '#471d10');
    wood.addColorStop(1, '#210d06');
    g.fillStyle = wood;
    g.fillRect(110, 785, 780, 205);

    // vertical grain curves
    for (let i = 0; i < 26; i++) {
      const x0 = 140 + i * 28;
      g.strokeStyle = i % 2 ? 'rgba(40, 15, 6, 0.22)' : 'rgba(255, 175, 110, 0.10)';
      g.lineWidth = 2 + (i % 3);
      g.beginPath();
      g.moveTo(x0, 795);
      g.bezierCurveTo(x0 - 14, 845, x0 + 14, 910, x0 - 6, 982);
      g.stroke();
    }
    // glossy varnish sheen
    const sheen = g.createLinearGradient(160, 0, 380, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,225,190,0.14)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen;
    g.fillRect(150, 796, 230, 180);

    // Brass bottom band
    g.fillStyle = collarGrad;
    g.fillRect(125, 938, 750, 16);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(125, 939, 750, 2);
    g.restore();

    // Brass nameplate
    g.save();
    g.translate(500, 876);
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 4;
    const plateGrad = g.createLinearGradient(-240, -38, 240, 38);
    plateGrad.addColorStop(0, '#8d651f');
    plateGrad.addColorStop(0.25, '#f3d27a');
    plateGrad.addColorStop(0.5, '#fff0bd');
    plateGrad.addColorStop(0.75, '#d4a849');
    plateGrad.addColorStop(1, '#7c5718');
    g.fillStyle = plateGrad;
    roundRect(g, -244, -40, 488, 80, 16);
    g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = '#6e4b13';
    g.lineWidth = 2.5;
    roundRect(g, -235, -32, 470, 64, 12);
    g.stroke();

    // Rivets
    for (const rx of [-224, 224]) {
      for (const ry of [-24, 24]) {
        g.fillStyle = '#7b5719';
        g.beginPath(); g.arc(rx, ry, 3.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffe9a8';
        g.beginPath(); g.arc(rx - 0.8, ry - 0.8, 1.6, 0, Math.PI * 2); g.fill();
      }
    }

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 28px Cinzel, Georgia, serif';
    g.fillStyle = 'rgba(255, 250, 220, 0.7)';
    g.fillText('Foxie & The Humans', 0, -10 + 1.5);
    g.fillStyle = '#3b2407';
    g.fillText('Foxie & The Humans', 0, -10);
    g.font = '600 13px Fredoka, sans-serif';
    g.fillStyle = '#4d310b';
    g.fillText('The Rumbleskins wish you a merry xmas and a great 2027', 0, 20);
    g.restore();
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // Fairy string lights points (fixed arc near top of globe)
  const glowCache = new Map();
  function getGlowSprite(col) {
    if (glowCache.has(col)) return glowCache.get(col);
    const s = 64;
    const c = document.createElement('canvas');
    c.width = s; c.height = s;
    const gg = c.getContext('2d');
    const grad = gg.createRadialGradient(s/2, s/2, 0, s/2, s/2, s/2);
    grad.addColorStop(0, rgba(col, 0.85));
    grad.addColorStop(0.3, rgba(col, 0.45));
    grad.addColorStop(1, rgba(col, 0));
    gg.fillStyle = grad;
    gg.fillRect(0, 0, s, s);
    glowCache.set(col, c);
    return c;
  }

  const fairyBulbs = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = lerp(CX - 275, CX + 275, u);
    const y = 145 + Math.sin(u * Math.PI) * 62;
    fairyBulbs.push({ x, y, phase: Math.random() * 6.28, hueIdx: i % 4 });
  }

  function drawFairyLights(g) {
    g.save();
    g.strokeStyle = 'rgba(40, 70, 55, 0.85)';
    g.lineWidth = 2.5;
    g.beginPath();
    fairyBulbs.forEach((b, i) => {
      if (i === 0) g.moveTo(b.x, b.y - 7);
      else {
        const prev = fairyBulbs[i - 1];
        const mx = (prev.x + b.x) / 2;
        const my = (prev.y + b.y) / 2 + 6;
        g.quadraticCurveTo(mx, my - 7, b.x, b.y - 7);
      }
    });
    g.stroke();
    const bulbColors = [accentColor, '#ff6b7a', '#8ef6e4', '#fff3b0'];
    fairyBulbs.forEach((b) => {
      const col = bulbColors[b.hueIdx];
      const tw = 0.65 + 0.35 * Math.sin(time * 3.5 + b.phase);
      g.globalAlpha = tw;
      const spr = getGlowSprite(col);
      g.drawImage(spr, b.x - 17, b.y - 17, 34, 34);
      g.fillStyle = col;
      g.beginPath(); g.ellipse(b.x, b.y, 4.2, 6, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      g.fillStyle = '#4b5c48';
      g.fillRect(b.x - 2, b.y - 9, 4, 3);
    });
    g.restore();
  }

  // Hats — drawn in local coordinates of head top center
  function drawHat(g, style, w, flop) {
    if (style === 'none') return;
    g.save();
    if (style === 'santa') {
      // red cone
      g.save();
      g.beginPath();
      g.moveTo(-w * 0.52, 0);
      g.bezierCurveTo(-w * 0.44, -w * 0.55, w * 0.12 + flop * w * 0.35, -w * 0.85, w * 0.36 + flop * w * 0.6, -w * 0.72);
      g.bezierCurveTo(w * 0.34 + flop * w * 0.4, -w * 0.42, w * 0.48, -w * 0.18, w * 0.52, 0);
      g.closePath();
      const redGrad = g.createLinearGradient(-w * 0.4, -w * 0.6, w * 0.5, 0);
      redGrad.addColorStop(0, '#ff4b58');
      redGrad.addColorStop(0.6, '#e01e2f');
      redGrad.addColorStop(1, '#a91222');
      g.fillStyle = redGrad;
      g.fill();
      // white fold highlight
      g.strokeStyle = 'rgba(255,255,255,0.22)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-w * 0.3, -w * 0.12);
      g.quadraticCurveTo(w * 0.05, -w * 0.42, w * 0.28 + flop * w * 0.4, -w * 0.64);
      g.stroke();
      g.restore();

      // fluffy pom-pom at tip
      const px = w * 0.38 + flop * w * 0.64, py = -w * 0.73;
      const pomG = g.createRadialGradient(px - 3, py - 4, 1, px, py, w * 0.16);
      pomG.addColorStop(0, '#ffffff');
      pomG.addColorStop(1, '#d6e4f0');
      g.fillStyle = pomG;
      g.beginPath(); g.arc(px, py, w * 0.15, 0, Math.PI * 2); g.fill();

      // fur brim
      g.fillStyle = '#f8fbff';
      roundRect(g, -w * 0.57, -w * 0.09, w * 1.14, w * 0.25, w * 0.12);
      g.fill();
      g.fillStyle = 'rgba(190, 212, 235, 0.55)';
      g.beginPath(); g.ellipse(0, w * 0.11, w * 0.49, w * 0.05, 0, 0, Math.PI); g.fill();
      // fur bumps
      g.fillStyle = '#ffffff';
      for (let i = -4; i <= 4; i++) {
        g.beginPath();
        g.arc(i * w * 0.122, w * 0.11 + (i % 2) * 1.4, w * 0.068, 0, Math.PI * 2);
        g.fill();
      }
    } else if (style === 'reindeer') {
      // two branching antlers
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const dir of [-1, 1]) {
        g.save();
        g.translate(dir * w * 0.26, 0);
        g.rotate(dir * (-0.15 + flop * 0.4));
        const drawBranch = (lw, col) => {
          g.strokeStyle = col;
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(dir * w * 0.2, -w * 0.32, dir * w * 0.34, -w * 0.78);
          g.stroke();
          // tines
          g.beginPath();
          g.moveTo(dir * w * 0.11, -w * 0.22);
          g.lineTo(dir * w * 0.02, -w * 0.52);
          g.moveTo(dir * w * 0.22, -w * 0.45);
          g.lineTo(dir * w * 0.44, -w * 0.56);
          g.moveTo(dir * w * 0.29, -w * 0.62);
          g.lineTo(dir * w * 0.2, -w * 0.88);
          g.stroke();
        };
        drawBranch(w * 0.11, '#6e3f1d');
        drawBranch(w * 0.065, '#a86b3c');
        g.restore();
      }
      // tiny holly leaves / red bauble between antlers
      g.fillStyle = '#2dc653';
      g.beginPath(); g.ellipse(-7, -w * 0.12, 8, 4.5, -0.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(7, -w * 0.12, 8, 4.5, 0.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff2e44';
      g.beginPath(); g.arc(0, -w * 0.1, w * 0.085, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath(); g.arc(-w * 0.025, -w * 0.13, w * 0.026, 0, Math.PI * 2); g.fill();
    } else if (style === 'elf') {
      g.beginPath();
      g.moveTo(-w * 0.54, 0);
      g.bezierCurveTo(-w * 0.4, -w * 0.6, w * 0.1 + flop * w * 0.3, -w * 0.92, -w * 0.42 + flop * w * 0.7, -w * 0.76);
      g.bezierCurveTo(-w * 0.12, -w * 0.42, w * 0.42, -w * 0.22, w * 0.54, 0);
      g.closePath();
      const eg = g.createLinearGradient(-w * 0.4, -w * 0.6, w * 0.5, 0);
      eg.addColorStop(0, '#52e074');
      eg.addColorStop(1, '#169c46');
      g.fillStyle = eg;
      g.fill();
      // bell
      const bx = -w * 0.44 + flop * w * 0.7, by = -w * 0.74;
      g.fillStyle = '#ffd166';
      g.beginPath(); g.arc(bx, by, w * 0.13, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9c6f0e';
      g.beginPath(); g.arc(bx, by + w * 0.05, w * 0.03, 0, Math.PI * 2); g.fill();
      // red band
      g.fillStyle = '#ef233c';
      roundRect(g, -w * 0.58, -w * 0.06, w * 1.16, w * 0.22, w * 0.08);
      g.fill();
    } else if (style === 'crown') {
      const grad = g.createLinearGradient(0, -w * 0.55, 0, w * 0.1);
      grad.addColorStop(0, '#fff3b0');
      grad.addColorStop(0.5, '#f4c430');
      grad.addColorStop(1, '#b8860b');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-w * 0.52, w * 0.06);
      g.lineTo(-w * 0.58, -w * 0.44);
      g.lineTo(-w * 0.28, -w * 0.2);
      g.lineTo(0, -w * 0.58);
      g.lineTo(w * 0.28, -w * 0.2);
      g.lineTo(w * 0.58, -w * 0.44);
      g.lineTo(w * 0.52, w * 0.06);
      g.closePath();
      g.fill();
      g.strokeStyle = '#8d6309';
      g.lineWidth = 1.5;
      g.stroke();
      const jewels = ['#ff4d6d', '#4fb3ff', '#a855f7'];
      [-0.3, 0, 0.3].forEach((jx, i) => {
        g.fillStyle = jewels[i];
        g.beginPath(); g.arc(jx * w, -w * 0.05, w * 0.065, 0, Math.PI * 2); g.fill();
      });
    }
    g.restore();
  }

  function resolveHatStyle(c) {
    if (c.hatOverride) return c.hatOverride;
    const o = getOutfit(c);
    if (globalHatMode === 'none') return 'none';
    if (globalHatMode === 'santa') return 'santa';
    if (globalHatMode === 'festive') return o.noSanta ? 'none' : (c.isDog ? 'reindeer' : 'santa');
    return globalHatMode; // 'reindeer', 'elf', 'crown'
  }

  function drawCharacter(g, c) {
    const m = characterMetrics(c);
    if (!m) return;
    const { o, spr, w, h } = m;

    // shadow on snow at home position
    const sx = c.hx + c.ox * 0.7;
    const sy = snowSurfaceY(c.hx + c.ox) + 4;
    const shadowAlpha = clamp(0.26 - c.oy * 0.0008, 0.08, 0.28);
    g.save();
    g.fillStyle = `rgba(40, 75, 120, ${shadowAlpha})`;
    g.beginPath();
    g.ellipse(sx, sy, w * 0.3, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.save();
    g.translate(c.hx + c.ox, c.hy + c.oy);
    g.rotate(c.angle + c.va * 0.012);
    g.scale(1 / Math.sqrt(c.squash), c.squash);

    // draw sprite (pad included in sprite canvas)
    const drawW = w * (spr.w / spr.iw);
    const drawH = h * (spr.h / spr.ih);
    const padScaleX = drawW / spr.w * spr.pad;
    const padScaleY = drawH / spr.h * spr.pad;
    const drawX = -w * o.pivotX - padScaleX;
    const drawY = -h - padScaleY;
    g.drawImage(spr.canvas, drawX, drawY, drawW, drawH);

    // Hat anchored at head top
    const hatStyle = resolveHatStyle(c);
    const hatW = h * o.hatScale;
    const hxLocal = (o.hatX - o.pivotX) * w;
    const hyLocal = o.hatYFrac !== undefined
      ? -h + o.hatYFrac * h
      : -h + (o.topY || 0.005) * h + hatW * 0.03;
    g.save();
    g.translate(hxLocal, hyLocal);
    g.rotate(c.hatAngle * 0.55 - 0.08);
    // Santa hat flops opposite to tilt; antlers etc use flop
    drawHat(g, hatStyle, hatW, c.hatAngle * 1.6);
    g.restore();

    // Ruby friendship bracelet halo when excited!
    if (c.id === 'ruby' && c.excitement > 0.15) {
      g.save();
      g.globalAlpha = clamp(c.excitement, 0, 1);
      g.translate(hxLocal, hyLocal - hatW * 0.9);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + time * 3;
        g.fillStyle = THEMES[themeIndex].sparkles[i % 5];
        g.beginPath();
        g.arc(Math.cos(a) * 34, Math.sin(a) * 10, 4.2, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    // Louis solder sparks when excited
    if (c.id === 'louis' && c.excitement > 0.2 && Math.random() < 0.45) {
      g.save();
      g.strokeStyle = '#a5f3fc';
      g.lineWidth = 2.2;
      const sx0 = hxLocal + 30, sy0 = -h * 0.45;
      g.beginPath();
      let x = sx0, y = sy0;
      g.moveTo(x, y);
      for (let i = 0; i < 4; i++) {
        x += rand(-16, 16); y -= rand(8, 22);
        g.lineTo(x, y);
      }
      g.stroke();
      g.restore();
    }

    g.restore();
  }

  const SIGN_POS = {
    louis: [300, 717], simon: [388, 729], foxie: [496, 737], ruby: [604, 746], holly: [694, 717]
  };
  function drawNameSign(g, c) {
    if (!showLabels) return;
    const [sx, sy] = SIGN_POS[c.id] || [c.hx, 728];
    const label = c.name.toUpperCase();
    g.save();
    g.translate(sx, sy);
    g.rotate(c.isDog ? 0.05 : (c.hx < CX ? -0.04 : 0.04));
    // wooden post
    g.fillStyle = '#5b341b';
    g.fillRect(-3, 0, 6, 16);
    // sign board
    g.font = '600 12.5px Fredoka, sans-serif';
    const tw = g.measureText(label).width + 16;
    g.fillStyle = '#9c5d32';
    roundRect(g, -tw / 2, -15, tw, 22, 5);
    g.fill();
    g.fillStyle = '#b97846';
    roundRect(g, -tw / 2 + 2, -13, tw - 4, 16, 4);
    g.fill();
    // snow on top edge
    g.fillStyle = '#f5faff';
    roundRect(g, -tw / 2 - 1, -16, tw + 2, 5, 3);
    g.fill();
    g.fillStyle = '#2d1a0c';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, 0, -2);
    g.restore();
  }

  function drawTennisBall(g, x, y, r, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    const grad = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#eeff6b');
    grad.addColorStop(1, '#a8c822');
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#faffea';
    g.lineWidth = Math.max(1.5, r * 0.15);
    g.beginPath(); g.arc(-r * 0.75, 0, r * 0.95, -0.7, 0.7); g.stroke();
    g.beginPath(); g.arc(r * 0.75, 0, r * 0.95, Math.PI - 0.7, Math.PI + 0.7); g.stroke();
    g.restore();
  }

  function drawFlyingProp(g, b) {
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.rot);
    const fade = b.life !== undefined ? clamp(b.life, 0, 1) : 1;
    g.globalAlpha = fade;
    if (b.kind === 'ball') {
      drawTennisBall(g, 0, 0, b.r, 0);
    } else if (b.kind === 'foam') {
      g.fillStyle = 'rgba(255, 250, 228, 0.88)';
      g.beginPath(); g.arc(0, 0, rand(5, 7), 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(230, 180, 80, 0.6)';
      g.lineWidth = 1;
      g.stroke();
    } else if (b.kind === 'burger') {
      g.fillStyle = '#e69f45';
      roundRect(g, -14, -10, 28, 8, 5); g.fill();
      g.fillStyle = '#5c2d12';
      roundRect(g, -15, -2, 30, 5, 2); g.fill();
      g.fillStyle = '#7ed957';
      roundRect(g, -14, 3, 28, 3, 1); g.fill();
      g.fillStyle = '#f2b35c';
      roundRect(g, -13, 6, 26, 5, 3); g.fill();
    } else if (b.kind === 'heart') {
      g.fillStyle = '#ff6bb5';
      g.beginPath();
      g.moveTo(0, 8);
      g.bezierCurveTo(-14, -2, -10, -13, 0, -6);
      g.bezierCurveTo(10, -13, 14, -2, 0, 8);
      g.fill();
    } else if (b.kind === 'star') {
      g.fillStyle = '#ffd166';
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 12 : 5;
        const a = i * Math.PI / 5 - Math.PI / 2;
        i === 0 ? g.moveTo(Math.cos(a) * r, Math.sin(a) * r) : g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath(); g.fill();
    } else if (b.kind === 'spark') {
      g.strokeStyle = '#67e8f9';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-8, -10); g.lineTo(2, -2); g.lineTo(-4, 2); g.lineTo(9, 11);
      g.stroke();
    }
    g.restore();
  }

  function drawParticlesLayer(g, front) {
    const sparkColors = getSparkleColors();
    let curAlpha = 1;
    g.globalAlpha = 1;
    for (let i = 0; i < nActiveParticles; i++) {
      const p = activeParticles[i];
      const isFront = p.z >= 1.0;
      if (isFront !== front) continue;
      if (p.type === 'snow') {
        const s = p.size * 2.4;
        // quantize alpha to 8 steps so globalAlpha rarely needs updating
        const a = Math.round(p.fade * (0.72 + p.z * 0.2) * 8) / 8;
        if (a !== curAlpha) { g.globalAlpha = a; curAlpha = a; }
        g.drawImage(snowSprite, p.x - s / 2, p.y - s / 2, s, s);
      } else {
        const tw = 0.55 + 0.45 * Math.sin(time * 13 + p.phase);
        const s = p.size * (0.7 + 0.65 * tw);
        const a = Math.round(p.fade * (0.55 + 0.45 * tw) * 8) / 8;
        if (a !== curAlpha) { g.globalAlpha = a; curAlpha = a; }
        const col = rainbowMode
          ? hslHex(Math.round(((p.colorIdx * 60 + time * 90) % 360) / 15) * 15, 95, 70)
          : sparkColors[p.colorIdx % sparkColors.length];
        const spr = getSparkleSprite(col);
        g.drawImage(spr, p.x - s, p.y - s, s * 2, s * 2);
      }
    }
    g.globalAlpha = 1;
  }

  let glassRimCanvas = null;
  function drawGlassOverlay(g) {
    g.save();
    g.beginPath();
    g.arc(CX, CY, R, 0, Math.PI * 2);
    g.clip();

    // Liquid tint wash across everything inside
    g.fillStyle = rgba(liquidColor, 0.10);
    g.fillRect(CX - R, CY - R, R * 2, R * 2);

    // Inner rim shadow & refraction ring (pre-baked for speed)
    if (!glassRimCanvas) {
      glassRimCanvas = document.createElement('canvas');
      glassRimCanvas.width = 800; glassRimCanvas.height = 800;
      const rg = glassRimCanvas.getContext('2d');
      const rim = rg.createRadialGradient(400, 400, 400 * 0.72, 400, 400, 400);
      rim.addColorStop(0, 'rgba(8, 20, 40, 0)');
      rim.addColorStop(0.78, 'rgba(30, 60, 100, 0.06)');
      rim.addColorStop(0.94, 'rgba(10, 30, 60, 0.26)');
      rim.addColorStop(1, 'rgba(5, 14, 30, 0.50)');
      rg.fillStyle = rim;
      rg.fillRect(0, 0, 800, 800);
    }
    g.drawImage(glassRimCanvas, CX - R, CY - R, R * 2, R * 2);

    // Big curved window reflection (upper-left)
    g.save();
    g.translate(CX, CY);
    g.rotate(-0.68);
    const refl = g.createLinearGradient(0, -R * 0.96, 0, -R * 0.68);
    refl.addColorStop(0, 'rgba(255,255,255,0.34)');
    refl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = refl;
    g.beginPath();
    g.ellipse(-R * 0.22, -R * 0.84, R * 0.62, R * 0.13, -0.12, Math.PI, Math.PI * 2);
    g.fill();

    // Sharp highlight arc on left
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, 0, R * 0.91, Math.PI * 1.12, Math.PI * 1.34);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, R * 0.88, Math.PI * 1.14, Math.PI * 1.26);
    g.stroke();

    // Bottom-right bounce light
    g.strokeStyle = 'rgba(200, 240, 255, 0.28)';
    g.lineWidth = 12;
    g.beginPath();
    g.arc(0, 0, R * 0.9, Math.PI * 0.13, Math.PI * 0.33);
    g.stroke();

    // Little specular dots
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath(); g.ellipse(-R * 0.68, -R * 0.44, 9, 5, -0.9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(-R * 0.62, -R * 0.54, 4, 2.6, -0.9, 0, Math.PI * 2); g.fill();
    g.restore();

    g.restore();

    // Crisp glass rim stroke outside clip
    g.save();
    g.strokeStyle = 'rgba(215, 240, 255, 0.55)';
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(CX, CY, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = rgba(liquidColor, 0.3);
    g.lineWidth = 7;
    g.beginPath(); g.arc(CX, CY, R + 3, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  function drawBubbles(g) {
    const active = cast.filter(c => c.speech).slice(0, 2);
    if (!active.length) return;
    g.save();
    active.forEach((c, idx) => {
      const sp = c.speech;
      const fadeIn = clamp(sp.t / 0.18, 0, 1);
      const fadeOut = clamp((sp.dur - sp.t) / 0.4, 0, 1);
      const a = Math.min(fadeIn, fadeOut);
      g.globalAlpha = a;

      const m = characterMetrics(c);
      const headX = c.hx + c.ox + (m ? (getOutfit(c).hatX - getOutfit(c).pivotX) * m.w : 0);
      const headTop = c.hy + c.oy - (m ? m.h : c.drawH);

      g.font = '600 20px Fredoka, sans-serif';
      const maxW = 290;
      const words = sp.text.split(' ');
      const lines = [];
      let line = '';
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (g.measureText(test).width > maxW - 34 && line) {
          lines.push(line); line = word;
        } else line = test;
      }
      if (line) lines.push(line);

      let bw = 0;
      for (const l of lines) bw = Math.max(bw, g.measureText(l).width);
      bw += 34;
      const bh = lines.length * 24 + 16;

      // Keep bubbles in the open upper sky band so faces & hats are never covered!
      const rowSlot = active.length > 1 ? (idx === 0 ? 0 : 1) : (c.isDog ? 0 : 0);
      const slotY = [222, 300][rowSlot];
      let by = Math.max(slotY, Math.min(slotY, headTop - bh - 30));
      const centerTarget = clamp(headX, CX - 150, CX + 150);
      let bx = clamp(centerTarget - bw / 2, CX - 235, CX + 235 - bw);

      // curved pointer tail aiming toward speaker's head
      const bubbleAttachX = clamp(headX, bx + 30, bx + bw - 30);

      g.fillStyle = '#fffdf6';
      g.strokeStyle = c.bubbleColor || accentColor;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(bubbleAttachX - 10, by + bh - 1);
      const tailAimX = lerp(bubbleAttachX, headX, 0.45);
      g.quadraticCurveTo(tailAimX - 6, by + bh + 12, lerp(bubbleAttachX, headX, 0.42), by + bh + 20);
      g.quadraticCurveTo(tailAimX + 8, by + bh + 10, bubbleAttachX + 12, by + bh - 1);
      g.closePath();
      g.fill();
      g.stroke();

      roundRect(g, bx, by, bw, bh, 16);
      g.fillStyle = '#fffdf6';
      g.fill();
      g.stroke();

      g.fillStyle = '#1d2a44';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      lines.forEach((l, i) => {
        g.fillText(l, bx + bw / 2, by + 21 + i * 24);
      });
    });
    g.restore();
  }

  function getViewMetrics() {
    const dpr = Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.25 : 1.6);
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width * dpr));
    const ch = Math.max(1, Math.round(rect.height * dpr));
    const portrait = rect.height > rect.width * 1.05;
    const fitW = portrait ? 800 : 1040;
    const fitH = portrait ? 980 : 1040;
    const scale = Math.min(cw / fitW, ch / fitH);
    const cxL = 500, cyL = portrait ? 536 : 488;
    const ox = cw / 2 - cxL * scale;
    const oy = ch / 2 - cyL * scale;
    return { rect, dpr, cw, ch, scale, ox, oy };
  }

  let tableGlowKey = '', tableGlowGrad = null;
  function render() {
    const vm = getViewMetrics();
    const { cw, ch, scale, ox, oy } = vm;
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw; canvas.height = ch;
    }

    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    if (bgDirty) buildStaticBackdrop();
    if (!pedestalCanvas._built) { buildPedestal(); pedestalCanvas._built = true; }

    // Tabletop glow beneath pedestal (cached gradient)
    const glowKey = liquidColor + '|' + accentColor;
    if (tableGlowKey !== glowKey) {
      tableGlowKey = glowKey;
      tableGlowGrad = ctx.createRadialGradient(500, 946, 60, 500, 946, 430);
      tableGlowGrad.addColorStop(0, rgba(liquidColor, 0.18));
      tableGlowGrad.addColorStop(0.6, rgba(accentColor, 0.06));
      tableGlowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = tableGlowGrad;
    ctx.fillRect(40, 860, 920, 140);

    // Tabletop horizontal warm plane (drawn only under globe area)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 150, 0.08)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(30, 958); ctx.lineTo(970, 958); ctx.stroke();
    ctx.restore();

    // ---- Whole globe assembly moves/rotates with shake ----
    ctx.save();
    ctx.translate(CX + gx, CY + gy);
    ctx.rotate(gAngle);
    ctx.translate(-CX, -CY);

    // 1. Inside the glass (clipped to circle)
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
    ctx.clip();

    // Sky gradient inside globe
    const sky = ctx.createLinearGradient(0, CY - R, 0, CY + R);
    sky.addColorStop(0, shadeColor(liquidColor, -0.42));
    sky.addColorStop(0.48, rgba(liquidColor, 0.55));
    sky.addColorStop(1, shadeColor(liquidColor, 0.35));
    ctx.fillStyle = sky;
    ctx.fillRect(CX - R, CY - R, R * 2, R * 2);

    // soft moon & halo (cached glow sprite)
    const moonX = 660, moonY = 250;
    ctx.fillStyle = 'rgba(255, 248, 220, 0.35)';
    ctx.drawImage(getGlowSprite('#fff8dc'), moonX - 90, moonY - 90, 180, 180);
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath(); ctx.arc(moonX, moonY, 28, 0, Math.PI * 2); ctx.fill();

    // Twinkling sky stars
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 22; i++) {
      const sx = 210 + ((i * 97) % 580);
      const sy = 150 + ((i * 53) % 270);
      const dx = sx - CX, dy = sy - CY;
      if (dx * dx + dy * dy < (R - 20) * (R - 20)) {
        ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.5 + i * 1.7));
        ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (i % 3) * 0.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Parallax scenery (shifts slightly opposite to globe motion)
    ctx.save();
    ctx.translate(-gx * 0.12, -gy * 0.1);
    ctx.drawImage(bgCanvas, -50, -50, 1000, 1000);
    ctx.restore();

    // Fairy string lights
    drawFairyLights(ctx);

    // Back-layer snow & glitter
    drawParticlesLayer(ctx, false);

    // Characters sorted back-to-front: louis, holly (back row), ruby, simon (front)
    const drawOrder = ['louis', 'holly', 'simon'];
    for (const id of drawOrder) drawCharacter(ctx, byId(id));

    // Snow surface front overlay (hides straight bottom edges of cutouts naturally)
    drawFrontSnowdrift(ctx);

    // Ruby (and her giant ham) and Foxie stand proudly ON the front snowdrift!
    drawCharacter(ctx, byId('ruby'));
    drawCharacter(ctx, byId('foxie'));

    // Name signs
    for (const id of ['louis', 'holly', 'ruby', 'simon', 'foxie']) drawNameSign(ctx, byId(id));

    // Resting tennis ball beside Foxie + active props
    drawTennisBall(ctx, restingBall.x, restingBall.y, 12, time * shakeEnergy * 2);
    for (const b of props) drawFlyingProp(ctx, b);

    // Front-layer particles
    drawParticlesLayer(ctx, true);

    // Sparkle bursts
    for (const b of bursts) {
      const col = b.color;
      ctx.globalAlpha = clamp(b.life, 0, 1);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore(); // end clip inside globe

    // 2. Glass reflections & tint overlay (unclipped rim)
    drawGlassOverlay(ctx);

    // 3. Comic speech bubbles above glass so they stay crisp
    drawBubbles(ctx);

    // 4. Wooden pedestal (also moves with globe assembly)
    ctx.drawImage(pedestalCanvas, 0, 0);

    ctx.restore(); // end whole-globe transform

    // Liquid meniscus shimmer / neck ring shine outside transform (keeps glass seat fixed)
    ctx.restore();
  }

  function drawFrontSnowdrift(g) {
    g.save();
    const grad = g.createLinearGradient(0, 705, 0, 770);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.6, '#eef6ff');
    grad.addColorStop(1, '#c8dff4');
    g.fillStyle = grad;
    g.beginPath();
    const x0 = 110, x1 = 890;
    g.moveTo(x0, 880);
    for (let x = x0; x <= x1; x += 16) {
      const y = snowSurfaceY(x) + Math.sin(x * 0.018) * 3;
      g.lineTo(x, y);
    }
    g.lineTo(x1, 880);
    g.closePath();
    g.fill();
    // soft blue shadow contour just under the snow crest
    g.strokeStyle = 'rgba(135, 182, 228, 0.35)';
    g.lineWidth = 3;
    g.beginPath();
    for (let x = x0; x <= x1; x += 16) {
      const y = snowSurfaceY(x) + Math.sin(x * 0.018) * 3 + 4;
      if (x === x0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.restore();
  }

  function shadeColor(hex, amt) {
    // amt -1..1 (darken/lighten)
    let [r, g, b] = hexToRgb(hex);
    if (amt < 0) { r *= (1 + amt); g *= (1 + amt); b *= (1 + amt); }
    else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }

  // ---------------------------------------------------------------------
  // Ambient background snow (outside the globe on the night backdrop)
  // ---------------------------------------------------------------------
  const ambCanvas = document.getElementById('ambientCanvas');
  const actx = ambCanvas.getContext('2d');
  const ambFlakes = Array.from({ length: 75 }, () => ({
    x: Math.random(), y: Math.random(), r: rand(1, 3.4), sp: rand(12, 34), ph: Math.random() * 10
  }));
  const bokehLights = [
    { x: 0.06, y: 0.28, r: 130, c: '#ffb703' }, { x: 0.12, y: 0.72, r: 100, c: '#ff6b6b' },
    { x: 0.63, y: 0.12, r: 120, c: '#ffd166' }, { x: 0.66, y: 0.82, r: 110, c: '#4fb3ff' },
    { x: 0.36, y: 0.06, r: 95, c: '#ff9f68' }
  ];
  function renderAmbient(dt) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth, h = window.innerHeight;
    if (ambCanvas.width !== Math.round(w * dpr) || ambCanvas.height !== Math.round(h * dpr)) {
      ambCanvas.width = Math.round(w * dpr);
      ambCanvas.height = Math.round(h * dpr);
    }
    actx.setTransform(dpr, 0, 0, dpr, 0, 0);
    actx.clearRect(0, 0, w, h);
    // Cozy warm out-of-focus fairy bokeh drifting softly in the background
    for (let i = 0; i < bokehLights.length; i++) {
      const b = bokehLights[i];
      const bx = b.x * w + Math.sin(time * 0.25 + i) * 16;
      const by = b.y * h + Math.cos(time * 0.2 + i * 1.7) * 12;
      const pulse = 0.09 + 0.05 * Math.sin(time * 1.3 + i * 2.1);
      const spr = getGlowSprite(b.c);
      actx.globalAlpha = pulse / 0.85;
      actx.drawImage(spr, bx - b.r, by - b.r, b.r * 2, b.r * 2);
      actx.globalAlpha = 1;
    }
    for (const f of ambFlakes) {
      f.y += f.sp * dt / h;
      if (f.y > 1.05) { f.y = -0.05; f.x = Math.random(); }
      const x = f.x * w + Math.sin(time * 0.8 + f.ph) * 18;
      actx.fillStyle = 'rgba(210, 235, 255, 0.32)';
      actx.beginPath(); actx.arc(x, f.y * h, f.r, 0, Math.PI * 2); actx.fill();
    }
  }

  // ---------------------------------------------------------------------
  // Pointer & Shake interaction
  // ---------------------------------------------------------------------
  function clientToLogical(clientX, clientY) {
    const vm = getViewMetrics();
    const px = (clientX - vm.rect.left) * (vm.cw / vm.rect.width);
    const py = (clientY - vm.rect.top) * (vm.ch / vm.rect.height);
    return [(px - vm.ox) / vm.scale, (py - vm.oy) / vm.scale];
  }

  function globeToLocal(lx, ly) {
    // invert whole-globe transform: translate(CX+gx, CY+gy) rotate(gAngle) translate(-CX,-CY)
    const dx = lx - (CX + gx), dy = ly - (CY + gy);
    const c = Math.cos(-gAngle), s = Math.sin(-gAngle);
    return [dx * c - dy * s + CX, dx * s + dy * c + CY];
  }

  function pickCharacterAt(clientX, clientY) {
    const [lx, ly] = clientToLogical(clientX, clientY);
    const [gxLocal, gyLocal] = globeToLocal(lx, ly);
    const order = ['foxie', 'simon', 'ruby', 'holly', 'louis']; // front to back
    for (const id of order) {
      const c = byId(id);
      const m = characterMetrics(c);
      if (!m) continue;
      // translate into character local coords
      const dx = gxLocal - (c.hx + c.ox);
      const dy = gyLocal - (c.hy + c.oy);
      const rot = -(c.angle + c.va * 0.012);
      const ca = Math.cos(rot), sa = Math.sin(rot);
      const ux = (dx * ca - dy * sa) * Math.sqrt(c.squash);
      const uy = (dx * sa + dy * ca) / c.squash;
      if (hitCharacter(c, ux, uy)) return c;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    AudioFX.init();
    canvas.setPointerCapture(e.pointerId);
    pointer.down = true;
    pointer.id = e.pointerId;
    const [lx, ly] = clientToLogical(e.clientX, e.clientY);
    pointer.startX = lx; pointer.startY = ly;
    pointer.lastX = lx; pointer.lastY = ly;
    pointer.lastT = performance.now();
    pointer.moved = 0;
    pointer.downTime = performance.now();
    canvas.classList.add('grabbing');
  });

  canvas.addEventListener('pointermove', e => {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    const [lx, ly] = clientToLogical(e.clientX, e.clientY);
    const dx = lx - pointer.lastX;
    const dy = ly - pointer.lastY;
    pointer.moved += Math.hypot(dx, dy);
    pointer.lastX = lx; pointer.lastY = ly;
    pointer.lastT = performance.now();

    // Direct velocity injection -> makes fast back-and-forth shakes super lively
    gvx += dx * 5.2;
    gvy += dy * 5.2;
    gAngleV += dx * 0.045;
    gvy -= Math.abs(dx) * 1.2;

    meter = clamp(meter + (Math.abs(dx) + Math.abs(dy)) * 0.075, 0, 100);
    shakeEnergy = Math.min(2, shakeEnergy + (Math.abs(dx) + Math.abs(dy)) * 0.004);

    // Impart swirl to particles directly
    for (let i = 0; i < TOTAL_P; i += 3) {
      const p = particles[i];
      if (p.active && !p.onGround) {
        p.vx += dx * 2.4;
        p.vy += dy * 2.4;
      }
    }
    if (pointer.moved > 15) dismissHint();
  });

  function endPointer(e) {
    if (!pointer.down || (e.pointerId !== undefined && e.pointerId !== pointer.id)) return;
    pointer.down = false;
    canvas.classList.remove('grabbing');

    // Click/tap (didn't drag much) -> poke character or boop the snow
    if (pointer.moved < 16 && performance.now() - pointer.downTime < 600) {
      const hit = pickCharacterAt(e.clientX, e.clientY);
      if (hit) {
        pokeCharacter(hit);
      } else {
        AudioFX.boing(1.4);
        const [lx, ly] = clientToLogical(e.clientX, e.clientY);
        const [bx, by] = globeToLocal(lx, ly);
        const dx = bx - CX, dy = by - CY;
        if (Math.hypot(dx, dy) < R) {
          burstSparkles(bx, by, 12);
          gAngleV += (bx < CX ? 1 : -1) * 2.2;
          gvx += (bx < CX ? 1 : -1) * 160;
          // release a puff of snowflakes from click
          for (let i = 0; i < 14; i++) {
            const p = particles.find(q => q.type === 'snow' && (!q.active || q.onGround));
            if (p) {
              spawnParticle(p, false);
              p.x = bx + rand(-12, 12); p.y = by + rand(-12, 12);
              p.vx = rand(-200, 200); p.vy = rand(-260, -60);
            }
          }
        }
      }
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // ---------------------------------------------------------------------
  // UI Wiring
  // ---------------------------------------------------------------------
  function updateSnowLabels() {
    const v = snowVal;
    snowBadge.textContent = v + '%';
    let short = '', desc = '';
    if (v === 0) { short = 'Off'; desc = 'Zero. Bah humbug.'; }
    else if (v <= 14) { short = 'Dusting'; desc = 'A polite flurry'; }
    else if (v <= 38) { short = 'Dusting'; desc = 'Light dusting'; }
    else if (v <= 64) { short = 'Flurry'; desc = 'Proper snow weather!'; }
    else if (v <= 88) { short = 'Blizzard'; desc = 'Full-on blizzard'; }
    else { short = 'MAX'; desc = 'SNOWPOCALYPSE ❄️'; }
    snowBadge.textContent = short;
    snowLabel.textContent = desc;
  }

  function updateGlitterLabels() {
    const v = glitterVal;
    let desc = '';
    if (v === 0) desc = 'Zero sparkle (why?!)';
    else if (v <= 15) desc = 'A tasteful shimmer';
    else if (v <= 40) desc = 'Festive sparkle';
    else if (v <= 70) desc = 'Disco ball vibes';
    else if (v <= 94) desc = 'Aggressively sparkly';
    else desc = 'UNICORN EXPLOSION 🦄';
    glitterBadge.textContent = v + '%';
    glitterLabel.textContent = desc;
  }

  function updateMeterUI() {
    meterFill.style.width = clamp(meter, 0, 100).toFixed(1) + '%';
    meterFill.classList.toggle('hot', meter > 65);
    meterText.textContent = megaTimer > 0 ? 'MEGA BLIZZARD!!' :
      meter > 85 ? 'CRITICAL!!' :
      meter > 55 ? 'blustery…' :
      meter > 25 ? 'swirling…' : 'calm…';
  }

  snowRange.addEventListener('input', () => {
    snowVal = +snowRange.value;
    updateSnowLabels();
  });
  glitterRange.addEventListener('input', () => {
    glitterVal = +glitterRange.value;
    updateGlitterLabels();
  });

  // Build colour swatches
  const swatchButtons = [];
  THEMES.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'swatch-btn' + (i === 0 ? ' active' : '');
    b.title = t.name;
    b.setAttribute('aria-label', t.name);
    if (t.rainbow) {
      b.style.background = 'conic-gradient(#ff595e, #ffca3a, #8ac926, #1982c4, #6a4c93, #ff70b8, #ff595e)';
    } else {
      b.style.background = `radial-gradient(circle at 35% 35%, ${t.accent}, ${t.liquid} 75%)`;
    }
    b.addEventListener('click', () => applyTheme(i));
    swatchGrid.appendChild(b);
    swatchButtons.push(b);
  });

  function applyTheme(i) {
    themeIndex = i;
    customAccentSparkle = false;
    const t = THEMES[i];
    rainbowMode = !!t.rainbow;
    liquidColor = t.liquid;
    accentColor = t.accent;
    colorLiquid.value = liquidColor;
    colorAccent.value = accentColor;
    swatchButtons.forEach((b, j) => b.classList.toggle('active', j === i));
    syncRootColors();
    AudioFX.init();
    AudioFX.chime();
  }

  function syncRootColors() {
    document.documentElement.style.setProperty('--liquid', liquidColor);
    document.documentElement.style.setProperty('--accent', accentColor);
  }

  colorLiquid.addEventListener('input', () => {
    rainbowMode = false;
    liquidColor = colorLiquid.value;
    swatchButtons.forEach(b => b.classList.remove('active'));
    syncRootColors();
  });
  colorAccent.addEventListener('input', () => {
    rainbowMode = false;
    customAccentSparkle = true;
    accentColor = colorAccent.value;
    swatchButtons.forEach(b => b.classList.remove('active'));
    syncRootColors();
  });

  // Hats segmented buttons
  const hatBadge = document.getElementById('hatBadge');
  document.querySelectorAll('#hatButtons .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      globalHatMode = btn.dataset.hat;
      cast.forEach(c => { c.hatOverride = null; });
      document.querySelectorAll('#hatButtons .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      const names = { festive: 'Mixed festive', santa: 'Santa hats!', reindeer: 'Antlers!', elf: 'Elf mode', crown: 'Royalty 👑', none: 'Hatless' };
      hatBadge.textContent = names[globalHatMode] || '';
      AudioFX.init();
      AudioFX.boing(1.2);
      cast.forEach(c => { c.vHat += rand(-12, 12); c.excitement = Math.max(c.excitement, 0.4); });
    });
  });

  // Big shake button
  const btnBigShake = document.getElementById('btnBigShake');
  btnBigShake.addEventListener('click', () => {
    triggerShake(1.7, 1.55, 42);
    btnBigShake.classList.add('pressed');
    setTimeout(() => btnBigShake.classList.remove('pressed'), 700);
    banner.textContent = pick(['🫨 SHAKE IT OFF!!', '❄️ BLIZZARD MODE!', '🌨️ BRRRR-IG BADA BOOM!', '🐾 FOXIE-QUAKE!']);
    banner.classList.add('show');
    clearTimeout(banner._t);
    banner._t = setTimeout(() => banner.classList.remove('show'), 1700);
    if (Math.random() < 0.4) {
      const c = pick(cast);
      say(c, pick(c.quotes), 2.6);
    }
  });

  // Sound & Music & Snapshot toggles
  const btnSound = document.getElementById('btnSound');
  btnSound.addEventListener('click', () => {
    AudioFX.init();
    AudioFX.enabled = !AudioFX.enabled;
    btnSound.classList.toggle('active', AudioFX.enabled);
    btnSound.classList.toggle('muted', !AudioFX.enabled);
    if (AudioFX.enabled) AudioFX.chime();
    if (!AudioFX.enabled) AudioFX.updateSwoosh(0);
  });

  const btnMusic = document.getElementById('btnMusic');
  const musicPill = document.getElementById('musicPill');
  const nowPlayingEl = document.getElementById('nowPlaying');

  function syncMusicUI() {
    const on = MusicBox.playing;
    btnMusic.classList.toggle('active', on);
    btnMusic.title = on ? `Now playing: ${MusicBox.currentTitle()} (click to stop)` : 'Play tinkly public-domain Xmas tunes (music box)';
    musicPill.classList.toggle('hidden', !on);
    const pendingGesture = on && MusicBox.ctx && MusicBox.ctx.state !== 'running';
    if (on) nowPlayingEl.textContent = pendingGesture ? '♪ Tap to play' : MusicBox.currentTitle();
  }
  let musicUserWanted = true;
  MusicBox.onSongChange = (title) => {
    if (musicUserWanted) {
      nowPlayingEl.textContent = title;
      btnMusic.title = `Now playing: ${title} (click to stop)`;
    }
  };

  btnMusic.addEventListener('click', () => {
    AudioFX.init();
    if (AudioFX.ctx && AudioFX.ctx.state === 'suspended') AudioFX.ctx.resume().catch(() => {});
    if (MusicBox.playing) {
      musicUserWanted = false;
      MusicBox.stop();
      syncMusicUI();
      showToast('🎵 Music box off.');
    } else {
      musicUserWanted = true;
      MusicBox.start(AudioFX);
      syncMusicUI();
      if (MusicBox.ctx && MusicBox.ctx.state === 'running') {
        showToast(`🎵 Tinkly Xmas tunes: ${MusicBox.currentTitle()}`);
      }
    }
  });

  document.getElementById('btnNextSong').addEventListener('click', () => {
    if (!MusicBox.playing) return;
    musicUserWanted = true;
    MusicBox.next();
    syncMusicUI();
    showToast(`🎵 Next tune: ${MusicBox.currentTitle()}`);
  });
  document.getElementById('btnStopMusic').addEventListener('click', () => {
    musicUserWanted = false;
    MusicBox.stop();
    syncMusicUI();
  });

  // Settings drawer / hide-panel toggle
  const btnSettings = document.getElementById('btnSettings');
  const setMobileSettings = open => {
    document.body.classList.toggle('settings-open', open);
    btnSettings.classList.toggle('active', open);
  };
  btnSettings.addEventListener('click', () => {
    if (window.innerWidth <= 1020) {
      setMobileSettings(!document.body.classList.contains('settings-open'));
    } else {
      const hidden = document.body.classList.toggle('hide-panel');
      btnSettings.classList.toggle('active', !hidden);
    }
  });
  document.getElementById('btnCloseSettings').addEventListener('click', () => setMobileSettings(false));
  document.getElementById('panelBackdrop').addEventListener('click', () => setMobileSettings(false));
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1020) {
      document.body.classList.remove('settings-open');
    } else {
      document.body.classList.remove('hide-panel');
    }
  });
  btnSettings.classList.toggle('active', window.innerWidth > 1020);

  document.getElementById('btnSnapshot').addEventListener('click', () => {
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'the-snoglobe-family.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('📸 Snapshot saved! Frame it on the fridge.');
    } catch (err) {
      showToast('Snapshot needs the page served over http (e.g. localhost).');
    }
  });

  chkLabels.addEventListener('change', () => { showLabels = chkLabels.checked; });

  // Phone shake toggle
  const chkMotion = document.getElementById('chkMotion');
  const motionNeedsPermission = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
  if (IS_MOBILE) chkMotion.checked = true;
  chkMotion.addEventListener('change', async () => {
    if (!chkMotion.checked) return;
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const res = await DeviceMotionEvent.requestPermission();
        if (res !== 'granted') {
          showToast('Motion permission was not granted.');
          chkMotion.checked = false;
          return;
        }
      }
      showToast('📱 Physical shake enabled — shake your device gently!');
    } catch (err) {
      showToast('Motion sensors not available here.');
      chkMotion.checked = false;
    }
  });

  let lastMotionT = 0;
  window.addEventListener('devicemotion', e => {
    if (!chkMotion.checked || !e.accelerationIncludingGravity) return;
    const a = e.accelerationIncludingGravity;
    const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    if (mag > 18) {
      const now = performance.now();
      if (now - lastMotionT > 90) {
        lastMotionT = now;
        triggerShake(clamp((mag - 14) / 12, 0.6, 2.2), 0.3, 12);
      }
    }
  });

  // Build cast roster UI
  function buildCastList() {
    castList.innerHTML = '';
    const orderUI = ['simon', 'holly', 'louis', 'ruby', 'foxie'];
    orderUI.forEach(id => {
      const c = byId(id);
      const row = document.createElement('div');
      row.className = 'cast-row';
      row.dataset.id = c.id;

      const av = document.createElement('img');
      av.className = 'cast-avatar';
      av.src = `assets/avatar_${c.id}.webp`;
      av.alt = c.name;

      const info = document.createElement('div');
      info.className = 'cast-info';
      info.innerHTML = `<div class="cast-name">${c.name}</div><div class="cast-role">${c.role}</div>`;

      const pokeBtn = document.createElement('button');
      pokeBtn.className = 'cast-btn';
      pokeBtn.textContent = 'Poke 👆';
      pokeBtn.title = `Poke ${c.name}`;
      pokeBtn.addEventListener('click', () => pokeCharacter(c, true));

      const outfitBtn = document.createElement('button');
      outfitBtn.className = 'cast-btn';
      outfitBtn.textContent = c.outfits.length > 1 ? '↻ Outfit' : '↻ Hat';
      outfitBtn.title = c.outfits.length > 1 ? `Swap ${c.name}'s outfit` : `Give ${c.name} a random hat`;
      outfitBtn.addEventListener('click', () => {
        AudioFX.init();
        if (c.outfits.length > 1) {
          c.outfitIndex = (c.outfitIndex + 1) % c.outfits.length;
          c.vy -= 200; c.va += 4; c.vHat += 12;
          c.excitement = 1;
          say(c, `New outfit: ${c.outfits[c.outfitIndex].label || 'Classic'}!`, 2.4);
          AudioFX.chime();
          outfitBtn.textContent = c.outfitIndex === 0 ? '↻ Outfit' : '↻ Swap';
        } else {
          const styles = ['reindeer', 'santa', 'elf', 'crown'];
          const cur = resolveHatStyle(c);
          c.hatOverride = styles[(styles.indexOf(cur) + 1) % styles.length];
          const label = { santa: 'Santa hat', reindeer: 'Antlers', elf: 'Elf hat', crown: 'Crown' }[c.hatOverride];
          say(c, 'Look! My ' + label + '!', 2.2);
          c.vHat += 14;
          AudioFX.boing(1.4);
        }
      });

      info.style.cursor = 'pointer';
      info.title = `Click to poke ${c.name}`;
      info.addEventListener('click', () => pokeCharacter(c, true));

      row.appendChild(av); row.appendChild(info); row.appendChild(pokeBtn); row.appendChild(outfitBtn);
      castList.appendChild(row);
    });
  }

  // Reset button
  document.getElementById('btnReset').addEventListener('click', () => {
    snowVal = 45; glitterVal = 20;
    snowRange.value = 45; glitterRange.value = 20;
    customAccentSparkle = false;
    updateSnowLabels(); updateGlitterLabels();
    applyTheme(0);
    globalHatMode = 'festive';
    document.querySelectorAll('#hatButtons .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.hat === 'festive'));
    hatBadge.textContent = 'Mixed festive';
    showLabels = true; chkLabels.checked = true;
    meter = 0;
    cast.forEach(c => { c.outfitIndex = 0; c.speech = null; c.hatOverride = null; });
    buildCastList();
    showToast('❄️ Reset to a respectable family snowstorm.');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if ((e.key === 'a' || e.key === 'A') && !e.metaKey && !e.ctrlKey) {
      if (aboutDialog.open) closeAbout(); else openAbout();
      return;
    }
    if (aboutDialog.open) return;
    if (e.code === 'Space') {
      e.preventDefault();
      btnBigShake.click();
    } else if (e.key === 'm' || e.key === 'M') {
      btnSound.click();
    } else {
      const ids = ['simon', 'holly', 'louis', 'ruby', 'foxie'];
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < 5) pokeCharacter(byId(ids[idx]), true);
    }
  });

  // ---------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------
  async function boot() {
    buildPedestal();
    pedestalCanvas._built = true;
    initCast();
    buildCastList();
    updateSnowLabels();
    updateGlitterLabels();

    // Start Xmas music immediately (autoplaying where allowed; armed for first tap on mobile)
    try {
      MusicBox.start(AudioFX);
      syncMusicUI();
    } catch (e) { console.warn('Music autostart deferred', e); }

    if (AudioFX.ctx) {
      AudioFX.ctx.addEventListener('statechange', () => syncMusicUI());
    }
    const unlockAudio = () => {
      if (!musicUserWanted || !MusicBox.playing) return;
      const c = MusicBox.ctx;
      if (c && c.state !== 'running') c.resume().then(() => { syncMusicUI(); }).catch(() => {});
    };
    ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(evName =>
      window.addEventListener(evName, unlockAudio, { passive: true }));

    // Mobile phone shake: pre-enabled; iOS requires permission request from a tap
    if (IS_MOBILE && motionNeedsPermission) {
      const requestMotionOnTap = () => {
        ['pointerdown', 'touchstart', 'click'].forEach(evName => window.removeEventListener(evName, requestMotionOnTap));
        DeviceMotionEvent.requestPermission().then(res => {
          chkMotion.checked = (res === 'granted');
          if (res === 'granted') showToast('📱 Phone shake enabled — shake gently!');
          else chkMotion.checked = false;
        }).catch(() => { chkMotion.checked = false; });
      };
      ['pointerdown', 'touchstart', 'click'].forEach(evName => window.addEventListener(evName, requestMotionOnTap, { passive: true }));
    }
    if (IS_MOBILE) {
      setTimeout(() => {
        if (AudioFX.ctx && AudioFX.ctx.state !== 'running') {
          showToast('🎵 Tap anywhere once for Xmas tunes 📱 (shake enabled!)');
        }
      }, 1800);
    }

    // Load all cutout outfit images
    const allSrcs = new Set();
    CAST_DEFS.forEach(d => d.outfits.forEach(o => allSrcs.add(o.src)));
    await Promise.all(Array.from(allSrcs).map(async src => {
      try {
        const img = await loadImage(src);
        outfitsCache.set(src, bakeSprite(img));
      } catch (err) {
        console.error(err);
      }
    }));

    // Seed ambient settled & falling snow so the globe starts looking magical right away
    for (let i = 0; i < MAX_SNOW * 0.45; i++) {
      const p = particles[i];
      spawnParticle(p, false);
      if (Math.random() < 0.3) { p.y = snowSurfaceY(p.x) - rand(0, 3); p.onGround = true; p.rest = rand(0, 3); }
    }
    for (let i = MAX_SNOW; i < MAX_SNOW + MAX_GLIT * 0.14; i++) spawnParticle(particles[i], false);

    // Welcome bubble
    setTimeout(() => say(byId('foxie'), 'BORK! Welcome to the SnoGlobe!', 3.6), 700);
    setTimeout(() => say(byId('holly'), 'Cheers! Shake us up a bit, eh?', 3.4), 1600);

    function frame(now) {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;
      update(dt);
      render();
      renderAmbient(dt);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  boot();
})();
