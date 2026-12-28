(function () {
  window.FB = window.FB || {};

  class AudioEngine {
    constructor(muted, volume) {
      this.ctx = null;
      this.muted = Boolean(muted);
      this.volume = typeof volume === "number" ? volume : 0.6;
      this.ambientNode = null;
      this.ambientGain = null;
      this.scanOsc = null;
      this.scanGain = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.ambientGain) {
        this.ambientGain.gain.value = this.muted ? 0 : this.volume * 0.05;
      }
      if (this.scanGain && this.muted) {
        this.scanGain.gain.value = 0;
      }
    }

    setVolume(volume) {
      this.volume = Math.max(0, Math.min(1, volume));
      if (this.ambientGain && !this.muted) {
        this.ambientGain.gain.value = this.volume * 0.05;
      }
    }

    startAmbient() {
      const ctx = this.ensureContext();
      if (!ctx || this.ambientNode) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 58;
      gain.gain.value = this.muted ? 0 : this.volume * 0.05;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.ambientNode = osc;
      this.ambientGain = gain;
    }

    setScanning(active) {
      if (this.muted) {
        if (this.scanGain) this.scanGain.gain.value = 0;
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (!this.scanOsc) {
        this.scanOsc = ctx.createOscillator();
        this.scanGain = ctx.createGain();
        this.scanOsc.type = "triangle";
        this.scanOsc.frequency.value = 210;
        this.scanGain.gain.value = 0;
        this.scanOsc.connect(this.scanGain);
        this.scanGain.connect(ctx.destination);
        this.scanOsc.start();
      }
      this.scanGain.gain.setTargetAtTime(active ? this.volume * 0.06 : 0, ctx.currentTime, 0.04);
      this.scanOsc.frequency.setTargetAtTime(active ? 260 : 180, ctx.currentTime, 0.06);
    }

    playTone(freq, duration, type, gainScale, slideTo) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      const peak = Math.max(0.001, this.volume * (gainScale || 0.14));
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playClick() { this.playTone(520, 0.06, "triangle", 0.09, 680); }
    playBeat() { this.playTone(130, 0.05, "sine", 0.045, 70); }
    playPerfect() { this.playTone(660, 0.12, "triangle", 0.11, 990); }
    playDetect() {
      this.playTone(440, 0.14, "sine", 0.15, 660);
      setTimeout(() => this.playTone(660, 0.18, "triangle", 0.14, 880), 80);
    }
    playEMP() {
      this.playTone(220, 0.42, "sawtooth", 0.16, 48);
    }
    playAlarm() {
      this.playTone(760, 0.16, "square", 0.08, 520);
    }
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.28, "triangle", 0.14), idx * 95);
      });
    }
    playDefeat() {
      this.playTone(280, 0.35, "sawtooth", 0.14, 110);
      setTimeout(() => this.playTone(180, 0.45, "sawtooth", 0.12, 70), 180);
    }
  }

  FB.AudioEngine = AudioEngine;
})();
