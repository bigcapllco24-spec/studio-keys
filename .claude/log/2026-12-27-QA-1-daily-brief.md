# QA-1 · Daily session · qa-tester · 27 Dec 2026 (Sun 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since 22 Nov (product head d18ef74; only `.claude/` housekeeping since). Commit and push nothing (you never change product code; the lead files your report).

Your last sessions already covered a lot. Read `.claude/work/reports/QA-1-daily-2026-12-26.md`, `QA-1-daily-2026-12-20.md`, `QA-1-daily-2026-12-19.md`, `QA-1-daily-2026-12-06.md` and `QA-1-daily-2026-12-05.md` first and do NOT repeat them. Fresh machine: `uptime` before timing anything. Save files as you go (to `/home/claude/qa/2026-12-27/`).

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, only in areas the last sessions did not cover in depth:
   - **First visit, fresh browser profile:** a new user who reads nothing. Can they make a beat, add a bass and hear it within 2 minutes on a laptop (1366x768) and on a phone (390)? Empty states, hints, what's above the fold, anything confusing or dead-ended.
   - **Slow device:** CDP CPU throttling 4x and 6x with an 8-track song in Loop and in Song mode: late or dropped notes, crackle risk (audio callback gaps if measurable), UI lag on open editor / mixer, how long 'make it a song' and a sung take take.
   - **Instrument sweep:** every keys/instrument preset (and each drum kit): play a short phrase, render it, and measure loudness spread between presets, clicks/pops on note start and release, stuck or never-ending notes, a preset that is silent or much quieter than the rest.
   - **Playing on the computer keyboard:** play notes and chords with the computer keys (octave shift, velocity if any), record a part from them, quantize, overdub; latency from key press to sound if measurable; stuck notes when the window loses focus mid-note.
   - **Storage over time:** 12+ saved songs, several with voice notes and long loops; reload; reopen each; does everything come back (tracks, mix, voice notes, Song layout); what happens near the storage limit (clear message or silent loss?).
3. Known and already on the board (don't file again): everything in your 21, 22, 28 Nov and 5, 6, 19, 20, 26 Dec reports, everything under "Follow-ups noted" in `.claude/board.md`, SE-12, SE-13, UX-25, UX-26, AI-16, AI-17, and every branch waiting for the owner (AI-9, AI-14, AI-15, AI-16, AI-17, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18, UX-19, UX-20, UX-21, UX-22, UX-23, UX-24, UX-25). Ignore the off-board branches preview-se-6 and preview-ux-27. Before filing, check the matching preview branch: if the bug is already fixed there, say so in a one-liner instead of filing.
4. The owner hasn't reviewed for about five weeks and 26 test links are waiting: file **at most 2 bugs**, only real ones a musician would notice (medium or high), and **no ideas** this time. Lower findings go in the report as one-liners.

Write `/home/claude/qa/2026-12-27/report.md` and `bugs.json` (same shape as `.claude/work/reports/QA-1-daily-2026-12-26-bugs.json`) as your role says.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, and the low one-liners. Reply with the full report text, and paste the bugs.json content at the end.
