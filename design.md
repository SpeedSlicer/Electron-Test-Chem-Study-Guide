# Design Document — Mr. Dimino's Surreal Chemistry Study Game

This document records every design, aesthetic, audio, pedagogical, and technical decision made while turning [`esign.md`](./esign.md) into a standalone static HTML chemistry study game.

---

## 1. Source Requirements & Mockup Translation

The game is built directly from `esign.md` and its three embedded reference mockups:

| Reference | What We Observed | Design Decision |
| --- | --- | --- |
| **Mockup 1 (`image1`)** | Dark background; large centered-right whiteboard with chunky light border; stick figure on a stark white rectangular cutout overlapping the board's lower-left corner; dialogue box underneath with speaker title **"Mr. Dimino"** and typewriter text (`shoopdoopshood op...`). | Preserved the exact spatial composition and character name (**Mr. Dimino**). Kept Mr. Dimino's iconic **white cutout rectangle** as an intentional surreal collage motif (a boiling black-ink stick figure on a wobbly white paper scrap whose arms occasionally poke outside the paper edges when he gets excited). |
| **Mockup 2 (`image2`)** | Modal worksheet overlaid on dark screen containing both **Short Answer** (stark white input bar) and **Multiple Choice** (square white checkboxes), plus a protruding bottom dialogue/action strip. | Built the worksheet overlay to match this silhouette: stacked short-answer + multiple-choice questions, sketchy square checkboxes, stark inverted white input bars, a live hand-drawn countdown timer, and a bottom commentary + **CHECK ANSWERS** bar. |
| **Mockup 3 (`image3`)** | Thick hand-drawn marker UI kit (scribbled filled buttons, wobbly checkmarks, rough modal window frames, dashed circles, sketchy toggles). | Inverted the palette from black-on-white to **white-on-black** (`#000000` background, `#ffffff` ink/chalk, `#111111` dark panels) per `esign.md`, and amplified the hand-drawn imperfection using animated frame-by-frame **squigglevision boil**. |
| **Text Requirements** | Surreal hand-drawn aesthetic; every line wiggles as if sketched from memory every frame; `"shoop a doop a doop"` sound while typing; user will add their own backing track; timed worksheets appearing periodically with surreal click/submit noises; **under 5 minutes** total runtime; **bottom menu** to jump between objectives; **easy to edit/add questions**; covers all 12 chemistry objectives + `Ni²⁺` practice check. | Designed a zero-build static web app (`index.html`, `styles.css`, `content.js`, `audio.js`, `canvas.js`, `game.js`) that works directly via `file://` or any static host, with all curriculum data isolated in `content.js`. |

---

## 2. Visual & Aesthetic Decisions

### 2.1 Monochrome Inverted Zine / Chalk-Void Palette
- **Decision:** Use strict stark monochrome — pure black (`#000000`) void background, `#080808` surface cards, crisp white (`#ffffff`) hand-drawn strokes and text, mid-gray (`#888888`) secondary chalk hatching, and inverted white-fill / black-text active states.
- **Rationale:** Directly implements *"It is black on white, with black being the background color instead"* while creating a striking, dreamlike, lo-fi indie aesthetic reminiscent of *Baba Is You*, *Hylics* zine panels, and late-night whiteboard fever dreams. Even Objective 2's atomic emission spectrum stays monochrome by contrasting a continuous cross-hatched band against sharp isolated bright-line spikes labeled by spectral wavelength/color (`R`, `G`, `B`, `V`).

