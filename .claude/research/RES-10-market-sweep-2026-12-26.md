# RES-10 · Market and ideas sweep, 26 Dec 2026 (music-researcher)
Window: about 18 to 25 Dec 2026. Follows RES-9 (19 Dec) and RES-8 (5 Dec). Nothing from those is repeated. It was a quiet holiday week: two real launches, a few beta builds, and no controller news.

## Bottom line
- Two launches matter. ChatGPT and Codex now make instrumental music and sound effects (23-24 Dec, paid plans), but no songs, no artist styles, no API, and finished audio only. BandLab Studio stops being free (already in some regions, everywhere on 22 Jan 2027), which leaves free browser studios wide open. Our pitch gets stronger: free, private, in your vibe, and you get parts you can edit.
- Nothing blocks our open items. Haiku 5.5 is still $0.10 / $0.50, and cache reads cost $0.01 per million tokens (AI-11). No new Workers AI models since 14 Dec. Cubasis 3.9 brings 6-stem splitting to a phone and tablet DAW (SE-6). Ideas: Call it live (M), Sing the build (S-M), Made by you (S).

## What we found
**AI music**
- **ChatGPT and Codex sound generation** (release notes 23 Dec, rolling out 24 Dec): layered sound effects, ambience, instrumental music and speech in stereo, described in text with timing. It makes no songs, lyrics or singing, no "in the style of" a named artist, and takes no audio input. No MIDI, stems, BPM or key controls are documented. Paid ChatGPT plans from Go ($8 a month) up, and only with higher reasoning on. No API yet. Our read: a big audience will try "make me a beat" there, but they get one audio file. Its no-artist-style rule shows the line we already keep (style numbers, never copying).
- **Mureka V9.6** (Kunlun, 22 Dec, internal testing): plans the section structure, harmonic tension, instrument roles and dynamics before it makes audio. It is the third model this month to plan first (after Lyria 4 and Suno v6.1).
- **Alibaba HappyShrimp 2.0** (25 Dec): tracks up to 10 minutes, API opened, aimed at short dramas, podcasts and vlogs. Nothing for producers.
- **ElevenLabs** (21 Dec): voices you design can now sing in Eleven Music, and lyrics can be translated and sung again in another language. The 14 Dec API added `finetune_strength`, and `music_v1` will be removed on 31 Jan 2027. Nothing about stems or MIDI.
- **Suno**: no product launch in the window. Liner Notes (a private record of how a song was made) and a "human-authored" badge were announced on 7 Dec for "the coming weeks" and are still not live. Wise Music sued Suno on 18 Dec (3,071 songs, up to $547.6M claimed) and filed a parallel suit against Anthropic. These are claims, not rulings.
- **Udio**: no product news. Sony and Udio asked to move the 18 Dec deadline for handing over log samples. An order was entered, but its terms are unconfirmed. There is no settlement, and downloads are still off.
- **Google Lyria 4**: nothing new since its 15 Dec launch (covered in RES-9).
- **Hum to MIDI**: nothing new. VoiceCanvas (14 Dec) is the only recent one, and it was in RES-9.
- **Veena** (closest browser rival): its changelog has nothing after 15 Nov (now readable; it was blocked last run). Its year-in-review (updated 21 Dec) says work is moving from standalone generators into DAWs.

**DAWs**
- **BandLab Studio leaves the free plan** (Bedroom Producers Blog, 25 Dec). You need Pro ($14.99 a month, or $70 for the first year) or Max to use the DAW on web, iOS or Android, even to open old songs. Free users can still download mixdowns and stems. The writer tells people to export their MIDI now. It is live in some regions and comes everywhere on 22 Jan 2027.
- **Cubasis 3.9** (Steinberg, 17-19 Dec; iOS and Android): zplane STEMS PRO V2 splits into 6 stems (vocals, drums, bass, piano, guitar, other). It also adds an arpeggiator, tape saturation and AUv3 MIDI Learn. The pages don't say whether splitting runs on the device or what it costs.
- **Ableton Live 13**: last beta is 13.0b32 (18 Dec), with no Push changes. Nothing over the holidays, and it still ships early 2027.
- **FL Studio**: 2026.2 fixes a serious bug where opening a crafted project file can run code. It affects every version before it (alert 3 Dec, press 11 Dec), and old installers were pulled. FL Studio Globe (22 Dec) is a community map. No new features.
- **Bitwig and Logic**: nothing new after Bitwig 6.2 beta and Logic 13.0.1 (RES-9).
- **Others (Synthtopia, 14-20 Dec)**: UA LUNA add-ons beta and Modular Fiasco preview. There are many small browser tools (MySynthesizers.online 64-track MIDI DAW, Chroma Pocket groovebox), but none is a rival.

