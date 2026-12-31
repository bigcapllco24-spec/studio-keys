# AI-17 fix 2 report · assistant-dev · 26 Dec 2026
preview-ai-17 head a06fc2b (50fbb27, a06fc2b on fdd0f84). check.sh CHECK OK 129 PASS, SMOKE OK 128/128, 3:47. Worker prompt lines: none (add_drums takes optional layer:true, not in the prompt; page reads "another drum track" from the words).

## What changed
1. No second Drums track over hand-edited drums (inside add_drums: offline and live AI). Groove words on edited drums (groovier, funkier, groovy, bouncier, more swing): a bit more swing re-times off-beat hits, drawn hits kept; no off-beats or already full triplet → busier on empty steps ("Light swing, about 56% (68 off-beat hits re-timed, your own hits kept)"). Untouched Keys drums: new take on the same track (as before). Different artist/style or "new/different drums" on edited drums: replaced in place + "(a fresh groove in place of your edited one; Undo brings yours back)". Other drum requests on edited drums: honest decline. Drums the user played (no Keys groove): always kept ("Say "add another drum track" for one of mine next to it."). General guard: with a Drums track there, only "add another drum track" / "layer more drums" / "a second drum track" add "Drums 2" ("A second drum track: …"); before, those words replaced the drums.
2. Decline grammar: one phrase per part (drums "add another drum track", bass "add a new bassline", chords "add some more chords" → Chords 2, melody "add a new melody", vocal "add a new vocal").

## Files
src/actions.js +30/-6 (drumsGuard, DRUM_LAYER, GROOVE_W, newPartSay, add_drums wiring, ownKept text); tests/smoke.mjs +19 ("AI-17 fix 2", 6 sub-checks); index.html rebuilt.

## Numbers
t10b: 3/3 one Drums track (before 7/7 two). t9 (Böhmer, Disclosure, 7 phrases each): 14/14 one track, same track, drawn hit kept, 1 Undo (0 for decline); groovier/funkier: Böhmer ~56% (64-76 re-timed), Disclosure ~63% (39-60); more swing ~66%; busier/harder +16-24 hits; simpler declines. Untouched drums: new take on the same track. After chords, no edit: groovier can't-do, no track (like main). Techno edited: ~54%, 44 re-timed. "drums like disclosure" on edited Böhmer: replaced in place with Undo note (before: 2nd track). Layer words add Drums 2. Focus rule unchanged. 0 page errors.

## Left
Played drums now always kept ("drums like disclosure"/"new drums" point to "add another drum track"; before add_drums put Keys' drums next to them). drum_pattern (AI custom pattern) not guarded. "another one" inconsistent drums vs chords after a hand edit (tester low 5). Tester low 1-3, 6, 7 unchanged. check.sh 3:47.
