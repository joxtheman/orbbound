// All levels. Rectangles are [x, y, width, height] in pixels, rooms run left to right.

// Level 1: the orb. Move, throw, press plates, reveal paths.
const LEVEL_1 = {
  name: 'The Waking Road',
  deadlyFalls: true, // a long enough fall breaks the hero
  width: 5640,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],     // left wall
    [0, 440, 480, 100],    // start floor
    [300, 400, 80, 40],    // small step
    [600, 440, 360, 100],  // floor after the first gap (120 px)
    [760, 360, 200, 80],   // ledge
    [880, 280, 80, 80],    // high ledge
    [1110, 440, 330, 100], // floor after the wide gap (150 px)
    [1300, 300, 140, 140], // tall ledge (140 px): needs the orb as a step
    // Room 2
    [1440, 440, 960, 100], // floor
    [1920, -600, 60, 940], // wall above the door, too tall to climb
    // Room 3: two pits, each too wide to cross without the hidden platforms
    [2400, 440, 200, 100], // entry floor
    [3080, 440, 160, 100], // safe island
    [3720, 440, 240, 100], // far side
    // Room 4: everything together
    [3960, 440, 200, 100], // entry floor
    [4410, 440, 100, 100], // pedestal in the middle of the pit
    [4720, 440, 920, 100], // far floor
    [4885, -600, 60, 940], // wall above the second door
    [5420, 300, 220, 140], // last ledge: needs the orb as a step
    [5640, 0, 40, 540],    // right wall
    // The tower: an optional climb between the first door and the pits. Its two
    // walls and roof keep it from being a way past anything.
    [2390, -600, 40, 840], // right wall; the floor passes under it
    [1980, -380, 410, 60], // roof
    [2270, 280, 120, 30],  // too high without the orb as a step
    [1980, 130, 130, 30],  // needs the orb as a step in mid-air
    [1980, -140, 240, 30], // the top
  ],
  // Inside these sides the view follows the hero upwards, this far at most.
  climb: { left: 1980, right: 2390, height: 320 },
  // Pressure plates, and the doors they open (switchIndex points into this list).
  switches: [[1620, 432, 60, 8], [4435, 432, 50, 8]],
  doors: [
    { rect: [1935, 340, 30, 100], switchIndex: 0 },
    { rect: [4900, 340, 30, 100], switchIndex: 1 },
  ],
  hazards: [[4790, 428, 60, 12], [5250, 428, 60, 12]], // spikes
  memory: {
    rect: [5550, 268, 20, 24],
    text: 'Someone kept this light burning so you could find your way home.',
  },
  // Platforms that only exist inside the light of a resting orb.
  hidden: [
    [2720, 440, 80, 16],
    [2890, 440, 80, 16],
    [3350, 390, 80, 16],
    [3530, 360, 80, 16],
    [4250, 440, 90, 16], // both are lit by an orb resting on the pedestal
    [4580, 440, 90, 16],
    [3870, 340, 80, 16], // a secret way up to the third memory fragment
    [3765, 240, 80, 16],
    [2180, 40, 80, 16],   // up the tower: lit by an orb hung between them
    [2300, -50, 80, 16],
  ],
  // Optional finds, off the main path: the centre of each, and what all of them
  // together bring back.
  fragments: {
    spots: [[920, 80], [2030, -172], [3800, 130]], // early, up the tower, past the pits
    text: 'Every dusk you walked this road with a long taper, waking the lamps one by one.',
  },
  checkpoints: [
    { x: 2050, y: 440 }, // at the foot of the tower
    { x: 3990, y: 440 }, // before the final puzzle
  ],
  signs: [
    { x: 40, y: 300, text: 'Move and jump' },
    { x: 40, y: 330, text: 'Click to throw, E to call it back', touch: 'Drag to throw, tap to call it back' },
    { x: 470, y: 240, text: 'Walk off the edge, then jump' },
    { x: 1130, y: 240, text: 'Too high? Stand on your resting orb' },
    { x: 1500, y: 260, text: 'The plate opens the door' },
    { x: 1500, y: 290, text: 'Who else can stand on it?' },
    { x: 2020, y: 300, text: 'Press E to call your orb back', touch: 'Tap the screen to call your orb back' },
    { x: 2440, y: 230, text: 'Too far to jump.' },
    { x: 2440, y: 260, text: 'What can your light show you?' },
    { x: 3090, y: 230, text: 'The light moves with the orb' },
    { x: 3970, y: 230, text: 'One orb. Can it do two jobs at once?' },
    { x: 4700, y: 230, text: 'Careful now.' },
    { x: 4700, y: 255, text: 'One touch breaks you.' },
    { x: 5220, y: 220, text: 'One last climb' },
  ],
};

