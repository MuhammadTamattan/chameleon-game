(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Controllable 2D explorer character with coyote time, jump buffering, and squash-stretch animation.
   */
  class Player {
    constructor(x, y) {
      this.spawnX = x;
      this.spawnY = y;
      this.w = 30;
      this.h = 46;
      this.reset(x, y);
    }

    reset(x = this.spawnX, y = this.spawnY) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.grounded = false;
      this.standingPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.animTime = 0;
      this.state = 'idle';
      this.scaleX = 1;
      this.scaleY = 1;
      this.interacting = false;
      this.activePigment = 'cyan';
    }

    get centerX() {
      return this.x + this.w * 0.5;
    }

    get centerY() {
      return this.y + this.h * 0.5;
    }

    update(dt, controls, platforms, worldWidth = 1280) {
      const { PHYSICS, approach, applyGravity, lerp, resolveActorPlatforms } = App;
      const events = { jumped: false, landed: false, standingPlatform: null };
      const wasGrounded = this.grounded;

      const moveDir = controls.moveX;
      if (moveDir !== 0) {
        this.facing = moveDir;
        const accel = this.grounded ? PHYSICS.MOVE_ACCEL_GROUND : PHYSICS.MOVE_ACCEL_AIR;
        this.vx = approach(this.vx, moveDir * PHYSICS.MAX_RUN_SPEED, accel * dt);
      } else {
        const decel = this.grounded ? PHYSICS.MOVE_DECEL_GROUND : PHYSICS.MOVE_DECEL_AIR;
        this.vx = approach(this.vx, 0, decel * dt);
      }

      if (this.grounded) {
        this.coyoteTimer = PHYSICS.COYOTE_TIME;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (controls.jumpPressed) {
        this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = -PHYSICS.JUMP_SPEED;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.scaleX = 0.82;
        this.scaleY = 1.22;
        events.jumped = true;
      }

      if (!controls.jumpHeld && this.vy < -180) {
        this.vy = approach(this.vy, -180, 2100 * dt);
      }

      applyGravity(this, dt);

      const standing = resolveActorPlatforms(this, platforms, dt, worldWidth);
      events.standingPlatform = standing;

      if (!wasGrounded && this.grounded) {
        this.scaleX = 1.22;
        this.scaleY = 0.8;
        events.landed = true;
      }

      this.scaleX = lerp(this.scaleX, 1, dt * 14);
      this.scaleY = lerp(this.scaleY, 1, dt * 14);

      this.animTime += dt;
      if (this.interacting) {
        this.state = 'interact';
      } else if (!this.grounded) {
        this.state = this.vy < 0 ? 'jump' : 'fall';
      } else if (Math.abs(this.vx) > 20) {
        this.state = 'run';
      } else {
        this.state = 'idle';
      }

      return events;
    }
  }

  App.Player = Player;
})();
