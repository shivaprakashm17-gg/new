(function () {
  window.FB = window.FB || {};

  class RhythmSystem {
    constructor(bpm) {
      this.setBPM(bpm || 72);
      this.timer = 0;
      this.pulse = 0;
      this.feedback = "";
      this.feedbackColor = "#38bdf8";
      this.feedbackTimer = 0;
      this.hits = 0;
      this.attempts = 0;
      this.combo = 0;
    }

    setBPM(bpm) {
      this.bpm = bpm;
      this.beatInterval = 60 / bpm;
    }

    reset(bpm) {
      this.setBPM(bpm);
      this.timer = 0;
      this.pulse = 0;
      this.feedback = "";
      this.feedbackTimer = 0;
      this.hits = 0;
      this.attempts = 0;
      this.combo = 0;
    }

    update(dt, onBeat) {
      this.timer += dt;
      if (this.timer >= this.beatInterval) {
        this.timer -= this.beatInterval;
        this.pulse = 1;
        if (onBeat) onBeat();
      }
      this.pulse = Math.max(0, this.pulse - dt * 3.2);
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      }
    }

    evaluateTiming() {
      this.attempts++;
      const distToBeat = Math.min(this.timer, this.beatInterval - this.timer);
      const ratio = distToBeat / this.beatInterval;
      if (ratio <= 0.16) {
        this.hits++;
        this.combo++;
        this.setFeedback("PERFECT", "#22c55e");
        return { quality: "PERFECT", multiplier: 1.5, energyBonus: 10 };
      }
      if (ratio <= 0.30) {
        this.hits++;
        this.combo++;
        this.setFeedback("GOOD", "#38bdf8");
        return { quality: "GOOD", multiplier: 1.15, energyBonus: 4 };
      }
      this.combo = 0;
      this.setFeedback("OFF-BEAT", "#f59e0b");
      return { quality: "MISS", multiplier: 0.9, energyBonus: 0 };
    }

    setFeedback(text, color) {
      this.feedback = text;
      this.feedbackColor = color;
      this.feedbackTimer = 0.7;
    }

    getAccuracy() {
      if (this.attempts === 0) return 100;
      return Math.round((this.hits / this.attempts) * 100);
    }

    draw(ctx, w, h, accent) {
      const cx = w * 0.5;
      const cy = h - 42;
      const maxR = 24;
      const progress = this.timer / this.beatInterval;
      const ringR = 12 + (1 - progress) * 28;

      ctx.save();
      // Base beat circle
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking timing ring
      ctx.strokeStyle = accent || "#38bdf8";
      ctx.globalAlpha = 0.45 + this.pulse * 0.5;
      ctx.lineWidth = 2 + this.pulse * 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Core dot
      ctx.fillStyle = this.pulse > 0.35 ? "#f59e0b" : accent || "#38bdf8";
      ctx.shadowBlur = 12;
      ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, 5 + this.pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      // Accuracy / feedback label
      ctx.shadowBlur = 0;
      ctx.font = "700 12px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`RHYTHM ${this.bpm} BPM`, cx, cy + 36);

      if (this.feedbackTimer > 0 && this.feedback) {
        ctx.globalAlpha = Math.min(1, this.feedbackTimer * 2);
        ctx.fillStyle = this.feedbackColor;
        ctx.font = "700 14px Consolas, monospace";
        ctx.fillText(this.combo > 1 ? `${this.feedback} x${this.combo}` : this.feedback, cx, cy - 34);
      }
      ctx.restore();
    }
  }

  FB.RhythmSystem = RhythmSystem;
})();
