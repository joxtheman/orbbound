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
let titleTime = null; // seconds into the level's title card, or null
let fromBlack = false; // the card also fades in from black after walking out
const TITLE_SECONDS = 3.2;
const SAVE_KEY = 'orbbound-level';
const UNLOCK_KEY = 'orbbound-unlocked';
let unlocked = 0; // the furthest level ever entered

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
    debris.update(STEP);
    sound.update();
    pending -= STEP;
    clock += STEP;
    if (titleTime !== null && (titleTime += STEP) > TITLE_SECONDS) titleTime = null;
    if (objects.memoryFound) sinceFound += STEP;
    // Walking off the right edge leaves the level, when the player is ready.
    if (objects.memoryFound && player.x >= level.width) {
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
  }
  Object.assign(view, { width, height, top, scale, safeLeft });
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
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
  const camera = cameraX();

  ctx.setTransform(view.scale, 0, 0, view.scale, 0, -view.top * view.scale);
  ctx.clearRect(0, view.top, view.width, view.height);
  const time = clock;
  art.back(ctx, camera, time);
  ctx.save();
  ctx.translate(-camera, 0);

  art.objects(ctx, time);

  for (const c of level.checkpoints) {
    art.lamp(ctx, c.x, c.y, player.checkpoint === c, player.lit.get(c), time);
  }

  ctx.fillStyle = '#9a9ca6';
  ctx.font = '16px system-ui, sans-serif';
  ctx.strokeStyle = '#111a2e'; // dark edge keeps signs readable over scenery
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  for (const s of level.signs) {
    const text = (menu.touch && s.touch) || s.text;
    ctx.strokeText(text, s.x, s.y);
    ctx.fillStyle = '#e4ddc9';
    ctx.fillText(text, s.x, s.y);
  }

  art.enemies(ctx, time);
  debris.draw(ctx);
  if (!player.dead) drawPlayer();
  drawOrb();
  ctx.restore();
  art.frame(ctx, camera);
  // Signs and the aim path stay on top of the leaves and grain.
  ctx.save();
  ctx.translate(-camera, 0);
  drawAim();
  ctx.restore();

  if (objects.memoryFound && !objects.revisit && !menu.paused) { // not read out a second time
    ctx.fillStyle = 'rgba(21, 23, 28, 0.85)';
    ctx.fillRect(0, 60, view.width, 80);
    ctx.fillStyle = '#ffe3a3';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(level.memory.text, view.width / 2, 108);
    ctx.textAlign = 'left';
  }
  // Arrows at the ways out: onward at the far end, back at the start.
  if (objects.memoryFound && sinceFound > 1 && camera >= Math.floor(level.width - view.width)) drawArrow(time, 1);
  if (level.index > 0 && camera === 0) drawArrow(time, -1);
  drawLevelName();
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
  objects.openExit();
  sinceFound = 2;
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
  const number = 'Level ' + (level.index + 1);
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111a2e';
  ctx.lineWidth = 4;
  ctx.font = '600 16px system-ui, sans-serif';
  const left = view.safeLeft + 18, line = view.top + 56;
  ctx.strokeText(number, left, line);
  ctx.fillStyle = '#bff6f6';
  ctx.fillText(number, left, line);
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
  ctx.fillText(level.name, view.width / 2, 238);
  ctx.restore();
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
function drawAimPoint(point) {
  ctx.strokeStyle = ctx.fillStyle = '#d9fbff';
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
  if (held && player.dead) return;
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
}

function drawAim() {
  const aim = !menu.paused && input.aiming && orb.state === 'held' && !player.dead ? orb.preview() : null;
  // The ring replaces the system cursor; without a path the normal one is back.
  canvas.style.cursor = aim ? 'none' : menu.paused ? 'default' : 'crosshair';
  if (aim) {
    ctx.fillStyle = 'rgba(217, 251, 255, 0.7)';
    for (const p of aim.points) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    drawAimPoint(aim.point);
  }
}

// Start a level from its beginning.
function startLevel(index) {
  loadLevel(index);
  art.load();
  objects.load();
  if (index > 0) objects.openEntrance();
  debris.pieces = [];
  debris.motes = [];
  sinceFound = 0;
  titleTime = null;
  input.clear();
  player.reset();
  unlocked = Math.max(unlocked, index);
  try {
    localStorage.setItem(SAVE_KEY, index);
    localStorage.setItem(UNLOCK_KEY, unlocked);
  } catch {}
}

try { unlocked = Math.min(Number(localStorage.getItem(UNLOCK_KEY)) || 0, LEVELS.length - 1); } catch {}
unlocked = Math.max(unlocked, savedLevel());
startLevel(savedLevel());
menu.refresh();
canvas.focus();
requestAnimationFrame(frame);
