# AI-17 · Re-check 5 after fix 5 · qa-tester · 26 Dec 2026
Read `.claude/agents/qa-tester.md` first. Branch `preview-ai-17`, head 954a908. Last re-check: `.claude/work/reports/AI-17-retest4.md`. Fix: `.claude/work/reports/AI-17-fix5.md` (structural change to the one-part guard; the dev's compound scripts: /tmp/claude-0/-home-claude/45a59cc5-bfe3-5b38-8543-ae34f539466b/scratchpad/c1.js, c2.js, c3.js run with .../scratchpad/qa/js/ev.mjs). Your scripts: /home/claude/qa/2026-12-26-ai17r4/js/, /home/claude/qa/2026-12-26-ai17r3/js/. Reuse /home/claude/sk-qa17 (`git fetch && git checkout preview-ai-17 && git reset --hard origin/preview-ai-17`). Commit and push nothing. Save to /home/claude/qa/2026-12-26-ai17r5/, keep report.md updated. About 20 minutes: last check before the owner sees the link. File as blocking only what is worse than main or breaks an AI-9..AI-17 promise; anything that is the same as main goes in the low one-liners.

## Job
1. `bash .claude/tools/check.sh` alone (if only the known reload pair flakes, rerun once).
2. t22 and t21 (part + genre compounds, empty-song AI parts, 'tune like X' with no layout) offline and mocked AI vs main; 8 new compound wordings of your own; "make it techno" then "add a bassline" next turn keeps techno.
3. AI-9 promise under the new guard: one-part comments with stray AI actions (style/tempo/key/arrange/extra part) still change only the named part (10 cases).
4. Quick regression: t18 (10), t12 (6), t19 (4), t11 played drums (4), t10b groovier (1), kick render Black Coffee, sung bass, 16-turn conversation.

## Report back
READY / NOT READY with numbered problems, numbers, low one-liners. Full report text in the reply.
