# QA-1 · Daily session · qa-tester · 19 Dec 2026 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since 22 Nov (product head d18ef74; only `.claude/` housekeeping since). Commit and push nothing (you never change product code; the lead files your report).

Your last sessions already covered a lot. Read `.claude/work/reports/QA-1-daily-2026-12-06.md`, `QA-1-daily-2026-12-05.md`, `QA-1-daily-2026-11-28.md` and `QA-1-daily-2026-11-22.md` first and do NOT repeat them. Fresh machine: `uptime` before timing anything. Save files as you go.

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, only in areas the last sessions did not cover in depth:
   - getting music in and out: import a MIDI file and an audio file / voice note (`tests/fixtures/sing.wav`), export MIDI and re-import it (do notes, lengths, tempo survive?), loop MP3 and stems/Ableton zip (sizes, names, length), Song-mode exports;
   - the songs manager with many songs: make 6+ songs, rename, duplicate if offered, delete one, reopen each; does the right song, tempo, key, sections and mixer come back?
   - mixer and FX panel in depth: sends, sidechain, per-track FX on/off, master chain, solo/mute combinations while playing, levels after reload;
   - Sound Lab: make an instrument, use it on a track, save and reopen the song;
   - Basic mode (offline parser) 'another one' variety: 10 x 'another one' on 3 different vibes (artist/genre words): is every one really different (drums, bass, chords)? any repeats?
   - phone size 390x844 with touch: a full flow (make a beat, sing a part, edit a note, save, reopen).
3. Known and already on the board (don't file again): everything in your 21, 22, 28 Nov and 5, 6 Dec reports, everything under "Follow-ups noted" in `.claude/board.md`, and every branch waiting for the owner (AI-9, AI-14, AI-15, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18, UX-19, UX-20, UX-21, UX-22, UX-23, UX-24). SE-12 is known. Before filing, check the matching preview branch: if the bug is already fixed there, say so in a one-liner instead of filing.
4. The owner hasn't reviewed for about four weeks and 23 test links are waiting: file **at most 2 bugs**, only real ones a musician would notice (medium or high), and **no ideas** this time. Lower findings go in the report as one-liners.

Write `/home/claude/qa/2026-12-19/report.md` and `bugs.json` (same shape as `.claude/work/reports/QA-1-daily-2026-12-06-bugs.json`) as your role says.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, and the low one-liners. Reply with the full report text, and paste the bugs.json content at the end.
