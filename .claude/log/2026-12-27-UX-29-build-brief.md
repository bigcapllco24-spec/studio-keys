# UX-29 · Build mode (bug fix, no gate 1) · studio-ux-dev · 27 Dec 2026 (Sun 09:13 IST check-in)
Read `.claude/agents/studio-ux-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The sections that matter most here:
- "Quality bar": *Every change is undoable (anything that changes the song goes through `saveProject`).*
- The app keeps people's songs, recordings and sounds in their own browser: never lose a user's work without telling them, and never delete anything the user didn't ask to delete.

## Branch (push as you go)
Build from `main`: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ux29 && cd /home/claude/sk-ux29 && git checkout -b preview-ux-29 origin/main`.
Work only in `/home/claude/sk-ux29`. Rebuild `index.html` with `python3 tools/build.py` before each commit. **Commit and `git push -u origin preview-ux-29` after each step** (WIP commits are fine; never push `main`). Those pushes are how another lead session knows this run is alive.
Many branches wait for the owner (UX-14, UX-15, UX-18…UX-25, SE-4, SE-7…SE-11, AI-9…AI-17). Keep the change small and local so it merges cleanly; in the report, say which waiting branches touch the same lines (`git fetch --unshallow` if `git diff main...<branch>` says "no merge base"). UX-18 changed the save status in the header (fixed width, 'Saving…'); stay compatible with it.

## The bug (tester's 27 Dec daily session; HQ bug qa-2026-12-27-1, medium; full text in `.claude/work/reports/QA-1-daily-2026-12-27-bugs.json`, first entry, and the report `QA-1-daily-2026-12-27.md`)
Near the browser's storage limit, a voice note's recording is lost with no message and the app still says "Saved". Voice-note audio is stored on its own in IndexedDB store `audio` (key `aud:<trackId>`, raw Float32, ~10.6 MB a minute). All three writes end in `.catch(()=>{})`:
- `src/edit.js:135` importFile (Import audio / MIDI),
- `src/studio.js:246` voice take (TAKE finish, part 'voice'),
- `src/daw.js:102` copying an audio track.
After a reload the track is there but silent, and its lane says "loading audio…" forever (`loadAudioFor` in `src/daw.js:326` has no missing state). Deleting a song (`data-pdel` handler, `src/daw.js:344`) never deletes its voice-note audio, so freeing space doesn't work.
Tester's repro: CDP `Storage.overrideQuotaForOrigin` with a 20 MB quota on the local server; sing.wav + three 30 s hums fit, the 4th hum says "Added" and "Saved", and after a restart it is silent.

## What done looks like (lead's decisions; no owner choices)
1. **Say it when a recording can't be kept.** If any `aud:` write fails, show a clear toast that stays a few seconds longer than usual, e.g. "Not enough browser storage to keep ‹name›. It plays now, but it will be gone after a reload. Delete old songs in Open song… to make room." The header must not say "Saved" while the open song has a voice note whose audio isn't stored (show "Not saved" / "Storage full", matching the existing `SAVE_FAIL` / `#saveState` style). Keep the audio in memory (`AUD`) so it still plays this session; retry the write on the next save (so if the user frees space, the next autosave stores it and the header goes back to "Saved"). The assistant must never say "Saved" in that state either (it reads `SAVE_FAIL`; make sure it sees this failure too).
2. **A missing recording says so.** When a voice-note track's audio isn't in storage after loading, its lane shows "Recording missing" (or similar, plain words) instead of "loading audio…" forever. Don't delete the track or change the song.
3. **Deleting a song frees its recordings.** When the user confirms Delete on a song, also delete the `aud:` entries of that song's audio tracks, but **only** those that no other saved song (and not the open song) uses. "Save a copy" keeps the same track ids, so a copy and its original share audio: shared audio must stay. Deleting a track inside a song does NOT delete its audio (Undo can bring the track back). Do not clean up audio left behind by earlier deletes (that is deleting data the user didn't just ask to delete; the lead will ask the owner about a "clean up storage" option separately).
4. Nothing else changes (no new storage format; storing as 16-bit is a separate idea).

## Files
Yours: `src/daw.js`, `src/edit.js`, `src/studio.js`, `src/store.js`. You may add a few lines to `src/actions.js` only if the assistant's "saved" reply needs it (list each edit). Add smoke lines at the end of `tests/smoke.mjs` (tester's file): a failing `aud:` write (stub `IDB.put` for store 'audio' to reject) shows the storage message and the header doesn't say "Saved"; a voice-note track with no stored audio shows the missing label after reload; deleting a song with a memo deletes its `aud:` entry, and deleting one of two songs that share a memo (Save a copy) keeps it.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Also reproduce the tester's quota case (CDP `Storage.overrideQuotaForOrigin`, 20 MB): before/after what the user sees, and storage usage before/after deleting a song with a 3-minute memo.

## Report back
What changed (plain words), files and line counts, the commit hash pushed on `preview-ux-29`, how you tested with numbers, which waiting branches touch the same lines, and anything left.
