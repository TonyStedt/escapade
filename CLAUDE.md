# ESCAPADE

A faithful tribute to a classic 1986 sprite-scaling arcade driving game (referred to below as
"the original"). The full spec is in [SPEC-ESCAPADE.md](SPEC-ESCAPADE.md); read it before any phase
of work. This file summarizes the conventions that apply to every change.

**Status:** All nine phases done (road engine, car handling, crashes, traffic, scoring, clock, all 15
stages with forks and checkpoints, five goals with endings, sound and music, and every screen around
the drive, debug overlay). What is left is tuning the difficulty.

## Commands

- `npm run dev` starts the Vite dev server on port 5174 (so it can run next to `../sortie`).
- `npm run typecheck` runs `tsc` with no emit.
- `npm run build` runs typecheck plus the production build into `dist/`.
- Every push to `main` builds the game and publishes it to GitHub Pages
  (`.github/workflows/deploy.yml`). The repo's Pages source must be "GitHub Actions".

## Legal / originality (non-negotiable)

- All art, fonts, music, and audio are **original**, in a mid-80s arcade style. Never use or trace
  ROM graphics, sprite rips, or original sound samples or melodies.
- Never use the original game's name, its publisher's name, or their logos anywhere we author:
  in-game text, page title, package name, code, comments, or docs. Call it "the original" instead.
- No real car makes, models, badges, or billboard brands. Every vehicle is a fictional design.
- Stage names and music titles are our own.
- Facts and numbers from open-source reimplementations are fine to use. Their code is not.
- No external asset files. Sprites, font, music, and SFX are all defined in code.

## Tech

- TypeScript (strict), HTML5 Canvas 2D, Web Audio API, Vite. **No game framework, no runtime deps.**
- `../sortie` solves some of the same problems (fixed-step loop, integer scaling, input actions,
  seeded RNG, synth primitives). Copy and adapt from it where that helps, but never import across
  projects. Its screen size and art limits don't apply here.

## Screen

- Logical resolution is **320×224, landscape**.
- Everything draws as palette indices into a 320×224 byte buffer, which is converted to RGBA once
  per frame. That is blitted at the largest **integer** scale, nearest-neighbor only.
- Never smooth or anti-alias sprites, including scaled ones.
- `Framebuffer` (`src/gfx/framebuffer.ts`) has all the drawing calls; `Display`
  (`src/core/display.ts`) converts and blits it.

## Road units

- Distances and widths are in road units (u). 1 u is one pixel wide on the bottom scanline, and
  30 u is 1 m. A lane is 112 u. The geometry is in `ROAD` in `src/core/config.ts`.
- `Course` (`src/road/course.ts`) is the road of the whole run, made of 120 u segments. Stages are
  added as they are reached, and distances count from the start of the run. Curves, slopes and widths
  are smoothed where sections meet.
- Positions across the road are measured from a **reference line**, which is the middle of the road
  except where there are two roads. Never assume the road is at x = 0: use `nearestRoad`, `outerAt`,
  `paved` and `lanesAt`.
- `RoadView` (`src/road/road.ts`): `project()` works out what each scanline shows, near to far so
  crests hide what is behind them; `draw()` paints it. Things at distance d are drawn at scale
  `ROAD.nearZ / d`. Only slopes matter, not absolute heights, so stages always join.
- Sky layers (`src/gfx/sky.ts`) follow the view's horizon and the car's `heading`.
- Patterns too fine for their scanlines switch to an average colour, so they don't shimmer.

## Forks and stages

- Every stage with a next one ends in the same fork, built from `FORK` in `src/core/config.ts`: the
  road widens to six lanes, then splits. `Run.takeFork` picks the side the car is on when it gets
  there. `Course.choose` makes that road the reference line and returns how far everything near the
  fork has to move sideways: player, traffic and scenery. The picture must not jump.
