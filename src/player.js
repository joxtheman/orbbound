const player = {
  w: 24,
  h: 36,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: false,
  coyote: 0, // time left to jump after leaving a ledge
  buffer: 0, // time left that an early jump press is remembered
  stun: 0,   // time left without control after the orb blocks a hit
  dead: 0,   // time left before respawning after breaking apart
  checkpoint: { x: level.spawn.x, y: level.spawn.y + 40 }, // feet position

  respawn() {
    this.x = this.checkpoint.x;
    this.y = this.checkpoint.y - this.h;
    this.vx = this.vy = 0;
    this.coyote = this.buffer = this.stun = this.dead = 0;
    this.grounded = false;
    orb.reset();
  },

  // Every death waits this long before the hero is back at the checkpoint.
  die() {
    this.dead = 1.3;
  },

  update(dt) {
    const restart = input.consumeRestart(); // R can't cut a death short
    if (restart && !this.dead) this.respawn();
    if (this.dead) {
      input.consumeJump(); // don't remember presses made while broken
      this.dead = Math.max(0, this.dead - dt);
      if (!this.dead) this.respawn();
      return;
    }

    // Horizontal
    this.stun = Math.max(0, this.stun - dt);
    const dir = this.stun ? 0 : input.direction;
    if (dir) this.facing = dir;
    let accel = config.airAccel;
    if (this.grounded) accel = dir ? config.groundAccel : config.groundDecel;
    if (!this.stun) this.vx = approach(this.vx, dir * config.runSpeed, accel * dt);

    // Jump timers
    this.coyote = this.grounded ? config.coyoteTime : Math.max(0, this.coyote - dt);
    const pressed = input.consumeJump();
    this.buffer = pressed ? config.jumpBuffer : Math.max(0, this.buffer - dt);

    // Gravity and jump speed follow from the two values you can feel.
    const gravity = (2 * config.jumpHeight) / config.timeToApex ** 2;
    const wantsJump = pressed || this.buffer > 0;
    const canJump = this.grounded || this.coyote > 0;
    if (wantsJump && canJump && !this.stun) {
      this.vy = -(2 * config.jumpHeight) / config.timeToApex;
      this.coyote = this.buffer = 0;
    }

    let multiplier = 1;
    if (this.vy > 0) multiplier = config.fallGravity;
    else if (!input.jumpHeld && !this.stun) multiplier = config.releaseGravity;
    this.vy = Math.min(this.vy + gravity * multiplier * dt, config.maxFallSpeed);

    this.move(this.vx * dt, 0);
    this.grounded = false;
    this.move(0, this.vy * dt);

    // With the orb in hand it takes the hit and throws the hero back.
    // Without it, one touch breaks the hero apart.
    for (const rect of level.hazards) {
      if (!playerOverlaps(rect)) continue;
      if (orb.state !== 'held') {
        debris.burst(this.x, this.y, this.w, this.h); // break into cubes
        return this.die();
      }
      this.vx = -this.facing * config.runSpeed;
      this.vy = -500;
      this.stun = 0.35;
      this.grounded = false;
    }

    for (const c of level.checkpoints) {
      if (this.grounded && this.x >= c.x && this.y + this.h === c.y) this.checkpoint = c;
    }
    if (this.y > level.height) this.die(); // fell down a pit
  },

  // Move along one axis and push back out of any solid.
  move(dx, dy) {
    const feetBefore = this.y + this.h;
    this.x += dx;
    this.y += dy;
    for (const [sx, sy, sw, sh] of level.solids) {
      const overlaps = this.x < sx + sw && this.x + this.w > sx &&
                       this.y < sy + sh && this.y + this.h > sy;
      if (!overlaps) continue;
      if (dx > 0) { this.x = sx - this.w; this.vx = 0; }
      if (dx < 0) { this.x = sx + sw; this.vx = 0; }
      if (dy > 0) { this.y = sy - this.h; this.vy = 0; this.grounded = true; }
      if (dy < 0) { this.y = sy + sh; this.vy = 0; }
    }

    // A resting orb is a step: solid only when you come down onto it.
    if (dy > 0 && orb.state === 'resting') {
      const top = orb.y - orb.r;
      if (this.x < orb.x + orb.r && this.x + this.w > orb.x - orb.r &&
          feetBefore <= top + 0.01 && this.y + this.h >= top) {
        this.y = top - this.h;
        this.vy = 0;
        this.grounded = true;
      }
    }
  },
};

function approach(value, target, step) {
  return value < target ? Math.min(value + step, target) : Math.max(value - step, target);
}
