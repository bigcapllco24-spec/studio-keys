# RES-9 · Market and ideas sweep, 19 Dec 2026 (music-researcher)
Window: about 4 to 18 Dec 2026. Follows RES-8 (5 Dec); nothing from RES-8 is repeated.

## Bottom line
- Melody first is now the main trend. Google Lyria 4 (15 Dec) turns a hummed tune into a full track with per-section and per-stem edits. Suno v6.1 (14 Dec) follows an input melody more closely, and Suno Spin (17 Dec) is a song stream you steer without typing prompts. Both give you finished audio, not parts you can edit. Our edge holds: what you sing and say becomes editable parts, for free, in the browser.
- Nothing blocks our open items. Two small updates. For AI-11, DeepSeek V4.1 Flash 1214 is now on Workers AI ($0.30 in / $1.20 out per million tokens) and could be a third candidate, and Haiku 5.5 is unchanged at $0.10 / $0.50. For AI-10, Chrome 159 adds start and end times for speech on each recognition result, which helps time the duck release. Ideas: Jam mode, Hook first, and Best take.

## What we found
**AI music**
- **Google Lyria 4** (15 Dec): runs in Flow Music, the Gemini API and AI Studio. Songs run 45 s to 5 min at 48 kHz. The model writes a section plan (sections, tempo, instruments, lyrics) before it makes any audio. You can hum a tune to make an instrument part, or upload your own singing or playing as a reference, then change one section or one stem without redoing the rest. API: $0.10 per song and per edit, no free tier, audio watermark plus provenance tags. The API takes instrumental clips only (humming, singing and speech are blocked). Vocal uploads depend on region. The Lyria RealTime model was removed from the API the same day. Training data: Google says it had "a right to use" the material. It does not say "licensed", and a class action is pending. Our read: this is the strongest hum-to-song product so far, but you get audio back, not editable notes.
- **Suno v6.1 and v6.1-wild** (14 Dec, subscribers): clearer vocals, quality holds to the end of long songs, timed cues in brackets are followed more closely, cleaner stems, and it follows an input melody or score more closely. "wild" gives more varied melodies on each try.
- **Suno Spin** (17 Dec, iOS and Android app 1.101+): an endless stream of AI songs. You change "ingredients" (vocals, tempo, genres, instruments, mood, themes, some with an intensity control), and the changes apply to the next songs, not the one playing. You can start from a song or playlist. "Inspired by" takes a loose start from it; "Cover" keeps more of the original. Also bookmarks, history and a sleep timer. Spin minutes are separate from song credits: about 30 min a month on Free, 2-4 h on Pro, 5-9 h on Premier.
- **Stability AI Signature Models** (beta, 17 Dec): train your own Stable Audio 3 style (LoRA) on 5-10 of your own files and blend up to 14 styles. On StableAudio.com and the API; price not stated.
- **Udio**: no product news. It had a court deadline of 18 Dec to hand prompt and output log samples to Sony. Downloads are still off.
- **ElevenLabs**: no December 2026 music release found. Its stems and inpainting post is from Dec 2025 (old).
- **Hum to MIDI**: VoiceCanvas (14 Dec, free Mac app, hum to MIDI with a piano roll to fix notes; commenters say the download link is dead). No other notable launches.

**DAWs**
- **Bitwig Studio 6.2** (public beta, 9 Dec; release early 2027): Event Modulators let each note or clip move a parameter, and the movement stays with the note when you edit it. Also local 6-stem separation (zplane: vocals, drums, bass, guitar, piano, other; offline, no credits), a Stems Mixer view, export by stem, ARA 2 and Track Presets.
- **Ableton Live 13**: still in public beta (13.0b29-b32, 2-18 Dec). Push gets custom layouts and a Performance Mixer layout, and Max for Live devices can now load samples. Mostly fixes. Full release is still early 2027.
- **Logic Pro 13.0.1** (8 Dec): fixes only. The Play Surface window opens again, and Drum Splitter stems no longer drift at 48 kHz.
- **FL Studio 2026.2.1** (8 Dec): a fix release after 2026.2 (covered in RES-8).
- **BandLab**: nothing new in the window. AutoMix with text instructions is from 24 Sep (older).
- **Chrome 159** (stable, about 9 Dec): each speech recognition result now carries start and end times of the speech within the audio stream. The press calls them speechStartTime / speechEndTime; the Chromium intent called them audioStartTime / audioEndTime, so detect the feature before using it. Chrome 160 is due 5 Jan 2027.