### 2.2 Dual-Layer Frame-by-Frame "Sketched From Memory" Boil
- **Decision:** Combine two synchronized ~7.5 fps (`133ms` tick) animation-boil techniques:
  1. **Procedural Canvas Redraw (`canvas.js`):** Every stroke on the whiteboard, Mr. Dimino's stick limbs, his paper cutout border, and floating background doodles is subdivided into jittered segments redrawn from fresh deterministic-per-frame noise every tick (`~7.5 fps`). Straight lines become nervously hand-sketched double-pass chalk lines; circles become breathing wobbly loops.
  2. **SVG Squigglevision Filters (`index.html` + `styles.css`):** Four discrete SVG `<feTurbulence>` + `<feDisplacementMap>` filters (`#boil-0` through `#boil-3` for heavy border/UI boil, plus `#boil-soft-0..3` for lighter text/input boil) cycle on the same `133ms` clock.
- **Rationale:** Pure CSS jitter looks robotic; pure 60fps noise looks like TV static. Stepping at ~7.5 fps reproduces authentic traditional cel animation boil ("sketched from memory every frame"). Using a gentler displacement scale on text containers guarantees chemistry formulas (`[Ar] 4s² 3d⁶`, `n²`, `2n²`) stay crisp and readable.
- **Accessibility / Settings Removal (Simplification Pass):** Removed the top HUD bar, session clock, score counter, sound toggle, motion/wiggle toggle, step counters, keyboard hint text, retry buttons, and question prefixes like `Short Answer:`, `Multiple Choice:`, and `Practice Check (Part 1–3)` per user feedback to keep the UI stark, uncluttered, and faithful to `image1.png` and `image2.png`. The screen now contains only the whiteboard + Mr. Dimino, the dialogue box below, the 12-objective bottom switcher, and timed worksheets when triggered.

### 2.3 Typography
- **Decision:** Use a zero-network-dependency hand-lettered font stack (`"Chalkboard SE", "Comic Neue", "Marker Felt", "Comic Sans MS", cursive, sans-serif`) paired with crisp monospace fallback (`"Courier New", ui-monospace, monospace`) for exact electron configurations and orbital box diagrams.
- **Rationale:** Works 100% offline via `file://` without waiting on Google Fonts or failing without internet. Slightly irregular letter-spacing and subtle baseline wobble enhance the "less professional, more surreal" tone while keeping superscripts (`4s² 3d⁸`) and spin arrows (`[↑↓][↑ ][↑ ]`) unambiguous.

### 2.4 Mr. Dimino Character Direction
- **Decision:** Give Mr. Dimino 7 expressive procedural poses driven by each dialogue beat:
  - `idle` — swaying slightly, blinking uneven eyes, holding chalk.
  - `point` — right arm stretches impossibly long (breaking out of his white cutout card!) to point directly at the whiteboard.
  - `excited` — arms flung overhead, head vibrating with floating chalk sparks.
  - `think` — tilted head, hand on chin, tiny wobbling question marks orbiting his scalp.
  - `wave` — frantic multi-jointed rubber-hose greeting.
  - `spooky` — leaning forward with spiral eyes and trembling limbs when dropping mind-bending quantum facts or summoning a timed worksheet.
  - `celebrate` — hopping off the bottom of his cutout with starry chalk confetti on worksheet completion.
- **Rationale:** Keeps the player visually engaged across all 12 chemistry objectives without needing external sprite sheets.

---

## 3. Surreal Audio Architecture (`audio.js`)

### 3.1 The `"shoop a doop a doop"` Typewriter Voice
- **Decision:** Synthesize Mr. Dimino's voice live via the Web Audio API using a looping phonetic syllable pattern: `["shoop", "a", "doop", "a", "doop", "shood", "op", "doosh"]`.
- **How each syllable is synthesized:**
  - **Fricative/Plosive onset:** Short filtered white-noise burst for `"sh"` / `"d"` / `"p"` consonants.
  - **Formant-swept vowel body:** A triangle/sawtooth oscillator routed through a resonant bandpass filter whose pitch and cutoff sweep rapidly upward then dip (`"shoo-oop"` / `"doo-oop"`), giving an unmistakable vocal, bubbly, surreal mouth-sound cadence rather than harsh 8-bit beeps.
  - **Throttle:** Fires roughly every 3–4 visible characters (skipping spaces/punctuation) so fast typing sounds rhythmic and musical rather than overwhelming.

