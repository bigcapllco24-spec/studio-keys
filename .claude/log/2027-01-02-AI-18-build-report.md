# AI-18 build report (assistant-dev, 2 Jan 2027)

Branch `preview-ai-18` pushed at 02a9b86 (WIP e1ab42f, then 02a9b86), from main c267917. `bash .claude/tools/check.sh`: CHECK OK (SMOKE OK 92, one new).

## What changed
- **Time limit covers the whole answer.** One 15 s limit for headers + JSON body. New `askAI()` races fetch and `r.json()` against a timer that also aborts. An answer after 15 s is never used (only the race winner reaches `runActions`). After a timeout Basic runs and `ASSIST.busy` goes false, so mic and humming work again.
- **Keys says it once.** On the first failure one line goes in front of Basic's reply (shown and spoken when spoken replies are on):
  - most failures: "The AI isn't answering right now, so I used Basic mode."
  - 429: "Too many requests to the AI for a minute, so I used Basic mode."
  - Not repeated while the AI stays down. If Basic can't do it while the AI is down: "Basic mode couldn't turn that into a change. Try …". On a sung take the prompt is that line + "Sing after the count-in." The line is not saved in the AI conversation history.
- **Header tells the truth.** `#asEngine` shows "Basic mode · AI not answering" (or "Basic mode · AI busy for a minute" after a 429) with the warn LED; back to "AI: Llama 3.3 on Cloudflare" (or Claude) on the next good answer. State in `ASSIST.aiDown` ('down' | 'busy' | null).
- **Empty AI answer** counts as a failure only when `localBrain(text)` has actions; otherwise today's "I couldn't turn that into a change…" wording stays and the header stays on AI.
- No Worker change, no prompt change, no new network calls, no retry.

## Files
- `src/assistant.js` +29/−10 (216 lines): `askAI()` and `ASSIST.aiWait=15000` under `showEngine()`; `showEngine()`, the fetch/catch block and reply/say lines of `handleRequest()` edited.
- `tests/smoke.mjs` +12, one check with stubbed fetch: 500 → Basic line, Chords track, Basic header; second failure doesn't repeat; stalled ReadableStream body ends in 1520 ms with a 1.5 s limit, busy false; a good answer sets 122 BPM and restores the "AI:" label.
- `index.html` rebuilt. actions.js / maker.js untouched.

## Tester's server modes through the real Keys box (Enter → end of busy)
| Mode | Time | User sees | Header |
|---|---|---|---|
| ok | 0.2 s | AI reply | AI |
| 500 | 0.11 s | "The AI isn't answering right now, so I used Basic mode. Done: Chords…" | Basic · AI not answering |
| 502 HTML | 0.13 s | Basic reply, no repeat | Basic |
| broken JSON | 0.11 s | Basic reply, no repeat | Basic |
| reset | 0.11 s | Basic reply, no repeat | Basic |
| ok | 0.11 s | AI reply | back to AI |
| empty + "add chords" | 0.13 s | line + Basic reply | Basic |
| empty + "give it more of an afterlife feel" | 0.11 s | "I couldn't turn that into a change…" | AI |
| 20 s delay | 15.07 s | line + Basic reply | Basic |
| 10 s delay | 10.1 s | AI reply | AI |
| no answer | 15.08 s | line + Basic reply | Basic |
| body stall | 15.07 s | Basic reply | Basic |
| ok after stall | 0.12 s | AI reply | AI |
| 429 | 0.12 s | "Too many requests to the AI for a minute, so I used Basic mode. Done: …" | Basic · AI busy for a minute |

Late-answer check: an 18 s answer abandoned at 15 s; Basic added Chords (2 → 3 tracks); after the server answered at 18 s still 3 tracks. busy false after every mode; no page errors. Screenshots at 1400 and 390 px read cleanly (/tmp/claude-0/ai18/).

## Waiting branches on the same lines
Trial merges, conflicts in `src/assistant.js`:
- AI stack (ai-9, 14, 15, 16, 17): 2 hunks each (they rewrote handleRequest). Resolve in AI-17's version: replace the AbortController/fetch/clearTimeout/r.json() lines with `const j=await askAI(text)`; add the empty-answer check and `if(ASSIST.aiDown){…}` after runActions; add `down=null` to the let line; `down=e.down||'down'` in the catch; keep the `heads` block after the else; use `${down?'Basic mode couldn’t':'I couldn’t'}` in the couldn't-change line; use `said` in the two ASSIST.say lines. AI-17's own additions (MIC_OFF return, honestReply, BATCH.local, partSigs) stay. smoke.mjs end conflicts: keep both.
- se-7: 1 hunk; se-7bc: 2; ux-4 and ux-6: 3 each; ux-30: smoke.mjs only. index.html everywhere: rebuild.

## Left
- No Worker deploy, no new actions.
- A second request typed while one is in flight works as before: if the first is answered within 15 s it can still apply after the second (unchanged).
- Spoken replies can't be heard headless; same ASSIST.say/speak path.
