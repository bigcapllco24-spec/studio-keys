# UX-32 · Re-check after fix 1 · qa-tester · 2 Jan 2027 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` and `.claude/standards/dev-standards.md` first.

Branch `preview-ux-32`, head c9c8be9. Use your clone `/home/claude/sk-qa-ux32` (`git fetch && git checkout -q preview-ux-32 && git reset -q --hard origin/preview-ux-32`; clone again if it's gone). Commit and push nothing. Save files under `/home/claude/qa/ux-32-re/`.

Read your report `.claude/work/reports/UX-32-test.md` and the dev's `.claude/work/reports/UX-32-fix1.md` (what changed: per-tab recovery copies, the asked tab keeps its version as a numbered "(copy)" when hidden or closed, the deleted note goes away with the song change, numbered copies, Confirm delete survives a list refresh). Note the behaviour change: a tab asked while hidden keeps a copy at once instead of showing the bar (in headless Chrome use `page.bringToFront()` for the page that should show the bar).

## Job
1. `bash .claude/tools/check.sh` (any FAIL blocks; count and time; note the load).
2. Your problem 1 (long and short versions) and every LOW finding: fixed or not, with what is stored.
3. Try again to lose work with the new code: crash a tab (CDP Page.crash) with and without the bar, two pages opening at once after a crash (no double recovery), switching tabs back and forth with the bar open (no pile of copies), a voice note in the asked tab, delete in one tab while the other is asked.
4. One tab only regression: autosave timing, reload within a second stays in the same song with no copies and no extra toasts, Open/New/Save a copy/delete, Undo; localStorage doesn't grow without bound across many reloads (count `project:*` keys after 10 reloads and after closing tabs).
5. Verdict: READY or NOT READY with numbered problems. Lower findings as one-liners.

Write `/home/claude/qa/ux-32-re/report.md`. Reply with the full report text.
