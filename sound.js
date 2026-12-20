/**
 * sound.js
 * 使用瀏覽器原生 Web Audio API 即時合成所有互動音效與輕快太空冒險背景音樂
 * （免外部音檔、無 AudioWorklet CORS 限制，在 file:// 直接點開與 GitHub Pages 上皆 100% 穩定運作）
 */

class SoundManager {
  constructor() {
    this.muted = false;
    this.audioUnlocked = false;
    this.ctx = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    // 輕快五聲音階太空探索旋律 (MIDI note numbers)
    this.bgmNotes = [
      60, 64, 67, 72, 69, 67, 64, 62,
      60, 64, 67, 74, 72, 69, 67, 0
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.audioUnlocked) {
      this.audioUnlocked = true;
      if (!this.muted) {
        this.startBGM();
      }
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBGM();
    } else {
      this.unlock();
      this.startBGM();
    }
    return this.muted;
  }

  playTone(freq, duration = 0.16, type = "triangle", volume = 0.14, delaySec = 0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  startBGM() {
    if (this.muted || this.bgmTimer) return;
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.audioUnlocked) return;
      const note = this.bgmNotes[this.bgmStep % this.bgmNotes.length];
      this.bgmStep++;
      if (note > 0) {
        this.playTone(this.midiToHz(note), 0.24, "sine", 0.032, 0);
      }
    }, 380);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // 答對音效：明亮上升和弦琶音
  playCorrect() {
    this.unlock();
    this.playTone(523.25, 0.13, "triangle", 0.18, 0.0);   // C5
    this.playTone(659.25, 0.13, "triangle", 0.18, 0.09);  // E5
    this.playTone(783.99, 0.15, "triangle", 0.18, 0.18);  // G5
    this.playTone(1046.5, 0.28, "sine", 0.2, 0.27);       // C6
  }

  // 答錯音效：低沉兩聲警示音
  playWrong() {
    this.unlock();
    this.playTone(260, 0.18, "sawtooth", 0.1, 0.0);
    this.playTone(195, 0.3, "sawtooth", 0.11, 0.15);
  }

  // 呼叫提示角色波波音效：清脆靈光一閃
  playHint() {
    this.unlock();
    this.playTone(698.46, 0.1, "sine", 0.15, 0.0);
    this.playTone(880.0, 0.12, "sine", 0.15, 0.08);
    this.playTone(1174.66, 0.22, "triangle", 0.15, 0.16);
  }

  // 接近提問者 / 對話觸發音效
  playInteract() {
    this.unlock();
    this.playTone(440, 0.08, "triangle", 0.12, 0.0);
    this.playTone(587.33, 0.12, "triangle", 0.13, 0.07);
  }

  // 收集生態能量晶核音效
  playCrystal() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((hz, i) => {
      this.playTone(hz, 0.18, "triangle", 0.16, i * 0.08);
    });
  }

  // 成功結局凱旋音效
  playVictory() {
    this.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.38, 0.56, 0.7];
    fanfare.forEach((hz, i) => {
      this.playTone(hz, i === 5 ? 0.45 : 0.16, "triangle", 0.18, times[i]);
    });
  }

  // 失敗結局柔和鼓勵音效
  playDefeat() {
    this.unlock();
    const cadence = [392.0, 349.23, 329.63, 261.63];
    cadence.forEach((hz, i) => {
      this.playTone(hz, 0.26, "sine", 0.14, i * 0.18);
    });
  }
}

window.soundFX = new SoundManager();
