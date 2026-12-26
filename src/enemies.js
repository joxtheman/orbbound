// The creatures, built from the data in level.js.
// Mite: walks back and forth. A thrown orb dazes it; a dazed mite is harmless
// and still enough to weigh down a seal. A resting orb turns it around.
// Shade: drifts after the hero inside its own territory. It cannot enter the
// light of a resting orb or of the lit checkpoint lamp. A thrown orb banishes
// it until the hero next starts from a checkpoint.
// Moth: flutters across its patch, but flies to any resting orb it can see and
// stays on it until the orb leaves. Walls don't stop it.
// A swarm is many moths: too tall to jump, until light draws it into a ball.
// Magpie: an orb left in sight for too long is snatched and carried to its
// perch. Recalling frees the orb; a thrown orb sends the bird reeling. One that
// holds a memory fragment lets go of it then, and it falls to the floor. Once
// it has its wits back it takes the fragment again, wherever the orb is, and
// then goes for the orb if that is lying in sight.
const MITE_W = 34, MITE_H = 22;
const MITE_SPEED = 60;
const MITE_DAZE = 6;     // seconds
const MITE_AIM = 10;     // how far a throw may miss and still daze
const SHADE_R = 14;
const SHADE_SPEED = 60;
const SHADE_FADE = 0.6;   // seconds a banished shade takes to disappear
const SHADE_AIM = 12;     // how far a throw may miss and still banish
const LAMP_LIGHT = 100;   // your lit checkpoint shrine is a safe spot

const MOTH_R = 22;
const MOTH_SIGHT = 360;  // how far off it notices a resting orb
const MOTH_DRIFT = 55;   // patrol speed
const MOTH_EAGER = 130;  // speed towards light
const MOTH_RETURN = 110;

const SWARM_HALF_WIDTH = 18; // also half the height of a gathered ball
const SWARM_GATHER = 160;    // how fast a swarm closes up or spreads out
const BIRD_R = 16;
const BIRD_PATIENCE = 1.8; // seconds an orb can lie in sight
const BIRD_SWOOP = 300;
const BIRD_CARRY = 170;
const BIRD_DAZE = 8;       // seconds after being struck

// Whatever a struck magpie let go of falls until something is under it.
function dropLoose(thing, dt) {
  const under = level.solids
    .filter(([x, y, w]) => thing.x >= x && thing.x <= x + w && y >= thing.y)
    .reduce((top, [, y]) => Math.min(top, y), level.height);
  thing.vy += 1400 * dt;
  thing.y += thing.vy * dt;
  if (thing.y >= under - 14) {
    thing.y = under - 14;
    thing.landed = true;
  }
}

function keepOut(s, x, y, radius) {
  const reach = radius + SHADE_R;
  const away = Math.hypot(s.x - x, s.y - y);
  if (away >= reach) return;
  const nx = away ? (s.x - x) / away : 0, ny = away ? (s.y - y) / away : -1;
  s.x = x + nx * reach;
  s.y = y + ny * reach;
  s.lit = true;
}

