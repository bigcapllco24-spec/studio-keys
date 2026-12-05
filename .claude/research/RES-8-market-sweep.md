# RES-8 · Market and ideas sweep · 5 Dec 2026 (music-researcher)
(Filed by the lead from the researcher's final message; its harness blocked report.md. Structured version: `.claude/work/research/RES-8.json`, 34 sources.)

## Bottom line
- Talking to your DAW is now normal: Logic Pro 13 (Assistant beta, early Nov), FL Studio 2026 (Gopher acts in the project), Suno Studio Chat and the browser DAW Veena (CoProducer) all change a project from plain words. Ableton Live 13 (beta, ships early 2027) has no generative AI. Our edge: singing your parts, taste-aware melodic house/techno, free and private in the browser ("sing it, play it, say it").
- Nothing blocks our open items: Llama 3.3 and gpt-oss-120b survived Cloudflare's 20 Nov removal of 16 models; Haiku 5.5 still $0.10/$0.50 (AI-11). LiveKit WakeWord (Apache-2.0, ~7 MB ONNX) runs a custom wake word in the browser (AI-13). htdemucs_6s web ONNX (124 MB, MIT) exists but phones crash at ~2.5 GB (SE-6). Don't call Chrome's on-device speech `install()` / `processLocally` (Chromium 579050368, 548947318: recognition can return nothing) (AI-10, AI-13).

## What we found (short)
- Veena (veena.studio): free browser AI DAW, layer-by-layer agent, 3 options per part, hum to instrument, beatbox to drums, one-step undo of agent changes (15 Nov), Google sign-in, server-side models. Closest rival.
- Suno: Bridge (13 Nov, Ableton Live 12 parts, Mac/Premier only), Visuals (17 Nov), public-domain holiday remixes (2 Dec). Suno Studio is a browser DAW with Web MIDI, piano roll, audio-to-MIDI, Cmd-K musical typing; Chat edits the session (29 Oct).
- Udio still a walled garden; court ordered log sample to Sony by 18 Dec.
- Stable Audio Nov release: Sampler (e.g. techno risers + 16-step sequencer), Sessions chat producer, DAW plugin beta; licensed data.
- Audio/voice/beatbox to MIDI: Eldoraudio (17 Nov), Slooply (19 Nov), Mirelo plugin (4 Nov), Humline (open source, AGPL, sing to notes + beatbox to drums, 27 Nov), Kodai 2.0.
- Ableton Live 13 (announced 10 Nov): step sequencer lanes, Capture Automation, Drum Synth, ARA 2 + Melodyne, Device Slots in the mixer, Contextual Browsing, stem models download on first use.
- Logic Pro 13 (6 Nov): Assistant beta with Dictate, drum stems into kit pieces, Play Surface (Cmd-K) chord strips + arp + pads.
- FL Studio 2026.2 (~1 Dec): 6-stem separation, PitchHiker, Pressure compressor. Cubase 16: 6-part stems.
- Controllers: Novation Launchkey MK4 / FLkey 2 firmware v2.0 (24 Nov; chord modes into arp, encoder curves, Web MIDI updater); Nektar Impact GX mk3 (17 Nov); Exquis+ MPE; Synido TempoKEY W25.
- Trend: stems 4 → 6 (+ drum kit pieces); every DAW added an on-screen chord + arp keyboard.

## Open items
- AI-10: no market change; avoid `install()`/`processLocally`; use `start(audioTrack)` with the echo-cancelled track.
- AI-11: avoid removed IDs (kimi-k2.6, glm-5.3-flash, nemotron-3-120b-a12b, deepseek-v4-pro-0813, deepseek-v4-flash-0731); treat HTTP 410 / code 5028 as "fall back"; Inkling 2 Small new but paid-only; RES-7 plan stands.
- AI-13: LiveKit WakeWord; train "Hey Keys" (bare "Keys" false-triggers). Training uses LiveKit's cloud TTS once = third-party service, needs owner OK; detection runs offline. openWakeWord pretrained = non-commercial; Porcupine needs a paid key.
- SE-6: htdemucs_6s web ONNX first, download on first use, gate phones; BS-Roformer 6-stem WebGPU (336 MB); vocal-only model for karaoke (check licence); threads need COOP/COEP headers on the Worker (lead change). Next ask: drum kit-piece split.
- UX-16: Ctrl/Cmd+K for the controller drawer (Logic 13, Suno Studio); Device Slots + "+ between devices" for steps 4-5.
- UX-15/UX-22: newer keyboards send relative encoder values (1-3 / 125-127 or around 64): auto-map should add steps, not jump.
- SE-12: nothing new; pair with idea 3.

## Ideas (not on the board)
1. Beatbox the groove · M · great 4/5 · "Keys, drums like this", beatbox 2 bars; hits classed (kick / hat / open hat / clap-snare), quantized with the style's swing, land as a Drums part in the vibe's kit. Reuse UX-10/UX-14 recorder, onsets in audioToNotes, isSpeechy, groove.js kits/swing. Risks: laptop mics blur kick/clap (show hits, allow re-tag). Similar: Veena, Humline.
2. "Keys, keep that": capture knob moves as automation · M-L · great 4/5 · the app remembers the last 16-32 bars of knob/fader moves; "keep that" writes the lane on that part/section. Reuse UX-15 mapping, UX-23 move grouping, the "mix one section" request (build first), AI-1 sections. Risks: no automation model yet. Similar: Live 13 Capture Automation.
3. Real risers, downlifters and impacts · S-M · great 4/5 · `into:'riser'` renders a filtered noise sweep (+ optional tone) over the roll/gap; sub impact on the drop's 1. The sound half of SE-12. Risks: cheesy EDM risers (style-aware), must not push the limiter. Similar: Stable Audio Sampler, Veena SFX.
- Side note: chord + arp mode on the computer keyboard / on-screen piano is the month's clearest trend; fits UX-16's drawer.

## For the devs
- Lead: pitch "sing it, play it, say it"; watch Veena; LiveKit training needs owner OK; COOP/COEP is a Worker change.
- assistant-dev: removed model IDs + 410/5028 fallback; no install()/processLocally; "Hey Keys" in a Worker, paused during takes; answer project questions from projectState ("which instrument is playing the chords").
- studio-ux-dev: relative-encoder detection; Ctrl/Cmd+K drawer; Device Slots for UX-16; keep UX-23's move grouping reusable for idea 2.
- sound-engine-dev: SE-6 htdemucs_6s first, download on first use, phone gate, vocal-only for karaoke; SE-12 build lift from contrast (riser, gap, impact) and stop the limiter levelling the drop to the break.

## Sources (main)
veena.studio · veena.studio/changelog · suno.com/blog/introducing-bridge · suno.com/release-notes · suno.com/blog/studio-chat-assistant · stability.ai/guides/whats-new-in-stable-audio-november-2026-release-notes · github.com/invot/humline · ableton.com/en/blog/live-13-is-coming · ableton.com/en/release-notes/live-13-beta/ · support.apple.com/en-us/109503 · image-line.com/fl-studio/release/2026 · soundonsound.com/news/novation-update-launchkey-mk4-flkey-2 · nektartech.com/article/nektar-introduce-new-impact-gx-mkiii-models · developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/ · platform.claude.com/docs/en/models/haiku-5-5/overview · github.com/livekit/livekit-wakeword · issues.chromium.org/issues/579050368 · issues.chromium.org/issues/548947318 · huggingface.co/sterlbuck/ez-ear-models · github.com/elicwhite/bs-roformer-web · github.com/KTibow/vocal-frontier. Full list in RES-8.json.