- The next stage starts at its checkpoint, a little after the fork. That adds its time (99 at most),
  even to a car coasting with a dead engine, and starts the colour fade (`src/gfx/backdrop.ts`).
- A section with `median` is a dual carriageway.
- A stage lists its road, scenery, `endScenery`, `horizon` and the `colors` that differ from 1-1.
  Register it in `src/world/stages/index.ts`; the fork signs take the names from there. Aim for a
  careful run 4-10 s under the time limit, and about 30 s left at the goal. `sign` splits a long name
  for the fork signs.
- From level 2 on, every stage has bends that can't be taken flat out (curve 4.4 to 5.4, 160 m or
  longer), more and tighter towards level 5. Warning boards stand about 110 m before them. Driving a
  route at full throttle should run out of time (it does on 15 of the 16).
- `arrows(ROAD, gap)` in `src/world/stages/build.ts` places the bend arrows from the road data, warnings
  included. Levels 2 and 3 place theirs by hand.

## Goals and endings

- Level 5 stages end in `FINISH` (`src/core/config.ts`) instead of a fork: a goal banner, a crowd,
  and enough road that its end is never seen. Traffic stops appearing shortly before the line.
- Crossing the line sets `Run.finale` (`src/entities/finale.ts`) and `Run.phase` to `goal`, in
  whatever state the car is: crashed, off the road or coasting. `Valet` then parks it, the time left
  is counted into points, and the ending plays. Enter moves on once the scene is on.
- An ending (`src/entities/endings.ts`) is a function of the frame number that puts people and props
  beside the car, with no state of its own. Its people and props are painted in `src/gfx/cast.ts`.
  Look at it with `?goal=a` to `?goal=e`.

## Scenery

- Objects are defined in `SCENERY` (`src/gfx/scenery.ts`): sprite, `size` (u per sprite pixel) and
  `hit` (half the solid width in u, 0 = drive through). The painters for levels 4 and 5 and the goals
  are in `src/gfx/scenery45.ts`. `frames` animates an object.
- Stages place them as rows in `scenery` (see `SceneryRow` in `src/world/stages/types.ts`). `gap` is
  measured from the outer edge of the rumble strip. Keep objects on the sand where there is sea.
- Things that span the road (arches, signs) have `legs` and are placed with `side: 'median'`.
- Big objects need a `gap` larger than their `hit`, or they reach onto the road.
- Bend arrows stand on the outside of the bend. The sprite points right; use `flip: true` for left.
  Never mirror sprites with text.
- `Scenery` (`src/world/scenery.ts`) and `Traffic` hand over `SceneSprite`s (`src/gfx/scene.ts`).
  `Game` sorts them together, keeps the nearest 128, and draws those beyond the car before it and
  nearer ones after it. `RoadView.place()` gives position, scale and the
  scanline where a crest hides the object.

## Timing

- Fixed **60 Hz** simulation, decoupled from rendering. Never use wall-clock time in game logic.
- The original's logic runs at 30 Hz. Spec values given "per tick" are per 1/30 s: convert them, and
  note the original value in a comment.

## Randomness

- Game logic uses the seeded RNG, **never `Math.random`**, so runs and demos are reproducible.

## Data vs. logic

- Tunables live in data, not buried in code. Stage road sections, scenery placement, and palettes go
  in `src/world/stages/*.ts`, with comments documenting tuning values.
- All score values are in `SCORES` (`src/core/scores.ts`). Time limits, traffic limits and the two
  difficulty settings are in `src/core/rules.ts`. They default to the original's values.
- Stages are identified by tree position (`1-1` to `5-5`). From N-k, the left fork leads to (N+1)-k
  and the right fork to (N+1)-(k+1).
- Values marked (†) in the spec are unconfirmed. Don't treat them as facts about the original.

## Art rules

- Colours only come from `COLORS` in `src/gfx/palette.ts`, used by index as `C.name`. Changing
  `fb.palette[C.name]` at runtime recolours everything drawn with it. The wheels and brake lamps
  work this way.
