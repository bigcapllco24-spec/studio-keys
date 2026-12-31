# UX-29 · Re-check after fix 1 · qa-tester · 27 Dec 2026
preview-ux-29 is now at b3f52ea. Read `.claude/work/reports/UX-29-fix1.md`. In your clone /home/claude/sk-qa-ux29: `git pull -q`, then:
1. `bash .claude/tools/check.sh` (any FAIL blocks; if the known flaky "opening the app starts a new empty song…" line fails, run once more and say so).
2. Your problem 1 repro (q1c-switch, ≥ 5 runs with different gaps) and the full q1-quota scenario: no edit lost on switching song, wording says storage is full, never "storage is blocked"; the leave toast is clear.
3. Lows 2-6 from your report: each fixed?
4. Quick regression of normal storage (import, take, copy, save/reopen, New song, Song view, Turn into notes; laptop + phone 360/390): nothing says "Storage full"/"missing" when it isn't, no extra toasts.
Verdict READY / NOT READY with numbered problems; one-liners for lower findings. Write /home/claude/qa/ux-29/retest.md and reply with the full text.
