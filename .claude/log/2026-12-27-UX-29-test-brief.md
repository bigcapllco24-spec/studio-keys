# UX-29 · Branch check · qa-tester · 27 Dec 2026 (Sun 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first.

Branch: `preview-ux-29` (head 4c80148, from main). Clone your own copy: `git clone -q -b preview-ux-29 https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa-ux29 && cd /home/claude/sk-qa-ux29`. Commit and push nothing. Save files as you go under `/home/claude/qa/ux-29/`.

## What it fixes (your bug qa-2026-12-27-1 from this morning)
Read `.claude/work/reports/UX-29-build.md` (dev's report) and `.claude/log/2026-12-27-UX-29-build-brief.md` (what done looks like). In short: a voice note that can't be stored shows a clear 8 s message and the header says "Storage full" (never "Saved"); every save retries and says when it's kept; a track whose audio is missing shows "Recording missing" instead of "loading audio…"; deleting a song frees its voice-note audio unless another song (e.g. Save a copy) uses it; `IDB.tx` now rejects on abort.

## Job
1. `bash .claude/tools/check.sh` (any FAIL blocks; note count and time).
2. Re-run your own quota repro from this morning (CDP `Storage.overrideQuotaForOrigin`, 20 MB): import, voice take (fake mic) and duplicate a voice-note track when full. What does the user see, what does Keys say (Basic mode "save the song"), what comes back after a restart?
3. Free space and retry: delete an old song with a memo, confirm the waiting recording gets stored and the header goes back to "Saved".
4. Delete-song safety: a song and its Save-a-copy share a memo: deleting one keeps it, deleting both frees it. Deleting a voice-note track then Undo still plays after a reload. Deleting the open song (stays open, "Not saved") must not lose its recording.
5. Regression: normal (non-full) storage: import, take, duplicate, save/reopen, Song view with voice notes, Turn into notes; nothing says "Storage full" when it isn't; no extra toasts; save status in the header looks right on laptop and phone 390.
6. Verdict: READY or NOT READY with numbered problems (steps, severity). Lower findings as one-liners.

Write `/home/claude/qa/ux-29/report.md`. Reply with the full report text.
