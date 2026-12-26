// The ancient door at the end of every level. It stands partly beyond the edge
// of the screen and opens only to a whole memory. Its three hollows are filled
// by hand: aimed at one, the hero throws a fragment in place of the orb.
const GATE_SHOWN = 130;    // how much of the door is inside the level
const GATE_WIDTH = 200;    // two leaves, meeting in the middle
const GATE_NEAR = 100;     // how close the hero stands for the door to answer
const GATE_LEAVE = 60;     // a step this far back from the throw dismisses the words
const GATE_AIM = 40;       // aiming this near a hollow counts: no need to be exact
const GATE_HOLLOW = 12;    // the size of a hollow: a little more than a fragment
const GATE_FILL = 0.55;    // seconds for the gold to fill it
const GATE_DRIP = 0.8;     // then for it to run to the seam
const GATE_WAKE = 1;       // when the door starts to move, once all are in
const GATE_SWING = 3;      // seconds it takes to open
const GATE_LIGHT = 1.1;    // then its light reaches the hero, and the memory is read
const GATE_ARROW = 4;      // then the way out shows itself
// Hollows already filled, per level, remembered in this browser.
const SLOT_KEY = 'orbbound-slots';
let slotsFilled = {};
try { slotsFilled = JSON.parse(localStorage.getItem(SLOT_KEY)) || {}; } catch {}

