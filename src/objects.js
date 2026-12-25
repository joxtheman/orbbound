// Switches and doors, built from the data in level.js.
// A switch is held down by the hero or by a resting orb.
// What is left of a door in its doorway is in level.solids, so it blocks the way.
// So is a hidden platform while the light of a resting orb touches it.
// Doors are heavy: they grind up into the pillar and slam down again.
const DOOR_STUB = 12;       // what still shows of a fully raised door
const DOOR_PLATE_SPEED = 65; // px per second while its plate is held
const DOOR_NEAR_SPEED = 110; // px per second while it answers the hero
const DOOR_GRAVITY = 5000;   // how hard it drops
const DOOR_FROM = 160;       // distance at which a free door starts to rise
const DOOR_FULL = 20;        // distance at which it is fully raised
const DOOR_RETREAT = 16;     // stepping back this far lets go of it

const CHIME_R = 18;
const CHIME_AIM = 14; // how far a throw may miss and still strike

// Memory fragments, remembered in this browser: { level index: [spot, ...] }.
const FRAGMENT_KEY = 'orbbound-fragments-3';
const FRAGMENT_SIZE = 28; // how close counts as touching one
let fragmentsFound = {};
try { fragmentsFound = JSON.parse(localStorage.getItem(FRAGMENT_KEY)) || {}; } catch {}
// Levels whose ending memory has been picked up, for the Memories screen.
const ENDING_KEY = 'orbbound-endings';
let endingsFound = [];
try { endingsFound = JSON.parse(localStorage.getItem(ENDING_KEY)) || []; } catch {}

