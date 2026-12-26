# AI-17 build report · assistant-dev · 26 Dec 2026
Branch preview-ai-17 (from preview-ai-16), head 7483f31 (87a182a, 5181827, 6dea9f2, 7483f31). check.sh CHECK OK, SMOKE OK 126.

## What changed
1. Black Coffee / Keinemusik row: kitBongos → kitMelodic (round deep kick, real shaker on the pedal-hat slot). Percussion (congas/toms/rims from PERC_SETS afro + shaker) still plays, now synth congas/toms instead of bongo samples. Amapiano: log-drum bass didn't fill the low end (drums+bass -13.8 vs -9.2 afro house), so the Kabza row and STYLES.amapiano also → kitMelodic. "shuffled 16th hats" at 0% swing now reads "rolling 16th hats" (shuffled only at swing ≥ 2%); groove unchanged (makeGroove wording + hatWord in actions.js).
2. Groove words after a mouse edit (gen false, recipe kept): swing words re-time every off-16th hit incl. drawn ones, velocities/feel kept, one Undo ("Lighter: light swing, about 54% (47 off-beat hits re-timed, your own hits kept)"). Hat words change only Keys' hat hits (diff of two same-seed grooves); drawn hats stay, erased hats don't return. Busier / more energy / add congas: add hits only on empty steps (never a kick, never an erased step); fallback new percussion then ghost snares; reply gives the real count. Everything else (simpler, half time, claps, another kick) declines: "Your drums have your own edits, so I kept them. Say "new drums" for a fresh groove." "new drums" / "another one" now give a fresh groove on an edited Keys beat (reply adds "(a fresh groove in place of your edited one; Undo brings yours back)"). Drums with no recipe (played/drawn from scratch) get the honest decline (before, hats/groove replaced them). No-op replies on untouched beats fixed too: a change that plays the same hits adds a layer (busier) or says nothing changed; any null regen/apply declines.
3. "make it 126" after "add a melody on a flute" sets tempo 126, no new track (focusText skips tempo; one-part guard keeps the tempo action, also for the live AI).

## Files
src/actions.js +106/-9; src/groove.js 4 lines (2 ARTISTS rows, STYLES.amapiano kit, 1 wording line); src/maker.js +2; tests/smoke.mjs +27 (AI-17 check); index.html rebuilt. samples.json / instruments.js untouched. Worker prompt lines: none (no Worker deploy for this item).

## Tests
Sub 30-100 Hz, 4-bar drums, before → after: Black Coffee -17.8 → -9.2; Keinemusik -18.0 → -9.0; afro house -8.8 → -8.9; Amapiano -17.8 → -8.8; Kabza -17.9 → -9.0. With bass: Black Coffee mix -13.6 → -9.0, Amapiano -13.8 → -8.8. Peaks -0.6/-0.7 dBFS. 64 shaker hits + percussion still in the pattern.
Tester repro s3b: less swing 0.18 → 0.08, more swing 0.08 → 0.333. Tester s3-drums: all 7 words change the drums and say so, or decline honestly; undo/redo while playing 0 doubled notes.
20 wordings on a user-edited drum part in a full song: other parts identical every time; tempo/key unchanged; drawn hit kept except "louder hats" (velocity) and "another one" (new beat); 1 Undo each, exact. Swing re-timed 46-54 hits; busier +10-16; congas +20; shaker +64; less busy hats +12/-46.
84 untouched-beat cases (7 styles × 12 words): 0 false claims. AI-17 smoke check passes on branch, fails on preview-ai-16 for every sub-check. AI-9/14/15/16 checks still pass.

## Left
Congas/toms in afro/amapiano now synth, not bongo samples (next step if missed: kit with real kick + bongo samples, sound-engine-dev). Offline parser bugs not fixed (maker.js): "remove the hats" deletes the whole drums track; "no hats"/"take out the hi hats" give 8th hats; "more ghost notes"/"add a ride" no action. On edited drums "16th hats" over shuffled 16ths = same steps → "nothing changed". Congas asked when already there → a different instrument is added and named.
