// How the hero and the orb move. Units are pixels and seconds.
const config = {
  runSpeed: 260,
  groundAccel: 2400,
  groundDecel: 2800,
  airAccel: 1600,
  jumpHeight: 120,
  timeToApex: 0.36,      // time to the top of a jump
  fallGravity: 1.5,      // gravity multiplier while falling
  releaseGravity: 2.5,   // and after letting go of jump early
  maxFallSpeed: 900,
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  lightRadius: 130,      // light of a resting orb
  throwRange: 380,
  throwSpeed: 1100,      // strongest possible throw
  orbGravity: 1400,
  orbBounce: 0.2,
  orbRollFriction: 3000,
  recallSpeed: 1100,
};
