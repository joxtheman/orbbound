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
const BRIDGE_GROW = 0.5;   // seconds for a bridge to reach across, from its right end
const BRIDGE_SHRINK = 0.8; // and to draw back to it, once the chime is silent
const CHIME_HOLD = 90; // an orb resting this close flies home as the chime stops

// Memory fragments, remembered in this browser: { level index: [spot, ...] }.
const FRAGMENT_KEY = 'orbbound-fragments-3';
const FRAGMENT_SIZE = 40; // how close counts as touching one
// The hero is drawn taller and wider than the body that collides: any part that
// is seen to touch a fragment, the hood above all, takes it.
const REACH_UP = 16, REACH_SIDE = 7;
let fragmentsFound = {};
try { fragmentsFound = JSON.parse(localStorage.getItem(FRAGMENT_KEY)) || {}; } catch {}
// Levels whose ending memory has been picked up, for the Memories screen.
const ENDING_KEY = 'orbbound-endings';
let endingsFound = [];
try { endingsFound = JSON.parse(localStorage.getItem(ENDING_KEY)) || []; } catch {}

// Levels whose great door has been opened. Only that unlocks the level after.
const DOOR_KEY = 'orbbound-doors';
let doorsOpened = [];
try { doorsOpened = JSON.parse(localStorage.getItem(DOOR_KEY)) || []; } catch {}

