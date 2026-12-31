# UX-29 build report (studio-ux-dev) · 27 Dec 2026 · preview-ux-29 head 4c80148

All of it is pushed to `preview-ux-29`. Latest commit is **4c80148**, on top of WIP commits eb1104d and the smoke-lines commit. `bash .claude/tools/check.sh` passes: **CHECK OK, SMOKE OK 94 checks** (91 before, plus 3 new). I didn't touch `main`. The working copy is `/home/claude/sk-ux29`.

## What changed (plain words)
1. **A voice note that can't be stored now says so.** This covers voice takes, Import audio and copying an audio track.
   - **Message:** a toast that stays 8 s instead of the usual 3.2 s: "Not enough browser storage to keep “hum4”. It plays now, but it will be gone after a reload. Delete old songs in Open song… to make room."
   - **Header:** it shows **"Storage full"** in the existing `#saveState` style, with the full message as a tooltip. If the failure isn't a quota error it shows "Not saved". It fits UX-18's 19ch box.
   - **Audio still plays:** it stays in `AUD`, so it plays for the rest of the session.
   - **Retry:** every save tries the write again. When space comes back you get a short toast ("There’s room now: “memo” is kept") and the header goes back to "Saved".
   - **Assistant:** `SAVE_FAIL` is set, so the save action says "Trying to save … again: last time this browser couldn’t (not enough browser storage to keep “hum4”)" and never "Saved".
   - **Voice take wording:** the mic status and Keys' reply now wait for the write. On failure they say "Recorded “Voice note 1”. It plays with the loop now, but there isn’t enough browser storage to keep it after a reload…" instead of "Saved".
2. **Root cause, found while testing:** when storage is full, IndexedDB cancels the write with an `abort` event and no `error` event. So `IDB.tx` in `src/store.js` never finished: those writes neither succeeded nor failed. It now rejects on abort. Song saves that hit the quota therefore now show "Not saved" instead of hanging.
3. **A missing recording says so.** If a voice note's audio isn't in storage after loading, its lane shows "Recording missing: this browser didn’t keep it" instead of "loading audio…" forever. The track and the song are not changed.
4. **Deleting a song frees its recordings.**
   - After Confirm delete, its `aud:` entries are deleted, but only those no other saved song, the open song or the last-open copy uses. A song made with "Save a copy" shares the audio, so it stays until the last song using it is deleted.
   - A toast says "Deleted “X” and its recording".
   - If the open song has recordings waiting to be stored, it saves straight away so they go into the freed space.
   - Deleting a track doesn't delete its audio. Audio left over from earlier deletes is never swept.
   - Edge case: if a freed recording is still in memory and Undo brings its track back, the next save stores it again. Tested.

## Files (+116 / −22 incl. index.html)
- `src/daw.js` (+43/−6): `audStore`, `audHere`, `audHeader`, `audToast`, `audRetry`, `audFreeFor`; `AUD_PENDING` / `AUD_MISSING`; changes in `saveNamed`, `loadAudioFor`, `loadNamed`, `duplicateTrack`, `drawRolls` and the `data-pdel` handler.
- `src/store.js` (+2/−1): `onabort` in `IDB.tx`.
- `src/edit.js` (1 line, importFile).
- `src/studio.js` (+4/−3, voice take).
- `tests/smoke.mjs` (+28, 3 checks at the end): stubbed failing `aud:` write, missing label after a page reload, delete song frees its memo but keeps one shared with a copy.
- `index.html` rebuilt.
- No `src/actions.js` change was needed: it already reads `SAVE_FAIL`.

## How I tested (numbers)
- **Tester's repro** (CDP `Storage.overrideQuotaForOrigin` 20 MB, local server, three 30 s hums then a 4th):
  - **Before (main):** 4th hum shows "Added", "Saved 9:55 AM", `SAVE_FAIL` empty, assistant says "Saved “Quota song”". After restart, hum4 has no audio and the lane says "loading audio…".
  - **After (branch):** usage 5.1 / 10.2 / 15.2 MB, then 15.2 MB at the 4th. Toast says "Not enough browser storage to keep “hum4”…", header "Storage full", assistant says "Trying to save…". After restart hum1–3 are fine and hum4 shows "Recording missing". No page errors.
- **Deleting a song with a 3-minute memo** (from another song): main 30.4 MB before and after (memo still stored); branch 30.4 MB before, **0.1 MB** after. Save a copy: deleting the original kept the shared memo; deleting the copy too freed it.
- **Free space, then retry** (40 MB quota, an old song with a 3-min memo, then a 1-min memo in a new song): the new memo fails, header "Storage full". After deleting the old song the header goes back to "Saved", toast "There’s room now: “memo” is kept", usage 10.2 MB with the new memo stored.
- **Fake-mic voice take with failing storage:** mic status, toast, Keys' reply and header all correct. Copying that track while storage is still full shows "2 recordings". After storage is restored both are stored. A normal take still says "Saved “Voice note 3”".
- **Themes:** Emerald, Velvet and Sapphire checked (header label and the missing lane).

## Waiting branches that touch the same lines
- UX-18: `saveNamed` "untouched new song" line in `daw.js` (keep both).
- UX-20 and UX-24: importFile block in `edit.js`, now in `undoGroup`: swap their `IDB.put(...).catch(()=>{})` for `audStore(t.id,{sr,data:mono},base)`.
- UX-14: voice-take block in `studio.js`: keep `audStore` and `kept.then(...)` plus their key-follow lines.
- SE-6 and UX-27 (stereo `dataR`): `duplicateTrack` (use `audStore(c.id,rec,c.name)` with their `rec`) and `loadAudioFor` (keep this version; passes `r.dataR`). `audRetry` already writes `dataR`.
- SE-7 / SE-7bc / UX-1 / UX-4 / UX-6 also conflict in daw.js/studio.js but look old.
- Smoke test end: almost every waiting branch (append-only, keep both). AI-9 and QA-2 merge cleanly.

## Known limits
- The first failure may briefly show "Saving…" before the next autosave sets "Storage full" (~1.5 s).
- Non-quota failures use the same "Delete old songs" advice.
- Earlier leftover audio isn't cleaned up (separate owner question).
- 16-bit storage not done (per brief). No Worker or prompt change, no new actions.
- One unrelated smoke check ("opening the app starts a new empty song…") failed once on a busy run, passed after: flaky.
