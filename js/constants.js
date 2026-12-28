(function () {
  window.FB = window.FB || {};

  FB.LEVEL_CONFIGS = [
    {
      id: 1,
      name: "Filament Basics",
      subtitle: "Calm vacuum chamber with one target lane and beginner rhythm.",
      lanes: 1,
      targetCount: 3,
      bpm: 72,
      timeLimit: 120,
      hasHazards: false,
      hasMovingTargets: false,
      hasEMP: false,
      hasReactor: false,
      energyDrainRate: 14,
      energyRegenRate: 24,
      theme: {
        bgTop: "#06101e",
        bgBottom: "#040812",
        accent: "#38bdf8",
        filament: "#f59e0b",
        glow: "rgba(56, 189, 248, 0.22)"
      }
    },
    {
      id: 2,
      name: "Dual Heat Chambers",
      subtitle: "Two independent scanning lanes, faster rhythm, and overheating anodes.",
      lanes: 2,
      targetCount: 6,
      bpm: 94,
      timeLimit: 140,
      hasHazards: true,
      hasMovingTargets: false,
      hasEMP: false,
      hasReactor: false,
      energyDrainRate: 18,
      energyRegenRate: 22,
      theme: {
        bgTop: "#13121e",
        bgBottom: "#07060d",
        accent: "#2dd4bf",
        filament: "#fb923c",
        glow: "rgba(45, 212, 191, 0.22)"
      }
    },
    {
      id: 3,
      name: "EMP Overload",
      subtitle: "Intense reactor core, periodic EMP switch locks, and moving heat targets.",
      lanes: 3,
      targetCount: 8,
      bpm: 112,
      timeLimit: 165,
      hasHazards: true,
      hasMovingTargets: true,
      hasEMP: true,
      hasReactor: true,
      energyDrainRate: 21,
      energyRegenRate: 20,
      theme: {
        bgTop: "#1d0c10",
        bgBottom: "#090407",
        accent: "#60a5fa",
        filament: "#ff5722",
        glow: "rgba(255, 87, 34, 0.28)"
      }
    }
  ];
})();
