/** Web Audio API로 실시간 합성하는 효과음 (외부 음원 파일 없음) */
export type SoundName =
  | "start"
  | "shoot"
  | "hit"
  | "explode"
  | "bigExplode"
  | "powerup"
  | "maxPower"
  | "item"
  | "shield"
  | "shieldBreak"
  | "playerHit"
  | "bomb"
  | "boom"
  | "warning"
  | "gameOver";

/** 같은 효과음이 너무 촘촘히 겹치지 않도록 최소 간격(초) */
const THROTTLE: Partial<Record<SoundName, number>> = {
  shoot: 0.075,
  hit: 0.05,
  explode: 0.04,
  item: 0.05,
};

const MASTER_VOLUME = 0.35;

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private last: Partial<Record<SoundName, number>> = {};
  muted = false;

  /** 사용자 입력(클릭/키) 안에서 호출해야 브라우저가 오디오를 허용함 */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setValueAtTime(m ? 0 : MASTER_VOLUME, this.ctx.currentTime);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, cutoff: number, cutoffEnd = cutoff, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(cutoff, t);
    f.frequency.exponentialRampToValueAtTime(cutoffEnd, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private arp(notes: number[], step: number, dur: number, type: OscillatorType, vol: number) {
    notes.forEach((n, i) => this.tone(n, dur, type, vol, undefined, i * step));
  }

  play(name: SoundName) {
    if (!this.ctx || this.muted || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const gap = THROTTLE[name];
    if (gap && now - (this.last[name] ?? -1) < gap) return;
    this.last[name] = now;

    switch (name) {
      case "start":
        this.arp([262, 392, 523, 784], 0.07, 0.14, "square", 0.08);
        break;
      case "shoot":
        this.tone(1100, 0.05, "square", 0.025, 520);
        break;
      case "hit":
        this.tone(320, 0.04, "square", 0.03, 180);
        break;
      case "explode":
        this.noise(0.28, 0.32, 2200, 180);
        this.tone(170, 0.22, "sine", 0.25, 50);
        break;
      case "bigExplode":
        this.noise(1.3, 0.55, 1500, 60);
        this.tone(110, 1.1, "sine", 0.45, 28);
        this.noise(0.8, 0.4, 900, 60, 0.25);
        this.noise(0.6, 0.35, 1200, 80, 0.55);
        break;
      case "powerup":
        this.arp([523, 659, 784, 1047, 1319], 0.06, 0.14, "triangle", 0.16);
        this.tone(1568, 0.3, "sine", 0.06, 2093, 0.3);
        break;
      case "maxPower":
        this.arp([523, 659, 784, 1047, 1319, 1568, 2093], 0.055, 0.18, "square", 0.08);
        this.arp([262, 330, 392, 523], 0.1, 0.4, "triangle", 0.12);
        break;
      case "item":
        this.tone(988, 0.07, "square", 0.07);
        this.tone(1319, 0.18, "square", 0.07, undefined, 0.07);
        break;
      case "shield":
        this.tone(400, 0.35, "sine", 0.2, 1300);
        this.tone(600, 0.35, "triangle", 0.08, 1800, 0.05);
        break;
      case "shieldBreak":
        this.noise(0.25, 0.3, 6000, 800);
        this.tone(1300, 0.3, "sawtooth", 0.1, 250);
        break;
      case "playerHit":
        this.noise(0.9, 0.6, 2600, 90);
        this.tone(420, 0.8, "sawtooth", 0.2, 40);
        break;
      case "bomb":
        this.tone(1500, 0.4, "sine", 0.07, 450);
        break;
      case "boom":
        this.noise(0.45, 0.5, 1000, 90);
        this.tone(130, 0.38, "sine", 0.4, 38);
        break;
      case "warning":
        for (let i = 0; i < 4; i++) {
          this.tone(660, 0.22, "sawtooth", 0.09, undefined, i * 0.45);
          this.tone(440, 0.22, "sawtooth", 0.09, undefined, i * 0.45 + 0.22);
        }
        break;
      case "gameOver":
        this.arp([392, 330, 262, 196, 131], 0.22, 0.32, "triangle", 0.18);
        break;
    }
  }
}
