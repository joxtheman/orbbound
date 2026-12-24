// All the art, drawn in code: scenery, level objects, the hero and the orb.
const art = (() => {
  const END = level.width;
  const SCENE = 1500; // the middle layer's ruins repeat this often
  const INK = '#111a2e';
  const W = 960, H = 540;
  const HERO_SCALE = 1.15; // drawn a little taller than the 24x36 collision box
  const pose = { // remembers what changed, to start short animations
    grounded: true, vy: 0, landedAt: -1,
    orbState: 'held', thrownAt: -1, caughtAt: -1, aimX: 1, aimY: -0.4,
  };
  const THROW_TIME = 0.28, CATCH_TIME = 0.2;

  // Draw once into a hidden canvas, then reuse it every frame.
  function layer(width, height, paint) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(width);
    c.height = height;
    paint(c.getContext('2d'));
    return c;
  }
  // Repeatable "random" number from 0 to 1.
  const noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

  function shape(g, points, fill, stroke, width = 2) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); }
  }
  function circle(g, x, y, r, fill, stroke, width = 2) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function glow(g, x, y, r, rgb, strength) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${rgb}, ${strength})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function rune(g, x, y, kind, color) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    if (kind === 0) { g.arc(x, y, 9, 0, Math.PI * 2); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y - 6); g.lineTo(x, y + 6); }
    if (kind === 1) { g.moveTo(x, y - 11); g.lineTo(x + 9, y); g.lineTo(x, y + 11); g.lineTo(x - 9, y); g.closePath(); }
    if (kind === 2) { g.moveTo(x - 9, y - 6); g.lineTo(x + 9, y - 6); g.lineTo(x, y + 9); g.closePath(); g.moveTo(x, y - 13); g.lineTo(x, y - 6); }
    g.stroke();
  }

  // ---------- Background, far to near ----------
  const sky = layer(W, H, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#171d36');
    grad.addColorStop(0.65, '#33566a');
    grad.addColorStop(1, '#1d3342');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    glow(g, 690, 120, 130, '190, 215, 220', 0.18);
    circle(g, 690, 120, 52, 'rgba(160, 190, 200, 0.28)');
    circle(g, 690, 120, 38, 'rgba(180, 208, 214, 0.3)');
  });

  // Distant ruins: flat, pale silhouettes.
  const far = layer(W + END * 0.2, H, (g) => {
    for (let x = -20, i = 0; x < g.canvas.width; i++) {
      const w = 55 + noise(i) * 70;
      const top = 150 + noise(i + 40) * 190;
      const points = i % 3 === 0
        ? [[x, H], [x, top + 45], [x + w / 2, top], [x + w, top + 45], [x + w, H]]
        : [[x, H], [x, top], [x + w * 0.35, top], [x + w * 0.4, top - 22], [x + w * 0.7, top - 6], [x + w, top - 6], [x + w, H]];
      shape(g, points, '#3d6072');
      if (i % 2 === 0) {
        g.fillStyle = '#31505f';
        g.beginPath();
        g.arc(x + w / 2, top + 75, 11, Math.PI, 0);
        g.rect(x + w / 2 - 11, top + 74, 22, 45);
        g.fill();
      }
      x += w + 25 + noise(i + 7) * 80;
    }
  });

  // Middle distance: pillars and the great arch.
  const mid = layer(W + END * 0.45, H, (g) => {
    const stone = '#2c4a5e', line = '#1f3449', mark = '#6f9aa6';
    const pillar = (x, top, w) => {
      shape(g, [[x, H], [x + 4, top], [x + w - 4, top], [x + w, H]], stone, line);
      shape(g, [[x - 8, top], [x - 6, top - 22], [x + w + 6, top - 24], [x + w + 8, top]], stone, line);
    };
    for (let offset = 0; offset < g.canvas.width; offset += SCENE) {
    g.save();
    g.translate(offset, 0);
    pillar(120, 190, 54);
    pillar(330, 290, 40);
    pillar(1120, 240, 62);
    pillar(1420, 180, 48);
    // Arch
    const cx = 760, cy = 220;
    pillar(cx - 150, cy, 62);
    pillar(cx + 90, cy, 62);
    g.beginPath();
    g.arc(cx, cy - 22, 152, Math.PI, 0);
    g.arc(cx, cy - 22, 90, 0, Math.PI, true);
    g.closePath();
    g.fillStyle = stone; g.fill();
    g.strokeStyle = line; g.lineWidth = 2; g.stroke();
    for (let a = 1; a < 7; a++) {
      const t = Math.PI + (a * Math.PI) / 7;
      g.beginPath();
      g.moveTo(cx + Math.cos(t) * 90, cy - 22 + Math.sin(t) * 90);
      g.lineTo(cx + Math.cos(t) * 152, cy - 22 + Math.sin(t) * 152);
      g.stroke();
    }
    [[cx - 119, 262, 0], [cx - 119, 320, 1], [cx - 119, 380, 2], [cx + 121, 262, 1], [cx + 121, 325, 2], [cx, 78, 2]]
      .forEach(([x, y, k]) => rune(g, x, y, k, mark));
    g.restore();
    }
  });

  // Lanterns hang on the middle layer and repeat with it.
  const lanterns = [];
  for (let offset = 0; offset < W + END * 0.45; offset += SCENE) {
    for (const [x, y] of [[190, 150], [640, 235], [880, 232], [1190, 200]]) lanterns.push([x + offset, y]);
  }

  // ---------- Ground: matches the collision rectangles exactly ----------
  const roomSolids = level.solids.filter(([x, , w]) => x >= 0 && x + w <= END);

  // Parts of a rectangle's top with nothing standing on them.
  function openTop([x, y, w]) {
    let spans = [[x, x + w]];
    for (const [ox, oy, ow, oh] of roomSolids) {
      if (!(oy < y && oy + oh >= y)) continue;
      spans = spans.flatMap(([a, b]) => [[a, Math.min(b, ox)], [Math.max(a, ox + ow), b]].filter(([p, q]) => q > p));
    }
    return spans;
  }

  const ground = layer(END, H, (g) => {
    for (const [x, y, w, h] of roomSolids) {
      const grad = g.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, '#4b6d8a');
      grad.addColorStop(1, '#2a405c');
      g.fillStyle = grad;
      g.fillRect(x, y, w, h);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      // Cracks between stone blocks
      g.lineWidth = 2;
      for (let bx = x + 50, i = x; bx < x + w - 20; bx += 70 + noise(i) * 50, i++) {
        const mid = y + h * (0.4 + noise(i + 3) * 0.2);
        g.beginPath();
        g.moveTo(bx, y + 12);
        g.lineTo(bx + 8 * noise(i + 1), mid);
        g.lineTo(bx - 40, mid + 6 * noise(i + 2));
        g.moveTo(bx + 8 * noise(i + 1), mid);
        g.lineTo(bx + 4, y + h);
        g.stroke();
      }
      if (w > 150 && h > 70) rune(g, x + w * 0.4, y + 58, (x / 10) % 3 | 0, '#557389');
    }
    // Moss on every open top, with drips
    for (const rect of roomSolids) {
      const y = rect[1];
      for (const [a, b] of openTop(rect)) {
        g.beginPath();
        g.moveTo(a, y);
        g.lineTo(b, y);
        g.lineTo(b, y + 9);
        for (let x = b, i = 0; x > a; i++) {
          const step = Math.min(x - a, 22 + noise(x) * 26);
          const drop = i % 2 ? 9 + noise(x + 5) * 14 : 6;
          g.quadraticCurveTo(x - step / 2, y + drop + 6, x - step, y + 9);
          x -= step;
        }
        g.closePath();
        g.fillStyle = '#5c9a74'; g.fill();
        g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = '#d3f7b8';
        g.fillRect(a + 1, y, b - a - 2, 3);
        g.strokeStyle = '#8fbf8f'; g.lineWidth = 2;
        for (let x = a + 14; x < b - 20; x += 45 + noise(x) * 55) {
          g.beginPath();
          g.moveTo(x, y + 4); g.lineTo(x + 16, y + 3);
          g.moveTo(x + 4, y); g.lineTo(x + 1, y - 7);
          g.moveTo(x + 7, y); g.lineTo(x + 11, y - 6);
          g.stroke();
        }
      }
    }
  });

  // ---------- Dark leaves framing the view ----------
  function leaf(g, x, y, angle, length) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(length / 2, -length * 0.3, length, 0);
    g.quadraticCurveTo(length / 2, length * 0.3, 0, 0);
    g.fill();
    g.restore();
  }
  const front = layer(W + END * 1.15, H, (g) => {
    g.fillStyle = g.strokeStyle = '#0f1528';
    for (let x = 0, i = 0; x < g.canvas.width; x += 430, i++) {
      for (let n = 0; n < 9; n++) { // bush, kept low so it never hides the hero
        leaf(g, x + noise(i * 9 + n) * 90, H + 8, -Math.PI / 2 + (noise(n + i) - 0.5) * 2.2, 28 + noise(n * 3 + i) * 32);
      }
      const vx = x + 230, len = 80 + noise(i + 2) * 60; // hanging vine
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(vx, 0);
      g.quadraticCurveTo(vx + 18, len / 2, vx, len);
      g.stroke();
      for (let n = 1; n <= 4; n++) leaf(g, vx + 6, (len * n) / 4, n % 2 ? 0.5 : 2.6, 30);
    }
    g.beginPath(); // ragged cave ceiling
    g.moveTo(0, 0);
    for (let x = 0; x <= g.canvas.width; x += 60) g.lineTo(x, 8 + noise(x) * 30);
    g.lineTo(g.canvas.width, 0);
    g.fill();
  });

  // Film grain, as in the concept.
  const grain = layer(W, H, (g) => {
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.09)';
      g.fillRect(noise(i) * W, noise(i + 0.5) * H, 1.5, 1.5);
    }
  });

  const body = layer(200, 200, () => {});    // the hero is drawn here first
  const outline = layer(200, 200, () => {}); // and its silhouette here

  return {
    heroScale: HERO_SCALE,

    back(ctx, camera, time) {
      ctx.drawImage(sky, 0, 0);
      ctx.drawImage(far, -camera * 0.2, 0);
      ctx.drawImage(mid, -camera * 0.45, 0);
      for (const [x, y] of lanterns) {
        const sx = x - camera * 0.45;
        if (sx < -50 || sx > W + 50) continue;
        glow(ctx, sx, y, 46, '255, 180, 90', 0.32 + Math.sin(time * 5 + x) * 0.04);
        ctx.fillStyle = INK;
        ctx.fillRect(sx - 1, y - 34, 2, 24);
        shape(ctx, [[sx - 8, y - 9], [sx + 8, y - 9], [sx + 6, y + 12], [sx - 6, y + 12]], '#f0a45a', INK);
        shape(ctx, [[sx - 11, y - 9], [sx, y - 17], [sx + 11, y - 9]], INK);
      }
      ctx.fillStyle = 'rgba(13, 18, 38, 0.38)'; // haze pushes the scenery back
      ctx.fillRect(0, 0, W, H);
      const depth = ctx.createLinearGradient(0, 415, 0, H);
      depth.addColorStop(0, 'rgba(4, 6, 14, 0)');
      depth.addColorStop(1, 'rgba(4, 6, 14, 0.92)');
      ctx.fillStyle = depth;
      ctx.fillRect(0, 415, W, H - 415);
      ctx.drawImage(ground, -camera, 0);
    },

    frame(ctx, camera) {
      ctx.drawImage(front, -camera * 1.15, 0);
      ctx.drawImage(grain, 0, 0);
    },

    // Everything in the level that can change.
    objects(ctx, time) {
      // Spikes: iron thorns with hot tips, so they read as danger.
      for (const [x, y, w, h] of level.hazards) {
        glow(ctx, x + w / 2, y + h / 2, w, '255, 80, 60', 0.6 + 0.2 * Math.sin(time * 5));
        for (let left = x; left < x + w; left += 12) {
          shape(ctx, [[left, y + h], [left + 6, y - 3], [left + 12, y + h]], '#e0525a', '#ffe0d0', 1.5);
          shape(ctx, [[left + 4, y + 3], [left + 6, y - 3], [left + 8, y + 3]], '#fff0e0');
        }
      }

      // Hidden platforms: moonlit stone when lit, a faint glint when not.
      for (const p of objects.hidden) {
        const [x, y, w, h] = p.rect;
        if (p.lit) {
          glow(ctx, x + w / 2, y + h / 2, w * 0.7, '143, 227, 232', 0.3);
          shape(ctx, [[x, y], [x + w, y], [x + w - 8, y + h], [x + 8, y + h]], '#4f8f9c', INK);
          ctx.fillStyle = '#bff6f6';
          ctx.fillRect(x + 2, y + 1, w - 4, 3);
        } else {
          const shine = 0.18 + 0.12 * Math.sin(time * 2 + x);
          circle(ctx, x + 2, y + 2, 1.8, `rgba(191, 246, 246, ${shine})`);
          circle(ctx, x + w - 2, y + 2, 1.8, `rgba(191, 246, 246, ${shine})`);
        }
      }

      for (const door of objects.doors) {
        const s = objects.switches[door.switchIndex];
        const [x, y, w, h] = door.rect;
        const [sx, sy, sw, sh] = s.rect;

        // A carved groove shows which plate works which door.
        ctx.fillStyle = INK;
        ctx.fillRect(sx + sw, sy + sh + 14, x - sx - sw + w / 2, 6);
        ctx.fillStyle = s.pressed ? '#8fe3e8' : '#6b5a46';
        ctx.fillRect(sx + sw, sy + sh + 16, x - sx - sw + w / 2, 2);

        if (door.open) { // only a faint outline is left
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = 'rgba(143, 227, 232, 0.6)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, w, h);
          ctx.setLineDash([]);
        } else {
          shape(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], '#7d6248', INK, 3);
          ctx.fillStyle = '#c79a5b';
          ctx.fillRect(x, y + 14, w, 5);
          ctx.fillRect(x, y + h - 19, w, 5);
          rune(ctx, x + w / 2, y + h / 2, 1, '#ffe3a3');
        }
      }

      for (const s of objects.switches) {
        const [x, y, w, h] = s.rect;
        if (s.pressed) glow(ctx, x + w / 2, y + h, w * 0.8, '143, 227, 232', 0.45);
        const top = s.pressed ? y + h - 3 : y;
        shape(ctx, [[x + 5, top], [x + w - 5, top], [x + w, y + h], [x, y + h]],
              s.pressed ? '#8fe3e8' : '#c79a5b', INK);
      }

      if (!objects.memoryFound) { // a golden shard waiting on the last ledge
        const [x, y, w, h] = level.memory.rect;
        const cy = y + h / 2 + Math.sin(time * 2.5) * 3;
        glow(ctx, x + w / 2, cy, 36, '255, 227, 163', 0.55);
        shape(ctx, [[x + w / 2, cy - h / 2], [x + w, cy], [x + w / 2, cy + h / 2], [x, cy]], '#ffe3a3', '#c79a5b');
      }
    },

    // A checkpoint in this style: a post with a lamp that lights up when reached.
    lamp(ctx, x, y, active) {
      if (active) glow(ctx, x + 2, y - 34, 34, '143, 227, 232', 0.5);
      ctx.fillStyle = INK;
      ctx.fillRect(x, y - 28, 4, 28);
      circle(ctx, x + 2, y - 33, 6, active ? '#d9fbff' : '#4a5d70', INK);
    },

    // The hero, feet on the bottom of the collision box. Poses: idle, run,
    // jump (rising), fall and a short squash on landing.
    paintHero(ctx, time) {
      const { x, y, w, h, facing, vx, vy, grounded } = player;
      if (grounded && !pose.grounded && pose.vy > 250) pose.landedAt = time;
      pose.grounded = grounded;
      pose.vy = vy;
      if (pose.orbState === 'held' && orb.state !== 'held') {
        const speed = Math.hypot(orb.vx, orb.vy) || 1;
        pose.thrownAt = time;
        pose.aimX = orb.vx / speed;
        pose.aimY = orb.vy / speed;
      }
      if (pose.orbState === 'returning' && orb.state === 'held') pose.caughtAt = time;
      pose.orbState = orb.state;

      const clamp = (v) => Math.max(0, Math.min(1, v));
      const run = clamp(Math.abs(vx) / config.runSpeed);
      const rise = grounded ? 0 : clamp(-vy / 450);
      const fall = grounded ? 0 : clamp(vy / 500);
      const land = grounded ? clamp(1 - (time - pose.landedAt) / 0.16) : 0;
      const stride = grounded ? Math.sin(time * 13) * run : 0;
      const breathe = grounded ? Math.sin(time * 2.5) * 0.015 * (1 - run) : 0;
      const bob = Math.abs(stride) * 1.5;
      const wave = Math.sin(time * (3.5 + run * 7 + fall * 12)) * (1.5 + run * 2 + fall * 3);
      const mix = (a, b, t) => a + (b - a) * t;

      ctx.save();
      ctx.translate(x + w / 2, y + h);
      // Progress from 0 to 1 while throwing or catching, otherwise 1.
      const thrown = clamp((time - pose.thrownAt) / THROW_TIME);
      const caught = clamp((time - pose.caughtAt) / CATCH_TIME);
      const lunge = Math.sin(Math.PI * thrown);  // lean into the throw
      const recoil = Math.sin(Math.PI * caught);  // rock back on the catch
      ctx.rotate(facing * (0.24 * lunge - 0.18 * recoil));
      ctx.scale(
        facing * HERO_SCALE * (1 - 0.1 * rise - 0.05 * fall + 0.2 * land),
        HERO_SCALE * (1 + 0.13 * rise + 0.06 * fall - 0.2 * land + breathe));
      ctx.lineJoin = ctx.lineCap = 'round';

      // Long cape: the tip hangs when idle, streams back when running,
      // trails below on the way up and billows overhead on the way down.
      let tipX = mix(-20, -38, run), tipY = mix(-1, -13, run);
      tipX = mix(mix(tipX, -20, rise), -27, fall);
      tipY = mix(mix(tipY, 8, rise), -46, fall);
      tipY += wave;
      ctx.beginPath();
      ctx.moveTo(-2, -26);
      ctx.quadraticCurveTo(tipX * 0.75, mix(-23, -34, fall) + wave * 0.5, tipX, tipY);
      ctx.lineTo(tipX * 0.72, tipY * 0.6 - 4);                 // notch in the hem
      ctx.lineTo(tipX * 0.78, mix(tipY * 0.5 + 3, tipY * 0.5 - 2, fall));
      ctx.quadraticCurveTo(tipX * 0.35, -4 + wave * 0.4, 5, -10);
      ctx.closePath();
      ctx.fillStyle = '#b65530'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#8c3d24'; ctx.lineWidth = 1.5; // fold
      ctx.beginPath();
      ctx.moveTo(-4, -21);
      ctx.quadraticCurveTo(tipX * 0.5, mix(-16, -27, fall), tipX * 0.82, tipY * 0.85 - 2);
      ctx.stroke();

      // Legs: stride when running, knees tucked going up, dangling going down.
      const leg = (hipX, footX, footY) => {
        ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(hipX, -8);
        ctx.lineTo(footX, footY);
        ctx.lineTo(footX + 2.5, footY);
        ctx.stroke();
      };
      leg(-4, -4 + stride * 7 - 4 * rise - 2 * fall, -1 - Math.max(0, stride) * 3 - 1 * rise);
      leg(4, 4 - stride * 7 + 3 * rise + 2 * fall, -1 - Math.max(0, -stride) * 3 - 6 * rise - 1 * fall);

      ctx.translate(0, -bob);
      // Tunic with trim along the hem
      ctx.lineWidth = 2;
      shape(ctx, [[-7, -25], [7, -25], [10 + 2 * fall, -6 - 2 * fall], [-10 - 2 * fall, -6 - 2 * fall]], '#34406a', INK);
      for (let i = -6; i <= 6; i += 6) shape(ctx, [[i, -12], [i + 2, -10], [i, -8], [i - 2, -10]], '#e8b86a');

      // Hood: its point droops going up and lifts while falling.
      const pointY = -40 + 7 * rise - 13 * fall + wave * 0.3;
      ctx.beginPath();
      ctx.moveTo(-8, -24);
      ctx.quadraticCurveTo(-15, -30, -13, -37);
      ctx.quadraticCurveTo(-18, -40, -25 - run * 3, pointY);
      ctx.quadraticCurveTo(-14, -43, -11, -46);
      ctx.bezierCurveTo(-4, -57, 16, -54, 15, -37);
      ctx.bezierCurveTo(15, -24, 2, -21, -8, -24);
      ctx.closePath();
      ctx.fillStyle = '#d5703c'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();

      // Dark face with glowing eyes
      ctx.beginPath();
      ctx.ellipse(5.5, -36, 8.5, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#0a0f1f'; ctx.fill();
      ctx.strokeStyle = '#e8b86a'; ctx.lineWidth = 1.2; ctx.stroke(); // hood trim
      const blink = time % 3.5 < 0.12 ? 0.4 : 1;
      const eyeY = -36 - 1.5 * rise + 1.5 * fall;
      const open = blink * (1 + 0.35 * fall - 0.3 * land); // wide falling, squint landing
      for (const ex of [4.5, 10]) {
        glow(ctx, ex, eyeY, 6, '150, 240, 255', 0.55);
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 1.7, 2.6 * open, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e6fdff'; ctx.fill();
      }

      // Arm: holds the orb, or swings free once it is thrown.
      const held = orb.state === 'held';
      let handX = held ? 16 : 8 + stride * 5 - 14 * rise + 4 * fall;
      let handY = held ? -12 : -13 - 4 * rise - 17 * fall;
      if (!held && thrown < 1) {
        // Follow-through: the arm sweeps down past the direction of the throw.
        const angle = Math.atan2(pose.aimY, pose.aimX * facing) - 0.7 + 1.5 * (1 - (1 - thrown) ** 3);
        handX = 1 + Math.cos(angle) * 19;
        handY = -21 + Math.sin(angle) * 19;
        ctx.strokeStyle = `rgba(217, 251, 255, ${0.7 * (1 - thrown)})`; // swipe trail
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(1, -21, 21, angle - 1.1 * (1 - thrown), angle);
        ctx.stroke();
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(1, -21); ctx.lineTo(handX - 2, handY - 1); ctx.stroke();
      ctx.strokeStyle = '#424f80'; ctx.lineWidth = 3.5;
      ctx.stroke();
      circle(ctx, handX, handY, 3.2, '#1a2138', INK, 1.5);
      if (held && caught < 1) { // ring of light as the orb lands in the hand
        circle(ctx, handX + 6, handY, 6 + 14 * caught, null, `rgba(217, 251, 255, ${1 - caught})`, 2);
      }
      ctx.restore();
    },

    hero(ctx, time) {
      const feetX = player.x + player.w / 2, feetY = player.y + player.h;
      const g = body.getContext('2d');
      g.clearRect(0, 0, body.width, body.height);
      g.save();
      g.translate(100 - feetX, 140 - feetY);
      this.paintHero(g, time);
      g.restore();

      const o = outline.getContext('2d');
      o.clearRect(0, 0, outline.width, outline.height);
      o.drawImage(body, 0, 0);
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#f4ecd8';
      o.fillRect(0, 0, outline.width, outline.height);
      o.globalCompositeOperation = 'source-over';

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.drawImage(outline, feetX - 100 + Math.cos(a) * 1.6, feetY - 140 + Math.sin(a) * 1.6);
      }
      ctx.drawImage(body, feetX - 100, feetY - 140);
    },

    orb(ctx, x, y, r, time) {
      circle(ctx, x, y, r, '#bff6f6', '#5fc4c8');
      circle(ctx, x - r * 0.2, y - r * 0.2, r * 0.6, '#f2ffff');
      for (let i = 0; i < 5; i++) { // drifting motes
        const a = time * (0.5 + i * 0.13) + i * 2;
        const d = r + 10 + Math.sin(time * 1.7 + i) * 6;
        circle(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, 1.5, 'rgba(217, 251, 255, 0.8)');
      }
    },
  };
})();
