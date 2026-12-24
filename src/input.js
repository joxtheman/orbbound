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
  const canvasEl = document.getElementById('game');

  function trackMouse(e) {
    const box = canvasEl.getBoundingClientRect();
    mouse = {
      x: (e.clientX - box.left) * (canvasEl.width / box.width),
      y: (e.clientY - box.top) * (canvasEl.height / box.height),
    };
  }
  window.addEventListener('mousemove', trackMouse);
  canvasEl.addEventListener('mousedown', (e) => {
    trackMouse(e);
    if (e.button === 0) throwPressed = true;
    if (e.button === 2) recallPressed = true;
  });
  canvasEl.addEventListener('contextmenu', (e) => e.preventDefault());

  const any = (codes) => codes.some((code) => down.has(code));

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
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
    consumeThrow() { const v = throwPressed; throwPressed = false; return v; },
    consumeRecall() { const v = recallPressed; recallPressed = false; return v; },
    // "consume" returns true once per key press.
    consumeJump() { const v = jumpPressed; jumpPressed = false; return v; },
    consumeRestart() { const v = restartPressed; restartPressed = false; return v; },
  };
})();
