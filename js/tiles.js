(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Updates platforms, including 2-second unstable crumbling floor tiles.
   * Returns { newlyTriggered, crackedStage, collapsedTiles, regrownTiles }.
   */
  function updatePlatforms(platforms, standingPlatform, player, dt) {
    const events = {
      newlyTriggered: [],
      crackedStage: [],
      collapsedTiles: [],
      regrownTiles: [],
    };

    for (const plat of platforms) {
      if (!plat.unstable) continue;

      if (!plat.collapsed && !plat.triggered && standingPlatform === plat) {
        plat.triggered = true;
        plat.timer = plat.crumbleDuration ?? 2.0;
        plat.lastCrackStep = 4;
        events.newlyTriggered.push(plat);
      }

      if (plat.triggered && !plat.collapsed) {
        plat.timer = Math.max(0, plat.timer - dt);
        plat.shakePhase = (plat.shakePhase || 0) + dt * 42;

        const step = Math.ceil((plat.timer / (plat.crumbleDuration ?? 2.0)) * 4);
        if (step < (plat.lastCrackStep ?? 4)) {
          plat.lastCrackStep = step;
          events.crackedStage.push(plat);
        }

        if (plat.timer <= 0) {
          plat.collapsed = true;
          plat.triggered = false;
          plat.respawnTimer = plat.regrowDelay ?? 5.5;
          events.collapsedTiles.push(plat);
        }
      } else if (plat.collapsed && plat.regrowDelay !== 0) {
        plat.respawnTimer -= dt;
        if (plat.respawnTimer <= 0) {
          if (!player || !App.aabbOverlap(player, plat)) {
            plat.collapsed = false;
            plat.triggered = false;
            plat.timer = plat.crumbleDuration ?? 2.0;
            plat.lastCrackStep = 4;
            events.regrownTiles.push(plat);
          }
        }
      }
    }

    return events;
  }

  App.updatePlatforms = updatePlatforms;
})();
