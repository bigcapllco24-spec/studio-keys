# AI-17 fix 4 report · assistant-dev · 26 Dec 2026
preview-ai-17 head 454fcc2 (3cb8acb, 0814056, 454fcc2 on e4ef932). check.sh CHECK OK 132 PASS, SMOKE OK 130/130 (first run on 454fcc2 failed 3: the 2 flaky reload checks and AI-9 fix 5 'change the drums the rest is fine' offline, which passed 20/20 when run alone on this build and on e4ef; rerun all pass; 0814056 also CHECK OK). Worker prompt lines: none.

## What changed
Genre/artist + "tune"/"banger"/"anthem"/"record" = the whole song: style + tempo, no Melody/Chords added ("make it a techno tune", "turn this into a dnb tune", "make this a garage tune", "a disclosure type tune", "a tune like Bodzin"). maker.js songNoun() swaps the word for "track" when the genre/artist is right before it (skipping "type", "style", "proper", "ish") or after it with "like"/"in the style of"/"sounding like". "this/my/our tune" + genre → "it". "add a techno tune on top", "sing a house tune", "make the tune more techno", "the tune is too loud", "change the tune" still mean the melody. Applied in localBrain, onePart and LAST_TEXT.text; the AI gets the raw words, so the AI's {style} action stays ({style:techno} → 130, no new track; {style:ukg}+{add_chords ukg} → 132, no Chords 2). Artist + "track" without "like" ("make it a disclosure track") now gives the Disclosure vibe offline. Smoke line "AI-17 fix 4", 5 sub-checks (fails on e4ef).

## Files
src/maker.js +19/-1; src/actions.js +1/-1; src/assistant.js +1/-1; tests/smoke.mjs +13; index.html rebuilt.

## Numbers
t19 'tune' wordings 9 cases: techno tune 130 (main 130 + Melody, e4ef 122 + Melody); dnb tune 174; proper house tune 124; trap tune 140 no new track; disclosure type tune Disclosure vibe at 132; techno track/song same as main; AI techno tune 130 "Techno at 130."; AI dnb tune 174 + dnb drums. t17 14 cases: 13 match, garage tune now 132 with no extra part (offline and AI). t18 22/22 identical to e4ef. t12 16/16, t13 11/11 identical to e4ef (= main). All 41 AI-9/14/15/16/17 smoke lines pass. 0 page errors.

## Left
"make this track more like disclosure" gives the Burial vibe + full-track arrangement (older bug: Disclosure is an alias in the Burial ARTISTS row; pre-AI-17 same). Behaviour change: "i want a trap tune" / "make me a techno tune" on an empty song give style + drums, no Melody (main added one). check.sh ~5 min under load; reload test flaky.