**Controllers**
- A quiet month before NAMM (late Jan 2027). Oniroy Logos (17 Dec, orchestral) and Soundforce SFC-5 V3 (Dec, Prophet-5 plugin) are niche. Behringer Polykeys 61 ($199 target, polyphonic aftertouch, open-source firmware) is from 1 Nov (older, date to be announced). Nothing changes our MIDI work.

## Changes to our open items (only where something changed)
- **AI-10 ducking**: Chrome 159's speech start and end times let us bring the music back exactly when speech ended, instead of guessing from silence. Detect the feature first and keep the current timer as a fallback.
- **AI-11 better model**: add `@cf/deepseek-ai/deepseek-v4.1-flash-1214` (14 Dec, $0.30 / $1.20 per million tokens) to the side-by-side as a third candidate. One small outside test (not on Workers AI) got strict JSON and 3-tool calls 6/6, with a p50 around 1.3 s. Reasoning is on by default and used about two thirds of its output tokens, so check speed against our 8-second reply bar. The 1017 ID will be aliased to 1214 on 28 Dec, so use 1214. Claude Haiku 5.5 is unchanged at $0.10 / $0.50 (rechecked by a third party 16 Dec). Prompts over 100K tokens cost 5x; ours is far below that. Cloudflare Clef 2 (11 Dec) scores fixed choices instead of writing text ($0.24 per million input tokens, free output, about 100 ms). It could later pick which action a sentence means, but it is not a replacement for Llama. No deprecation news for Llama 3.3 or gpt-oss-120b.
- **AI-13 wake word**: no change. The one new browser option, VoxRT (about 275 KB), only knows the fixed phrase "Hey Assistant" and its weights are proprietary. The LiveKit plan from RES-8 stands.
- **SE-6 stems**: local 6-stem splitting is now standard (Bitwig 6.2 beta joins Logic, FL, Live 13 and Cubase). One warning (older, Nov): the in-browser BS-RoFormer demo Stemyla uses weights with no stated licence (350 MB, about 7 min for a 3.5-min song on a laptop GPU). Don't ship those weights. The htdemucs_6s plan stands. Lyria 4's per-stem edits are a paid cloud option ($0.10 per call, third party), not a fit for our privacy rule.
- **UX-16**: no change. Live 13 is still in beta. Bitwig's Stems Mixer (grouped level, mute and solo) is one more example for the mixer step.
- **SE-12 / AI-12**: Lyria 4 plans the sections before making sound, and Suno v6.1 holds quality to the end and places timed cues. Producers now expect a song plan they can read. For us, give each section an energy level (for example intro 2, build 3-4, drop 5, break 2) that sets part density and the limiter target, show it on the Song view, and let Keys change it by voice ("make the break emptier").

## Ideas (not on the board, not in RES-8)
### 1. Jam mode: "Keys, jam with me" · M · market good 4/5
- **Hook:** the loop keeps changing on its own. Every 8 bars Keys varies one unlocked part. You steer it by voice ("darker", "more Bodzin", "lock the bass", "less hats") and say "keep that" to stop it on the version you like.
- **Loop:** say "jam" → Keys varies one part at the next 8-bar line → you lock what you like and steer the rest → "keep that" saves the current state as the loop (one Undo step) → "make it a song".
- **Why:** producers spend hours hitting "another one". This is hands-free and keeps going while you play your keyboard over it. Suno Spin (17 Dec) shows people like steering a stream without writing prompts. Ours makes parts you can edit, in your own vibe.
- **Scope:** M. **Reuse:** groove.js fresh-variation generator and artist table, AI-9 one-part changes, patterns A/B, the "another one" actions, bar-line scheduling in studio.js.
- **Risks:** it clashes with "one element at a time, only what was asked" unless it is clearly opt-in and stops at once ("stop jamming"). It changes only one unlocked part at a time, and never touches sung takes. Too many changes and it feels random, so keep the old version one tap away (history).
- **Similar:** Suno Spin, Google MusicFX DJ (2024, older), Veena's 3 options per part.

