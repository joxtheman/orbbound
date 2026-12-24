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
    document.getElementById('mute').textContent = muted ? 'Sound: off' : 'Sound: on';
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
    throw(c, d) {
      hiss(c, d, 500, 2600, 0, 0.22, 0.7);
      tone(c, d, 'sine', 420, 760, 0, 0.18, 0.3);
    },
    catch(c, d) {
      tone(c, d, 'sine', 880, 1320, 0, 0.16, 0.45);
      tone(c, d, 'triangle', 1760, 1760, 0.04, 0.22, 0.2);
    },
    plateDown(c, d) {
      tone(c, d, 'square', 180, 90, 0, 0.09, 0.25);
      tone(c, d, 'sawtooth', 70, 55, 0.05, 0.4, 0.25); // stone door grinding
      hiss(c, d, 300, 140, 0.05, 0.4, 0.5);
    },
    plateUp(c, d) {
      tone(c, d, 'square', 110, 150, 0, 0.07, 0.18);
      tone(c, d, 'sine', 90, 45, 0.05, 0.2, 0.5);      // door thud
    },
    shatter(c, d) {
      hiss(c, d, 2200, 300, 0, 0.25, 0.8);
      tone(c, d, 'sine', 160, 40, 0, 0.25, 0.6);
      for (let i = 0; i < 9; i++) { // cubes clattering
        const pitch = 500 + Math.random() * 900;
        tone(c, d, 'square', pitch, pitch * 0.7, 0.06 + i * 0.05 + Math.random() * 0.03, 0.05, 0.14);
      }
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
    bed.gain.exponentialRampToValueAtTime(2, ctx.currentTime + 3); // overall ambience loudness
    bed.connect(dest);

    // Slightly detuned pairs beat slowly against each other.
    // The higher ones keep the drone audible on small speakers.
    for (const [pitch, level] of [[55, 0.09], [55.4, 0.09], [110, 0.035], [164.5, 0.018], [165.3, 0.018]]) {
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
    breeze.gain.value = 0.07;
    noise.connect(filter).connect(breeze).connect(bed);
    noise.start();
    drift.start();
  }

  // What the game looked like last step, to notice changes.
  let was = { orb: 'held', plates: [], dead: false, memory: false, vy: 0, grounded: true, lit: 0 };

  return {
    effects,
    startAmbience,
    toggleMute,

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
      };
      // A jump is a sudden upward speed; being thrown back by spikes is not one.
      if (now.vy < -300 && was.vy > -100 && !player.stun) this.play('jump');
      // Only real drops make a thud, not every small step.
      if (now.grounded && !was.grounded && was.vy > 250) this.play('land');
      if (now.lit > was.lit) this.play('reveal');
      if (now.lit < was.lit) this.play('vanish');
      if (was.orb === 'held' && now.orb === 'flying') this.play('throw');
      if (was.orb === 'returning' && now.orb === 'held') this.play('catch');
      now.plates.forEach((pressed, i) => {
        if (pressed !== !!was.plates[i]) this.play(pressed ? 'plateDown' : 'plateUp');
      });
      if (now.dead && !was.dead) this.play('shatter');
      if (now.memory && !was.memory) this.play('memory');
      was = now;
    },
  };
})();
