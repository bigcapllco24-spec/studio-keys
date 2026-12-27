# UX-29 branch check · qa-tester · 27 Dec 2026 · preview-ux-29 @ 4c80148

## Verdict: NOT READY (1 medium problem, small fix; everything else in the brief works)

The fix does what the bug asked for. A recording that can't be stored now gets an 8 s message. The header shows "Storage full" or "Not saved", never "Saved". Keys never says "Saved". Freeing space stores the waiting recording, and "Recording missing" appears after a restart. Deleting songs frees their recordings safely.

One new problem comes from the retry itself. When storage is full, every autosave first tries to write the waiting recordings again (several MB each). Chrome counts each failed write against the quota for about 5-10 s, so the small song save right after it can fail too. If the user then switches song, the song's latest **non-recording** edits are lost without a message. On `main` the same steps keep them.

## Problems

### 1. (medium) When storage is full, normal edits can be lost on switching song, and the message says "storage is blocked"
Steps (local server, CDP `Storage.overrideQuotaForOrigin` 20 MB, fresh profile):
1. New song, add drums, import hum1, hum2 and hum3 (30 s each; all three are stored, 15.2 MB).
2. Import hum4. The toast says "Not enough browser storage to keep “hum4”…" and the header says "Storage full" (correct).
3. Ask for a bassline (`add_bass`). Wait about 3 s: the header changes to **"Not saved"**.
4. Click **New song**. No message appears.
5. Open song… → the song has Drums, hum1–hum4 and **no Bassline**.

- **On the branch:** the Bassline was lost in 1 of 4 runs (gaps of 3 s, 2 s and 5 s were tried). In the bigger run it was lost too: take a voice note while full, then Copy hum1, then New song. "Voice note 1" and "hum1 copy" vanished from the song completely, not even as "Recording missing" lanes.
- **On `main` (ca678c8):** 2 of 2 runs kept the Bassline.

Why it happens (measured):
- After a retried 5 MB write fails, `navigator.storage.estimate()` reads 20.3 MB for about 5-10 s, then drops back to 15.2 MB.
- A 2 KB `IDB.put` to `projects` inside that window fails with `QuotaExceededError` and an **empty message**.
- `saveNamed` calls `audRetry()` before the song `put`, so the song write lands inside the window.
- The `saveNamed` catch then sets `SAVE_FAIL='storage is blocked'` (the fallback for an empty message).
- What the user sees: the header flips between "Storage full" and "Not saved", the tooltip still talks about recordings, and an explicit Save gives the toast "Couldn’t save in this browser: storage is blocked".
- Keys replies: "Trying to save “Quota song” again: last time this browser couldn’t (storage is blocked)". It's true that saving failed, but the wording is wrong: storage is full, not blocked.

Likely fix (studio-ux-dev, `src/daw.js` `saveNamed`):
1. Write the song record first, then retry the recordings.
2. In the catch, treat `QuotaExceededError` (`audFull(e)`) as "Storage full" with plain words.
3. Optionally, show a toast when leaving a song (`newSong` / `loadNamed`) whose last save failed.

### Lower findings (one line each)
2. (low) After **New song**, `#saveState` keeps the old tooltip ("Not enough browser storage to keep 3 recordings…") and `SAVE_FAIL` carries over. Keys "save the song" on the empty new song then says "Trying to save “Untitled check” again: last time this browser couldn’t (storage is blocked)". Cause: `newSong` doesn't clear `title` / `SAVE_FAIL`.
3. (low) After a restart, the header says "Saved 10:14 AM" while a lane says "Recording missing". The lane is clear, but the brief said the header shouldn't say "Saved" while the open song has a voice note with no stored audio. Something like "Saved · 1 recording missing" would match.
4. (low) **Copy** on a "Recording missing" track makes a silent "hum1 copy" whose lane says "loading audio…" forever. The toast says "Duplicated “hum1”". The copy isn't added to `AUD_MISSING`.
5. (low) "turn hum1 into a bassline" on a missing recording does nothing: no reply, no toast (`runActions` returns an empty string).
6. (low) Phone 390: the lane text is clipped ("Recording missing: this browser didn’t keep" loses "it"). A shorter label like "Recording missing" would fit at 360 too.
7. (low, as designed) Deleting the song you're in never frees its recording. If you don't edit it, after a reload the song is gone but its audio stays (measured: a 5 MB orphan). This belongs with the owner's "clean up storage" question.