### 2. Hook first: hum the tune with no beat · M · market great 4/5
- **Hook:** "Keys, I've got a tune." You hum or sing freely, with no click and no beat. Keys works out the tempo, key and bar lines from your humming, puts your notes on the grid as you sang them, then builds drums, bass and chords around it in your vibe, one part at a time with a question between each.
- **Loop:** hum 4-8 bars → Keys plays it back on a synth at the tempo it found ("about 122, F minor, right?") → "yes" or "faster" → "add drums like Ben Böhmer" → bass and chords follow the hook (chordPlan already fits chords to melody notes) → keep going.
- **Why:** the song in your head usually starts as a hook, not a beat. Lyria 4 and Suno v6.1 both moved to melody first this week, but they give back finished audio. Ours keeps the user's own notes as editable MIDI.
- **Scope:** M. **Reuse:** audioToNotes and UX-14's note detection, detectKey, chordPlan (already melody-aware), genBass, AI-1 song sections. New: tempo and downbeat from note onsets (no tempo detection exists today), and a "no beat yet" take mode (maker.js currently answers "There's no beat yet").
- **Risks:** free singing drifts in tempo, so offer "about 122 or 61?" and let the user tap the tempo. A wrong bar line shifts everything, so show the first downbeat and let it be dragged. The owner's rule: keep the sung pitch and rhythm, only line it up to the found grid.
- **Similar:** Google Flow Music with Lyria 4, Suno v6.1 melody input, Veena hum to instrument, VoiceCanvas.

### 3. Best take: "sing it three times, Keys keeps the best" · S-M (after UX-3) · market good 4/5
- **Hook:** sing a part 2-3 times in a row. Keys builds one clean part from your best bars (steadiest pitch, fewest missed notes) and tells you which take each bar came from. "Use take 2 for the ending" swaps one bar.
- **Loop:** "record the bassline three times" → three passes, no stopping → Keys comps per bar and plays it → swap bars by voice or with a tap on the take lane → done.
- **Why:** every producer comps vocals and solos. Today a new take replaces the last one, so one fluffed note costs the whole pass. Picking by note confidence works well for hummed parts.
- **Scope:** S-M once UX-3 (keep a back-up of the old take) ships. **Reuse:** the UX-10/UX-14 gapless recorder, take tags on tracks (studio.js), the confidence values from note detection, the UX-23 single-Undo grouping.
- **Risks:** "best" may not match what the user meant, so always show the take lanes and let them pick. The owner's rule still holds: only the user's own sung notes are used, never generated ones. Storing several raw takes uses more IndexedDB space.
- **Similar:** Ableton Live take lanes and comping, Logic Quick Swipe Comping, Cubase lanes.

## For the devs
- **Lead:** pitch "Lyria and Suno give you a song; Keys gives you YOUR song as parts you can edit". Ideas 1-3 are ready for HQ `research/RES-9`. Market JSONs: `/tmp/research/market/RES-9-jam.json`, `RES-9-hook.json`, `RES-9-besttake.json`. The Veena changelog fetch was blocked this run (veena.studio/changelog), so recheck it next sweep. A Lyria API (paid, third party) would need owner approval and doesn't fit the privacy rule.
- **assistant-dev:** AI-11 add DeepSeek V4.1 Flash 1214 to the test (use the 1214 ID; try reasoning off and time it). Clef 2 is a possible cheap action router later, not now. AI-10: use the Chrome 159 speech end time to release the duck when it exists. Idea 1 needs "jam / stop jamming / lock X / keep that" in the Worker prompt, actions.js and maker.js. Idea 2 needs "I've got a tune" when there's no beat yet.
- **sound-engine-dev:** SE-12 should give each section an energy level that drives part density and the limiter target, as in the plan-first trend. SE-6: don't ship BS-RoFormer weights with no licence; htdemucs_6s stands. Idea 2 needs tempo and downbeat from sung onsets. Idea 1 needs bar-line part swaps without clicks.
- **studio-ux-dev:** idea 3 builds on UX-3 and the UX-10 recorder: take lanes per sung part, per-bar pick, one Undo step. Idea 1 needs a visible Jam state with lock icons per track and a history of the last 8 versions. Show the energy number per section on the Song view (SE-12).
- **qa-tester:** nothing new. When AI-10 ships, test on Chrome 159+ and an older Chrome (fallback timer).

