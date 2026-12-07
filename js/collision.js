(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Collision helpers and platform/world AABB resolution.
   */
  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function pointInCircle(px, py, cx, cy, radius) {
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy <= radius * radius;
  }

  function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  /**
   * Resolves an actor's position and velocity against active platforms and horizontal world bounds.
   * Moves X first, then Y, returning the platform currently beneath the actor's feet (if grounded).
   */
  function resolveActorPlatforms(actor, platforms, dt, worldWidth = 1280) {
    const prevBottom = actor.y + actor.h;

    actor.x += actor.vx * dt;
    if (actor.x < 0) {
      actor.x = 0;
      actor.vx = 0;
    } else if (actor.x + actor.w > worldWidth) {
      actor.x = worldWidth - actor.w;
      actor.vx = 0;
    }

    for (const plat of platforms) {
      if (plat.collapsed || plat.oneWay) continue;
      if (aabbOverlap(actor, plat)) {
        if (actor.vx > 0) {
          actor.x = plat.x - actor.w;
          actor.vx = 0;
        } else if (actor.vx < 0) {
          actor.x = plat.x + plat.w;
          actor.vx = 0;
        }
      }
    }

    actor.y += actor.vy * dt;
    actor.grounded = false;
    actor.standingPlatform = null;

    for (const plat of platforms) {
      if (plat.collapsed) continue;
      if (!aabbOverlap(actor, plat)) continue;

      if (plat.oneWay) {
        if (actor.vy >= 0 && prevBottom <= plat.y + 10) {
          actor.y = plat.y - actor.h;
          actor.vy = 0;
          actor.grounded = true;
          actor.standingPlatform = plat;
        }
        continue;
      }

      if (actor.vy >= 0 && prevBottom <= plat.y + 16) {
        actor.y = plat.y - actor.h;
        actor.vy = 0;
        actor.grounded = true;
        actor.standingPlatform = plat;
      } else if (actor.vy < 0 && actor.y - actor.vy * dt >= plat.y + plat.h - 16) {
        actor.y = plat.y + plat.h;
        actor.vy = 0;
      } else {
        const overlapTop = actor.y + actor.h - plat.y;
        const overlapBottom = plat.y + plat.h - actor.y;
        if (overlapTop <= overlapBottom) {
          actor.y = plat.y - actor.h;
          if (actor.vy > 0) actor.vy = 0;
          actor.grounded = true;
          actor.standingPlatform = plat;
        } else {
          actor.y = plat.y + plat.h;
          if (actor.vy < 0) actor.vy = 0;
        }
      }
    }

    return actor.standingPlatform;
  }

  App.aabbOverlap = aabbOverlap;
  App.pointInCircle = pointInCircle;
  App.distance = distance;
  App.resolveActorPlatforms = resolveActorPlatforms;
})();
