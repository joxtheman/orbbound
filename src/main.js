const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debug = document.getElementById('debug');
const STEP = 1 / 120; // fixed physics step, so the feel doesn't depend on frame rate

let last = performance.now();
let pending = 0;

function frame(now) {
  // Cap the gap so a background tab doesn't teleport the player.
  pending += Math.min((now - last) / 1000, 0.1);
  last = now;
  if (menu.paused) pending = 0;
  while (pending >= STEP) {
    player.update(STEP);
    orb.update(STEP);
    objects.update();
    debris.update(STEP);
    sound.update();
    pending -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}

function cameraX() {
  return Math.round(Math.max(0, Math.min(
    player.x + player.w / 2 - canvas.width / 2,
    level.width - canvas.width)));
}

function draw() {
  const camera = cameraX();

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const time = performance.now() / 1000;
  art.back(ctx, camera, time);
  ctx.save();
  ctx.translate(-camera, 0);

  art.objects(ctx, time);

  for (const c of level.checkpoints) {
    art.lamp(ctx, c.x, c.y, player.checkpoint === c);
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

  if (objects.memoryFound) {
    ctx.fillStyle = 'rgba(21, 23, 28, 0.85)';
    ctx.fillRect(0, 60, canvas.width, 80);
    ctx.fillStyle = '#ffe3a3';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(level.memory.text, canvas.width / 2, 108);
    ctx.textAlign = 'left';
  }

  debug.textContent =
    `grounded: ${player.grounded}\n` +
    `coyote:   ${player.coyote.toFixed(2)}\n` +
    `buffer:   ${player.buffer.toFixed(2)}\n` +
    `orb:      ${orb.state}`;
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

  art.hero(ctx, performance.now() / 1000);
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
  art.orb(ctx, x, y, held ? 6 : orb.r, performance.now() / 1000);
}

function drawAim() {
  const aim = input.aiming && orb.state === 'held' && !player.dead ? orb.preview() : null;
  // The ring replaces the system cursor; without a path the normal one is back.
  canvas.style.cursor = aim ? 'none' : 'crosshair';
  if (aim) {
    ctx.fillStyle = 'rgba(217, 251, 255, 0.7)';
    for (const p of aim.points) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    drawAimPoint(aim.point);
  }
}

player.respawn();
canvas.focus();
requestAnimationFrame(frame);
