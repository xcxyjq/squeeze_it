// 纯 Web Audio 合成的捏捏音效，不依赖任何音频文件
export class SoundEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this._unavailable = false;
    this._quiet = false;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) this.unlock();
  }

  unlock() {
    if (!this.enabled || this._unavailable) return false;
    try {
      if (!this.ctx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) {
          this._unavailable = true;
          return false;
        }
        this.ctx = new AudioCtor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.72;
        this.master.connect(this.ctx.destination);
        this._buildNoise();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    } catch {
      this._unavailable = true;
      return false;
    }
  }

  _buzz(pattern) {
    try {
      if (this.enabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
    } catch {}
  }

  _ready() {
    if (!this.enabled) return false;
    return this.unlock() && Boolean(this.ctx);
  }

  _buildNoise() {
    const length = Math.floor(this.ctx.sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
  }

  _noise({ duration = 0.12, gain = 0.2, type = 'bandpass', freq = 1200, q = 0.8, when = 0, fadeAt = 0 }) {
    const c = this.ctx;
    if (!this.noiseBuffer) this._buildNoise();
    const t = c.currentTime + when;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const g = c.createGain();
    const scaledGain = gain * (this._quiet ? 1 : 2);
    const peak = Math.max(0.0002, scaledGain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    if (fadeAt > 0) {
      // 先保持一段音量，再线性渐淡到无声，避免长音效在中途就衰减得听不见或被截断
      const holdEnd = t + Math.max(0.02, duration * Math.min(0.85, fadeAt));
      g.gain.setValueAtTime(peak, holdEnd);
      g.gain.linearRampToValueAtTime(0.0001, t + duration);
    } else {
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    }
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    const offset = Math.random() * 0.25;
    // 噪声缓冲只有 1.2 秒，长音效必须循环播放才不会中途突然断掉
    if (offset + duration + 0.06 > this.noiseBuffer.duration) src.loop = true;
    src.start(t, offset, duration + 0.04);
    src.stop(t + duration + 0.06);
  }

  _tone({
    freq = 440,
    freqEnd = freq,
    duration = 0.15,
    gain = 0.16,
    type = 'sine',
    when = 0,
    attack = 0.008,
  }) {
    const c = this.ctx;
    const t = c.currentTime + when;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (freqEnd !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    const g = c.createGain();
    const scaledGain = gain * (this._quiet ? 1 : 2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, scaledGain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  }

  /** 脆皮捏捏：多次细碎的脆裂随机叠加，每一次听起来都不一样 */
  crisp(pitch = 1, { strength = 1 } = {}) {
    if (!this._ready()) return;
    this._buzz(10);
    const level = Math.max(0.35, strength);
    const snaps = 2 + Math.floor(Math.random() * 4);
    let when = 0;
    for (let i = 0; i < snaps; i += 1) {
      const dur = 0.014 + Math.random() * 0.05;
      const freq = (1500 + Math.random() * 3600) * pitch;
      const gain = (0.09 + Math.random() * 0.16) * level;
      const high = Math.random() < 0.55;
      this._noise({
        duration: dur,
        gain,
        type: high ? 'highpass' : 'bandpass',
        freq,
        q: high ? 0.55 + Math.random() * 0.5 : 0.8 + Math.random() * 1.8,
        when,
      });
      // 碎片弹开时的细小高频泛音
      if (Math.random() < 0.45) {
        this._noise({
          duration: 0.016 + Math.random() * 0.02,
          gain: gain * 0.55,
          type: 'bandpass',
          freq: (3200 + Math.random() * 3800) * pitch,
          q: 2.4,
          when: when + dur * 0.35,
        });
      }
      when += 0.012 + Math.random() * 0.03;
    }
    const lowFreq = (150 + Math.random() * 90) * pitch;
    this._tone({
      freq: lowFreq,
      freqEnd: lowFreq * (0.42 + Math.random() * 0.2),
      duration: 0.06 + Math.random() * 0.05,
      gain: 0.07 + Math.random() * 0.05 + 0.05 * (level - 1),
      type: Math.random() < 0.5 ? 'triangle' : 'sawtooth',
    });
    // 偶尔有一声大裂后的回弹余震
    if (Math.random() < 0.35) {
      this._noise({ duration: 0.11 + Math.random() * 0.09, gain: 0.05, type: 'bandpass', freq: 900 + Math.random() * 1500, q: 1.1, when: when + 0.02 });
    }
  }

  /** 脆皮拖动：更轻更密的碎屑声 */
  crunch(pitch = 1) {
    if (!this._ready()) return;
    this._buzz(6);
    const count = 1 + Math.floor(Math.random() * 3);
    let when = 0;
    for (let i = 0; i < count; i += 1) {
      const high = Math.random() < 0.6;
      this._noise({
        duration: 0.012 + Math.random() * 0.03,
        gain: 0.06 + Math.random() * 0.1,
        type: high ? 'highpass' : 'bandpass',
        freq: (1900 + Math.random() * 3200) * pitch,
        q: high ? 0.5 : 1 + Math.random() * 1.6,
        when,
      });
      when += 0.01 + Math.random() * 0.025;
    }
    this._tone({ freq: (170 + Math.random() * 70) * pitch, freqEnd: 70 * pitch, duration: 0.05, gain: 0.035, type: 'triangle' });
  }

  /** 脆皮被揉碎后：沙沙的、软糯的绵密声 */
  mush(pitch = 1, softness = 1) {
    if (!this._ready()) return;
    this._buzz(8);
    const level = Math.max(0.35, Math.min(1.2, softness));
    // 软糯的闷闷揉捏声：整体压低，不抢戏
    this._noise({ duration: 0.22, gain: 0.09 * level, type: 'lowpass', freq: 600 * pitch, q: 0.8 });
    this._tone({ freq: 112 * pitch, freqEnd: 62 * pitch, duration: 0.17, gain: 0.05 * level, type: 'sine' });
    // 沙沙的细碎颗粒声：软糯里带着一点沙沙的摩擦感
    const grains = 5 + Math.floor(Math.random() * 4);
    let when = 0;
    for (let i = 0; i < grains; i += 1) {
      this._noise({
        duration: 0.05 + Math.random() * 0.06,
        gain: (0.03 + Math.random() * 0.035) * level,
        type: 'bandpass',
        freq: (1500 + Math.random() * 2100) * pitch,
        q: 0.5 + Math.random() * 0.7,
        when,
      });
      when += 0.024 + Math.random() * 0.036;
    }
    // 一层很轻的沙沙底噪
    this._noise({ duration: 0.2, gain: 0.018 * level, type: 'highpass', freq: 2600 * pitch, q: 0.4, when: 0.02 });
  }

  /** 吸手指手作球：黏住、拉丝的湿啵声 */
  stick(pitch = 1) {
    if (!this._ready()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const src = c.createBufferSource();
    const len = 0.11 + Math.random() * 0.05;
    const rate = 0.65 + Math.random() * 0.35;
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(rate, t);
    src.playbackRate.exponentialRampToValueAtTime(rate * 1.7, t + len);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.2, t);
    filter.frequency.setValueAtTime(520 * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(1500 * pitch, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.3, len + 0.03);
    src.stop(t + len + 0.05);
    this._tone({ freq: 260 * pitch, freqEnd: 130 * pitch, duration: len * 0.9, gain: 0.09, type: 'sine' });
  }

  /** 吸手指手作球：拔出来的“啵”与拉丝回弹 */
  unstuck(pitch = 1) {
    if (!this._ready()) return;
    this._tone({ freq: 170 * pitch, freqEnd: 520 * pitch, duration: 0.075, gain: 0.16, type: 'sine' });
    this._tone({ freq: 430 * pitch, freqEnd: 240 * pitch, duration: 0.13, gain: 0.09, type: 'triangle', when: 0.06 });
    this._noise({ duration: 0.12, gain: 0.07, type: 'bandpass', freq: 880 * pitch, q: 2.1 });
  }

  /** 软塑料袋被捏住：薄膜起皱的细碎响声 + 袋内液体的闷响 */
  crinkle(pitch = 1, strength = 1) {
    if (!this._ready()) return;
    this._buzz(5);
    const level = Math.max(0.3, strength);
    const bursts = 3 + Math.floor(Math.random() * 3);
    let when = 0;
    for (let i = 0; i < bursts; i += 1) {
      this._noise({
        duration: 0.028 + Math.random() * 0.05,
        gain: (0.035 + Math.random() * 0.05) * level,
        type: 'bandpass',
        freq: (1050 + Math.random() * 2700) * pitch,
        q: 1.7 + Math.random() * 2.2,
        when,
      });
      when += 0.013 + Math.random() * 0.03;
    }
    this._noise({ duration: 0.17, gain: 0.05 * level, type: 'lowpass', freq: 430 * pitch, q: 1.1 });
    this._tone({ freq: 118 * pitch, freqEnd: 72 * pitch, duration: 0.15, gain: 0.055 * level, type: 'sine' });
  }

  /** 薯皮 / 脆壳被扯开：带纤维感的撕裂声 */
  tear(pitch = 1) {
    if (!this._ready()) return;
    const c = this.ctx;
    const t = c.currentTime;
    if (!this.noiseBuffer) this._buildNoise();
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(0.9 + Math.random() * 0.3, t);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.4, t);
    filter.frequency.setValueAtTime(520 * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(1500 * pitch, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.3, 0.22);
    src.stop(t + 0.24);
    this._noise({ duration: 0.03, gain: 0.09, type: 'highpass', freq: 2400 * pitch, when: 0.012 });
  }

  /** 流心蜜浆被挤出来：黏糯的咕唧声 */
  ooze(pitch = 1) {
    if (!this._ready()) return;
    const c = this.ctx;
    const t = c.currentTime;
    if (!this.noiseBuffer) this._buildNoise();
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(0.55 + Math.random() * 0.2, t);
    src.playbackRate.exponentialRampToValueAtTime(1.25, t + 0.22);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.4, t);
    filter.frequency.setValueAtTime(260 * pitch, t);
    filter.frequency.exponentialRampToValueAtTime(760 * pitch, t + 0.11);
    filter.frequency.exponentialRampToValueAtTime(320 * pitch, t + 0.32);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.3, 0.4);
    src.stop(t + 0.42);
    this._tone({ freq: 150 * pitch, freqEnd: 74 * pitch, duration: 0.26, gain: 0.11, type: 'sine' });
  }

  /** 慢回弹 / 手作球：柔软的“噗叽” */
  squish(pitch = 1) {
    if (!this._ready()) return;
    this._buzz(8);
    this._noise({ duration: 0.19, gain: 0.2, type: 'lowpass', freq: 560 * pitch, q: 1.4 });
    this._tone({ freq: 150 * pitch, freqEnd: 68 * pitch, duration: 0.17, gain: 0.14, type: 'sine' });
  }

  /** 荧光捏捏：脆皮捏碎后袋内液体荡开的水声 */
  waterSplash(pitch = 1) {
    if (!this._ready()) return;
    this._buzz(6);
    const c = this.ctx;
    const t = c.currentTime;
    if (!this.noiseBuffer) this._buildNoise();
    // 主水花：带通噪声从亮到闷快速扫下，像一小股液体被挤开
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    src.playbackRate.setValueAtTime(0.85 + Math.random() * 0.25, t);
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.15, t);
    band.frequency.setValueAtTime(1250 * pitch, t);
    band.frequency.exponentialRampToValueAtTime(460 * pitch, t + 0.24);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    src.connect(band);
    band.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.3, 0.36);
    src.stop(t + 0.38);
    this._noise({ duration: 0.2, gain: 0.085, type: 'lowpass', freq: 540 * pitch, q: 1.25, when: 0.02 });
    // 溅开的小水珠
    const drops = 4 + Math.floor(Math.random() * 3);
    let when = 0.035;
    for (let i = 0; i < drops; i += 1) {
      const f = (540 + Math.random() * 320) * pitch;
      this._tone({
        freq: f,
        freqEnd: f * (0.5 + Math.random() * 0.22),
        duration: 0.055 + Math.random() * 0.03,
        gain: 0.055 - i * 0.004,
        type: 'sine',
        when,
      });
      when += 0.024 + Math.random() * 0.03;
    }
  }

  /** 气泡破裂 */
  pop() {
    if (!this._ready()) return;
    this._tone({ freq: 460, freqEnd: 960, duration: 0.075, gain: 0.2, type: 'sine' });
    this._tone({ freq: 1250, freqEnd: 1900, duration: 0.05, gain: 0.06, type: 'triangle', when: 0.008 });
    this._noise({ duration: 0.04, gain: 0.1, type: 'highpass', freq: 2600 });
  }

  /** 手作球：拉开 / 揉搓的黏糯声 */
  knead() {
    if (!this._ready()) return;
    this._noise({ duration: 0.15, gain: 0.09, type: 'bandpass', freq: 420 + Math.random() * 220, q: 2.2 });
    this._tone({ freq: 98 + Math.random() * 28, freqEnd: 64, duration: 0.13, gain: 0.07, type: 'sine' });
  }

  /** 硅胶猫爪：带音高的 Q 弹 boing */
  boing(freq = 523.25) {
    if (!this._ready()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.12, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.95, t + 0.055);
    osc.frequency.linearRampToValueAtTime(freq * 1.035, t + 0.16);
    osc.frequency.linearRampToValueAtTime(freq * 0.985, t + 0.3);
    osc.frequency.linearRampToValueAtTime(freq, t + 0.44);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.6);
    this._tone({ freq: freq * 2, duration: 0.16, gain: 0.035, type: 'triangle' });
    this._noise({ duration: 0.035, gain: 0.06, type: 'highpass', freq: 2200 });
  }

  /** 红豆牛乳棒：咔嚓掰断 */
  snap() {
    if (!this._ready()) return;
    this._buzz(14);
    this._noise({ duration: 0.13, gain: 0.3, type: 'highpass', freq: 1500, q: 0.6 });
    this._noise({ duration: 0.1, gain: 0.22, type: 'bandpass', freq: 2700, q: 1.1, when: 0.035 });
    this._noise({ duration: 0.09, gain: 0.14, type: 'highpass', freq: 3800, when: 0.085 });
    this._tone({ freq: 150, freqEnd: 48, duration: 0.2, gain: 0.2, type: 'triangle' });
  }

  /** 粉末倒进水里：细密嘶嘶声，可循环调用 */
  sizzle(pitch = 1, duration = 0.5) {
    if (!this._ready()) return;
    this._noise({ duration, gain: 0.1, type: 'highpass', freq: 3600 * pitch, q: 0.5, fadeAt: 0.02 });
    this._noise({ duration: duration * 0.88, gain: 0.07, type: 'bandpass', freq: 1900 * pitch, q: 0.9, when: 0.04, fadeAt: 0.015 });
    const pops = Math.max(2 + Math.floor(Math.random() * 3), Math.round(duration * 6 + Math.random() * 2));
    for (let i = 0; i < pops; i += 1) {
      const when = Math.random() * duration * 0.94;
      this._tone({
        freq: (520 + Math.random() * 900) * pitch,
        freqEnd: (900 + Math.random() * 1100) * pitch,
        duration: 0.04,
        gain: 0.04 * (1 - when / duration),
        when,
      });
    }
  }

  /** 气泡全部跑光：细密的嘶——可指定持续时间模拟持续反应 */
  fizz(pitch = 1, duration = 0.46) {
    if (!this._ready()) return;
    const fadeDuration = duration * 0.72;
    this._noise({ duration: fadeDuration, gain: 0.13, type: 'highpass', freq: 4200 * pitch, q: 0.5, fadeAt: 0.025 });
    this._noise({ duration: fadeDuration * 0.9, gain: 0.055, type: 'bandpass', freq: 2300 * pitch, q: 0.7, when: duration * 0.03, fadeAt: 0.02 });
    const pops = Math.max(4, Math.round(fadeDuration * 14));
    for (let i = 0; i < pops; i += 1) {
      const when = Math.random() * fadeDuration * 0.94;
      const decay = Math.pow(1 - when / fadeDuration, 1.7);
      this._tone({
        freq: (700 + Math.random() * 600) * pitch,
        freqEnd: (1250 + Math.random() * 900) * pitch,
        duration: 0.04,
        gain: 0.045 * decay,
        when,
      });
    }
  }

  /** 气泡咕噜咕噜往上冒：一串低低的圆泡声 */
  gurgle(pitch = 1) {
    if (!this._ready()) return;
    const blips = 4 + Math.floor(Math.random() * 3);
    let when = 0;
    for (let i = 0; i < blips; i += 1) {
      const f = (105 + Math.random() * 48) * pitch;
      this._tone({
        freq: f,
        freqEnd: f * (1.7 + Math.random() * 0.7),
        duration: 0.085,
        gain: 0.15 - i * 0.012,
        type: 'sine',
        when,
      });
      when += 0.07 + Math.random() * 0.045;
    }
    this._noise({ duration: 0.4, gain: 0.075, type: 'bandpass', freq: 420 * pitch, q: 1.3 });
    this._noise({ duration: 0.3, gain: 0.05, type: 'lowpass', freq: 300 * pitch, when: 0.05 });
  }

  /** 再次捏破袋里的小气泡：比捏碎脆皮块时的水声更小、更轻，带一点气泡声和水声。 */
  bubbleTap(pitch = 1) {
    if (!this._ready()) return;
    const f = 250 + Math.random() * 80;
    this._tone({ freq: f * pitch, freqEnd: f * (1.9 + Math.random() * 0.5) * pitch, duration: 0.06, gain: 0.075, type: 'sine' });
    this._tone({ freq: 720 * pitch, freqEnd: 1180 * pitch, duration: 0.04, gain: 0.04, type: 'triangle', when: 0.012 });
    this._noise({ duration: 0.13, gain: 0.045, type: 'bandpass', freq: (560 + Math.random() * 180) * pitch, q: 1.5 });
    this._noise({ duration: 0.11, gain: 0.028, type: 'lowpass', freq: 360 * pitch, q: 1.2, when: 0.02 });
    // 气泡吱吱声：细细的高频碎裂声 + 两三个高高的小泡音
    this._noise({ duration: 0.16, gain: 0.036, type: 'highpass', freq: (4300 + Math.random() * 900) * pitch, q: 0.65, when: 0.015 });
    for (let i = 0; i < 3; i += 1) {
      this._tone({
        freq: (1350 + Math.random() * 800) * pitch,
        freqEnd: (2000 + Math.random() * 1000) * pitch,
        duration: 0.032,
        gain: 0.026,
        type: 'triangle',
        when: 0.018 + i * 0.042 + Math.random() * 0.018,
      });
    }
  }

  /** 气泡从液体里长出来：先是低低的水声，再接一个轻脆的泡音。 */
  bubbleRise(pitch = 1) {
    if (!this._ready()) return;
    this._noise({ duration: 0.24, gain: 0.045, type: 'lowpass', freq: 520 * pitch, q: 1.4 });
    this._tone({ freq: 190 * pitch, freqEnd: 420 * pitch, duration: 0.16, gain: 0.07, type: 'sine' });
    this._tone({ freq: 680 * pitch, freqEnd: 1120 * pitch, duration: 0.055, gain: 0.045, type: 'triangle', when: 0.12 });
  }

  /**
   * 脆皮玩具开捏前的三下四指连敲，模拟视频开场的指节落在脆皮上的连续声。
   * muffled = true 时是隔着袋子的敲击：高频被袋膜吸掉，声音发闷；
   * water = true 时袋里还有液体，敲击会带出咕叽咕叽的水声。
   */
  fingerKnock(pitch = 1, toneShift = 1, { muffled = false, water = false, crisp = false, muffle = 0 } = {}) {
    if (!this._ready()) return;
    this._quiet = true;
    const offsets = [0, 0.42, 0.84];
    offsets.forEach((groupWhen) => {
      for (let finger = 0; finger < 4; finger += 1) {
        const when = groupWhen + finger * 0.038;
        if (muffled) {
          // 隔着袋子：低沉发闷的“噗噗”敲击，高频外壳被压低；crisp 款只是稍微多留一点脆边，整体依然闷
          const crispLevel = crisp === true ? 1 : Number(crisp) || 0;
          const crispFreq = 1 + 0.14 * crispLevel;
          const crispGain = 1 + 0.3 * crispLevel;
          const crispLoud = 1 + 0.18 * crispLevel;
          const muffleLevel = Math.max(0, Math.min(0.8, Number(muffle) || 0));
          // 更闷靠压低高频并补一点增益，音量本身不往下掉
          const muffleFreq = 1 - 0.32 * muffleLevel;
          const muffleGain = 1 + 0.22 * muffleLevel;
          this._noise({ duration: 0.05, gain: (0.12 - finger * 0.008) * (1 + 0.05 * crispLevel) * crispLoud * muffleGain, type: 'lowpass', freq: (620 + finger * 55) * pitch * toneShift * crispFreq * muffleFreq, q: 0.9 + 0.25 * crispLevel + 0.25 * muffleLevel, when });
          this._noise({ duration: 0.03, gain: (0.035 + finger * 0.0015) * crispGain * crispLoud * muffleGain, type: 'bandpass', freq: (1250 + finger * 90) * pitch * toneShift * (1 + 0.2 * crispLevel) * (1 - 0.42 * muffleLevel), q: 1.1 + 0.4 * crispLevel, when });
          this._tone({ freq: (126 + finger * 11) * pitch * toneShift * (1 - 0.08 * muffleLevel), freqEnd: (74 + finger * 6) * pitch * toneShift * (1 - 0.08 * muffleLevel), duration: 0.062, gain: (0.2 - finger * 0.012) * (1 - 0.05 * crispLevel) * crispLoud * muffleGain, type: finger % 2 ? 'sine' : 'triangle', when });
        } else {
          // 没有袋子：干脆清亮的敲壳声；脆度越高越亮、越响一点
          const crispLevel = crisp === true ? 1 : Math.max(0, Number(crisp) || 0);
          const muffleLevel = Math.max(0, Math.min(0.8, Number(muffle) || 0));
          const dryFreq = (0.86 + 0.16 * crispLevel) * (1 - 0.28 * muffleLevel);
          const dryGain = (0.72 + 0.28 * crispLevel) * (1 - 0.3 * muffleLevel);
          this._noise({ duration: 0.04, gain: (0.25 - finger * 0.018) * dryGain, type: 'highpass', freq: (2400 + finger * 260) * pitch * toneShift * dryFreq, q: 1.8, when });
          this._noise({ duration: 0.022, gain: (0.09 - finger * 0.008) * dryGain, type: 'bandpass', freq: (3600 + finger * 320) * pitch * toneShift * dryFreq, q: 2.2, when: when + 0.004 });
          this._tone({ freq: (208 + finger * 18) * pitch * toneShift * dryFreq, freqEnd: (128 + finger * 10) * pitch * toneShift * dryFreq, duration: 0.042, gain: 0.17 * dryGain, type: finger % 2 ? 'square' : 'triangle', when });
        }
      }
      if (water) {
        // 每一下敲击后，袋里液体跟着晃出一小串咕叽咕叽的水泡声
        const blips = 3 + Math.floor(Math.random() * 2);
        for (let b = 0; b < blips; b += 1) {
          const f = (118 + Math.random() * 66) * pitch * toneShift;
          const when = groupWhen + 0.02 + b * (0.075 + Math.random() * 0.03);
          this._tone({ freq: f, freqEnd: f * (1.7 + Math.random() * 0.7), duration: 0.095, gain: 0.17 - b * 0.016, type: 'sine', when });
        }
        // 液体拍打袋壁的湿漉漉水声
        this._noise({ duration: 0.22, gain: 0.125, type: 'bandpass', freq: (360 + Math.random() * 140) * pitch, q: 1.5, when: groupWhen + 0.03 });
        this._noise({ duration: 0.17, gain: 0.085, type: 'lowpass', freq: (260 + Math.random() * 80) * pitch, q: 1.2, when: groupWhen + 0.07 });
        // 袋内气泡被震得轻轻破开
        this._tone({ freq: (480 + Math.random() * 220) * pitch, freqEnd: (820 + Math.random() * 260) * pitch, duration: 0.05, gain: 0.075, type: 'sine', when: groupWhen + 0.06 + Math.random() * 0.05 });
      }
    });
    this._quiet = false;
  }

  /** 粉兔子：软乎乎的吱一声 */
  squeak(pitch = 1) {
    if (!this._ready()) return;
    this._tone({ freq: 760 * pitch, freqEnd: 1120 * pitch, duration: 0.11, gain: 0.1, type: 'sine' });
    this._tone({ freq: 1040 * pitch, freqEnd: 840 * pitch, duration: 0.09, gain: 0.06, type: 'sine', when: 0.085 });
  }

  /** 解压完成 / 复原的小琵琶音 */
  heal() {
    if (!this._ready()) return;
    this._quiet = true;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this._tone({ freq, duration: 0.32, gain: 0.1, type: 'sine', when: i * 0.058, attack: 0.012 });
      this._tone({ freq: freq * 2, duration: 0.2, gain: 0.025, type: 'triangle', when: i * 0.058 });
    });
    this._noise({ duration: 0.28, gain: 0.035, type: 'highpass', freq: 5200, when: 0.04 });
    this._quiet = false;
  }

  /** 切换捏捏 */
  select() {
    if (!this._ready()) return;
    this._quiet = true;
    this._tone({ freq: 560, freqEnd: 840, duration: 0.085, gain: 0.085, type: 'triangle' });
    this._noise({ duration: 0.035, gain: 0.04, type: 'highpass', freq: 2800 });
    this._quiet = false;
  }

  /** 普通按钮点击 */
  click() {
    if (!this._ready()) return;
    this._quiet = true;
    this._tone({ freq: 460, freqEnd: 340, duration: 0.045, gain: 0.055, type: 'triangle' });
    this._quiet = false;
  }
}