- Sprites are painted from shapes with `Bitmap` (`src/gfx/bitmap.ts`). `finish()` enforces the limit.
- Sprites are defined in code, with **at most 15 colours plus transparent**, from shared palettes.

## Car handling

- `Player` (`src/entities/player.ts`) with all tuning in `CAR` and `PULL` in `src/core/config.ts`.
- The pedal sets the revs the engine settles at. Revs are speed divided by the gear's ratio, which
  slides over a few frames after a gear change.
- Curves push the car outward in proportion to curve and speed. Above curve 3.5 or so, full lock no
  longer holds the car at top speed.
- Off the road the throttle is capped at 60% in LOW and 30% in HIGH, as in the original.

## Crashes

- `Game` checks the stretch the car covered each frame, so nothing is skipped at high speed, and
  calls `Player.hit()`. Nothing can be hit during a crash, and the object just struck is ignored
  afterwards so the car can't get stuck on it.
- `src/entities/crash.ts` picks `Bump` (under 100 km/h), `Spin` (100-199, twice above 150) or `Roll`
  (200 and up). Tuning is in `CRASH` in `src/core/config.ts`. Every crash ends at a standstill in LOW.
- Spin and roll frames are rendered at startup from a small 3D model (`src/gfx/carmodel.ts`, using
  `src/gfx/model.ts`). Normal driving uses the hand-painted views in `src/gfx/car.ts`. If the car's
  design changes, change both.

## Traffic

- `Traffic` (`src/entities/traffic.ts`), tuned in `TRAFFIC` in `src/core/config.ts`. Vehicles appear
  at the horizon, only when the player is fast enough to catch them. They move aside for the player
  30 m ahead, pass or follow slower vehicles, and steer around the player when coming from behind.
- Running into one skids the car (`Player.skid`), or spins it when the speed difference is large.
  A side swipe only skids. Each vehicle scores one overtake.
- The five vehicles are 3D models in `src/gfx/vehicles.ts`, built in blue and recoloured per paint.

## Screens

- `Flow` (`src/flow.ts`) holds the current `Screen` (`src/ui/screen.ts`: `update`, `render`, `done`) and
  decides what comes next in `leave()`. It fades between them with `Framebuffer.brightness`.
- While nobody plays (`Flow.attract`): title, demo, high scores, and again. Enter begins a game: music
  select, drive, course map, initials if the score makes the table, high scores.
- `Game` is the driving screen. The demo and the title are a `Game` with an `Autopilot`
  (`src/entities/autopilot.ts`) at the controls and a fixed seed, so they always go the same way. After
  changing stages, traffic or handling, check that the demos in `src/ui/attract.ts` still look good.
- Menus use `MenuInput` (`src/ui/menuinput.ts`): steering steps, the accelerator (or Enter, Space)
  confirms, the brake goes back. It reads `Input.raw`, without the key ramps, so that quick taps count.
- Screens other than `Game` must apply a `Backdrop`, or they show the colours of the last stage.
- The table (`src/core/highscores.ts`) has 20 entries, in localStorage under `escapade.scores`. Anything
  there that doesn't look like a table is ignored.
- If `VITE_SCORES_URL` is set (`.env.local` here, `.github/workflows/deploy.yml` for the published
  game), the table is shared through a Cloudflare Worker with a D1 database. The server serves several
  games and lives in `../sortie/worker`; ESCAPADE's rules are in `games/escapade.sql` there. If the
  initials' letters, the table size or the score step change, change them there too.
- `HighScores` never makes the game wait. It fetches the table at page load, before each demo and at the
  end of a run, and queues runs in localStorage (`escapade.scores.unsent`) until the server has them.
  `ScoreServer` (`src/core/scoreserver.ts`) packs route, stage, goal and time into one text field.
- Test runs (`Run.test`) are never sent: those started with `?stage=`, `?goal=` or the debug keys, and any
  run where F2 or F3 was on, even for a moment. They show TEST under the score.
