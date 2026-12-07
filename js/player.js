import { PHYSICS, approach, applyGravity, lerp } from './physics.js';
import { resolveActorPlatforms } from './collision.js';

/**
 * Controllable 2D explorer character with coyote time, jump buffering, and squash-stretch animation.
 */
export class Player {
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
    const events = { jumped: false, landed: false, standingPlatform: null };
    const wasGrounded = this.grounded;

    // Horizontal movement
    const moveDir = controls.moveX;
    if (moveDir !== 0) {
      this.facing = moveDir;
      const accel = this.grounded ? PHYSICS.MOVE_ACCEL_GROUND : PHYSICS.MOVE_ACCEL_AIR;
      this.vx = approach(this.vx, moveDir * PHYSICS.MAX_RUN_SPEED, accel * dt);
    } else {
      const decel = this.grounded ? PHYSICS.MOVE_DECEL_GROUND : PHYSICS.MOVE_DECEL_AIR;
      this.vx = approach(this.vx, 0, decel * dt);
    }

    // Coyote and jump buffer timers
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

    // Variable jump cut when button released early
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

    // Recover squash & stretch smoothly
    this.scaleX = lerp(this.scaleX, 1, dt * 14);
    this.scaleY = lerp(this.scaleY, 1, dt * 14);

    // Update animation state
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

