(function () {
  window.FB = window.FB || {};

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const ui = {
    mainMenu: document.getElementById("mainMenu"),
    levelSelectMenu: document.getElementById("levelSelectMenu"),
    instructionsMenu: document.getElementById("instructionsMenu"),
    creditsMenu: document.getElementById("creditsMenu"),
    pauseMenu: document.getElementById("pauseMenu"),
    victoryMenu: document.getElementById("victoryMenu"),
    defeatMenu: document.getElementById("defeatMenu"),
    hud: document.getElementById("hud"),
    levelCards: document.getElementById("levelCards"),
    hudLevel: document.getElementById("hudLevel"),
    hudScore: document.getElementById("hudScore"),
    hudTime: document.getElementById("hudTime"),
    hudTargets: document.getElementById("hudTargets"),
    hudEnergyFill: document.getElementById("hudEnergyFill"),
    hudStatus: document.getElementById("hudStatus"),
    btnSoundToggle: document.getElementById("btnSoundToggle"),
    btnHudSound: document.getElementById("btnHudSound"),
    volumeSlider: document.getElementById("volumeSlider"),
    victoryTitle: document.getElementById("victoryTitle"),
    vicScore: document.getElementById("vicScore"),
    vicTime: document.getElementById("vicTime"),
    vicAccuracy: document.getElementById("vicAccuracy"),
    vicBest: document.getElementById("vicBest"),
    vicUnlock: document.getElementById("vicUnlock"),
    btnNextLevel: document.getElementById("btnNextLevel"),
    defeatReason: document.getElementById("defeatReason"),
    defScore: document.getElementById("defScore"),
    defTargets: document.getElementById("defTargets")
  };

  const saveData = FB.Storage.load();
  const audio = new FB.AudioEngine(saveData.muted, saveData.volume);
  const env = new FB.LabEnvironment();
  const particles = new FB.ParticleSystem();
  const rhythm = new FB.RhythmSystem(72);
  const sensor = new FB.BolometerSensor();
  const emp = new FB.EMPSystem(false);

  const state = {
    mode: "menu", // menu, levelSelect, instructions, credits, playing, paused, victory, defeat
    levelId: 1,
    config: FB.LEVEL_CONFIGS[0],
    lanes: [],
    sources: [],
    hazards: [],
    activeLane: 0,
    lastUsedLane: 0,
    score: 0,
    elapsed: 0,
    time: 0,
    hazardTimer: 0,
    screenShake: 0,
    pointerDown: false,
    keys: {},
    w: window.innerWidth,
    h: window.innerHeight
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    canvas.width = Math.floor(state.w * dpr);
    canvas.height = Math.floor(state.h * dpr);
    canvas.style.width = `${state.w}px`;
    canvas.style.height = `${state.h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (state.mode === "playing" || state.mode === "paused") {
      const rebuilt = FB.Levels.buildLanes(state.config.lanes, state.h);
      state.lanes = rebuilt;
      for (const s of state.sources) {
        if (state.lanes[s.lane]) s.y = state.lanes[s.lane].y;
      }
      for (const hz of state.hazards) {
        if (state.lanes[hz.lane]) hz.y = state.lanes[hz.lane].y;
      }
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function showOverlay(name) {
    const overlays = [
      ui.mainMenu,
      ui.levelSelectMenu,
      ui.instructionsMenu,
      ui.creditsMenu,
      ui.pauseMenu,
      ui.victoryMenu,
      ui.defeatMenu
    ];
    overlays.forEach((el) => el.classList.remove("visible"));
    ui.hud.classList.add("hidden");

    if (name === "menu") ui.mainMenu.classList.add("visible");
    if (name === "levelSelect") {
      renderLevelCards();
      ui.levelSelectMenu.classList.add("visible");
    }
    if (name === "instructions") ui.instructionsMenu.classList.add("visible");
    if (name === "credits") ui.creditsMenu.classList.add("visible");
    if (name === "paused") {
      ui.hud.classList.remove("hidden");
      ui.pauseMenu.classList.add("visible");
    }
    if (name === "victory") ui.victoryMenu.classList.add("visible");
    if (name === "defeat") ui.defeatMenu.classList.add("visible");
    if (name === "playing") ui.hud.classList.remove("hidden");

    state.mode = name;
    audio.setScanning(false);
  }

  function renderLevelCards() {
    ui.levelCards.innerHTML = "";
    FB.LEVEL_CONFIGS.forEach((cfg) => {
      const unlocked = cfg.id <= saveData.unlockedLevel;
      const card = document.createElement("div");
      card.className = `level-card ${unlocked ? "" : "locked"}`;
      card.innerHTML = `
        <div class="level-card-tag">CHAMBER 0${cfg.id} // ${cfg.bpm} BPM</div>
        <h3>${cfg.name}</h3>
        <p>${cfg.subtitle}</p>
        <div class="best-score">Best: ${saveData.highScores[cfg.id] || 0}</div>
        <button class="btn ${unlocked ? "btn-primary" : ""}" ${unlocked ? "" : "disabled"}>
          ${unlocked ? "Launch" : "Locked"}
        </button>
      `;
      const btn = card.querySelector("button");
      if (unlocked) {
        btn.addEventListener("click", () => {
          audio.playClick();
          startLevel(cfg.id);
        });
      }
      ui.levelCards.appendChild(card);
    });
  }

  function startLevel(levelId) {
    audio.startAmbient();
    const built = FB.Levels.buildLevel(levelId, state.w, state.h);
    state.levelId = built.config.id;
    state.config = built.config;
    state.lanes = built.lanes;
    state.sources = built.sources;
    state.hazards = built.hazards;
    state.activeLane = 0;
    state.lastUsedLane = 0;
    state.score = 0;
    state.elapsed = 0;
    state.hazardTimer = 0;
    state.screenShake = 0;
    state.pointerDown = false;

    particles.clear();
    rhythm.reset(built.config.bpm);
    sensor.reset(state.w, state.h);
    if (state.lanes[0]) sensor.aimY = state.lanes[0].y;
    emp.reset(built.config.hasEMP);

    showOverlay("playing");
    updateHUD();
  }

  function switchLane(targetLane) {
    if (targetLane < 0 || targetLane >= state.lanes.length) return;
    if (emp.lockedLane === targetLane && emp.lockTimer > 0) {
      audio.playAlarm();
      particles.spawnText(state.w * 0.5, state.lanes[targetLane].y, "EMP LOCKED!", "#fca5a5");
      return;
    }
    state.activeLane = targetLane;
    state.lastUsedLane = targetLane;
    sensor.aimY = state.lanes[targetLane].y;
    audio.playClick();
  }

  function updateHUD() {
    const detectedCount = state.sources.filter((s) => s.detected).length;
    ui.hudLevel.textContent = state.levelId;
    ui.hudScore.textContent = Math.floor(state.score);
    ui.hudTime.textContent = formatTime(state.elapsed);
    ui.hudTargets.textContent = `${detectedCount} / ${state.sources.length}`;
    ui.hudEnergyFill.style.width = `${Math.round(sensor.energy)}%`;

    let statusText = "IDLE";
    let statusClass = "status-idle";
    if (emp.lockTimer > 0 && emp.lockedLane === state.activeLane) {
      statusText = "EMP LOCKED";
      statusClass = "status-locked";
    } else if (sensor.overheated) {
      statusText = "OVERHEAT";
      statusClass = "status-critical";
    } else if (sensor.scanning) {
      statusText = "SCANNING";
      statusClass = "status-scanning";
    }
    ui.hudStatus.textContent = statusText;
    ui.hudStatus.className = `hud-value ${statusClass}`;
  }

  function syncSoundUI() {
    ui.btnSoundToggle.textContent = `Sound: ${saveData.muted ? "OFF" : "ON"}`;
    ui.btnHudSound.textContent = saveData.muted ? "🔇" : "🔊";
    ui.volumeSlider.value = String(saveData.volume);
    audio.setMuted(saveData.muted);
    audio.setVolume(saveData.volume);
  }

  function triggerVictory() {
    const accuracy = rhythm.getAccuracy();
    const timeBonus = Math.max(0, Math.round((state.config.timeLimit - state.elapsed) * 5));
    state.score = Math.round(state.score + timeBonus + accuracy * 3);

    const prevBest = saveData.highScores[state.levelId] || 0;
    if (state.score > prevBest) {
      saveData.highScores[state.levelId] = state.score;
    }

    let unlockMsg = "";
    if (state.levelId < 3 && saveData.unlockedLevel < state.levelId + 1) {
      saveData.unlockedLevel = state.levelId + 1;
      unlockMsg = `Chamber ${state.levelId + 1} unlocked!`;
    } else if (state.levelId === 3) {
      unlockMsg = "All Vacuum Chambers Stabilized!";
    }
    FB.Storage.save(saveData);

    ui.victoryTitle.textContent = `Level ${state.levelId}: ${state.config.name} Clear!`;
    ui.vicScore.textContent = state.score;
    ui.vicTime.textContent = formatTime(state.elapsed);
    ui.vicAccuracy.textContent = `${accuracy}%`;
    ui.vicBest.textContent = saveData.highScores[state.levelId];
    ui.vicUnlock.textContent = unlockMsg;
    ui.btnNextLevel.style.display = state.levelId < 3 ? "inline-flex" : "none";

    audio.playVictory();
    showOverlay("victory");
  }

  function triggerDefeat(reason) {
    const detectedCount = state.sources.filter((s) => s.detected).length;
    ui.defeatReason.textContent = reason;
    ui.defScore.textContent = Math.floor(state.score);
    ui.defTargets.textContent = `${detectedCount} / ${state.sources.length}`;
    audio.playDefeat();
    showOverlay("defeat");
  }

  function update(dt) {
    state.time += dt;
    env.update(dt);
    particles.update(dt);

    if (state.mode !== "playing") return;

    state.elapsed += dt;
    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 20);

    if (state.elapsed >= state.config.timeLimit) {
      triggerDefeat("Time limit exceeded — chamber destabilized.");
      return;
    }

    rhythm.update(dt, () => audio.playBeat());

    emp.update(dt, state.lastUsedLane, (locked) => {
      audio.playEMP();
      state.screenShake = 8;
      if (state.lanes[locked]) {
        particles.spawnText(state.w * 0.5, state.lanes[locked].y - 36, `EMP LOCKED LANE ${locked + 1}`, "#93c5fd");
      }
      if (state.activeLane === locked && state.lanes.length > 1) {
        const nextLane = (locked + 1) % state.lanes.length;
        state.activeLane = nextLane;
        sensor.aimY = state.lanes[nextLane].y;
      }
    });

    const laneLocked = emp.lockTimer > 0 && emp.lockedLane === state.activeLane;
    const wantsScan = (state.pointerDown || Boolean(state.keys["Space"])) && !laneLocked;
    sensor.update(dt, state.w, state.h, state.keys, state.config, wantsScan);
    audio.setScanning(sensor.scanning);

    // Update hazards and check overheating anode collision during active scan
    for (const hz of state.hazards) {
      hz.update(dt, state.w);
      if (sensor.scanning && hz.containsPoint(sensor.aimX, sensor.aimY)) {
        state.hazardTimer += dt;
        state.screenShake = 6;
        particles.spawnSpark(sensor.aimX, sensor.aimY, "#ef4444");
        if (Math.random() < 0.2) audio.playAlarm();
        if (state.hazardTimer >= 0.85) {
          particles.spawnExplosion(sensor.aimX, sensor.aimY, "#ef4444");
          triggerDefeat("Overheating glass anode breached the bolometer beam!");
          return;
        }
      }
    }
    if (!state.hazards.some((hz) => sensor.scanning && hz.containsPoint(sensor.aimX, sensor.aimY))) {
      state.hazardTimer = Math.max(0, state.hazardTimer - dt * 1.5);
    }

    // Update heat sources & scan detection
    for (const s of state.sources) {
      const dist = Math.hypot(sensor.aimX - s.x, sensor.aimY - s.y);
      const inBeam = sensor.scanning && dist <= s.radius + 26;
      s.update(dt, state.w, inBeam);

      if (inBeam && !s.detected) {
        const scanRate = s.isReactor ? 36 : 58;
        s.progress = Math.min(100, s.progress + scanRate * dt);
        if (Math.random() < 0.4) {
          particles.spawnSpark(s.x, s.y, "#f59e0b");
        }
        if (s.progress >= 100) {
          s.detected = true;
          const pts = s.isReactor ? 600 : 250;
          state.score += pts;
          sensor.addEnergy(18);
          audio.playDetect();
          particles.spawnExplosion(s.x, s.y, s.isReactor ? "#ff5722" : "#f59e0b");
          particles.spawnText(s.x, s.y - 24, `+${pts}`, "#fef08a");
        }
      }
    }

    if (state.sources.length > 0 && state.sources.every((s) => s.detected)) {
      triggerVictory();
      return;
    }

    updateHUD();
  }

  function render() {
    ctx.save();
    if (state.screenShake > 0) {
      const sx = (Math.random() - 0.5) * state.screenShake;
      const sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(sx, sy);
    }

    const inGame = state.mode === "playing" || state.mode === "paused";
    env.draw(
      ctx,
      state.w,
      state.h,
      state.config,
      state.time,
      inGame ? state.lanes : null,
      state.activeLane,
      emp.lockTimer > 0 ? emp.lockedLane : -1
    );

    if (inGame) {
      for (const s of state.sources) s.draw(ctx, state.time);
      for (const hz of state.hazards) hz.draw(ctx);
      sensor.draw(ctx, state.config.theme.accent);
      rhythm.draw(ctx, state.w, state.h, state.config.theme.accent);
      emp.drawOverlay(ctx, state.w, state.h);
    }

    particles.draw(ctx);
    ctx.restore();
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Event listeners
  window.addEventListener("resize", resize);
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    sensor.aimX = e.clientX - rect.left;
    sensor.aimY = e.clientY - rect.top;
    if (state.mode === "playing" && state.lanes.length > 0) {
      let best = 0;
      let bestDist = Infinity;
      state.lanes.forEach((l, i) => {
        const d = Math.abs(sensor.aimY - l.y);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      if (best !== state.activeLane && !(emp.lockTimer > 0 && emp.lockedLane === best)) {
        state.activeLane = best;
        state.lastUsedLane = best;
      }
    }
  });

  canvas.addEventListener("mousedown", () => {
    if (state.mode !== "playing") return;
    audio.ensureContext();
    state.pointerDown = true;
    const timing = rhythm.evaluateTiming();
    if (timing.quality === "PERFECT") {
      audio.playPerfect();
      sensor.addEnergy(timing.energyBonus);
      state.score += 50;
    } else if (timing.quality === "GOOD") {
      sensor.addEnergy(timing.energyBonus);
      state.score += 20;
    }
  });

  window.addEventListener("mouseup", () => {
    state.pointerDown = false;
  });

  window.addEventListener("keydown", (e) => {
    state.keys[e.code] = true;
    if (state.mode === "playing") {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) {
          const timing = rhythm.evaluateTiming();
          if (timing.quality === "PERFECT") {
            audio.playPerfect();
            sensor.addEnergy(timing.energyBonus);
            state.score += 50;
          } else if (timing.quality === "GOOD") {
            sensor.addEnergy(timing.energyBonus);
            state.score += 20;
          }
        }
      }
      if (e.code === "ArrowUp" || e.code === "KeyW") switchLane(state.activeLane - 1);
      if (e.code === "ArrowDown" || e.code === "KeyS") switchLane(state.activeLane + 1);
      if (e.code === "Digit1") switchLane(0);
      if (e.code === "Digit2") switchLane(1);
      if (e.code === "Digit3") switchLane(2);
      if (e.code === "KeyR") startLevel(state.levelId);
      if (e.code === "KeyP" || e.code === "Escape") showOverlay("paused");
    } else if (state.mode === "paused" && (e.code === "KeyP" || e.code === "Escape")) {
      showOverlay("playing");
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  // UI Button Bindings
  document.getElementById("btnPlay").addEventListener("click", () => {
    audio.playClick();
    startLevel(saveData.unlockedLevel || 1);
  });
  document.getElementById("btnLevelSelect").addEventListener("click", () => {
    audio.playClick();
    showOverlay("levelSelect");
  });
  document.getElementById("btnInstructions").addEventListener("click", () => {
    audio.playClick();
    showOverlay("instructions");
  });
  document.getElementById("btnCredits").addEventListener("click", () => {
    audio.playClick();
    showOverlay("credits");
  });
  document.getElementById("btnBackFromLevels").addEventListener("click", () => {
    audio.playClick();
    showOverlay("menu");
  });
  document.getElementById("btnBackFromInstructions").addEventListener("click", () => {
    audio.playClick();
    showOverlay("menu");
  });
  document.getElementById("btnBackFromCredits").addEventListener("click", () => {
    audio.playClick();
    showOverlay("menu");
  });
  document.getElementById("btnHudPause").addEventListener("click", () => {
    if (state.mode === "playing") showOverlay("paused");
  });
  document.getElementById("btnResume").addEventListener("click", () => {
    audio.playClick();
    showOverlay("playing");
  });
  document.getElementById("btnPauseRestart").addEventListener("click", () => {
    audio.playClick();
    startLevel(state.levelId);
  });
  document.getElementById("btnPauseMenu").addEventListener("click", () => {
    audio.playClick();
    showOverlay("menu");
  });
  document.getElementById("btnNextLevel").addEventListener("click", () => {
    audio.playClick();
    startLevel(Math.min(3, state.levelId + 1));
  });
  document.getElementById("btnVicRestart").addEventListener("click", () => {
    audio.playClick();
    startLevel(state.levelId);
  });
  document.getElementById("btnVicMenu").addEventListener("click", () => {
    audio.playClick();
    showOverlay("menu");
  });
  document.getElementById("btnDefRestart").addEventListener("click", () => {
    audio.playClick();
    startLevel(state.levelId);
  });
  document.getElementById("btnDefMenu").addEventListener("click", () => {
    audio.playClick();
    showOverlay("menu");
  });

  function toggleMute() {
    saveData.muted = !saveData.muted;
    FB.Storage.save(saveData);
    syncSoundUI();
  }
  ui.btnSoundToggle.addEventListener("click", toggleMute);
  ui.btnHudSound.addEventListener("click", toggleMute);
  ui.volumeSlider.addEventListener("input", (e) => {
    saveData.volume = Number(e.target.value);
    FB.Storage.save(saveData);
    syncSoundUI();
  });

  syncSoundUI();
  resize();
  requestAnimationFrame(loop);
})();
