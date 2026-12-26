# AI-17 · Re-check 2 after fix 2 · qa-tester · 26 Dec 2026
Read `.claude/agents/qa-tester.md` first. Branch `preview-ai-17`, head a06fc2b. Your last re-check: `.claude/work/reports/AI-17-retest.md` (NOT READY: "make it groovier" after a drums edit added a 2nd Drums track). Fix: `.claude/work/reports/AI-17-fix2.md`. Your scripts: /home/claude/qa/2026-12-26-ai17r/js/ and /home/claude/qa/2026-12-26-ai17/js/. Reuse /home/claude/sk-qa17 (`git fetch && git checkout preview-ai-17 && git reset --hard origin/preview-ai-17`). Commit and push nothing. Save to /home/claude/qa/2026-12-26-ai17r2/, keep report.md updated. About 20 minutes.

## Job
1. `bash .claude/tools/check.sh` alone (no other Chrome jobs beside it): any FAIL blocks.
2. Problem 1: t9/t10b/t10c repros (groovier/funkier on edited drums, Böhmer and Disclosure): one Drums track, drawn hits kept, 1 Undo, true reply. Untouched drums and 'groovier' after chords with no edit behave like main.
3. The new general add_drums guard: 'add drums' / 'drums like X' / 'new drums' with an untouched Keys beat, an edited Keys beat and drums you played on the fake MIDI keyboard; 'add another drum track' adds Drums 2. Say whether "played drums are always kept" feels right to a producer.
4. Quick regression: t4 tempo phrases (sample of 8), t6b hats reply (sample of 4), t8 focus (sample of 6), kick renders on Black Coffee and Kabza (2), sung bass, the 16-turn conversation: nothing worse than your last run.

## Report back
READY / NOT READY with numbered problems, numbers, low one-liners. Full report text in the reply.
