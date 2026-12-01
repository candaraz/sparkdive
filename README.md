# SPARKDIVE

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/candaraz/sparkdive/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

SPARKDIVE is an arcade game about a lone cyan spark diving through a glowing indigo crystal cavern. Rings rise toward you in readable patterns that keep escalating — singles, staggered pairs, drifting rings, overlapping double rings with one narrow shared gap, then faster streams. There is one rule: thread every ring. Each miss costs one of your three lives, while holding SPACE or the mouse button dives faster, doubles the next ring's points, and leaves you less time to react. Narrow gold rings are worth triple. Score rises with the wave, the cavern gets denser, and the whole game is drawn and synthesized in code with no assets and no network requests.

## How to play

- **Steer:** arrow keys or move the mouse.
- **Dive:** hold **SPACE** or hold the mouse button. Diving speeds up the rings and doubles ring points (`DIVE x2`).
- **Gold rings:** narrow and bright gold — thread one for triple points (`GOLD RING x3`).
- **Lives:** three spark icons. A missed ring turns red, flashes `MISSED RING`, and costs one.
- **Restart:** press **R** on the game-over screen to dive straight back into wave 1.

## Run it

The game is static files under `game/` with no build step. Serve that folder with any static HTTP server, for example:

```sh
node serve.ts
```

Then open <http://localhost:8080>. `SPARKDIVE` runs in a desktop browser at 1280×720.

## Screenshot states

The page accepts reproducible query states:

- `?shot=start` — title screen
- `?shot=play` — live mid-wave play
- `?shot=gold` — a gold-ring x3 moment
- `?shot=wave` — a wave banner with the pattern on screen
- `?shot=gameover` — the game-over screen with a final score

Add `&seed=N` to replay the same run. Normal play with no query is unaffected.
