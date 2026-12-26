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

  const CARDS = ['menu-home', 'menu-levels', 'menu-how', 'menu-memories', 'menu-pause', 'menu-leave', 'menu-done'];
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
    $('chapter-number').textContent = t('Chapter {n}', { n: NUMERALS[chapter] });
    $('chapter-name').textContent = t((reached && CHAPTER_NAMES[chapter]) || 'Still forgotten');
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
      tile.setAttribute('aria-label', open
        ? t('Level {n}, {name}', { n: i + 1, name: t(LEVELS[i].name) })
        : t('Level {n}, locked', { n: i + 1 }));
      const number = document.createElement('b');
      number.textContent = i + 1;
      const name = document.createElement('small');
      if (open) name.textContent = t(LEVELS[i].name);
      else name.className = 'lock';
      tile.append(number, name);
      const { found, total } = i < LEVELS.length ? objects.fragmentCount(i) : { total: 0 };
      if (open && total) {
        const count = document.createElement('em');
        count.textContent = found + ' / ' + total;
        tile.append(count);
        tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ', ' + t('{found} of {total} memory fragments', { found, total }));
      }
      if (open && objects.doorOpened(i)) {
        tile.classList.add('passed'); // a small open doorway in the corner
        tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ', ' + t('door opened'));
      }
      tile.addEventListener('click', () => begin(i));
      tiles.push(tile);
    }
    $('levels').replaceChildren(...tiles);
    drawTestRow();
  }

  // For testing while the game is being built: shown to everyone, on any device.
  function drawTestRow() {
    const row = $('test-reset');
    row.hidden = false;
    const label = document.createElement('span');
    label.textContent = t('Test: reset fragments');
    const button = (text, index) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => {
        objects.resetFragments(index);
        lockAfter(index ?? 0);
        finished = false;
        refresh();
      });
      return b;
    };
    row.replaceChildren(label,
      ...LEVELS.map((_, i) => button(t('L{n}', { n: i + 1 }), i)),
      button(t('All')));
  }

  // The journal: what each level had to say, as far as it has been earned.
  let memoriesFrom = 'menu-home';
  function drawMemories() {
    const make = (tag, text, className = '') => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.className = className;
      return el;
    };
    $('memories').replaceChildren(...LEVELS.map((data, i) => {
      const entry = document.createElement('section');
      const number = t('Level {n}', { n: i + 1 });
      const { found, total } = objects.fragmentCount(i);
      const heading = make('h3', i <= unlocked ? number + ' · ' + t(data.name) : number);
      // Every fragment of the level found: a gold badge to show for it.
      if (total && found === total) heading.append(make('span', found + ' / ' + total, 'badge'));
      entry.append(heading);
      entry.append(objects.hasEnding(i)
        ? make('p', t(data.memory.text))
        : make('p', t('Still forgotten'), 'forgotten'));
      if (total) {
        entry.append(found === total
          ? make('p', '◆ ' + t(data.fragments.text), 'whole')
          : make('p', '◆ ' + t('Still forgotten') + ' · ' + found + ' / ' + total, 'forgotten'));
      }
      return entry;
    }));
  }

  // The main button says which level it leads to.
  function refresh() {
    const index = finished ? next() : level.index;
    $('play').textContent = started || index > 0 ? t('Continue · Level {n}', { n: index + 1 }) : t('Play');
    $('pause-level').textContent = t('Level {n}', { n: level.index + 1 }) + ' · ' + t(level.name);
    drawChapter();
    drawMemories();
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
  const openMemories = (from) => {
    memoriesFrom = from;
    show('menu-memories');
  };
  onClick('show-memories', () => openMemories('menu-home'));
  onClick('pause-memories', () => openMemories('menu-pause'));
  onClick('memories-back', () => show(memoriesFrom));
  onClick('resume', play);
  // Leaving loses the progress through the level, so ask first.
  onClick('quit', () => show('menu-leave'));
  onClick('stay', () => show('menu-pause'));
  onClick('leave', () => show('menu-home'));
  onClick('done-quit', () => show('menu-home'));
  onClick('mute', () => sound.toggleMute());
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.addEventListener('click', () => {
      button.blur();
      i18n.set(button.dataset.lang);
      sound.label();
      refresh();
    });
  }
  i18n.apply();
  sound.label();
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat) return;
    if (!open) show('menu-pause');
    else if (card === 'menu-pause') play();
    else if (card === 'menu-leave') show('menu-pause');
    else if (card === 'menu-memories') show(memoriesFrom);
    else if (card === 'menu-how' || card === 'menu-levels') show('menu-home');
  });

  // The hero walked out of the last level there is, so far.
  function complete() {
    finished = true;
    show('menu-done');
  }

  return {
    complete,
    refresh,
    get paused() { return open || (isTouch() && portrait.matches); },
    get touch() { return isTouch(); },
  };
})();