## Sources
- Google Lyria 4 in Flow Music (15 Dec): https://blog.google/innovation-and-ai/models-and-research/google-labs/introducing-lyria-4/
- Lyria 4 price and API limits (Mubert, Dec): https://mubert.com/blog/google-lyria-4-music-model-gemini-api-price
- Lyria 4 hum to song explained (Digit): https://www.digit.in/features/general/google-lyria-4-explained-you-can-hum-a-melody-and-turn-it-into-a-full-song.html
- Suno v6.1 and v6.1-wild (14 Dec): https://suno.com/blog/v6-1-and-v6-1-wild-crisper-vocals-more-control-and-bigger-exploration
- Suno Spin (Unite.AI, 17 Dec): https://www.unite.ai/suno-launches-spin-a-mobile-ai-music-stream-users-can-shape/
- State of AI music generation, Dec 2026 (themusic.tech; table to 17 Nov): https://themusic.tech/news/state-of-ai-music-generation-december-2026
- Stability AI Signature Models (TokenPost, 17 Dec): https://www.tokenpost.com/news/technology/77166
- Udio log order (Mubert, 2 Dec): https://mubert.com/blog/udio-sony-lawsuit-prompt-output-logs-december-18
- ElevenLabs stems and inpainting (Dec 2025, old): https://elevenlabs.io/blog/eleven-music-new-tools-for-exploring-editing-and-producing-music-with-ai
- VoiceCanvas (Synthtopia, 14 Dec): https://www.synthtopia.com/content/2026/12/14/free-mac-app-voicecanvas-turns-humming-into-editable-midi/
- Bitwig Studio 6.2 beta (Synthtopia, 9 Dec): https://www.synthtopia.com/content/2026/12/09/bitwig-studio-6-2-enters-public-beta-event-modulators-stem-separation-ara-2/
- Push with Live 13 beta release notes: https://www.ableton.com/en/release-notes/push-13-beta/
- Logic Pro 13.0.1 (8 Dec): https://www.logicprohelp.com/forums/topic/165803-logic-pro-1301-is-released/
- FL Studio 26.2.1 (8 Dec): https://forum.image-line.com/viewtopic.php?t=343980
- BandLab AutoMix (24 Sep, older): https://www.hitsdailydouble.com/news/business/bandlab-technologies-automix-2026
- Chrome 159 (GIGAZINE, 9 Dec): https://gigazine.net/gsc_news/en/20261209-google-chrome-159/
- Chromium intent, speech result timestamps: https://groups.google.com/a/chromium.org/g/blink-dev/c/r78IyGSnclg
- Workers AI changelog: https://developers.cloudflare.com/changelog/product/workers-ai/
- Clef 2 (MarkTechPost, 12 Dec): https://www.marktechpost.com/2026/12/12/cloudflare-clef-2-decision-model-workers-ai/
- DeepSeek V4.1 Flash 1214 test (dev.to): https://dev.to/llmfork/deepseek-v41-flash-1214-benchmark-48-live-tool-json-coding-appsec-calls-vs-1017-3idd
- Haiku 5.5 pricing (GrowthCab, rechecked 16 Dec): https://www.growthcab.com/claude-haiku-pricing
- VoxRT wake word in the browser: https://github.com/VoxRT/voxrt-wake-word-browser
- Stemyla (browser BS-RoFormer, Nov): https://github.com/lloydmeta/stemyla
- Behringer Polykeys 61 (1 Nov): https://synthanatomy.com/2026/11/behringer-polykeys-61-an-open-source-midi-keyboard-controller-with-polyphonic-aftertouch.html
- Oniroy Logos (17 Dec): https://www.synthtopia.com/content/2026/12/17/oniroy-announces-logos-midi-controller-for-orchestral-sample-libraries/
- Soundforce SFC-5 V3 (Dec): https://synthanatomy.com/2026/12/soundforce-sfc-5-v3-a-midi-controller-for-prophet-5-plugins.html
- Google MusicFX DJ (2024, older): https://musicradar.com/news/google-musicfx-dj-daw
- Ableton Live 12 manual, Comping: https://www.ableton.com/en/live-manual/12/comping/
- Logic Pro, Create and save comps: https://help.apple.com/logicpro/mac/10.4/en.lproj/lgcpb193382e.html
