// CyberChess 3D - Procedural Web Audio Synthesizer
// Pure Web Audio API: Zero external sound asset dependencies

class SoundSynthesizer {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.7;
  private masterGain: GainNode | null = null;

  private initContext() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public setVolume(volume: number) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.isMuted = this.volume === 0;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // Tactical Piece Selection: crisp holographic ping
  public playSelect() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.06);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect((this.masterGain ?? ctx.destination));

    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Smooth piece glide / placement: cybernetic magnetic latch
  public playMove() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Whoosh component
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.exponentialRampToValueAtTime(440, now + 0.12);

    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc1.connect(gain1);
    gain1.connect((this.masterGain ?? ctx.destination));
    osc1.start(now);
    osc1.stop(now + 0.14);

    // Click/thud latch component
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(140, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(40, now + 0.18);

    gain2.gain.setValueAtTime(0.2, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc2.connect(gain2);
    gain2.connect((this.masterGain ?? ctx.destination));
    osc2.start(now + 0.08);
    osc2.stop(now + 0.22);
  }

  // Attack Lunge: Neon energy blade slash sound
  public playAttackLaser() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.22);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.22);
    filter.Q.value = 4;

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect((this.masterGain ?? ctx.destination));

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // Forged Katana Draw: crisp steel sliding from scabbard (zero sci-fi zap)
  public playKatanaDraw() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI) * (1 - (i / bufferSize) * 0.35);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(5200, now + dur * 0.85);
    bp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect((this.masterGain ?? ctx.destination));
    noise.start(now);
    noise.stop(now + dur);

    // Subtle high-carbon steel shing
    [3120, 4480].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + 0.04);
      oscGain.gain.setValueAtTime(0.045 / (i + 1), now + 0.04);
      oscGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.34);
      osc.connect(oscGain);
      oscGain.connect((this.masterGain ?? ctx.destination));
      osc.start(now + 0.04);
      osc.stop(now + 0.36);
    });
  }

  // Samurai Blade Air Whoosh: filtered aerodynamic wind-shear sweep
  public playKatanaWhoosh(heavy = true) {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = heavy ? 0.26 : 0.17;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(Math.sin((i / bufferSize) * Math.PI), 1.35);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(heavy ? 1850 : 1400, now);
    bp.frequency.exponentialRampToValueAtTime(heavy ? 240 : 380, now + dur);
    bp.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.32 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect((this.masterGain ?? ctx.destination));
    noise.start(now);
    noise.stop(now + dur);

    // Secondary low wind body
    const lowNoise = ctx.createBufferSource();
    lowNoise.buffer = buffer;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + dur);
    const lowGain = ctx.createGain();
    lowGain.gain.setValueAtTime(heavy ? 0.22 : 0.12, now);
    lowGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    lowNoise.connect(lp);
    lp.connect(lowGain);
    lowGain.connect((this.masterGain ?? ctx.destination));
    lowNoise.start(now);
    lowNoise.stop(now + dur);
  }

  // Steel Slicing Through Armor: metallic scrape + 2400-4200Hz carbon-steel ring + 65Hz sub thud
  public playKatanaSlice() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Crisp high-frequency metallic scrape across armor
    const scrapeDur = 0.12;
    const scrapeBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * scrapeDur), ctx.sampleRate);
    const scrapeData = scrapeBuf.getChannelData(0);
    for (let i = 0; i < scrapeData.length; i++) {
      scrapeData[i] = (Math.random() * 2 - 1) * (1 - i / scrapeData.length);
    }
    const scrapeSrc = ctx.createBufferSource();
    scrapeSrc.buffer = scrapeBuf;

    const scrapeBp = ctx.createBiquadFilter();
    scrapeBp.type = "bandpass";
    scrapeBp.frequency.setValueAtTime(4800, now);
    scrapeBp.frequency.exponentialRampToValueAtTime(2900, now + scrapeDur);
    scrapeBp.Q.value = 1.8;

    const scrapeGain = ctx.createGain();
    scrapeGain.gain.setValueAtTime(0.32, now);
    scrapeGain.gain.exponentialRampToValueAtTime(0.001, now + scrapeDur);

    scrapeSrc.connect(scrapeBp);
    scrapeBp.connect(scrapeGain);
    scrapeGain.connect((this.masterGain ?? ctx.destination));
    scrapeSrc.start(now);
    scrapeSrc.stop(now + scrapeDur);

    // 2. Resonant high-carbon steel ring (2400Hz - 4200Hz partials with natural decay)
    const steelPartials = [2460, 2980, 3590, 4160];
    steelPartials.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const delay = i * 0.003;

      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + delay + 0.36);

      gain.gain.setValueAtTime(0.085 / (i + 1), now + delay);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + delay + 0.38);

      osc.connect(gain);
      gain.connect((this.masterGain ?? ctx.destination));
      osc.start(now + delay);
      osc.stop(now + delay + 0.4);
    });

    // 3. Low sub-bass physical impact thud (65Hz) as blade cleaves through piece
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(65, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.26);

    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    sub.connect(subGain);
    subGain.connect((this.masterGain ?? ctx.destination));
    sub.start(now);
    sub.stop(now + 0.3);
  }

  // Heavy Debris Clatter: staggered metallic/stone clinks as severed pieces hit the board
  public playDebrisClatter() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Initial heavy fracture crunch
    const crunchDur = 0.22;
    const crunchBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * crunchDur), ctx.sampleRate);
    const crunchData = crunchBuf.getChannelData(0);
    for (let i = 0; i < crunchData.length; i++) {
      crunchData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / crunchData.length, 1.4);
    }
    const crunchSrc = ctx.createBufferSource();
    crunchSrc.buffer = crunchBuf;
    const crunchLp = ctx.createBiquadFilter();
    crunchLp.type = "lowpass";
    crunchLp.frequency.setValueAtTime(1100, now);
    crunchLp.frequency.exponentialRampToValueAtTime(220, now + crunchDur);
    const crunchGain = ctx.createGain();
    crunchGain.gain.setValueAtTime(0.28, now);
    crunchGain.gain.exponentialRampToValueAtTime(0.001, now + crunchDur);
    crunchSrc.connect(crunchLp);
    crunchLp.connect(crunchGain);
    crunchGain.connect((this.masterGain ?? ctx.destination));
    crunchSrc.start(now);
    crunchSrc.stop(now + crunchDur);

    // Staggered stone/titanium clinks bouncing on the board
    const clinks = [
      { t: 0.02, f: 980, amp: 0.11 },
      { t: 0.08, f: 1420, amp: 0.09 },
      { t: 0.14, f: 760, amp: 0.1 },
      { t: 0.21, f: 1790, amp: 0.075 },
      { t: 0.27, f: 1120, amp: 0.07 },
      { t: 0.35, f: 1580, amp: 0.05 },
      { t: 0.43, f: 890, amp: 0.04 },
    ];

    clinks.forEach(({ t, f, amp }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, start + 0.065);

      gain.gain.setValueAtTime(amp, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.075);

      osc.connect(gain);
      gain.connect((this.masterGain ?? ctx.destination));
      osc.start(start);
      osc.stop(start + 0.085);
    });
  }

  // Heavy greatsword sweep whoosh (used on cleave windups & finisher drop)
  public playSlashWhoosh(heavy = false) {
    this.playKatanaWhoosh(heavy);
  }

  // Metallic blade clash: inharmonic partials + high transient noise
  public playClash() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Bright metallic partials (inharmonic ratios = ringing steel)
    const partials = [523.25, 1187.4, 2213.7, 3511.2, 4720.6];
    partials.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const delay = i * 0.004;

      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, now + delay + 0.3);

      gain.gain.setValueAtTime(0.14 / (i + 1), now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.34);

      osc.connect(gain);
      gain.connect((this.masterGain ?? ctx.destination));
      osc.start(now + delay);
      osc.stop(now + delay + 0.36);
    });

    // Sharp high-frequency transient
    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2400, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    noise.connect(hp);
    hp.connect(noiseGain);
    noiseGain.connect((this.masterGain ?? ctx.destination));
    noise.start(now);
    noise.stop(now + 0.1);

    // Low impact body
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(150, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.2);
    thudGain.gain.setValueAtTime(0.26, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(thudGain);
    thudGain.connect((this.masterGain ?? ctx.destination));
    thud.start(now);
    thud.stop(now + 0.26);
  }

  // Deep sub-bass impact boom for the brutal finisher
  public playBoom() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Sub frequency drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(132, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.55);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.exponentialRampToValueAtTime(0.55, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    sub.connect(subGain);
    subGain.connect((this.masterGain ?? ctx.destination));
    sub.start(now);
    sub.stop(now + 0.72);

    // Gritty low rumble
    const bufferSize = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 0.45);
    lp.Q.value = 1.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    noise.connect(lp);
    lp.connect(noiseGain);
    noiseGain.connect((this.masterGain ?? ctx.destination));
    noise.start(now);
    noise.stop(now + 0.5);
  }

  // Charge / leap: rising neon whoosh before the strike
  public playCharge() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.32);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.32);
    filter.Q.value = 2.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect((this.masterGain ?? ctx.destination));
    osc.start(now);
    osc.stop(now + 0.38);
  }

  // Shatter Sequence: Explosive crystal shatter with noise & metallic resonance
  public playShatter() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.45;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(3200, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(600, now + 0.35);
    noiseFilter.Q.value = 2.5;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect((this.masterGain ?? ctx.destination));

    noise.start(now);
    noise.stop(now + 0.45);

    // Resonant shard pings
    const freqs = [1800, 2400, 3100, 4200];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const delay = idx * 0.03;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + delay + 0.25);

      oscGain.gain.setValueAtTime(0.1, now + delay);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.28);

      osc.connect(oscGain);
      oscGain.connect((this.masterGain ?? ctx.destination));

      osc.start(now + delay);
      osc.stop(now + delay + 0.3);
    });
  }

  // Tactical Check Alarm: double alert pulse
  public playCheck() {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.14].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(880, now + delay);
      osc.frequency.setValueAtTime(740, now + delay + 0.06);

      gain.gain.setValueAtTime(0.18, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.12);

      osc.connect(gain);
      gain.connect((this.masterGain ?? ctx.destination));

      osc.start(now + delay);
      osc.stop(now + delay + 0.13);
    });
  }

  // Victory / Game Over
  public playGameOver(victory: boolean) {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = victory ? [523.25, 659.25, 783.99, 1046.5] : [440, 415.3, 392, 349.23];

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const delay = i * 0.12;

      osc.type = victory ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(freq, now + delay);

      gain.gain.setValueAtTime(0.15, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.6);

      osc.connect(gain);
      gain.connect((this.masterGain ?? ctx.destination));

      osc.start(now + delay);
      osc.stop(now + delay + 0.65);
    });
  }
}

export const soundSynth = new SoundSynthesizer();
