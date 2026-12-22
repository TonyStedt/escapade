# Project: ESCAPADE, a classic open-road driving game (mid-80s arcade tribute)

## Goal
Build a faithful tribute to a classic 1986 sprite-scaling arcade driving game
(referred to below as "the original"). It should look and play as close to the
original as possible: same branching route, same mechanics, same pacing and
difficulty feel. It is a drive against the clock, not a race: there are no
opponents and no finishing position.

All art, music and audio must be ORIGINAL creations in the authentic mid-80s
arcade style. Do not use or trace ROM graphics, sprite rips, original sound
samples or melodies, or the original game's or publisher's name or logo. Do not
use real car makes, models, badges or billboard brands either: every vehicle is
a fictional design.
Title: "ESCAPADE".

Values marked (†) are unconfirmed. Check them against footage of the original
before tuning; see "To confirm" at the end.

## Tech stack
- TypeScript (strict), HTML5 Canvas 2D, Web Audio API, Vite. No game framework,
  no runtime dependencies.
- Fixed logical resolution of 320x224, landscape, as on the original hardware.
  Rendered offscreen and integer-scaled with nearest-neighbor to fit the window.
- Software renderer: draw palette indices into a 320x224 byte buffer, then
  convert to RGBA once per frame. This gives per-scanline roads, sprite scaling
  and palette fades without anti-aliasing. Never scale sprites with smoothing.
- Fixed 60 Hz simulation timestep, decoupled from rendering. The original
  refreshes at 60 Hz but runs its game logic at 30 Hz. Values below given
  "per tick" are per 1/30 s, so convert them for 60 Hz.
- Keyboard input, plus optional gamepad with analog steering and pedals.

## Architecture
- src/core/     game loop, fixed timestep, input, scaling, RNG (seeded), config
- src/gfx/      framebuffer, palettes and fades, sprite definitions as code,
                sprite scaler, bitmap font, sky and horizon layers
