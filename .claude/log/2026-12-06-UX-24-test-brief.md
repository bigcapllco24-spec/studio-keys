# UX-24 · Branch check · qa-tester · 6 Dec 2026 (Sun 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first ("Quality bar": every change is undoable; editing as direct as Ableton).

Branch: `preview-ux-24` (head e3ad2c2), built on `preview-ux-20`. Clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa24 && cd /home/claude/sk-qa24 && git checkout preview-ux-24`. Commit and push nothing.

It fixes the two bugs you filed this morning (qa-2026-12-06-1 paste position, qa-2026-12-06-2 quantize at the loop end; your bugs file: `.claude/work/reports/QA-1-daily-2026-12-06-bugs.json`). The developer's report: `.claude/work/reports/UX-24-build.md` (rules for where Ctrl+V lands, quantize wrap, arrow-key limits).

## Job
1. `bash .claude/tools/check.sh` (any FAIL blocks).
2. Re-run your own steps for both bugs with real mouse and keys (Song mode A → empty B; bar 2 Melody → Chords; Ctrl+X/Ctrl+V; sung melody last note 15.75 at Grid 1/4; Bodzin melody at 1/8). Then try to break it like a producer: paste into a part with a different loop length or after changing bars, paste into pattern B of another track, repeated Ctrl+V, Ctrl+D at the loop end (UX-20 must still be one Undo and grow 4 → 8), cut from A and paste into B, quantize a selection vs all, quantize a drum track, arrow keys on a chord near 0/127 and at the loop end, Undo/Redo after each, save and reopen.
3. Check nothing else in the editor changed (draw mode, velocity, delete, Escape, Space).

## Report back
READY or NOT READY, numbered problems with steps (only ones caused or left by this branch; anything already on the board as a one-liner), what you checked with numbers.