// Level 2: creatures. Daze mites, borrow their weight, hold shades back with light.
const LEVEL_2 = {
  name: 'The Sunken Archive',
  theme: {
    sky: ['#1c1430', '#4a3a63', '#241b38'],
    far: '#564a78', window: '#453b62',
    stone: '#3c3260', line: '#2a2244', mark: '#b39ad0',
    ground: ['#6a5a8a', '#3b3058'],
    moss: '#4f8f96', mossTop: '#b8f4ee',
  },
  width: 5600,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: meet the mite
    [0, 440, 1150, 100],
    [480, 400, 40, 40], [940, 400, 40, 40], // its pen
    // Room 2: the still seal
    [1290, 440, 1510, 100],
    [1640, 400, 40, 40], [2080, 400, 40, 40],
    [2355, -600, 60, 940],
    // Room 3: the shade over two pits
    [3060, 440, 130, 100], // island
    // Room 4: everything together
    [3450, 440, 2150, 100],
    [4030, 400, 40, 40], [4500, 400, 40, 40],
    [4725, -600, 60, 940],
    [5200, 300, 400, 140], // last ledge: needs the orb as a step
    [5600, 0, 40, 540],
  ],
  switches: [[1840, 432, 80, 8], [4240, 432, 80, 8]],
  stillSeals: [0, 1], // these open only for a dazed mite
  doors: [
    { rect: [2370, 340, 30, 100], switchIndex: 0 },
    { rect: [4740, 340, 30, 100], switchIndex: 1 },
  ],
  hazards: [[1470, 428, 60, 12], [3800, 428, 60, 12]], // spikes
  hidden: [[2890, 440, 90, 16], [3280, 440, 90, 16]],
  mites: [
    { x: 760, floor: 440, range: [530, 930] },
    { x: 1980, floor: 440, range: [1690, 2070] },
    { x: 4400, floor: 440, range: [4080, 4490] },
    { x: 5080, floor: 440, range: [4870, 5200] }, // out to the lantern
  ],
  shades: [
    { x: 3300, y: 300, range: [2640, 3640] },
    { x: 4420, y: 240, range: [3940, 4700] },
  ],
  memory: {
    rect: [5500, 268, 20, 24],
    text: 'You once taught this whole city to read by the light you carry.',
  },
  checkpoints: [
    { x: 2600, y: 440 }, // before the shade, clear of the door
    { x: 3660, y: 440 }, // before the final puzzle
    { x: 4815, y: 440 }, // before the last mite, clear of the door and its patrol
  ],
  signs: [
    { x: 40, y: 345, text: 'Something else is awake down here.' },
    { x: 500, y: 250, text: 'Throw your orb at it to daze it.' },
    { x: 1360, y: 230, text: 'This seal opens only for' },
    { x: 1360, y: 255, text: 'something heavy that stays still.' },
    { x: 2480, y: 230, text: 'A shade. It cannot bear the light' },
    { x: 2480, y: 255, text: 'of a resting orb.' },
    { x: 2480, y: 290, text: 'Or throw the orb right at it.' },
    { x: 3660, y: 230, text: 'A dazed mite stays dazed' },
    { x: 3660, y: 255, text: 'after you call your orb back.' },
    { x: 4830, y: 200, text: 'Mites turn back from a resting orb.' },
  ],
};

