// The main menu, the toolbar buttons and the screen layout. The game stands
// still while menu.paused is true.
const menu = (() => {
  const $ = (id) => document.getElementById(id);
  const screen = $('menu');
  const portrait = window.matchMedia('(orientation: portrait)');
  let open = true;

  // Touch screens get on-screen buttons and their own instructions.
  const useTouch = () => document.body.classList.add('touch');
  if (window.matchMedia('(pointer: coarse)').matches) useTouch();
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') useTouch(); }, true);
  const isTouch = () => document.body.classList.contains('touch');

  function show() {
    open = true;
    screen.hidden = false;
    showHow(false);
    input.clear();
  }

  function play() {
    open = false;
    screen.hidden = true;
    $('play').textContent = 'Continue';
    input.clear(); // forget keys pressed while the menu was up
    $('game').focus();
    // Phones that allow it go full screen and stay sideways (iPhones don't).
    if (isTouch() && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.()
        .then(() => window.screen.orientation?.lock?.('landscape'))
        .catch(() => {});
    }
  }

  function showHow(how) {
    $('menu-how').hidden = !how;
    $('menu-home').hidden = how;
  }

  function onClick(id, action) {
    $(id).addEventListener('click', (e) => {
      e.currentTarget.blur(); // so Space jumps instead of pressing the button again
      action();
    });
  }

  onClick('play', play);
  onClick('show-how', () => showHow(true));
  onClick('back', () => showHow(false));
  onClick('open-menu', show);
  onClick('mute', () => sound.toggleMute());
  onClick('toggle-tuning', () => {
    const panel = $('panel');
    panel.hidden = !panel.hidden;
    $('toggle-tuning').setAttribute('aria-pressed', String(!panel.hidden));
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !e.repeat) open ? play() : show();
  });

  return {
    get paused() { return open || (isTouch() && portrait.matches); },
    get touch() { return isTouch(); },
  };
})();
