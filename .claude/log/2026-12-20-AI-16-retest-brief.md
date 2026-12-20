# AI-16 · Re-check after fix 1 · qa-tester · 20 Dec 2026
Read `.claude/agents/qa-tester.md` first. Branch `preview-ai-16` now at 95aab10. In your clone `/home/claude/sk-qa16`: `git fetch -q && git checkout -q preview-ai-16 && git reset -q --hard origin/preview-ai-16` (re-clone if missing). Push nothing.
Fix report: `.claude/work/reports/AI-16-fix1.md` on main. Your first check: `/home/claude/qa/AI-16/report.md`.

## Job (about 20-25 minutes)
1. `bash .claude/tools/check.sh` (CHECK OK; rerun once if the known AI-9 fix-5 flake appears, report both).
2. Your 8 problems: each fixed? Rerun your suites (35 old + 35 new x 3 vibes + mocked AI + sung bass) with YOUR scripts, judging the dev's two 'by design' declines yourself (held chords honest reply for 'short and choppy'; 'add open hats' no change when present) — fair or not?
3. Listen by numbers on 2 vibes: 'brighter chords', 'make the chords darker', 'make the bass deeper', 'the hats are too loud'. Is the change now clearly measurable in the band the reply names (>= 2 dB), full mix no clipping? 'Brighter' now also adds a little drive (+0.45): does it add audible grit/distortion or level jumps a producer would dislike (measure THD-ish or crest factor change on the chords stem)?
4. 10 fresh wordings around the new word lists (lift/raise/push/go/sit, choppy/clipped/smeared/washy, drop/take down) including traps: 'drop the chords in the break', 'the drop needs more bass', 'push the kick', 'make the melody sit back in the mix' (level, not octave), 'go back to the old chords'. Nothing deleted or moved wrongly?
5. Regressions vs your first check (AI-15 and AI-9/AI-14 sets) still identical apart from intended changes.

## Report back
READY / NOT READY, what's fixed, anything still wrong with exact steps, numbers. Save to `/home/claude/qa/AI-16/retest.md`.
