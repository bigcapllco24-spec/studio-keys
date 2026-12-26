# AI-17 · Branch check · qa-tester · 26 Dec 2026
Read `.claude/agents/qa-tester.md` (your role) and `.claude/standards/dev-standards.md` first.

Branch `preview-ai-17` (head 7483f31, built on preview-ai-16 → AI-15 → AI-14 → AI-9). Clone your own copy (`git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-qa17 && cd /home/claude/sk-qa17 && git checkout preview-ai-17`). Commit and push nothing. Your own data from this morning is in /home/claude/qa/2026-12-26/. Save files to /home/claude/qa/2026-12-26-ai17/ as you go.

Developer's report: `.claude/work/reports/AI-17-build.md` (on main). It fixes your two bugs from today (Black Coffee/Keinemusik no kick; groove words after a mouse edit) plus the 'make it 126' slip on the AI-9/15/16 links.

## Job
1. `bash .claude/tools/check.sh` on the branch: any FAIL blocks.
2. Bug 1: rerun your kick-level renders (s2b) on Black Coffee, Keinemusik, Kabza De Small, Amapiano style, and afro house; check the percussion/shakers still play and the beat still sounds like afro house (not plain melodic house: congas/rims/shaker present), and that the reply text matches what plays. 'another one' ×5 still varies.
3. Bug 2: rerun your s3 steps and at least 10 more groove/swing/hats words on a user-edited drum part, diffing the whole song; check: drawn hits kept (except where the dev says), 1 Undo each, no reply claims a change that didn't happen. Also on an untouched beat. Note the dev's choice that 'another one' / 'new drums' now replace an edited Keys beat (Undo restores): say whether that feels right to a producer.
4. 'make it 126' after 'add a melody on a flute' sets the tempo; your 16-turn conversation (s5) still at least as good as preview-ai-16.
5. Regression: AI-16's one-part comments (a sample of 10) and sung bass still right.

## Report back
READY / NOT READY with numbered problems (steps, severity), what you checked with numbers, low one-liners. Full report text in the reply.
