# UX-32 · Branch check · qa-tester · 2 Jan 2027 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first.

Branch: `preview-ux-32` (head fe6d0cb, from main). Clone your own copy: `git clone -q -b preview-ux-32 https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa-ux32 && cd /home/claude/sk-qa-ux32`. Commit and push nothing. Save files as you go under `/home/claude/qa/ux-32/`.

## What it fixes (your bug qa-2027-01-02-2 from this morning)
Read `.claude/work/reports/UX-32-build.md` (dev's report) and `.claude/log/2027-01-02-UX-32-build-brief.md` (what done looks like). In short: each saved song has a revision; a save never overwrites a newer one from another tab; a tab with no edits reloads the other tab's version quietly; edits on both sides show a bar "This song was changed in another tab." with Load it / Keep mine as a copy (autosave off, header "Not saved" meanwhile); a song deleted in another tab is kept as a new song if edited; the page-load recovery never overwrites a newer save.

## Job
1. `bash .claude/tools/check.sh` (any FAIL blocks; note count and time).
2. Re-run your two-tab sequence from this morning and say what each tab shows and what is stored after each step.
3. Try to lose work: both tabs editing at once, three tabs, a tab asleep in the background then woken, closing a tab while the bar is open, deleting the song in one tab while the other edits, Save a copy in one tab, renaming in one tab, a voice note added in one tab, reload within a second of an edit. Nothing a musician made may disappear without a clear choice.
4. Regression with one tab only: autosave timing, header states, Open song / New song / Save a copy / delete, reload keeps the last edit in the same song (not a copy), Undo; no new bars or toasts; laptop and phone 390 look right in all three themes.
5. Verdict: READY or NOT READY with numbered problems (steps, severity). Lower findings as one-liners.

Write `/home/claude/qa/ux-32/report.md`. Reply with the full report text.
