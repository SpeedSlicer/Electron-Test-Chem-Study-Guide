/**
 * Web Audio synthesizer for Mr. Dimino's voice and lo-fi UI sound effects.
 * All sounds route through a shared warm tape-style bus (gentle saturation +
 * low-pass rolloff) so they blend naturally with the lo-fi piano backing track.
 */
(function () {
  class SurrealAudio {
    constructor(syllables = []) {
      this.ctx = null;
      this.masterBus = null;
      this.masterGain = null;
      this.volume = 1.0;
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

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.92 * this.volume, this.ctx.currentTime, 0.015);
      }
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.noiseBuffer = this._createNoiseBuffer(this.ctx);
          this.masterBus = this._createLofiBus(this.ctx);
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    // Shared warm lo-fi cassette bus: soft analog saturation + warm low-pass rolloff
    _createLofiBus(ctx) {
      const shaper = ctx.createWaveShaper();
      const n = 512;
      const curve = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = Math.tanh(x * 1.45);
      }
      shaper.curve = curve;

      const lpf = ctx.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.value = 2600;
      lpf.Q.value = 0.7;

      const out = ctx.createGain();
      out.gain.value = 0.92 * this.volume;
      this.masterGain = out;

      shaper.connect(lpf);
      lpf.connect(out);
      out.connect(ctx.destination);
      return shaper;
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

    // Synthesizes one "shoop a doop a doop" syllable for Mr. Dimino
    playShoopSyllable(pitchBias = 1.0) {
      this.unlock();
      if (!this.ctx || !this.syllables.length) return;

      const now = this.ctx.currentTime;
      const syl = this.syllables[this.syllableIdx % this.syllables.length];
      this.syllableIdx++;

      const wobble = pitchBias * (0.94 + Math.random() * 0.14);
      const dur = syl.dur;

      if (syl.noise && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filt = this.ctx.createBiquadFilter();
        filt.type = "bandpass";
        filt.frequency.setValueAtTime(
          syl.noise === "sh" ? 2400 : syl.noise === "d" ? 620 : 1100,
          now
        );
        filt.Q.setValueAtTime(syl.noise === "sh" ? 2.2 : 3.4, now);

        const g = this.ctx.createGain();
        const burstDur = syl.noise === "sh" ? 0.032 : 0.015;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(syl.noise === "sh" ? 0.065 : 0.085, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0008, now + burstDur);

        src.connect(filt);
        filt.connect(g);
        g.connect(this.masterBus);
        src.start(now);
        src.stop(now + burstDur + 0.005);
      }

      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(syl.f0 * wobble, now);
      osc.frequency.exponentialRampToValueAtTime(syl.f1 * wobble, now + dur * 0.65);
      osc.frequency.exponentialRampToValueAtTime((syl.f0 * 0.92) * wobble, now + dur);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(20 + Math.random() * 10, now);
      lfoGain.gain.setValueAtTime(7, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const formant = this.ctx.createBiquadFilter();
      formant.type = "bandpass";
      formant.Q.setValueAtTime(4.0, now);
      formant.frequency.setValueAtTime(syl.formant0 * wobble, now);
      formant.frequency.exponentialRampToValueAtTime(syl.formant1 * wobble, now + dur * 0.7);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.masterBus);

      lfo.start(now);
      osc.start(now);
      lfo.stop(now + dur + 0.01);
      osc.stop(now + dur + 0.01);
    }

    // Soft lo-fi formant-filtered pop for buttons and objective tabs
    playButtonClick(variant = 0) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const base = 195 + (variant % 5) * 28 + Math.random() * 16;

      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.55, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.13);

      const formant = this.ctx.createBiquadFilter();
      formant.type = "bandpass";
      formant.frequency.setValueAtTime(480, now);
      formant.frequency.exponentialRampToValueAtTime(920, now + 0.055);
      formant.Q.setValueAtTime(3.2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.17, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.masterBus);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    // Warm wobbly vocal-formant boing when selecting a multiple-choice answer
    playOptionClick(optionIndex = 0) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const pitches = [185, 220, 262, 311];
      const f = pitches[optionIndex % pitches.length] * (0.96 + Math.random() * 0.07);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = "triangle";
      osc2.type = "sine";

      osc1.frequency.setValueAtTime(f * 0.78, now);
      osc1.frequency.exponentialRampToValueAtTime(f * 1.48, now + 0.07);
      osc1.frequency.exponentialRampToValueAtTime(f * 1.05, now + 0.17);

      osc2.frequency.setValueAtTime(f * 1.25, now);
      osc2.frequency.exponentialRampToValueAtTime(f * 0.75, now + 0.16);

      const filt = this.ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.setValueAtTime(430, now);
      filt.frequency.exponentialRampToValueAtTime(1150, now + 0.085);
      filt.Q.setValueAtTime(3.8, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc1.connect(filt);
      osc2.connect(filt);
      filt.connect(gain);
      gain.connect(this.masterBus);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.19);
      osc2.stop(now + 0.19);
    }

    // Soft chalk-like lo-fi tap when typing inside a short-answer input
    playKeyScratch() {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      const f = 310 + Math.random() * 140;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.22, now + 0.032);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);

      osc.connect(g);
      g.connect(this.masterBus);
      osc.start(now);
      osc.stop(now + 0.048);
    }

    // Dreamy lo-fi warped swoop when a worksheet opens
    playWorksheetAppear() {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.36);

      const filt = this.ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.setValueAtTime(750, now);
      filt.Q.setValueAtTime(2.6, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterBus);
      osc.start(now);
      osc.stop(now + 0.4);
    }

    // Muted lo-fi wood-drip tick during the final 10 seconds of a worksheet
    playTimerTick(urgent = false) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      const base = urgent ? 560 : 410;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.58, now + 0.06);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(urgent ? 0.11 : 0.07, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);

      osc.connect(g);
      g.connect(this.masterBus);
      osc.start(now);
      osc.stop(now + 0.085);
    }

    // Warm lo-fi tape arpeggio on pass, or gentle melting slide on review
    playSubmit(passed) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      if (passed) {
        // Warm D-Dorian / major-7th tape chord swell matching the lo-fi piano vibe
        const notes = [293.66, 349.23, 440.0, 523.25, 659.25];
        notes.forEach((freq, i) => {
          const t = now + i * 0.08;
          const osc = this.ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq * 0.94, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + 0.07);
          osc.frequency.exponentialRampToValueAtTime(freq, t + 0.28);

          const filt = this.ctx.createBiquadFilter();
          filt.type = "bandpass";
          filt.frequency.setValueAtTime(freq * 1.7, t);
          filt.Q.setValueAtTime(2.2, t);

          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.16, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

          osc.connect(filt);
          filt.connect(g);
          g.connect(this.masterBus);
          osc.start(t);
          osc.stop(t + 0.36);
        });
      } else {
        const notes = [310, 270, 220, 165];
        notes.forEach((freq, i) => {
          const t = now + i * 0.11;
          const osc = this.ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.78, t + 0.14);

          const filt = this.ctx.createBiquadFilter();
          filt.type = "bandpass";
          filt.frequency.setValueAtTime(560 - i * 75, t);
          filt.Q.setValueAtTime(3.0, t);

          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.17, t + 0.018);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

          osc.connect(filt);
          filt.connect(g);
          g.connect(this.masterBus);
          osc.start(t);
          osc.stop(t + 0.2);
        });
      }
    }
  }

  window.SurrealAudio = SurrealAudio;
})();