// A memory fragment: a living drop of light. It wobbles, something swirls inside
// it, and beads leave it and run back. `plain` draws the body alone, for small
// places; `gold` is for a memory made whole.
function drawDrop(ctx, x, y, r, time, seed = 0, { plain = false } = {}) {
  const [light, body, deep, halo] = ['#fffdf2', '#ffd97a', '#d99a35', '255, 214, 130'];
  const t = time + seed * 2.7;
  const circle = (cx, cy, radius, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0, radius), 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);

  if (!plain) {
    const reach = r * (2.8 + 0.3 * Math.sin(t * 2.2));
    const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, reach);
    glow.addColorStop(0, `rgba(${halo}, 0.6)`);
    glow.addColorStop(1, `rgba(${halo}, 0)`);
    circle(0, 0, reach, glow);
    // Beads drawn out and pulled back in.
    for (let i = 0; i < 3; i++) {
      const a = t * (0.9 + i * 0.35) + i * 2.1;
      const out = r * (0.7 + 1.1 * Math.max(0, Math.sin(t * 1.3 + i * 2.4)));
      circle(Math.cos(a) * out, Math.sin(a) * out * 0.8, r * (0.3 - i * 0.05), body);
    }
    // And now and then a drip.
    const fall = (t * 0.55) % 1;
    ctx.globalAlpha *= 1 - fall;
    circle(Math.sin(t) * r * 0.2, r * (0.9 + fall * 1.8), r * 0.24 * (1 - fall * 0.6), body);
    ctx.globalAlpha /= (1 - fall) || 1;
  }

  // The body: an outline that never holds still.
  const points = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const k = r * (1 + 0.14 * Math.sin(t * 3.1 + i * 1.9) + 0.08 * Math.sin(t * 5.3 - i * 2.5));
    points.push([Math.cos(a) * k * (1 + 0.06 * Math.sin(t * 2.4)), Math.sin(a) * k * (1 - 0.06 * Math.sin(t * 2.4))]);
  }
  const between = (i) => [(points[i][0] + points[(i + 1) % 10][0]) / 2, (points[i][1] + points[(i + 1) % 10][1]) / 2];
  ctx.beginPath();
  ctx.moveTo(...between(9));
  for (let i = 0; i < 10; i++) ctx.quadraticCurveTo(...points[i], ...between(i));
  ctx.closePath();
  const fill = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.25);
  fill.addColorStop(0, light);
  fill.addColorStop(0.45, body);
  fill.addColorStop(1, deep);
  ctx.fillStyle = fill;
  ctx.fill();

  // Currents turning inside, and the shine on its skin.
  ctx.clip();
  circle(Math.cos(t * 1.7) * r * 0.45, Math.sin(t * 1.7) * r * 0.45, r * 0.45, 'rgba(255, 255, 230, 0.55)');
  circle(Math.cos(t * 1.1 + 3) * r * 0.5, Math.sin(t * 1.4 + 3) * r * 0.5, r * 0.3, 'rgba(255, 255, 255, 0.4)');
  circle(-r * 0.35, -r * 0.42, r * 0.22, 'rgba(255, 255, 255, 0.95)');
  ctx.restore();
}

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
      closest: Infinity, farthest: 0, retreating: false, byPlate: false }));
    this.hidden = level.hidden.map((rect) => ({ rect, lit: false }));
    this.memoryFound = this.revisit = this.exitOpen = false;
    this.recalledAt = -Infinity; // when the last fragment of this level was found
    this.flights = []; // fragments on their way to the counter
    this.chimes = [];
    this.resetChimes();
  },

  // Silent again, bridges gone: at the start and after a death.
  resetChimes() {
    for (const c of this.chimes) if (c.deck) setSolid(c.deck, false);
    // `bridge` is the whole crossing; `deck` is as much of it as is there now.
    this.chimes = level.chimes.map((c) => ({ ...c, left: 0, strikes: 0, span: 0,
      deck: c.bridge && [c.bridge[0] + c.bridge[2], c.bridge[1], 0, c.bridge[3]] }));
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
      const rang = c.left > 0;
      c.left = Math.max(0, c.left - STEP);
      if (c.bridge) {
        // A step is there or it is not; only a bridge reaches out and draws back.
        if (c.step) c.span = c.left > 0 ? 1 : 0;
        else c.span = c.left > 0 ? Math.min(1, c.span + STEP / BRIDGE_GROW) : Math.max(0, c.span - STEP / BRIDGE_SHRINK);
        const [x, , w] = c.bridge;
        c.deck[2] = w * c.span;
        c.deck[0] = x + w - c.deck[2];
        // A bridge that closes on the hero kills, and never shoves them aside.
        if (c.span > 0 && playerOverlaps(c.deck)) player.hurt();
        setSolid(c.deck, c.span > 0);
      }
      // As its song ends, the chime gives back an orb left hanging by it. An orb
      // at work just then stays for good, like any other.
      if (rang && !c.left && orb.state === 'resting' &&
          Math.hypot(orb.x - c.x, orb.y - c.y) < CHIME_HOLD && !this.orbNeeded()) orb.recall();
    }
    this.wasFlying = orb.state === 'flying';
  },

  // Is a resting orb still at work: on a plate, or under the hero's feet?
  orbNeeded() {
    const onPlate = this.switches.some((s) => !s.still && touches(orb, ...s.rect));
    const underfoot = !player.dead && Math.abs(player.y + player.h - (orb.y - orb.r)) < 1 &&
                      player.x < orb.x + orb.r && player.x + player.w > orb.x - orb.r;
    return onPlate || underfoot;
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

  doorOpened(index) {
    return doorsOpened.includes(index);
  },

  keepDoor(index) {
    if (!doorsOpened.includes(index)) doorsOpened.push(index);
    try { localStorage.setItem(DOOR_KEY, JSON.stringify(doorsOpened)); } catch {}
  },

  // Shut again, from this level on.
  closeDoors(from) {
    doorsOpened = doorsOpened.filter((i) => i < from);
    try { localStorage.setItem(DOOR_KEY, JSON.stringify(doorsOpened)); } catch {}
  },

  // The furthest level that can be played: each door before it has been opened.
  furthest() {
    let index = 0;
    while (index < LEVELS.length - 1 && doorsOpened.includes(index)) index++;
    return index;
  },

  forgetEndings(from) {
    endingsFound = endingsFound.filter((i) => i < from);
    try { localStorage.setItem(ENDING_KEY, JSON.stringify(endingsFound)); } catch {}
  },

  // How many fragments of a level have been found, and how many it holds.
  fragmentCount(index) {
    const total = LEVELS[index].fragments?.spots.length ?? 0;
    return { found: Math.min(total, fragmentsFound[index]?.length ?? 0), total };
  },

  // For testing: hide them again, from one level on (those after it are locked
  // once more, so start empty too) or, with no index, in all.
  resetFragments(from = 0) {
    this.flights = [];
    for (let i = from; i < LEVELS.length; i++) {
      delete fragmentsFound[i];
      gate.forget(i);
    }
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
      const reach = [player.x - REACH_SIDE, player.y - REACH_UP, player.w + REACH_SIDE * 2, player.h + REACH_UP];
      if (!free || this.hasFragment(i) || player.dead ||
          !rectsOverlap([x - half, y - half, FRAGMENT_SIZE, FRAGMENT_SIZE], reach)) return;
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

    // A door a plate was holding up crushes whoever is under it when let go.
    // One that opened for a hero coming from behind waits for them to be clear.
    const under = playerOverlaps(door.rect);
    const pressed = this.switches[door.switchIndex].pressed;
    if (pressed) door.byPlate = true;
    else if (!door.lift || (near && !door.retreating && !under)) door.byPlate = false;
    const answers = near && !door.retreating && !(door.byPlate && under);

    let target = 0, speed = DOOR_NEAR_SPEED;
    if (pressed) {
      target = top;
      speed = DOOR_PLATE_SPEED;
    } else if (answers) {
      const closeness = Math.min(1, (DOOR_FROM - away) / (DOOR_FROM - DOOR_FULL));
      target = Math.max(door.lift, top * closeness);
    }
    if (under && !door.byPlate) target = Math.max(target, door.lift);
    const before = door.lift;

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
    if (door.lift < before && playerOverlaps([x, y, w, door.block[3]])) player.hurt();
    door.open = door.lift >= player.h; // high enough to walk under
    setSolid(door.block, true);
  },

  update() {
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
