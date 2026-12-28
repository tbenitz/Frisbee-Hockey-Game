# IMPACT — Ultimate Disc League

[Play the exhibition on GitHub Pages](https://tbenitz.github.io/Frisbee-Hockey-Game/)

Six per side, one disc, live boards. In Broadcast, the home team attacks to the right. Pick two clubs and press **Play exhibition**. For a quick introduction, set the quarter length to 30 seconds in **Match setup**. The default is four five-minute quarters with sudden death if tied. Choose **AI vs AI** to watch a match.

## Scoring

| Play | Default points |
| --- | ---: |
| Throw through the goal | 3 |
| Release from at least 15 m out | 5 |
| Carry across the colored end line | 2 |
| Convert a penalty after a late check | 2 |

Rebounds remain in play. A throw over the boards above 3.65 m gives the opposition a sideline restart. Catching in reach is automatic. Pressure, speed, height and the receiver's skills affect the result. On a loose disc, jump or dive to extend your reach. After a score the conceding side restarts from center. Adjust all four values in **Match setup → Scoring**.

## Controls

| Key or button | Action |
| --- | --- |
| WASD, Shift | Move relative to the camera, sprint |
| Mouse, left click | Point at a teammate and release a pass. Hold to charge |
| Alt | Hold for free aim |
| Right click | Shoot toward the goal. Aim for a corner |
| R | Cycle quick, power, forehand, backhand, lob, skip, precision, overhead and shot |
| Space, F, C | Jump or catch, dive, dodge |
| E | Check the carrier. Late contact can give up a penalty |
| Q, G | Switch field player, take over the goalkeeper |
| V, M | Cycle camera, toggle tactical map |
| Ctrl + drag, wheel | Orbit and zoom in Free view |
| H | Replay the last few seconds |
| Enter | Skip presentation or leave a replay |
| Esc | Pause or return |

Change bindings under **Controls**. On a standard gamepad, use the left stick to run and right stick to aim. A passes, B checks, X jumps, Y dives, LB switches and RB cycles throws. LT sprints and RT shoots. Press the left stick to dodge or the right stick for keeper control.

Choose **Athletes** to inspect the actual roster meshes, rotate them or preview actions. The first release focuses on Championship Dome. The outdoor and industrial venues, weather and time variants are deferred for visual feedback. The character work uses joint animation, procedural uniforms and 16 appearance combinations across 48 roster entries. It has an arcade look. The crowd uses animated, batched spectator strips. The lighting uses an HDR environment generated in code, PBR, contact shadows and optional directional shadows. Full motion capture, cloth simulation, volumetric effects, screen-space reflections and cinematic motion blur are outside this build.

## Data and replays

Completed matches, game preferences and key bindings live in this browser's IndexedDB. Private sessions or clearing site data can remove these records. **Records** lists previous team and individual stats. Accuracy means completions divided by attempted passes, or on-target shots divided by attempts. An assisted score requires a completed pass from a different teammate within seven seconds.

The replay buffer samples the match at 30 Hz. The last 16 highlights are available during the game or from the final report. They stay in memory until the next match or page reload. Change speed, pause, use the arrow keys to step through frames or switch views with V.

## Development

The root is the static site. There is no bundler or server component. Run `npm test` with Node 22+ and use a local HTTP server for browser development. The GitHub Pages branch tracks tested commits on main by fast-forward. For a new deployment, push the same tested commit to main and gh-pages.

- `src/game.js` and `src/disc.js` implement fixed 120 Hz play and flight.
- `src/athlete.js`, `src/motion.js`, `src/art.js`, `src/dome.js` and `src/view.js` build and render the scene.
- `src/main.js` owns input, presentation and the simulation loop. Audio, controller support, records and replay are separate modules.
- WebGPU is selected if the browser offers an adapter. Append `?webgl` to use the WebGL 2 renderer. Start with Balanced on an integrated GPU. High enables the stadium shadow map. Actual performance depends on hardware and browser graphics settings.

## Assets

- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) is vendored under [MIT](vendor/LICENSE).
- [Barlow and Barlow Condensed](https://github.com/google/fonts/tree/main/ofl/barlowcondensed) are bundled under [SIL OFL](assets/OFL.txt).
- The skin geometry uses the CC0 [MakeHuman hm08 basemesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) and [adult macro targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails). Credits include Data Collection AB, Joel Palmius, Jonas Hauquier and Manuel Bastioni. The model pack contains cropped, rest-posed, cavity-shaded geometry, quantized and gzip compressed. The game builds its own skeleton, skin weights, eyes, hair, shoes and team gear.
- The court, arena, team graphics, disc, crowd and sound effects are generated by game code. Optional scoring announcements use browser speech synthesis.
