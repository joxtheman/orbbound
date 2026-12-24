// Switches and doors, built from the data in level.js.
// A switch is held down by the hero or by a resting orb.
// A closed door is added to level.solids, so everything collides with it.
// So is a hidden platform while the light of a resting orb touches it.
const objects = {
  switches: level.switches.map((rect) => ({ rect, pressed: false })),
  doors: level.doors.map((d) => ({ rect: d.rect, switchIndex: d.switchIndex, open: false })),

  hidden: level.hidden.map((rect) => ({ rect, lit: false })),

  memoryFound: false,

  update() {
    if (playerOverlaps(level.memory.rect)) this.memoryFound = true;

    for (const s of this.switches) {
      s.pressed = playerOverlaps(s.rect) ||
                  (orb.state === 'resting' && touches(orb, ...s.rect));
    }
    for (const door of this.doors) {
      // Never close on top of the hero.
      door.open = this.switches[door.switchIndex].pressed ||
                  (door.open && playerOverlaps(door.rect));
      setSolid(door.rect, !door.open);
    }
    for (const p of this.hidden) {
      p.lit = orb.state === 'resting' && lightReaches(p.rect);
      // Don't appear inside the hero; wait until they are clear.
      const solid = p.lit && (level.solids.includes(p.rect) || !playerOverlaps(p.rect));
      setSolid(p.rect, solid);
    }
  },
};

function setSolid(rect, solid) {
  const index = level.solids.indexOf(rect);
  if (solid && index < 0) level.solids.push(rect);
  if (!solid && index >= 0) level.solids.splice(index, 1);
}

// Is any part of the rectangle within the orb's light?
function lightReaches([x, y, w, h]) {
  const nearestX = Math.max(x, Math.min(orb.x, x + w));
  const nearestY = Math.max(y, Math.min(orb.y, y + h));
  return Math.hypot(orb.x - nearestX, orb.y - nearestY) <= config.lightRadius;
}

function playerOverlaps([x, y, w, h]) {
  return !player.dead && player.x < x + w && player.x + player.w > x &&
         player.y < y + h && player.y + player.h > y;
}
