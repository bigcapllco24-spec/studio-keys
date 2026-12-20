# AI-16 build report · assistant-dev · 20 Dec 2026
preview-ai-16 at c307888 (4 WIP commits on origin/preview-ai-15). check.sh CHECK OK, 124/124 smoke.

Result: tester's 35 phrasings 35/35 (main 15, ai-15 21-23 on the dev's stricter scoring); dev's own 28: 28/28 (main 5, ai-15 9-10). Mocked AI through handleRequest 15/15.

What changed: register words move the part an octave (bass down only if every note >= E1, else deeper by tone -3 dB highs +2 dB lows, and says so; low cut follows an octave down); tone words darker/duller/mellower vs brighter/crisper/more air = -3/+3 dB highs, same notes (main's 'brighter chords' restored; 'needs more air' is brightness now, not reverb); length words reshape; open hats quieter x0.55 (about -4 dB measured), louder x1.6, fewer keeps every other hit, none removes; hats changes rebuild only hat notes (kick/clap/snare/perc identical); 'the melody is too low' stays +5 dB with an octave hint in the reply; missing part = says so and offers; live-AI guard replaces add_*/vary/hats/drums-mix for these comments with the in-place edit. One undo each.

Files vs preview-ai-15: src/maker.js +63/-2 (partComment, openHatFix, cutFollow in brainCore before partEditFix; 'air' out of spaceFix); src/actions.js +31/-4 (regenHats, openHatsEdit, groove open: quieter|louder|fewer|false, ACT.hats hats-only, onePart guard); cloudflare/worker.js 3 prompt lines; tests/smoke.mjs +23 (one AI-16 check).

Worker prompt lines (exact):
REGISTER, TONE AND LENGTH comments edit the part that is there, never add_* or vary: "the melody is too high" or "deeper melody" = transpose melody -12, "make the chords higher" = transpose chords 12 (the app keeps the bass at or above E1); "darker" or "duller" = mix eq {"high":-3}; "brighter", "crisper" or "more air" = mix eq {"high":3}; "the chords are too long" = reshape shorter, "too short" = longer.
"brighter chords" and "darker chords" are EQ with the same notes; new chords only for "happier", "sadder", "new chords" or "a darker progression".
Open hats: groove {"open":"quieter"} or "louder" (about 4 dB) for "the open hats are too loud", "fewer" (about half) for "less open hats", false for "no open hats"; every other drum hit stays.
Not tested on Llama (no Cloudflare connector this session). Needs the Worker deploy at release.

Renders: melody oct down -5.2/-25.2 -> -4.8/-24.3; chords oct down -12.0/-26.4 -> -12.9/-27.1; open hats alone RMS -20.3 -> -24.0; bass deeper by tone -1.5/-10.0 -> -1.3/-9.7; full mix peak -0.4, no clipping.

Left: one smoke flake in an AI-9 fix-5 item on the first run (passed on rerun and 2 more full runs). 'the melody is too low' read as level (lead's brief said octave; tester counted +5 dB as right) - one-line change if wanted. Open-hat edits are note edits: a later full drum regeneration brings open hats back (except after 'no open hats'). Scripts: /home/claude/sk16-test/.
