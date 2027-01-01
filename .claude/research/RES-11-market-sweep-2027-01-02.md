# RES-11 · Market and ideas sweep, 2 Jan 2027 (music-researcher)
Window: about 25 Dec 2026 to 2 Jan 2027, plus a few items from 17-24 Dec that RES-10 missed (marked "missed last week"). Follows RES-10, RES-9 and RES-8, and repeats nothing from them. New Year week was quiet: one real launch (Suno Liner Notes), a few small updates, and NAMM teasers.

## Bottom line
- The biggest news is in voice-to-notes and stems. Suno shipped Liner Notes on 29 Dec. Akai, Mureka and Transkr all improved how singing turns into notes. We also found a small, MIT-licensed stem splitter that runs in the browser (SCNet, 44.5 MB, 4 stems). That gives SE-6 a clean way to host the model ourselves. Meta's new 12-stem model is better, but it is non-commercial only, so we can't use it.
- None of our open items is blocked. Haiku 5.5 is unchanged, and Workers AI has no new models. The only catch is for AI-13: LiveKit's wake-word trainer uses AI voices whose terms may forbid training on them. Ideas: Follow my hands (M), Sing it with feel (M), Play it in (S-M).

## What we found
**AI music**
- **Suno Liner Notes is live** (29 Dec, first version). It is a private record of how a song was made, kept apart from the song page. It has song details, labels that Suno fills in itself (where AI played a role) and the maker's own statement of up to 3,000 characters. It is unlisted and shared by link, and public labels come later. The human-authored badge has not shipped. This covers most of RES-10 idea 3, "Made by you".
- **Suno Studio 2.1** (21 Dec, missed last week; paid Premier and Platinum plans). It adds Vocal Tune (pitch correction with Live and Quality modes) and Video Tracks. It also adds "Actions": one-click tools that show up for what you've selected, such as split stems, convert to MIDI, or turn a hummed clip into another instrument (for example a trumpet).
- **Suno Spin backlash** (25-27 Dec): users found that anyone can start a Spin from their public songs, because remixing has been on by default since May 2025. Suno pointed people to the per-song "Allow remixes" switch and promised to make it clearer. The lesson: people care a lot about their ideas being reused without asking. Our songs stay in the user's browser, which is a selling point.
- **Voice to notes, four updates in two weeks:**
  - **Akai MPC 3.11** (notes mid-Dec, coverage 28 Dec): Pitch to MIDI lets you sing into the MPC live, or transcribe a sample in mono or poly mode.
  - **Mureka-Synth** (Kunlun, 24 Dec): turns MIDI notes or a sung pitch curve into singing or a solo instrument, using a voice or sound copied from a short clip. It is one note at a time, renders offline, and the blind test was the makers' own.
  - **Transkr 4.3** (20 Dec): sung notes now keep the voice's dynamics, and it can send the key and chord it detects as MIDI CC so other gear can follow.
  - **ToMIDI** (17 Dec): a free browser converter built on Basic Pitch that uploads nothing.
  - The pattern: tools now keep more of how you sang, not just which notes.
- **Google GemJam** (Creative Lab, announced 22 Dec, Apache 2.0): 8 instruction sets that teach coding agents music (MIDI, theory, piano roll, browser synth, chord analysis from audio). It's a kit for developers, not a product. It shows Google is also taking the "notes you can edit" route.
- **OpenAI**: composers report that ChatGPT and Codex now refuse to write original MIDI or notation, and OpenAI hasn't said why (AI Musicpreneur, late Dec; a report, not confirmed). If that holds, the big chat assistants give you audio only. Editable parts stay our lane.
- **Deezer** switched on its AI-music filter (21 Dec): one toggle hides AI-detected tracks from search. Deezer says it gets about 90,000 fully AI tracks a day.
- **Others, nothing for us:** Gemini uses Lyria 3.5 for full-length songs (29-30 Dec write-ups); HappyShrimp 2.0 (25 Dec) copies a singer's voice. Udio had no news. ElevenLabs had nothing new after 21 Dec (RES-10).

