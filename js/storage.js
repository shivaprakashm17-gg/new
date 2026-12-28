(function () {
  window.FB = window.FB || {};

  const STORAGE_KEY = "filament_bolometer_save_v1";

  const defaultData = {
    unlockedLevel: 1,
    highScores: { 1: 0, 2: 0, 3: 0 },
    muted: false,
    volume: 0.6
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultData);
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(3, Number(parsed.unlockedLevel) || 1)),
        highScores: {
          1: Number(parsed.highScores?.[1]) || 0,
          2: Number(parsed.highScores?.[2]) || 0,
          3: Number(parsed.highScores?.[3]) || 0
        },
        muted: Boolean(parsed.muted),
        volume: typeof parsed.volume === "number" ? Math.max(0, Math.min(1, parsed.volume)) : 0.6
      };
    } catch {
      return {
        unlockedLevel: 1,
        highScores: { 1: 0, 2: 0, 3: 0 },
        muted: false,
        volume: 0.6
      };
    }
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  FB.Storage = { load, save };
})();