// Level 3: strike chimes to raise bridges, and use your light to lure moths.
const LEVEL_3 = {
  name: 'The Chime Gardens',
  theme: {
    sky: ['#0f2430', '#2f6163', '#173038'],
    far: '#3f7a72', window: '#32645f',
    stone: '#2b4a4c', line: '#1c3335', mark: '#d9c48a',
    ground: ['#587a68', '#2d463e'],
    moss: '#a8893f', mossTop: '#f3dc92',
  },
  width: 5500,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: meet the chime
    [0, 440, 600, 100],
    // Room 2: meet the moth, in a passage too low to jump it
    [1040, 440, 1180, 100],
    [1500, -600, 200, 940],
    // Rooms 3 and 4
    [2660, 440, 1840, 100],
    [3860, 300, 80, 14],     // perch, high above the floor
    [4245, -600, 60, 940],   // wall above the door
    // Last crossing
    [4940, 440, 560, 100],
    [5100, 300, 400, 140],
    [5500, 0, 40, 540],
  ],
  switches: [[3875, 292, 50, 8]],
  doors: [{ rect: [4260, 340, 30, 100], switchIndex: 0 }],
  hazards: [[3000, 428, 60, 12]], // spikes
  hidden: [],
  // A struck chime holds its bridge up for `time` seconds.
  chimes: [
    { x: 820, y: 290, time: 4, bridge: [600, 440, 440, 14] },
    { x: 2440, y: 250, time: 4, bridge: [2220, 440, 440, 14] },
    { x: 4720, y: 260, time: 2.7, bridge: [4500, 440, 440, 14] },
  ],
  moths: [
    // `top` makes a swarm: a cloud from that height down to the floor.
    { x: 1600, top: 340, floor: 440, range: [1520, 1680] },
    { x: 2440, top: 250, floor: 440, range: [2320, 2560] },
    { x: 4120, top: 250, floor: 440, range: [4040, 4228] }, // right up to the door
  ],
  memory: {
    rect: [5400, 268, 20, 24],
    text: 'Your sister hung these chimes so you would always know the way back.',
  },
  checkpoints: [
    { x: 2050, y: 440 }, // before the moth on the bridge
    { x: 4465, y: 440 }, // before the last crossing
  ],
  signs: [
    { x: 40, y: 300, text: 'These gardens still ring.' },
    { x: 360, y: 210, text: 'Strike the chime with your orb.' },
    { x: 360, y: 235, text: 'Cross while it sings.' },
    { x: 1100, y: 230, text: 'Moths. They love light' },
    { x: 1100, y: 255, text: 'more than they love you.' },
    { x: 1100, y: 290, text: 'Hang your orb high.' },
    { x: 1950, y: 210, text: 'Ring first. Then lure.' },
    { x: 3560, y: 230, text: 'One throw. Two gifts.' },
    { x: 4330, y: 200, text: 'This chime is short. Run.' },
  ],
};

// Level 4: ride the wind, and don't leave your orb where the magpie can see it.
const LEVEL_4 = {
  name: 'The Wind Stair',
  theme: {
    sky: ['#2a1a2e', '#a35d6a', '#3a2438'],
    far: '#7d5570', window: '#66445d',
    stone: '#4c3a52', line: '#33263a', mark: '#f0c2b0',
    ground: ['#8a6a78', '#4a3648'],
    moss: '#b9776a', mossTop: '#ffd2bd',
  },
  width: 5400,
  height: 540,
  spawn: { x: 80, y: 400 },
  solids: [
    [-40, 0, 40, 540],
    // Room 1: meet the wind
    [0, 440, 700, 100],
    [700, 240, 320, 300],    // too high to jump
    // Room 2: wind that needs a plate
    [1020, 440, 1100, 100],
    // Room 3: meet the magpie
    [2560, 440, 940, 100],
    [3245, -600, 60, 940],   // wall above the door
    // Rooms 4 and 5
    [3960, 440, 940, 100],
    [4900, 200, 500, 340],   // the top of the stair
    [5400, 0, 40, 540],
  ],
  // The last two are for the way back: one beside each pit wind, on its far side.
  switches: [[1850, 432, 60, 8], [3075, 432, 60, 8], [3360, 432, 60, 8],
             [2810, 432, 60, 8], [3975, 432, 60, 8]],
  doors: [{ rect: [3260, 340, 30, 100], switchIndex: 1 }],
  hazards: [[1450, 428, 60, 12]], // spikes, jumpable both ways
  hidden: [],
  // Shafts of rising air. One with `plates` or a `chime` only blows while
  // one of them is held down, or it is ringing.
  vents: [
    { rect: [610, 180, 90, 260] },
    { rect: [2230, 190, 220, 350], plates: [0, 3] },
    { rect: [3610, 180, 240, 360], plates: [2, 4] }, // the same gap to both ledges
    { rect: [4780, 140, 120, 300], chime: 0 },
  ],
  chimes: [{ x: 4600, y: 270, time: 8 }],
  magpies: [
    { x: 2945, y: 220, sight: 320 },
    { x: 3690, y: 170, sight: 480 }, // in reach of a throw from either ledge
  ],
  moths: [{ x: 4830, y: 300, range: [4800, 4870] }],
  memory: {
    rect: [5300, 168, 20, 24],
    text: 'From the top of this stair you watched every window light up, one by one.',
  },
  checkpoints: [
    { x: 2650, y: 440 }, // before the magpie
    { x: 3465, y: 440 }, // before the stolen wind
    { x: 4050, y: 440 }, // before the last climb
  ],
  signs: [
    { x: 40, y: 300, text: 'The stair breathes here.' },
    { x: 380, y: 160, text: 'Step into the wind.' },
    { x: 1600, y: 230, text: 'This wind sleeps' },
    { x: 1600, y: 255, text: 'until something holds the plate.' },
    { x: 2640, y: 180, text: 'A magpie. It takes a light' },
    { x: 2640, y: 205, text: 'left lying too long. Be quick.' },
    { x: 3330, y: 230, text: 'Shoo it with a throw first.' },
    { x: 4120, y: 230, text: 'Wake the wind. Move the moth.' },
  ],
};

