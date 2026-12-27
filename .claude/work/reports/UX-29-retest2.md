# UX-29 re-check 2 · qa-tester · 27 Dec 2026 · preview-ux-29 @ ef68bd5

## Verdict: READY

A waiting song now survives closing the browser: the Bassline came back in 8 of 8 runs. A newer save always wins over an older waiting copy, a deleted waiting song stays deleted after a reload, and normal storage leaves no `studiokeys.songWait` key behind. check.sh is green.

## Problems
None that block.

### Lower findings (one line each)
1. (low) After a waiting song lands or is deleted, `localStorage['studiokeys.songWait']` stays behind as the string `"null"`, not removed. It's harmless: in the normal flow the key never appears. It would be tidier to `localStorage.removeItem` it.
2. (info) In 1 of 8 runs (0.8 s gap), Chrome got stuck at 20.3 MB in the same session, as the dev described. The song waited in localStorage (8 KB) and landed after the browser was relaunched.

## What I checked (numbers)
1. **check.sh:** CHECK OK, SMOKE OK 96 checks, 0 FAIL, 2 min 23 s. The known flaky reload line passed on the first run.
2. **Close and relaunch (`q1e-close.mjs`, 20 MB quota, 8 runs, gaps 0.8/0.8/1/1.5/2/2/4/5 s):**
   - **Steps:** import hum1–hum3, hum4 doesn't fit, add a bassline, wait the gap, Keys save, New song, close the browser, relaunch.
   - **After the relaunch:** the Bassline (and the hum4 lane) was **KEPT 8/8**, and the songWait key was cleared in every run.
   - **Newer wins:** after reopening, add Chords, wait for the save, reload the page. Chords **KEPT 8/8** and the Bassline still there 8/8. No page errors.
   - **Stale copy:** I put an older copy of a song into `studiokeys.songWait` by hand while a newer version (with Chords) was stored, then reloaded. The newer version stayed and the stale copy was dropped.
3. **Deleting a waiting song (stubbed failing `projects` write):**
   - **Stored before, then waiting ("Keep me"):** deleted in Open song…, reloaded: not back. Meanwhile the other waiting song ("Wait del") was restored and stored after the reload.
   - **Stored before, then waiting ("Wait del 2"):** deleted, reloaded: not back.
   - **Never stored, only waiting ("Never stored"):** deleted, reloaded: the songs list is empty.
   - **The open song while waiting:** deleted ("Not saved" and "…stays open here and saves again only if you change it"), reloaded: not back, and the app opens a new song.
4. **Normal-storage regression:** I tested import of sing.wav, a fake-mic voice take, Copy, Save, New song, reopen from Open song…, a reload and open after the reload.
   - The songWait key was absent at every step.
   - The header only said "Saved …" or "New song", never "Storage full" or "missing".
   - Only the usual toasts appeared, and there were no page errors.

## Files
- This report: `/home/claude/qa/ux-29/retest2.md`.
- Logs in `/home/claude/qa/ux-29/`: `recheck2.log`, `q1e.log`, `q8.log` and `q9.log`.
- New scripts are in `/home/claude/qa/ux-29/scripts/`: `q1e-close`, `q8-waitdel` and `q9-final`, each with the `.mjs` extension.
- Nothing was committed or pushed.
