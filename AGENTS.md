# Agent Guidelines — Chemistry Study Guide

Follow these rules for every change in this repository.

## 1. Architecture & Data Organization
- **Pure static web app:** Plain HTML, CSS, and vanilla JavaScript only — no build tools, bundlers, or external frameworks.
- **No JSON config inside JS files:** Keep `audio.js`, `canvas.js`, and `game.js` strictly behavioral. All configuration and curriculum data must live in standalone JSON files:
  - `config.json` — global settings (`teacherName`, `githubUrl`, `backingTrack`, `typewriterMsPerChar`, `boilFps`, `voiceSyllables`).
  - `objectives.json` — lesson objectives, Mr. Dimino's dialogue beats, whiteboard diagram IDs, and worksheet `questionFiles` manifests.
  - `questions/*.json` — **one individual JSON file per question** (do not bundle questions into JS or shared worksheet JSONs).
- **Document every design decision:** Whenever you make a visual, audio, UX, curriculum, or architectural decision, record it in `design.md`.

## 2. Visual Style & Minimal UI
- **Aesthetic:** Stark monochrome white-on-black (`#000000` background, `#ffffff` ink/chalk), hand-drawn and surreal, with frame-by-frame wiggling lines (~7.5 fps SVG displacement + procedural canvas redraw).
- **Keep the UI minimal and uncluttered:**
  - Main screen: whiteboard + Mr. Dimino cutout stick figure, dialogue box below (`←` / `→`), and the bottom objective switcher menu.
  - Top-left corner: music mute button + hand-drawn volume slider only.
  - Top-right corner: tiny GitHub link button only.
  - **Do not add extra HUD bars, settings, or clutter** (no session clock, score HUD, unit badges, step counters, keyboard hint text, wiggle/motion toggles, retry buttons, or `"ADD FILE"` music UI).
- **Never expose design-doc or dev jargon in the UI:** Keep all visible labels in-world. Never show meta text such as `"static surreal study game"`, `"voice synth"`, `"memory-sketch boil"`, `"editable via..."`, `"under 5 min"`, `"Part 1/2/3"`, `"Short Answer:"`, `"Multiple Choice:"`, or `"Bonus Diagram Check:"`.

## 3. Writing Tone & Curriculum
- **Professional, conversational copy:** Write Mr. Dimino's dialogue, whiteboard callouts, worksheet explanations, and code comments in a clear, natural, conversational teaching tone.
- **No catchphrase text:** Do **not** put `"shoop-a-doop"` or cartoonish exclamations into written dialogue or UI text. The `"shoop a doop a doop"` effect belongs strictly in the Web Audio synthesizer.
- **Concise, test-aligned study guide (< 5 minutes):** Follow the class materials (`Electron class ppt.pptx.pdf` U5 SC1–SC10 and `Electrons WS Packet 2425 KEY.pdf`) so every tested concept and common test trap is covered concisely without fluff.
- **Forgiving chemistry grading:** Short-answer grading must normalize whitespace, capitalization, caret superscripts (`3d^8`), and Unicode superscripts (`3d⁸`).

## 4. Audio Guidelines
- **Warm lo-fi cohesion:** Keep the backing track (`music/backing-track-piano.m4a`, processed from `music/musicpiano.mp3`) and all Web Audio UI/voice SFX (`audio.js`) cohesive in a warm, dreamy, slightly detuned lo-fi cassette style (soft low-pass rolloff, gentle tape saturation, subtle wobble).
- **No TTS/speech voices:** Do **not** use macOS `say` or synthesized human speech clips for the backing track or button SFX.
- **Avoid browser audio cache issues:** When replacing an audio asset, use a new filename (or update `config.json` and `index.html` cleanly) and remove the obsolete track file.

## 5. Verification
- After editing any JSON or JS file, validate JSON parsing (`config.json`, `objectives.json`, `questions/*.json`) and run `node --check` on `audio.js`, `canvas.js`, and `game.js`.
- Because the app fetches local JSON files, serve the directory over HTTP (for example, `python3 -m http.server`) when testing in a browser.
