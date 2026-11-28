# QA-1 · Daily session · qa-tester · 28 Nov 2026 (Sat 23:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since your 22 Nov session (product head d18ef74; only `.claude/` housekeeping since). So don't repeat the 22 Nov session: read `.claude/work/reports/QA-1-daily-2026-11-22.md` and `QA-1-daily-2026-11-21.md` first and spend your time on what those sessions did NOT cover. Fresh machine: `uptime` before timing anything.

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, weighted to areas the last sessions covered lightly:
   - genres outside melodic house/techno: drum and bass, hip hop / trap, lo-fi, afro house, garage, by artist reference ("a beat like Fred again..", "like Metro Boomin", "lo-fi like Nujabes") + "another one" twice: does it follow the vibe, tempo and kit?
   - the Sound Lab, the mixer view (faders, sends, per-track FX, master EQ), the Songs manager (rename, copy, delete, open), MIDI recording from the fake keyboard and loop recording;
   - import: an audio loop and a MIDI file; voice note into notes;
   - phone width (390 px and 360 px) on main: can you make a beat and play it with Keys alone?
   - one quick pass of the core flow (beat, sing a bassline with the fake mic, edit notes, save, reopen, export MP3) only to confirm nothing regressed.
3. Known and already on the board (don't file again): everything in your 21 and 22 Nov reports, everything under "Follow-ups noted" in `.claude/board.md`, and every branch waiting for the owner (AI-9, AI-14, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18, UX-19, UX-20, UX-21). SE-12 (sections as loud as the drop) is known.
4. The board is very full and the owner hasn't reviewed for a week: file **at most 3 bugs**, only real ones a musician would notice (medium or high), and **at most 1 idea**, only if it's new and strong. Lower findings go in the report as one-liners, not as bugs.

Write `/home/claude/qa/2026-11-28/report.md`, `bugs.json` and `ideas.json` as your role says, saving as you go. Commit nothing to main.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, screenshot paths, and the low one-liners. Reply with the full report text.