const gate = {
  x: 0, floor: 0, height: 0, block: null,
  state: 'shut',     // 'shut', 'opening' or 'open'
  t: 0,              // seconds since the last hollow was filled
  openFor: 0,        // seconds since it stood open
  quiet: false,      // found open: nothing to show or read out
  toldAt: -Infinity, // when the door last had something to say
  told: '',          // 'missing' or 'hint'
  flights: [],       // fragments on their way into hollows, and those landed
  threw: null,       // the latest throw, for the hero's arm
  spoken: false,     // this throw of the orb has had its words
  thrownFrom: 0,     // where the hero stood to throw it
  warning: 0,        // how solid the door's words are now

  load() {
    const [, y, , h] = level.memory.rect;
    this.x = level.width - GATE_SHOWN;
    this.floor = y + h + 8;
    this.height = Math.min(236, this.floor - 14);
    this.block = [this.x + 72, -600, 30, this.floor + 600]; // the hero stands before the hollows
    level.solids.push(this.block);
    Object.assign(this, { state: 'shut', t: 0, openFor: 0, quiet: false, toldAt: -Infinity, told: '', flights: [], threw: null, spoken: false, thrownFrom: 0, warning: 0 });
  },

  // Already open, for a level walked back into.
  openNow() {
    this.state = 'open';
    this.t = GATE_WAKE + GATE_SWING;
    this.openFor = 10;
    this.quiet = true;
    setSolid(this.block, false);
    objects.openExit();
  },

  socket(i) {
    return { x: this.x + [22, 52, 22][i], y: this.floor - this.height * [0.3, 0.52, 0.74][i] };
  },

  // A door once opened keeps its hollows filled.
  filled() {
    return objects.doorOpened(level.index) ? [0, 1, 2] : slotsFilled[level.index] ?? [];
  },

  forget(index) {
    if (index === undefined) slotsFilled = {};
    else delete slotsFilled[index];
    this.flights = [];
    try { localStorage.setItem(SLOT_KEY, JSON.stringify(slotsFilled)); } catch {}
  },

  missing() {
    const { found, total } = objects.fragmentCount(level.index);
    return total - found;
  },

  // Fragments found but not yet put into the door.
  inHand() {
    return Math.max(0, objects.fragmentCount(level.index).found - this.filled().length);
  },

  // Words already on screen are left as they are, so they never start over.
  say(told) {
    if (this.warning > 0 && this.told === told) return;
    this.told = told;
    this.toldAt = clock;
  },

  // Gone from the door: dead, or stepped back from where the orb was thrown.
  left() {
    return player.dead > 0 || player.x < this.thrownFrom - GATE_LEAVE;
  },

  // They ease in and out, and leave for good when the orb is called back or the
  // hero goes. Only another throw brings them again.
  fadeWords(dt) {
    if (orb.state === 'held') {
      this.thrownFrom = player.x;
      this.spoken = false;
    } else if (orb.state === 'returning' || this.left()) {
      this.toldAt = -Infinity;
    }
    if (player.dead > 0) this.warning = 0; // nothing follows a hero to the checkpoint
    const wanted = clock - this.toldAt < MESSAGE_SECONDS - 0.6;
    this.warning = Math.max(0, Math.min(1, this.warning + (wanted ? dt / 0.4 : -dt / 0.2)));
  },

  // The throw of a fragment the mouse is asking for: it is on an empty hollow,
  // the hero has one to give, and it can get there. Null otherwise.
  aim() {
    if (this.state !== 'shut' || !input.mouse || !this.inHand()) return null;
    const mouseX = input.mouse.x + cameraX();
    const mouseY = input.mouse.y - Math.round(rise);
    const filled = this.filled();
    const away = (i) => Math.hypot(mouseX - this.socket(i).x, mouseY - this.socket(i).y);
    const slot = [0, 1, 2].filter((i) => !filled.includes(i) && away(i) < GATE_AIM)
      .sort((a, b) => away(a) - away(b))[0];
    if (slot === undefined) return null;
    const from = orb.origin(), point = { ...this.socket(slot), r: ORB_REST_RADIUS };
    if (Math.hypot(point.x - from.x, point.y - from.y) > config.throwRange) return null;
    const velocity = findThrow(from, point);
    return velocity && { point, velocity, slot };
  },

  // It flies as the orb would, along the arc that was shown.
  throwFragment({ point, velocity, slot }) {
    (slotsFilled[level.index] ??= []).push(slot);
    try { localStorage.setItem(SLOT_KEY, JSON.stringify(slotsFilled)); } catch {}
    const body = { r: ORB_FLY_RADIUS, ...orb.origin(), ...velocity };
    this.flights.push({ i: slot, t: 0, landed: null, goal: point, body, note: slotsFilled[level.index].length });
    this.threw = { ...velocity };
    player.facing = Math.sign(velocity.vx) || player.facing;
    this.toldAt = -Infinity;
    sound.play('throw');
  },

  // The orb itself does not fit, and only then does the door speak: of how to
  // give a fragment back, or, with none in hand, of those still lost.
  tryOrb() {
    const filled = this.filled();
    const inside = (orb.state === 'flying' || orb.state === 'resting') && [0, 1, 2].some((i) =>
      !filled.includes(i) && Math.hypot(orb.x - this.socket(i).x, orb.y - this.socket(i).y) < orb.r + GATE_HOLLOW + 4); // any touch
    if (inside && !this.spoken && !this.left()) {
      this.spoken = true;
      if (!this.warning) sound.play('locked');
      this.say(this.inHand() ? 'hint' : 'missing');
    }
  },

  // How long since the fragment in a hollow landed there, or null on the way.
  // One put in on an earlier visit has been there long enough.
  age(i) {
    const f = this.flights.find((flight) => flight.i === i);
    if (!f) return 99;
    return f.landed === null ? null : f.t - f.landed;
  },

  update(dt) {
    this.fadeWords(dt);
    if (this.state === 'open') {
      this.openFor += dt;
      if (this.quiet) return;
      if (this.openFor >= GATE_LIGHT && !objects.memoryFound) {
        objects.memoryFound = true; // read out, and kept in Memories
        objects.keepEnding(level.index);
      }
      if (this.openFor >= GATE_ARROW && !objects.exitOpen) objects.openExit();
      return;
    }
    if (this.state === 'opening') {
      const before = this.t;
      this.t += dt;
      if (before < GATE_WAKE && this.t >= GATE_WAKE) sound.play('gate');
      if (this.t >= GATE_WAKE + GATE_SWING) {
        this.state = 'open';
        setSolid(this.block, false);
        // The next level is unlocked now, whether or not the hero walks through.
        objects.keepDoor(level.index);
        unlocked = objects.furthest();
      }
      return;
    }

    for (const f of this.flights) {
      f.t += dt;
      if (f.landed !== null) continue;
      flyStep(f.body, dt);
      if (atPoint(f.body, f.goal) || f.t > 2.5) {
        f.landed = f.t;
        sound.play('slot' + f.note);
      }
    }
    this.tryOrb();
    const near = !player.dead && player.x + player.w > this.x - GATE_NEAR &&
                 player.y < this.floor && player.y + player.h > this.floor - this.height;
    // A door filled on an earlier visit waits for the hero to come up to it.
    const settled = this.flights.every((f) => f.landed !== null && f.t - f.landed >= GATE_FILL + GATE_DRIP);
    if ((near || this.flights.length) && this.filled().length === 3 && settled) {
      this.state = 'opening';
      this.t = 0;
      this.toldAt = -Infinity;
      return;
    }
  },

  // ---------- Drawing, in world coordinates ----------

  // How far the leaves have swung, 0 to 1.
  swing() {
    const s = Math.max(0, Math.min(1, (this.t - GATE_WAKE) / GATE_SWING));
    return s * s * (3 - 2 * s);
  },

  // Shafts of light falling on the door from somewhere beyond the screen.
  rays(ctx, time, strength) {
    const { x, floor, height } = this;
    const sx = x + 330, sy = floor - height - 240;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[-60, 46, 0.30], [10, 22, 0.44], [62, 62, 0.22], [128, 30, 0.34], [182, 44, 0.18]]
      .forEach(([aim, spread, alpha], i) => {
        const sway = Math.sin(time * 0.45 + i * 1.9) * 12;
        const ex = x + aim - 60 + sway, ey = floor + 8;
        const a = alpha * strength * (0.75 + 0.25 * Math.sin(time * 0.9 + i * 2.3));
        const beam = ctx.createLinearGradient(sx, sy, ex, ey);
        beam.addColorStop(0, `rgba(190, 240, 255, ${a * 1.4})`);
        beam.addColorStop(0.65, `rgba(150, 215, 255, ${a})`);
        beam.addColorStop(1, 'rgba(120, 190, 255, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy);
        ctx.lineTo(sx + 8, sy);
        ctx.lineTo(ex + spread, ey);
        ctx.lineTo(ex - spread, ey);
        ctx.closePath();
        ctx.fill();
      });
    // Motes drifting down the light.
    for (let i = 0; i < 26; i++) {
      const p = (time * (0.025 + (i % 5) * 0.006) + i * 0.137) % 1;
      const mx = sx + (x - 130 + (i * 53) % 220 - sx) * p + Math.sin(time + i) * 7;
      const my = sy + (floor - sy) * p;
      ctx.fillStyle = `rgba(215, 250, 255, ${0.75 * strength * Math.sin(p * Math.PI)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  arch(ctx, x, w, height, spring) {
    const floor = this.floor;
    ctx.beginPath();
    ctx.moveTo(x, floor);
    ctx.lineTo(x, floor - spring);
    ctx.quadraticCurveTo(x, floor - height, x + w / 2, floor - height);
    ctx.quadraticCurveTo(x + w, floor - height, x + w, floor - spring);
    ctx.lineTo(x + w, floor);
    ctx.closePath();
  },

  draw(ctx, time) {
    const { x, floor, height } = this;
    const open = this.swing(), spring = height * 0.62, half = GATE_WIDTH / 2;
    const moving = this.state === 'opening' && this.t > GATE_WAKE;
    const lit = this.state === 'shut' ? this.filled().length / 3 : 1;

    this.rays(ctx, time, 1 + 0.6 * open);

    // A halo behind the stonework.
    const halo = ctx.createRadialGradient(x + half, floor - height * 0.55, 20, x + half, floor - height * 0.55, height);
    halo.addColorStop(0, `rgba(150, 225, 255, ${0.45 + 0.25 * open + 0.07 * Math.sin(time * 1.6)})`);
    halo.addColorStop(1, 'rgba(150, 225, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - height, floor - height * 1.6, height * 2 + half, height * 1.6);

    // The frame, then what lies beyond the leaves.
    this.arch(ctx, x - 16, GATE_WIDTH + 32, height + 14, spring + 4);
    ctx.fillStyle = '#4b5873';
    ctx.strokeStyle = '#111a2e';
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    this.arch(ctx, x, GATE_WIDTH, height, spring);
    const beyond = ctx.createLinearGradient(0, floor - height, 0, floor);
    beyond.addColorStop(0, open ? '#bfefff' : '#0b1020');
    beyond.addColorStop(1, open ? '#fff2cf' : '#0b1020');
    ctx.fillStyle = beyond;
    ctx.fill();

    // The leaves swing inward on their outer hinges.
    ctx.save();
    this.arch(ctx, x, GATE_WIDTH, height, spring);
    ctx.clip();
    const jolt = moving ? Math.sin(this.t * 61) * 1.6 : 0;
    const width = half * (1 - 0.86 * open);
    for (const [left, side] of [[x + jolt, 0], [x + GATE_WIDTH - width - jolt, 1]]) {
      const wood = ctx.createLinearGradient(left, 0, left + width, 0);
      wood.addColorStop(0, side ? '#232c42' : '#3b4661');
      wood.addColorStop(1, side ? '#3b4661' : '#232c42');
      ctx.fillStyle = wood;
      ctx.fillRect(left, floor - height, width, height);
      ctx.strokeStyle = '#111a2e';
      ctx.lineWidth = 2;
      ctx.strokeRect(left, floor - height, width, height + 2);
      // Iron bands and their rivets.
      for (const at of [0.14, 0.42, 0.88]) {
        const y = floor - height * at;
        ctx.fillStyle = '#6a4a3c'; // rust
        ctx.fillRect(left, y, width, 9);
        ctx.fillStyle = '#c99a6e';
        for (let i = 1; i < 5; i++) ctx.fillRect(left + (width * i) / 5 - 1, y + 3, 3, 3);
      }
    }
    if (!open) { // light leaking through the seam
      ctx.fillStyle = `rgba(190, 240, 255, ${0.45 + 0.3 * Math.sin(time * 1.6) + lit * 0.25})`;
      ctx.fillRect(x + half - 1.5, floor - height, 3, height);
    }
    ctx.restore();

    this.sockets(ctx, time, open);

    // Dust shaken from the stone while it grinds.
    if (moving) {
      for (let i = 0; i < 22; i++) {
        const p = (this.t * 0.9 + i * 0.173) % 1;
        ctx.fillStyle = `rgba(198, 184, 160, ${0.7 * (1 - p)})`;
        ctx.fillRect(x - 10 + (i * 41) % 150, floor - height + p * p * height, 3, 3);
      }
    }
  },

  // Three hollows in the near leaf, round like a fragment, and from each
  // a groove to the seam, where the gold runs to work the door.
  sockets(ctx, time, open) {
    if (open > 0.05) return;
    const filled = this.filled(), seam = this.x + GATE_WIDTH / 2, size = GATE_HOLLOW;
    for (let i = 0; i < 3; i++) {
      const { x, y } = this.socket(i);
      const age = filled.includes(i) ? this.age(i) : null;
      const aimed = slotAim === i;

      // The groove, and as much gold as has run along it.
      const from = { x: x + size, y: y + 3 }, bend = { x: (x + seam) / 2, y: y + 16 }, to = { x: seam, y: y + 8 };
      const run = age === null ? 0 : Math.max(0, Math.min(1, (age - GATE_FILL) / GATE_DRIP));
      const along = (p) => [(1 - p) ** 2 * from.x + 2 * p * (1 - p) * bend.x + p * p * to.x,
                            (1 - p) ** 2 * from.y + 2 * p * (1 - p) * bend.y + p * p * to.y];
      const groove = (upTo, width, colour) => {
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        for (let n = 1; n <= 20; n++) ctx.lineTo(...along((n / 20) * upTo));
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.lineCap = 'round';
        ctx.stroke();
      };
      groove(1, 4, '#111a2e');
      if (run > 0) {
        groove(run, 3, '#ffd97a');
        const [bx, by] = along(run < 1 ? run : (time * 0.35 + i * 0.3) % 1); // a bead travelling it
        ctx.fillStyle = '#fffdf2';
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (run === 1) { // it has reached the seam
          ctx.fillStyle = 'rgba(255, 217, 122, 0.9)';
          ctx.fillRect(seam - 2, to.y - 17, 4, 34);
        }
      }

      // The hollow.
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fillStyle = '#111a2e';
      ctx.fill();
      if (age !== null) { // liquid gold, rising to fill all of it
        const k = Math.min(1, age / GATE_FILL), top = size - k * size * 2.3;
        ctx.save();
        ctx.clip();
        const gold = ctx.createRadialGradient(-size * 0.35, -size * 0.4, size * 0.1, 0, 0, size * 1.25);
        gold.addColorStop(0, '#fffdf2'); // the colours of a fragment
        gold.addColorStop(0.45, '#ffd97a');
        gold.addColorStop(1, '#d99a35');
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.moveTo(-size, size);
        for (let n = -size; n <= size; n += 3) ctx.lineTo(n, top + Math.sin(time * 6 + n * 0.5) * 2.5 * (1 - k));
        ctx.lineTo(size, size);
        ctx.fill();
        // The same currents and shine as in a fragment.
        const bead = (bx, by, radius, colour) => {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.arc(bx, by, radius, 0, Math.PI * 2);
          ctx.fill();
        };
        const at = time + i * 2.7;
        bead(Math.cos(at * 1.7) * size * 0.45, Math.sin(at * 1.7) * size * 0.45, size * 0.45, `rgba(255, 255, 230, ${0.55 * k})`);
        bead(-size * 0.35, -size * 0.42, size * 0.22, `rgba(255, 255, 255, ${0.95 * k})`);
        ctx.restore();
      }
      ctx.lineWidth = aimed ? 3 : 2;
      ctx.strokeStyle = aimed ? '#ffd97a' : age !== null ? '#fff2c4'
        : `rgba(170, 190, 235, ${0.55 + 0.35 * Math.sin(time * 3 + i * 2)})`;
      if (aimed) {
        ctx.shadowColor = '#ffd97a';
        ctx.shadowBlur = 12 * view.scale;
      }
      ctx.stroke();
      ctx.restore();

      if (age !== null && age < 0.45) { // it lands with a splash
        ctx.fillStyle = `rgba(255, 217, 122, ${1 - age / 0.45})`;
        for (let n = 0; n < 9; n++) {
          const a = (n / 9) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * (size + age * 55), y + Math.sin(a) * (size + age * 55) + age * age * 120, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  },

  // Over the hero: fragments on their way, the door's light coming to them, and
  // a veil of the same light.
  front(ctx, time) {
    for (const f of this.flights) {
      if (f.landed === null) drawDrop(ctx, f.body.x, f.body.y, 9, time, f.i);
    }
    if (this.state === 'open' && !this.quiet && this.openFor < GATE_LIGHT + 0.8) this.stream(ctx);
    this.rays(ctx, time + 7, 0.25);
  },

  // The light that comes out of the open door and settles on the hero.
  stream(ctx) {
    const fromX = this.x + GATE_WIDTH / 2, fromY = this.floor - this.height * 0.5;
    const toX = player.x + player.w / 2, toY = player.y + player.h / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const p = (this.openFor - i * 0.018) / (GATE_LIGHT * 0.75);
      if (p <= 0 || p >= 1) continue;
      const e = p * p * (3 - 2 * p), wave = Math.sin(p * Math.PI) * Math.sin(i * 2.4) * 38;
      ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
      ctx.beginPath();
      ctx.arc(fromX + (toX - fromX) * e, fromY + (toY - fromY) * e + wave, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    // It gathers around the hero, and fades.
    const k = (this.openFor - GATE_LIGHT * 0.55) / (GATE_LIGHT * 0.45 + 0.8);
    if (k > 0 && k < 1) {
      const halo = ctx.createRadialGradient(toX, toY, 0, toX, toY, 60);
      halo.addColorStop(0, `rgba(255, 244, 210, ${0.8 * Math.sin(k * Math.PI)})`);
      halo.addColorStop(1, 'rgba(255, 227, 163, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(toX - 60, toY - 60, 120, 120);
    }
    ctx.restore();
  },
};
