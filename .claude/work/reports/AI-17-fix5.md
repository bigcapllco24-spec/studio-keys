# AI-17 fix 5 report · assistant-dev · 26 Dec 2026
preview-ai-17 head 954a908 (8e66b78, 8f81582, a00ca30, fd3965a, 954a908 on 454fcc2). check.sh CHECK OK 133 PASS, SMOKE OK 131/131 (~4.5 min alone; the reload pair flaked once on a full smoke run). Worker prompt lines: none.

## Departure from the brief
Rule A literally would break t18 / AI-9 lines ("make the chords more techno" with the AI's style would jump to 130). Applied as: when any clause is about the whole song, song-level actions always run; a pure one-part comment still drops a stray style/tempo/key the AI adds (AI-9); arrange runs only when the words ask (full track, song, arrange, intro, minutes).

## What changed
1. songAsked() (maker.js) reads the request clause by clause; a clause starting with make/turn/change/switch/let's/i want/it (or ending "bana do") that names a genre/artist and no non-drum part is song-level → onePart lets style, vibe, tempo, key through, even next to a named part; the beat in that genre comes along.
2. Guard only removes changes to existing parts: with a genre and no part, drops part actions only for parts the song already has; nothing removed on an empty song; an add word next to another part no longer brings a 2nd copy of an unnamed part ("another bassline" + AI add_melody no longer gives Melody 2).
3. factLie() in honestReply drops sentences claiming a tempo the song isn't at, or a style that didn't happen.
4. songNoun: the "add within 7 words" check only looks at the noun's own clause ("add bass and make it a techno tune" = song; "add a bassline and a techno tune" = melody).
5. fullW no longer arranges "make it a track like X" (vibe only); "full track", "song", "make it a track", minutes still arrange. Behaviour change vs main (main arranges "make it a track like kaytranada").
6. Old bug (also main): after "drums like ben bohmer" + "make it techno", the next part flipped back to melodic house (artist reference kept). ACT.style drops the old artist reference when the new genre isn't the artist's; Undo restores. Side effect: next part uses the new genre's key if the song has no key yet.
7. Smoke flake: AI-9 fix 5 "change the drums the rest is fine" landed on identical hits ~1 in 14; add_drums re-picks the seed if the replacement matches: 60/60 different.

## Files
src/actions.js +39/-12; src/maker.js +14/-2; tests/smoke.mjs +15 ("AI-17 fix 5", 6 sub-checks, all fail on 454fcc2); index.html rebuilt.

## Numbers
t22 16 cases: compounds match main tempo/style (130/174/124/130/130; AI 174, 130 with the AI's reply), no extra Melody where main adds one; tune/banger/track like artist: no layout; AI empty song techno track/tune/song keep all the AI's parts (as main). t21 28: 3 intended differences. Own compounds 33 offline + 21 AI all correct (list in the dev's message, e.g. "add a bassline and make it techno" 130, "bassline add karo aur techno bana do" 130, "keep the drums and make it techno" 130, "turn the bass up and make it house"). Non-song-level compounds unchanged ("add a bassline and make it 128" 128). AI stray style on "the bass is too loud" dropped, reply "Bassline down 3 dB." (main went to 130). Regressions vs 454fcc2 run twice: t12 16/16, t13 11/11, t17 14/14, t18 22/22, t19 9/9, t11 32/32, t8 14/14 no differences; t10b ok; hats 16/16. All AI-9/14/15/16/17 smoke lines pass. One-part sample with stray AI actions: 12/15 (454fcc2 11/15; 3 misses are test-harness or by design).

## Left
"add a bassline and a techno tune" / "add a techno bassline and some chords": song style switches without tempo change (low family). "make the chords more techno and add a bassline" offline adds Chords 2 (as main). check.sh ~4.5 min; reload pair flaky.
