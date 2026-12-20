# AI-16 fix 1 report · assistant-dev · 20 Dec 2026
preview-ai-16 at 95aab10 (b7cdd44, defb818, 95aab10 on c307888). check.sh CHECK OK 127 (125 smoke). mixer.js untouched.
Files vs c307888: src/maker.js +57/-13, src/actions.js +45/-8, cloudflare/worker.js +1/-1 (SYSTEM line), tests/smoke.mjs +27/-6.

1 Tone: darker = high cut open -> 1.8 kHz then 60% steps (>=1.5 kHz chords/melody; bass 1 kHz then 800 Hz, TFX_DEF minimum) and -3 dB shelf; brighter = open a closed high cut (/0.6 per step, off past 3 kHz), shelf +12 dB, drive +0.45 (max 0.5); bass deeper by tone = +6 dB low shelf, +2 dB fader, high cut 1 kHz/800 Hz, compressor halved above 0.25. AI guard swaps the AI's own mix/fx for these comments (incl track 'keys' and whole-song EQ).
2 short/choppy/clipped/staccato-y/cut off complaint = longer; 'make them choppy' = shorter; smeared/blurry/bleed = shorter; 'washy' kept as reverb. Held chords: honest reply, no undo step.
3 'drop ... down'/'drop them an octave'/'bring/take ... down an octave' = octave down (cause: 'drop' read as a section word); octaveComment() in the guard. 'drop the chords' alone still removes.
4 lift/raise/push/bump/nudge/go/sit/knock added to register verbs; sung bass moves too (E1 rule, else tone).
5 plain hats comments: only hat hits (closed, pedal, open) velocity x0.55 / x1.6; new groove field hatsLevel in prompt, actions.js, maker.js.
6 'add open hats' with open hats present: honest reply, no undo step.
7 'add a deeper bassline': replaced in place with genuinely different notes (other takes, BASS_ALT); octave down if >= E1 else honest 'isn't lower'; declines if no different take.
8 'the keys' = chords when no keys/piano track; 'a bit dull'/'sounds dark' complaints = brighter.

Worker prompt: line 1 ends '"the chords are too long" or "smeared" = reshape shorter, "too short" or "short and choppy" = longer.'; line 3 appended ' Plain hats: groove {"hatsLevel":"quieter"} for "the hats are too loud" or "quieter hats", "louder" for "louder hats" (only the hat hits change).'; new line '"drop the chords down", "drop them an octave" or "take the bass down an octave" = transpose -12, never remove ("drop the chords" alone = remove); "the keys" with no track called keys or piano = the chords.' Not tested on Llama.

Renders (4 bars, above 2 kHz / below 120 Hz): brighter chords +4.0/+2.5/+3.3 dB (Bohmer/Fisher/Metro); darker chords -2.7/-3.5/-3.1; brighter melody +3.5/+2.9/+5.9; darker melody -4.6/-5.4/-3.7; bass deeper +2.0/+2.2/+1.6. Full mix peaks -0.2..-0.3, 0 clipped. Hats too loud -3.7/-2.6/-2.9, louder +1.4/+0.8/+1.1, other drums identical.
Tester suites: old 35/35; new house 33/35, trap 34/35, sung 33/35 (remaining misses by design: held chords honest reply; add open hats no change). Regression sets identical.
Left: Metro 808 deeper +1.6 dB (limiter); darker on pure sub/808 inaudible; 'chords are harsh/too bright' still old toneFix shelf (inaudible; outside brief); louder hats ~1 dB (already near full velocity). Scripts /home/claude/sk16-test/fix1/.
