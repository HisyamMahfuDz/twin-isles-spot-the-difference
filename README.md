# Twin Isles — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/HisyamMahfuDz/twin-isles-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/HisyamMahfuDz/twin-isles-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference game with four hand-painted procedural scenes. Each
level shows two near-identical pictures side by side; find every difference
before the clock runs out.

## The isles

1. **Harbor Dawn** — lighthouse, sailboats, gulls and a market stall (6 differences)
2. **Rainforest Temple** — waterfall, monkeys, parrots and old stone (10 differences)
3. **Night Market** — lanterns, stalls, shoppers and a cat (8 differences)
4. **Snow Observatory** — aurora, a telescope, an owl and a snowman (10 differences)

Differences vary in kind: colours change, objects vanish or appear, things
shift position, counts change, patterns flip.

## How to play

- **Click / tap** a difference in either picture. Found differences get a
  golden ring on both pictures, with a particle burst and a chime.
- Wrong clicks cost 5 seconds and break your combo. Consecutive finds build
  a combo multiplier (up to x5) on the 100-point base score.
- **Hint (H)** pulses a wide ring around one remaining difference's
  neighbourhood — 3 per level, −50 points each.
- **Magnifier**: tap the magnifier button to toggle a 2x loupe on, drag on
  either picture to look around, tap it again to go back to marking (while
  it is on, taps move the loupe instead of marking). Desktop also keeps
  hold-**Z** and mouse-wheel toggling.
- **Keyboard**: arrow keys move the mirrored aim crosshair, **Enter/Space**
  marks, **P** pauses, **Esc** opens the level map, **F** toggles fullscreen.
- Finish a level to earn 1–3 stars (time left and wrong clicks count) plus a
  time bonus. Progress and best scores are saved in the browser.
- On portrait phones the two pictures stack top-and-bottom at full width —
  no rotate prompt — and instructions switch to touch wording. Difficulty
  ramps 6 → 7 → 8 → 10 differences, ending with quiet count/presence
  changes (a missing star, fence post and chimney smoke), not just colours.

Every scene is drawn procedurally on canvas with a seeded RNG, so the two
pictures are pixel-identical except for the deliberate differences. Ambient
animation (water sparkle, fireflies, steam, falling snow) runs in identical
phase on both pictures so it never reads as a difference. Sound is synthesized
with WebAudio — there are no audio or image assets and the game makes no
network requests.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
npx serve game        # or any static file server
```

Deterministic screenshot states: `game/index.html?shot=1` … `?shot=4` open
each isle mid-game with three differences already found.

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the vendored
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Referral

Built for a make.fun bounty. If you join make.fun to build your own entry,
my referral code is `0a6j83jv`.

## License

MIT — see `LICENSE`.
