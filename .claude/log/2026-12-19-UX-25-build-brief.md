# UX-25 · Build mode (bug fix, no gate 1) · studio-ux-dev · 19 Dec 2026 (Sat 09:13 IST check-in)
Read `.claude/agents/studio-ux-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The sections that matter most here:
- "Quality bar": *Every change is undoable (anything that changes the song goes through `saveProject`).*
- The app keeps people's songs, recordings and sounds in their own browser: never lose a user's work without asking.

## Branch (push as you go)
Build from `main`: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ux25 && cd /home/claude/sk-ux25 && git checkout -b preview-ux-25 origin/main`.
Work only in `/home/claude/sk-ux25`. Rebuild `index.html` with `python3 tools/build.py` before each commit. **Commit and `git push -u origin preview-ux-25` after each step** (WIP commits are fine; never push `main`). Those pushes are how another lead session knows this run is alive.
Many branches wait for the owner (UX-14, UX-15, UX-19…UX-24, SE-4, SE-7…SE-11). Keep the change small and local so it merges cleanly; in the report, say which waiting branches touch the same lines (`git fetch --unshallow` if `git diff main...<branch>` says "no merge base").

## The bug (tester's 19 Dec daily session; HQ bug qa-2026-12-19-2, medium; full text in `.claude/work/reports/QA-1-daily-2026-12-19-bugs.json`, second entry)
Deleting a Sound Lab sound silences every track that uses it, with no warning and no way back. One click on the × on its card in Sounds → My sounds (`src/instruments.js:176` → `deleteCustom()` in `src/store.js:33`) deletes it at once: no confirm, no Undo, a sampler's audio is erased. A track that plays it keeps its notes but renders 100% silent; its menu still shows the deleted name until reload, then blank.
Steps: make a Böhmer beat with a bassline, download the MP3; Sound Lab → load it → Bass → Extract element → Add as synth; put the new sound on the Bassline; click × on its card → Bassline silent; reload → menu blank.

## What done looks like (lead's decisions; no owner choices)
- **Ask first when a song uses it.** Clicking × on a sound that any saved song (or the open song) uses asks: "‹name› is used in N songs (‹first 2 song names›…). Delete it? Those tracks will switch to ‹fallback›." with Delete / Keep. A sound no song uses still deletes with one click (today's behaviour), but show a toast with **Undo** for a few seconds that restores it (including a sampler's audio) — keep the deleted data in memory until the toast goes.
- **A missing sound never means silence.** When a track's instrument id points at a custom sound that doesn't exist (deleted, or a song from another browser), the track plays the built-in default for its role (bass → the default bass sound, chords → the default pad/keys, etc.; use whatever the app already uses as the role default), and its instrument menu shows "‹old name› (missing) → ‹fallback›" or a similar clear label instead of blank. Don't rewrite the saved song unless the user picks a new sound.
- Rendering and export use the same fallback (no silent stems).
- Nothing else changes.

## Files
Yours: `src/store.js`, `src/daw.js` (track menu label). You have permission for small edits in `src/instruments.js` (the × handler, and the place where a track's instrument id is resolved to a sound, for the fallback) — list each edit in your report. Add smoke lines in `tests/smoke.mjs` (tester's file; you may add lines at the end): deleting a used custom sound asks first and Keep keeps it; a track whose custom sound is missing renders non-silent and its menu isn't blank; deleting an unused sound then Undo brings it back.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Report before/after numbers (stem peak of the track with a deleted sound, before and after).

## Report back
What changed (plain words), files and line counts, the commit hash pushed on `preview-ux-25`, how you tested with numbers, which waiting branches touch the same lines, and anything left.
