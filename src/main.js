const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const STEP = 1 / 120; // fixed physics step, so the feel doesn't depend on frame rate

// The part of the world on screen, in game units. On a computer it is always
// 960 x 540; on a phone it grows to fill the whole screen.
const view = { width: 960, height: 540, top: 0, scale: 1, safeLeft: 0 };
const BUTTONS = 70;  // screen pixels at the bottom of a phone for the circles
const FLOOR = 450;   // this much of the level, from the top, stays above them
const MIN_VIEW = 900; // never show less of the level's width than this
const LIFT = 36;      // screen pixels the level is raised, showing more floor below

let last = performance.now();
let pending = 0;
let clock = 0; // seconds of play; it drives every animation, so a pause freezes them
let sinceFound = 0; // seconds since the level's memory was picked up
const MESSAGE_SECONDS = 5.6; // a memory's words start to fade out at 5 s
let titleTime = null; // seconds into the level's title card, or null
let fromBlack = false; // the card also fades in from black after walking out
const TITLE_SECONDS = 3.2;
const SAVE_KEY = 'orbbound-level';
const UNLOCK_KEY = 'orbbound-unlocked';
let unlocked = 0; // the furthest level that can be played

function frame(now) {
  // Cap the gap so a background tab doesn't teleport the player.
  pending += Math.min((now - last) / 1000, 0.1);
  last = now;
  if (menu.paused) pending = 0;
  while (pending >= STEP) {
    player.update(STEP);
    orb.update(STEP);
    enemies.update(STEP);
    objects.update();
    gate.update(STEP);
    debris.update(STEP);
    sound.update();
    followUp(STEP);
    pending -= STEP;
    clock += STEP;
    if (titleTime !== null && (titleTime += STEP) > TITLE_SECONDS) titleTime = null;
    if (objects.memoryFound) sinceFound += STEP;
    // Walking off the right edge leaves the level, when the player is ready.
    if (objects.exitOpen && player.x >= level.width) {
      leaveLevel();
      pending = 0;
    }
    if (level.index > 0 && player.x + player.w <= 0) {
      returnToPreviousLevel();
      pending = 0;
    }
  }
  draw();
  requestAnimationFrame(frame);
}

// Size the canvas and work out how much of the world it shows.
function fit() {
  let width = 960, height = 540, top = 0, scale = 1, safeLeft = 0;
  const touch = document.body.classList.contains('touch');
  // On a phone the picture is exactly the screen. It is measured from the window,
  // not the page layout, which some phone browsers make taller than the screen.
  const box = { width: window.innerWidth, height: window.innerHeight };
  const style = { width: touch ? box.width + 'px' : '', height: touch ? box.height + 'px' : '' };
  if (canvas.style.width !== style.width || canvas.style.height !== style.height) Object.assign(canvas.style, style);
  if (touch && box.width && box.height) {
    const edge = getComputedStyle(document.querySelector('#pad button'));
    const room = box.height - BUTTONS - (parseFloat(edge.bottom) || 0);
    const zoom = Math.max(0.2, Math.min(room / FLOOR, box.width / MIN_VIEW));
    width = box.width / zoom;
    height = box.height / zoom;
    // Spare room is mostly ceiling. The lift never cuts far into the level.
    top = Math.min(50, LIFT / zoom - Math.max(0, room / zoom - FLOOR) * 0.6);
    scale = zoom * Math.min(window.devicePixelRatio || 1, 2);
    safeLeft = (parseFloat(edge.left) || 0) / zoom;
  } else if (!touch) {
    // Draw at the size it is shown, pixel for pixel: stretching or shrinking
    // a fixed 960 by 540 picture makes it soft.
    const shown = canvas.getBoundingClientRect().width;
    if (shown) scale = (shown / width) * Math.min(window.devicePixelRatio || 1, 2);
  }
  Object.assign(view, { width, height, top, scale, safeLeft });
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
}

