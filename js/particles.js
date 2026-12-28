(function () {
  window.FB = window.FB || {};

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.texts = [];
    }

    clear() {
      this.particles.length = 0;
      this.texts.length = 0;
    }

    spawnBurst(x, y, color, count, speedMin, speedMax, sizeMin, sizeMax) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.55,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          color
        });
      }
    }

    spawnExplosion(x, y, primaryColor) {
      this.spawnBurst(x, y, primaryColor || "#ff7b29", 30, 50, 220, 2, 6);
      this.spawnBurst(x, y, "#fef08a", 16, 30, 140, 1.5, 4);
    }

    spawnSpark(x, y, color) {
      this.spawnBurst(x, y, color || "#7dd3fc", 6, 25, 95, 1, 2.5);
    }

    spawnText(x, y, text, color) {
      this.texts.push({
        x,
        y,
        vy: -38,
        text,
        color: color || "#f8fafc",
        life: 0,
        maxLife: 0.95
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life += dt;
        if (t.life >= t.maxLife) {
          this.texts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
      }
    }

    draw(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.font = "700 15px Consolas, monospace";
      ctx.textAlign = "center";
      for (const t of this.texts) {
        const alpha = Math.max(0, 1 - t.life / t.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = t.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    }
  }

  FB.ParticleSystem = ParticleSystem;
})();
