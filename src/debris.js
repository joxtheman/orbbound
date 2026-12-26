// The pieces the hero breaks into: shards in the hero's own colours that tumble,
// land, then melt into little puddles while memory lights drift up from them.
const DEBRIS_SIZE = 6;       // collision box of one shard
const DEBRIS_GRAVITY = 1400;
const DEBRIS_BOUNCE = 0.35;
const DEBRIS_FRICTION = 260; // lower slides farther
const MELT_AFTER = 0.08;     // seconds after first touching down
const MELT_TIME = 0.5;        // shard to puddle
const PUDDLE_LIFE = 2.4;     // how long the puddle takes to dry up
const DEBRIS_MAX_AIR = 4;    // a shard that never lands is removed

// Which colour each part of the body breaks into, top row first.
// A thrown orb does not outlive its hero: it explodes, its pieces of light
// flying out in a ring until they are gone.
const ORB_PIECES = 30;
const ORB_BURST_TIME = 0.9;

const DEBRIS_BODY = [
  ['hood', 'hood', 'hood', 'hood'],
  ['hood', 'face', 'eye', 'hood'],
  ['hood', 'face', 'eye', 'hood'],
  ['cape', 'tunic', 'tunic', 'trim'],
  ['cape', 'tunic', 'trim', 'tunic'],
  ['cape', 'tunic', 'tunic', 'cape'],
];
const DEBRIS_COLORS = {
  hood: '#d5703c', face: '#0f1630', eye: '#e6fdff',
  cape: '#b65530', tunic: '#34406a', trim: '#e8b86a',
};

