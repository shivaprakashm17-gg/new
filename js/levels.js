(function () {
  window.FB = window.FB || {};

  function buildLanes(count, h) {
    const lanes = [];
    const topMargin = 128;
    const bottomMargin = 165;
    const usable = Math.max(220, h - topMargin - bottomMargin);
    const laneH = Math.min(120, usable / count - 16);
    for (let i = 0; i < count; i++) {
      const y = topMargin + (usable / count) * (i + 0.5);
      lanes.push({ index: i, y, height: Math.max(76, laneH) });
    }
    return lanes;
  }

  function buildLevel(levelId, w, h) {
    const config = FB.LEVEL_CONFIGS.find((c) => c.id === levelId) || FB.LEVEL_CONFIGS[0];
    const lanes = buildLanes(config.lanes, h);
    const sources = [];
    const hazards = [];

    if (levelId === 1) {
      const xs = [w * 0.28, w * 0.5, w * 0.72];
      xs.forEach((x, idx) => {
        sources.push(
          new FB.HeatSource({
            id: idx + 1,
            lane: 0,
            x,
            y: lanes[0].y,
            radius: 28
          })
        );
      });
    } else if (levelId === 2) {
      for (let l = 0; l < 2; l++) {
        [0.24, 0.5, 0.76].forEach((ratio, idx) => {
          sources.push(
            new FB.HeatSource({
              id: l * 3 + idx + 1,
              lane: l,
              x: w * ratio,
              y: lanes[l].y,
              radius: 24
            })
          );
        });
        hazards.push(
          new FB.AnodeHazard({
            lane: l,
            x: w * (l === 0 ? 0.37 : 0.63),
            y: lanes[l].y,
            width: 44,
            height: 34,
            moveRange: w * 0.14,
            moveSpeed: 1.15 + l * 0.25,
            phase: l * Math.PI * 0.7
          })
        );
      }
    } else {
      // Level 3: EMP Overload + moving targets + giant reactor core in center lane
      for (let l = 0; l < 3; l++) {
        const count = l === 1 ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const isReactor = l === 1 && i === 1;
          const ratio = count === 2 ? (i === 0 ? 0.24 : 0.52) : [0.22, 0.5, 0.78][i];
          sources.push(
            new FB.HeatSource({
              id: l * 10 + i + 1,
              lane: l,
              x: w * ratio,
              y: lanes[l].y,
              radius: isReactor ? 40 : 22,
              moving: !isReactor,
              moveRange: isReactor ? 0 : w * 0.06,
              moveSpeed: 1.3 + l * 0.22,
              phase: i * 1.6 + l,
              isReactor
            })
          );
        }

        hazards.push(
          new FB.AnodeHazard({
            lane: l,
            x: w * (l % 2 === 0 ? 0.42 : 0.72),
            y: lanes[l].y,
            width: 42,
            height: 34,
            moveRange: w * 0.16,
            moveSpeed: 1.35 + l * 0.2,
            phase: l * 2.1
          })
        );
      }
    }

    return { config, lanes, sources, hazards };
  }

  FB.Levels = { buildLanes, buildLevel };
})();