// Fragments are never left near a level's door. `memory.rect` marks the ledge
// the door stands on; its text is read once the door has opened.
// The optional climbs in Levels 2 to 4: the same walled shaft as Level 1's,
// 410 px wide from x, each with its own twist. `mirror` swaps left and right.
function towerAt(x, mirror = false) {
  const at = (dx, y, w, h) => [x + (mirror ? 410 - dx - w : dx), y, w, h];
  return {
    at,
    walls: [[x - 40, -600, 40, 840], [x + 410, -600, 40, 840], [x, -380, 410, 60]],
    first: at(290, 280, 120, 30), // needs the orb as a step
    second: at(0, 130, 130, 30),
    top: at(0, -140, 240, 30),
    steps: [at(200, 40, 80, 16), at(320, -50, 80, 16)],
    climb: { left: x, right: x + 410, height: 320 },
    spot: [at(30, -172, 40, 0)[0] + 20, -172],
  };
}

// Level 2: mirrored, right at the start.
const tower2 = towerAt(50, true);
LEVEL_2.solids.push(...tower2.walls, tower2.first, tower2.second, tower2.top);
LEVEL_2.hidden.push(...tower2.steps);
LEVEL_2.climb = tower2.climb;
// Fragments: up the tower, low over spikes, high over the island the shade patrols.
LEVEL_2.fragments = {
  spots: [tower2.spot, [1500, 345], [3125, 190]],
  text: 'Children sat on these steps, and you held the light while they read.',
};

// Level 3: the first hidden step is a chime's bridge, so the climb is timed.
const tower3 = towerAt(3090);
LEVEL_3.solids.push(...tower3.walls, tower3.first, tower3.second, tower3.top);
LEVEL_3.hidden.push(tower3.steps[1]);
LEVEL_3.chimes.push({ x: 3450, y: 60, time: 4, bridge: tower3.steps[0], step: true });
LEVEL_3.climb = tower3.climb;
LEVEL_3.checkpoints.push({ x: 3110, y: 440 }); // at the foot of the tower
LEVEL_3.fragments = {
  spots: [[3900, 60], tower3.spot, [1900, 190]], // high above the perch, up the tower, by the first swarm
  text: 'She tied the last chime too high on purpose, and laughed while you jumped.',
};

// Level 4: a plate wakes a wind that carries you to the second ledge.
const tower4 = towerAt(1130);
LEVEL_4.solids.push(...tower4.walls, tower4.second, tower4.top);
LEVEL_4.hidden.push(...tower4.steps);
LEVEL_4.vents.push({ rect: tower4.at(140, 120, 90, 320), plates: [LEVEL_4.switches.length] });
LEVEL_4.switches.push([1170, 432, 60, 8]);
LEVEL_4.climb = tower4.climb;
LEVEL_4.checkpoints.push({ x: 1380, y: 440 }); // at the foot of the tower
LEVEL_4.fragments = {
  spots: [tower4.spot, [4000, 190], [2945, 220]], // the last is in the first magpie's beak
  held: { spot: 2, magpie: 0 }, // daze that bird to make it drop it
  text: 'The wind on this stair once carried your laughter down to the whole street.',
};

const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4];

// Checkpoints stand well apart, a screen or so at the least, and are kept in the
// order they are met: the last one greets a hero who walks back into a level.
for (const data of LEVELS) data.checkpoints.sort((a, b) => a.x - b.x);

// Room at every far end for the great door (see gate.js): the last ledge runs
// on and the right wall moves out.
const GATE_ROOM = 120;
for (const data of LEVELS) {
  const end = data.width;
  data.width += GATE_ROOM;
  data.solids = data.solids.map(([x, y, w, h]) =>
    x === end ? [x + GATE_ROOM, y, w, h] : x + w === end ? [x, y, w + GATE_ROOM, h] : [x, y, w, h]);
}

// The level being played. loadLevel fills it with a fresh copy.
const level = {};
function loadLevel(index) {
  Object.assign(level, { theme: {}, mites: [], shades: [], moths: [], chimes: [], vents: [], magpies: [], stillSeals: [], fragments: null, climb: null, deadlyFalls: false }, LEVELS[index],
    { index, solids: [...LEVELS[index].solids] }); // doors add to solids, so copy it
}
loadLevel(0);
