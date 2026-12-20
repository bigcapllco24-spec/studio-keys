# AI-16 · Branch check · qa-tester · 20 Dec 2026
Read `.claude/agents/qa-tester.md` and `.claude/standards/dev-standards.md` first ("Owner rules from 19 Nov 2026": a comment about one element changes ONLY that element).

Branch: `preview-ai-16` (head c307888), built on preview-ai-15 (AI-15 + AI-14 + AI-9). Clone your own copy: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa16 && cd /home/claude/sk-qa16 && git checkout preview-ai-16`. Push nothing.
Build report: `.claude/work/reports/AI-16-build.md` (on main). Your own bug: `.claude/work/reports/QA-1-daily-2026-12-20.md` (bug 1) and your scripts in `/home/claude/qa/2026-12-20/js/` (s2/s2b/s2c). The dev's scorer is at `/home/claude/sk16-test/score.mjs` if useful, but test independently.

## Job
1. `bash .claude/tools/check.sh` (CHECK OK required; note the count; the dev saw one flake in an AI-9 fix-5 item on a first run, so if anything fails rerun once and report both).
2. Rerun your 35 phrasings on the branch with your own diffing; then at least 20 NEW wordings you haven't used (register, tone, length, open hats, busy hats, plus near-misses that must still add or vary: 'add another melody', 'new chords', 'change the bassline', 'a darker progression', 'add open hats'), on 3 vibes (one house, one trap or dnb, one with a sung bassline from sing.wav). Score main vs branch.
3. Check no regressions in AI-15's half-time / faster-hats words (10 wordings) and AI-9/AI-14 one-part comments (10 wordings) vs preview-ai-15.
4. Listen-by-numbers: render 4 bars before/after for 'the melody is too high', 'make the bass deeper', 'the open hats are too loud', 'brighter chords'; full mix no clipping.

## Report back
READY / NOT READY, scores, every wrong result with exact steps, check.sh result, low one-liners. Save to `/home/claude/qa/AI-16/report.md`.
