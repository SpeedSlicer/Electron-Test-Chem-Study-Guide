(function () {
  class SurrealAudio {
    constructor(syllables = []) {
      this.ctx = null;
      this.noiseBuffer = null;
      this.sfxEnabled = true;
      this.syllableIdx = 0;
      this.syllables = syllables;
    }

    setSyllables(syllables) {
      if (Array.isArray(syllables) && syllables.length > 0) {
        this.syllables = syllables;
      }
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.noiseBuffer = this._createNoiseBuffer(this.ctx);
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    _createNoiseBuffer(ctx) {
      const length = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    /**
     * Synthesizes one surreal "shoop a doop a doop" syllable for Mr. Dimino
     */
    playShoopSyllable(pitchBias = 1.0) {
      this.unlock();
      if (!this.ctx || !this.syllables.length) return;

      const now = this.ctx.currentTime;
      const syl = this.syllables[this.syllableIdx % this.syllables.length];
      this.syllableIdx++;

      // Slight random surreal wobble each syllable
      const wobble = pitchBias * (0.94 + Math.random() * 0.14);
      const dur = syl.dur;

      // 1. Optional "sh" / "d" / "p" consonant puff
      if (syl.noise && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filt = this.ctx.createBiquadFilter();
        filt.type = "bandpass";
        filt.frequency.setValueAtTime(
          syl.noise === "sh" ? 2900 : syl.noise === "d" ? 650 : 1200,
          now
        );
        filt.Q.setValueAtTime(syl.noise === "sh" ? 2.2 : 3.5, now);

        const g = this.ctx.createGain();
        const burstDur = syl.noise === "sh" ? 0.032 : 0.015;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(syl.noise === "sh" ? 0.07 : 0.09, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, now + burstDur);

        src.connect(filt);
        filt.connect(g);
        g.connect(this.ctx.destination);
        src.start(now);
        src.stop(now + burstDur + 0.005);
      }

      // 2. Vowel body: triangle oscillator through sweeping vocal formant bandpass
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(syl.f0 * wobble, now);
      osc.frequency.exponentialRampToValueAtTime(syl.f1 * wobble, now + dur * 0.65);
      osc.frequency.exponentialRampToValueAtTime((syl.f0 * 0.92) * wobble, now + dur);

      // Subtle surreal vibrato
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(22 + Math.random() * 10, now);
      lfoGain.gain.setValueAtTime(8, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const formant = this.ctx.createBiquadFilter();
      formant.type = "bandpass";
      formant.Q.setValueAtTime(4.2, now);
      formant.frequency.setValueAtTime(syl.formant0 * wobble, now);
      formant.frequency.exponentialRampToValueAtTime(syl.formant1 * wobble, now + dur * 0.7);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.ctx.destination);

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + dur + 0.01);
      osc.stop(now + dur + 0.01);
    }

    /**
     * Rubbery surreal spring-pop for general UI & bottom menu buttons
     */
    playButtonClick(variant = 0) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const base = 260 + (variant % 5) * 42 + Math.random() * 25;

      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.95, now + 0.055);
      osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.13);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    /**
     * Surreal bubbly squelch/boing when clicking a multiple-choice worksheet button
     */
    playOptionClick(optionIndex = 0) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const pitches = [210, 265, 330, 415];
      const f = pitches[optionIndex % pitches.length] * (0.96 + Math.random() * 0.08);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = "triangle";
      osc2.type = "sine";

      osc1.frequency.setValueAtTime(f * 0.7, now);
      osc1.frequency.exponentialRampToValueAtTime(f * 1.8, now + 0.07);
      osc1.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.16);

      osc2.frequency.setValueAtTime(f * 1.4, now);
      osc2.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.15);

      const filt = this.ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.setValueAtTime(500, now);
      filt.frequency.exponentialRampToValueAtTime(1600, now + 0.08);
      filt.Q.setValueAtTime(5, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc1.connect(filt);
      osc2.connect(filt);
      filt.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.19);
      osc2.stop(now + 0.19);
    }

    /**
     * Tiny surreal chalk-bubble pop when typing inside a short-answer input
     */
    playKeyScratch() {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      const f = 480 + Math.random() * 260;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.3, now + 0.035);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.04);

      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    /**
     * Surreal descending-then-warbling slide whistle when a timed worksheet appears
     */
    playWorksheetAppear() {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.34);

      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(1200, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(filt);
      filt.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }

    /**
     * Hollow surreal drip-tock for final 10 seconds of a worksheet timer
     */
    playTimerTick(urgent = false) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      const base = urgent ? 740 : 520;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.06);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(urgent ? 0.11 : 0.07, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);

      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    /**
     * Surreal submit celebration (pass) or goofy warbling melt (needs review)
     */
    playSubmit(passed) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      if (passed) {
        // Warbly surreal upward chord arpeggio
        const notes = [261.6, 329.6, 392.0, 523.25, 659.25];
        notes.forEach((freq, i) => {
          const t = now + i * 0.075;
          const osc = this.ctx.createOscillator();
          osc.type = i % 2 === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freq * 0.92, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.06);
          osc.frequency.exponentialRampToValueAtTime(freq, t + 0.22);

          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.13, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.3);
        });
      } else {
        // Surreal rubbery melting wobble (playful, not harsh)
        const notes = [340, 295, 235, 175];
        notes.forEach((freq, i) => {
          const t = now + i * 0.105;
          const osc = this.ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.78, t + 0.13);

          const filt = this.ctx.createBiquadFilter();
          filt.type = "bandpass";
          filt.frequency.setValueAtTime(650 - i * 90, t);
          filt.Q.setValueAtTime(3.2, t);

          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.16, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

          osc.connect(filt);
          filt.connect(g);
          g.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.18);
        });
      }
    }
  }

  window.SurrealAudio = SurrealAudio;
})();