// Inside a tower the view follows the hero up: how far it has risen.
let rise = 0;
function followUp(dt) {
  const tower = level.climb, middle = player.x + player.w / 2;
  const inside = tower && middle > tower.left && middle < tower.right;
  let target = inside ? Math.max(0, Math.min(tower.height, 260 - player.y)) : 0;
  // A door on high ground: look up far enough to see all of it.
  if (player.x > gate.x - 420 && player.y < gate.floor) target = Math.max(target, 320 - gate.floor);
  const falling = !player.dead && player.vy > 300; // keep a falling hero in sight
  rise += (target - rise) * Math.min(1, dt * (falling ? 16 : 5));
}

function cameraX() {
  // A phone keeps the hero towards the left, to show more of what is ahead.
  const share = document.body.classList.contains('touch') ? 0.33 : 0.5;
  return Math.round(Math.max(0, Math.min(
    player.x + player.w / 2 - view.width * share,
    level.width - view.width)));
}

function draw() {
  fit();
  if (art.stale()) art.repaint();
  const camera = cameraX();

  ctx.setTransform(view.scale, 0, 0, view.scale, 0, -view.top * view.scale);
  ctx.clearRect(0, view.top, view.width, view.height);
  const time = clock;
  const up = Math.round(rise);
  art.back(ctx, camera, time, up);
  ctx.save();
  ctx.translate(-camera, up);

  art.objects(ctx, time);
  gate.draw(ctx, time);

  for (const c of level.checkpoints) {
    art.lamp(ctx, c.x, c.y, player.checkpoint === c, player.lit.get(c), time);
  }

  ctx.fillStyle = '#9a9ca6';
  ctx.font = '16px system-ui, sans-serif';
  ctx.strokeStyle = '#111a2e'; // dark edge keeps signs readable over scenery
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  for (const s of level.signs) {
    const text = t((menu.touch && s.touch) || s.text);
    ctx.strokeText(text, s.x, s.y);
    ctx.fillStyle = '#e4ddc9';
    ctx.fillText(text, s.x, s.y);
  }

  art.enemies(ctx, time);
  debris.draw(ctx);
  if (!player.dead) drawPlayer();
  drawOrb();
  gate.front(ctx, time);
  ctx.restore();
  art.frame(ctx, camera, up);
  // Signs and the aim path stay on top of the leaves and grain.
  ctx.save();
  ctx.translate(-camera, up);
  drawAim();
  ctx.restore();

  // Read out once; after that it is in Memories.
  if (objects.memoryFound && !objects.revisit && !menu.paused) {
    ctx.globalAlpha = messageFade(sinceFound);
    drawMemory(t(level.memory.text), view.top + 92, '#ffe3a3');
    ctx.globalAlpha = 1;
  }
  // What the door asks for, or why it stays shut: up where all words are read.
  if (gate.warning > 0 && !menu.paused) {
    ctx.globalAlpha = gate.warning;
    drawMemory(gate.told === 'hint'
      ? t('Aim at a hollow to give back what you remember.')
      : t('The door opens only to a whole memory. Shards still lost: {n}. Go back and find them.', { n: gate.missing() }), view.top + 92, '#bff6f6');
    ctx.globalAlpha = 1;
  }
  // Arrows at the ways out: onward at the far end, back at the start.
  // Once the way out is open its arrow stays, wherever the hero goes.
  if (objects.exitOpen) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (gate.openFor - GATE_ARROW) / 0.5));
    drawArrow(time, 1);
    ctx.globalAlpha = 1;
  }
  if (level.index > 0 && camera === 0) drawArrow(time, -1);
  drawLevelName();
}

// How solid a message is, this many seconds after it was earned: it eases in,
// stays long enough to read, and eases out.
function messageFade(age) {
  const x = Math.max(0, Math.min(1, age / 0.6, (MESSAGE_SECONDS - age) / 0.6));
  return x * x * (3 - 2 * x);
}

function leaveLevel() {
  if (level.index === LEVELS.length - 1) return menu.complete(); // no more levels yet
  startLevel(level.index + 1);
  showTitle(true);
}

// Arrive at the far end of the level before, as it was when the hero left it.
function returnToPreviousLevel() {
  startLevel(level.index - 1);
  objects.memoryFound = objects.revisit = true;
  gate.openNow();
  sinceFound = MESSAGE_SECONDS; // nothing to read out again
  const [, y, , h] = level.memory.rect;
  Object.assign(player, { x: level.width - 70, y: y + h + 8 - player.h, facing: -1 });
  for (const c of level.checkpoints) player.lit.set(c, -9); // already saved, no fanfare
  player.checkpoint = level.checkpoints.at(-1);
  showTitle(true);
}

