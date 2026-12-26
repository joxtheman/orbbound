// All the art, drawn in code: scenery, level objects, the hero and the orb.
const art = (() => {
  let END;
  let sky, far, mid, ground, front, bushes, roof; // painted by load()
  let headroom = 0; // stonework painted above the level, for a tower
  let skyColors;
  const WIDE = 1800; // scenery is painted wide enough for the longest phone
  const DEEP = 500;  // and this far past the top and bottom of the level
  const lanterns = [];
  const SCENE = 1500; // the middle layer's ruins repeat this often
  const INK = '#111a2e';
  const W = 960, H = 540;
  const HERO_SCALE = 1.15; // drawn a little taller than the 24x36 collision box
  const pose = { // remembers what changed, to start short animations
    grounded: true, vy: 0, landedAt: -1,
    orbState: 'held', thrownAt: -1, caughtAt: -1, aimX: 1, aimY: -0.4,
  };
  const THROW_TIME = 0.28, CATCH_TIME = 0.2;

  // Pictures painted ahead of time must be as fine as the screen, or they look
  // soft when the game is shown larger than 960 by 540. Phones keep the smaller
  // ones, to spare their memory.
  let res = 1;
  const wanted = () => (document.body.classList.contains('touch') ? 1
    : Math.max(1, Math.min(view.scale, 1.6)));
  let paintedSolids = []; // the level's stone as it was before anything moved

  // Draw once into a hidden canvas, then reuse it every frame. w and h are its
  // size in game units; the canvas itself has `fine` pixels to each of those.
  function layer(width, height, paint, fine = res) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(width * fine);
    c.height = Math.ceil(height * fine);
    c.w = c.width / fine;
    c.h = c.height / fine;
    const g = c.getContext('2d');
    g.scale(fine, fine);
    paint(g);
    return c;
  }
  const put = (g, c, x, y) => g.drawImage(c, x, y, c.w, c.h);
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

  // A plate that wakes a wind: a slotted pale-blue grate. Held down it warms to
  // the wind's colour and breathes. Nothing labels it; the player finds out.
  function windPlate(g, s, time) {
    const [x, y, w, h] = s.rect;
    const cx = x + w / 2, on = s.pressed, top = on ? y + h - 3 : y;
    const color = on ? '#ffd2bd' : '#8fb4d6';
    if (on) glow(g, cx, y + h, w * 0.8, '255, 210, 189', 0.45);
    shape(g, [[x, top], [x + w, top], [x + w - 4, y + h], [x + 4, y + h]], color, INK);
    g.fillStyle = INK;
    for (let left = x + 9; left < x + w - 9; left += 9) g.fillRect(left, top + 1, 3, y + h - top - 2);
    if (on) {
      g.fillStyle = 'rgba(255, 240, 230, 0.8)';
      for (let i = 0; i < 4; i++) {
        const rise = (time * 34 + i * 11) % 26;
        g.fillRect(x + 8 + i * 14 + Math.sin(time * 3 + i) * 2, top - 6 - rise, 2, 6);
      }
    }
  }

  // Something that isn't there yet: its outline breathes and sheds rising motes,
  // so it can't be taken for part of the scenery.
  function unseen(g, x, y, w, h, rgb, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + x);
    glow(g, x + w / 2, y + h / 2, Math.min(70, w * 0.7), rgb, 0.02 + 0.04 * pulse);
    g.save();
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - 8, y + h); g.lineTo(x + 8, y + h);
    g.closePath();
    g.fillStyle = `rgba(${rgb}, ${0.01 + 0.03 * pulse})`;
    g.fill();
    g.strokeStyle = `rgba(${rgb}, ${0.12 + 0.16 * pulse})`;
    g.lineWidth = 2;
    g.setLineDash([7, 6]);
    g.lineDashOffset = -time * 14; // the dashes creep round it
    g.stroke();
    g.restore();
    for (let i = 0, n = Math.max(3, Math.round(w / 40)); i < n; i++) {
      const age = (time * 0.5 + i * 0.37) % 1; // rise and fade
      circle(g, x + ((i + 0.5) / n) * w + Math.sin(time * 2 + i * 4) * 5, y - age * 30, 2.2 - age,
             `rgba(${rgb}, ${0.28 * (1 - age)})`);
    }
  }

  // Uneven stones, cracks and chips, so big walls don't look flat. Each wall is
  // seeded by where it stands: the same every visit, never alike side by side.
  function weather(g, x, y, w, h) {
    let seed = (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(w | 0, 83492791)) >>> 0;
    const random = () => { // small seeded generator
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    g.save();
    g.beginPath();
    g.rect(x + 3, y + 26, w - 6, h - 26); // stay clear of the moss and the edges
    g.clip();
    g.lineCap = g.lineJoin = 'round';
    for (let row = y + 30; row < y + h; row += 68) {
      for (let col = x - random() * 60; col < x + w; col += 75 + random() * 60) {
        const px = col + random() * 60, py = row + random() * 50, pick = random();
        if (pick < 0.3) { // a stone set in the wall
          const rx = 8 + random() * 18, ry = rx * (0.45 + random() * 0.35);
          const points = [];
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + random() * 0.5, r = 0.7 + random() * 0.45;
            points.push([px + Math.cos(a) * rx * r, py + Math.sin(a) * ry * r]);
          }
          shape(g, points, random() < 0.5 ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.13)', 'rgba(17, 26, 46, 0.6)', 2);
        } else if (pick < 0.6) { // a jagged crack, sometimes forked
          let cx = px, cy = py;
          const lean = random() * Math.PI * 2;
          g.strokeStyle = 'rgba(17, 26, 46, 0.7)';
          g.lineWidth = 1 + random() * 1.3;
          g.beginPath();
          g.moveTo(cx, cy);
          for (let i = 0, parts = 2 + Math.floor(random() * 3); i < parts; i++) {
            const a = lean + (random() - 0.5) * 1.6, len = 7 + random() * 15;
            cx += Math.cos(a) * len;
            cy += Math.sin(a) * len;
            g.lineTo(cx, cy);
            if (i === 1 && random() < 0.5) {
              g.lineTo(cx + Math.cos(a + 1.2) * len, cy + Math.sin(a + 1.2) * len);
              g.moveTo(cx, cy);
            }
          }
          g.stroke();
        } else if (pick < 0.75) { // a few chips
          for (let i = 0, n = 2 + Math.floor(random() * 4); i < n; i++) {
            circle(g, px + random() * 30 - 15, py + random() * 20 - 10, 1 + random() * 2.2, 'rgba(17, 26, 46, 0.45)');
          }
        }
      }
    }
    g.restore();
  }

  // Paint the scenery for the current level. Its theme may change the colours.
  function load(solids = level.solids) {
    res = wanted();
    paintedSolids = [...solids];
    body = layer(200, 200, () => {});
    outline = layer(200, 200, () => {});
    END = level.width;
    const t = {
      sky: ['#171d36', '#33566a', '#1d3342'], far: '#3d6072', window: '#31505f',
      stone: '#2c4a5e', line: '#1f3449', mark: '#6f9aa6',
      ground: ['#4b6d8a', '#2a405c'], moss: '#5c9a74', mossTop: '#d3f7b8',
      ...level.theme,
    };

  // ---------- Background, far to near ----------
  skyColors = t.sky;
  sky = layer(W, H, (g) => { // just the moon; the sky itself is filled each frame
    glow(g, 690, 120, 130, '190, 215, 220', 0.18);
    circle(g, 690, 120, 52, 'rgba(160, 190, 200, 0.28)');
    circle(g, 690, 120, 38, 'rgba(180, 208, 214, 0.3)');
  });

  // Distant ruins: flat, pale silhouettes.
  far = layer(WIDE + END * 0.2, H, (g) => {
    for (let x = -20, i = 0; x < (g.canvas.width / res); i++) {
      const w = 55 + noise(i) * 70;
      const top = 150 + noise(i + 40) * 190;
      const points = i % 3 === 0
        ? [[x, H], [x, top + 45], [x + w / 2, top], [x + w, top + 45], [x + w, H]]
        : [[x, H], [x, top], [x + w * 0.35, top], [x + w * 0.4, top - 22], [x + w * 0.7, top - 6], [x + w, top - 6], [x + w, H]];
      shape(g, points, t.far);
      if (i % 2 === 0) {
        g.fillStyle = t.window;
        g.beginPath();
        g.arc(x + w / 2, top + 75, 11, Math.PI, 0);
        g.rect(x + w / 2 - 11, top + 74, 22, 45);
        g.fill();
      }
      x += w + 25 + noise(i + 7) * 80;
    }
  });

  // Middle distance: pillars and the great arch.
  mid = layer(WIDE + END * 0.45, H, (g) => {
    const { stone, line, mark } = t;
    const pillar = (x, top, w) => {
      shape(g, [[x, H], [x + 4, top], [x + w - 4, top], [x + w, H]], stone, line);
      shape(g, [[x - 8, top], [x - 6, top - 22], [x + w + 6, top - 24], [x + w + 8, top]], stone, line);
    };
    for (let offset = 0; offset < (g.canvas.width / res); offset += SCENE) {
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
  lanterns.length = 0;
  for (let offset = 0; offset < WIDE + END * 0.45; offset += SCENE) {
    for (const [x, y] of [[190, 150], [640, 235], [880, 232], [1190, 200]]) lanterns.push([x + offset, y]);
  }

  // ---------- Ground: matches the collision rectangles exactly ----------
  const roomSolids = paintedSolids.filter(([x, , w]) => x >= 0 && x + w <= END);

  // Parts of a rectangle's top with nothing standing on them.
  function openTop([x, y, w]) {
    let spans = [[x, x + w]];
    for (const [ox, oy, ow, oh] of roomSolids) {
      if (!(oy < y && oy + oh >= y)) continue;
      spans = spans.flatMap(([a, b]) => [[a, Math.min(b, ox)], [Math.max(a, ox + ow), b]].filter(([p, q]) => q > p));
    }
    return spans;
  }

  headroom = level.climb ? level.climb.height + 80 : 0;
  ground = layer(END, headroom + H + DEEP, (g) => {
    g.translate(0, headroom);
    for (const [x, y, w, h] of roomSolids) {
      const deep = y + h >= H; // stands on the bottom of the level
      const tall = deep ? h + DEEP : h;
      const grad = g.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, t.ground[0]);
      grad.addColorStop(1, t.ground[1]);
      g.fillStyle = grad;
      g.fillRect(x, y, w, tall);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(x + 1.5, y + 1.5, w - 3, tall - 3);
      // Cracks between stone blocks
      g.lineWidth = 2;
      for (let bx = x + 50, i = x; bx < x + w - 20; bx += 70 + noise(i) * 50, i++) {
        const mid = y + h * (0.4 + noise(i + 3) * 0.2);
        g.beginPath();
        g.moveTo(bx, y + 12);
        g.lineTo(bx + 8 * noise(i + 1), mid);
        g.lineTo(bx - 40, mid + 6 * noise(i + 2));
        g.moveTo(bx + 8 * noise(i + 1), mid);
        g.lineTo(bx + 4, y + h + (deep ? noise(i + 11) * 55 : 0)); // each crack ends somewhere else
        g.stroke();
      }
      weather(g, x, y, w, deep ? H - y + 170 : h);
    }
    // Deeper down the stone is lost in the dark.
    for (const [x, y, w, h] of roomSolids) {
      if (y + h < H) continue;
      const dark = g.createLinearGradient(0, H + 10, 0, H + 190);
      dark.addColorStop(0, 'rgba(10, 14, 28, 0)');
      dark.addColorStop(1, 'rgba(10, 14, 28, 0.96)');
      g.fillStyle = dark;
      g.fillRect(x, H + 10, w, DEEP - 10);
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
        g.fillStyle = t.moss; g.fill();
        g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = t.mossTop;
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

  // Above the cave ceiling: plain rock, with faint patches that never line up.
  roof = layer(WIDE + END * 1.15, DEEP, (g) => {
    g.fillStyle = '#0f1528';
    g.fillRect(0, 0, (g.canvas.width / res), DEEP);
    for (let i = 0; i < (g.canvas.width / res) / 25; i++) {
      glow(g, noise(i + 0.3) * (g.canvas.width / res), noise(i * 3 + 0.7) * (DEEP - 90), 30 + noise(i + 9) * 70, '40, 52, 88', 0.22);
    }
  }, 1);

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
  bushes = layer(WIDE + END * 1.15, H, (g) => {
    g.fillStyle = '#0f1528';
    for (let x = 0, i = 0; x < (g.canvas.width / res); x += 430, i++) {
      for (let n = 0; n < 9; n++) { // kept low so it never hides the hero
        leaf(g, x + noise(i * 9 + n) * 90, H + 8, -Math.PI / 2 + (noise(n + i) - 0.5) * 2.2, 28 + noise(n * 3 + i) * 32);
      }
    }
  }, 1);
  front = layer(WIDE + END * 1.15, H, (g) => {
    g.fillStyle = g.strokeStyle = '#0f1528';
    for (let x = 0, i = 0; x < (g.canvas.width / res); x += 430, i++) {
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
    for (let x = 0; x <= (g.canvas.width / res); x += 60) g.lineTo(x, 8 + noise(x) * 30);
    g.lineTo((g.canvas.width / res), 0);
    g.fill();
  }, 1);

  }

  // Film grain, as in the concept.
  const grain = layer(W, H, (g) => {
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.09)';
      g.fillRect(noise(i) * W, noise(i + 0.5) * H, 1.5, 1.5);
    }
  });

  let body, outline; // the hero is drawn into one, its silhouette into the other

  return {
    heroScale: HERO_SCALE,
    load,
    // The window changed size enough that the pictures should be painted again.
    stale: () => Math.abs(wanted() - res) > 0.05,
    repaint: () => load(paintedSolids),

    enemies(ctx, time) {
      for (const b of enemies.magpies) {
        const flying = b.state !== 'perch' || Math.hypot(b.x - b.homeX, b.y - b.homeY) > 2;
        const shake = b.watch > 0.7 ? Math.sin(time * 40) * 1.5 : 0;
        const x = b.x + shake, y = b.y, d = b.facing;
        ctx.globalAlpha = b.dazed > 0 ? 0.55 : 1;
        if (!flying) { // its perch
          ctx.fillStyle = INK;
          ctx.fillRect(b.homeX - 24, b.homeY + 12, 48, 5);
        }
        shape(ctx, [[x - d * 8, y - 2], [x - d * 30, y + 4], [x - d * 8, y + 6]], '#1d2233', '#f4ecd8', 1.5); // tail
        circle(ctx, x, y + 2, 11, '#1d2233', '#f4ecd8', 1.5);
        circle(ctx, x + d * 2, y + 6, 6, '#f4ecd8');
        circle(ctx, x + d * 9, y - 7, 7, '#1d2233', '#f4ecd8', 1.5);
        shape(ctx, [[x + d * 14, y - 10], [x + d * 24, y - 6], [x + d * 14, y - 3]], '#e9b44c', INK);
        circle(ctx, x + d * 11, y - 8, 1.8, b.watch > 0.7 ? '#ff5a4a' : '#ffffff');
        const beat = flying ? Math.sin(time * 18) * 12 : 0;
        shape(ctx, [[x - 7, y], [x + 7, y], [x - d * 6, y - 8 - beat]], '#3b4f7a', '#f4ecd8', 1.5); // wing
        ctx.globalAlpha = 1;
        if (b.dazed > 0) {
          for (let i = 0; i < 3; i++) circle(ctx, x + Math.cos(time * 6 + i * 2.1) * 16, y - 20 + Math.sin(time * 6 + i * 2.1) * 4, 2, '#ffe3a3');
        } else if (b.watch > 0.7) { // about to swoop
          ctx.font = '700 22px system-ui, sans-serif';
          ctx.fillStyle = '#ffd25a';
          ctx.fillText('!', x - 3, y - 24);
        }
      }
      for (const m of enemies.moths) {
        if (m.swarm) { // lots of little ones, filling the column or the ball
          const count = 26;
          for (let y = m.y - m.half + 18; y <= m.y + m.half - 18; y += 30) glow(ctx, m.x, y, 34, '255, 190, 90', 0.3);
          glow(ctx, m.x, m.y, 34, '255, 190, 90', 0.3);
          for (let i = 0; i < count; i++) {
            const x = m.x + Math.sin(time * (2.3 + (i % 4) * 0.4) + i * 2.4) * 15;
            const y = m.y - m.half + ((i + 0.5) / count) * 2 * m.half + Math.sin(time * 5 + i) * 4;
            const beat = 0.4 + 0.6 * Math.abs(Math.sin(time * 16 + i));
            for (const side of [-1, 1]) {
              shape(ctx, [[x, y], [x + side * 8 * beat, y - 5], [x + side * 6 * beat, y + 4]], i % 3 ? '#e7bd6c' : '#b98548', INK, 1);
            }
            circle(ctx, x, y, 1.6, '#3b2a20');
          }
          continue;
        }
        const y = m.y + (m.lured ? 0 : Math.sin(time * 4 + m.min) * 2);
        const beat = 0.55 + 0.45 * Math.abs(Math.sin(time * (m.lured ? 22 : 11) + m.min));
        glow(ctx, m.x, y, 40, '255, 190, 90', 0.45);
        for (const side of [-1, 1]) {
          shape(ctx, [[m.x, y - 4], [m.x + side * 26 * beat, y - 20], [m.x + side * 22 * beat, y - 2]], '#d9a95a', INK);
          shape(ctx, [[m.x, y + 2], [m.x + side * 19 * beat, y + 4], [m.x + side * 12 * beat, y + 17]], '#a8743c', INK);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(m.x + side * 2, y - 10);
          ctx.quadraticCurveTo(m.x + side * 6, y - 20, m.x + side * 10, y - 19);
          ctx.stroke();
          circle(ctx, m.x + side * 3, y - 7, 1.8, '#ff5a4a');
        }
        shape(ctx, [[m.x - 5, y - 8], [m.x + 5, y - 8], [m.x + 3, y + 12], [m.x - 3, y + 12]], '#3b2a20', INK);
      }
      for (const m of enemies.mites) {
        const dazed = m.dazed > 0;
        ctx.save();
        ctx.translate(m.x + MITE_W / 2, m.y + MITE_H);
        ctx.scale(m.dir, 1);
        for (let i = -1; i <= 1; i++) { // legs, curled up while dazed
          const step = dazed ? 0 : Math.sin(time * 14 + i * 2) * 3;
          shape(ctx, [[i * 9 - 3, -7], [i * 9 + step, 0], [i * 9 + 3, -7]], INK);
        }
        ctx.beginPath();
        ctx.ellipse(0, -11, 17, 11, 0, Math.PI, 0);
        ctx.lineTo(17, -6); ctx.lineTo(-17, -6); ctx.closePath();
        ctx.fillStyle = dazed ? '#5a6480' : '#8c3550'; ctx.fill();
        ctx.strokeStyle = dazed ? '#b9d8e0' : '#ffd0d8'; ctx.lineWidth = 1.5; ctx.stroke();
        if (dazed) {
          ctx.fillStyle = INK;
          ctx.fillRect(7, -13, 7, 2);
        } else {
          glow(ctx, 11, -12, 9, '255, 120, 100', 0.8);
          circle(ctx, 11, -12, 2.5, '#fff0d0');
        }
        ctx.restore();
        if (dazed) { // circling sparks; they run out as it wakes
          const sparks = Math.ceil(m.dazed / 2);
          for (let i = 0; i < sparks; i++) {
            const a = time * 5 + (i * Math.PI * 2) / sparks;
            circle(ctx, m.x + MITE_W / 2 + Math.cos(a) * 16, m.y - 6 + Math.sin(a) * 4, 2.2, '#d9fbff');
          }
        }
      }

      for (const s of enemies.shades) {
        if (s.gone) { // coming apart: a widening ring and scattering wisps
          const left = s.fade / SHADE_FADE, out = 1 - left;
          if (!left) continue;
          glow(ctx, s.x, s.y, 34 + out * 30, '190, 90, 255', 0.6 * left);
          circle(ctx, s.x, s.y, SHADE_R + out * 34, null, `rgba(233, 214, 255, ${left})`, 2);
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + out;
            circle(ctx, s.x + Math.cos(a) * out * 40, s.y + Math.sin(a) * out * 40 - out * 14, 1 + 4 * left, `rgba(201, 166, 255, ${left})`);
          }
          continue;
        }
        const y = s.y + Math.sin(time * 3 + s.homeX) * 2;
        glow(ctx, s.x, y, 34, '190, 90, 255', s.lit ? 0.2 : 0.55);
        ctx.globalAlpha = s.lit ? 0.6 : 1;
        ctx.beginPath();
        ctx.arc(s.x, y - 2, SHADE_R, Math.PI, 0);
        for (let i = 0; i <= 4; i++) { // ragged, drifting hem
          const x = s.x + SHADE_R - (i * SHADE_R) / 2;
          ctx.lineTo(x, y + (i % 2 ? 8 : 17) + Math.sin(time * 6 + i) * 2);
        }
        ctx.closePath();
        ctx.fillStyle = '#140c28'; ctx.fill();
        ctx.strokeStyle = '#c9a6ff'; ctx.lineWidth = 1.5; ctx.stroke();
        circle(ctx, s.x - 5, y - 3, 2.4, '#f3e8ff');
        circle(ctx, s.x + 5, y - 3, 2.4, '#f3e8ff');
        ctx.globalAlpha = 1;
      }
    },

    // `up` is how far the view has risen; far things sink by less.
    back(ctx, camera, time, up = 0) {
      const air = ctx.createLinearGradient(0, 0, 0, H);
      skyColors.forEach((color, i) => air.addColorStop([0, 0.65, 1][i], color));
      ctx.fillStyle = air;
      ctx.fillRect(0, view.top, view.width, view.height);
      put(ctx, sky, (view.width - W) * 0.7, up * 0.08);
      put(ctx, far, -camera * 0.2, up * 0.2);
      put(ctx, mid, -camera * 0.45, up * 0.45);
      for (const [x, height] of lanterns) {
        const y = height + up * 0.45;
        const sx = x - camera * 0.45;
        if (sx < -50 || sx > view.width + 50) continue;
        glow(ctx, sx, y, 46, '255, 180, 90', 0.32 + Math.sin(time * 5 + x) * 0.04);
        ctx.fillStyle = INK;
        ctx.fillRect(sx - 1, y - 34, 2, 24);
        shape(ctx, [[sx - 8, y - 9], [sx + 8, y - 9], [sx + 6, y + 12], [sx - 6, y + 12]], '#f0a45a', INK);
        shape(ctx, [[sx - 11, y - 9], [sx, y - 17], [sx + 11, y - 9]], INK);
      }
      ctx.fillStyle = 'rgba(13, 18, 38, 0.38)'; // haze pushes the scenery back
      ctx.fillRect(0, view.top, view.width, view.height);
      const depth = ctx.createLinearGradient(0, 415 + up, 0, H + up);
      depth.addColorStop(0, 'rgba(4, 6, 14, 0)');
      depth.addColorStop(1, 'rgba(4, 6, 14, 0.92)');
      ctx.fillStyle = depth;
      ctx.fillRect(0, 415 + up, view.width, Math.max(0, view.top + view.height - 415 - up));
      put(ctx, ground, -camera, up - headroom);
    },

    frame(ctx, camera, up = 0) {
      if (view.top < 0) ctx.drawImage(roof, -camera * 1.15, 1 - DEEP);
      ctx.drawImage(front, -camera * 1.15, Math.max(0, view.top));
      // Only where the level ends at the screen's edge, or they would float on the stone.
      if (view.top + view.height <= H + 1) ctx.drawImage(bushes, -camera * 1.15, up);
      ctx.fillStyle = ctx.createPattern(grain, 'repeat');
      ctx.fillRect(0, view.top, view.width, view.height);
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
          unseen(ctx, x, y, w, h, '191, 246, 246', time);
        }
      }

      // Shafts of rising air: streaks climbing while the wind blows.
      for (const v of objects.vents()) {
        const [x, y, w, h] = v.rect;
        const on = objects.windOn(v), foot = Math.min(y + h, level.height);
        if (on) {
          const air = ctx.createLinearGradient(0, y, 0, foot);
          air.addColorStop(0, 'rgba(255, 224, 210, 0)');
          air.addColorStop(1, 'rgba(255, 224, 210, 0.22)');
          ctx.fillStyle = air;
          ctx.fillRect(x, y, w, foot - y);
        }
        ctx.fillStyle = on ? 'rgba(255, 240, 230, 0.75)' : 'rgba(255, 240, 230, 0.16)';
        for (let i = 0; i < w / 14; i++) {
          const speed = on ? 180 + (i % 3) * 50 : 12;
          const rise = (time * speed + i * 97) % (foot - y);
          ctx.fillRect(x + 7 + i * 14 + Math.sin(time * 3 + i) * 3, foot - rise, 2, on ? 18 : 6);
        }
        for (let left = x + 6; left < x + w - 6; left += 16) { // grille
          shape(ctx, [[left, foot - 2], [left + 10, foot - 2], [left + 8, foot + 4], [left + 2, foot + 4]], on ? '#ffd2bd' : '#6b5a6a', INK);
        }
      }

      // Chimes and the bridges of sound they hold up.
      for (const c of objects.chimes) {
        const [x, y, w, h] = c.bridge ?? [0, 0, 0, 0]; // some only wake the wind
        const ringing = c.left > 0;
        const fading = ringing && c.left < 1.5 && Math.sin(time * 18) < 0;
        if (c.bridge) {
          const [from, , span] = c.deck; // the part that is there now
          if (c.span < 1) unseen(ctx, x, y, w - span, h, '255, 224, 150', time);
          if (c.span > 0) {
            ctx.save();
            ctx.globalAlpha = fading ? 0.35 : 1;
            glow(ctx, from + span / 2, y + 6, span * 0.55, '255, 214, 130', 0.25);
            ctx.beginPath(); // the planks stay put, and are uncovered or covered
            ctx.rect(from, y - 4, span + 2, h + 8);
            ctx.clip();
            for (let left = x; left < x + w; left += 40) {
              shape(ctx, [[left + 2, y], [left + 38, y], [left + 34, y + h], [left + 6, y + h]], '#e9c46a', INK);
            }
            ctx.restore();
            if (c.span < 1) { // a bright tip where it is growing or drawing back
              glow(ctx, from, y + h / 2, 26, '255, 244, 200', 0.9);
              ctx.fillStyle = '#fff6da';
              ctx.fillRect(from - 1, y - 2, 3, h + 4);
            }
          }
          if (ringing) {
            ctx.fillStyle = '#fff3cf';
            ctx.fillRect(x + (w * (1 - c.left / c.time)) / 2, y + h + 5, (w * c.left) / c.time, 3); // time left
          }
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - 90);
        ctx.lineTo(c.x, c.y - CHIME_R);
        ctx.stroke();
        const sway = ringing ? Math.sin(time * 16) * 4 * (c.left / c.time) : 0;
        glow(ctx, c.x, c.y, ringing ? 60 : 30, '255, 214, 130', ringing ? 0.7 : 0.3);
        shape(ctx, [[c.x - 7 + sway, c.y - 18], [c.x + 7 + sway, c.y - 18], [c.x + 15 + sway, c.y + 12], [c.x - 15 + sway, c.y + 12]],
              ringing ? '#ffe9a8' : '#b9924a', INK);
        circle(ctx, c.x + sway * 1.8, c.y + 18, 4, ringing ? '#fff6da' : '#d9b56a', INK);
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

        // The door slides up into the pillar, seen only inside its doorway.
        const free = door.fromBehind, lift = door.lift, top = y - lift;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 3, y, w + 6, h + 3);
        ctx.clip();
        // Green when it will open for you without its plate.
        if (free) glow(ctx, x + w / 2, top + h / 2, 70, '120, 240, 170', 0.35);
        shape(ctx, [[x, top], [x + w, top], [x + w, top + h], [x, top + h]], free ? '#3f8f6d' : '#7d6248', INK, 3);
        ctx.fillStyle = free ? '#9ff0c4' : '#c79a5b';
        ctx.fillRect(x, top + 14, w, 5);
        ctx.fillRect(x, top + h - 9, w, 5);
        rune(ctx, x + w / 2, top + h / 2, 1, free ? '#e4fff0' : '#ffe3a3');
        ctx.restore();

        // Dust thrown out to both sides when it slams.
        const since = time - door.slammedAt;
        if (since < 0.8) {
          const age = since / 0.8, spread = 1 - (1 - age) ** 2;
          for (let i = 0; i < 14; i++) {
            const side = i % 2 ? 1 : -1, reach = 10 + ((i * 17) % 44);
            const px = x + w / 2 + side * (w / 2 + reach * spread);
            const py = y + h - 4 - spread * ((i * 7) % 20);
            circle(ctx, px, py, 3 + (i % 4) + 4 * spread, `rgba(198, 184, 160, ${0.6 * (1 - age)})`);
          }
        }
      }

      for (const s of objects.switches) {
        const [x, y, w, h] = s.rect;
        const i = objects.switches.indexOf(s);
        if (level.vents.some((v) => v.plates?.includes(i))) { // wakes a wind, not a door
          windPlate(ctx, s, time);
          continue;
        }
        if (s.pressed) glow(ctx, x + w / 2, y + h, w * 0.8, '143, 227, 232', 0.45);
        const top = s.pressed ? y + h - 3 : y;
        shape(ctx, [[x + 5, top], [x + w - 5, top], [x + w, y + h], [x, y + h]],
              s.pressed ? '#8fe3e8' : s.still ? '#9a7ac8' : '#c79a5b', INK);
        if (s.still && !s.pressed) {
          glow(ctx, x + w / 2, y + 2, 26, '190, 150, 255', 0.5);
          rune(ctx, x + w / 2, y + 22, 0, '#d8c4ff');
        }
      }

      // Memory fragments still to be found: living drops of violet light.
      (level.fragments?.spots ?? []).forEach((spot, i) => {
        if (objects.hasFragment(i)) return;
        const { x, y } = objects.fragmentAt(i);
        const cy = y + Math.sin(time * 2 + i * 2) * 3;
        drawDrop(ctx, x, cy, 13, time, i);
      });

    },

    // A checkpoint: a stone light shrine. Cold until touched, then it keeps a
    // flame, tall and bright for the one you will return to.
    lamp(ctx, x, y, active, litAt, time) {
      const cx = x + 12, reached = litAt !== undefined;
      if (active) {
        const beam = ctx.createLinearGradient(0, y - 170, 0, y - 50);
        beam.addColorStop(0, 'rgba(143, 227, 232, 0)');
        beam.addColorStop(1, 'rgba(143, 227, 232, 0.35)');
        ctx.fillStyle = beam;
        ctx.fillRect(cx - 12, y - 170, 24, 120);
        glow(ctx, cx, y - 56, 62, '143, 227, 232', 0.6 + 0.08 * Math.sin(time * 4));
      }
      const stone = reached ? '#8ea9bd' : '#5b6b80';
      shape(ctx, [[cx - 18, y], [cx - 14, y - 8], [cx + 14, y - 8], [cx + 18, y]], stone, INK);       // base
      shape(ctx, [[cx - 6, y - 8], [cx - 4, y - 36], [cx + 4, y - 36], [cx + 6, y - 8]], stone, INK); // pillar
      shape(ctx, [[cx - 17, y - 46], [cx + 17, y - 46], [cx + 9, y - 35], [cx - 9, y - 35]], stone, INK); // bowl
      if (reached) {
        const h = (active ? 30 : 14) + Math.sin(time * 9 + x) * (active ? 3 : 1);
        const w = active ? 11 : 6;
        const flame = (width, height, color) => {
          ctx.beginPath();
          ctx.moveTo(cx, y - 46 - height);
          ctx.quadraticCurveTo(cx + width, y - 46 - height * 0.35, cx, y - 45);
          ctx.quadraticCurveTo(cx - width, y - 46 - height * 0.35, cx, y - 46 - height);
          ctx.fillStyle = color;
          ctx.fill();
        };
        flame(w * 1.5, h, '#5fd0d8');
        flame(w * 0.8, h * 0.6, '#f2ffff');
      } else { // an empty, faintly beckoning ember
        circle(ctx, cx, y - 58, 7, null, `rgba(191, 246, 246, ${0.3 + 0.25 * Math.sin(time * 3)})`, 2);
      }

      const since = reached ? time - litAt : 9;
      if (active && since < 1.8) { // flare and announcement when first touched
        ctx.globalAlpha = Math.max(0, 1 - since / 0.7);
        circle(ctx, cx, y - 56, 12 + since * 90, null, '#d9fbff', 3);
        ctx.globalAlpha = Math.min(1, (1.8 - since) / 0.5);
        ctx.font = '600 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        ctx.strokeText(t('Checkpoint saved'), cx, y - 100 - since * 14);
        ctx.fillStyle = '#d9fbff';
        ctx.fillText(t('Checkpoint saved'), cx, y - 100 - since * 14);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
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
      if (gate.threw && gate.threw !== pose.threw) { // a fragment leaves the same hand
        pose.threw = gate.threw;
        const speed = Math.hypot(gate.threw.vx, gate.threw.vy) || 1;
        pose.thrownAt = time;
        pose.aimX = gate.threw.vx / speed;
        pose.aimY = gate.threw.vy / speed;
      }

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
      if (thrown < 1) {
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
      g.clearRect(0, 0, body.w, body.h);
      g.save();
      g.translate(100 - feetX, 140 - feetY);
      this.paintHero(g, time);
      g.restore();

      const o = outline.getContext('2d');
      o.clearRect(0, 0, outline.w, outline.h);
      put(o, body, 0, 0);
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#f4ecd8';
      o.fillRect(0, 0, outline.w, outline.h);
      o.globalCompositeOperation = 'source-over';

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        put(ctx, outline, feetX - 100 + Math.cos(a) * 1.6, feetY - 140 + Math.sin(a) * 1.6);
      }
      put(ctx, body, feetX - 100, feetY - 140);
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
