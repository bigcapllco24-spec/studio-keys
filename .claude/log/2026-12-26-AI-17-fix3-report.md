# AI-17 fix 3 report · assistant-dev · 26 Dec 2026
preview-ai-17 head e4ef932 (0978e29, 30124bf, af6cb69, e4ef932 on a06fc2b). check.sh CHECK OK 131 PASS, SMOKE OK 129/129, 3:48. Worker prompt lines: none (suggested for later, untested on Llama: "A genre, style or artist named (make it techno, a dnb beat, like Disclosure) is about the whole song, never the focus part." at the focus hint, worker.js line 48).

## What changed
1. Genre switch after a part (HIGH, root from AI-9): a request naming a genre/artist and no part other than drums is song-level ("make it techno", "a dnb beat", "techno drums", "make it like Disclosure", "isko techno bana do", "make it pop", "make it chill"). maker.js genreSaid: not rewritten to the focus part (right after the drums "make it techno" = techno drums + style/tempo). actions.js onePart: for genre requests "it" never brings in the focus part; style/vibe action and its tempo never dropped; new/changed non-drum parts the AI sends with it (e.g. add_chords for "make it techno") dropped. AI-9 one-part rule kept for requests naming another part ("make the chords sound more techno", "a techno bassline instead").
2. Played drums (no Keys recipe): artist/style/"add drums" adds Keys' beat as "Drums 2" next to the take (played notes untouched, take not renamed, one Undo; "Drums 2, next to your played drums: …" + "Your played drums stay; mute them to hear only mine."). Only "new drums"/"replace the drums"/"different beat" refuse; then the request's style/vibe/tempo actions are dropped too ("new techno drums" stays 122). Layer names count from Drums 2, played take not counted; reply matches ("A second drum track (Drums 2): …").
3. AI {add_drums, perc:true} on edited drums adds one percussion layer on empty steps (16-32 hits), drawn hit kept, one Undo.
4. Smoke line "AI-17 fix 3", 9 sub-checks (fails 7/9 on the fix 2 build).

## Files
src/actions.js +41/-15 (drumsPlan, DRUMS_NEW, drumLayerName, drumsGuard, add_drums naming/note, refused-beat check in runActions, genre handling in onePart); src/maker.js +10 (genreSaid, focusText line); tests/smoke.mjs +18; index.html rebuilt.

## Numbers (branch vs main)
t13 style after bass/chords/flute/chords+bass, offline + mocked AI: 11/11 tempo match main, no part copies ("make it techno" 122→130; "make a dnb beat" 174 + dnb drums; {style:techno} 130 no new track; {style:dnb}+{add_drums dnb} 174). t12 8 phrases × 2 setups: 16/16 tempo match main (techno 130, dnb 174, house 124, trap 140, fisher/disclosure 122), track lists unchanged. 13 extra genre phrases after chords: 13/13 tempo match main ("make it chill" = drums simpler; main calmer groove). t11 played drums 16 cases: played notes kept 16/16, Undo exact; add drums / drums like disclosure / techno beat (120→130) add Drums 2; "new drums" refused (as main); Keys beat + played take + "add another drum track" = Drums 2. t15 mocked AI 12 cases correct. t8 focus 14/14 same as fix 2. t5 10/12 same; sung bass 11 notes.
One-part rule: all 36 AI-9/14/15/16 smoke lines pass; 18 one-part comments identical to fix 2 (16 change only the named part; "chords too busy" honest decline; "another one" changes chords with bass following, as AI-9 intends).

## Left
AI drum_pattern on edited drums still no change with the AI's reply (same on main). After a "beside" layer the offline reply carries the played-drums note instead of the next-step tip. "make it simpler" on edited drums still refuses. check.sh 3:48.