### 3.2 Surreal Interactive Sound Effects
Every click and worksheet event triggers a distinct procedural Web Audio sound:
- **Button Click (`playButtonClick`):** Elastic pitch-bent sine + woodblock pop (rubbery spring sound).
- **Multiple-Choice Select (`playOptionClick`):** Bubbly dual-oscillator squelch/boing that varies slightly in pitch per option index (`A`, `B`, `C`, `D`).
- **Short-Answer Keystroke (`playKeyScratch`):** Soft micro-chalk scratch / tiny blip on typing.
- **Worksheet Summon (`playWorksheetAppear`):** Surreal descending-then-warbling slide whistle + paper ruffle noise.
- **Timer Low Warning (`playTimerTick`):** Hollow surreal water-drip / grandfather-clock tick during the final 10 seconds.
- **Submit Button (`playSubmit`):**
  - *Initial press:* Dramatic detuned rubbery chord swell.
  - *High score (≥ 75%):* Joyful warbly surreal arpeggio ("shoop-a-doop-ding!").
  - *Needs review (< 75%):* Goofy melting pitch-drop trombone wobble (encouraging, never harsh).

### 3.3 Backing Track & Cohesive Lo-Fi Audio Tone
- **Decision:** Processed the user's `music/musicpiano.mp3` into a seamless 52.6-second stereo lo-fi tape loop at `music/backing-track-piano.m4a` (`0.965x` gentle slow-down, organic cassette wow & flutter pitch wobble, 2-pole ~3.1 kHz warm low-pass rolloff, soft analog `tanh` tape saturation, subtle cross-stereo ghost echo, and a 1.6s equal-power loop wrap), deleted the old `backing-track.m4a`, and routed all Web Audio SFX in `audio.js` through a matching warm lo-fi cassette bus (`WaveShaperNode` + 2.6 kHz low-pass + vocal-formant filters).
- **Rationale:** Gives the user's piano track the exact warm, dreamy, slightly detuned surreal mood of the original backing track without using speech voices, while using a fresh filename (`backing-track-piano.m4a`) so browsers never serve a stale cached audio file.

---

## 4. Pedagogical Design & Under-5-Minute Pacing Budget

### 4.1 Concise Curriculum Alignment (`esign.md` + Class PPT + WS Packet KEY)
After auditing `Electron class ppt.pptx.pdf` (`U5 SC1–SC10`) and `Electrons WS Packet 2425 KEY.pdf`, the guide was streamlined from 12 objectives into **9 concise, non-redundant objectives** that follow the exact flow of the class slides while adding every missing test item:

