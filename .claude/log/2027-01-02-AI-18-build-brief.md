# AI-18 · Build mode (bug fix, no gate 1) · assistant-dev · 2 Jan 2027 (Sat 09:13 IST check-in)
Read `.claude/agents/assistant-dev.md` (your role) and `.claude/standards/dev-standards.md` first. The lines that matter most here:
- "How we build": *Hosted features (AI, Spotify) degrade with a clear message.*
- "Quality bar": *a request gets a spoken reply in under about 8 seconds on the live site; the reply says what changed in musical words.*

## Branch (push as you go)
Build from `main`: `git clone -q https://github.com/bigcapllco24-spec/studio-keys /home/claude/sk-ai18 && cd /home/claude/sk-ai18 && git checkout -b preview-ai-18 origin/main`.
Work only in `/home/claude/sk-ai18`. Rebuild `index.html` with `python3 tools/build.py` before each commit. **Commit and `git push -u origin preview-ai-18` after each step** (WIP commits are fine; never push `main`). Those pushes are how another lead session knows this run is alive.
Many AI branches wait for the owner (AI-9 → AI-14 → AI-15 → AI-16 → AI-17 are a stack). Keep the change small and local to `handleRequest` and its status display so it merges cleanly; in the report, say which waiting branches touch the same lines (`git fetch --unshallow` if `git diff main...<branch>` says "no merge base").

## The bug (tester's 2 Jan daily session; HQ bug qa-2027-01-02-1, medium; full text in `.claude/work/reports/QA-1-daily-2027-01-02-bugs.json`, first entry, and `QA-1-daily-2027-01-02.md`)
With a mocked `/api/assistant`: HTTP 500, a 502 HTML page, broken JSON, a dropped connection, `{actions:[], reply:''}`, and the Worker's own "AI unavailable" (502) and "Too many requests" (429) all fall back to `localBrain()` with no message: `handleRequest`'s catch only does `console.warn`, and `#asEngine` keeps saying "AI: Llama 3.3 on Cloudflare". So it looks like the AI misunderstood ("can you make the chords more emotional" adds a second Chords track). No answer at all: 25.3 s of "Working on it…", then the same silent fallback. Headers sent then the body stalls: never ends (still "Working on it…" at 180 s) because `clearTimeout(to)` runs before `r.json()`; `ASSIST.busy` stays true, so humming into a track is ignored. A slow 20 s answer is fine. The tester's mock server is `/home/claude/qa/2027-01-02/js/server.mjs` (reuse it).

## What done looks like (lead's decisions; no owner choices)
1. **The time limit covers the whole answer**, body included (keep the abort until the JSON is read). Lower the total wait to about 15 s, in line with the ~8 s reply bar; a real slow answer under that limit still arrives. After a timeout `ASSIST.busy` is cleared, so the mic and humming work again; a late answer from an abandoned request is ignored (it must not apply actions after the fallback ran).
2. **Say it in one short line** when the AI failed and Basic mode answered, before or after Basic's own reply, e.g. "The AI isn't answering right now, so I used Basic mode." For 429: "Too many requests to the AI for a minute, so I used Basic mode." Spoken too if replies are spoken. Don't repeat the line on every request while it stays down: say it the first time, then keep the header showing Basic.
3. **The header tells the truth:** `#asEngine` shows Basic (e.g. "Basic mode · AI not answering") while the AI is failing, and goes back to the AI label on the next good answer.
4. An empty AI answer (`actions:[]` and no reply) counts as a failure only if Basic can do something with the request; otherwise keep today's "I couldn't turn that into a change…" wording.
5. Nothing else changes: no Worker change, no prompt change, no new network calls, no retry loop. (A Retry button is out of scope.)

## Files
Yours: `src/assistant.js` (and `src/actions.js`/`src/maker.js` only if really needed; list each edit). Add smoke lines at the end of `tests/smoke.mjs` (tester's file) with a stubbed `fetch`: a 500 gives the Basic-mode line and `#asEngine` shows Basic; a stalled body clears "Working on it…" within the limit and `ASSIST.busy` is false after; a good answer afterwards restores the AI label.

## Test
`bash .claude/tools/check.sh` must pass (CHECK OK). Also rerun the tester's 9 server modes (ok, 500, 502 HTML, broken JSON, reset, empty, 20 s delay → now over the limit, say what you chose, a 10 s delay, no answer, body stall) through the real Keys box: what the user sees and how long each takes.

## Report back
What changed (plain words), files and line counts, the commit hash pushed on `preview-ai-18`, how you tested with numbers, which waiting branches touch the same lines, and anything left.
