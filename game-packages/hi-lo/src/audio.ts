/**
 * HI-LO Web Audio synthesizer (zero external audio files, works completely offline).
 *
 * - Music: Soft midnight-lounge electric piano & warm pad bed (off-the-grid ambient casino mood).
 * - SFX: Crisp card deal, 3D card flip whoosh+snap, ascending win chime (pitched up with streak),
 *   neutral double-tap tie chime, subtle muted loss thud, gold collect cascade, and tactile UI clicks.
 *
 * Respects user preferences and never autoplays unexpectedly until unlocked by user interaction.
 */

const MUSIC_LEVEL = 0.14;
const BPM = 72;
const STEP_SEC = 60 / BPM / 2;
const LOOKAHEAD_SEC = 0.25;

const mtof = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Smooth dark jazz-lounge chord voicings (Dm9 -> G13 -> Cmaj9 -> A7alt)
const CHORDS: number[][] = [
  [50, 57, 60, 64, 67],
  [43, 55, 59, 64, 69],
  [48, 55, 59, 62, 67],
  [45, 55, 58, 61, 67],
];

export class HiLoAudio {
  musicOn = false; // Ambient lounge music defaults to off unless user toggles it on or had it saved on
  soundOn = true;
  onStateChange?: () => void;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private destroyed = false;

  get running(): boolean {
    return !!this.ctx && this.ctx.state === "running";
  }

  unlock(): void {
    if (this.destroyed || typeof window === "undefined") return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      let ctx: AudioContext;
      try {
        ctx = new AC();
      } catch {
        return;
      }
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 4;
      master.connect(comp).connect(ctx.destination);
      this.master = master;

      const musicBus = ctx.createGain();
      musicBus.gain.value = this.musicOn ? MUSIC_LEVEL : 0;
      musicBus.connect(master);
      this.musicBus = musicBus;

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.soundOn ? 1 : 0;
      sfxBus.connect(master);
      this.sfxBus = sfxBus;

      const nb = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
      const data = nb.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;

      ctx.onstatechange = () => {
        this.onStateChange?.();
        if (ctx.state === "running" && this.musicOn) this.beginScheduler();
      };
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    if (this.musicOn && this.ctx.state === "running") {
      this.beginScheduler();
    }
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    if (on) this.unlock();
    if (this.ctx && this.musicBus) {
      const t = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(t);
      this.musicBus.gain.setTargetAtTime(on ? MUSIC_LEVEL : 0, t, 0.08);
    }
    if (on && this.running) this.beginScheduler();
    else if (!on) this.stopScheduler();
  }

  setSound(on: boolean) {
    this.soundOn = on;
    if (on) this.unlock();
    if (this.ctx && this.sfxBus) {
      const t = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(t);
      this.sfxBus.gain.setTargetAtTime(on ? 1 : 0, t, 0.02);
    }
  }

  suspend() {
    if (this.ctx?.state === "running") void this.ctx.suspend().catch(() => {});
  }

  resume() {
    if (this.ctx?.state === "suspended") void this.ctx.resume().catch(() => {});
  }

  destroy() {
    this.destroyed = true;
    this.stopScheduler();
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.onStateChange = undefined;
    if (ctx) {
      ctx.onstatechange = null;
      void ctx.close().catch(() => {});
    }
  }

  /* ------------------------------ Music Scheduler ------------------------------ */