## What I checked (numbers)
1. **check.sh:** CHECK OK, SMOKE OK 94 checks (96 PASS lines including bundle and worker), 0 FAIL, 2 min 11 s. The 3 new UX-29 smoke lines pass.
2. **Quota repro (20 MB):**
   - **Fill-up:** the old song with hum5 took 5.1 MB, then Quota song: sing.wav 5.6 MB, hum1 10.6 MB, hum2 15.7 MB, and **hum3 failed**.
   - **What the user sees:**
     - The toast "Not enough browser storage to keep “hum3”. It plays now, but it will be gone after a reload. Delete old songs in Open song… to make room." replaces "Added" at once and stays **8.0 s** (normal toasts 3.2 s).
     - The header said "Storage full" already 1.2 s after the import; I never saw "Saved".
     - The track keeps playing from memory.
   - **Keys (Basic mode "save the song"):** "Trying to save “Quota song” again: last time this browser couldn’t (not enough browser storage to keep “hum3”)". It never said "Saved".
   - **Voice take while full (fake mic):**
     - The mic status goes "Recorded “Voice note 1”." then "“Voice note 1” plays now, but this browser couldn’t keep it."
     - Keys says: "Recorded “Voice note 1”. It plays with the loop now, but there isn’t enough browser storage to keep it after a reload. Delete old songs in Open song… to make room."
     - There was one 8 s toast and no "Saved" anywhere.
   - **Copy hum1 while full:** "Duplicated “hum1”", then the storage toast for “hum1 copy”. The tooltip says "…keep 3 recordings".
   - **After the restart:** hum1, hum2 and sing play, and hum3 shows "Recording missing: this browser didn’t keep it". Voice note 1 and hum1 copy were gone (problem 1). The header said "Saved 10:14 AM" (finding 3). No page errors.
3. **Free space and retry:**
   - In session 2, importing hum4 failed again ("Storage full", or "Not saved" in the transient window).
   - Open song… → Delete → Confirm on "Old memo song" gave the toast "Deleted “Old memo song” and its recording", then "There’s room now: “hum4” is kept".
   - The header went back to "Saved 10:15 AM" and usage dropped from 20.7 to 15.7 MB.
   - After a second restart, hum4 plays.
4. **Delete-song safety (normal quota):**
   - **Song plus its Save-a-copy:** deleting the original kept the memo (still stored, 5.1 MB, and the copy plays after a restart). Deleting the copy freed it (0.1 MB), with the toast "Deleted … and its recording".
   - **Delete a voice-note track, Undo, restart:** it plays.
   - **Delete the open song:** it stays open with "Not saved" and the toast "…stays open here and saves again only if you change it". The memo stays stored and keeps playing. After one edit it's back in the list as "Saved", and it plays after a restart.
   - **Edge case:** in a copy, delete its memo track, then delete the original (the memo is freed). Undo in the copy stores it again, and it plays after a restart.
5. **Regression, normal storage, laptop 1400 and phone 390:** I tested import of sing.wav, a fake-mic voice take ("Saved “Voice note 1”."), Copy via the button, Save, Keys save ("Saved “Regress song”"), New song, reopen from Open song…, and a restart.
   - All 4 tracks came back with audio after reopening and after the restart.
   - Song view rendered (1-loop MP3, 183 KB).
   - Turn into notes via the lane menu gave 9 notes (laptop) and 10 notes (phone).
   - The only header texts seen were "Saved …" and "Saving…", never "Storage full" or "Not saved".
   - No extra toasts and no page errors.
   - The header box is 101 px for "Saved 10:28 AM" and 87 px for "Storage full", with no overflow at 1400 or 390.
   - The "Recording missing" lane looks right in Emerald, Velvet and Sapphire.

## Screenshots (/home/claude/qa/ux-29/shots/)
- `q1-s1-voice-take-full.png`: header "Not saved" with the storage toast after a voice take while full
- `q1-s2-restart-missing.png`: after the restart: "Saved 10:14 AM", Opened
- `q1-s2-after-free.png`: after deleting the old song
- `q4-laptop-storage-full.png`, `q4-phone-storage-full.png`: header "Storage full" and the 8 s toast
- `q4-laptop-missing-lane.png`, `q4-phone-missing-lane.png` (clipped at 390), `q4-phone-missing-velvet.png`, `q4-laptop-missing-sapphire.png`
- `q3-laptop-tracks.png`, `q3-phone-tracks.png`, `q3-*-turned.png`, `q3-*-open-songs.png`: the normal flow
- `q2-c-open-song-deleted.png`: open song deleted, "Not saved"

## Logs and scripts
- Logs: `/home/claude/qa/ux-29/check.log` and `q1.log`, `q1b.log` (the transient-quota probe), `q1c.log` (the song-switch repro), `q2.log`, `q3-laptop.log`, `q3-phone.log`, `q4.log` and `q5.log` in `/home/claude/qa/ux-29/`.
- Scripts are in `/home/claude/qa/ux-29/scripts/`: `lib.mjs`, then `q1-quota`, `q1b-probe`, `q1c-switch` (`SKO=http://127.0.0.1:8792` runs it on main), `q2-delete`, `q3-regress`, `q4-look` and `q5-missing`, each with the `.mjs` extension. They need `python3 -m http.server 8791` in the clone.
