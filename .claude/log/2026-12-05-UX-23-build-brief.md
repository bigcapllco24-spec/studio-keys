# UX-23 · Build mode (bug fix, no gate 1) · studio-ux-dev · 5 Dec 2026 (Sat 10:13 IST check-in)
Read `.claude/agents/studio-ux-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The sections that matter most here:
- "What Studio Keys is for": *Editing must be as direct as Ableton: drag notes, select, copy, undo …*
- "Quality bar": *Every change is undoable (anything that changes the song goes through `saveProject`).*; no work over ~50 ms on the main thread.

## GitHub is READ-ONLY right now (important)
Claude can't push to GitHub at the moment. Commit on your local branch as you go (WIP commits fine), but do NOT `git push`. When you're done: `git format-patch origin/main..preview-ux-23 --stdout > /home/claude/handover/preview-ux-23.patch`. The lead saves it in the claude.ai project so it survives a restart.

## Branch
From `main`: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ux23 && cd /home/claude/sk-ux23 && git checkout -b preview-ux-23 origin/main`.
Work only in `/home/claude/sk-ux23` (another developer works in another folder at the same time). Rebuild `index.html` with `python3 tools/build.py` before each commit.
Heads-up for merging later: `preview-ux-20` (waiting for the owner) also changes `src/edit.js` (undoGroup) and `src/daw.js`, and `preview-ux-15` changes `src/midi.js`. Keep your edits small and local so they merge cleanly; look at `git diff origin/main...origin/preview-ux-20 -- src/edit.js src/daw.js` first and don't fight its approach (if UX-20 adds a helper you also need, write yours compatibly and say so in the report).

## The bug (tester's 5 Dec daily session; HQ bug qa-2026-12-05-2, medium)
Moving a fader or knob slowly makes one Undo step about every 120 ms, so one fader move takes 15-21 presses of Undo to put back: track volume slider in Studio and in the Mixer view (15 for a 2.3 s move), Mixer EQ dials (15), the controller's on-screen faders (20), a hardware fader learned with "Fader" (21 for a 2.7 s move). Undo keeps 120 steps, so 7 slow fader moves fill the history and a chord edit made just before can no longer be undone. Cause: `undoNote()` in `src/edit.js` groups saves only under 120 ms apart; the slider/dial/fader handlers call saveProject on every move without an undo group.

## What done looks like (lead's decisions; no owner choices)
- One pointer drag (pointerdown → pointerup) of any fader, slider, knob or dial = ONE Undo step that restores the value from before the drag (and Redo puts the end value back). Covers: track volume/pan sliders in Studio, Mixer view faders, pans and EQ dials, track FX panel dials, the controller replica's on-screen faders/knobs, master controls if they save to the song.
- One continuous hardware move (MIDI CC learned to a fader/knob, or auto-mapped knobs) = one Undo step, closed when the control rests ~0.5 s (a settle timer, like `tempoStep` in `src/studio.js`).
- Keyboard nudges (arrow keys on a focused slider) may group the same way (settle timer) — your call, say what you chose.
- The sound still follows the control live while dragging (no lag); autosave may run during the drag but must not create extra undo steps.
- A drag that ends where it started makes no undo step.
- Nothing else about undo changes (note edits, Ctrl+D etc. keep their steps).

## Files
Yours: `src/edit.js`, `src/daw.js`, `src/controller.js`, `src/midi.js` (only the CC → fader/knob save path), `src/studio.js`. Mixer view dials live in `src/mixer.js` (sound-engine-dev's file): you have permission for the small event-handler edits there needed to group undo (no sound changes); list them in your report. Add smoke lines in `tests/smoke.mjs`: a slow 2.5 s drag of a track slider = 1 Undo back to the start value; same for a Mixer EQ dial and a controller fader; 20 fake CC messages over 2 s then rest = 1 Undo; a note delete before 7 fader drags is still undoable.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Report Undo presses per move before/after for each control type, and that nothing else lost its undo step.

## Report back
What changed (plain words), files and line counts (incl. any `src/mixer.js` lines), the local commit hash on `preview-ux-23` and the patch path, how you tested with numbers, anything left.