function showTitle(black = false) {
  titleTime = 0;
  fromBlack = black;
}

// A bouncing arrow at a screen edge. side is 1 for the right, -1 for the left.
function drawArrow(time, side) {
  const inset = 62 - Math.sin(time * 4) * 8, y = 230;
  const x = side > 0 ? view.width - inset : view.safeLeft + inset;
  ctx.fillStyle = '#ffe3a3';
  ctx.strokeStyle = '#111a2e';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  [[0, -10], [24, -10], [24, -24], [52, 0], [24, 24], [24, 10], [0, 10]]
    .forEach(([dx, dy], i) => (i ? ctx.lineTo(x + side * dx, y + dy) : ctx.moveTo(x + side * dx, y + dy)));
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

// A small reminder in the corner, and the big title when a level begins.
function drawLevelName() {
  const number = t('Level {n}', { n: level.index + 1 });
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111a2e';
  ctx.lineWidth = 4;
  ctx.font = '600 16px system-ui, sans-serif';
  const left = view.safeLeft + 18, line = view.top + 56;
  ctx.strokeText(number, left, line);
  ctx.fillStyle = '#bff6f6';
  ctx.fillText(number, left, line);
  drawMedallion();
  drawFragments(line);
  if (titleTime === null || menu.paused) return; // never behind a menu

  const fade = Math.max(0, Math.min(1, titleTime / 0.7, (TITLE_SECONDS - titleTime) / 0.9));
  if (fromBlack && titleTime < 1) {
    ctx.fillStyle = `rgba(8, 10, 20, ${1 - titleTime})`;
    ctx.fillRect(0, view.top, view.width, view.height);
  }
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.6)';
  ctx.fillRect(0, 130, view.width, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fe3e8';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(number.toUpperCase(), view.width / 2, 178);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '48px Georgia, serif';
  ctx.fillText(t(level.name), view.width / 2, 238);
  ctx.restore();
  ctx.textAlign = 'left';
}

const FLIGHT_TIME = 0.9; // seconds from touching a fragment to the counter

// A picked fragment bursts, swings out and dives into the counter, trailing light.
function drawFlight(f, t, toX, toY) {
  const fromX = f.x - cameraX(), fromY = f.y + Math.round(rise);
  const bendX = fromX - 60, bendY = fromY - 130; // the swing before the dive
  const at = (u) => {
    const k = u * u * (3 - 2 * u) * u + u * (1 - u) * 0.35; // slow out, fast in
    const a = (1 - k) ** 2, b = 2 * k * (1 - k), c = k * k;
    return [a * fromX + b * bendX + c * toX, Math.max(view.top + 8, a * fromY + b * bendY + c * toY)];
  };
  const dot = (x, y, r, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (t < 0.35) { // sparks thrown out where it was taken
    const out = t / 0.35;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      dot(fromX + Math.cos(a) * 40 * out, fromY + Math.sin(a) * 40 * out, 3 * (1 - out), `rgba(255, 240, 200, ${1 - out})`);
    }
  }
  for (let i = 14; i > 0; i--) { // the trail
    const u = t - i * 0.022;
    if (u <= 0) continue;
    const [x, y] = at(u);
    dot(x + Math.sin(i * 2.6 + t * 20) * 3, y + Math.cos(i * 1.9 + t * 17) * 3, 4.5 * (1 - i / 15), `rgba(255, 210, 120, ${0.6 * (1 - i / 15)})`);
  }
  const [x, y] = at(t);
  const size = 1.7 - t; // large as it leaves, small as it arrives
  drawDrop(ctx, x, y, 11 * size, clock, 0);
}

// Top right, level with the level's number: fragments found out of those there.
// The orb slots, in the top right corner.
function drawMedallion() {
  // On a phone the sound and pause buttons lie over that corner: stop short of them.
  const box = canvas.getBoundingClientRect(), bar = document.getElementById('toolbar').getBoundingClientRect();
  let right = view.width - 18;
  if (bar.bottom > box.top && bar.left < box.right && box.width) {
    right = Math.min(right, (bar.left - box.left - 10) * (view.width / box.width));
  }
  drawOrbSlots(right, view.top + 66, clock); // level with the number and counter
}

// Under the level's number: fragments found out of those there.
function drawFragments(line) {
  const { found, total } = objects.fragmentCount(level.index);
  if (!total) return;
  // The number goes up when the fragment gets there, not when it is touched.
  const flying = objects.flights.filter((f) => clock - f.at < FLIGHT_TIME);
  // Seconds since the latest arrival.
  const landed = Math.min(...objects.flights.map((f) => clock - f.at - FLIGHT_TIME).filter((t) => t >= 0));
  const bump = landed < 0.5 ? 1 - landed / 0.5 : 0;
  // A badge with the fragment's own shape, so it is clear there is something to
  // pick up: a large number found, the total smaller beside it until all are
  // found, and then both alike.
  const k = menu.touch ? 0.85 : 0.72; // phones draw everything small
  const shown = found - flying.length;
  const complete = shown === total;
  const accent = complete ? '255, 214, 130' : '196, 160, 100';
  const big = `700 ${Math.round(22 * k)}px "Segoe UI", Roboto, system-ui, sans-serif`;
  const small = complete ? big : `600 ${Math.round(16 * k)}px "Segoe UI", Roboto, system-ui, sans-serif`;
  const number = String(shown), rest = ' / ' + total;
  ctx.save();
  ctx.font = big;
  const numberWidth = ctx.measureText(number).width;
  ctx.font = small;
  const restWidth = ctx.measureText(rest).width;
  const height = Math.round(32 * k), gem = Math.round(14 * k);
  const width = Math.round(gem + numberWidth + restWidth + 32 * k);
  const centre = Math.round(view.safeLeft + 18 + width / 2), middle = Math.round(line + 22);
  const swell = 1 + 0.35 * bump * bump; // it swells as a fragment arrives
  ctx.translate(centre, middle);
  ctx.scale(swell, swell);
  const left = -Math.round(width / 2);
  ctx.fillStyle = 'rgba(10, 13, 30, 0.92)';
  ctx.strokeStyle = `rgba(${accent}, 0.9)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(left, -height / 2, width, height, 9 * k);
  // A soft glow around the badge only: the numbers on it stay crisp.
  ctx.shadowColor = `rgba(${accent}, ${0.6 + 0.2 * Math.sin(clock * 2.4)})`;
  ctx.shadowBlur = 10 * view.scale;
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // The same living drop as out in the level, small.
  const x = left + 12 * k + gem / 2, half = gem / 2;
  drawDrop(ctx, x, 0, half * 0.95, clock, 0, { plain: true });

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const textX = Math.round(x + half + 8 * k), base = Math.round(8 * k);
  ctx.font = big;
  ctx.fillStyle = complete ? '#ffe3a3' : '#ffffff';
  ctx.fillText(number, textX, base);
  ctx.font = small;
  ctx.fillStyle = complete ? '#ffe3a3' : '#b9b4d6';
  ctx.fillText(rest, textX + numberWidth, base);
  ctx.restore();
  if (bump) {
    ctx.strokeStyle = `rgba(${accent}, ${bump})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centre, middle, (24 + 24 * (1 - bump)) * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const f of flying) drawFlight(f, (clock - f.at) / FLIGHT_TIME, centre, middle);

  const solid = messageFade(clock - objects.recalledAt);
  if (menu.paused || !(solid > 0)) return;
  ctx.globalAlpha = solid;
  drawMemory(t(level.fragments.text), view.top + 92, '#ffedc2'); // under the counter
  ctx.globalAlpha = 1;
}