**Controllers**
- **Native Instruments Maschine+ OS 2.4** (16-18 Dec, free): adds an MCP server so an AI agent ("such as Claude") can create clips, load instruments, run transport and the mixer, and make "song starts" on the device. Also Lua scripts and custom VSTs. It is the first big hardware maker to let an AI drive its groovebox. It confirms our "talk to your studio" direction, but you still need a computer and an outside AI client.
- Nothing else: SoundForce SFC-5 V3 and Oniroy Logos (Kickstarter Feb 2027) were in RES-9, plus a Light Reft MIDI interface. It's quiet before NAMM (late Jan 2027).

## Changes to our open items (only where something changed)
- **AI-11 better model**: Haiku 5.5 is still $0.10 / $0.50 per million tokens (checked 24 Dec). Prompt caching makes our long fixed system prompt cheap to resend (cache reads $0.01 per million; 5-minute cache writes 1.25x input). Build that into the cost estimate for the owner. No new Workers AI models or removals 15-26 Dec, per two changelog mirrors. The official changelog page was blocked this run. Reminder from RES-9: DeepSeek V4.1 Flash 1017 becomes an alias of 1214 on 28 Dec.
- **SE-6 stems**: Cubasis 3.9 puts 6-stem splitting in a mainstream iOS/Android DAW, so phone users will expect it. It doesn't change our htdemucs_6s plan. I couldn't read `elicwhite/scnet-web-wasm` (an SCNet separator running in the browser; the fetch service's rate limit, not the site); check it next sweep for licence and size.
- **SE-12 drop energy**: Mureka V9.6 plans "dynamics" per section before rendering. That is one more sign that a readable energy plan per section (RES-9) is what people now expect. No new numbers.
- **AI-10, AI-13, UX-16, SE-13, UX-26**: no change. One note for AI-13: a sub-130 KB browser wake-word engine (onnx-wakeword, custom phrases) exists, but it has no licence and is from June. Don't use it. The LiveKit plan stands. Chrome 160 is due 5 Jan 2027.

## Ideas (not on the board, not in RES-8 or RES-9)
### 1. Call it live: "drop… now" · M · market great 4/5
- **Hook:** while the loop plays, you call the song's structure out loud the way a DJ would: "build", "drop now", "cut the bass", "bring in the chords", "breakdown", "end". Keys puts each call on the bar where you started saying it, and when you stop you have an arrangement you made by ear.
- **Loop:** "Keys, let me call it" → the loop plays and the bar count shows → you call changes as you feel them → each call snaps to the next bar line (or the one you started on) and shows as a marker on the Song view → "stop" → play it back, drag markers, undo the last call → "make it a song" fills the rest.
- **Why:** the song in your head is mostly a feeling of when things hit. Ableton users do this with Session-to-Arrangement recording, but that needs clips and a controller. Saying it is faster, and it keeps the user in charge, so Keys doesn't arrange for them (AI-12 builds it for you; this lets you direct it). Maschine+ 2.4 shows the big makers moving to an agent that builds song starts.
- **Scope:** M. **Reuse:** AI-1 sections and Song view, the section part actions ("bring the bass in at…") from AI-14, bar-line scheduling in studio.js, AI-10 ducking so the mic hears you over the music, and Chrome 159 speech start times to place the call when speech began.
- **Risks:** speech results arrive 0.5-2 s late, so place calls by speech start time or snap back to the bar you started on, and keep a fallback. Ducking during a performance changes what you hear, so use a lighter duck in this mode. Keep it to a short list of calls so Llama doesn't guess.
- **Similar:** Ableton Session-to-Arrangement recording, Logic Live Loops performance recording, Maschine+ OS 2.4 agent song starts.

### 2. Sing the build: draw a sweep with your voice · S-M · market good 4/5
- **Hook:** "Keys, the build goes like this", then "shhhh… WOOOO". Keys turns how loud your voice gets and how high it goes into a smooth filter-and-volume line across the build. "Same on the reverb" puts the gesture on the reverb send.
- **Loop:** pick a section, or Keys uses the one before the drop → sing the swell over the beat (drums only, like a take) → Keys smooths the curve, fits it to the section length, and plays it back → "longer", "less", "on the pad only" → one Undo step.
- **Why:** long filter sweeps and swells carry melodic techno builds (Bodzin, Afterlife), and drawing automation with a mouse is slow, especially on a phone. Dubler 2 already maps voice loudness and vowel to MIDI CC, but only as a live controller. Ours writes clean automation from one gesture. It is different from RES-8's "keep that" (which records knob moves).
- **Scope:** S-M. **Reuse:** the UX-10/UX-14 take recorder and pitch tracking (audioToNotes gives loudness and pitch over time), AI-1 sections, roleFx filters and sends. New: automation lanes, if there are none yet, and the smoothing.
- **Risks:** it needs automation playback per section in the engine. If the curve is jittery it sounds amateur, so smooth it hard and snap it to the section edges. It must never be kept as an audio part (owner rule: no default vocal part).
- **Similar:** Vochlea Dubler 2 control dials, RES-8 idea "Keys, keep that" (knob capture), Ableton automation drawing.

### 3. Made by you: a song's own liner notes · S · market good 3/5
- **Hook:** "Keys, what did I make?" Keys shows a one-page record of the song: which parts you sang, played or edited by hand, which Keys generated, and when. "Export it" saves it next to the MP3.
- **Loop:** finish a track → open "Made by you" in the export menu → see each part with sung / played / Keys / edited, plus a timeline of key moments → export as a page or JSON → attach it when you release.
- **Why:** since early December YouTube and Tidal don't pay fully AI tracks, and Suno has promised Liner Notes and a human badge but not shipped them. Producers who release music now want simple proof of their own work. Studio Keys already knows which notes came from the user's voice or keyboard (take tags, AI-9 step memory), so we can show it plainly and privately. It also sends a clear message: Keys helps, you make it.
- **Scope:** S. **Reuse:** take tags on tracks, AI-9 step memory and undo history, the MP3/zip export menu. Everything stays in the browser and is exported only when asked.
- **Risks:** the wording must not promise that a platform will accept it (owner approval needed for any text about rights or AI labels). Edits are messy to count, so keep it per part, not per note. Hobby users won't care much, so keep it in the export menu, not in their face. C2PA signing comes later.
- **Similar:** Suno Liner Notes and human-authored badge (announced 7 Dec, not live), C2PA Content Credentials for music, Lyria 4 watermark and provenance tags.

## For the devs
- **Lead:** ideas 1-3 are ready for HQ `research/RES-10`. Market JSONs are in `/tmp/research/market/RES-10-call-it.json`, `RES-10-sing-build.json` and `RES-10-made-by-you.json`. BandLab Studio goes paid on 22 Jan 2027. A short "Coming from BandLab? Drop your stems and MIDI here" line on the site or in the import dialog fits our free, private pitch, and our MIDI and audio import already does the work. Treat it as a request, not an item. Idea 3's wording touches AI labels and rights, so it needs the owner's OK. Pages I couldn't read: Workers AI official changelog (permission request timed out), `github.com/elicwhite/scnet-web-wasm` (fetch service rate limit).
- **For the lead, review queue (one line):** teams with a busy founder batch decisions. Ship one combined "release candidate" test link of everything tester-ready (many of ours already stack: AI-16 includes AI-15/14/9) with a 3-minute screen video and one "approve all, untick any to hold" step, sent weekly. Compare the Friday-Loom-with-batched-decisions ritual (sfailabs guide).
- **assistant-dev:** AI-11: put Haiku prompt caching in the cost note (our fixed prompt is the bulk of each call). No new Workers AI candidates this week. Idea 1 needs a small set of "call" phrases (build, drop now, cut/bring in X, breakdown, end, stop) in the Worker prompt, actions.js and maker.js, placed by bar. Idea 3 needs "what did I make" in all three.
- **sound-engine-dev:** idea 2 needs per-section automation of filter, volume and send, smoothed and with no zipper noise. Idea 1 needs part changes quantized to the bar line while playing. SE-6: Cubasis 3.9 sets the phone expectation for 6 stems; our plan stands.
- **studio-ux-dev:** idea 1 needs live markers on the Song view (drag, undo the last call) and a visible "calling" state with a bar counter. Idea 2 needs an automation line drawn over the section. Idea 3 is one page in the export menu.
- **qa-tester:** nothing new. If idea 1 is built, test call timing at 120-128 bpm with recognition delays of 0.5-2 s.

## Sources
- ChatGPT and Codex sound generation (dev.to, 24 Dec): https://dev.to/paullovelace/openai-sound-generation-is-live-in-chatgpt-and-codex-stereo-effects-and-music-without-leaving-your-1o3f
- ChatGPT sound: plans, limits, commercial use (SmartScope): https://smartscope.blog/en/blog/chatgpt-sound-effects-music-paid-plans-use-commercial-2026/
- Mureka V9.6 (Pandaily, 22 Dec): https://pandaily.com/kunlun-tech-mureka-v9-6-ai-music-model-artificial-analysis-vocal-chart
- Alibaba HappyShrimp 2.0 (GuruFocus, 25 Dec): https://gurufocus.com/news/9271177/baba-launches-happyshrimp-20-ai-music-generator
- ElevenLabs changes 21 Dec: https://releases.fru.dev/releases/elevenlabs-2026-12-21-all-changes-packages
- ElevenLabs API changelog 14 Dec: https://elevenlabs.io/docs/changelog/2026/12/14
- Suno Liner Notes and human badge (Mubert, 7-8 Dec): https://mubert.com/blog/suno-human-authored-badge-liner-notes-youtube
- Suno backs YouTube AI demonetization (MBW, 7 Dec): https://www.musicbusinessworldwide.com/plot-twist-suno-backs-youtube-move-to-demonetize-100-ai-music/
- Wise Music sues Suno (The Inference, 18 Dec): https://theinference.org/article/wise-music-sues-suno-for-547-6-million-over-3-071-songs-after-three-ignored-license-emails
- Udio and Sony deadline extension (Law Commentary, 21 Dec): https://www.lawcommentary.com/articles/udio-sony-ai-music-copyright-lawsuit-data-extension
- Veena changelog: https://www.veena.studio/changelog
- Veena AI music 2026 year in review (updated 21 Dec): https://www.veena.studio/blog/ai-music-2026-year-in-review
- BandLab Studio no longer free (Bedroom Producers Blog, 25 Dec): https://bedroomproducersblog.com/2026/12/25/bandlab-studio-no-longer-free/
- Cubasis 3.9 (Synthtopia, 19 Dec): https://www.synthtopia.com/content/2026/12/19/steinberg-cubasis-3-9-adds-stem-separation-tape-saturation-and-a-new-arpeggiator/
- Push with Live 13 beta release notes: https://www.ableton.com/en/release-notes/push-13-beta/
- FL Studio code execution fix (BleepingComputer, 11 Dec): https://www.bleepingcomputer.com/news/security/fl-studio-tells-users-please-update-to-fix-code-execution-flaw/
- Image-Line news (FL Studio Globe, 22 Dec): https://www.image-line.com/news
- Synth Weekly Update 14-20 Dec (Synthtopia): https://www.synthtopia.com/content/2026/12/22/synth-weekly-update-for-december-14-20-2026/
- Maschine+ OS 2.4 opens to AI agents (Sonicstate, 18 Dec): https://sonicstate.com/news/2026/12/18/native-instruments-opens-maschine-to-ai-agents/
- Maschine+ OS 2.4 details (MusicPlayers, 17 Dec): https://musicplayers.com/2026/12/native-instruments-opens-maschine-to-ai-agents-with-maschine-os-2-4/
- Workers AI changelog mirror (Cloud Changelog): https://cloudchangelog.com/products/cloudflare/workers-ai
- Cloudflare December releases mirror: https://releases.fru.dev/companies/cloudflare/2026-12
- Claude Haiku 5.5 pricing (checked 24 Dec): https://compareaibots.com/claude-haiku-5-5-pricing/
- onnx-wakeword (June, no licence): https://github.com/houtacheng/onnx-wakeword
- Ableton Live 12 manual, Live Concepts: https://www.ableton.com/en/live-manual/12/live-concepts/
- Vochlea Dubler 2 control dials: https://vochlea.com/learn/control-dials
- Vochlea Dubler 2 review (MusicRadar): https://www.musicradar.com/reviews/vochlea-dubler-2
- ADC26: C2PA music provenance (Sonicstate, 10 Nov): https://sonicstate.com/news/2026/11/10/adc26-c2pa-cryptographic-music-provenance/
- Loom-first founder ritual (sfailabs, Aug 2026): https://sfailabs.com/guides/the-loom-first-founder-ritual-30-mins-to-stay-in-sync