- src/road/     road projection, curves, hills, width, forks, scanline renderer
- src/audio/    procedural SFX, FM-style synth voices, music sequencer; no samples
- src/world/    stage data, route tree, stage progression, checkpoints
- src/entities/ player car, passengers, traffic, roadside objects, smoke and dust
- src/ui/       HUD, attract mode, music select, course map, high score entry
- Stage data lives in plain data files (src/world/stages/*.ts), separate from
  engine code: road sections, scenery placement, palettes and tuning.
- Game logic uses the seeded RNG only, so demos and runs are reproducible.

## Road and rendering
The pseudo-3D road is the heart of the game. Get it right before anything else.
- Draw the road one scanline at a time from the horizon to the bottom of the
  screen. Each line has its own depth, center x, width and color band.
- Curves accumulate sideways offset with distance. Hills bend the road
  vertically and move the horizon. Crests must hide the road, traffic and
  scenery behind them.
- Alternate light and dark bands on road and ground, plus rumble strips and lane
  markings, carry the sense of speed.
- Support TWO independent roads at once. They are used for dual carriageways
  that merge and separate, and for the fork at the end of each stage.
- Road width varies by section, from a narrow road to a very wide merged one.
- Sprites scale smoothly with distance, are anchored to the road surface, and
  are drawn far to near. Budget for 128 sprites on screen, like the original.
- Sky and distant scenery are separate layers that scroll sideways in curves and
  vertically on hills.
- The camera sits low behind the car. The car stays near the bottom center.

## Visual style
- Bright, saturated, sunny holiday mood: deep blue skies, white clouds, vivid
  ground colors. Dense roadside scenery close to the road.
- Each sprite uses at most 15 colors + transparent, from a shared palette table.
- Stages blend into each other without loading or cuts: sky, ground and road
  colors fade over a short distance after the checkpoint while driving on.
- Player car: an original red open-top 1980s-style sports car seen from behind,
  with a driver and a passenger whose hair moves in the wind. Frames for
  straight, slight turn and hard turn, each for level, uphill and downhill road,
  mirrored for left and right. Separate frames for skid, spin and roll.
- Brake lights, turning wheels, tire smoke, and dust when off the road.
- Bitmap font in the classic arcade style (original glyph design), plus large
  numerals for the timer.

## HUD
- Top: TIME (large, seconds remaining), SCORE, and lap time for the stage.
- Bottom: speed in km/h (large digits), rev counter bar, gear (LOW/HIGH),
  STAGE number, and a small route map that fills in as forks are taken.
- The rev bar has 20 steps: 1-10 white, 11-14 green, 15-20 red.
- A flashing "EXTEND PLAY!" banner and the last stage time are shown for about
  4 seconds after each checkpoint.

## Controls
- Steering, accelerator, brake, and a two-position gear shift (LOW/HIGH).
- Keyboard: Left/Right to steer, Up to accelerate, Down to brake, Space to
  toggle gear, Enter to start, P/Esc to pause, M to mute.
- The original has an analog wheel and pedals. Keyboard input must therefore
  ramp the steering and pedal values up and back to center, not jump to full
  lock. Make the ramp rates configurable.
- Automatic gears are an option, off by default. Shift at about 160 km/h.

## Car handling
- Top speed is about 293 km/h in HIGH and roughly 195 km/h in LOW. LOW accelerates
  much harder from a standstill; HIGH is sluggish at low speed.
- Acceleration follows a torque curve by gear and revs, not a constant. A gear
  change cuts drive for about 4 ticks. Changing gear under full throttle at high
  revs causes wheelspin and smoke.
- Steering loses effect in proportion to speed below about 127 km/h, and the car
  cannot turn when stationary.
- Curves push the car outward, more strongly with speed and tightness. Hard
  steering in a curve makes the tires squeal and smoke.
- Off the road: two wheels off gives rumble, dust and mild drag. All wheels off
  slows the car sharply. Limit how far the car can stray from the road.
- Lifting off the accelerator slows the car gradually. Braking has several
  strengths, from light to full, and full braking locks the wheels with smoke.

## Collisions
There are no lives. A crash costs time, and time is the only way to lose.
- Roadside object, below 100 km/h: the car bumps, hops and stops.
- Roadside object, 100-199 km/h: the car spins, once up to 150 km/h and twice
  above that.
- Roadside object, 200 km/h or more: the car rolls through the air, throwing out
  both occupants. They sit on the ground, and the passenger scolds the driver.
  The camera then pans back to the road and the car restarts from standstill.
- Traffic: contact makes the car lose speed and skid. Some hits trigger a spin.
  A car sent off the road can then hit scenery, with the results above.
- Nothing explodes and nobody is hurt. Keep the tone comic.
- The timer keeps running through every crash.

## Traffic
- All traffic drives in the player's direction and appears at the horizon.
- Cruising speed is about 170-230 km/h, chosen per vehicle.
- Vehicles keep to lanes and move aside for a car close behind if the next lane
  is free. If they are boxed in, they match the speed of nearby traffic, but
  never drop below about 112 km/h.
- About five original types: small rounded economy car, two sports coupes, an
  open-top cruiser, and a large truck that blocks the view. Several colors each.
- Maximum vehicles on screen, by stage:

| Traffic setting | Stage 1 | Stage 2 | Stage 3 | Stage 4 | Stage 5 |
|-----------------|---------|---------|---------|---------|---------|
| Easy            | 2       | 2       | 3       | 4       | 5       |
| Normal          | 3       | 4       | 5       | 6       | 7       |
| Hard            | 4       | 5       | 6       | 7       | 8       |
| Hardest         | 5       | 6       | 7       | 8       | 8       |

## Route structure
There are 15 stages in a five-level tree. A run covers 5 stages, chosen by 4
left/right forks, giving 16 possible routes and 5 goals. The layout follows the
original's international version.

```
Stage 1    Stage 2    Stage 3    Stage 4    Stage 5    Goal
                                            5-1        A
                                 4-1
                      3-1                   5-2        B
           2-1                   4-2
1-1                   3-2                   5-3        C
           2-2                   4-3
                      3-3                   5-4        D
                                 4-4
                                            5-5        E
```

From stage N-k, the left fork leads to (N+1)-k and the right fork to (N+1)-(k+1).

- Near the end of each stage the road widens and overhead signs show the choice.
  It then splits around a central divider. The side the car is on decides the
  route. There is no menu and no pause.
- A checkpoint gantry follows the fork, where the next stage's time is added.
- Left routes are generally easier and right routes harder (†): tighter curves,
  narrower roads, steeper hills and obstacles closer to the road.
- A stage takes roughly a minute at a good pace, a full run about five minutes.

Stage names are our own. The themes are design briefs for original scenery (†):

| Stage | Name            | Theme                                                    |
|-------|-----------------|----------------------------------------------------------|
| 1-1   | Palm Shore      | Beach, sea, palms, surf shacks. Wide, gentle, welcoming  |
| 2-1   | Stone Arches    | Green country with rows of great arches over the road    |
| 2-2   | Red Gorge       | Rock walls close to both sides, blind curves             |
| 3-1   | Dune Sea        | Pale sand, cacti, long open curves                       |
| 3-2   | High Pastures   | Alpine meadows, timber houses, snowy peaks               |
| 3-3   | Cloud Pass      | Mountain road above the clouds, big crests               |
| 4-1   | Backcountry     | Dry scrub, dead trees, rough ground                      |
| 4-2   | Ancient City    | Columns, ruins and old stone buildings                   |
| 4-3   | Golden Fields   | Tall grain on both sides, fast sweeping road             |
| 4-4   | Harbor Town     | White seaside houses packed close to the road            |
| 5-1   | Wine Country    | Rows of vines, farmhouses, mellow evening light          |
| 5-2   | Salt Flats      | Barren, hot, bleached ground, sparse landmarks           |
| 5-3   | Lonely Hills    | Bare rolling hills, constant crests                      |
| 5-4   | Expressway      | Very wide multi-lane highway, heavy traffic, high speed  |
| 5-5   | Lake Road       | Water and trees, tight curves, the hardest finish        |

Each stage's length, curves, hills, widths and scenery density should be tuned
to match the original's pacing. Document tuning values in the stage data files.

## Time limits
The starting time is given at 1-1. Every checkpoint ADDS the next stage's time to
whatever is left, up to a maximum of 99. Seconds by difficulty:

| Stage | Easy | Normal | Hard | Hardest |
|-------|------|--------|------|---------|
| 1-1   | 80   | 75     | 72   | 70      |
| 2-1   | 62   | 62     | 62   | 62      |
| 2-2   | 65   | 65     | 65   | 65      |
| 3-1   | 60   | 60     | 59   | 58      |
| 3-2   | 62   | 60     | 60   | 60      |
| 3-3   | 57   | 55     | 57   | 57      |
| 4-1   | 65   | 65     | 63   | 63      |
| 4-2   | 61   | 60     | 58   | 58      |
| 4-3   | 63   | 62     | 60   | 60      |
| 4-4   | 66   | 65     | 64   | 62      |
| 5-1   | 56   | 56     | 56   | 56      |
| 5-2   | 58   | 56     | 54   | 54      |
| 5-3   | 56   | 56     | 54   | 54      |
| 5-4   | 55   | 56     | 54   | 54      |
| 5-5   | 58   | 56     | 54   | 54      |

3-3 on Normal is lower than on Hard. That is the original's own data and looks
like a mistake in it; keep it as the default.

At zero the engine cuts out and the car can only coast. Then: game over.
Time and traffic difficulty are separate settings, both defaulting to Normal.

## Scoring (make all values configurable in one table)
- Driving: points every tick with the wheels on the road, rising steeply with
  speed. Nothing is scored off the road. Points per tick, by speed in steps of
  16 km/h from 0: 0, 10, 20, 30, 40, 50, 60, 80, 110, 150, 200, 260, 330, 410,
  500, 600, 710, 830, 960.
- Overtaking a vehicle: 20,000.
- Reaching a goal: 100,000 per 0.1 second left (1,000,000 per second), counted
  up on screen with a sound for each step.

## Goals and endings
At a goal the car brakes by itself, a cheering crowd lines the road, and the time
bonus is counted. Then a short, comic animated scene plays with the driver and
passenger. Each goal has its own scene, in the spirit of the original's (†):
- A: the car falls to pieces as they arrive.
- B: the driver is handed a trophy and celebrated by the crowd.
- C: they receive a strange old lamp, and something appears in a cloud of smoke.
- D: the presenter ignores the driver and gives the trophy to the passenger.
- E: a grand celebration for the hardest route.
Draw and stage these scenes ourselves; do not copy the original's animation.

## Audio (procedural, original)
- Music is central to the feel. Write three selectable driving tracks in an
  upbeat 1980s Latin-fusion style, with breezy melodies, slap-style bass, and
  synthesized percussion: one relaxed, one bright and melodic, one energetic.
  Each needs several minutes of structure before looping. Also write a calm,
  wistful track for the high score screen. Original melodies and titles only.
- Use FM-style synthesis (about 8 voices, like the original's sound chip) plus
  synthesized drums.
- SFX: engine pitch following revs, passing traffic with stereo panning and pitch
  drop, tire squeal, off-road rumble, gear change, bump, crash, start signals,
  checkpoint jingle, low-time warning, crowd, bonus count, waves on the music
  screen.
- Voice lines ("GET READY", "CHECKPOINT") are shown as text with a jingle, since
  no samples are allowed. Synthesized speech is optional.

## Game flow
Attract mode (demo drive -> high scores -> title) -> insert coin/press start ->
music select -> start sequence -> drive -> goal and ending, or game over ->
course map -> high score entry -> attract mode.
- Music select: a car radio tuned by steering, previewing each track. It has a
  15-second limit, and accelerating or pressing start confirms.
- Start sequence: the car drives in, a flagman stands by, and signal lights count
  down. The player can rev the engine. Too many revs at the start spins the
  wheels.
- Course map: the whole route tree is shown, with the route just driven traced
  along it.
- High scores: 20 entries with rank, score, three initials, route, and total time
  for completed runs. Initials are chosen by steering and confirmed with the
  accelerator. Small cars drive across the screen to reveal the rows.
- Scores persist with localStorage.
- Single player only, as in the original. No continues.

## Build order (stop and let me test after each phase)
1. Loop, scaling, input, framebuffer, straight road with speed bands, car sprite,
   HUD skeleton.
2. Road engine: curves, hills with correct hiding behind crests, varying width,
   sky and horizon layers. Car handling: gears, revs, off-road.
3. Sprite scaling, stage 1-1 scenery, collisions, spins and rolls.
4. Traffic, scoring, timer, time over.
5. Dual roads, forks, checkpoints, palette fades, and stages 2-1 to 3-3.
6. Stages 4-1 to 5-5, goals, time bonus and the five endings.
7. Audio: SFX, then the music sequencer and the four tracks.
8. Attract mode, music select, start sequence, course map, high scores, polish.
9. A debug overlay (F1): FPS, stage select, road data, hitboxes, frozen timer,
   no collisions.

## Definition of done
Runs with `npm run dev`. Smooth 60 fps with full traffic and dense scenery.
Pixel-crisp at any window size. All 15 stages, 16 routes and 5 goals playable.
No external asset files required.

## To confirm
The numbers for time, traffic, scoring, collision speeds, traffic speeds and the
rev bar come from the logic of an open-source reimplementation of the original.
Use them as facts, but do not copy its code. The LOW gear top speed is calculated
from its gear ratios. Check these against footage of the international version:
- Scenery, road character and relative difficulty of each stage.
- What happens in each ending scene, and at which goal. Only D has a source so far.
- Exact stage lengths, and where the checkpoint sits relative to the fork.
- HUD positions, and the wording and timing of on-screen messages.
