// Grey-box level. Rectangles are [x, y, width, height] in pixels.
// Four rooms, left to right.
const level = {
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
  ],
  // Pressure plates, and the doors they open (switchIndex points into this list).
  switches: [[1620, 432, 60, 8], [4435, 432, 50, 8]],
  doors: [
    { rect: [1935, 340, 30, 100], switchIndex: 0 },
    { rect: [4900, 340, 30, 100], switchIndex: 1 },
  ],
  hazards: [[4790, 428, 60, 12]], // spikes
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
  ],
  checkpoints: [
    { x: 620, y: 440 },
    { x: 1130, y: 440 },
    { x: 1470, y: 440 }, // room 2 start
    { x: 2000, y: 440 }, // past the door
    { x: 2430, y: 440 }, // room 3 start
    { x: 3110, y: 440 }, // island
    { x: 3750, y: 440 }, // room 3 end
    { x: 3990, y: 440 }, // room 4 start
    { x: 4960, y: 440 }, // past the last door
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
    { x: 4700, y: 230, text: 'Without your orb,' },
    { x: 4700, y: 255, text: 'one touch sends you back' },
    { x: 5220, y: 220, text: 'One last climb' },
  ],
};
