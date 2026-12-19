# UX-25 · re-check · qa-tester · 19 Dec 2026
Read `.claude/agents/qa-tester.md` first. Branch `preview-ux-25`, head d3f340b. Your copy /home/claude/sk-qa25 (`git fetch && git checkout preview-ux-25 && git pull`). Commit and push nothing.
Your first check (`.claude/work/reports/UX-25-test.md`) was NOT READY; the developer's fix report is `.claude/work/reports/UX-25-fix1.md`.
1. `bash .claude/tools/check.sh` (any FAIL blocks).
2. Re-run your bug 1 steps exactly (two deletes ~4 s apart, Undo at ~9 s), plus lows 2-6 (another toast during the window, two quick deletes, keyboard path through the dialog and to Undo, one-shot Lab hit on a Melody track → melody sound, short label). Then a quick regression of your original steps (used sound → dialog → Delete → stand-in plays, reload, pick a new sound; unused sampler Undo after reload; exports with a missing sound) — numbers only where they changed.
3. Note: src/core.js toast() changed by one line (clears .act, calls toastIdle): check ordinary toasts across the app still show and fade (save, export, keys pick).
Verdict READY / NOT READY. Write /home/claude/qa/ux-25/retest.md and reply with the full text.