const enemies = {
  mites: [],
  shades: [],
  moths: [],
  magpies: [],
  snatches: 0, // swoops so far, for the sound
  wasFlying: false, // so a throw that stops right on a shade still counts

  // Everyone back to where they started.
  reset() {
    this.wasFlying = false;
    this.mites = level.mites.map((m) => ({
      x: m.x, y: m.floor - MITE_H, min: m.range[0], max: m.range[1], dir: -1, dazed: 0,
    }));
    this.shades = level.shades.map((s) => ({
      x: s.x, y: s.y, homeX: s.x, homeY: s.y, min: s.range[0], max: s.range[1], lit: false,
      gone: false, fade: 0,
    }));
    this.magpies = level.magpies.map((b) => ({
      x: b.x, y: b.y, homeX: b.x, homeY: b.y, sight: b.sight,
      state: 'perch', watch: 0, dazed: 0, facing: -1,
      loose: null, // where anything it carried has fallen to
    }));
    this.moths = level.moths.map((m) => {
      const swarm = m.top !== undefined;
      const y = swarm ? (m.top + m.floor) / 2 : m.y;
      const tall = swarm ? (m.floor - m.top) / 2 : 0; // half its height at rest
      return { x: m.x, y, homeY: y, min: m.range[0], max: m.range[1], dir: 1, lured: false,
               swarm, tall, half: tall };
    });
  },

  updateMagpie(b, dt, thrown) {
    const fly = (x, y, speed) => {
      const dist = Math.hypot(x - b.x, y - b.y);
      if (dist < 1) return true;
      const step = Math.min(dist, speed * dt);
      b.facing = Math.sign(x - b.x) || b.facing;
      b.x += ((x - b.x) / dist) * step;
      b.y += ((y - b.y) / dist) * step;
      return step === dist;
    };

    if (thrown && b.dazed <= 0 && Math.hypot(orb.x - b.x, orb.y - b.y) < ORB_FLY_RADIUS + BIRD_R + 12) {
      b.dazed = BIRD_DAZE;
      b.watch = 0;
      b.state = 'perch';
      b.loose ??= { x: b.x + b.facing * 24, y: b.y + 4, vy: -160, landed: false };
    }
    if (b.loose && !b.loose.landed) dropLoose(b.loose, dt);
    if (b.dazed > 0) { // harmless, limping home
      b.dazed = Math.max(0, b.dazed - dt);
      fly(b.homeX, b.homeY, BIRD_CARRY);
      return;
    }

    const lying = orb.state === 'resting';
    const seen = lying && Math.hypot(orb.x - b.homeX, orb.y - b.homeY) <= b.sight;
    const held = level.fragments?.held;
    // Its own fragment, lying where it was dropped and not yet taken by the hero.
    const dropped = !!b.loose?.landed && !!held && this.magpies[held.magpie] === b &&
                    !objects.hasFragment(held.spot);
    if ((b.state === 'swoop' || b.state === 'carry') && !lying) b.state = 'perch'; // the orb got away
    if (b.state === 'fetch' && !dropped) b.state = 'perch'; // the hero got there first
    if (b.state === 'perch') {
      fly(b.homeX, b.homeY, BIRD_CARRY);
      b.watch = seen || dropped ? b.watch + dt : 0;
      if (b.watch >= BIRD_PATIENCE) { b.state = dropped ? 'fetch' : 'swoop'; this.snatches++; }
    } else if (b.state === 'fetch') {
      fly(b.loose.x, b.loose.y - 8, BIRD_SWOOP);
      if (Math.hypot(b.loose.x - b.x, b.loose.y - 8 - b.y) < 6) {
        b.loose = null; // back in its beak
        b.state = seen ? 'swoop' : 'perch';
      }
    } else if (b.state === 'swoop') {
      fly(orb.x, orb.y - 18, BIRD_SWOOP);
      if (Math.hypot(orb.x - b.x, orb.y - 18 - b.y) < 6) b.state = 'carry';
    } else {
      fly(b.homeX, b.homeY, BIRD_CARRY);
      Object.assign(orb, { x: b.x, y: b.y + 18 });
    }
    // Sitting at home it is harmless; only a bird on the wing hurts.
    const sitting = b.state === 'perch' && b.x === b.homeX && b.y === b.homeY;
    if (!sitting && playerOverlaps([b.x - 12, b.y - 10, 24, 20])) player.hurt();
  },

  update(dt) {
    // In the air, or stopped on this very step: a throw that ends on a creature hits it.
    const thrown = orb.state === 'flying' || (this.wasFlying && orb.state === 'resting');
    this.wasFlying = orb.state === 'flying';

    for (const m of this.mites) {
      const rect = [m.x, m.y, MITE_W, MITE_H];
      const reach = { x: orb.x, y: orb.y, r: ORB_FLY_RADIUS + MITE_AIM };
      if (thrown && m.dazed <= 0 && touches(reach, ...rect)) {
        m.dazed = MITE_DAZE;
        if (orb.state === 'flying') {
          orb.goal = null; // it bounces off and falls
          orb.vx *= -0.25;
          orb.vy = -150;
        }
      }
      if (m.dazed > 0) {
        m.dazed = Math.max(0, m.dazed - dt);
        continue;
      }
      if (orb.state === 'resting' && touches(orb, ...rect)) m.dir = m.x + MITE_W / 2 < orb.x ? -1 : 1;
      m.x += m.dir * MITE_SPEED * dt;
      if (m.x <= m.min) { m.x = m.min; m.dir = 1; }
      if (m.x >= m.max - MITE_W) { m.x = m.max - MITE_W; m.dir = -1; }
      if (playerOverlaps([m.x + 3, m.y + 4, MITE_W - 6, MITE_H - 4])) player.hurt();
    }

    for (const s of this.shades) {
      if (!s.gone && thrown && Math.hypot(orb.x - s.x, orb.y - s.y) < ORB_FLY_RADIUS + SHADE_R + SHADE_AIM) {
        s.gone = true;
        s.fade = SHADE_FADE;
      }
      if (s.gone) {
        s.fade = Math.max(0, s.fade - dt);
        continue;
      }
      const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
      const hunting = !player.dead && cx > s.min && cx < s.max;
      const tx = hunting ? cx : s.homeX, ty = hunting ? cy : s.homeY;
      const dist = Math.hypot(tx - s.x, ty - s.y);
      if (dist > 1) {
        const step = Math.min(dist, SHADE_SPEED * dt);
        s.x += ((tx - s.x) / dist) * step;
        s.y += ((ty - s.y) / dist) * step;
      }
      // Light pushes it back to the edge of the glow: the lit lamp, then the orb.
      s.lit = false;
      keepOut(s, player.checkpoint.x + 2, player.checkpoint.y - 33, LAMP_LIGHT);
      if (orb.state === 'resting') keepOut(s, orb.x, orb.y, config.lightRadius);
      if (playerOverlaps([s.x - 10, s.y - 10, 20, 20])) player.hurt();
    }

    for (const b of this.magpies) this.updateMagpie(b, dt, thrown);

    // The hero is drawn taller and wider than the box that walks on floors, and
    // moths hurt whatever of the hero is seen to touch them.
    const hero = { x: player.x - REACH_SIDE, y: player.y - REACH_UP, w: player.w + 2 * REACH_SIDE, h: player.h + REACH_UP };
    for (const m of this.moths) {
      m.lured = orb.state === 'resting' && Math.hypot(orb.x - m.x, orb.y - m.y) <= MOTH_SIGHT;
      const home = Math.max(m.min, Math.min(m.x, m.max));
      const away = !m.lured && (home !== m.x || m.y !== m.homeY);
      if (m.lured || away) {
        const tx = m.lured ? orb.x : home, ty = m.lured ? orb.y : m.homeY;
        const dist = Math.hypot(tx - m.x, ty - m.y);
        const step = Math.min(dist, (m.lured ? MOTH_EAGER : MOTH_RETURN) * dt);
        if (dist > 0) {
          m.x += ((tx - m.x) / dist) * step;
          m.y += ((ty - m.y) / dist) * step;
        }
      } else {
        m.x += m.dir * MOTH_DRIFT * dt;
        if (m.x <= m.min) { m.x = m.min; m.dir = 1; }
        if (m.x >= m.max) { m.x = m.max; m.dir = -1; }
      }
      if (m.swarm) {
        // It only spreads out again once it is back where it belongs.
        const home = !m.lured && m.y === m.homeY && m.x >= m.min && m.x <= m.max;
        const want = home ? m.tall : SWARM_HALF_WIDTH;
        const change = SWARM_GATHER * dt;
        m.half += Math.max(-change, Math.min(change, want - m.half));
        // As wide and tall as it looks. It must reach past the orb it sits on,
        // or a hero standing on that orb would be among moths and unharmed.
        const reachX = SWARM_HALF_WIDTH + 2, reachY = m.half + 2;
        if (hero.x < m.x + reachX && hero.x + hero.w > m.x - reachX &&
            hero.y < m.y + reachY && hero.y + hero.h > m.y - reachY) player.hurt();
        continue;
      }
      // Its body is round, so measure from the nearest point of the hero.
      const nearX = Math.max(hero.x, Math.min(m.x, hero.x + hero.w));
      const nearY = Math.max(hero.y, Math.min(m.y, hero.y + hero.h));
      if (!player.dead && Math.hypot(m.x - nearX, m.y - nearY) < MOTH_R - 3) player.hurt(); // past the orb it sits on
    }
  },
};
