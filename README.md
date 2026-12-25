# Orbbound

A small 2D puzzle platformer prototype for the web. A hero carries a glowing orb that holds forgotten memories. The orb is their light, their tool and their only protection: throwing it creates possibilities, but leaves the hero vulnerable.

Four levels. Level 2 adds mites and shades, Level 3 chimes and moths, and Level 4 wind and magpies. The first teaches the orb in four short rooms:

1. Learn to move and throw.
2. Leave the orb on a switch and go through without it.
3. Use the orb's light to reveal a hidden path.
4. Combine all three and recover a memory fragment.

**[Play it in your browser](https://joxtheman.github.io/orbbound/)**

## Run it

Open `index.html` in a browser, or serve the folder with [Node.js](https://nodejs.org):

```
node serve.js
```

Then visit http://127.0.0.1:5173. There is nothing to install or build.

## Controls

| Action | Input |
|---|---|
| Move | A / D or left / right arrows |
| Jump (hold to go higher) | Space, W or up arrow |
| Aim | Mouse |
| Throw the orb | Left click |
| Recall the orb | Right click or E |
| Mute | M |
| Pause | Esc |

On a phone, hold it sideways: use the on-screen buttons to move and jump, drag on the game to aim and let go to throw, then tap the game to call the orb back.

## Levels

Levels are grouped in chapters of ten. The level map in the main menu opens each one once you have reached it.

## Files

| File | Contents |
|---|---|
| `src/config.js` | Movement and throwing values |
| `src/level.js` | Level layouts and checkpoints |
| `src/enemies.js` | Mites, shades, moths and magpies |
| `src/player.js` | Movement, jumping and death |
| `src/orb.js` | Aiming, throwing and recall |
| `src/objects.js` | Switches, doors and hidden platforms |
| `src/art.js` | All drawing, generated in code |
| `src/sound.js` | Sound effects and ambience, generated in code |
| `src/debris.js` | The death effect |
| `src/menu.js` | Main menu, level map and pausing |
| `src/input.js`, `src/main.js` | Controls and game loop |
