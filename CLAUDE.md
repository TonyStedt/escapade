# ESCAPADE

A faithful tribute to a classic 1986 sprite-scaling arcade driving game (referred to below as
"the original"). The full spec is in [SPEC-ESCAPADE.md](SPEC-ESCAPADE.md); read it before any phase
of work. This file summarizes the conventions that apply to every change.

**Status:** Phase 1 done (loop, input, framebuffer, straight road, car, HUD skeleton). Phase 2 is next.

## Commands

- `npm run dev` starts the Vite dev server on port 5174 (so it can run next to `../sortie`).
- `npm run typecheck` runs `tsc` with no emit.
- `npm run build` runs typecheck plus the production build into `dist/`.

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
- Everything on scanline y is drawn at `scaleAt(y)` (`src/road/road.ts`), from 0 at the horizon to 1.
- Patterns too fine for their scanlines switch to an average colour, so they don't shimmer.

## Timing

- Fixed **60 Hz** simulation, decoupled from rendering. Never use wall-clock time in game logic.
- The original's logic runs at 30 Hz. Spec values given "per tick" are per 1/30 s: convert them, and
  note the original value in a comment.

## Randomness

- Game logic uses the seeded RNG, **never `Math.random`**, so runs and demos are reproducible.

## Data vs. logic

- Tunables live in data, not buried in code. Stage road sections, scenery placement, and palettes go
  in `src/world/stages/*.ts`, with comments documenting tuning values.
- All score values go in one table, and so do all time limits. They default to the original's values.
- Stages are identified by tree position (`1-1` to `5-5`). From N-k, the left fork leads to (N+1)-k
  and the right fork to (N+1)-(k+1).
- Values marked (†) in the spec are unconfirmed. Don't treat them as facts about the original.

## Art rules

- Colours only come from `COLORS` in `src/gfx/palette.ts`, used by index as `C.name`. Changing
  `fb.palette[C.name]` at runtime recolours everything drawn with it. The wheels and brake lamps
  work this way.
- Sprites are painted from shapes with `Bitmap` (`src/gfx/bitmap.ts`). `finish()` enforces the limit.
- Sprites are defined in code, with **at most 15 colours plus transparent**, from shared palettes.

## Input

- The game reads `Controls` (`src/core/input.ts`): analog `steer`, `accel` and `brake`, plus
  `pressed(action)`. Keys ramp towards full travel (`KEY_RAMP`); a gamepad is read directly.
- `Input.poll()` runs once per simulation frame.

## Debugging

- In dev builds, `window.game`, `window.fb` and `window.input` are available in the console.

## Controls (current)

Left/Right or A/D to steer · Up/W to accelerate · Down/S to brake · Space to change gear ·
P/Esc to pause. Gamepad: left stick, triggers, A for gear.

## Build order

The nine phases are listed in the spec. Work one phase at a time, then **stop so the user can test**.
Don't start the next phase unasked. Update the status line above when a phase is done.
