# UX-29 re-check after fix 1 · qa-tester · 27 Dec 2026 · preview-ux-29 @ b3f52ea

## Verdict: READY (with one edge case for the lead to weigh, below)

All the asks from my first report are fixed:
- The song record is written first and retries are throttled.
- The wording says storage is full and never "storage is blocked".
- Leaving a song with an unsaved change shows a clear 8 s toast, and a follow-up when the change is saved or given up.
- Lows 2-6 are fixed.
- check.sh is green, and the normal-storage regression is clean at 1400, 390 and 360.

One edge case remains. It is no longer silent and can be recovered, but it is still worse than `main` in one respect, so the lead should decide whether it blocks.

## Remaining finding

### 1. (low-medium, follow-up) If the song's first save after a failed recording also fails, it can stay unsaved for the rest of the session, while `main` keeps it
Steps (20 MB quota, script `q1d-switch2.mjs`):
1. New song, add drums, import hum1, hum2 and hum3 (all stored).
2. Import hum4 (it doesn't fit).
3. Ask for a bassline, wait 0.8-2 s, then Keys "save the song".
4. Click New song.

**Branch: 3 of 9 runs at short gaps (0.8 s twice, 2 s once).** The rest kept everything: 6/6 at gaps of 2.5-5 s, 4/4 in the original `q1c` script and 1 more at 1.5 s.
- **Keys:** "Trying to save “Switch song” again: last time this browser couldn’t (not enough browser storage)".
- **Toast:** "Couldn’t save “Switch song”: browser storage is full. Delete old songs in Open song… to make room."
- **Leave toast (8 s):** "Your last changes to “Switch song” couldn’t be saved yet: browser storage is full. Trying again for a few seconds…"
- **At +28 s:** "Your last changes to “Switch song” couldn’t be saved: browser storage is full. They come back if you open it again before closing the page."
- **Storage:** usage stayed at 20.3 MB for the whole 40 s (it never dropped back to 15.2), so the record never landed.
- **Reopening in the same session** gives the waiting version (Drums, hum1–hum4, Bassline) with the header "Storage full". If the user closes the page instead, the Bassline and the hum4 lane are gone.

**Main (e08de47): 0 of 7 runs** with the same scripts (3 runs of `q1d` at gaps 0.8/0.8/2 s, 4 runs of `q1c`) lost the song's edits.
- On main the header said "Saved" and usage stayed at 15.2 MB, but hum4's audio was silently not kept (the original bug).

My guess, for the dev: on the branch, Chrome keeps counting the failed 5 MB write (20.3 MB) and only drops it after a later successful write. On main it doesn't count it at all. Something on the branch may keep the aborted write's value or error alive (for example, the rejection now carries `t.error`). That's not proven.

Why I still say READY:
- Every step tells the user the truth in plain words.
- The work can be recovered in the session.
- Freeing space with the song open stores it at once (seen in the q1 session 2 run).
- On main, the recording is lost every time, with no word.

### Lower findings (one line each)
2. (low) Reopening a waiting song after storage has room again keeps the header at "Storage full" (no retry runs; retries stopped after about 30 s). It only saves on the next edit or Save. Reopening could start `songWaitRetry()`. I didn't check whether a reload alone rescues it.
3. (low, by design) With no song deleted, a recording retry waits 20 s after a failure: edits at 5, 12 and 19 s still showed "Storage full", and the edit at 23 s gave "There’s room now: “hum1” is kept". That's fine, just noting it.
4. (low, unchanged, owner question) Deleting the song you're in still leaves its recording stored after a reload.

## What I checked (numbers)
1. **check.sh:** CHECK OK, SMOKE OK 95 checks (97 PASS lines), 0 FAIL, 2 min 13 s. The known flaky line passed on the first run.
2. **Problem 1:**
   - **Branch:** 6 runs of `q1d` (gaps 0.8/2/2.5/3/4/5 s), 3 more at 0.8/2/1.5 s with a 40 s wait, and 4 runs of `q1c` (0.8 s ×3, 1.5 s).
   - **Main:** 4 runs of `q1c` and 3 runs of `q1d`.
   - **Results:** see finding 1. The words "storage is blocked" never appeared; every failure said "storage is full" or "not enough browser storage".
3. **Full q1-quota scenario (3 sessions):**
   - **Session 1:**
     - hum3 fails with the 8 s toast and "Storage full".
     - Keys: "…couldn’t (not enough browser storage to keep “hum3”)".
     - The voice take fit this time: "Saved “Voice note 1”." (the failing take path was covered in round 1).
     - Copy while full: storage toast for “hum1 copy”, tooltip "…2 recordings".
     - After New song: header "New song" with an empty tooltip, `SAVE_FAIL` empty, and Keys "Saved “Untitled check”" (low 2 fixed).
   - **Session 2:**
     - Header "**Saved · 2 missing**", with the tooltip "Saved 11:12 AM. 2 recordings are missing: this browser didn’t keep them." (low 3 fixed). Voice note 1 plays; hum1 copy and hum3 say "Recording missing".
     - hum4 fails again: header "Storage full", tooltip "Your latest changes aren’t saved yet…".
     - Deleting "Old memo song" gave "Deleted “Old memo song” and its recording", then "There’s room now: “hum4” is kept". Usage went from 21.4 to 16.4 MB.
   - **Session 3:** hum4 plays, and the header still says "Saved · 2 missing".
4. **Waiting song record (stubbed `projects` write failing):**
   - **Room back within 30 s:** the leave toast, then "Your last changes to “Wait A” are saved now", and the Bassline is stored.
   - **Full for 33 s:** the leave toast, then at about 30 s the toast "…couldn’t be saved… They come back if you open it again before closing the page". Open song… lists the waiting song meanwhile, and reopening it shows its Chords.
5. **Lows 4-6:**
   - Copy on a missing recording: "“hum1” has no audio in this browser, so there’s nothing to copy." No track is added.
   - Keys "turn hum1 into a bassline" and the lane's Turn into notes: "“hum1” has no audio in this browser, so there’s nothing to turn into notes." It's both the reply and a toast, and no track is added.
   - The lane label "Recording missing" fits at 360. The header "Saved · 1 missing" is 123 px wide at 360 with no overflow.
6. **Regression, normal storage (laptop 1400, phone 390, phone 360):** I tested import of sing.wav, a fake-mic voice take ("Saved “Voice note 1”."), Copy via the button, Save, Keys save ("Saved “Regress song”"), New song, reopen, a restart, Song view (1-loop MP3, 183 KB) and Turn into notes (9 notes on laptop, 10 on phone).
   - The only header texts seen were "Saved …" and "Saving…".
   - Nothing said "Storage full" or "missing", there were no extra toasts and no page errors.
   - With the stubbed full storage, the toast stays 8 s on all three sizes.

## Screenshots (/home/claude/qa/ux-29/shots/)
- `q6-360-missing-lane.png`: "Recording missing" lane at 360
- `q6-360-header-missing.png`: header "Saved · 1 missing" at 360
- `q3-laptop-*.png`, `q3-phone-*.png`, `q3-phone360-*.png`: the normal flow, overwritten by this run

## Files
- This report: `/home/claude/qa/ux-29/retest.md`.
- Logs in `/home/claude/qa/ux-29/`:
  - `recheck.log`: check.sh
  - `q1d.log`: the last branch batch; the first batch is in this text
  - `q1d-main.log` and `q1c-main-rerun.log`: main
  - `q1-recheck.log`: the full quota run
  - `q6.log`: waiting songs and lows
  - `q7.log`: the throttle
  - `q3-re-laptop.log`, `q3-re-phone.log`, `q3-re-phone360.log`: the regression
- New scripts are in `/home/claude/qa/ux-29/scripts/`: `q1d-switch2`, `q6-wait` and `q7-throttle`, each with the `.mjs` extension.
- Nothing was committed or pushed.
