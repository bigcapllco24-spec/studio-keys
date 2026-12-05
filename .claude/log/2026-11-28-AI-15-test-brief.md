# AI-15 · Branch check · qa-tester · 28/29 Nov 2026 (Sat 23:13 IST check-in)
Read `.claude/agents/qa-tester.md` and `.claude/standards/dev-standards.md` first (owner rules: Keys never switches style unless the user names one; a comment about one element changes only that element).

GitHub pushes are failing in this session right now, so the branch is only on this machine: `git clone -q /home/claude/sk-ai15 /home/claude/sk-qa15 && cd /home/claude/sk-qa15 && git checkout preview-ai-15` (head 3f9a357, built on preview-ai-14 fb765f7 which contains AI-9). Compare with main at `/home/claude/sk-qa` (your daily-session clone, product d18ef74) or `git clone -q /home/claude/studio-keys-repo /home/claude/sk-main`.

## What AI-15 should do (your bugs qa-2026-11-28-1 and -2)
- "make it half time", "switch the drums to half time", "half-time feel", "half time kar do": keep style, BPM, kit, artist and every other part; drums get a half-time feel (snare/clap on 3, sparser kick), one undo step, reply says so ("Half-time drums: snare on 3, still 174 BPM Drum and bass"). "double time" / "back to normal time" undo it. Trap/drill/dubstep/downtempo already half time: honest "already" reply, nothing changes. "dubstep" / "half time dubstep" still dubstep. No song yet: "make a half time beat" = dubstep 140 (kept); "half time beat like Pendulum" = dnb with half feel.
- Hats: "faster / quicker / busier / more / double the hats" one step up (quarter → 8th → 16th → 16th with rolls; trap/drill → 16th with rolls); "slower / fewer / half the hats / calmer / simpler" one step down; honest at top/bottom; named patterns win; "hat rolls" adds rolls to the current hats in any style; singular "hat" understood; reply names the result. "softer hats" is still a level change; "make it faster" still tempo.
- Live-AI guard: a dubstep style / halved tempo / plain 8th hats from the AI for these words is replaced by the offline action (you can test by feeding mocked AI actions the way the smoke test does).
- groove.js: drill reply now says snare on 3; dembow no longer claims "2 and 4".

## Job
1. `bash .claude/tools/check.sh` on the branch (any FAIL blocks).
2. Focused test of the above: at least 20 of your own wordings across dnb, trap, drill, house, melodic house, garage, lo-fi (not the dev's list), main vs branch score. Render drums alone 4 bars before/after half time and faster hats (peak, RMS, clipped samples).
3. Regressions: AI-14's and AI-9's key behaviours (one-part comments change only that part; "another one" keeps the vibe; section words) on 8-10 quick wordings; non-hats tempo words ("make it faster", "speed up the melody") unchanged.
4. Verdict READY / NOT READY with numbered issues (steps, severity, file). Nothing to commit or push.

Write `/home/claude/qa/AI-15/report.md` as you go if your harness allows; otherwise put everything in your final reply.