  private beginScheduler() {
    if (!this.ctx || this.timer || !this.musicOn) return;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.tickMusic(), 40);
  }

  private stopScheduler() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tickMusic() {
    const c = this.ctx;
    if (!c || !this.musicOn || c.state !== "running") return;
    if (this.nextTime < c.currentTime - 0.5) this.nextTime = c.currentTime + 0.05;
    while (this.nextTime < c.currentTime + LOOKAHEAD_SEC) {
      this.scheduleStep(this.step, this.nextTime);
      this.nextTime += STEP_SEC;
      this.step++;
    }
  }

  private scheduleStep(step: number, when: number) {
    const c = this.ctx;
    if (!c || !this.musicBus) return;
    const s = step % 16;
    const chord = CHORDS[Math.floor(step / 16) % CHORDS.length];

    // Warm root bass on beat 1 and 9
    if (s === 0 || s === 8) {
      this.musicTone(mtof(chord[0] - 12), when, 1.4, 0.22, "sine", 340);
    }
    // Electric piano chord stab on 0 and 6
    if (s === 0 || s === 6 || s === 12) {
      const gain = s === 0 ? 0.065 : 0.04;
      const dur = s === 0 ? 1.8 : 0.9;
      chord.slice(1).forEach((m, idx) => {
        this.musicTone(mtof(m), when + idx * 0.018, dur, gain, "triangle", 1500);
      });
    }
    // Soft brush pulse on off-beats
    if (s % 4 === 2 && this.noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = 5800;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(0.02, when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);
      src.connect(f).connect(g).connect(this.musicBus);
      src.start(when, Math.random() * 0.8);
      src.stop(when + 0.1);
    }
  }

  private musicTone(freq: number, when: number, dur: number, peak: number, type: OscillatorType, lpFreq: number) {
    const c = this.ctx;
    if (!c || !this.musicBus) return;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = lpFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(lp).connect(g).connect(this.musicBus);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  }

  /* ------------------------------ SFX Helpers ------------------------------ */

  private sfxReady(): AudioContext | null {
    const c = this.ctx;
    if (!c || !this.sfxBus || !this.soundOn || c.state !== "running") return null;
    return c;
  }

  private tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; delay?: number; toFreq?: number; attack?: number } = {}) {
    const c = this.sfxReady();
    if (!c || !this.sfxBus) return;
    const t = c.currentTime + (opts.delay ?? 0);
    const osc = c.createOscillator();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (opts.toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.toFreq), t + dur);

    const g = c.createGain();
    const atk = opts.attack ?? 0.004;
    const peak = opts.gain ?? 0.12;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private noiseBurst(dur: number, gain: number, f0: number, f1: number, delay = 0, type: BiquadFilterType = "bandpass") {
    const c = this.sfxReady();
    if (!c || !this.sfxBus || !this.noiseBuf) return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = 1.1;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t, Math.random() * 0.7);
    src.stop(t + dur + 0.03);
  }

  /* ------------------------------ Game SFX ------------------------------ */

  click() {
    this.tone(760, 0.045, { type: "triangle", gain: 0.08, toFreq: 520, attack: 0.002 });
  }

  chip() {
    this.tone(1680, 0.05, { type: "triangle", gain: 0.08, attack: 0.002 });
    this.tone(240, 0.06, { type: "sine", gain: 0.07, toFreq: 130, attack: 0.002 });
    this.noiseBurst(0.025, 0.08, 3200, 2600, 0, "highpass");
  }

  cardDeal() {
    this.noiseBurst(0.11, 0.14, 900, 2800, 0, "bandpass");
    this.tone(260, 0.07, { type: "triangle", gain: 0.08, toFreq: 160, delay: 0.05 });
  }

  cardFlip() {
    // Soft air whoosh as card lifts, followed by crisp felt snap at peak
    this.noiseBurst(0.15, 0.16, 1100, 4200, 0.02, "bandpass");
    this.noiseBurst(0.035, 0.18, 4800, 3200, 0.14, "highpass");
    this.tone(420, 0.06, { type: "triangle", gain: 0.07, toFreq: 240, delay: 0.14 });
  }

  correct(streak: number) {
    // Bright emerald chime, gently rising in pitch with streak (capped at +8 semitones)
    const semitones = Math.min(8, Math.max(0, streak - 1));
    const factor = Math.pow(2, semitones / 12);
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this.tone(f * factor, 0.34, { type: "triangle", gain: 0.09, delay: idx * 0.055 });
      this.tone(f * factor * 2, 0.2, { type: "sine", gain: 0.035, delay: idx * 0.055 });
    });
  }

  tie() {
    // Neutral gold push double chime
    this.tone(440, 0.25, { type: "sine", gain: 0.085, delay: 0 });
    this.tone(440, 0.28, { type: "sine", gain: 0.085, delay: 0.11 });
  }

  incorrect() {
    // Muted low felt thud + subtle descending tone
    this.tone(210, 0.32, { type: "triangle", gain: 0.11, toFreq: 118, attack: 0.008 });
    this.tone(130, 0.38, { type: "sine", gain: 0.08, toFreq: 78, delay: 0.06, attack: 0.008 });
  }

  collect() {
    // Warm celebratory cascade
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone(f, 0.45, { type: "triangle", gain: 0.095, delay: idx * 0.06 });
      this.tone(f * 1.5, 0.3, { type: "sine", gain: 0.035, delay: idx * 0.06 + 0.02 });
    });
  }
}