const objects = {
  switches: [], doors: [], hidden: [], chimes: [],
  wasFlying: false, // so a throw that stops on a chime still strikes it
  memoryFound: false,
  revisit: false, // walked back into a level already finished
  exitOpen: false, // the way to the next level

  load() {
    this.switches = level.switches.map((rect, i) => ({ rect, pressed: false, still: level.stillSeals.includes(i) }));
    this.doors = level.doors.map((d) => ({ rect: d.rect, switchIndex: d.switchIndex, open: false, fromBehind: false,
      block: [...d.rect], lift: 0, fall: 0, rising: false, slams: 0, slammedAt: -9,
      closest: Infinity, farthest: 0, retreating: false }));
    this.hidden = level.hidden.map((rect) => ({ rect, lit: false }));
    this.memoryFound = this.revisit = this.exitOpen = false;
    this.recalledAt = -Infinity; // when the last fragment of this level was found
    this.flights = []; // fragments on their way to the counter
    this.chimes = [];
    this.resetChimes();
  },

  // Silent again, bridges gone: at the start and after a death.
  resetChimes() {
    for (const c of this.chimes) if (c.bridge) setSolid(c.bridge, false);
    this.chimes = level.chimes.map((c) => ({ ...c, left: 0, strikes: 0 }));
    this.wasFlying = false;
  },

  updateChimes() {
    const thrown = orb.state === 'flying' || (this.wasFlying && orb.state === 'resting');
    for (const c of this.chimes) {
      const hit = thrown && Math.hypot(orb.x - c.x, orb.y - c.y) < ORB_FLY_RADIUS + CHIME_R + CHIME_AIM;
      if (hit && c.left < c.time - 0.5) {
        c.left = c.time;
        c.strikes++;
      }
      c.left = Math.max(0, c.left - STEP);
      if (c.bridge) setSolid(c.bridge, c.left > 0);
    }
    this.wasFlying = orb.state === 'flying';
  },

  // Has this level's ending memory been read? A level further along having been
  // entered shows it was, for games saved before these were recorded.
  hasEnding(index) {
    return index < unlocked || endingsFound.includes(index);
  },

  keepEnding(index) {
    if (!endingsFound.includes(index)) endingsFound.push(index);
    try { localStorage.setItem(ENDING_KEY, JSON.stringify(endingsFound)); } catch {}
  },

  // How many fragments of a level have been found, and how many it holds.
  fragmentCount(index) {
    const total = LEVELS[index].fragments?.spots.length ?? 0;
    return { found: Math.min(total, fragmentsFound[index]?.length ?? 0), total };
  },

  // For testing: hide them again, in one level or (with no index) in all.
  resetFragments(index) {
    this.flights = [];
    if (index === undefined) fragmentsFound = {};
    else delete fragmentsFound[index];
    try { localStorage.setItem(FRAGMENT_KEY, JSON.stringify(fragmentsFound)); } catch {}
  },

  hasFragment(spot) {
    return !!fragmentsFound[level.index]?.includes(spot);
  },

  // Where a fragment is now. One a magpie holds hangs from its beak, wherever
  // it flies, until it has been made to drop it; only then can it be taken.
  fragmentAt(i) {
    const [x, y] = level.fragments.spots[i];
    const held = level.fragments.held;
    if (held?.spot !== i) return { x, y, free: true };
    const b = enemies.magpies[held.magpie];
    if (b.loose) return { x: b.loose.x, y: b.loose.y, free: true };
    return { x: b.x + b.facing * 24, y: b.y + 4, free: false };
  },

  // Saved the moment it is touched, so dying afterwards does not lose it.
  updateFragments() {
    (level.fragments?.spots ?? []).forEach((spot, i) => {
      const half = FRAGMENT_SIZE / 2, { x, y, free } = this.fragmentAt(i);
      if (!free || this.hasFragment(i) || !playerOverlaps([x - half, y - half, FRAGMENT_SIZE, FRAGMENT_SIZE])) return;
      (fragmentsFound[level.index] ??= []).push(i);
      this.flights.push({ x, y, at: clock });
      try { localStorage.setItem(FRAGMENT_KEY, JSON.stringify(fragmentsFound)); } catch {}
      const { found, total } = this.fragmentCount(level.index);
      if (found === total) this.recalledAt = clock;
      sound.play(found === total ? 'memory' : 'checkpoint');
    });
  },

  vents() {
    return level.vents;
  },

  windOn(vent) {
    if (vent.plates) return vent.plates.some((i) => this.switches[i]?.pressed);
    if (vent.chime !== undefined) return this.chimes[vent.chime]?.left > 0;
    return true;
  },

  // Later levels open on the left too, back to the one before.
  openEntrance() {
    level.solids = level.solids.filter(([x]) => x >= 0);
    level.solids.push([-200, level.spawn.y + 40, 200, 140]);
  },

  // Swap the right wall for more of the last ledge, so the hero can walk off.
  openExit() {
    this.exitOpen = true;
    level.solids = level.solids.filter(([x]) => x < level.width);
    const [, y, , h] = level.memory.rect;
    level.solids.push([level.width, y + h + 8, 200, 140]);
  },

  // A plate raises its door. So does coming near from the far side, once the
  // hero has been through; stepping back drops it again.
  moveDoor(door) {
    const [x, y, w, h] = door.rect;
    const top = h - DOOR_STUB;
    door.fromBehind = player.x + player.w / 2 > x + w / 2;

    const away = Math.max(0, player.x - (x + w));
    // Only someone on the doorway's own level counts: standing on something as
    // high as its top or higher leaves it shut. A jump from the floor still counts.
    const stood = player.footing?.feet ?? player.y + player.h;
    const near = door.fromBehind && !player.dead && away < DOOR_FROM &&
                 stood > y && player.y < y + h && player.y + player.h > y - 140;
    if (!near) {
      door.closest = Infinity;
      door.retreating = false;
    } else if (door.retreating) {
      door.farthest = Math.max(door.farthest, away);
      if (away < door.farthest - 8) { door.retreating = false; door.closest = away; }
    } else {
      door.closest = Math.min(door.closest, away);
      if (away > door.closest + DOOR_RETREAT) { door.retreating = true; door.farthest = away; }
    }

    let target = 0, speed = DOOR_NEAR_SPEED;
    if (this.switches[door.switchIndex].pressed) {
      target = top;
      speed = DOOR_PLATE_SPEED;
    } else if (near && !door.retreating) {
      const closeness = Math.min(1, (DOOR_FROM - away) / (DOOR_FROM - DOOR_FULL));
      target = Math.max(door.lift, top * closeness);
    }
    // Never come down on top of the hero.
    if (playerOverlaps(door.rect)) target = Math.max(target, door.lift);

    door.rising = target > door.lift + 0.01;
    if (door.rising) {
      door.fall = 0;
      door.lift = Math.min(target, door.lift + speed * STEP);
    } else if (target < door.lift) {
      door.fall += DOOR_GRAVITY * STEP;
      door.lift = Math.max(target, door.lift - door.fall * STEP);
      if (!door.lift && door.fall > 150) { // it hit the floor hard
        door.slams++;
        door.slammedAt = clock;
      }
    }
    if (door.lift === target) door.fall = 0;

    door.block[3] = h - door.lift;
    door.open = door.lift >= player.h; // high enough to walk under
    setSolid(door.block, true);
  },

  update() {
    if (!this.memoryFound && playerOverlaps(level.memory.rect)) {
      this.memoryFound = true; // the way out opens a little later
      this.keepEnding(level.index);
    }

    for (const s of this.switches) {
      s.pressed = s.still
        ? enemies.mites.some((m) => m.dazed > 0 && rectsOverlap([m.x, m.y, MITE_W, MITE_H], s.rect))
        : playerOverlaps(s.rect) || (orb.state === 'resting' && touches(orb, ...s.rect));
    }
    for (const door of this.doors) this.moveDoor(door);
    this.updateFragments();
    this.updateChimes();
    for (const p of this.hidden) {
      p.lit = orb.state === 'resting' && lightReaches(p.rect);
      // Don't appear inside the hero; wait until they are clear.
      const solid = p.lit && (level.solids.includes(p.rect) || !playerOverlaps(p.rect));
      setSolid(p.rect, solid);
    }
  },
};

function setSolid(rect, solid) {
  const index = level.solids.indexOf(rect);
  if (solid && index < 0) level.solids.push(rect);
  if (!solid && index >= 0) level.solids.splice(index, 1);
}

// Is any part of the rectangle within the orb's light?
function lightReaches([x, y, w, h]) {
  const nearestX = Math.max(x, Math.min(orb.x, x + w));
  const nearestY = Math.max(y, Math.min(orb.y, y + h));
  return Math.hypot(orb.x - nearestX, orb.y - nearestY) <= config.lightRadius;
}

function playerOverlaps([x, y, w, h]) {
  return !player.dead && player.x < x + w && player.x + player.w > x &&
         player.y < y + h && player.y + player.h > y;
}

function rectsOverlap([ax, ay, aw, ah], [bx, by, bw, bh]) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
