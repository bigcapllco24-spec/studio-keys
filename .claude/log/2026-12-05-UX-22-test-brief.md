# UX-22 · Branch check · qa-tester · 5 Dec 2026 (Sat 10:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first.

GitHub is READ-ONLY for us right now, so the branch is NOT on GitHub. Get it from the developer's local copy:
`git clone -q /home/claude/sk-ux22 /home/claude/sk-qa22 && cd /home/claude/sk-qa22 && git checkout preview-ux-22` (its base is `origin/preview-ux-15` on GitHub: `git fetch -q https://github.com/bigcapllco24-spec/studio-keys` if you need it). Work only in /home/claude/sk-qa22; another tester checks the other branch in parallel. Commit and push nothing; don't touch /home/claude/sk-ux22.

## What it is
UX-22 (unplugging a MIDI keyboard releases its held notes, pedal and sostenuto; HQ bug qa-2026-12-05-1). Built on preview-ux-15. The developer's report is in `/home/claude/studio-keys/.claude/work/reports/UX-22-build.md`. Read it, then try to break it.

## Job
1. `bash .claude/tools/check.sh` (any FAIL = NOT READY).
2. Focused test of the fix in headless Chrome against the built index.html, with your own cases beyond the developer's (e.g. for UX-22: unplug during a pitch bend, unplug while recording, two keyboards with the same key held, replug then play, pads; for UX-23: Mixer pan, master controls, touch-style pointer events, undo right after a drag, a drag while playing, Ctrl+Z inside the 0.5 s settle, Redo chain, a note edit then a drag then undo twice).
3. Check nothing nearby broke (for UX-22: UX-15's pedal Flip / It's fine and knob auto-map; for UX-23: every other undo step: notes, Ctrl+D, paste, tempo, Keys actions, Song view edits).
4. Verdict READY / NOT READY. NOT READY only for real problems a musician would hit; list nits separately.

## Report back
Verdict, what you tested with numbers, problems (steps, severity, likely file), nits. Keep it short.
