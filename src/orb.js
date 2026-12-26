// The orb is 'held', 'flying', 'resting' or 'returning', and 'broken' while a
// hero who had thrown it lies dead.
// x and y are its centre. It is small in flight and grows when it settles.
const ORB_FLY_RADIUS = 8;   // must stay under half the player's width, so it never starts inside a wall
const ORB_REST_RADIUS = 16; // big enough to stand on

const orb = {
  state: 'held',
  x: 0, y: 0, vx: 0, vy: 0,
  r: ORB_FLY_RADIUS,

  reset() {
    this.state = 'held';
    this.r = ORB_FLY_RADIUS;
    this.vx = this.vy = 0;
  },

  // Where a throw starts.
  origin() {
    return { x: player.x + player.w / 2, y: player.y + player.h - 22 };
  },

  // The throw that would reach the mouse, or null if there is none: the mouse is
  // out of range, deep inside a wall, or behind something. No path, no throw.
  aim() {
    if (!input.mouse) return null;
    const from = this.origin();
    const mouseX = input.mouse.x + cameraX();
    const mouseY = input.mouse.y - Math.round(rise);
    if (Math.hypot(mouseX - from.x, mouseY - from.y) > config.throwRange) return null;

    const point = { x: mouseX, y: mouseY, r: ORB_REST_RADIUS };
    pushOut(point); // the orb can't hover inside a wall or floor
    // Allow a small nudge off a surface, not a jump to somewhere else.
    if (Math.hypot(point.x - mouseX, point.y - mouseY) > ORB_REST_RADIUS + 4) return null;

    // Aiming at or just above a pressure plate locks the ring onto its middle.
    for (const [sx, sy, sw, sh] of level.switches.filter((_, i) => !level.stillSeals.includes(i))) {
      const rest = sy + sh - ORB_REST_RADIUS;
      if (point.x > sx - 8 && point.x < sx + sw + 8 && point.y <= rest && point.y > rest - 24) {
        point.x = sx + sw / 2;
        point.y = rest;
      }
    }

    const velocity = findThrow(from, point);
    return velocity && { point, velocity };
  },

  update(dt) {
    const throwPressed = input.consumeThrow();
    const recallPressed = input.consumeRecall();
    if (player.dead) return; // the orb waits where it is until the hero is back

    if (this.state === 'held') {
      // Aimed at a hollow of the door, a fragment flies and the orb stays.
      const slot = throwPressed && gate.aim();
      const aim = throwPressed && !slot && this.aim();
      if (slot) gate.throwFragment(slot);
      else if (aim) {
        player.facing = Math.sign(aim.velocity.vx) || player.facing;
        // The point to stop at is fixed at the moment of the throw.
        Object.assign(this, this.origin(), aim.velocity, { state: 'flying', goal: aim.point });
      }
      return;
    }
    if (recallPressed) this.recall();

    if (this.state === 'flying') {
      const { hit, atRest } = flyStep(this, dt);
      if (hit) this.goal = null; // something was in the way, so it falls as usual
      if (this.goal && atPoint(this, this.goal)) this.hover();
      else if (atRest) this.settle();
      if (this.y > level.height + 60) this.state = 'returning';
    } else if (this.state === 'returning') {
      // Flies home through walls, so it can never get stuck.
      const to = this.origin();
      const dist = Math.hypot(to.x - this.x, to.y - this.y);
      const travel = config.recallSpeed * dt;
      if (dist <= travel + 8) return this.reset();
      this.x += ((to.x - this.x) / dist) * travel;
      this.y += ((to.y - this.y) / dist) * travel;
    }
  },

  recall() {
    this.state = 'returning';
    this.r = ORB_FLY_RADIUS;
  },

  settle() {
    this.state = 'resting';
    this.y -= ORB_REST_RADIUS - this.r; // keep its underside on the floor
    this.r = ORB_REST_RADIUS;
    // Growing may push it into a wall, so move it back out sideways.
    for (const [sx, sy, sw, sh] of level.solids) {
      if (!touches(this, sx, sy, sw, sh)) continue;
      this.x = this.x < sx + sw / 2 ? sx - this.r : sx + sw + this.r;
    }
  },

  // Stop in mid-air at the goal. A hovering orb counts as resting.
  hover() {
    Object.assign(this, { x: this.goal.x, y: this.goal.y, vx: 0, vy: 0, r: ORB_REST_RADIUS, state: 'resting' });
    pushOut(this);
  },

  // The aim point and the dots leading to it, or null when a throw isn't possible.
  preview() {
    const aim = gate.aim() || this.aim();
    if (!aim) return null;
    const { point, velocity, slot } = aim;
    const ghost = { r: ORB_FLY_RADIUS, ...this.origin(), ...velocity };
    const points = [];
    for (let i = 1; i <= 480; i++) {
      const { hit } = flyStep(ghost, STEP);
      if (hit || atPoint(ghost, point)) break;
      if (i % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    }
    return { point, points, slot };
  },
};

// Flight times to try, as multiples of the one needing the least strength.
// Longer times are higher lobs, which can clear obstacles.
const FLIGHT_TIMES = [1, 1.2, 0.8, 1.4, 0.65, 1.6, 1.85, 2.1, 2.4];

// A velocity that carries the orb from `from` to `to` without hitting anything, or null.
function findThrow(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const easiest = Math.sqrt((2 * Math.max(Math.hypot(dx, dy), 1)) / config.orbGravity);
  for (const k of FLIGHT_TIMES) {
    const t = easiest * k;
    const velocity = {
      vx: dx / t,
      vy: dy / t - (config.orbGravity * (t + STEP)) / 2, // STEP term matches flyStep exactly
    };
    if (Math.hypot(velocity.vx, velocity.vy) > config.throwSpeed) continue;
    const ghost = { r: ORB_FLY_RADIUS, ...from, ...velocity };
    for (let i = 0; i < 480; i++) {
      const { hit } = flyStep(ghost, STEP);
      if (hit) break;
      if (atPoint(ghost, to)) return velocity;
    }
  }
  return null;
}

// Move a round body out of any solid it overlaps, the shortest way.
function pushOut(body) {
  for (const [sx, sy, sw, sh] of level.solids) {
    if (!touches(body, sx, sy, sw, sh)) continue;
    const moves = [
      { x: sx - body.r - body.x, y: 0 },
      { x: sx + sw + body.r - body.x, y: 0 },
      { x: 0, y: sy - body.r - body.y },
      { x: 0, y: sy + sh + body.r - body.y },
    ];
    const best = moves.reduce((a, b) => (Math.abs(b.x + b.y) < Math.abs(a.x + a.y) ? b : a));
    body.x += best.x;
    body.y += best.y;
  }
}

function atPoint(body, point) {
  return Math.hypot(body.x - point.x, body.y - point.y) <= 8;
}

function touches(body, sx, sy, sw, sh) {
  return body.x - body.r < sx + sw && body.x + body.r > sx &&
         body.y - body.r < sy + sh && body.y + body.r > sy;
}

// One physics step for the orb (also used by the aim preview).
function flyStep(body, dt) {
  let hit = false;
  let onFloor = false;
  body.vy += config.orbGravity * dt;

  body.x += body.vx * dt;
  for (const [sx, sy, sw, sh] of level.solids) {
    if (!touches(body, sx, sy, sw, sh)) continue;
    body.x = body.vx > 0 ? sx - body.r : sx + sw + body.r;
    body.vx *= -config.orbBounce;
    hit = true;
  }

  body.y += body.vy * dt;
  for (const [sx, sy, sw, sh] of level.solids) {
    if (!touches(body, sx, sy, sw, sh)) continue;
    hit = true;
    if (body.vy > 0) {
      body.y = sy - body.r;
      onFloor = true;
      if (body.vy > 120) { // real impact: bounce and lose some speed
        body.vy *= -config.orbBounce;
        body.vx *= 0.7;
      } else {
        body.vy = 0;
      }
    } else {
      body.y = sy + sh + body.r;
      body.vy = 0;
    }
  }

  if (onFloor && body.vy === 0) body.vx = approach(body.vx, 0, config.orbRollFriction * dt);
  return { hit, atRest: onFloor && body.vy === 0 && body.vx === 0 };
}
