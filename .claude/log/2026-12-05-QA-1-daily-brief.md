# QA-1 · Daily session · qa-tester · 5 Dec 2026 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since 22 Nov (product head d18ef74; only `.claude/` housekeeping since). Claude currently has read-only GitHub access: commit and push nothing.

Your 28 Nov session already covered: genres by artist + "another one", MIDI recording, imports, mixer view, Songs list, Sound Lab, phone 390/360, and the core flow. Read `.claude/work/reports/QA-1-daily-2026-11-28.md`, `QA-1-daily-2026-11-22.md` and `QA-1-daily-2026-11-21.md` first and do NOT repeat them. Fresh machine: `uptime` before timing anything.

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, only in areas the last sessions did not cover:
   - Song view by mouse: drag/resize/delete sections, patterns A/B, Make unique, loop brace on a section, Undo/Redo across 10+ mixed steps, then save and reopen: is the arrangement identical?
   - the on-screen controller replica: pads, knobs, transport buttons, octave buttons, the computer-keyboard keys (A-K row), with the fake MIDI keyboard plugged and unplugged mid-song;
   - export in Song mode: MP3 of a short song and the Ableton zip (known: zip is loop-only; just confirm nothing else is broken);
   - a 15-minute-old song with many edits: does autosave keep up, does the tab stay responsive (rough timings), any console errors;
   - keyboard-only use and focus: Tab through the main controls, Space/Enter on buttons, Escape closes panels.
3. Known and already on the board (don't file again): everything in your 21, 22 and 28 Nov reports, everything under "Follow-ups noted" in `.claude/board.md`, and every branch waiting for the owner (AI-9, AI-14, AI-15, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18, UX-19, UX-20, UX-21). SE-12 is known.
4. The owner hasn't reviewed for two weeks and nothing can be pushed right now: file **at most 2 bugs**, only real ones a musician would notice (medium or high), and **no ideas** this time. Lower findings go in the report as one-liners.

Write `/home/claude/qa/2026-12-05/report.md`, `bugs.json` (same shape as `.claude/work/reports/QA-1-daily-2026-11-28-bugs.json`) as your role says, saving as you go.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, and the low one-liners. Reply with the full report text, and paste the bugs.json content at the end.
