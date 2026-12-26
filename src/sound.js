// Sound effects, synthesised in code. sound.update() watches the game and plays
// a sound when something changes, so the game code never has to ask.
// Cave ambience plays underneath. M mutes everything.
const sound = (() => {
  const VOLUME = 0.35;
  let audio = null, out = null, muted = false;

  // Browsers only allow audio after a key press or click.
  function unlock() {
    if (!audio) {
      audio = new AudioContext();
      out = audio.createGain();
      out.gain.value = muted ? 0 : VOLUME;
      out.connect(audio.destination);
      startAmbience(audio, out);
    }
    if (audio.state === 'suspended') audio.resume();
  }
  window.addEventListener('mousedown', unlock);
  window.addEventListener('touchend', unlock); // phones allow audio after a tap
  window.addEventListener('click', unlock);

  function toggleMute() {
    muted = !muted;
    if (out) out.gain.value = muted ? 0 : VOLUME;
    label();
  }
  function label() {
    const button = document.getElementById('mute'), name = t(muted ? 'Sound: off' : 'Sound: on');
    button.classList.toggle('off', muted); // the icon shows which it is
    button.setAttribute('aria-label', name);
    button.title = name + ' (M)';
  }
  window.addEventListener('keydown', (e) => {
    unlock();
    if (e.code === 'KeyM' && !e.repeat) toggleMute();
  });

  // Fade a node in quickly and out again, then connect it to the output.
  function envelope(ctx, dest, source, start, length, level) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(gain).connect(dest);
    source.start(start);
    source.stop(start + length);
  }

  // A tone that can slide from one pitch to another.
  function tone(ctx, dest, type, from, to, delay, length, level) {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    envelope(ctx, dest, osc, start, length, level);
  }

  // Filtered noise, for whooshes and crunches.
  function hiss(ctx, dest, from, to, delay, length, level) {
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    filter.connect(dest);
    envelope(ctx, filter, source, start, length, level);
  }

  // Stone taking something made for it: a knock, a clunk home, then its note.
  function fit(c, d, note) {
    hiss(c, d, 1400, 300, 0, 0.09, 0.9);
    tone(c, d, 'square', 190, 90, 0, 0.08, 0.3);
    hiss(c, d, 700, 120, 0.11, 0.22, 1);
    tone(c, d, 'sine', 110, 48, 0.11, 0.4, 0.9);
    tone(c, d, 'sine', note, note, 0.16, 1.1, 0.34);
    tone(c, d, 'triangle', note * 2, note * 2, 0.16, 0.6, 0.08);
  }

  const effects = {
    jump(c, d) { // soft and short, as it is heard very often
      tone(c, d, 'sine', 240, 430, 0, 0.11, 0.22);
      hiss(c, d, 900, 1800, 0, 0.09, 0.18);
    },
    land(c, d) {
      tone(c, d, 'sine', 130, 55, 0, 0.1, 0.35);
      hiss(c, d, 500, 200, 0, 0.08, 0.35);
    },
    reveal(c, d) { // shimmering notes as platforms appear
      [988, 1319, 1976].forEach((note, i) => tone(c, d, 'sine', note, note * 1.01, i * 0.06, 0.45, 0.16));
    },
    vanish(c, d) {
      tone(c, d, 'sine', 1100, 420, 0, 0.3, 0.14);
      tone(c, d, 'triangle', 740, 300, 0.05, 0.28, 0.08);
    },
    banish(c, d) { // a sigh that thins out into nothing
      hiss(c, d, 2600, 260, 0, 0.6, 0.6);
      tone(c, d, 'sine', 620, 90, 0, 0.55, 0.3);
      tone(c, d, 'triangle', 1240, 310, 0.05, 0.45, 0.12);
    },
    checkpoint(c, d) { // a warm bell as the shrine catches light
      hiss(c, d, 400, 1600, 0, 0.3, 0.25);
      [392, 587, 784].forEach((note, i) => tone(c, d, 'sine', note, note, i * 0.09, 0.9, 0.22));
    },
    daze(c, d) {
      tone(c, d, 'square', 320, 90, 0, 0.14, 0.25);
      tone(c, d, 'sine', 900, 500, 0.08, 0.3, 0.18);
    },
    throw(c, d) {
      hiss(c, d, 500, 2600, 0, 0.22, 0.7);
      tone(c, d, 'sine', 420, 760, 0, 0.18, 0.3);
    },
    catch(c, d) {
      tone(c, d, 'sine', 880, 1320, 0, 0.16, 0.45);
      tone(c, d, 'triangle', 1760, 1760, 0.04, 0.22, 0.2);
    },
    chime(c, d) { // a struck bell with a long tail
      [660, 990, 1320, 1760].forEach((note, i) => tone(c, d, 'sine', note, note * 0.995, i * 0.02, 1.6 - i * 0.25, 0.3 / (i + 1)));
    },
    gust(c, d) { // wind waking in a shaft
      hiss(c, d, 300, 1500, 0, 0.9, 0.5);
    },
    squawk(c, d) {
      tone(c, d, 'sawtooth', 900, 520, 0, 0.12, 0.2);
      tone(c, d, 'sawtooth', 980, 460, 0.14, 0.16, 0.2);
    },
    rust(c, d) { // one heave of an old iron door; repeated while it moves
      hiss(c, d, 190 + Math.random() * 90, 140, 0, 0.3, 0.9);
      tone(c, d, 'sawtooth', 46 + Math.random() * 14, 40, 0, 0.26, 0.16);
      const squeal = 520 + Math.random() * 380;
      if (Math.random() < 0.5) tone(c, d, 'sawtooth', squeal, squeal * 0.82, Math.random() * 0.08, 0.14, 0.035);
    },
    slam(c, d) {
      tone(c, d, 'sine', 120, 32, 0, 0.45, 0.9);
      hiss(c, d, 900, 90, 0, 0.35, 1);
      tone(c, d, 'square', 210, 70, 0, 0.12, 0.18);   // iron clank
      tone(c, d, 'triangle', 630, 590, 0.02, 0.4, 0.08); // ringing on
    },
    plateDown(c, d) {
      tone(c, d, 'square', 180, 90, 0, 0.09, 0.25);
    },
    plateUp(c, d) {
      tone(c, d, 'square', 110, 150, 0, 0.07, 0.18);
    },
    shatter(c, d) {
      hiss(c, d, 2200, 300, 0, 0.25, 0.8);
      tone(c, d, 'sine', 160, 40, 0, 0.25, 0.6);
      for (let i = 0; i < 9; i++) { // cubes clattering
        const pitch = 500 + Math.random() * 900;
        tone(c, d, 'square', pitch, pitch * 0.7, 0.06 + i * 0.05 + Math.random() * 0.03, 0.05, 0.14);
      }
    },
    locked(c, d) { // a dull, heavy refusal
      tone(c, d, 'sine', 90, 45, 0, 0.5, 0.7);
      tone(c, d, 'square', 130, 80, 0.03, 0.2, 0.12);
      hiss(c, d, 400, 120, 0, 0.3, 0.5);
    },
    slot1(c, d) { fit(c, d, 523); }, // each a step higher, the three a chord
    slot2(c, d) { fit(c, d, 659); },
    slot3(c, d) { fit(c, d, 784); },
    gate(c, d) { // three seconds of a very big, very old, rusted door
      for (let i = 0; i < 10; i++) {
        const at = i * 0.29 + Math.random() * 0.06;
        hiss(c, d, 150 + Math.random() * 110, 70, at, 0.55, 1);
        tone(c, d, 'sawtooth', 34 + Math.random() * 14, 30, at, 0.5, 0.28);
        tone(c, d, 'sine', 62, 48, at, 0.55, 0.4);
        const squeal = 330 + Math.random() * 420;
        if (i % 2 === 0) tone(c, d, 'sawtooth', squeal, squeal * 0.7, at + 0.1, 0.45, 0.05);
      }
      tone(c, d, 'sine', 100, 26, GATE_SWING, 1.3, 1); // it comes to rest
      hiss(c, d, 700, 60, GATE_SWING, 0.9, 1);
      tone(c, d, 'triangle', 415, 392, GATE_SWING, 1.6, 0.08);
    },
    orbBreak(c, d) { // glass and light
      hiss(c, d, 4200, 1200, 0, 0.3, 0.45);
      [1760, 2350, 3100].forEach((note, i) => tone(c, d, 'sine', note, note * 0.55, i * 0.03, 0.5, 0.14));
    },
    memory(c, d) {
      [523, 659, 784, 1047].forEach((note, i) => { // a slow rising chord
        tone(c, d, 'sine', note, note, i * 0.18, 1.8, 0.3);
        tone(c, d, 'triangle', note * 2, note * 2, i * 0.18, 0.9, 0.06);
      });
    },
  };

  // ---------- Cave ambience ----------
  // A low drone and a faint breeze that loop forever, fading in gently.
  function startAmbience(ctx, dest) {
    const bed = ctx.createGain();
    bed.gain.setValueAtTime(0.0001, ctx.currentTime);
    bed.gain.exponentialRampToValueAtTime(4, ctx.currentTime + 3); // overall ambience loudness
    bed.connect(dest);

    // Slightly detuned pairs beat slowly against each other.
    // The higher ones keep the drone audible on small speakers.
    for (const [pitch, level] of [[55, 0.09], [55.4, 0.09], [110, 0.05], [164.5, 0.028], [165.3, 0.028]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = pitch;
      gain.gain.value = level;
      osc.connect(gain).connect(bed);
      osc.start();
    }

    // Breeze: looping noise through a filter that drifts up and down.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const drift = ctx.createOscillator();
    const depth = ctx.createGain();
    drift.frequency.value = 0.07;
    depth.gain.value = 140;
    drift.connect(depth).connect(filter.frequency);
    const breeze = ctx.createGain();
    breeze.gain.value = 0.11;
    noise.connect(filter).connect(breeze).connect(bed);
    noise.start();
    drift.start();
  }

  // What the game looked like last step, to notice changes.
  let was = { orb: 'held', plates: [], dead: false, memory: false, vy: 0, grounded: true, lit: 0, dazed: 0, gone: 0, slams: 0, strikes: 0, ringing: 0, winds: 9, snatches: 0 };
  let grindWait = 0; // steps until the next heave of a moving door

  return {
    effects,
    startAmbience,
    label, toggleMute,

    play(name) {
      if (audio && !muted) effects[name](audio, out);
    },

    update() {
      const now = {
        orb: orb.state,
        plates: objects.switches.map((s) => s.pressed),
        dead: player.dead > 0,
        memory: objects.memoryFound,
        vy: player.vy,
        grounded: player.grounded,
        lit: objects.hidden.filter((p) => p.lit).length,
        dazed: enemies.mites.filter((m) => m.dazed > 0).length,
        gone: enemies.shades.filter((s) => s.gone).length,
        slams: objects.doors.reduce((sum, d) => sum + d.slams, 0),
        strikes: objects.chimes.reduce((sum, c) => sum + c.strikes, 0),
        ringing: objects.chimes.filter((c) => c.left > 0).length,
        winds: level.vents.filter((v) => objects.windOn(v)).length,
        snatches: enemies.snatches,
      };
      // A jump is a sudden upward speed.
      if (now.vy < -300 && was.vy > -100) this.play('jump');
      // Only real drops make a thud, not every small step.
      if (now.grounded && !was.grounded && was.vy > 250) this.play('land');
      if (now.dazed > was.dazed) this.play('daze');
      if (now.slams > was.slams) this.play('slam');
      if (now.strikes > was.strikes) this.play('chime');
      if (now.winds > was.winds) this.play('gust');
      if (now.snatches > was.snatches) this.play('squawk');
      if (now.ringing < was.ringing && !now.dead) this.play('vanish');
      if (!objects.doors.some((d) => d.rising)) grindWait = 0;
      else if (grindWait-- <= 0) {
        this.play('rust');
        grindWait = 16;
      }
      if (now.gone > was.gone) this.play('banish');
      if (now.lit > was.lit) this.play('reveal');
      if (now.lit < was.lit) this.play('vanish');
      if (was.orb === 'held' && now.orb === 'flying') this.play('throw');
      if (was.orb === 'returning' && now.orb === 'held') this.play('catch');
      now.plates.forEach((pressed, i) => {
        if (pressed !== !!was.plates[i]) this.play(pressed ? 'plateDown' : 'plateUp');
      });
      if (now.dead && !was.dead) this.play('shatter');
      if (now.memory && !was.memory && !objects.revisit) this.play('memory');
      was = now;
    },
  };
})();
