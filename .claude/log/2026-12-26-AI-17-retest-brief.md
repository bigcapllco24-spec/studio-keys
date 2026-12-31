# AI-17 · Re-check after fix 1 · qa-tester · 26 Dec 2026
Read `.claude/agents/qa-tester.md` (your role) first. Branch `preview-ai-17`, head fdd0f84. Your first check of this branch: `.claude/work/reports/AI-17-test.md` (NOT READY: tempo inside a longer request after a part lost; low: hats-out reply). Developer's fix: `.claude/work/reports/AI-17-fix1.md`. Your scripts and data: /home/claude/qa/2026-12-26-ai17/ (js/, t4*, t6*). Fresh clone or reuse /home/claude/sk-qa17 (`git fetch && git checkout preview-ai-17 && git reset --hard origin/preview-ai-17`). Commit and push nothing. Save to /home/claude/qa/2026-12-26-ai17r/ and keep `report.md` there updated after each step. Keep it to about 25 minutes.

## Job
1. `bash .claude/tools/check.sh`: any FAIL blocks.
2. Rerun your t4 tempo/length phrases and t6c AI actions on the branch vs main, plus 8 new compound wordings of your own ('slow it down to 118 and add a bassline', 'can you make it 6 minutes long', ...): tempo/length right, the rest of the request still done, no stray tracks.
3. Problem 2 (t6b): the hats-out reply true with and without a drawn hat.
4. The new focus rule: a mouse edit on a part makes 'another one' apply to that part; check it doesn't misfire (no edit → previous behaviour; edit on bass then 'make it louder' → bass).
5. Quick regression: rerun your t3 edited-drums sample (10 words), t5 one-part sample and sung bass, and the 16-turn conversation: nothing worse than your first branch run.

## Report back
READY / NOT READY with numbered problems (steps, severity), numbers, low one-liners. Full report text in the reply.
