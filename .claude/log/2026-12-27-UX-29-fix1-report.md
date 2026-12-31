# UX-29 fix 1 report (studio-ux-dev) · 27 Dec 2026 · preview-ux-29 head b3f52ea (WIP 970c245)
check.sh: CHECK OK, SMOKE OK 95 checks. Tester's medium problem gone: q1c-switch kept the Bassline 6/6 (was 2/6 on 4c80148).

1. (medium) saveNamed writes the song record first, then retries waiting recordings; after a failed recording write retries wait 20 s and stop at the first failure in a pass (deleting a song retries at once). A song record that can't be written waits in memory (SONG_WAIT) and is retried every 3 s for ~30 s; reopening it meanwhile opens the waiting version; deleting drops it; the freeing check treats waiting songs as in use. Quota errors (incl. empty-message QuotaExceededError) say "Storage full" / "not enough browser storage"; explicit Save: "Couldn’t save “X”: browser storage is full. Delete old songs in Open song… to make room." Never "storage is blocked" for a full disk. Leaving a song with an unsaved last change shows an 8 s toast ("…couldn’t be saved yet: browser storage is full. Trying again for a few seconds…"), then "…are saved now" or "…They come back if you open it again before closing the page."
2. (low) New song / open another clear the old #saveState tooltip and SAVE_FAIL.
3. (low) Header "Saved · 1 missing" after loading a song with a missing recording and after later saves (fits UX-18 box at 360; tooltip explains).
4. (low) Copy on a voice note with no audio refuses with a plain toast (or "still loading").
5. (low) "turn ‹missing› into a bassline" and lane Turn into notes say "“hum1” has no audio in this browser, so there’s nothing to turn into notes." (reply + toast).
6. (low) Lane label "Recording missing" (fits 360).
7. Not changed: open song's orphaned audio (owner question).

Files since 4c80148: src/daw.js (saveNamed, hdrSaved, SONG_WAIT/songWaitRun/songLeaveWarn, audToastText, audNone, AUD_FAIL_AT throttle, loadNamed, newSong, openSongs, delete handler, duplicateTrack, lane label), src/edit.js 2 lines, tests/smoke.mjs +18/−3, index.html. Branch total vs main: daw.js +84, edit.js 6, store.js 3, studio.js 7, smoke +40.

Tests: q1c-switch 6 runs (gaps 2000/3000/5000/800/4000/2500 ms): before 2/6 Bassline kept, "Not saved" in 4; after 6/6, all hums kept, header "Storage full" (or "Saving…" at 800 ms). q1-quota 3-session scenario: toast/header/Keys right; after restart Voice note 1 (with audio) and hum1 copy ("Recording missing") still in the song; header "Saved · 2 missing"; New song clean, Keys "Saved “Untitled check”"; delete old song → "Deleted … and its recording", "There’s room now: “hum4” is kept", hum4 plays after restart. Phone 360 OK. Flaky smoke line "opening the app starts a new empty song…" failed 1 of 4 runs (known flake; AI-17-retest3, SE-8-retest2); final solo run CHECK OK.

Merge: same list as the build report; UX-18's saveNamed conflict is a bit bigger (keep this version, put UX-18's "Saves automatically" header on the early-return line).
Left: voice-take failure path covered by the stubbed test only in this round; an unretried recording shows "Recording missing" after reload (by design); open song's orphaned audio = owner question.
