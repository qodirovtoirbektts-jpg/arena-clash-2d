// Ovozlar Web Audio orqali shu yerning oʻzida yasaladi — tashqi fayl yuklanmaydi.
// Musiqa: doira ritmi ("bum" va "tak") ustida chertib chalinadigan torli cholgʻu ohangi.

// Hijoz tovush qatori (Re asosida): Re Mi♭ Fa♯ Sol La Si♭ Do Re — sharqona eshitiladi
const HIJAZ = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63, 293.66, 311.13, 369.99, 392.0];

// Ohang: har raqam — tovush qatoridagi oʻrin, null — sukut. 4 taktdan iborat, ikkinchi yarmi biroz oʻzgaradi.
const MELODY = [
  4, null, 5, 4, 2, null, 3, null, 4, null, 2, 1, 0, null, null, null,
  4, null, 5, 7, 6, null, 5, 4, 5, null, 4, 2, 4, null, null, null,
  7, null, 8, 7, 6, null, 5, null, 6, null, 5, 4, 2, null, 3, null,
  4, null, 2, 1, 2, null, 1, 0, 0, null, null, null, null, null, null, null,
];
// Doira: D — bum (markazga urish), t — tak (chetiga), . — sukut
const DOIRA = 'D..tD.t.D..tD.tt';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;     // ovoz effektlari
    this.bgmEnabled = true;  // musiqa
    this.isInitialized = false;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.plucks = new Map();
    this.noise = null;

    const unlock = () => {
      this.init();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  init() {
    if (this.isInitialized) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = 0.9;
      this.music = this.ctx.createGain();
      this.music.gain.value = 0.22;
      this.sfx.connect(this.master);
      this.music.connect(this.master);
      this.master.connect(this.ctx.destination);

      // Bir marta yasalib, keyin qayta ishlatiladigan shovqin
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      this.isInitialized = true;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.startMusic();
    } catch (e) {
      console.warn('Ovoz ishga tushmadi:', e);
    }
  }

  resume() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  ok() {
    if (!this.enabled || !this.ctx) return false;
    this.resume();
    return true;
  }

  // ---------- Qurilish bloklari ----------
  env(gainNode, t, attack, peak, decay) {
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.exponentialRampToValueAtTime(peak, t + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  noiseHit({ t, dur, type = 'bandpass', freq = 1000, freqEnd = null, q = 1, peak = 0.3, out = this.sfx }) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = this.ctx.createGain();
    this.env(g, t, 0.005, peak, dur);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  tone({ t, freq, freqEnd = null, dur, type = 'sine', peak = 0.3, attack = 0.004, out = this.sfx }) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = this.ctx.createGain();
    this.env(g, t, attack, peak, dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + attack + dur + 0.05);
  }

  // Metall jaranglashi: bir-biriga karrali boʻlmagan bir nechta ohang birga
  ring(t, base, peak, dur) {
    [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tone({ t, freq: base * m, dur: dur / (1 + i * 0.6), peak: peak / (1 + i), type: 'sine' }));
  }

  // Karplus–Strong usuli bilan tor chertilgan tovush (bir marta hisoblanib, saqlanadi)
  pluckBuffer(freq) {
    const key = Math.round(freq * 100);
    if (this.plucks.has(key)) return this.plucks.get(key);
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 1.2);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const period = Math.max(2, Math.round(sr / freq));
    const ring = new Float32Array(period);
    for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const next = (idx + 1) % period;
      const v = (ring[idx] + ring[next]) * 0.5 * 0.994;
      d[i] = ring[idx];
      ring[idx] = v;
      idx = next;
    }
    this.plucks.set(key, buf);
    return buf;
  }

  pluck(t, freq, peak = 0.5) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.pluckBuffer(freq);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    src.connect(f).connect(g).connect(this.music);
    src.start(t);
    src.stop(t + 1.2);
  }

  // ---------- Musiqa ----------
  startMusic() {
    if (this.timer) return;
    const bpm = 92;
    const stepDur = 60 / bpm / 4; // oʻn oltitalik nota
    this.nextTime = this.ctx.currentTime + 0.1;
    // Oldindan biroz rejalashtirib boriladi — ritm tekis chiqadi
    this.timer = setInterval(() => {
      if (!this.ctx) return;
      while (this.nextTime < this.ctx.currentTime + 0.25) {
        if (this.bgmEnabled && this.ctx.state === 'running') this.musicStep(this.step, this.nextTime);
        this.step = (this.step + 1) % MELODY.length;
        this.nextTime += stepDur;
      }
    }, 60);
  }

  musicStep(step, t) {
    const d = DOIRA[step % DOIRA.length];
    if (d === 'D') {
      this.tone({ t, freq: 110, freqEnd: 55, dur: 0.22, peak: 0.55, out: this.music });
      this.noiseHit({ t, dur: 0.05, type: 'lowpass', freq: 900, peak: 0.12, out: this.music });
    } else if (d === 't') {
      this.noiseHit({ t, dur: 0.045, type: 'bandpass', freq: 3200, q: 2.5, peak: 0.22, out: this.music });
      // Doira chetidagi halqachalar shitirlashi
      this.noiseHit({ t: t + 0.01, dur: 0.08, type: 'highpass', freq: 7000, peak: 0.05, out: this.music });
    }
    const n = MELODY[step];
    if (n !== null && n !== undefined) {
      // Biroz "jonli" chalinish: tezlik va balandlik ozgina farq qiladi
      const human = (Math.random() - 0.5) * 0.008;
      this.pluck(t + Math.max(0, human), HIJAZ[n], 0.35 + Math.random() * 0.1);
    }
    // Har 16 qadamda past "Re" — burdon
    if (step % 16 === 0) this.pluck(t, HIJAZ[0] / 2, 0.3);
  }

  // Eski nom bilan chaqirilsa ham ishlaydi
  startStudioBgm() { this.startMusic(); }

  // ---------- Jang ovozlari ----------
  playSlash(isHeavy = false) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Havoni kesib oʻtgan qurol shovqini
    this.noiseHit({ t, dur: isHeavy ? 0.22 : 0.13, type: 'bandpass', freq: isHeavy ? 700 : 1400, freqEnd: isHeavy ? 2200 : 3800, q: 1.4, peak: isHeavy ? 0.32 : 0.22 });
  }

  playHit(isHeavy = false) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Boʻgʻiq urilish + qisqa "chars"
    this.tone({ t, freq: isHeavy ? 120 : 170, freqEnd: isHeavy ? 45 : 70, dur: isHeavy ? 0.22 : 0.13, peak: isHeavy ? 0.75 : 0.5 });
    this.noiseHit({ t, dur: isHeavy ? 0.12 : 0.07, type: 'lowpass', freq: isHeavy ? 1800 : 2600, peak: isHeavy ? 0.45 : 0.3 });
  }

  playParry() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.ring(t, 880, 0.18, 0.5);
    this.noiseHit({ t, dur: 0.04, type: 'highpass', freq: 3000, peak: 0.25 });
  }

  playClash() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.ring(t, 520, 0.22, 0.8);
    this.playHit(true);
  }

  playSwitchWeapon() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Qinidan chiqarilgan qurol: ikki marta "chiq"
    this.noiseHit({ t, dur: 0.03, type: 'bandpass', freq: 4200, q: 4, peak: 0.2 });
    this.noiseHit({ t: t + 0.07, dur: 0.05, type: 'bandpass', freq: 5200, q: 4, peak: 0.18 });
  }

  playJump() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.noiseHit({ t, dur: 0.08, type: 'lowpass', freq: 700, peak: 0.16 });
    this.tone({ t, freq: 180, freqEnd: 260, dur: 0.08, peak: 0.08, type: 'triangle' });
  }

  playDodge() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Kiyim shitirlashi
    this.noiseHit({ t, dur: 0.2, type: 'bandpass', freq: 900, freqEnd: 400, q: 0.8, peak: 0.2 });
  }

  playFireball() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Olov "guvillashi"
    this.noiseHit({ t, dur: 0.45, type: 'lowpass', freq: 300, freqEnd: 1400, peak: 0.45 });
    this.tone({ t, freq: 70, freqEnd: 50, dur: 0.4, peak: 0.25 });
  }

  playIceShard() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Shishadek jiringlash
    [1760, 2349, 2794].forEach((f, i) => this.tone({ t: t + i * 0.035, freq: f, dur: 0.25, peak: 0.08, type: 'sine' }));
    this.noiseHit({ t, dur: 0.15, type: 'highpass', freq: 5000, peak: 0.12 });
  }

  playKo() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Katta doira zarbasi va past gong
    this.tone({ t, freq: 90, freqEnd: 38, dur: 0.6, peak: 0.9 });
    this.noiseHit({ t, dur: 0.3, type: 'lowpass', freq: 1200, peak: 0.4 });
    this.ring(t + 0.02, 98, 0.25, 2.2);
  }

  playClick() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    // Yogʻoch "tiq"
    this.tone({ t, freq: 1200, freqEnd: 700, dur: 0.04, peak: 0.12, type: 'triangle' });
  }

  playModal(isOpen = true) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.tone({ t, freq: isOpen ? 440 : 523, freqEnd: isOpen ? 523 : 392, dur: 0.12, peak: 0.08, type: 'triangle' });
  }

  // Jang boshlanishi: doira tez-tez urilib, oxirida gong
  playTacticalVoice() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      this.noiseHit({ t: t + i * 0.055, dur: 0.04, type: 'bandpass', freq: 3000, q: 2.5, peak: 0.12 + i * 0.03 });
    }
    this.tone({ t: t + 0.35, freq: 110, freqEnd: 55, dur: 0.3, peak: 0.7 });
    this.ring(t + 0.35, 147, 0.2, 1.6);
  }
}

export const audioEngine = new AudioEngine();
