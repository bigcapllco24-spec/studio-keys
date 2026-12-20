# QA-1 · Daily session · qa-tester · 20 Dec 2026 (Sun 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since 22 Nov (product head d18ef74; only `.claude/` housekeeping since). Commit and push nothing (you never change product code; the lead files your report).

Your last sessions already covered a lot. Read `.claude/work/reports/QA-1-daily-2026-12-19.md`, `QA-1-daily-2026-12-06.md`, `QA-1-daily-2026-12-05.md` and `QA-1-daily-2026-11-28.md` first and do NOT repeat them. Fresh machine: `uptime` before timing anything. Save files as you go (to `/home/claude/qa/2026-12-20/`).

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, only in areas the last sessions did not cover in depth:
   - the north-star loop end to end: describe a vibe by artist (try 3 not used before, e.g. Anyma, Fred again.., Peggy Gou), then sing a bassline and then chords over it (fake mic from `tests/fixtures/sing.wav`), then 'make it a song': are the sung notes kept as sung, do the sung parts sit in time with the beat, do they survive the arrangement?
   - Keys changing only the part you name (Basic mode, offline parser): 15 natural one-part comments on a full beat ('the kick is too loud', 'brighter chords', 'less busy hats', 'shorter bass notes', ...): does anything else change (diff the project state before/after)?
   - the looper and live play: fake MIDI keyboard playing over the loop, recording a take with the sustain pedal (CC64) and the mod wheel, overdub, undo the take;
   - Song view editing by keyboard: select sections, duplicate/move/delete sections, rename, Undo/Redo across 10+ steps; does playback follow the edits without glitches?
   - tempo and key changes on a full song: change tempo while playing, change key on a song with sung parts; do exports (loop MP3) still line up?
3. Known and already on the board (don't file again): everything in your 21, 22, 28 Nov and 5, 6, 19 Dec reports, everything under "Follow-ups noted" in `.claude/board.md`, SE-12, SE-13, UX-25, and every branch waiting for the owner (AI-9, AI-14, AI-15, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18, UX-19, UX-20, UX-21, UX-22, UX-23, UX-24, UX-25). Before filing, check the matching preview branch: if the bug is already fixed there, say so in a one-liner instead of filing.
4. The owner hasn't reviewed for about four weeks and 24 test links are waiting: file **at most 2 bugs**, only real ones a musician would notice (medium or high), and **no ideas** this time. Lower findings go in the report as one-liners.

Write `/home/claude/qa/2026-12-20/report.md` and `bugs.json` (same shape as `.claude/work/reports/QA-1-daily-2026-12-19-bugs.json` if it exists, else `QA-1-daily-2026-12-06-bugs.json`) as your role says.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, and the low one-liners. Reply with the full report text, and paste the bugs.json content at the end.
