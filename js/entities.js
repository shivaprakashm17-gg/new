(function () {
  window.FB = window.FB || {};

  class HeatSource {
    constructor(opts) {
      this.id = opts.id;
      this.lane = opts.lane;
      this.x = opts.x;
      this.y = opts.y;
      this.baseX = opts.x;
      this.radius = opts.radius || 26;
      this.progress = 0; // 0..100
      this.detected = false;
      this.revealAlpha = 0;
      this.moving = Boolean(opts.moving);
      this.moveRange = opts.moveRange || 0;
      this.moveSpeed = opts.moveSpeed || 0;
      this.phase = opts.phase || 0;
      this.isReactor = Boolean(opts.isReactor);
    }

    update(dt, w, isBeingScanned) {
      if (this.moving && !this.detected) {
        this.phase += dt * this.moveSpeed;
        const margin = w * 0.14;
        this.x = Math.max(margin, Math.min(w - margin, this.baseX + Math.sin(this.phase) * this.moveRange));
      }

      if (this.detected) {
        this.revealAlpha = Math.min(1, this.revealAlpha + dt * 3);
        return;
      }

      if (isBeingScanned) {
        this.revealAlpha = Math.min(1, this.revealAlpha + dt * 3.5);
      } else {
        this.revealAlpha = Math.max(0.08, this.revealAlpha - dt * 1.4);
      }
    }

    draw(ctx, time) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 5 + this.id);

      ctx.save();
      if (!this.detected) {
        // Subtle thermal shimmer hint so player can locate hidden heat sources
        const hintR = this.radius * (this.isReactor ? 1.6 : 1.25) * pulse;
        const grad = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, hintR);
        grad.addColorStop(0, `rgba(255, 130, 40, ${0.14 + this.revealAlpha * 0.6})`);
        grad.addColorStop(0.6, `rgba(245, 158, 11, ${0.06 + this.revealAlpha * 0.25})`);
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, hintR, 0, Math.PI * 2);
        ctx.fill();

        // Dashed silhouette ring when partially revealed
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.18 + this.revealAlpha * 0.6})`;
        ctx.lineWidth = this.isReactor ? 3 : 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Progress arc
        if (this.progress > 0) {
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 4;
          ctx.shadowBlur = 12;
          ctx.shadowColor = "#f59e0b";
          ctx.beginPath();
          ctx.arc(
            this.x,
            this.y,
            this.radius + 7,
            -Math.PI / 2,
            -Math.PI / 2 + (this.progress / 100) * Math.PI * 2
          );
          ctx.stroke();
        }
      } else {
        // Fully detected glowing heat core
        const coreGrad = ctx.createRadialGradient(this.x, this.y, 4, this.x, this.y, this.radius * 1.45);
        coreGrad.addColorStop(0, "#fef08a");
        coreGrad.addColorStop(0.45, "#f59e0b");
        coreGrad.addColorStop(1, "transparent");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#86efac";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#dcfce7";
        ctx.font = "700 12px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("LOCKED", this.x, this.y + this.radius + 18);
      }

      if (this.isReactor && !this.detected) {
        ctx.fillStyle = "#fdba74";
        ctx.font = "700 11px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("REACTOR CORE", this.x, this.y - this.radius - 12);
      }
      ctx.restore();
    }
  }

  class AnodeHazard {
    constructor(opts) {
      this.lane = opts.lane;
      this.x = opts.x;
      this.y = opts.y;
      this.baseX = opts.x;
      this.width = opts.width || 44;
      this.height = opts.height || 34;
      this.moveRange = opts.moveRange || 90;
      this.moveSpeed = opts.moveSpeed || 1.2;
      this.phase = opts.phase || 0;
      this.temp = 0;
    }

    update(dt, w) {
      this.phase += dt * this.moveSpeed;
      const margin = w * 0.14;
      this.x = Math.max(margin, Math.min(w - margin, this.baseX + Math.sin(this.phase) * this.moveRange));
      this.temp = 0.5 + 0.5 * Math.sin(this.phase * 2.2);
    }

    containsPoint(px, py) {
      return (
        px >= this.x - this.width / 2 &&
        px <= this.x + this.width / 2 &&
        py >= this.y - this.height / 2 &&
        py <= this.y + this.height / 2
      );
    }

    draw(ctx) {
      const glow = 0.5 + this.temp * 0.5;
      ctx.save();
      ctx.fillStyle = "rgba(127, 29, 29, 0.72)";
      ctx.strokeStyle = this.temp > 0.7 ? "#fca5a5" : "#ef4444";
      ctx.lineWidth = 2;
      ctx.shadowBlur = 12 + glow * 10;
      ctx.shadowColor = "#ef4444";
      ctx.beginPath();
      ctx.roundRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height, 8);
      ctx.fill();
      ctx.stroke();

      // Inner overheating glass coil
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x - this.width * 0.3, this.y);
      ctx.lineTo(this.x - this.width * 0.1, this.y - 6);
      ctx.lineTo(this.x + this.width * 0.1, this.y + 6);
      ctx.lineTo(this.x + this.width * 0.3, this.y);
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fecaca";
      ctx.font = "700 9px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("ANODE", this.x, this.y - this.height / 2 - 5);
      ctx.restore();
    }
  }

  class EMPSystem {
    constructor(enabled) {
      this.enabled = Boolean(enabled);
      this.interval = 9.5;
      this.cooldown = 6.5;
      this.lockedLane = -1;
      this.lockTimer = 0;
      this.flashAlpha = 0;
    }

    reset(enabled) {
      this.enabled = Boolean(enabled);
      this.cooldown = 6.5;
      this.lockedLane = -1;
      this.lockTimer = 0;
      this.flashAlpha = 0;
    }

    update(dt, lastUsedLane, onPulse) {
      if (!this.enabled) return;

      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);

      if (this.lockTimer > 0) {
        this.lockTimer -= dt;
        if (this.lockTimer <= 0) {
          this.lockedLane = -1;
          this.lockTimer = 0;
        }
      }

      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.cooldown = this.interval;
        this.lockedLane = lastUsedLane;
        this.lockTimer = 3.2;
        this.flashAlpha = 0.55;
        if (onPulse) onPulse(this.lockedLane);
      }
    }

    drawOverlay(ctx, w, h) {
      if (!this.enabled) return;

      if (this.flashAlpha > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(96, 165, 250, ${this.flashAlpha * 0.32})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      ctx.save();
      const boxX = w - 210;
      const boxY = 78;
      ctx.fillStyle = "rgba(9, 15, 28, 0.78)";
      ctx.strokeStyle = this.lockTimer > 0 ? "#ef4444" : "#60a5fa";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, 188, 44, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 11px Consolas, monospace";
      ctx.fillStyle = this.lockTimer > 0 ? "#fca5a5" : "#93c5fd";
      ctx.fillText(
        this.lockTimer > 0 ? `EMP LOCK: LANE ${this.lockedLane + 1}` : "EMP PULSE COUNTDOWN",
        boxX + 10,
        boxY + 18
      );
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 13px Consolas, monospace";
      const val = this.lockTimer > 0 ? `${this.lockTimer.toFixed(1)}s` : `${Math.max(0, this.cooldown).toFixed(1)}s`;
      ctx.fillText(val, boxX + 10, boxY + 35);
      ctx.restore();
    }
  }

  FB.HeatSource = HeatSource;
  FB.AnodeHazard = AnodeHazard;
  FB.EMPSystem = EMPSystem;
})();
