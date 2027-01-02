# QA-1 · Daily session · qa-tester · 2 Jan 2027 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first (quality bar; "Owner rules from 19 Nov 2026" says what the owner cares about: Keys changing only the part he talks about, sung notes kept as sung, controller sustain/knobs, the studio feeling like Ableton).

Repo: clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa && cd /home/claude/sk-qa` on `main`. The product on main has NOT changed since 22 Nov (only `.claude/` housekeeping since). Commit and push nothing (you never change product code; the lead files your report).

Your last sessions already covered a lot. Read `.claude/work/reports/QA-1-daily-2026-12-27.md`, `-12-26.md`, `-12-20.md`, `-12-19.md` first and do NOT repeat them. Fresh machine: `uptime` before timing anything. Save files as you go (to `/home/claude/qa/2027-01-02/`).

## Job
1. `bash .claude/tools/check.sh` (note pass count and time).
2. About 20 minutes of real use like a producer, only in areas the last sessions did not cover in depth:
   - **Tablet with touch** (iPad-size 820x1180 portrait and 1180x820 landscape, hasTouch): make a beat, open the note editor, draw/move/resize notes with touch, drag a part in Song view, move a fader, use the on-screen controller. Tap targets, accidental scrolls or zooms, things only reachable by right-click or hover.
   - **Keyboard only and accessibility:** Tab through the studio from the top: can you reach and use Play, the Keys box, the track list, the mixer and the songs list without a mouse? Visible focus, labels for buttons (aria), contrast of the main text.
   - **The AI being slow or down:** mock `/api/assistant` returning 500, a 20 s delay, a timeout, or broken JSON. Does Keys fall back to the offline parser with a clear, short message, never hang on 'thinking', and never lose the typed request?
   - **Two tabs on the same song:** open the studio in two tabs, edit the same song in both, reload each. Which edits survive, is anything lost quietly, does either tab warn?
   - **A long song in Song view:** 'make it a song' then extend to 100+ bars with 8+ tracks; scroll, zoom, drag and resize sections and parts by mouse (Ableton feel): lag, parts landing off-grid, selection or loop brace getting lost.
3. Known and already on the board (don't file again): everything in your Nov and Dec reports, everything under "Follow-ups noted" in `.claude/board.md`, SE-12, SE-13, SE-14, UX-26, and every branch waiting for the owner (AI-9, AI-14, AI-15, AI-16, AI-17, SE-4, SE-7, SE-8, SE-9, SE-10, SE-11, UX-4, UX-6, UX-8, UX-9, UX-10, UX-14, UX-15, UX-18 to UX-25, UX-29). Ignore the off-board branches preview-se-6, preview-ux-27, preview-se-15, preview-ux-30. Before filing, check the matching preview branch: if the bug is already fixed there, say so in a one-liner instead of filing.
4. The owner hasn't reviewed for about six weeks and 27 test links are waiting: file **at most 2 bugs**, only real ones a musician would notice (medium or high), and **no ideas** this time. Lower findings go in the report as one-liners.

Write `/home/claude/qa/2027-01-02/report.md` and `bugs.json` (same shape as `.claude/work/reports/QA-1-daily-2026-12-27-bugs.json`) as your role says.

## Report back
Verdict on main (healthy / not), numbered bugs with steps, severity and which file/area you think it's in, what you checked with numbers, and the low one-liners. Reply with the full report text, and paste the bugs.json content at the end.
