# Toppleworks — Physics Sandbox

![make.fun best physics sandbox game](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)

A 3D physics sandbox workshop in the browser: stack crates, planks, beams, barrels and concrete blocks, freeze a tower in mid-air, then knock it down with a cannon, a thrown iron ball, or a chain of exploding barrels. Built for the make.fun bounty [Make the best physics sandbox game](https://make.fun/c/best-physics-sandbox-game-20261129-0300).

![make.fun rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/farisrzqs/best-physics-sandbox-game-20261129-0300/rank.svg)
![make.fun reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/farisrzqs/best-physics-sandbox-game-20261129-0300/reward.svg)

## Play

Open `game/index.html` through any static server (for example `node serve.ts`, then http://localhost:8080). The game runs offline in desktop Chrome with keyboard and mouse; every script is a file under `game/`.

- **Parts (keys 1–9, 0):** crate, plank, beam, steel barrel, rubber ball, iron ball, concrete block, ramp, wheel, explosive barrel. Each has its own weight, grip and bounce.
- **Tools:** Grab and throw (G), Cannon (C), Detonate (B), Freeze (F), Eraser (X).
- **Build precisely:** ghost preview, 0.5 m snap toggle, R rotates 45° (Shift+R 15°).
- **Camera:** right-drag orbits, wheel zooms, WASD/arrows pan.
- **Physics controls:** gravity slider 0–20 m/s², pause (Space), slow motion (T), freeze/release all, clear.
- **Presets:** Tower, Castle, Pyramid, Bridge, Domino run.
- **Challenges:** Topple the Golden Crate, Demolition Crew (70% of the Castle), Sky High (8 m for 3 s), Ring Shot. Stars are stored locally.

## Tech

- Rendering: three.js r187 (vendored minified under `game/vendor/`).
- Physics: Rapier 3D compat 0.21 (vendored minified, WASM inline, Apache-2.0 — see `game/vendor/RAPIER-LICENSE.txt`).
- Sound and textures are generated in code (WebAudio and canvas); there are no audio or image assets and no network requests.
- Hand-in: `node main.ts` copies `game/` and `screenshots/` to the output folder and writes `dossier.json` via `vendor/makefun-game.ts`.

## Layout

- `game/index.html` + `game/style.css` — workshop chrome (top bar, side panel, toolbar).
- `game/src/` — one job per file: `main.js` (boot + loop), `scene.js`, `camera.js`, `materials.js`, `physics-world.js`, `parts.js`, `spawner.js`, `builder.js`, `tools.js`, `presets.js`, `challenges.js`, `effects.js`, `sound.js`, `ui.js`, `shots.js` (deterministic screenshot scenes).
- `screenshots/` — four live renders: collapse, build, flight, challenge.
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `LICENSE` — hand-in program and local server.

## License

MIT (see `LICENSE`). Vendored libraries keep their own licenses.