// A remembered line on a dark band, broken in two or more where it is too wide.
function drawMemory(text, top, colour) {
  const size = menu.touch ? 18 : 16, line = size + 5; // phones draw everything small
  ctx.font = `italic ${size}px Georgia, serif`;
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = (lines[lines.length - 1] + ' ' + word).trim();
    if (ctx.measureText(longer).width > view.width - 120 && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  ctx.fillStyle = 'rgba(21, 23, 28, 0.8)';
  ctx.fillRect(0, top, view.width, 14 + line * lines.length);
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  lines.forEach((words, i) => ctx.fillText(words, view.width / 2, top + 6 + size + line * i));
  ctx.textAlign = 'left';
}

// The level last entered, remembered in this browser.
function savedLevel() {
  let index = 0;
  try { index = Number(localStorage.getItem(SAVE_KEY)); } catch {}
  return Number.isInteger(index) && index > 0 && index < LEVELS.length ? index : 0;
}

function drawGlow(x, y, radius) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, 'rgba(143, 227, 232, 0.35)');
  glow.addColorStop(1, 'rgba(143, 227, 232, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// This ring is the cursor while a throw is possible.
function drawAimPoint(point, colour) {
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillRect(point.x - 1, point.y - 1, 2, 2);
}

function drawPlayer() {
  const { x, y, w, h } = player;
  // Without the orb the hero has only a faint light.
  if (orb.state !== 'held') drawGlow(x + w / 2, y + h / 2, 40);

  art.hero(ctx, clock);
}

function drawOrb() {
  const held = orb.state === 'held';
  if ((held && player.dead) || orb.state === 'broken') return;
  const x = held ? player.x + player.w / 2 + player.facing * 24 * art.heroScale : orb.x;
  const y = held ? player.y + player.h - 13 * art.heroScale : orb.y;

  drawGlow(x, y, held ? 90 : config.lightRadius);
  if (orb.state === 'resting') {
    ctx.strokeStyle = 'rgba(143, 227, 232, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, config.lightRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  art.orb(ctx, x, y, held ? 6 : orb.r, clock);
  if (held && slotAim) drawDrop(ctx, x, y - 19, 7, clock, 0); // ready to be given back
}

let slotAim = null; // the door's hollow being aimed at, if any

function drawAim() {
  const aim = !menu.paused && input.aiming && orb.state === 'held' && !player.dead ? orb.preview() : null;
  slotAim = aim && aim.slot !== undefined ? aim.slot : null;
  // The ring replaces the system cursor; without a path the normal one is back.
  canvas.style.cursor = aim ? 'none' : menu.paused ? 'default' : 'crosshair';
  if (aim) {
    // Gold when it is a fragment that will fly.
    ctx.fillStyle = slotAim === null ? 'rgba(217, 251, 255, 0.7)' : 'rgba(255, 214, 130, 0.95)';
    for (const p of aim.points) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    drawAimPoint(aim.point, slotAim === null ? '#d9fbff' : '#ffd97a');
  }
}

// Start a level from its beginning.
function startLevel(index) {
  loadLevel(index);
  rise = 0;
  art.load();
  objects.load();
  gate.load();
  if (index > 0) objects.openEntrance();
  debris.pieces = [];
  debris.motes = [];
  debris.orbBurst = null;
  sinceFound = 0;
  titleTime = null;
  input.clear();
  player.reset();
  try {
    localStorage.setItem(SAVE_KEY, index);
  } catch {}
}

// For the test reset: the doors from this level on are shut again and their
// memories forgotten. A hero who is now too far is brought back.
function lockAfter(index) {
  objects.closeDoors(index);
  objects.forgetEndings(index);
  unlocked = objects.furthest();
  const back = Math.min(index, unlocked);
  if (level.index >= back) startLevel(back);
}

// Games saved before doors: a level passed stays passed only if all of its
// fragments, and those of every level before it, were found.
function adoptOldSave() {
  try {
    if (localStorage.getItem(DOOR_KEY) !== null) return;
    const passed = Math.min(LEVELS.length - 1, Math.max(Number(localStorage.getItem(UNLOCK_KEY)) || 0, savedLevel()));
    objects.closeDoors(0);
    let whole = true;
    for (let i = 0; i < passed; i++) {
      objects.keepEnding(i); // the endings already read stay in Memories
      const { found, total } = objects.fragmentCount(i);
      whole = whole && found === total;
      if (whole) objects.keepDoor(i);
    }
  } catch {}
}

adoptOldSave();
unlocked = objects.furthest();
startLevel(Math.min(savedLevel(), unlocked));
menu.refresh();
canvas.focus();
requestAnimationFrame(frame);