1. **Light, Waves & EM Spectrum (`SC1–SC2`)** — Rutherford limitation / Flame Test; wave anatomy (wavelength $\lambda$, frequency $\nu$ in $s^{-1}$, amplitude); three characteristics of light (wave, EMR with electric + magnetic fields all moving at the **same speed $c = 3.00 \times 10^8\text{ m/s}$**, dual wave/photon quantized nature); $c = \lambda\nu$ (inverse), $E = h\nu$ (direct, $h = 6.63 \times 10^{-34}\text{ J}\cdot\text{s}$); EM spectrum including Radar & Visible ROYGBIV.
2. **Atomic Emission Spectra & Bohr Model (`SC3`)** — Continuous vs. bright-line spectrum ("fingerprint"); **lines converge at higher energy**; absorption moves $e^-$ farther from nucleus (higher potential energy), emission releases exact gap as **light**; Lyman (UV) / Balmer (Hydrogen's 4 visible lines: 410, 434, 486, 656 nm) / Paschen (IR); **Bohr limitation: predicts Hydrogen ($1\,e^-$) only**.
3. **Modern Atom, Orbitals & 4 Descriptors (`SC4`)** — Schrödinger probability/wave model; **orbital = 3D region with 90% probability of finding an electron (max $2\,e^-$, opposite spins)**; 4 quantum descriptors ($n$ distance/size $1s < 2s < 3s$, sublevel $s/p/d/f$ shape, magnetic orientation $1/3/5/7$, spin $+1/2$ or $-1/2$); $s$ spherical vs. $p$ dumbbell ($p_x, p_y, p_z$); $n$, $n^2$, $2n^2$ table ($2, 8, 18, 32$).
4. **Full Electron Configurations #1–54 (`SC5–SC6`)** — Subatomic roles (proton = identity, neutron = mass, electron = reactivity); Aufbau order + Periodic Table $s/p/d/f$ blocks; full configs (`O`, `Fe`, `Ni`, `Xe`); **identifying an element from its configuration** by summing superscripts.
5. **Abbreviated (Noble Gas) Configurations (`SC7`)** — Preceding Group 18 noble gas in brackets (`[He], [Ne], [Ar], [Kr], [Xe]`), including writing a noble gas like `Ne` as `[He] 2s² 2p⁶`; identifying elements from shorthand.
6. **Orbital Diagrams (`SC8`)** — Displays all 4 descriptors; Aufbau + Pauli + Hund's Rule; complete (`N`) and abbreviated (`P`, `Ti`) diagrams.
7. **Interpreting Orbital Diagrams (`WS#3 Q6` + `esign #12`)** — Complete Phosphorus (`#15`: 3 unpaired, 4 occupied orbitals in $n=3$, 2 dumbbell/$p$ sublevels, 4 full sublevels, 6 full orbitals, 2 full levels, 5 valence) and Sulfur (`#16`) breakdowns.
8. **Valence Electrons (`SC9`)** — Outermost principal energy level (largest $n$); `N`, `Fe`, `Br` (ignoring inner $3d$); periodic table pattern (Groups 1–2, 13–18 → 1–8, `He = 2`, **transition metals = 2**).
9. **Ion Electron Configurations (`SC10`)** — Ion = unequal protons and electrons; write neutral first, add for anions, subtract from **outermost energy level** for cations (`O²⁻`, `N³⁻`, `Na⁺`, `Mg²⁺`, `Al³⁺`, `P³⁻`, `Cl⁻`); transition metal cations always remove highest $s$ before $d$ (`Ti²⁺`, `Fe²⁺`, `Fe³⁺`, `Zn²⁺`, `Ni²⁺`).

### 4.2 Time Budget (Target: 3.5 – 4.5 Minutes Total)
- **9 concise objectives** (2 short beats each = 18 dialogue lines, ~1.5–2 minutes of reading)
- **4 timed worksheets** (`15` individual question JSONs total: `50s` + `50s` + `50s` + `60s`, ~2 minutes active recall)
- **Total full run:** ~3.5–4.5 minutes — comfortably under 5 minutes while covering 100% of the tested curriculum.

### 4.3 Forgiving Chemistry Short-Answer Grading
- **Decision:** Normalize short-answer inputs before checking against accepted variants:
  - Trim spaces, lowercase, normalize superscripts (`²` → `2`, `^2` → `2`, `⁻` → `-`, `⁺` → `+`), collapse internal whitespace around subshells (`[Ar] 3d8` == `[Ar]3d^8` == `[ar]3d8`), and accept common synonyms (`2` or `two`, `dumbbell` or `dumb-bell`, `radio` or `radio waves`).
- **Rationale:** Students studying chemistry shouldn't lose points because they typed `1s^2 2s^2 2p^4` instead of `1s2 2s2 2p4`, or forgot a space after `[Ar]`. Every short-answer question in `content.js` takes an `accepted: [...]` array so teachers/students can add more accepted strings effortlessly.

---

## 5. UX & Navigation Decisions

### 5.1 Bottom Objective Switcher Menu
- **Decision:** Pin a compact, scrollable hand-drawn bottom navigation dock displaying all **12 Objectives** grouped into 3 labeled units (Light, Atom, Configs) plus the **4 Worksheet pills** (`W1`–`W4`).
- **States:**
  - Unvisited: thin wiggly white outline on black.
  - Current: inverted solid white fill with black text + bold wobble.
  - Completed: displays a hand-drawn checkmark (`✓`) so the learner tracks mastery at a glance.
- **Behavior:** Clicking any objective immediately jumps Mr. Dimino and the whiteboard to that objective (resetting its beat to 0); clicking any worksheet pill opens that worksheet directly for instant quiz drilling!

### 5.2 Worksheet Timer Behavior
- **Decision:** Each worksheet features a ticking hand-drawn countdown bar & digital readout (`45s`–`60s`).
  - When time runs out, the game plays a surreal chime and automatically grades whatever the player filled in (just like clicking **CHECK ANSWERS**), rather than wiping their work or forcing a frustrating restart.
  - After checking answers, every question reveals clear `✓ CORRECT` or `✗ NOT QUITE` markers with Mr. Dimino's concise explanation, and the submit button flips into **`CONTINUE LESSON →`** (plus a **`RETRY WORKSHEET`** option for instant practice!).

### 5.3 Keyboard & Mouse Ergonomics
- Click dialogue box or press `Space` / `Enter` / `→` to skip typewriter or advance to the next beat.
- Press `←` to revisit the previous beat in the current objective.
- Inside a worksheet, standard typing works naturally inside short-answer inputs (keyboard shortcuts ignore input focus so typing spaces never accidentally closes the quiz).

---

## 6. Architecture & Maintainability ("Easy to Add / Edit Questions")

### 6.1 File Structure
```text
Chemistry Study Guide/
├── index.html       # Static entry page, SVG displacement filters & layout
├── styles.css       # Monochrome hand-drawn styles & line-boil hooks
├── config.json      # Global settings (teacher name, typing speed, boil FPS, voice syllables)
├── objectives.json  # All 12 objectives, Mr. Dimino's dialogue & worksheet manifests
├── questions/       # One standalone JSON file per question (q01..q13)
│   ├── q01-em-highest-energy.json
│   ├── q02-wavelength-frequency.json
│   ├── q03-photon-emission.json
│   ├── q04-max-electrons-n3.json
│   ├── q05-p-orbital-shape.json
│   ├── q06-3s-vs-1s-size.json
│   ├── q07-oxygen-full-config.json
│   ├── q08-fe2-ion-config.json
│   ├── q09-aufbau-after-3p.json
│   ├── q10-ni2-abbreviated-config.json
│   ├── q11-nickel-valence-electrons.json
│   ├── q12-ni2-unpaired-electrons.json
│   └── q13-bromine-valence-electrons.json
├── audio.js         # Web Audio API voice & surreal SFX synthesizer
├── canvas.js        # Procedural hand-drawn whiteboard, Mr. Dimino & 12 diagrams
├── game.js          # Game controller, typewriter, JSON loader & grader
├── design.md        # This design decision log
└── esign.md         # Original specification and chemistry notes
```

### 6.2 Pure JSON Configuration (`config.json`, `objectives.json`, `questions/*.json`)
- **Decision:** Removed `content.js` completely and moved all configuration and content into pure JSON files: `config.json` (game settings + voice syllable table), `objectives.json` (all 12 lesson objectives and worksheet manifests), and `questions/*.json` (one file per individual question).
- **Rationale:** Keeps all JavaScript files strictly behavioral (`audio.js`, `canvas.js`, `game.js`) while every piece of data—settings, voice tuning, lessons, and individual questions—is editable as clean JSON.
- **Static Serving Note:** Because browsers restrict `fetch()` on `file://` URLs, serve the folder with any static server (such as `python3 -m http.server`, Live Server, GitHub Pages, or Netlify).

### 6.3 How to Edit or Add Content
1. **Add a Multiple-Choice Question:** Create a new JSON file in `questions/` (e.g. `questions/q14-example.json`) and add its path to a worksheet's `questionFiles` array in `objectives.json`:
   ```json
   {
     "type": "mc",
     "prompt": "Which wave has the highest energy?",
     "options": ["Radio waves", "Visible light", "Ultraviolet", "Gamma rays"],
     "answerIndex": 3,
     "explanation": "Gamma rays have the shortest wavelength and highest frequency and energy."
   }
   ```
2. **Add a Short-Answer Question:** Create a new JSON file in `questions/`:
   ```json
   {
     "type": "short",
     "prompt": "Write the abbreviated electron configuration for Sulfur (S, #16).",
     "placeholder": "e.g. [Ne] 3s2 3p4",
     "accepted": ["[Ne] 3s2 3p4", "[Ne]3s23p4"],
     "displayAnswer": "[Ne] 3s² 3p⁴",
     "explanation": "Neon covers 1s² 2s² 2p⁶ (10 electrons), leaving 3s² 3p⁴."
   }
   ```
3. **Add or Edit an Objective:** Append or update an entry in `objectives.json` with `id`, `shortLabel`, `title`, `diagram`, and `beats`.
4. **Adjust Settings or Voice Synth:** Edit `config.json`.

### 6.4 Tone & Dialogue Refinement
- **Decision:** Removed spoken catchphrases (`"Shoop-a-doop!"`, `"Welcome to the void!"`, `"TRAP ALERT!"`, etc.) from Mr. Dimino's text dialogue and whiteboard notes, keeping the `"shoop a doop a doop"` sound strictly in the Web Audio synthesizer while making all written dialogue, explanations, and code comments clear, conversational, and professional.

---

## 7. Implementation Refinements & Verification Notes

- **Syntax & Schema Verification:** Verified all 4 scripts (`content.js`, `audio.js`, `canvas.js`, `game.js`) with `node --check`, and ran an automated VM dry-run across all 12 objectives, 4 timed worksheets (13 questions), and 182 rendered canvas frames (`13 diagram modes × 7 Mr. Dimino poses × speaking/idle`) with zero runtime errors.
- **Coordinate Margin Audit:** Adjusted horizontal text alignment in Objectives 5 (Pauli rule callout), 11 (Bromine valence highlight), and 12 (Sulfur orbital scorecard) so every diagram stays comfortably inside the `616 × 312` clipped chalk region with an 18px safety gap from Mr. Dimino's overlapping cutout card.
- **Chemistry Notation Normalization Verification:** Unit-tested 9 edge-case student inputs including caret superscripts (`[Ar] 3d^8`, `1s^2 2s^2 2p^4`), Unicode superscripts (`[ar]3d⁸`, `[Ar] 3d⁶`, `18 e⁻`), whitespace variations, and word numbers (`two`).
- **In-World UI Copy Pass:** Stripped all meta/design-document phrasing (such as `"STATIC SURREAL CHEMISTRY STUDY GAME • UNDER 5 MIN"`, `"voice synth"`, `"7.5 fps memory-sketch boil"`, `"editable via content.js"`, `"SURREAL POP WORKSHEET"`, and `"squigglevision boil"` tooltips) from the visible UI so every on-screen label stays strictly inside Mr. Dimino's classroom world.
- **Top-Left Audio Controls & Top-Right GitHub Button:** Added a compact 30×30px wiggling music mute button (`#btn-music-mute`) and hand-drawn volume slider (`#volume-slider`, modeled after `image3.png`) pinned to the top-left corner, balancing the 30×30px GitHub icon link (`#github-link`, driven by `githubUrl` in `config.json`) on the top-right.
- **Browser Check Note:** Chrome remote debugging was unavailable during automated QA, so interactive visual/audio testing should be checked by opening `index.html` directly in your browser.
