# AI-17 · Re-check 3 after fix 3 · qa-tester · 26 Dec 2026
Read `.claude/agents/qa-tester.md` first. Branch `preview-ai-17`, head e4ef932. Your last re-check: `.claude/work/reports/AI-17-retest2.md` (NOT READY: played drums refused beats; genre switch after a part, since AI-9). Fix: `.claude/work/reports/AI-17-fix3.md`. Scripts and builds: /home/claude/qa/2026-12-26-ai17r2/. Reuse /home/claude/sk-qa17 (`git fetch && git checkout preview-ai-17 && git reset --hard origin/preview-ai-17`). Commit and push nothing. Save to /home/claude/qa/2026-12-26-ai17r3/, keep report.md updated. About 20 minutes.

## Job
1. `bash .claude/tools/check.sh` alone: any FAIL blocks.
2. Problem 2 (HIGH): your t12/t13/t16 genre-switch repros offline and mocked AI vs main, plus 8 new genre/artist wordings of your own after different parts: tempo and style like main, no part copies. Then the other direction: 10 one-part comments that mention a style word ('make the chords more techno', 'a house bassline instead', 'make the melody poppier') still change only that part.
3. Problem 1: t11/t14/t15 played-drums cases: Drums 2 added with played notes untouched for artist/style/'add drums'; 'new drums' refused with no tempo change; names match replies.
4. Quick regression: t10b groovier (2), t4 tempo (6), t6b2 hats (4), t8 focus (6), kick render Black Coffee (1), sung bass, 16-turn conversation: nothing worse than last run.

## Report back
READY / NOT READY with numbered problems, numbers, low one-liners. Full report text in the reply.
