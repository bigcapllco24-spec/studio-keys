# AI-17 · Re-check 4 after fix 4 · qa-tester · 26 Dec 2026
Read `.claude/agents/qa-tester.md` first. Branch `preview-ai-17`, head 454fcc2. Last re-check: `.claude/work/reports/AI-17-retest3.md` (NOT READY: genre + "tune" after a part). Fix: `.claude/work/reports/AI-17-fix4.md`. Scripts: /home/claude/qa/2026-12-26-ai17r3/js/. Reuse /home/claude/sk-qa17 (`git fetch && git checkout preview-ai-17 && git reset --hard origin/preview-ai-17`). Commit and push nothing. Save to /home/claude/qa/2026-12-26-ai17r4/, keep report.md updated. Keep it to about 15 minutes: this is the last check before the owner sees the link.

## Job
1. `bash .claude/tools/check.sh` alone (if only the known reload pair flakes, rerun once).
2. t19/t20/t17 'tune' cases offline and mocked AI vs main; 6 new 'tune/banger/record' wordings of your own; the melody meanings still work ('add a techno tune on top', 'the tune is too loud', 'make the tune more techno'). Say whether "make me a techno tune" on an empty song giving style + drums with no Melody feels right to a producer.
3. Quick regression: t18 (10), t12 (sample 6), t11 played drums (4), t10b groovier (2), kick render Black Coffee, 16-turn conversation: nothing worse than last run.

## Report back
READY / NOT READY with numbered problems, numbers, low one-liners. Full report text in the reply.