- Times for all screens are in `SCREENS` in `src/core/config.ts`.

## Clock and phases

- A `Game` plays one `Run` (`src/game.ts`). `Run.phase` is `ready` at the start, `driving`, then
  `coasting` once time is up (engine dead, steering and brakes still work), then `over` when the car has
  stopped, or `goal` after the finish line. `Game.done` is set by Enter, or a little later by itself.
- The start (`src/entities/start.ts`, tuned in `START`): the car drives in, three red lights, then green.
  The clock stands still until then. Revs in the red (above `START.spinRevs`) spin the wheels, which
  costs a little under a second.

## Audio

- Game logic never calls the audio code. `SoundDirector` (`src/audio/director.ts`) runs after each
  update, compares the game with the frame before, and starts sounds. The one exception is data: an
  ending lists its sounds in `cues`, by frame.
- `src/audio/sfx.ts` has the one-shot effects, `src/audio/loops.ts` the continuous sounds (engine,
  tyres, wind, passing cars, crowd, waves), which get their state once per frame as `Ambience`.
- `Desk` (`src/audio/audio.ts`) mixes music, effects and loops through a limiter; group volumes are
  in `MIX`. It works on an `OfflineAudioContext` too, which is how levels are measured.
- `AudioEngine` creates the `AudioContext` at the first key press or click, as browsers require.
  Pausing the game suspends it, so everything carries on where it was.
- Songs (`src/audio/songs/`) are text: chord names, melodies and rhythm patterns. The notation is
  explained in `src/audio/song.ts`, which checks that every bar adds up. `MusicPlayer` hands notes to
  the audio clock 0.2 s ahead.
- Instruments are FM patches in `src/audio/patches.ts`; drums are in `src/audio/drums.ts`.
- The title and the demo are silent. The radio plays each song as it is tuned in, over the waves; the
  chosen one starts again with the drive. The calm song plays from the end of a run to the high scores.

## Input

- The game reads `Controls` (`src/core/input.ts`): analog `steer`, `accel` and `brake`, plus
  `pressed(action)`. Keys ramp towards full travel (`KEY_RAMP`); a gamepad is read directly.
- `Input.poll()` runs once per simulation frame.

## Debugging

- In dev builds, `window.flow`, `window.fb` and `window.input` are available in the console
  (`flow.game` is the drive in progress).
- The debug overlay (`src/ui/debug.ts`) is in dev builds only:
  - F1 opens the panel: frames drawn and updates per second, work per frame in ms, stage, metres driven,
    lanes, traffic, curve, the speed that curve can be held at, slope, and X (u from the middle of the road).
    The strip shows the bends for the next 800 m, right-hand ones upwards. Red: too fast to hold.
  - F2 stops the clock and F3 turns off collisions (`Flow.aids`). Lap and total time still run.
  - F4 shows hitboxes: scenery orange, traffic red (yellow just after contact), the player green. The player
    counts as a line across the road, so a vehicle's box is where that line touches it.
  - B and N go to the previous and next stage while the panel is open. Not `[` and `]`, which aren't
    plain keys on a Swedish keyboard.
- Production builds leave all of this out. Keep it that way: gate debug features on `import.meta.env.DEV`.
- `?stage=2-2` in the address starts at that stage, `?goal=c` just before that goal, both without the
  start sequence. `?screen=music`, `map`, `initials` or `scores` shows that screen (dev builds only).

## Controls (current)

Left/Right or A/D to steer · Up/W to accelerate · Down/S to brake · Space to change gear ·
G for automatic gears on/off · P/Esc to pause · M to mute · Enter to start a game and to move on.
Gamepad: left stick, triggers, A for gear, Y for automatic gears, Start, Back to pause.

## Build order

The nine phases are listed in the spec. Work one phase at a time, then **stop so the user can test**.
Don't start the next phase unasked. Update the status line above when a phase is done.
