# AI-18 branch check · qa-tester · 2 Jan 2027

**Verdict: READY.** The fix does what the brief asks. I found no new bug that blocks it. The 2 problems below are small and neither is caused by AI-18.

Branch `preview-ai-18` @ 02a9b86, my own clone at `/home/claude/sk-qa-ai18`. I committed and pushed nothing. My mock server (this morning's `server.mjs` plus 429, the Worker's own 502 `{error:"AI unavailable"}`, an AI question with no actions, and a sing mode) ran on port 8771 and is stopped. Every Chrome I started is closed.

## Problems (none blocking)
1. **(low, check flakiness, not AI-18) The first `check.sh` run failed 2 of 92 under machine load.** The second run passed (CHECK OK, 92/92, 163 s).
   - Steps: run `bash .claude/tools/check.sh` while another tester's Chrome sessions are running (load average about 4.8). It took 265 s.
   - Failing checks: "song: opening the app starts a new empty song; the last one reopens from the list intact" (the song reopened as "Smoke sing" instead of "Before reload") and "song: Undo right after opening a song stays in that song".
   - These are the same IndexedDB save-then-reload checks that were flaky on 15 Nov. The 600 ms wait after `saveProject()` is too short on a busy machine. They touch none of AI-18's code. I'll make that check wait for the save itself (test upkeep); I didn't change it on this branch.
2. **(low, older behaviour, the dev mentions it) Two requests typed while the AI hangs.**
   - Steps: the AI hangs; type "add a bassline", then "add chords" 5 s later.
   - At 15 s the first request falls back to Basic with the Basic-mode line, and `ASSIST.busy` goes false and the orb goes idle. But the second request is still waiting. Its Basic reply lands at 20 s with no "Working on it…" showing in between.
   - Busy is one shared flag, so humming could be taken during those 5 s. The line is not repeated. Nothing breaks.

## What I checked (numbers)
**1. check.sh.** Run 1: 90/92 pass, 2 FAIL (problem 1), 265 s under load. Run 2: **CHECK OK, SMOKE OK 92 checks, 163 s**. The dev's new AI-18 smoke check passed in both runs.

**2. Server modes through the real Keys box** (typed and Enter; time runs from Enter until busy ends; one page, in order):