**Stems (for SE-6)**
- **Meta DeFormer** (paper 16 Dec, weights around 17-18 Dec, missed last week): one pass gives 12 stems (vocals, drums, bass, piano, keys, two guitars, strings, wind and more). In a blind test, professionals rated it clearly above BS-RoFormer and HTDemucs. Sizes are 46M to 156M parameters. **The licence is CC BY-NC 4.0**, the weights sit behind a form, and commercial use is not allowed. Don't use it.
- **SCNet in the browser** (`elicwhite/scnet-web-wasm`, MIT; RES-10 couldn't read it): 4 stems (drums, bass, vocals, other) from a 44.5 MB model. It runs about 2.8x faster than real time on 16 CPU threads, so a 51-second song takes about 18 s. WebGPU was slower. It needs two HTTP headers that turn on cross-origin isolation (needed for multi-threading). The weights' author confirmed in writing that they are MIT, including ONNX copies (GitHub issue, Jul 2026). One open point: they were trained on MUSDB18-HQ, a dataset licensed for education, and nobody has settled whether that affects the weights.
- **FL Studio 2026.2.3** (21 Dec): a new 6-stem model (guitar and piano) in the top edition, and a 4-stem model that is much faster and uses less memory on older computers. Six stems is now normal in desktop DAWs.

**DAWs**
- **BandLab**: the help post (22 Dec) confirms that Studio leaves the free plan from 22 Jan 2027. New this week: MIDI can only be exported from inside Studio, and free accounts get 2 Splitter songs a day (AI Musicpreneur, 31 Dec).
- **Ableton Live 13**: still 13.0b32 (18 Dec), and the release is still "early 2027". **Bitwig 6.2** is still in beta (8 Dec), release early 2027. **Logic**: nothing new. Just tools made by the community (Logic Pro MCP 3.23.2, 27 Dec).
- **Small releases**: Surge XT 1.4 (21 Dec, free convolution reverb), Xfer Shrub 2.73, Arturia Spark 2.5 (29 Dec, final update), Bespoke 1.3. None of them is a rival.

**Controllers and NAMM (show floor 28-30 Jan 2027, Anaheim)**
- **Confirmed so far**:
  - inMusic (Akai, Moog, Native Instruments, Denon DJ) promises 22 new products, none named yet, plus a "Creator Lab" for custom and AI-written code.
  - Akai MPC Sample Key (a sampler played from keys, firmware open to mods) was teased in October.
  - Akai "MPC Enhanced" (every track on one screen) is in development.
  - **Sparkeys** (MuBu Labs) shows a 36-key lit MIDI keyboard and an AI synth speaker. The keys light up to show what to play next, and the app turns a played melody or a few words into a song with keys, bass and drums.
- **Rumours**: Akai Force G2, a Rossum instrument, Behringer prototypes.
- **Faderfox Christa** (26 Dec): an 82-knob MIDI controller; a fader version comes Jan/Feb.
- **Woovebox 3.1** (22 Dec): the groovebox can now speak its whole interface aloud.

## Changes to our open items (one line each, only where something changed)
- **AI-11 better model**: Haiku 5.5 is unchanged ($0.10 in / $0.50 out, cache reads $0.01; checked 1 Jan). One new detail: a prompt over 100K tokens costs 5x, so keep the conversation memory trimmed well under that. Workers AI has no new LLMs or removals since 14 Dec (trackers checked 24-30 Dec), and Llama 3.3 is still listed at $0.293 / $2.253.
- **AI-13 wake word**: LiveKit WakeWord 2.2.0 (about 18 Dec) lets you hear the training pronunciation and fix it before training. That helps a short word like "Keys". Models are about 7 MB, with a browser client.
  - **New caution (26 Dec forum thread, no answer yet)**: the trainer makes its speech with TTS voices from four providers. The terms of two of them (Inworld, xAI) forbid training AI on their output. Before we ship, train only on allowed voices or the bundled MIT Piper voices, and get LiveKit's answer in writing.
  - Porcupine v5 web (29-30 Dec) still needs a Picovoice account key, so it's not for us.
- **SE-6 stems**:
  - We have a clean, self-hostable candidate: SCNet web (MIT, 44.5 MB, 4 stems, about 2.8x real time). Keep HTDemucs-6s for 6 stems, with its disputed weight licence as RES-5 said. DeFormer is out (non-commercial).
  - Self-hosting: Worker static assets allow 25 MiB per file. Two options: have our Worker stream the model from a GitHub Release asset and cache it (no new binding), or use R2 (a new binding, so owner approval).
  - onnxruntime-web must be self-hosted too. Use its standard threaded WASM build, not the 25.6 MiB "asyncify" build.
- **SE-12 drop energy**: AI MIDI Orchestrator 1.7 (28 Dec) builds energy from a curve you draw. It changes who plays, how busy they are and how hard they play, and leaves the faders alone. This supports making the drop hit harder through parts and velocity, not just level, which our limiter flattens.
- **SE-13 keys FX vs song FX**: an open-source browser synth, vast-websynth (11 Dec), fixed the same bug. Master volume is no longer part of a sound, so picking a preset keeps the player's level. Same rule for us: a keys sound carries its own FX, and the song's master FX stay with the song.
- **SE-14 level-matched sounds**: makers level every preset against one reference. GForce levels factory presets to about -6 dB at full velocity, measuring poly patches with 4 notes held. vast-websynth (Dec) levels its factory presets to within ±2.1 dB using a per-preset level, and gives distorted presets their own level after the drive so they keep their character. See "For the devs" for numbers.
- **AI-10, UX-16, UX-26**: no change. Chrome 160 stable is due 5 Jan. It adds a shared message port for AudioWorklet (handy for the engine) and nothing for speech on desktop.

## Ideas (not on the board, not in RES-8, RES-9 or RES-10)
### 1. Follow my hands: the band follows the chords you hold · M · market good 4/5
- **Hook:** "Keys, follow my chords." Hold chords on your MIDI keyboard over the beat, and the bassline and arp move with you on the next beat. Say "keep it" and your chord changes become the Chords part.
- **Loop:** ask Keys, naming what should follow (bass, arp, pad) → the loop plays → you hold chords with the left hand → Keys works out each chord (using the song key for 2-note shapes) and moves the followers on the next beat or bar → "keep it" saves your chords with your timing plus the follower parts as one Undo step → "another bass" swaps only the follower.
- **Why:** melodic house is built on bass and arps that follow a few held chords. Arranger keyboards have done this for decades, and Scaler 3, Logic Session Players and AI MIDI Orchestrator 1.7 (28 Dec) all "follow your chords". None of them is a talking, browser studio that also knows your vibe. It also keeps the human in charge: you play the harmony, Keys plays along.
- **Scope:** M. **Reuse:** midi.js input, the RES-6 chord templates, SE-4 voicings, the bass and arp generators in music.js/groove.js, the studio.js bar scheduler, MIDI take recording.
- **Risks:** a slow response feels bad, so switch on the next 1/8 or beat, with an option to wait for the bar. 2-note and inverted shapes are ambiguous, so use the song key and the lowest note. The owner's "one element at a time" rule means followers play only when asked.
- **Similar:** Yamaha-style arranger chord recognition (Hit Arranger), Scaler 3 Bind to Keyboard plus Bass Follow Track, Logic Session Players following the Chord track, AI MIDI Orchestrator 1.7.

### 2. Sing it with feel: your slides become glide · M · market good 4/5
- **Hook:** sing a lead with slides and scoops, then say "keep my slides". The synth lead plays your notes with your slides, scoops and light vibrato, the way an Afterlife-style mono lead glides.
- **Loop:** sing the lead (as today) → Keys places the notes as sung (UX-14) → "with feel" adds your pitch movement as glide between notes and gentle pitch bend inside long notes, and your loudness as velocity → an amount control (0-100%, default light) → "less wobble", "more glide" → MIDI export carries the bends.
- **Why:** big melodic techno leads live on portamento and pitch movement, and drawing that by mouse is slow. Tools now keep more of how you sang: Mureka-Synth (24 Dec) renders a sung pitch curve as an instrument (audio only, in the cloud), Transkr 4.3 keeps sung dynamics, Dubler 2 sends pitch bend live. Ours keeps editable notes and adds the feel. This goes one step past the owner's rule that sung notes stay as sung.
- **Scope:** M. **Reuse:** the pitch track that audioToNotes already computes, the UX-10/UX-14 take recorder, mono synth voices (add glide or portamento if missing), the piano roll to show a bend line.
- **Risks:** untrained voices wobble, so smooth hard and keep bends small (±1-2 semitones by default). It needs per-note pitch bend in the engine and in MIDI export. Chords and bass stay plain. Mod wheel isn't recorded in takes yet (27 Dec follow-up).
- **Similar:** Vochlea Dubler 2 pitch bend, Mureka-Synth, Suno Studio 2.1 Actions (hum into another instrument, audio), Melodyne pitch drift, Mirelo Audio-to-MIDI 2 velocity.

### 3. Play it in: Keys shows you the notes, you play its part · S-M · market good 3/5
- **Hook:** "Keys, show me the chords." Keys lights the notes of its part on the on-screen keyboard, or on the controller replica. You play it yourself over the beat, and your take replaces Keys' part with your timing and touch.
- **Loop:** pick a part Keys made → "show me" → the notes light one chord ahead, and a wait mode pauses until you press the right keys → 2 or 4 bars on a loop → "keep my take" (the old part stays in Undo) → the part is marked "played by you".
- **Why:** many melodic house producers aren't keyboard players. Playing a part in by hand gives it human feel, and it turns a generated part into one the user played. That matters now that Suno Liner Notes (29 Dec) and the streaming rules reward human input. Sparkeys (NAMM, 28 Jan) builds a whole product on lit keys plus AI songs.
- **Scope:** S for on-screen lights and wait mode. M if we light keys on real controllers. **Reuse:** the controller replica in controller.js, the on-screen keyboard in play.js, MIDI take recording, the take tags behind "Made by you".
- **Risks:** it can feel like a lesson app, so frame it as "play it in", not a course. Lit keys on hardware are mostly closed (Komplete Kontrol Light Guide, LUMI), so start on screen only. It should never slow down the talk-and-sing flow.
- **Similar:** Sparkeys (NAMM 2027), NI Komplete Kontrol Light Guide, ROLI LUMI, Synthesia, Scaler 3 Keys Lock.

## For the devs
- **Lead:**
  - Ideas 1-3 are ready for HQ `research/RES-11`. Market JSONs are in `/tmp/research/market/RES-11-follow-hands.json`, `RES-11-sing-feel.json` and `RES-11-play-it-in.json`.
  - Update RES-10 idea 3 ("Made by you") in HQ: Suno Liner Notes shipped on 29 Dec, so ours is now catch-up. Its only edges are that it stays private and knows exactly which notes you sang or played.
  - BandLab goes paid on 22 Jan, and its MIDI only exports from inside Studio. A "Coming from BandLab? Drop your stems here" line still fits, as a request.
  - SE-6 decisions for the owner get a third option: SCNet, 4 stems, MIT, 44.5 MB, hosted by us. It needs cross-origin isolation headers from our Worker, which the owner must approve as a Worker change, and we must test it with the Spotify login.
  - AI-13: ask LiveKit in writing about the training voices before training "Keys".
- **assistant-dev:**
  - AI-11: keep the prompt and conversation memory far below 100K tokens (Haiku costs 5x above that). There are no new Workers AI candidates.
  - AI-13: train the wake word with `livekit-wakeword` 2.2 using the pronunciation preview. A two-syllable phrase ("hey Keys") will false-alarm less than "Keys" alone; test both.
  - Idea 1 needs "follow my chords / keep it / stop following" in the Worker prompt, actions.js and maker.js. Idea 2 needs "keep my slides / less wobble". Idea 3 needs "show me the chords / keep my take".
- **sound-engine-dev:**
  - SE-14: use one test for every sound: a 4-note chord held 2 s at velocity 100 for pads, keys and plucks, and one note (C2 for bass, C3 for leads) for mono sounds. Level each to within ±1.5-2 dB of a reference sound by short-term LUFS, with a per-sound trim placed after any drive or bitcrush. Remember that the player's volume and the song master are separate from a sound (SE-13).
  - SE-6: SCNet web runs best on multi-threaded WASM. Serve onnxruntime-web from our own address. Keep each file under 25 MiB if it goes through Worker static assets.
  - SE-12: make part density and velocity per section carry the energy, not only gain.
  - Idea 2 needs per-note pitch bend and glide on mono synths, with smoothing and no zipper noise. Idea 1 needs follower parts that switch on the beat.
- **studio-ux-dev:**
  - Idea 1 needs a "following" state showing the chord name it heard.
  - Idea 2 needs a bend line in the piano roll and an amount control.
  - Idea 3 needs lit keys one chord ahead, a wait mode on the on-screen keyboard and the controller replica, and a "played by you" tag on the part.
  - UX-16: no new patterns this week.
- **qa-tester:**
  - If idea 1 is built, test latency from chord change to sound at 120-128 bpm, and test 2-note and inverted shapes.
  - If SE-6 uses cross-origin isolation, check the Spotify login, MIDI and audio import on the test link.

## Sources
- Suno Liner Notes help (29 Dec): https://help.suno.com/en/articles/15389441
- Suno Studio 2.1 (21 Dec): https://suno.com/blog/studio-2-1
- Suno release notes: https://suno.com/release-notes
- Suno remix defaults and Spin backlash (WATMM, 28 Dec): https://wearethemusicmakers.co/news/2026/12/suno-remix-argument-what-a-maker-can-switch-off
- Suno Spin backlash (Vocaler Pulse, 27 Dec): https://pulse.vocaler.ai/trending/suno-spin-remix-backlash-permissions
- Deezer AI music filter (21 Dec): https://newsroom-deezer.com/2026/12/deezer-activates-ai-music-filter
- AI Musicpreneur news list (GemJam, ChatGPT MIDI refusals, HappyShrimp): https://www.aimusicpreneur.com/ai-tools-news/category/news
- Google GemJam (AI Musicpreneur, 25 Dec): https://www.aimusicpreneur.com/ai-tools-news/google-gemjam-ai-midi-generator-agent-skills-december-2026/
- Gemini Lyria 3.5 for full songs (Mixed News, 30 Dec): https://mixed-news.com/en/gemini-lyria-new-year-photo-song-three-minutes-pro-model
- Akai MPC 3.11 Pitch to MIDI (WATMM, 28 Dec): https://wearethemusicmakers.co/news/2026/12/akai-mpc-3-11-pitch-to-midi-event-mute
- Mureka-Synth (WATMM, 27 Dec): https://wearethemusicmakers.co/news/2026/12/mureka-synth-zero-shot-singing-voice-instrument-notes-in
- Transkr 4.3 (20 Dec): http://analoguesamples.com/algoriffix-updates-transkr-to-v4-3-with-midi-cc-output-70697
- ToMIDI (17 Dec): https://www.welaunch.sh/products/tomidi-2
- Mirelo Audio-to-MIDI 2 (11 Dec): https://mirelo.ai/blog/audio-to-midi-2-velocity
- AI MIDI Orchestrator 1.7 (28 Dec): https://github.com/maurizioorani/AiOrchestrator/releases/tag/v1.7
- AI MIDI Orchestrator (Patchscoop, 23 Dec): https://patchscoop.com/en/2026/12/ai-midi-orchestrator
- Meta DeFormer model card: https://huggingface.co/facebook/DeFormer
- DeFormer paper: https://arxiv.org/abs/2612.27220
- DeFormer licence and scores (themusic.tech, 18 Dec): https://themusic.tech/news/meta-deformer-12-stem-music-source-separation-model
- SCNet in the browser: https://github.com/elicwhite/scnet-web-wasm
- SCNet weights licence confirmation: https://github.com/starrytong/SCNet/issues/35
- SCNet ONNX model card (licence notes): https://huggingface.co/audiojs/scnet
- FL Studio 2026.2.3 (21 Dec): https://forum.image-line.com/viewtopic.php?t=344210
- Cloudflare Workers limits (static assets 25 MiB): https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare R2 limits: https://developers.cloudflare.com/r2/platform/limits/
- BandLab free plan update (22 Dec): https://help.bandlab.com/hc/en-us/articles/63415042774553-An-update-to-BandLab-s-Free-Plan
- BandLab: export MIDI first (AI Musicpreneur, 31 Dec): https://www.aimusicpreneur.com/ai-tools-news/bandlab-studio-no-longer-free
- Ableton Live 13 beta release notes: https://www.ableton.com/en/release-notes/live-13-beta/
- Bitwig 6.2 beta: https://www.bitwig.com/whats-new/
- SI and DAW Tech Watch 21-28 Dec (SCJG): https://scjg.cc/insights/si-daw-tech-watch/si-daw-tech-watch.pdf
- Plugins week 18-25 Dec (Producer Network): https://producer.network/guides/new-plugins-week-25-december-2026
- Today in Gear 30 Dec (Noise Harmony): https://noiseharmony.com/post/today-in-gear-2026-12-30
- NAMM 2027 real vs rumour (Dead Oscillator, checked 26 Dec): https://deadoscillator.com/guides/namm-2027-new-synths-and-plugins
- inMusic NAMM 2027: https://www.inmusicbrands.com/namm2027
- Akai at NAMM 2027 (The Synth Source, 26 Dec): https://thesynthsource.com/akai-namm-2027
- Sparkeys press kit: https://www.sparkeys.app/press
- Faderfox Christa (Synth Anatomy, 26 Dec): https://synthanatomy.com/2026/12/faderfox-christa-a-fully-customizable-82-knob-midi-controller.html
- FW Radar weekly (Woovebox 3.1, 27 Dec): https://fwradar.com/weekly/2026-12-27
- Claude Haiku 5.5 pricing: https://platform.claude.com/docs/en/models/haiku-5-5/overview
- LLM prices checked 1 Jan 2027 (Vantasoft): https://www.vantasoft.com/resources/llm-prices
- Workers AI model status (checked 30 Dec): https://aimodeloverview.com/providers/cloudflare-workers-ai
- Workers AI deprecations tracker (checked 24 Dec): https://metarix.io/workers-ai-model-deprecations
- LiveKit WakeWord 2: https://livekit.com/blog/livekit-wakeword-2
- LiveKit WakeWord releases (v2.2.0): https://github.com/livekit/livekit-wakeword/releases
- LiveKit wake word training-voice terms thread (26 Dec): https://community.livekit.io/t/where-to-get-written-confirmation-on-commercial-use-of-a-livekit-wakeword-model-trained-via-inference-tts/2901
- Porcupine v5.0 web release (30 Dec): https://github.com/Picovoice/porcupine/pull/1708
- Chrome 160 release notes: https://chromestatus.com/release-notes/160
- GForce preset levelling standard: https://www.gforcesoftware.com/blog/the-gforce-preset-browser-a-sound-designers-guide
- vast-websynth levelled presets (11 Dec): https://github.com/status201/vast-websynth/pull/204
- Scaler 3: https://scalermusic.com/products/scaler-3
- Logic Pro Session Players follow chords: https://support.apple.com/guide/logicpro/follow-rhythm-of-chords-and-other-tracks-lgcpca8dca3d/mac
- Hit Arranger chord recognition: https://hit-arranger.com/docs/chord-recognition
- Vochlea Dubler 2 review (MusicRadar): https://www.musicradar.com/reviews/vochlea-dubler-2
