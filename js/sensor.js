(function () {
  window.FB = window.FB || {};

  class BolometerSensor {
    constructor() {
      this.x = 0;
      this.y = 0;
      this.aimX = 0;
      this.aimY = 0;
      this.radius = 22;
      this.energy = 100;
      this.maxEnergy = 100;
      this.scanning = false;
      this.beamWidth = 28;
      this.pulse = 0;
      this.overheated = false;
    }

    reset(w, h) {
      this.x = w * 0.5;
      this.y = h - 98;
      this.aimX = w * 0.5;
      this.aimY = h * 0.45;
      this.energy = this.maxEnergy;
      this.scanning = false;
      this.overheated = false;
      this.pulse = 0;
    }

    update(dt, w, h, keys, config, wantsScan) {
      this.pulse += dt * 5;
      const moveSpeed = 340;
      if (keys["ArrowLeft"] || keys["KeyA"]) this.aimX -= moveSpeed * dt;
      if (keys["ArrowRight"] || keys["KeyD"]) this.aimX += moveSpeed * dt;
      this.aimX = Math.max(w * 0.08, Math.min(w * 0.92, this.aimX));
      this.aimY = Math.max(60, Math.min(h - 110, this.aimY));

      // Smoothly track sensor base slightly toward aim X
      const targetX = w * 0.5 + (this.aimX - w * 0.5) * 0.35;
      this.x += (targetX - this.x) * Math.min(1, dt * 8);
      this.y = h - 98;

      if (wantsScan && this.energy > 1 && !this.overheated) {
        this.scanning = true;
        this.energy = Math.max(0, this.energy - config.energyDrainRate * dt);
        if (this.energy <= 0.5) {
          this.overheated = true;
          this.scanning = false;
        }
      } else {
        this.scanning = false;
        this.energy = Math.min(this.maxEnergy, this.energy + config.energyRegenRate * dt);
        if (this.overheated && this.energy >= 24) {
          this.overheated = false;
        }
      }
    }

    addEnergy(amount) {
      this.energy = Math.min(this.maxEnergy, Math.max(0, this.energy + amount));
    }

    draw(ctx, accent) {
      const filament = this.overheated ? "#ef4444" : "#f59e0b";

      // Scanning beam
      if (this.scanning) {
        ctx.save();
        const grad = ctx.createLinearGradient(this.x, this.y, this.aimX, this.aimY);
        grad.addColorStop(0, "rgba(245, 158, 11, 0.7)");
        grad.addColorStop(0.5, "rgba(56, 189, 248, 0.35)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0.1)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = this.beamWidth * (0.9 + 0.1 * Math.sin(this.pulse * 2));
        ctx.lineCap = "round";
        ctx.shadowBlur = 18;
        ctx.shadowColor = accent || "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 10);
        ctx.lineTo(this.aimX, this.aimY);
        ctx.stroke();

        // Inner laser core
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 10);
        ctx.lineTo(this.aimX, this.aimY);
        ctx.stroke();
        ctx.restore();
      } else {
        // Subtle targeting line
        ctx.save();
        ctx.strokeStyle = "rgba(125, 211, 252, 0.25)";
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 10);
        ctx.lineTo(this.aimX, this.aimY);
        ctx.stroke();
        ctx.restore();
      }

      // Reticle at aim point
      ctx.save();
      const retR = this.scanning ? 26 : 18;
      ctx.strokeStyle = this.scanning ? "#fef08a" : accent || "#38bdf8";
      ctx.lineWidth = this.scanning ? 2.5 : 1.5;
      ctx.shadowBlur = this.scanning ? 14 : 6;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(this.aimX, this.aimY, retR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.aimX - retR - 7, this.aimY);
      ctx.lineTo(this.aimX - retR + 4, this.aimY);
      ctx.moveTo(this.aimX + retR - 4, this.aimY);
      ctx.lineTo(this.aimX + retR + 7, this.aimY);
      ctx.moveTo(this.aimX, this.aimY - retR - 7);
      ctx.lineTo(this.aimX, this.aimY - retR + 4);
      ctx.moveTo(this.aimX, this.aimY + retR - 4);
      ctx.lineTo(this.aimX, this.aimY + retR + 7);
      ctx.stroke();
      ctx.restore();

      // Bolometer sensor housing
      ctx.save();
      const angle = Math.atan2(this.aimY - this.y, this.aimX - this.x);
      ctx.translate(this.x, this.y);
      ctx.rotate(angle + Math.PI / 2);

      // Base ring
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = accent || "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 14;
      ctx.shadowColor = accent || "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tungsten glowing core
      ctx.fillStyle = filament;
      ctx.shadowBlur = 16;
      ctx.shadowColor = filament;
      ctx.beginPath();
      ctx.arc(0, 0, 9 + Math.sin(this.pulse) * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Emitter nozzle
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-6, -this.radius - 8, 12, 12);
      ctx.restore();
    }
  }

  FB.BolometerSensor = BolometerSensor;
})();
