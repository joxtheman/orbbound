// Every value you can tune. Units are pixels and seconds.
// To make a slider value permanent, change its default here.
const SETTINGS = [
  // key            label                    default  min   max  step
  ['runSpeed',      'Run speed',                260,   100,  500,  10],
  ['groundAccel',   'Ground acceleration',     2400,   400, 6000, 100],
  ['groundDecel',   'Ground braking',          2800,   400, 6000, 100],
  ['airAccel',      'Air control',             1600,     0, 6000, 100],
  ['jumpHeight',    'Jump height',              120,    40,  220,   5],
  ['timeToApex',    'Time to jump peak',       0.36,  0.15,  0.7, 0.01],
  ['fallGravity',   'Fall gravity multiplier',  1.5,     1,    3, 0.1],
  ['releaseGravity','Early release multiplier', 2.5,     1,    5, 0.1],
  ['maxFallSpeed',  'Max fall speed',           900,   300, 1600,  50],
  ['coyoteTime',    'Coyote time',              0.1,     0,  0.3, 0.01],
  ['jumpBuffer',    'Jump buffer',             0.12,     0,  0.3, 0.01],
  ['lightRadius',   'Orb light radius',         130,    60,  300,  10],
  ['throwRange',    'Throw range',              380,   100,  700,  10],
  ['throwSpeed',    'Max throw strength',       1100,   300, 1500,  10],
  ['orbGravity',    'Orb gravity',             1400,   400, 3000, 100],
  ['orbBounce',     'Orb bounciness',           0.2,     0,  0.8, 0.05],
  ['orbRollFriction','Orb roll friction',      3000,   100, 3000, 100],
  ['recallSpeed',   'Recall speed',            1100,   400, 2400, 100],
];

const config = Object.fromEntries(SETTINGS.map(([key, , value]) => [key, value]));
