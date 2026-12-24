# Orbbound

A small 2D puzzle platformer prototype for the web. A hero carries a glowing orb that holds forgotten memories. The orb is their light, their tool and their only protection: throwing it creates possibilities, but leaves the hero vulnerable.

One level, four short rooms:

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
| Back to checkpoint | R |
| Mute | M |
| Menu | Esc |

On a phone, hold it sideways: use the on-screen buttons to move and jump, drag on the game to aim and let go to throw, then tap the game to call the orb back.

## Tuning

The **Tuning** button opens a panel with sliders for movement and throwing. Changes are saved in your browser and override the defaults in `src/config.js` until you press **Reset to defaults**.

## Files

| File | Contents |
|---|---|
| `src/config.js` | Default tuning values |
| `src/level.js` | Level layout and checkpoints |
| `src/player.js` | Movement, jumping and death |
| `src/orb.js` | Aiming, throwing and recall |
| `src/objects.js` | Switches, doors and hidden platforms |
| `src/art.js` | All drawing, generated in code |
| `src/sound.js` | Sound effects and ambience, generated in code |
| `src/debris.js` | The death effect |
| `src/menu.js` | Main menu, toolbar and pausing |
| `src/input.js`, `src/tuning.js`, `src/main.js` | Controls, tuning panel and game loop |
