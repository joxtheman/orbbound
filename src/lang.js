// English and Serbian (Latin script). The game is written in English; t() gives
// the Serbian for a piece of that English, or the English itself. A new text
// anywhere in the game needs its line here too.
const i18n = (() => {
  const KEY = 'orbbound-lang';

  const SR = {
    // Menus
    'Orbbound': 'Kugla sećanja',
    'Your orb holds forgotten memories.': 'Tvoja kugla čuva zaboravljena sećanja.',
    'Throw it to open the way. A single touch will break you.': 'Baci je da otvoriš put. Jedan dodir dovoljan je da se raspadneš.',
    'Play': 'Igraj',
    'Continue · Level {n}': 'Nastavi · Nivo {n}',
    'Levels': 'Nivoi',
    'How to play': 'Kako se igra',
    'Previous chapter': 'Prethodno poglavlje',
    'Next chapter': 'Sledeće poglavlje',
    'Chapter {n}': 'Poglavlje {n}',
    'Still forgotten': 'Još uvek zaboravljeno',
    'Level {n}': 'Nivo {n}',
    'Level {n}, {name}': 'Nivo {n}, {name}',
    'Level {n}, locked': 'Nivo {n}, zaključan',
    '{found} of {total} memory fragments': 'fragmenti sećanja: {found} od {total}',
    'Back': 'Nazad',
    'Test: reset fragments': 'Test: poništi fragmente',
    'L{n}': 'N{n}',
    'All': 'Svi',
    'Paused': 'Pauza',
    'Resume': 'Nastavi',
    'Main menu': 'Glavni meni',
    'Leave level?': 'Napuštaš nivo?',
    'Stay': 'Ostani',
    'Leave': 'Napusti',
    'Level {n} complete': 'Nivo {n} je završen',
    'More of the city is still waiting to be remembered.': 'Veći deo grada još uvek čeka da ga se setiš.',
    'Play from Level 1': 'Igraj od prvog nivoa',
    'Turn your phone sideways': 'Okreni telefon vodoravno',
    'Orbbound is played in landscape.': 'Kugla sećanja se igra u vodoravnom položaju.',

    // Controls
    'Move': 'Kretanje',
    'Jump': 'Skok',
    'Throw': 'Bacanje',
    'Recall': 'Vraćanje',
    'A / D or ← / →': 'A / D ili ← / →',
    'Space, W or ↑ (hold to go higher)': 'Razmaknica, W ili ↑ (drži za viši skok)',
    'Aim with the mouse, left click': 'Nišani mišem, pa klikni levim tasterom',
    'Right click or E': 'Desni klik ili E',
    '◀ ▶ buttons': 'Dugmad ◀ ▶',
    'Jump button (hold to go higher)': 'Dugme „Skok” (drži za viši skok)',
    'Drag on the game to aim, let go to throw, or just tap to throw at that spot': 'Prevuci po ekranu da nanišaniš i pusti da baciš, ili samo dodirni mesto koje gađaš',
    'Tap the game while the orb is away': 'Dodirni ekran dok kugla nije kod tebe',
    'Move: A/D or ←/→ · Jump: Space, W or ↑ (hold to go higher) · Aim: mouse · Throw: left click · Recall: right click or E · M: mute · Esc: pause':
      'Kretanje: A/D ili ←/→ · Skok: razmaknica, W ili ↑ (drži za viši skok) · Nišanjenje: miš · Bacanje: levi klik · Vraćanje: desni klik ili E · M: zvuk · Esc: pauza',
    'Move left': 'Kreni levo',
    'Move right': 'Kreni desno',
    'Pause': 'Pauza',
    'Pause (Esc)': 'Pauza (Esc)',
    'Sound: on': 'Zvuk: uključen',
    'Sound: off': 'Zvuk: isključen',

    // How to play
    'No dotted path means the orb can\'t reach that spot.': 'Ako nema isprekidane putanje, kugla ne može da dosegne to mesto.',
    'A resting orb presses plates, lights hidden platforms and works as a step.': 'Kugla koja miruje pritiska ploče, otkriva skrivene platforme i služi kao stepenik.',
    'A thrown orb dazes mites, banishes shades and rings chimes.': 'Bačena kugla ošamućuje grinje, tera senke i oglašava zvona.',
    'Moths fly to a resting orb. Use it to lead them away.': 'Noćni leptiri lete ka kugli koja miruje. Iskoristi je da ih odmamiš.',
    'Rising air carries you up. A magpie steals an orb left lying too long.': 'Uzlazna struja vazduha nosi te uvis. Svraka krade kuglu koja predugo leži.',
    'One touch from spikes or a creature breaks you, even with the orb. You return to the nearest saved checkpoint.': 'Jedan dodir šiljka ili stvorenja razbija te, čak i kada je kugla kod tebe. Vraćaš se na najbližu sačuvanu kontrolnu tačku.',
    'Pass a light shrine, on foot or jumping, to save a checkpoint.': 'Prođi pored kamene svetiljke, peške ili u skoku, da sačuvaš kontrolnu tačku.',
    'A green door rises as you come near it.': 'Zelena vrata se podižu kada im priđeš.',

    // Chapter and level names
    'The Waking Road': 'Put buđenja',
    'The Sunken Archive': 'Potonula arhiva',
    'The Chime Gardens': 'Vrtovi zvona',
    'The Wind Stair': 'Stepenište vetra',

    // In the game
    'Checkpoint saved': 'Kontrolna tačka je sačuvana',

    // Signs, Level 1
    'Move and jump': 'Kreći se i skači',
    'Click to throw, E to call it back': 'Klikni da baciš, pritisni E da je vratiš',
    'Drag to throw, tap to call it back': 'Prevuci da baciš, dodirni da je vratiš',
    'Walk off the edge, then jump': 'Zakorači preko ivice, pa skoči',
    'Too high? Stand on your resting orb': 'Previsoko? Stani na kuglu koja miruje',
    'The plate opens the door': 'Ploča otvara vrata',
    'Who else can stand on it?': 'Ko još može da stane na nju?',
    'Press E to call your orb back': 'Pritisni E da vratiš kuglu',
    'Tap the screen to call your orb back': 'Dodirni ekran da vratiš kuglu',
    'Too far to jump.': 'Predaleko za skok.',
    'What can your light show you?': 'Šta ti tvoja svetlost može pokazati?',
    'The light moves with the orb': 'Svetlost prati kuglu',
    'One orb. Can it do two jobs at once?': 'Jedna kugla. Može li da obavi dva posla odjednom?',
    'Careful now.': 'Sada oprezno.',
    'One touch breaks you.': 'Jedan dodir te razbija.',
    'One last climb': 'Još samo jedan uspon',

    // Level 2
    'Something else is awake down here.': 'Ovde dole bdi još nešto.',
    'Throw your orb at it to daze it.': 'Gađaj je kuglom da je ošamutiš.',
    'This seal opens only for': 'Ovaj pečat popušta samo',
    'something heavy that stays still.': 'pod nečim teškim što miruje.',
    'A shade. It cannot bear the light': 'Senka. Ne podnosi svetlost',
    'of a resting orb.': 'kugle koja miruje.',
    'Or throw the orb right at it.': 'Ili baci kuglu pravo na nju.',
    'A dazed mite stays dazed': 'Ošamućena grinja ostaje ošamućena',
    'after you call your orb back.': 'i kada vratiš kuglu.',
    'Mites turn back from a resting orb.': 'Grinje se okreću pred kuglom koja miruje.',

    // Level 3
    'These gardens still ring.': 'Ovi vrtovi još uvek zvone.',
    'Strike the chime with your orb.': 'Udari zvono kuglom.',
    'Cross while it sings.': 'Pređi dok odzvanja.',
    'Moths. They love light': 'Noćni leptiri. Svetlost vole',
    'more than they love you.': 'više nego tebe.',
    'Hang your orb high.': 'Postavi kuglu visoko.',
    'Ring first. Then lure.': 'Prvo pozvoni. Onda namami.',
    'One throw. Two gifts.': 'Jedno bacanje. Dva dara.',
    'This chime is short. Run.': 'Ovo zvono kratko traje. Trči.',

    // Level 4
    'The stair breathes here.': 'Stepenište ovde diše.',
    'Step into the wind.': 'Zakorači u vetar.',
    'This wind sleeps': 'Ovaj vetar spava',
    'until something holds the plate.': 'dok nešto ne pritisne ploču.',
    'A magpie. It takes a light': 'Svraka. Odnosi svetlost koja',
    'left lying too long. Be quick.': 'predugo leži. Požuri.',
    'Shoo it with a throw first.': 'Prvo je oteraj bacanjem.',
    'Wake the wind. Move the moth.': 'Probudi vetar. Skloni leptira.',

    // Memories at the end of each level
    'Someone kept this light burning so you could find your way home.': 'Neko je čuvao ovu svetlost da bi ti pokazala put kući.',
    'You once taught this whole city to read by the light you carry.': 'Uz svetlost koju nosiš, ceo ovaj grad nekada je naučio da čita.',
    'Your sister hung these chimes so you would always know the way back.': 'Tvoja sestra je okačila ova zvona da uvek znaš put natrag.',
    'From the top of this stair you watched every window light up, one by one.': 'Sa vrha ovog stepeništa pred tvojim očima palili su se prozori, jedan po jedan.',

    // Memories from the fragments
    'Every dusk you walked this road with a long taper, waking the lamps one by one.': 'U svaki sumrak duga voštanica u tvojoj ruci budila je svetiljke na ovom putu, jednu po jednu.',
    'Children sat on these steps, and you held the light while they read.': 'Na ovim stepenicima deca su čitala, a svetlost je dolazila iz tvojih ruku.',
    'She tied the last chime too high on purpose, and laughed while you jumped.': 'Poslednje zvono namerno je okačila previsoko i smejala se tvojim skokovima.',
    'The wind on this stair once carried your laughter down to the whole street.': 'Vetar s ovog stepeništa nekada je raznosio tvoj smeh po celoj ulici.',
  };

  let lang = 'en';
  try { if (localStorage.getItem(KEY) === 'sr') lang = 'sr'; } catch {}

  function t(english, values) {
    const text = (lang === 'sr' && SR[english]) || english;
    return values ? text.replace(/\{(\w+)\}/g, (_, name) => values[name]) : text;
  }

  // The text written into the page itself. Each piece remembers its English.
  function apply() {
    document.documentElement.lang = lang === 'sr' ? 'sr-Latn' : 'en';
    for (const root of document.querySelectorAll('#menu, #rotate, #toolbar, #touch, .help')) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        node.english ??= node.nodeValue.trim();
        if (node.english) node.nodeValue = t(node.english);
      }
      for (const el of [root, ...root.querySelectorAll('[aria-label], [title]')]) {
        for (const name of ['aria-label', 'title']) {
          if (!el.hasAttribute(name)) continue;
          el.english ??= {};
          el.english[name] ??= el.getAttribute(name);
          el.setAttribute(name, t(el.english[name]));
        }
      }
    }
    for (const button of document.querySelectorAll('[data-lang]')) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    }
  }

  function set(next) {
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch {}
    apply();
  }

  return { t, apply, set };
})();
const t = i18n.t;
