(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Physics constants and numeric motion helpers.
   */
  const PHYSICS = {
    GRAVITY: 1480,
    MAX_FALL_SPEED: 860,
    MOVE_ACCEL_GROUND: 2600,
    MOVE_ACCEL_AIR: 1750,
    MOVE_DECEL_GROUND: 2400,
    MOVE_DECEL_AIR: 700,
    MAX_RUN_SPEED: 295,
    JUMP_SPEED: 615,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER_TIME: 0.12,
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function approach(current, target, maxDelta) {
    if (current < target) return Math.min(current + maxDelta, target);
    if (current > target) return Math.max(current - maxDelta, target);
    return target;
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function applyGravity(actor, dt) {
    actor.vy = Math.min(PHYSICS.MAX_FALL_SPEED, actor.vy + PHYSICS.GRAVITY * dt);
  }

  App.PHYSICS = PHYSICS;
  App.clamp = clamp;
  App.approach = approach;
  App.lerp = lerp;
  App.applyGravity = applyGravity;
})();
