# AI-18 · Branch check · qa-tester · 2 Jan 2027 (Sat 09:13 IST check-in)
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first.

Branch: `preview-ai-18` (head 02a9b86, from main). Clone your own copy: `git clone -q -b preview-ai-18 https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa-ai18 && cd /home/claude/sk-qa-ai18`. Commit and push nothing. Save files as you go under `/home/claude/qa/ai-18/`.

## What it fixes (your bug qa-2027-01-02-1 from this morning)
Read `.claude/work/reports/AI-18-build.md` (dev's report) and `.claude/log/2027-01-02-AI-18-build-brief.md` (what done looks like). In short: one 15 s limit covers the whole AI answer (body included); on the first failure Keys says "The AI isn't answering right now, so I used Basic mode." (429: "Too many requests to the AI for a minute…"), the header shows "Basic mode · AI not answering" until a good answer; an empty AI answer counts as a failure only if Basic can do the request; a late answer after the limit is ignored.

## Job
1. `bash .claude/tools/check.sh` (any FAIL blocks; note count and time).
2. Re-run your 9 server modes from this morning (your `/home/claude/qa/2027-01-02/js/server.mjs`) plus a 429: what the user sees, what the header says, how long, whether busy/mic are free after. Check the line isn't repeated while down and the header comes back after a good answer.
3. Edge cases: a failure during a sung take ("let me sing the bassline" while the AI is down); typing a second request while the first is pending; the AI recovering mid-conversation (history still sensible, the Basic line not in the AI history); a late answer after 15 s never applies actions.
4. Regression: normal AI answers (mock ok) and the file:// offline case (no server at all): offline must behave as before, with no alarming message on every request if today's offline behaviour is already clear; phone 390 header fits.
5. Verdict: READY or NOT READY with numbered problems (steps, severity). Lower findings as one-liners.

Write `/home/claude/qa/ai-18/report.md`. Reply with the full report text.
