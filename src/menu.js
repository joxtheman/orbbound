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
  if (new URLSearchParams(location.search).has('phone')) useTouch(); // phone.html
  const isTouch = () => document.body.classList.contains('touch');

  const CARDS = ['menu-home', 'menu-levels', 'menu-how', 'menu-pause', 'menu-leave', 'menu-done'];
  let card = 'menu-home';
  let finished = false; // the current level has been completed

  let started = false;

  // Levels come in chapters of ten. A chapter keeps its name to itself until
  // the hero has reached it.
  const CHAPTERS = 10, PER_CHAPTER = 10;
  const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const CHAPTER_NAMES = ['The Waking Road'];
  let chapter = 0; // the page of the level map being shown

  function drawChapter() {
    const first = chapter * PER_CHAPTER;
    const reached = unlocked >= first;
    $('chapter-number').textContent = 'Chapter ' + NUMERALS[chapter];
    $('chapter-name').textContent = (reached && CHAPTER_NAMES[chapter]) || 'Still forgotten';
    $('chapter-prev').disabled = chapter === 0;
    $('chapter-next').disabled = chapter === CHAPTERS - 1;

    const tiles = [];
    for (let i = first; i < first + PER_CHAPTER; i++) {
      const open = i <= unlocked && i < LEVELS.length;
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.id = 'level-' + (i + 1);
      tile.disabled = !open;
      tile.className = 'tile' + (open && i === level.index ? ' current' : '');
      tile.setAttribute('aria-label', 'Level ' + (i + 1) + (open ? ', ' + LEVELS[i].name : ', locked'));
      const number = document.createElement('b');
      number.textContent = i + 1;
      const name = document.createElement('small');
      if (open) name.textContent = LEVELS[i].name;
      else name.className = 'lock';
      tile.append(number, name);
      const { found, total } = i < LEVELS.length ? objects.fragmentCount(i) : { total: 0 };
      if (open && total) {
        const count = document.createElement('em');
        count.textContent = found + ' / ' + total;
        tile.append(count);
        tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ', ' + found + ' of ' + total + ' memory fragments');
      }
      tile.addEventListener('click', () => begin(i));
      tiles.push(tile);
    }
    $('levels').replaceChildren(...tiles);
    drawTestRow();
  }

  // Only for testing: on this computer, or with ?test in the address.
  const testing = ['localhost', '127.0.0.1'].includes(location.hostname) ||
                  new URLSearchParams(location.search).has('test');

  function drawTestRow() {
    const row = $('test-reset');
    row.hidden = !testing;
    if (!testing) return;
    const label = document.createElement('span');
    label.textContent = 'Test: reset fragments';
    const button = (text, index) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => {
        objects.resetFragments(index);
        drawChapter();
      });
      return b;
    };
    row.replaceChildren(label,
      ...LEVELS.map((_, i) => button('L' + (i + 1), i)),
      button('All'));
  }

  // The main button says which level it leads to.
  function refresh() {
    const index = finished ? next() : level.index;
    $('play').textContent = (started || index > 0 ? 'Continue' : 'Play') + ' · Level ' + (index + 1);
    $('pause-level').textContent = 'Level ' + (level.index + 1) + ' · ' + level.name;
    drawChapter();
  }

  function show(name) {
    refresh();
    open = true;
    card = name;
    screen.hidden = false;
    $('open-menu').hidden = true;
    for (const id of CARDS) $(id).hidden = id !== name;
    input.clear();
  }

  function play() {
    open = false;
    screen.hidden = true;
    $('open-menu').hidden = false;
    started = true;
    input.clear(); // forget keys pressed while the menu was up
    $('game').focus();
    // Phones that allow it go full screen and stay sideways (iPhones don't).
    if (isTouch() && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.()
        .then(() => window.screen.orientation?.lock?.('landscape'))
        .catch(() => {});
    }
  }

  function begin(index) {
    finished = false;
    startLevel(index);
    showTitle();
    play();
  }

  function onClick(id, action) {
    $(id).addEventListener('click', (e) => {
      e.currentTarget.blur(); // so Space jumps instead of pressing the button again
      action();
    });
  }

  const next = () => (level.index + 1) % LEVELS.length;

  // Entering from the main menu always starts the level over; only Resume, in
  // the pause menu, carries on from where the hero was.
  onClick('play', () => begin(finished ? next() : level.index));
  onClick('show-how', () => show('menu-how'));
  onClick('back', () => show('menu-home'));
  onClick('show-levels', () => {
    chapter = Math.floor(level.index / PER_CHAPTER);
    show('menu-levels');
  });
  onClick('levels-back', () => show('menu-home'));
  const turnPage = (step) => {
    chapter = Math.max(0, Math.min(CHAPTERS - 1, chapter + step));
    drawChapter();
  };
  onClick('chapter-prev', () => turnPage(-1));
  onClick('chapter-next', () => turnPage(1));
  onClick('open-menu', () => show('menu-pause'));
  onClick('resume', play);
  // Leaving loses the progress through the level, so ask first.
  onClick('quit', () => show('menu-leave'));
  onClick('stay', () => show('menu-pause'));
  onClick('leave', () => show('menu-home'));
  onClick('next-level', () => begin(next()));
  onClick('done-quit', () => show('menu-home'));
  onClick('mute', () => sound.toggleMute());
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat) return;
    if (!open) show('menu-pause');
    else if (card === 'menu-pause') play();
    else if (card === 'menu-leave') show('menu-pause');
    else if (card === 'menu-how' || card === 'menu-levels') show('menu-home');
  });

  // The hero walked out of the last level there is, so far.
  function complete() {
    finished = true;
    $('done-title').textContent = 'Level ' + (level.index + 1) + ' complete';
    show('menu-done');
  }

  return {
    complete,
    refresh,
    get paused() { return open || (isTouch() && portrait.matches); },
    get touch() { return isTouch(); },
  };
})();
