# UX-25 · Branch check · qa-tester · 19 Dec 2026 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first.

Branch: `preview-ux-25` (head 251d125, from main 0319692). Clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa25 && cd /home/claude/sk-qa25 && git checkout preview-ux-25`. Commit and push nothing.

The fix is for your own bug from this morning (HQ qa-2026-12-19-2: deleting a Sound Lab sound silences every track using it). Developer's report: `.claude/work/reports/UX-25-build.md` (read it). Your session scripts are in `/home/claude/qa/2026-12-19/js/`.

## Job
1. `bash .claude/tools/check.sh` (any FAIL blocks).
2. Focused test like a producer:
   - your original steps: Lab bass on the Bassline → × → is the dialog clear (song names, what it switches to)? Keep keeps it; Delete → the track plays a built-in sound (measure the stem), menu says "Missing → …", same after reload; picking a new sound clears the missing state.
   - an unused Lab synth and an unused sampler: one click, Undo in the toast brings it back (sampler audio after reload too); let the toast expire: really gone.
   - a sound used in 2+ saved songs but not the open one; a sound loaded on the keys or pads; deleting two sounds quickly in a row (does Undo bring back the right one?); Escape, backdrop click, keyboard-only use of the dialog; phone 390x844 (dialog fits, buttons reachable).
   - exports with a missing sound: MP3 and Ableton zip (stem not silent, no clipping), MIDI export.
   - nothing else changed: songs list, Sound Lab add, keys/pads sounds.
3. Verdict READY / NOT READY with numbered issues (steps, severity). Low nits as one-liners.

Write `/home/claude/qa/ux-25/report.md`. Reply with the full report text.
