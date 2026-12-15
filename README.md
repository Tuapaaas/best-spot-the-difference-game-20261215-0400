# Twin Lanterns — Spot the Difference

![Genre](https://img.shields.io/badge/genre-spot--the--difference-e8875a)
![Scenes](https://img.shields.io/badge/scenes-5-2e7d8c)
![Differences](https://img.shields.io/badge/differences-7%20per%20scene-7fb069)
![Offline](https://img.shields.io/badge/plays-offline-5d6e9e)
![License](https://img.shields.io/badge/license-MIT-e8b64c)

Two near-identical pictures hang side by side like twin lanterns. Seven
details differ between them — a shrunken sun, a missing gull, a lantern
gone dark. Find them all before the light runs out.

**Twin Lanterns** is a complete, original spot-the-difference game that
plays offline in a desktop browser from its own static files. Every scene
is painted procedurally with Canvas 2D (no image assets, no fonts, no
network requests) and every sound is synthesized live with WebAudio.

## The five scenes

| # | Scene | Mood |
|---|-------|------|
| 1 | **Harbor Dawn** | Sunrise, a lighthouse, bobbing boats and gulls |
| 2 | **Alchemist's Workshop** | Bubbling cauldron, spell book, moonlit window, a cat |
| 3 | **Forest Shrine** | Stone lanterns, fireflies, koi pond and an owl |
| 4 | **Night Market** | String lights, noodle and sweets stalls, balloons |
| 5 | **Observatory Roof** | Ringed planet, Milky Way, dome and telescopes |

Ambient life — twinkling stars, drifting clouds, shimmering water,
flickering lanterns, fireflies, chimney smoke — is synchronized between
the two panels, so the *only* differences are the seven that count.

## How to play

- Compare the **Original** (left) and **Twin** (right) pictures.
- **Click either picture** where you spot a difference. Correct finds get
  a green ring and check badge on *both* panels, a particle burst, a chime
  and floating points.
- Quick consecutive finds build a **combo multiplier** (up to ×5).
- A wrong click shakes the panel, flashes a red ✕, and costs **50 points
  and 5 seconds**.
- Each level gives **180 seconds** and **3 lantern hints** (a hint pulses
  a spotlight near a hidden difference and costs 75 points).
- Finish a level for a time bonus and up to **3 stars** (no mistakes and
  no hints earns all three). Stars and best scores are saved on your
  device; clearing all five scenes lights both lanterns.

## Controls

| Input | Action |
|-------|--------|
| Mouse click | Mark a difference on either picture |
| `M` or Lens button | Toggle the magnifying lens (2.1× zoom) |
| `H` or Hint button | Use a lantern hint |
| Arrow keys / `WASD` | Move the keyboard crosshair (Shift = faster) |
| `Tab` | Switch crosshair between pictures |
| `Enter` / `Space` | Mark at the crosshair |
| `P` | Pause / resume |
| `R` | Restart level |
| `Esc` | Back to the level menu |
| `1`–`5` | Pick a scene from the menu |

## Run it

Play in the browser with any static server, for example:

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through a local server of your choice. The
hand-in program copies `game/` and `screenshots/` to the output directory
and writes the judge's `dossier.json`:

```sh
mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

Deterministic screenshot setups are built in for reproducible renders:
`?shot=cover`, `?shot=play`, `?shot=level3`, `?shot=end` (see
`shots.json`).

## Tech

- Plain HTML + ES modules, **zero dependencies**, no build step.
- `game/src/scenes.js` — the five procedural scene painters; each takes an
  `alt` flag that flips exactly seven details for the twin panel.
- `game/src/main.js` — game state, HUD, markers, particles, lens, input,
  menus, pause / complete / game-over / campaign screens.
- `game/src/audio.js` — WebAudio oscillator sound effects.
- `main.ts` (Node 22, standard library only) + vendored
  `vendor/makefun-game.ts` for the dossier.

## License

MIT — see [LICENSE](LICENSE). All art, names and sounds are original to
this entry.
