# OVERDRIVE

[Play the Night Circuit](https://godfathervedu-oss.github.io/overdrive-arcade-3d/)

Select a mode and variant, then Play. The clock starts with movement, jump or action. On phones, rotate to landscape and push the left stick up to accelerate. Use Settings to swap sides, reposition controls, adjust steering and chase distance, or mix music, ambience and effects. Audio starts on a tap or click.

| Input | Action |
|---|---|
| WASD / arrows | Steer and accelerate; down brakes then reverses |
| Space | Jump; release before the next jump |
| E / left click | Trick, spin or fire. Move the mouse to aim in Rift. Touch fire auto-targets. |
| Shift | Drift or hold shield; let it recharge |
| Escape / P / O | Pause or resume / pause or resume / settings |
| Standard gamepad | Left stick, bottom face jump, left face action, right face drift/shield; use pointer for menus |

- **Flowstate** — Skate, snowboard, ski or hover. Hold Trick over a rail or spin in midair. Release near a full turn and center your steering to land cleanly. Earn 1,000 points in 60 seconds or by the finish.
- **Overdrive** — Cross eight gates and finish in 45 seconds. Stunt instead requires 2,400 points. Green strips boost and violet shortcuts skip a section.
- **Rift Arena** — Hold the cyan circle uncontested for 20 seconds total. Pink opponents respawn after two seconds. In Duo, a cyan bot helps you. The higher score wins at timeout.
- **Mayhem** — Finish the sprint with health left or stay inside the shrinking red lines for 40 seconds while avoiding rotating bars. Pink pads launch you, ice reduces grip.
- **Make & Play** — Tap an empty grid cell to place, drag a piece to move it, rotate or remove the selection. Test drives run bottom to top. Save overwrites one local slot. Export JSON for more courses. Example: `[{"type":"Ramp","x":0,"s":20,"r":0}]`. Up to 72 pieces; integer lateral x −12…12, forward s 6…112 and rotation r 0…3 quarter turns. Import validates the fields. Pieces may overlap; keep a clear driving lane.

The profile tracks local results per variant and unlocks mint paint after three completed sessions. Browser storage is origin-specific. If storage is blocked, export your course before leaving.

## Build and publish

Use Node 24. Run `npm ci`, then `npm run dev`. `npm run build` generates `dist/` with relative URLs. Serve it over HTTP with `npm run preview`; opening the source HTML directly from disk does not resolve modules. GitHub Settings → Pages → GitHub Actions enables `.github/workflows/pages.yml` on pushes to main. No deployment credentials belong in the repo.

Run `node simulation.mjs` for deterministic challenge completions. For the production browser smoke test, leave preview running and run `node check.mjs` in a second terminal with Chromium installed (`CHROME` overrides its path; `URL_GAME` selects another deployment). Tests cover mode entry, controls, storage, editor, viewport rotation and touch input.

## Rendering and compatibility

Requires WebGL 2, ES modules and modern pointer events. Fullscreen depends on browser support. Start on Low for older phones. Low disables dynamic shadows; Medium, High and Ultra use 512, 1024 and 2048 shadow maps. Adaptive resolution changes pixel ratio based on measured frame rate. The overlay reports the rendered frame interval, draw calls and triangles. City and road geometry use instancing, obstacle visibility is range-limited and sparks use a fixed pool. Lighting uses a 1K HDR, soft contact shadows and glow sprites instead of full-screen SSAO and bloom. No 60 FPS guarantee. Physical mobile devices and controllers still need field testing.

`src/game.js` contains the simulation, `world.js` and `models.js` the scene, `main.js` the UI and frame loop. Input, editor, persistence, network transport and audio are separate modules. See [credits](ASSET_CREDITS.md).

## Optional online service

This release runs locally against AI. `src/network.js` exports a WebSocket adapter, disabled by default. GitHub Pages serves only the client. For a free local development setup, run a separate Node service with `ws` on localhost:8080. Implement the protocol below before exposing online controls. Production needs a reachable WSS endpoint and server-side identity and room storage; there is no hosted service included.

1. Create `new Rooms('ws://localhost:8080')`, subscribe to `ready`, `joined` and `snapshot`, then call `connect()`. On ready send `queue(mode)`, `host(mode)` or `join(code)`. Each message is `{type,seq,payload}`. The server pairs compatible queues or issues an expiring private room code. Authorize `friendRequest` and `invite` against authenticated user IDs.
2. Return `{type:'joined',ticket,code}`. Accept only sequenced bounded inputs, enforce cooldowns and simulate positions, hits, finish and scores server-side. Broadcast `{type:'snapshot',tick,players,score}` at 15–20 Hz. A future online UI must interpolate remote players and reconcile predicted movement with server snapshots.
3. The adapter retries with exponential backoff and sends `resume` with a ticket and last tick. Reserve seats briefly, validate and rotate reconnect tickets and return a fresh snapshot. Explicit `close()` stops retries. Keep secrets on the server, validate origins, and limit message rates and sizes.
