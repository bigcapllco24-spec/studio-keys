# AI-17 fix 1 report · assistant-dev · 26 Dec 2026
preview-ai-17 head fdd0f84 (aeb554e, 1193a16, fdd0f84 on 7483f31). check.sh CHECK OK 129 PASS, SMOKE OK 127 (4:02 under load). Worker prompt lines: none.

## What changed
1. Right after a part, a tempo or song length anywhere in the request changes the song; the rest still goes to the part. Offline: "make it 140 and add a clap", "set it to 125 and add a bassline", "128 bpm", "make it 6 minutes", "a 3 minute song". "make it 70s" never goes to the part. Live AI: tempo no longer dropped when said anywhere; arrange kept when the words give minutes/club/extended/DJ ({arrange, template:"club"} for "make it 6 minutes" arranges). Old anchored tempoAt kept; new pattern excludes "8 bars", "an 808", "909", "2 octaves", "70s".
2. Hats-out reply on hand-edited drums counts only hats the user drew; Keys' leftover hats named as still playing ("Hi-hats out; 48 hits taken out (the shaker and open hats still play)"; "the hat you drew stays").
3. "make it groovier"/"funkier" after chords/bass/melody no longer adds Chords 2 (can't, as main). A part changed by mouse/keyboard since Keys' last request becomes the focus (part fingerprints at the start/end of handleRequest): "another one" after a drums edit gives new drums.

## Files
src/maker.js +17/-2 (TEMPO_ANY, LENGTH_ANY, tempoSaid, songClause, focusText wrapper); src/actions.js +9/-5 (onePart tempo guard, arrange kept, ownMerge drawnHats/keysHats, ownHatsDone reply); src/assistant.js +7/-2 (partSigs, handEditFocus); tests/smoke.mjs +18 ("AI-17 fix 1", 7 sub-checks); index.html rebuilt.

## Numbers (after Böhmer drums + the part)
make it 140 and add a clap: main 140; before 122 +Melody; now 140, no new track. make it 126 and add a shaker: 126. make it 124 and arrange it: 124 + Full. make it 120 and add a bassline (after chords): 120 + Bassline. set it to 125 / make it 128 and add chords: 125 / 128. make it 132 and make it louder: 132, melody louder (main: song louder). make it 3 minutes (long): Full 2:53. make it 6 minutes (long): Club 5:46. make it 70s: can't, no track. make it groovier after chords: can't, no track. AI actions (t6c) all match main, no Melody tracks. Hats-none 6/6 true. Mouse-edit focus 2/2. Regressions: t5 one-part same as tester's branch run; sung bass 13 notes kept, mic off; 16-turn conversation identical except a random progression; AI-9/14/15/16/17 smoke lines pass.

## Left
"make it softer and 124": only softer (trailing bare number; main can't either). "make it 909" after a bassline gives a new bassline (chain; main can't). Untouched beat "make it 140 and add a clap" makes a new drum take at the new tempo (same as main). After AI "hats none", Keys' remaining hats/shaker still play (pre-existing; reply now honest). Tester's other low items unchanged. check.sh 4:02 under load.
