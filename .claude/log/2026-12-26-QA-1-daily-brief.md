# QA-1 · Daily session · qa-tester · 26 Dec 2026 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since 22 Nov (product head d18ef74; only `.claude/` housekeeping since). Commit and push nothing (you never change product code; the lead files your report).

Your last sessions already covered a lot. Read `.claude/work/reports/QA-1-daily-2026-12-20.md`, `QA-1-daily-2026-12-19.md`, `QA-1-daily-2026-12-06.md` and `QA-1-daily-2026-12-05.md` first and do NOT repeat them. Fresh machine: `uptime` before timing anything. Save files as you go (to `/home/claude/qa/2026-12-26/`).

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, only in areas the last sessions did not cover in depth:
   - **Voice notes:** import a voice note (make WAV/MP3 files from `tests/fixtures/sing.wav`, plus a hummed legato line you synthesize), into an empty song and into a song with a beat; 'Turn into notes': do the notes match what was sung, in time with the beat, one Undo step?
   - **New vibes:** 3 artists/genres not used before (e.g. Netsky / liquid drum & bass, Black Coffee / afro house, Fisher / tech house, or a typed taste like 'I like Kaytranada and Disclosure'): is tempo, kit, swing and style right, and does 'another one' ×5 each give a different groove every time while keeping the vibe?
   - **Drum editing by mouse:** the step sequencer / drum editor: draw and erase hits, velocity, swing, drum-sound mute/solo where it exists; does playback follow at once, is each edit one Undo step?
   - **A long session:** 20+ minutes of continuous playback with edits every minute or so: JS heap (`performance.memory` / CDP), live audio node or voice count, scheduling (late or doubled notes), UI responsiveness at the start vs the end.
   - **A typed conversation with Keys** (Basic mode, offline parser): 15 turns building and changing one song the way a musician would talk, including follow-ups like 'and the same for the bass', 'undo that', 'no, the other one': does each turn change the right thing?
3. Known and already on the board (don't file again): everything in your 21, 22, 28 Nov and 5, 6, 19, 20 Dec reports, everything under "Follow-ups noted" in `.claude/board.md`, SE-12, SE-13, UX-25, UX-26, AI-16, and every branch waiting for the owner (AI-9, AI-14, AI-15, AI-16, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18, UX-19, UX-20, UX-21, UX-22, UX-23, UX-24, UX-25). Ignore the off-board branches preview-se-6 and preview-ux-27. Before filing, check the matching preview branch: if the bug is already fixed there, say so in a one-liner instead of filing.
4. The owner hasn't reviewed for about five weeks and 25 test links are waiting: file **at most 2 bugs**, only real ones a musician would notice (medium or high), and **no ideas** this time. Lower findings go in the report as one-liners.

Write `/home/claude/qa/2026-12-26/report.md` and `bugs.json` (same shape as `.claude/work/reports/QA-1-daily-2026-12-20-bugs.json`) as your role says.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, and the low one-liners. Reply with the full report text, and paste the bugs.json content at the end.
