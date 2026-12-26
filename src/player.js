const WIND_SPEED = 280; // how fast rising air carries the hero
const WIND_PULL = 2600; // and how quickly it takes hold
const FATAL_DROP = 330; // falling further than this, from the top of the jump, breaks you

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
  dead: 0,   // time left before respawning after breaking apart
  checkpoint: { x: level.spawn.x, y: level.spawn.y + 40 }, // feet position
  lit: new Map(), // shrines reached in this level, and when (for the flare)

  respawn() {
    this.x = this.checkpoint.x;
    this.y = this.checkpoint.y - this.h;
    this.vx = this.vy = 0;
    this.coyote = this.buffer = this.dead = 0;
    this.grounded = false;
    this.footing = null; // nothing stood on yet
    this.peak = Infinity; // the highest the feet have been since then
    orb.reset();
    enemies.reset();
    objects.resetChimes();
  },

  // Start the current level from its beginning.
  reset() {
    this.checkpoint = { x: level.spawn.x, y: level.spawn.y + 40 };
    this.facing = 1;
    this.lit = new Map();
    this.respawn();
  },

  // Every death waits this long before the hero is back at a checkpoint: the
  // one closest to where they fell, out of the level start and lit shrines.
  die() {
    this.dead = 1.3;
    // An orb that is out in the world breaks along with its hero.
    if (orb.state !== 'held') {
      debris.breakOrb(orb.x, orb.y);
      orb.state = 'broken'; // no light, no weight, until the hero is back
      sound.play('orbBreak');
    }
    const start = { x: level.spawn.x, y: level.spawn.y + 40 };
    const distance = (c) => Math.abs(c.x - this.x);
    this.checkpoint = [start, ...this.lit.keys()]
      .reduce((best, c) => (distance(c) < distance(best) ? c : best));
  },

  // One touch of a spike or a creature breaks the hero, with or without the orb.
  hurt() {
    if (this.dead) return;
    debris.burst(this.x, this.y, this.w, this.h); // break into cubes
    this.die();
  },

  update(dt) {
    if (this.dead) {
      input.consumeJump(); // don't remember presses made while broken
      this.dead = Math.max(0, this.dead - dt);
      if (!this.dead) this.respawn();
      return;
    }

    // Horizontal
    const dir = input.direction;
    if (dir) this.facing = dir;
    let accel = config.airAccel;
    if (this.grounded) accel = dir ? config.groundAccel : config.groundDecel;
    this.vx = approach(this.vx, dir * config.runSpeed, accel * dt);

    // Jump timers
    this.coyote = this.grounded ? config.coyoteTime : Math.max(0, this.coyote - dt);
    const pressed = input.consumeJump();
    this.buffer = pressed ? config.jumpBuffer : Math.max(0, this.buffer - dt);

    // Gravity and jump speed follow from the two values you can feel.
    const gravity = (2 * config.jumpHeight) / config.timeToApex ** 2;
    const wantsJump = pressed || this.buffer > 0;
    const canJump = this.grounded || this.coyote > 0;
    if (wantsJump && canJump) {
      this.vy = -(2 * config.jumpHeight) / config.timeToApex;
      this.coyote = this.buffer = 0;
    }

    let multiplier = 1;
    if (this.vy > 0) multiplier = config.fallGravity;
    else if (!input.jumpHeld) multiplier = config.releaseGravity;
    // Rising air overrules gravity while any part of the hero is in it.
    const inWind = level.vents.some((v) => objects.windOn(v) && playerOverlaps(v.rect));
    this.vy = inWind ? approach(this.vy, -WIND_SPEED, WIND_PULL * dt)
                     : Math.min(this.vy + gravity * multiplier * dt, config.maxFallSpeed);
    if (inWind) this.peak = this.y + this.h; // carried, so a fall starts where it lets go

    this.move(this.vx * dt, 0);
    this.grounded = false;
    this.move(0, this.vy * dt);

    if (this.grounded) this.land();
    else this.peak = Math.min(this.peak, this.y + this.h);
    for (const rect of level.hazards) {
      if (playerOverlaps(rect)) this.hurt();
    }
    if (this.dead) return;

    // Each shrine stands on an invisible upright line. Crossing it at any height,
    // walking or jumping, makes that shrine your return point. Each one saves
    // only once, so walking back past an old shrine changes nothing.
    for (const c of level.checkpoints) {
      const line = c.x + 12; // the middle of the shrine
      if (this.lit.has(c) || this.x > line || this.x + this.w < line) continue;
      this.checkpoint = c;
      this.lit.set(c, clock);
      sound.play('checkpoint');
    }
    if (this.y > level.height) this.die(); // fell down a pit
  },

  // Remember what the hero stands on. A fall counts from its highest point, so
  // jumping off a ledge is harder to survive than stepping off it.
  land() {
    const feet = this.y + this.h, fell = feet - this.peak;
    const tower = level.climb, middle = this.x + this.w / 2, from = this.footing;
    this.footing = { feet, inTower: !!tower && middle > tower.left && middle < tower.right };
    this.peak = feet;
    // Some levels are unforgiving all over; in the rest only the tower is.
    if ((level.deadlyFalls || from?.inTower) && fell > FATAL_DROP) this.hurt();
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