const debris = {
  pieces: [],
  motes: [],
  orbBurst: null,

  breakOrb(x, y) {
    const pieces = [];
    for (let i = 0; i < ORB_PIECES; i++) {
      const a = (i / ORB_PIECES) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      pieces.push({ a, reach: i % 3 ? 62 + Math.random() * 26 : 100 + Math.random() * 20, size: 2 + Math.random() * 2.5 });
    }
    this.orbBurst = { x, y, pieces, age: 0 };
  },

  // Where one piece of the orb is, this long after it broke: fast, then slowing.
  orbPiece(p, age) {
    const b = this.orbBurst;
    const out = (1 - (1 - Math.min(1, age / ORB_BURST_TIME)) ** 3) * 1.25;
    return [b.x + Math.cos(p.a) * p.reach * out, b.y + Math.sin(p.a) * p.reach * out];
  },

  drawOrbBurst(ctx) {
    const b = this.orbBurst;
    if (!b) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (b.age < 0.4) { // the flash and its ring
      const k = b.age / 0.4;
      const flash = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 20 + 60 * k);
      flash.addColorStop(0, `rgba(235, 255, 255, ${0.9 * (1 - k)})`);
      flash.addColorStop(1, 'rgba(143, 227, 232, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(b.x - 90, b.y - 90, 180, 180);
      ctx.strokeStyle = `rgba(191, 246, 246, ${1 - k})`;
      ctx.lineWidth = 1 + 4 * (1 - k);
      ctx.beginPath();
      ctx.arc(b.x, b.y, 14 + 100 * (1 - (1 - k) ** 2), 0, Math.PI * 2);
      ctx.stroke();
    }
    const fade = Math.min(1, (ORB_BURST_TIME - b.age) / 0.45);
    for (const p of b.pieces) {
      const [x, y] = this.orbPiece(p, b.age);
      const [fromX, fromY] = this.orbPiece(p, Math.max(0, b.age - 0.06));
      ctx.strokeStyle = `rgba(143, 227, 232, ${0.7 * fade})`; // a short tail
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = `rgba(242, 255, 255, ${fade})`;
      ctx.beginPath();
      ctx.arc(x, y, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  // Break the hero's rectangle into shards that burst away from its middle.
  burst(x, y, w, h) {
    DEBRIS_BODY.forEach((kinds, row) => {
      kinds.forEach((kind, i) => {
        const col = player.facing < 0 ? kinds.length - 1 - i : i; // face looks the right way
        const px = x + col * (w / kinds.length);
        const py = y + row * (h / DEBRIS_BODY.length);
        const sideways = (px + DEBRIS_SIZE / 2 - (x + w / 2)) / (w / 2); // -1 left .. 1 right
        // An uneven outline with 3 to 5 corners, around the centre.
        const corners = 3 + Math.floor(Math.random() * 3);
        const shape = [];
        for (let c = 0; c < corners; c++) {
          const a = (c / corners) * Math.PI * 2;
          const r = 3.5 + Math.random() * 3;
          shape.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        this.pieces.push({
          kind, shape,
          x: px,
          y: py,
          vx: sideways * 120 + (Math.random() - 0.5) * 110,
          // Upper shards are thrown higher.
          vy: -(60 + (1 - row / DEBRIS_BODY.length) * 170 + Math.random() * 70),
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 14,
          age: 0,
          landed: null, // age when it first touched the floor
          grounded: false,
          mote: false,  // has it released its light yet?
        });
      });
    });
  },

  update(dt) {
    if (this.orbBurst && (this.orbBurst.age += dt) >= ORB_BURST_TIME) this.orbBurst = null;
    for (const p of this.pieces) {
      p.age += dt;
      p.vy += DEBRIS_GRAVITY * dt;
      p.grounded = false;

      p.x += p.vx * dt;
      for (const [sx, sy, sw, sh] of level.solids) {
        if (!cubeTouches(p, sx, sy, sw, sh)) continue;
        p.x = p.vx > 0 ? sx - DEBRIS_SIZE : sx + sw;
        p.vx *= -DEBRIS_BOUNCE;
      }

      p.y += p.vy * dt;
      for (const [sx, sy, sw, sh] of level.solids) {
        if (!cubeTouches(p, sx, sy, sw, sh)) continue;
        if (p.vy > 0) {
          p.y = sy - DEBRIS_SIZE;
          if (p.landed === null) p.landed = p.age;
          if (p.vy > 90) { // a real impact: small bounce
            p.vy *= -DEBRIS_BOUNCE;
            p.vx *= 0.8;
          } else {         // lying on the floor: slide to a stop
            p.vy = 0;
            p.grounded = true;
            p.vx = approach(p.vx, 0, DEBRIS_FRICTION * dt);
          }
        } else {
          p.y = sy + sh;
          p.vy = 0;
        }
      }
      if (p.grounded) p.spin = 0;
      p.angle += p.spin * dt;

      // Some shards let go of a light as they start to melt. Eyes always do.
      if (!p.mote && meltOf(p) > 0.2) {
        p.mote = true;
        if (p.kind === 'eye' || Math.random() < 0.35) {
          this.motes.push({ x: p.x + 3, y: p.y + 3, age: 0, sway: Math.random() * 6, rise: 35 + Math.random() * 30 });
        }
      }
    }
    this.pieces = this.pieces.filter((p) =>
      p.y < level.height + 60 &&
      (p.landed === null ? p.age < DEBRIS_MAX_AIR : p.age - p.landed < PUDDLE_LIFE));

    for (const m of this.motes) {
      m.age += dt;
      m.y -= m.rise * dt;
      m.x += Math.sin(m.age * 4 + m.sway) * 14 * dt;
    }
    this.motes = this.motes.filter((m) => m.age < 1.6);
  },

  draw(ctx) {
    for (const p of this.pieces) {
      const melt = meltOf(p);
      const since = p.landed === null ? 0 : p.age - p.landed;
      const alpha = Math.max(0, Math.min(1, (PUDDLE_LIFE - since) / 0.8)); // dry up at the end
      ctx.globalAlpha = alpha;
      ctx.fillStyle = DEBRIS_COLORS[p.kind];
      const cx = p.x + DEBRIS_SIZE / 2;

      // The puddle spreads along the floor as the shard sinks into it.
      if (p.grounded && melt > 0) {
        ctx.beginPath();
        ctx.ellipse(cx, p.y + DEBRIS_SIZE - 1, 3 + 6 * melt, 1 + 1.4 * melt, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const left = p.grounded ? 1 - melt : 1; // how much of the shard is still standing
      if (left <= 0.02) continue;

      ctx.save();
      ctx.translate(cx, p.y + DEBRIS_SIZE);
      ctx.scale(1 + 0.6 * (1 - left), left); // slump: wider and flatter
      ctx.translate(0, -DEBRIS_SIZE / 2);
      ctx.rotate(p.angle);
      ctx.beginPath();
      p.shape.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = p.kind === 'eye' ? '#8fe3e8' : '#f4ecd8'; // same pale edge as the hero
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    for (const m of this.motes) {
      ctx.globalAlpha = Math.min(1, (1.6 - m.age) / 0.8);
      const glow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 9);
      glow.addColorStop(0, 'rgba(150, 240, 255, 0.7)');
      glow.addColorStop(1, 'rgba(150, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(m.x - 9, m.y - 9, 18, 18);
      ctx.fillStyle = '#f2ffff';
      ctx.fillRect(m.x - 1.5, m.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    this.drawOrbBurst(ctx);
  },
};

// 0 while the shard is whole, 1 once it is completely a puddle.
function meltOf(p) {
  if (p.landed === null) return 0;
  return Math.max(0, Math.min(1, (p.age - p.landed - MELT_AFTER) / MELT_TIME));
}

function cubeTouches(p, sx, sy, sw, sh) {
  return p.x < sx + sw && p.x + DEBRIS_SIZE > sx &&
         p.y < sy + sh && p.y + DEBRIS_SIZE > sy;
}
