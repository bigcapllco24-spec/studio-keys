# UX-24 · Build mode (bug fix, no gate 1) · studio-ux-dev · 6 Dec 2026 (Sun 09:13 IST check-in)
Read `.claude/agents/studio-ux-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The sections that matter most here:
- "What Studio Keys is for": *Editing must be as direct as Ableton: drag notes, select, copy, undo, drop in voice notes and files, move clips.*
- "Quality bar": *Every change is undoable (anything that changes the song goes through `saveProject`).*

## Branch (push as you go)
Build on top of `preview-ux-20` (waiting for the owner; it already reworks `edPaste` in `src/daw.js` and undo grouping in `src/edit.js`, so building on it avoids a conflict; approving UX-24 will also ship UX-20):
`git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ux24 && cd /home/claude/sk-ux24 && git checkout -b preview-ux-24 origin/preview-ux-20`.
Work only in `/home/claude/sk-ux24`. Rebuild `index.html` with `python3 tools/build.py` before each commit. **Commit and `git push -u origin preview-ux-24` after each step** (WIP commits are fine; never push `main`). Those pushes are how another lead session knows this run is alive.

## The bugs (tester's 6 Dec daily session; HQ bugs qa-2026-12-06-1 and -2, both medium; full text in `.claude/work/reports/QA-1-daily-2026-12-06-bugs.json`)
1. **Paste position.** `edPaste()` pastes at `ED.clip.at + ED.clip.span` (right after the copied range) whatever you do:
   - copy bar 2 of the Melody, open the Chords, Ctrl+V → lands in bar 3 (should be bar 2);
   - select beats 1-2, Ctrl+X, Ctrl+V → notes come back at beats 3-4 (should be back where they were);
   - Song mode, Drop, Melody: "+ New" (pattern B, empty), click A, Ctrl+A, Ctrl+C, click B, Ctrl+V → toast "No room after the end of the song, so I doubled its length first", every part's loop becomes 8 bars, B's notes start at bar 5 and bars 1-4 of B are empty. Should be: B gets the same notes at the same places, song length unchanged.
2. **Quantize at the loop end.** `#edQuant` does `e.b=Math.round(e.b/q)*q` with no limit, so a note on the last 16th (or a sung note that came in late, e.g. beat 15.75 at grid 1/4) moves to beat 16 = the loop end: it's no longer drawn (label says 10 notes, 9 visible), can't be clicked or deleted, still plays on bar 1 beat 1 from the second pass, and after ×2 shows up at bar 5 beat 1.

## What done looks like (lead's decisions; no owner choices)
- **Ctrl+V into a different part (track) or a different pattern (A/B…)** pastes at the same bar and beat the notes were copied from (`ED.clip.at`), like Ableton's paste at the same position. Pasting a whole pattern into an empty pattern never changes the song length.
- **Ctrl+X then Ctrl+V in the same part and pattern** puts the notes back where they were cut from.
- **Ctrl+C then Ctrl+V in the same part and pattern** keeps today's behaviour (right after the copied range, so repeated Ctrl+V keeps laying copies end to end), and **Ctrl+D** keeps duplicating right after. Only these two may still grow the loop with the existing toast.
- If you think a simpler rule is closer to Ableton and keeps these cases right, you may use it; explain it in the report.
- **Quantize never leaves a note at or past the loop end**: a note that rounds to the loop end wraps to beat 0 (like loop recording does) if that doesn't land on top of an identical note at beat 0 of the same pitch; otherwise it stays on the last grid step. Your call between the two as long as nothing is invisible; say what you chose. Note lengths that would run past the loop end are trimmed to the end. Apply the same guard to arrow-key nudges (ArrowRight can push a note's end past the loop; Shift+Up has no top limit: clamp pitches to MIDI 0-127) — small, same file.
- One Ctrl+V / one Quantize = one Undo step (keep UX-20's behaviour).
- Nothing else changes.

## Files
Yours: `src/daw.js`, `src/edit.js` if needed. Add smoke lines in `tests/smoke.mjs` (tester's file; you have permission to add lines at the end of the editor block): paste A → empty B keeps the bar count and puts notes at the same beats; copy bar 2 of one track → paste into another lands in bar 2; Ctrl+X/Ctrl+V restores positions; Ctrl+D still duplicates right after; a note at 15.75 quantized at 1/4 stays visible and inside the loop; Shift+Up never goes above 127.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Report before/after numbers for each case above.

## Report back
What changed (plain words), files and line counts, the commit hash pushed on `preview-ux-24`, how you tested with numbers, and anything left.
