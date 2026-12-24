const input = (() => {
  const LEFT = ['KeyA', 'ArrowLeft'];
  const RIGHT = ['KeyD', 'ArrowRight'];
  const JUMP = ['Space', 'KeyW', 'ArrowUp'];
  const down = new Set();
  let jumpPressed = false;
  let restartPressed = false;
  let throwPressed = false;
  let recallPressed = false;
  let mouse = null; // position in canvas pixels
  let mouseInUse = false; // a tap also moves a pretend mouse, so only a real one counts
  let aimFinger = null;
  const canvasEl = document.getElementById('game');

  function trackMouse(e) {
    const box = canvasEl.getBoundingClientRect();
    mouse = {
      x: (e.clientX - box.left) * (canvasEl.width / box.width),
      y: (e.clientY - box.top) * (canvasEl.height / box.height),
    };
  }
  window.addEventListener('mousemove', trackMouse);
  const notePointer = (e) => { mouseInUse = e.pointerType === 'mouse'; };
  window.addEventListener('pointermove', notePointer, true);
  window.addEventListener('pointerdown', notePointer, true);
  canvasEl.addEventListener('mousedown', (e) => {
    trackMouse(e);
    if (e.button === 0) throwPressed = true;
    if (e.button === 2) recallPressed = true;
  });
  canvasEl.addEventListener('contextmenu', (e) => e.preventDefault());

  // Touch: drag on the game to aim, lift the finger to throw. While the orb is
  // away, touching the game calls it back instead.
  // preventDefault stops the browser from also sending fake mouse events.
  canvasEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || aimFinger !== null) return;
    e.preventDefault();
    if (orb.state !== 'held') { // this finger only recalls; lifting it won't throw
      recallPressed = true;
      return;
    }
    aimFinger = e.pointerId;
    canvasEl.setPointerCapture(e.pointerId);
    trackMouse(e);
  });
  canvasEl.addEventListener('pointermove', (e) => {
    if (e.pointerId === aimFinger) trackMouse(e);
  });
  canvasEl.addEventListener('pointerup', (e) => {
    if (e.pointerId !== aimFinger) return;
    trackMouse(e);
    throwPressed = true;
    aimFinger = null;
  });
  canvasEl.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== aimFinger) return;
    aimFinger = null;
  });

  function press(code) {
    if (down.has(code)) return;
    if (JUMP.includes(code)) jumpPressed = true;
    if (code === 'KeyR') restartPressed = true;
    down.add(code);
  }

  // An on-screen button acts like holding a key. codeAt picks the key from the
  // finger's position, so a thumb can slide from left to right without lifting.
  function touchButton(element, codeAt) {
    let finger = null, code = null;
    const set = (next) => {
      if (next === code) return;
      if (code) down.delete(code);
      code = next;
      if (code) press(code);
      const buttons = element.matches('button') ? [element] : [...element.children];
      buttons.forEach((b, i) => b.classList.toggle('held', !!code && (buttons.length === 1 || (i === 0) === (code === LEFT[0]))));
    };
    const release = (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      set(null);
    };
    element.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      finger = e.pointerId;
      e.target.setPointerCapture(finger);
      set(codeAt(e));
    });
    element.addEventListener('pointermove', (e) => { if (e.pointerId === finger) set(codeAt(e)); });
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);
    element.addEventListener('contextmenu', (e) => e.preventDefault()); // long press
  }

  const [leftButton, rightButton] = document.getElementById('pad').children;
  touchButton(document.getElementById('pad'), (e) => {
    const middle = (leftButton.getBoundingClientRect().right + rightButton.getBoundingClientRect().left) / 2;
    return e.clientX < middle ? LEFT[0] : RIGHT[0];
  });
  touchButton(document.getElementById('touch-jump'), () => JUMP[0]);

  const any = (codes) => codes.some((code) => down.has(code));

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!document.getElementById('menu').hidden) return; // keys belong to the menu
    if ([...LEFT, ...RIGHT, ...JUMP].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (JUMP.includes(e.code)) jumpPressed = true;
    if (e.code === 'KeyR') restartPressed = true;
    if (e.code === 'KeyE') recallPressed = true;
    down.add(e.code);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  // Don't leave keys stuck when the window loses focus.
  window.addEventListener('blur', () => down.clear());

  return {
    get direction() { return (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0); },
    get jumpHeld() { return any(JUMP); },
    get mouse() { return mouse; },
    // Draw the aim path only for a real mouse, or a finger on the game.
    get aiming() { return mouseInUse || aimFinger !== null; },
    clear() {
      down.clear();
      jumpPressed = restartPressed = throwPressed = recallPressed = false;
    },
    consumeThrow() { const v = throwPressed; throwPressed = false; return v; },
    consumeRecall() { const v = recallPressed; recallPressed = false; return v; },
    // "consume" returns true once per key press.
    consumeJump() { const v = jumpPressed; jumpPressed = false; return v; },
    consumeRestart() { const v = restartPressed; restartPressed = false; return v; },
  };
})();
