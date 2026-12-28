(function () {
  window.FB = window.FB || {};

  class LabEnvironment {
    constructor() {
      this.ambientParticles = [];
      this.initAmbient(48);
    }

    initAmbient(count) {
      this.ambientParticles = [];
      for (let i = 0; i < count; i++) {
        this.ambientParticles.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 2.1,
          speedY: -0.012 - Math.random() * 0.025,
          drift: (Math.random() - 0.5) * 0.01,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    update(dt) {
      for (const p of this.ambientParticles) {
        p.y += p.speedY * dt;
        p.x += Math.sin(p.phase) * p.drift * dt;
        p.phase += dt * 1.4;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
      }
    }

    draw(ctx, w, h, levelConfig, time, lanes, activeLane, lockedLane) {
      const theme = levelConfig ? levelConfig.theme : FB.LEVEL_CONFIGS[0].theme;
      const levelId = levelConfig ? levelConfig.id : 1;

      // Metallic chamber gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, theme.bgTop);
      bgGrad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle metallic wall grid
      ctx.save();
      ctx.strokeStyle = levelId === 3 ? "rgba(255, 110, 64, 0.08)" : "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = 1;
      const gridSize = 64;
      for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();

      // Vacuum glass side pillars & glowing tungsten tubes
      const tubePositions = [w * 0.06, w * 0.94];
      for (const tx of tubePositions) {
        this.drawTungstenTube(ctx, tx, h * 0.14, h * 0.72, theme.filament, theme.accent, time);
      }

      // Level 3 giant glowing reactor core in background
      if (levelId === 3) {
        this.drawReactorBackdrop(ctx, w, h, time);
      }

      // Glass chamber top & bottom frames
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 18, w, 18);
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(w, 14);
      ctx.moveTo(0, h - 18);
      ctx.lineTo(w, h - 18);
      ctx.stroke();
      ctx.restore();

      // Draw scanning lanes if in gameplay
      if (lanes && lanes.length > 0) {
        for (let i = 0; i < lanes.length; i++) {
          const lane = lanes[i];
          const isActive = i === activeLane;
          const isLocked = i === lockedLane;
          ctx.save();
          ctx.fillStyle = isLocked
            ? "rgba(239, 68, 68, 0.09)"
            : isActive
              ? "rgba(56, 189, 248, 0.08)"
              : "rgba(15, 23, 42, 0.28)";
          ctx.strokeStyle = isLocked
            ? "rgba(239, 68, 68, 0.55)"
            : isActive
              ? theme.accent
              : "rgba(148, 163, 184, 0.2)";
          ctx.lineWidth = isActive ? 2 : 1;
          ctx.fillRect(w * 0.1, lane.y - lane.height / 2, w * 0.8, lane.height);
          ctx.strokeRect(w * 0.1, lane.y - lane.height / 2, w * 0.8, lane.height);

          // Lane label
          ctx.font = "700 11px Consolas, monospace";
          ctx.fillStyle = isLocked ? "#fca5a5" : isActive ? theme.accent : "#64748b";
          ctx.fillText(
            isLocked ? `LANE ${i + 1} [EMP LOCKED]` : `LANE ${i + 1}`,
            w * 0.1 + 10,
            lane.y - lane.height / 2 + 16
          );
          ctx.restore();
        }
      }

      // Floating glowing particles
      ctx.save();
      for (const p of this.ambientParticles) {
        const px = p.x * w;
        const py = p.y * h;
        const pulse = 0.4 + 0.4 * Math.sin(time * 2 + p.phase);
        ctx.globalAlpha = pulse * 0.65;
        ctx.fillStyle = p.r > 2 ? theme.filament : theme.accent;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawTungstenTube(ctx, x, topY, height, filamentColor, accentColor, time) {
      const tubeW = 24;
      const pulse = 0.75 + 0.25 * Math.sin(time * 3.2 + x * 0.02);

      // Outer glass glow
      ctx.save();
      const grad = ctx.createRadialGradient(x, topY + height / 2, 4, x, topY + height / 2, 70);
      grad.addColorStop(0, filamentColor);
      grad.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.14 * pulse;
      ctx.fillStyle = grad;
      ctx.fillRect(x - 70, topY - 20, 140, height + 40);
      ctx.restore();

      // Glass tube body
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - tubeW / 2, topY, tubeW, height, 12);
      ctx.fill();
      ctx.stroke();

      // Inner coiled tungsten filament
      ctx.strokeStyle = filamentColor;
      ctx.shadowBlur = 14;
      ctx.shadowColor = filamentColor;
      ctx.globalAlpha = 0.85 * pulse;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const steps = 26;
      for (let i = 0; i <= steps; i++) {
        const py = topY + 18 + (i / steps) * (height - 36);
        const px = x + (i % 2 === 0 ? -5 : 5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawReactorBackdrop(ctx, w, h, time) {
      const cx = w * 0.5;
      const cy = h * 0.44;
      const baseR = Math.min(w, h) * 0.28;
      const pulse = 1 + 0.04 * Math.sin(time * 4.5);

      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, baseR * 1.3 * pulse);
      grad.addColorStop(0, "rgba(255, 110, 40, 0.22)");
      grad.addColorStop(0.55, "rgba(239, 68, 68, 0.09)");
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.3 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rotating reactor ring
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.25);
      ctx.strokeStyle = "rgba(96, 165, 250, 0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-time * 0.55);
      ctx.strokeStyle = "rgba(255, 87, 34, 0.25)";
      ctx.setLineDash([10, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  FB.LabEnvironment = LabEnvironment;
})();