| # | Mode | Request | Time | What Keys said | Header |
|---|---|---|---|---|---|
| 1 | ok | add a bassline | 0.7 s | AI reply | AI: Llama 3.3 on Cloudflare (LED on) |
| 2 | 500 | add chords | 0.28 s | "The AI isn't answering right now, so I used Basic mode. Done: Chords (new track)…" | Basic mode · AI not answering (warn LED) |
| 3 | 502 HTML | add a bassline | 0.26 s | Basic reply, **no repeat** of the line | Basic · not answering |
| 4 | broken JSON | add chords | 0.42 s | Basic reply, no repeat | Basic |
| 5 | reset | add a bassline | 0.42 s | Basic reply, no repeat | Basic |
| 6 | ok | add chords | 0.42 s | AI reply | **back to AI** |
| 7 | empty | add chords (Basic can do it) | 0.6 s | line again (first failure since recovery) + Basic | Basic |
| 8 | ok | add a bassline | 0.64 s | AI reply | AI |
| 9 | empty | give it more of an afterlife feel (Basic can't) | 0.36 s | "I couldn't turn that into a change. Try…" (today's wording) | stays AI |
| 10 | 20 s delay | add chords | **15.6 s** | line + Basic (Chords 5) | Basic |
| 11 | (late answer arrives at 20 s) | | | 7 s later: still 7 tracks, same last bubble | Basic |
| 12 | 10 s delay | add a bassline | 10.3 s | AI reply | back to AI |
| 13 | no answer | add chords | **15.4 s** | line + Basic | Basic |
| 14 | body stall | add a bassline | **15.3 s** (this morning: never ended) | Basic, no repeat | Basic |
| 15 | mic after stall | orb click | | busy false, tap-to-talk starts ("Go ahead, I'm listening…") | |
| 16 | ok | add chords | 0.48 s | AI reply | AI |
| 17 | **429** | add a bassline | 0.29 s | "Too many requests to the AI for a minute, so I used Basic mode. Done: Bassline…" | **Basic mode · AI busy for a minute** |
| 18 | 429 | add chords | 0.34 s | Basic, no repeat | busy for a minute |
| 19 | Worker 502 "AI unavailable" | add a bassline | 0.57 s | Basic, no repeat | switches to "AI not answering" |
| 20 | ok | add chords | 0.43 s | AI reply | AI |
| 21 | AI question, no actions | add chords | 0.37 s | "AI reply: which artist should the chords feel like?" (asks, nothing added) | AI |

- `ASSIST.busy` was false after every mode, and the orb was idle every time.
- The only console errors were the browser's own "Failed to load resource" lines for the mocked 500/502/429 responses, plus blocked Google Fonts. There were no page errors.
- The Basic-mode line never appeared in `ASSIST.history` or in the history sent to the AI (checked in both the local history and the server's received history).

**3. Edge cases**
- **Sung take while the AI is down (500).** "let me sing the bassline" shows "The AI isn't answering right now, so I used Basic mode. Done: Sing the bassline after the count-in: 4 bars." The count-in starts at once, and "Sung bassline" lands with 10 notes after 10.6 s. The header stays Basic.
- **Sung take while the AI hangs, spoken replies on.** "let me sing the chords": busy clears at 15.4 s. The spoken text is exactly "The AI isn't answering right now, so I used Basic mode. Sing after the count-in." The take runs and "Sung chords" lands (10 chords) at 30.8 s. The user waits 15 s before the count-in, as designed.
- **Second request while the first is pending, AI hanging.** See problem 2. Each request gets one Basic reply, the line shows once, and 1 track is added (the bassline was replaced).
- **Second request while the first is pending, AI answering after 8 s** (this morning's case): both AI replies arrive in order by 10.3 s, and the header stays AI.
- **AI recovering mid-conversation.** 500, then a good answer: the header goes back to AI. The history sent on the good request holds Basic's "Done: Chords 4…" reply but not the Basic-mode line.
- **Late answers just past the limit** (15.5 s, 16 s and 18 s answers). Basic falls back at 15.1 s each time and adds 1 track. 3 s after each late answer arrives, the tracks are unchanged and no second bubble appears. A late answer never applied its actions.

**4. Regression**
- **Normal AI answers** (ok mode): 0.12–0.7 s, the AI reply is used, the header shows AI.
- **file:// offline** (no server), branch vs main with 4 requests ("add chords", "give it more of an afterlife feel", "can you make the chords more emotional", "add a bassline"):
  - The replies and the header are **identical** on both: "Basic mode (AI works on the live site)". The Basic-mode line never appears offline. Replies take 24–62 ms.
  - Offline, "can you make the chords more emotional" still adds a second Chords track, the same as main.
- **AI down and Basic can't do the request:** "The AI isn't answering right now, so I used Basic mode. Basic mode couldn't turn that into a change. Try…". The next one says "Basic mode couldn't…" without the line. Clear.
- **Phone 390 and 360 px** (mobile emulation): the header fits on one line in all 3 states. Measured right edge: AI label 259, "AI not answering" 273, "AI busy for a minute" 300, with the Keys panel at 332 (390 px) or 302 (360 px). No overflow, no horizontal scroll (document width = viewport). The Basic-mode line wraps cleanly in the bubble.

## Lower findings (one line each)
- The 15 s limit applies to every request. A real Llama answer to a big request ("make it a full track", many actions) taking 15–25 s now falls back to Basic. Worth timing a few long requests on the live Worker after release.
- While the AI hangs, every request still waits the full 15 s before Basic answers (no skipping while it's down). That matches the brief (no retry logic), but a producer will feel it on a long outage.
- "AI busy for a minute" stays in the header past the minute until the next good answer. It's accurate enough, because the next request tries the AI again.
- Older, not AI-18: the current request is sent to the AI twice, as `text` and again as the last `history` entry. With two requests pending, the history also holds two user turns in a row.

## Files
- Report: `/home/claude/qa/ai-18/report.md`
- Logs: `/home/claude/qa/ai-18/check.log` (run 1), `/home/claude/qa/ai-18/check2.log` (run 2), `/home/claude/qa/ai-18/session.log`
- Scripts: `/home/claude/qa/ai-18/js/server.mjs`, `/home/claude/qa/ai-18/js/s1-modes.mjs`, `/home/claude/qa/ai-18/js/s2-edge.mjs`, `/home/claude/qa/ai-18/js/s3-regress.mjs`
- Screenshots (`/home/claude/qa/ai-18/shots/`):
  - `s1-500-first.png`, `s1-429.png`, `s1-stall-done.png`, `s1-after-stall-mic.png`, `s1-question.png`
  - `s2-sing-500-prompt.png`, `s2-sing-500-done.png`, `s2-two-pending.png`
  - `r1-offline-branch.png`, `r1-offline-main.png`, `r2-down-basic-cant.png`
  - `r3-390-ai.png`, `r3-390-down.png`, `r3-390-busy.png`, `r3-360-ai.png`, `r3-360-down.png`, `r3-360-busy.png`
