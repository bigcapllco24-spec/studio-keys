# UX-29 · Re-check 2 (short) · qa-tester · 27 Dec 2026
preview-ux-29 is now at ef68bd5. Read `.claude/work/reports/UX-29-fix2.md`. In /home/claude/sk-qa-ux29: `git pull -q`, then (about 25 minutes):
1. `bash .claude/tools/check.sh` (any FAIL blocks; the known flaky reload line may fail once: re-run and say so).
2. Your q1d-switch2 with a browser close and relaunch after New song (≥ 6 runs, short gaps 0.8-2 s plus a couple longer): the Bassline must survive the close every time; no old waiting copy overwrites a newer save (edit the song again after reopening, reload, check the newer version wins).
3. A waiting song that you delete must not come back after a reload.
4. Quick normal-storage regression (import, take, copy, save/reopen, New song, reload): no `studiokeys.songWait` key left behind, nothing says "Storage full"/"missing" when it isn't.
Verdict READY / NOT READY with numbered problems; one-liners for lower findings. Write /home/claude/qa/ux-29/retest2.md and reply with the full text.
