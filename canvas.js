/**
 * Procedural "Sketched From Memory Every Frame" Canvas Stage Renderer
 * Renders:
 *  - Subtle surreal drifting void doodles
 *  - Large black-interior Whiteboard with thick boiling white chalk border
 *  - 12 animated chemistry diagrams (one for each objective in esign.md)
 *  - Mr. Dimino: boiling black-ink stick figure on his iconic surreal white
 *    paper cutout card overlapping the lower-left of the whiteboard!
 */
(function () {
  class StageRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 920;
      this.height = 440;
      this.frame = 0;
      this.wiggleScale = 1.0; // 1.0 = full surreal boil, 0.25 = calm mode
      this.pose = "wave";
      this.diagram = "em_spectrum";
      this.objectiveTitle = "";
      this.customLines = [];
      this.isSpeaking = false;
      this.seed = 1;

      // Ambient surreal background specks/squiggles
      this.doodles = Array.from({ length: 14 }, (_, i) => ({
        x: (i * 173) % 900 + 10,
        y: (i * 97) % 410 + 15,
        kind: i % 4, // 0: eye, 1: spiral, 2: e-, 3: star
        phase: i * 1.1
      }));

      this._resize();
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setScene({ diagram, title, pose, customLines }) {
      if (diagram) this.diagram = diagram;
      if (typeof title === "string") this.objectiveTitle = title;
      if (pose) this.pose = pose;
      this.customLines = customLines || [];
    }

    setPose(pose) {
      if (pose) this.pose = pose;
    }

    setSpeaking(speaking) {
      this.isSpeaking = !!speaking;
    }

    setWiggleScale(scale) {
      this.wiggleScale = scale;
    }

    // Fast deterministic PRNG seeded per boil frame so lines re-sketch every tick
    _rand() {
      this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
      return this.seed / 4294967296;
    }

    _jit(amt = 2.4) {
      return (this._rand() - 0.5) * 2 * amt * this.wiggleScale;
    }

    // Hand-drawn wobbly line subdivided into shaky memory segments
    wLine(x1, y1, x2, y2, jitter = 2.2, passes = 1) {
      const ctx = this.ctx;
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(2, Math.min(18, Math.floor(dist / 22)));
      for (let p = 0; p < passes; p++) {
        ctx.beginPath();
        ctx.moveTo(x1 + this._jit(jitter * 0.6), y1 + this._jit(jitter * 0.6));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const px = x1 + (x2 - x1) * t + this._jit(jitter);
          const py = y1 + (y2 - y1) * t + this._jit(jitter);
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    // Hand-drawn wobbly rectangle (optionally filled)
    wRect(x, y, w, h, { jitter = 2.6, fill = null, stroke = "#fff", lw = 3, passes = 2 } = {}) {
      const ctx = this.ctx;
      if (fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(x + this._jit(jitter), y + this._jit(jitter));
        ctx.lineTo(x + w + this._jit(jitter), y + this._jit(jitter));
        ctx.lineTo(x + w + this._jit(jitter), y + h + this._jit(jitter));
        ctx.lineTo(x + this._jit(jitter), y + h + this._jit(jitter));
        ctx.closePath();
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        this.wLine(x, y, x + w, y, jitter, passes);
        this.wLine(x + w, y, x + w, y + h, jitter, passes);
        this.wLine(x + w, y + h, x, y + h, jitter, passes);
        this.wLine(x, y + h, x, y, jitter, passes);
      }
    }

    // Hand-drawn wobbly circle/ellipse
    wEllipse(cx, cy, rx, ry, { jitter = 2.0, steps = 22, fill = null, stroke = "#fff", lw = 2.5, dashed = false } = {}) {
      const ctx = this.ctx;
      ctx.save();
      if (dashed) ctx.setLineDash([7, 6]);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = cx + Math.cos(a) * rx + this._jit(jitter);
        const py = cy + Math.sin(a) * ry + this._jit(jitter);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Chalk text with tiny surreal hand-written jitter
    wText(text, x, y, { size = 16, color = "#fff", align = "left", weight = "bold", mono = false } = {}) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      const family = mono
        ? '"Courier New", ui-monospace, monospace'
        : '"Chalkboard SE", "Comic Neue", "Marker Felt", "Comic Sans MS", cursive, sans-serif';
      ctx.font = `${weight} ${size}px ${family}`;
      ctx.fillText(text, x + this._jit(0.85), y + this._jit(0.85));
      ctx.restore();
    }

    // Draw an orbital box with 0, 1, or 2 spin arrows
    drawOrbitalBox(x, y, size, electrons, label = "") {
      this.wRect(x, y, size, size, { jitter: 1.5, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
      const ctx = this.ctx;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      if (electrons >= 1) {
        const ax = electrons === 2 ? x + size * 0.34 : x + size * 0.5;
        this.wLine(ax, y + size - 6, ax, y + 6, 1.0, 1);
        this.wLine(ax, y + 6, ax - 4, y + 12, 0.8, 1);
        this.wLine(ax, y + 6, ax + 4, y + 12, 0.8, 1);
      }
      if (electrons >= 2) {
        const ax = x + size * 0.68;
        this.wLine(ax, y + 6, ax, y + size - 6, 1.0, 1);
        this.wLine(ax, y + size - 6, ax - 4, y + size - 12, 0.8, 1);
        this.wLine(ax, y + size - 6, ax + 4, y + size - 12, 0.8, 1);
      }
      if (label) {
        this.wText(label, x + size / 2, y + size + 13, { size: 12, align: "center", mono: true });
      }
    }

    /**
     * Advance one boil frame and repaint the entire surreal classroom
     */
    renderFrame() {
      this.frame++;
      // Fresh deterministic seed per boil frame -> authentic "drawn from memory" wiggle
      this.seed = (this.frame * 7919 + 104729) >>> 0;

      const ctx = this.ctx;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, this.width, this.height);

      this._drawAmbientVoid();
      this._drawWhiteboard();
      this._drawMrDimino();
    }

    _drawAmbientVoid() {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.4;
      const t = this.frame * 0.14;
      for (const d of this.doodles) {
        // Keep away from the whiteboard interior so they only drift in the outer margins
        const x = d.x + Math.sin(t + d.phase) * 7;
        const y = d.y + Math.cos(t * 0.8 + d.phase) * 5;
        if (x > 205 && x < 885 && y > 18 && y < 405) continue;
        if (d.kind === 0) {
          // Tiny surreal floating eye
          this.wEllipse(x, y, 9, 5, { jitter: 0.9, steps: 10, stroke: "rgba(255,255,255,0.18)", lw: 1.3 });
          this.wEllipse(x, y, 2, 2, { jitter: 0.5, steps: 8, fill: "rgba(255,255,255,0.22)", stroke: null });
        } else if (d.kind === 1) {
          // Tiny squiggle star
          this.wLine(x - 6, y, x + 6, y, 1.1);
          this.wLine(x, y - 6, x, y + 6, 1.1);
        } else if (d.kind === 2) {
          this.wText("e⁻", x, y, { size: 12, color: "rgba(255,255,255,0.18)", mono: true });
        } else {
          this.wEllipse(x, y, 6, 6, { jitter: 1.0, steps: 10, stroke: "rgba(255,255,255,0.15)", lw: 1.2, dashed: true });
        }
      }
      ctx.restore();
    }

    _drawWhiteboard() {
      // Positioned like image1.png: prominent framed board on upper-center-right
      const bx = 212;
      const by = 22;
      const bw = 672;
      const bh = 380;

      // Chunky white outer frame (like image1's thick border, made hand-drawn & boiling)
      this.wRect(bx - 10, by - 10, bw + 20, bh + 20, {
        jitter: 3.1,
        fill: "#e9e9e9",
        stroke: "#ffffff",
        lw: 3.5,
        passes: 2
      });
      // Pure black interior writing surface
      this.wRect(bx, by, bw, bh, {
        jitter: 2.3,
        fill: "#000000",
        stroke: "#000000",
        lw: 2,
        passes: 1
      });

      // Chalk tray ledge smudge + header rule
      this.wText(this.objectiveTitle.toUpperCase(), bx + bw / 2 + 12, by + 26, {
        size: 16,
        color: "#ffffff",
        align: "center"
      });
      this.ctx.strokeStyle = "#ffffff";
      this.ctx.lineWidth = 1.8;
      this.wLine(bx + 26, by + 44, bx + bw - 22, by + 44, 1.8, 1);

      // Clip interior & render the active chemistry diagram
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.rect(bx + 6, by + 48, bw - 12, bh - 54);
      this.ctx.clip();

      const area = { x: bx + 38, y: by + 56, w: bw - 56, h: bh - 68 };
      this._drawDiagram(this.diagram, area);
      this.ctx.restore();
    }

    _drawDiagram(name, a) {
      const ctx = this.ctx;
      const t = this.frame * 0.25;

      switch (name) {
        case "em_spectrum": {
          // Continuous wave whose frequency accelerates left -> right (Radio -> Gamma)
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.beginPath();
          const midY = a.y + 108;
          const samples = 130;
          let phase = -t * 1.4;
          for (let i = 0; i <= samples; i++) {
            const u = i / samples;
            const px = a.x + 12 + u * (a.w - 24);
            phase += 0.08 + Math.pow(u, 2.35) * 1.45;
            const amp = 44 - u * 10;
            const py = midY + Math.sin(phase) * amp + this._jit(1.5);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Directional arrows & labels
          const labels = ["RADIO", "MICRO", "IR", "VIS", "UV", "X-RAY", "GAMMA"];
          labels.forEach((lbl, idx) => {
            const lx = a.x + 28 + (idx / (labels.length - 1)) * (a.w - 56);
            this.wText(lbl, lx, a.y + 186, { size: 13, align: "center", mono: true });
            ctx.strokeStyle = "#888";
            ctx.lineWidth = 1.4;
            this.wLine(lx, a.y + 160, lx, a.y + 174, 1.0, 1);
          });

          // Top trends
          this.wText("← LONG λ / LOW ν & E", a.x + 18, a.y + 26, { size: 14 });
          this.wText("SHORT λ / HIGH ν & E →", a.x + a.w - 18, a.y + 26, { size: 14, align: "right" });
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          this.wLine(a.x + 20, a.y + 214, a.x + a.w - 20, a.y + 214, 1.8, 1);
          this.wLine(a.x + a.w - 20, a.y + 214, a.x + a.w - 34, a.y + 206, 1.4, 1);
          this.wLine(a.x + a.w - 20, a.y + 214, a.x + a.w - 34, a.y + 222, 1.4, 1);
          this.wText("INCREASING FREQUENCY & ENERGY", a.x + a.w / 2, a.y + 234, { size: 13, align: "center" });

          // Key Equations boxes
          this.wRect(a.x + 70, a.y + 254, 195, 44, { jitter: 2.0, fill: "#000", stroke: "#fff", lw: 2.2, passes: 1 });
          this.wText("c = λν", a.x + 167, a.y + 276, { size: 22, align: "center", mono: true });

          this.wRect(a.x + a.w - 265, a.y + 254, 195, 44, { jitter: 2.0, fill: "#000", stroke: "#fff", lw: 2.2, passes: 1 });
          this.wText("E = hν", a.x + a.w - 167, a.y + 276, { size: 22, align: "center", mono: true });
          break;
        }

        case "emission_spectra": {
          // Top: Continuous Spectrum (wobbly prism + solid cross-hatched rainbow band)
          this.wText("CONTINUOUS SPECTRUM (ALL WAVELENGTHS BLENDED)", a.x + 20, a.y + 20, { size: 14 });
          // Tiny prism on left
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2.4;
          const px = a.x + 56, py = a.y + 72;
          this.wLine(px, py - 24, px - 24, py + 22, 1.5, 1);
          this.wLine(px - 24, py + 22, px + 24, py + 22, 1.5, 1);
          this.wLine(px + 24, py + 22, px, py - 24, 1.5, 1);
          this.wLine(a.x + 10, py + 4, px - 13, py + 2, 1.3, 1);

          // Continuous hatched bar
          const bx = a.x + 115, bw = a.w - 135;
          this.wRect(bx, a.y + 42, bw, 56, { jitter: 2.0, fill: "#1a1a1a", stroke: "#fff", lw: 2.5, passes: 1 });
          ctx.strokeStyle = "rgba(255,255,255,0.75)";
          ctx.lineWidth = 1.6;
          for (let sx = bx + 8; sx < bx + bw - 6; sx += 9) {
            this.wLine(sx, a.y + 45, sx + 4, a.y + 95, 1.0, 1);
          }
          this.wText("R   O   Y   G   B   I   V  (no gaps)", bx + bw / 2, a.y + 112, { size: 12, align: "center", mono: true });

          // Bottom: Atomic Emission (Bright-Line) Spectrum + Fingerprint doodle
          this.wText("ATOMIC EMISSION (BRIGHT-LINE) = ELEMENT 'FINGERPRINT'", a.x + 20, a.y + 152, { size: 14 });
          this.wRect(bx, a.y + 174, bw, 62, { jitter: 2.0, fill: "#000000", stroke: "#fff", lw: 2.5, passes: 1 });

          // Discrete bright lines pulsing slightly
          const lines = [
            { u: 0.14, lbl: "410nm" },
            { u: 0.28, lbl: "434nm" },
            { u: 0.52, lbl: "486nm" },
            { u: 0.84, lbl: "656nm" }
          ];
          lines.forEach((ln, idx) => {
            const lx = bx + ln.u * bw;
            const pulse = 2.6 + Math.sin(t + idx) * 1.1;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = pulse;
            this.wLine(lx, a.y + 177, lx, a.y + 233, 1.1, 2);
            this.wText(ln.lbl, lx, a.y + 252, { size: 11, align: "center", mono: true });
          });

          // Surreal mini thumbprint icon on the left
          const fx = a.x + 56, fy = a.y + 205;
          for (let r = 8; r <= 24; r += 6) {
            this.wEllipse(fx, fy, r * 0.72, r, { jitter: 1.0, steps: 14, stroke: "#fff", lw: 1.6, dashed: r > 14 });
          }
          this.wText("unique ID", fx, a.y + 250, { size: 11, align: "center" });
          this.wText("Dark gaps = quantized energy levels", a.x + a.w / 2, a.y + 286, { size: 14, align: "center" });
          break;
        }

        case "bohr_jumps": {
          // Concentric quantized Bohr orbits on the left + 3-step cycle on the right
          const cx = a.x + 175;
          const cy = a.y + 158;
          const radii = [42, 82, 122];
          radii.forEach((r, idx) => {
            this.wEllipse(cx, cy, r, r, { jitter: 2.1, steps: 24, stroke: "#fff", lw: 2, dashed: idx > 0 });
            this.wText(`n=${idx + 1}`, cx - r - 18, cy + 4, { size: 13, mono: true });
          });
          // Nucleus
          this.wEllipse(cx, cy, 12, 12, { jitter: 1.2, steps: 12, fill: "#fff", stroke: "#fff", lw: 2 });
          this.wText("+", cx, cy + 1, { size: 14, color: "#000", align: "center" });

          // Animated electron jumping up (absorb) then falling down (emit photon)
          const cycle = this.frame % 16;
          const excited = cycle >= 6 && cycle < 11;
          const emitting = cycle >= 11;
          const er = excited ? radii[2] : radii[0];
          const ea = -Math.PI * 0.22;
          const ex = cx + Math.cos(ea) * er;
          const ey = cy + Math.sin(ea) * er;

          // Electron dot
          this.wEllipse(ex, ey, 8, 8, { jitter: 1.0, steps: 10, fill: "#000", stroke: "#fff", lw: 3 });
          this.wText("e⁻", ex + 16, ey - 10, { size: 13, mono: true });

          // Energy zap arrow in / photon squiggle out
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2.2;
          if (!emitting) {
            this.wLine(cx + 32, cy - 26, cx + 82, cy - 72, 1.8, 1);
            this.wText("ABSORB ⚡", cx + 68, cy - 102, { size: 13, align: "center" });
          } else {
            // Wavy escaping photon!
            ctx.beginPath();
            for (let i = 0; i <= 16; i++) {
              const px = ex + 14 + i * 7;
              const py = ey - 10 + Math.sin(i * 1.1 + t) * 7;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
            this.wText("PHOTON! hν", ex + 74, ey - 28, { size: 14, align: "center" });
          }

          // Right-side summary list
          const rx = a.x + 345;
          this.wText("1. GROUND STATE", rx, a.y + 62, { size: 15 });
          this.wText("   lowest available n", rx, a.y + 84, { size: 13, color: "#ccc" });
          this.wText("2. EXCITATION", rx, a.y + 132, { size: 15 });
          this.wText("   absorbs exact quantum", rx, a.y + 154, { size: 13, color: "#ccc" });
          this.wText("3. EMISSION", rx, a.y + 202, { size: 15 });
          this.wText("   drops down → releases", rx, a.y + 224, { size: 13, color: "#ccc" });
          this.wText("   exact photon color!", rx, a.y + 244, { size: 13, color: "#ccc" });
          break;
        }

        case "orbital_size": {
          // Giant breathing nested spheres 1s < 2s < 3s < 4s
          const cx = a.x + 215;
          const cy = a.y + 156;
          const pulse = Math.sin(t * 0.7) * 4;
          const shells = [
            { r: 28, lbl: "1s" },
            { r: 58, lbl: "2s" },
            { r: 92, lbl: "3s" },
            { r: 126, lbl: "4s" }
          ];
          shells.forEach((s, i) => {
            const rad = s.r + (i === 3 ? pulse : pulse * 0.4);
            this.wEllipse(cx, cy, rad, rad, {
              jitter: 2.3,
              steps: 24,
              stroke: "#fff",
              lw: i === 3 ? 2.8 : 1.9,
              dashed: i % 2 === 1
            });
            this.wText(s.lbl, cx + rad - 14, cy - rad * 0.25, { size: 14, mono: true });
          });
          this.wEllipse(cx, cy, 6, 6, { jitter: 0.8, steps: 8, fill: "#fff", stroke: "#fff", lw: 2 });

          const rx = a.x + 375;
          this.wText("HIGHER n =", rx, a.y + 78, { size: 18 });
          this.wText("FARTHER FROM NUCLEUS", rx, a.y + 108, { size: 15 });
          this.wText("= LARGER ORBITAL!", rx, a.y + 138, { size: 18 });
          this.wRect(rx - 6, a.y + 178, 205, 58, { jitter: 2.1, fill: "#000", stroke: "#fff", lw: 2.2, passes: 1 });
          this.wText("1s < 2s < 3s < 4s", rx + 96, a.y + 207, { size: 18, align: "center", mono: true });
          break;
        }

        case "energy_table": {
          // Chalk-drawn summary table of n, sublevels, n^2, 2n^2
          const cols = [a.x + 12, a.x + 86, a.x + 245, a.x + 390, a.x + 510];
          const headers = ["n", "SUBLEVELS", "ORBITALS (n²)", "MAX e⁻ (2n²)"];
          headers.forEach((h, i) => {
            this.wText(h, cols[i] + 6, a.y + 26, { size: 13, mono: true });
          });
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          this.wLine(a.x + 8, a.y + 42, a.x + a.w - 10, a.y + 42, 1.8, 1);

          const rows = [
            ["n=1", "1s",             "1  (s:1)",         "2"],
            ["n=2", "2s, 2p",         "4  (1+3)",         "8"],
            ["n=3", "3s, 3p, 3d",     "9  (1+3+5)",       "18"],
            ["n=4", "4s, 4p, 4d, 4f", "16 (1+3+5+7)",     "32"]
          ];
          rows.forEach((r, ri) => {
            const ry = a.y + 74 + ri * 42;
            r.forEach((val, ci) => {
              this.wText(val, cols[ci] + 6, ry, { size: 15, mono: true });
            });
            ctx.strokeStyle = "rgba(255,255,255,0.28)";
            ctx.lineWidth = 1.2;
            this.wLine(a.x + 8, ry + 20, a.x + a.w - 10, ry + 20, 1.2, 1);
          });

          // Pauli box callout at bottom
          this.drawOrbitalBox(a.x + 36, a.y + 248, 38, 2);
          this.wText("PAULI RULE: MAX 2 e⁻ PER ORBITAL (OPPOSITE SPINS ↑↓)", a.x + 92, a.y + 267, { size: 13 });
          break;
        }

        case "orbital_shapes": {
          // Left half: Spherical s orbital (1 orientation)
          const sx = a.x + 145, sy = a.y + 138;
          this.wEllipse(sx, sy, 70, 70, { jitter: 2.4, steps: 24, stroke: "#fff", lw: 2.8 });
          this.wEllipse(sx, sy, 70, 22, { jitter: 1.8, steps: 18, stroke: "rgba(255,255,255,0.55)", lw: 1.6, dashed: true });
          this.wEllipse(sx, sy, 22, 70, { jitter: 1.8, steps: 18, stroke: "rgba(255,255,255,0.45)", lw: 1.4, dashed: true });
          this.wText("s ORBITAL", sx, a.y + 236, { size: 18, align: "center" });
          this.wText("SPHERICAL (1 orientation)", sx, a.y + 262, { size: 14, align: "center" });

          // Divider
          ctx.strokeStyle = "rgba(255,255,255,0.4)";
          ctx.lineWidth = 1.6;
          this.wLine(a.x + 285, a.y + 22, a.x + 285, a.y + 285, 2.0, 1);

          // Right half: 3 Dumbbell p orbitals (px, py, pz)
          const pCenters = [
            { x: a.x + 365, y: a.y + 132, ang: 0, lbl: "pₓ" },
            { x: a.x + 465, y: a.y + 132, ang: Math.PI / 2, lbl: "pᵧ" },
            { x: a.x + 560, y: a.y + 132, ang: -Math.PI / 4, lbl: "p_z" }
          ];
          pCenters.forEach((pc, idx) => {
            const wob = Math.sin(t * 0.6 + idx) * 0.12;
            const ang = pc.ang + wob;
            const dx = Math.cos(ang) * 24;
            const dy = Math.sin(ang) * 24;
            ctx.save();
            ctx.translate(pc.x + dx, pc.y + dy);
            ctx.rotate(ang);
            this.wEllipse(0, 0, 22, 13, { jitter: 1.5, steps: 14, stroke: "#fff", lw: 2.3 });
            ctx.restore();

            ctx.save();
            ctx.translate(pc.x - dx, pc.y - dy);
            ctx.rotate(ang);
            this.wEllipse(0, 0, 22, 13, { jitter: 1.5, steps: 14, stroke: "#fff", lw: 2.3 });
            ctx.restore();

            this.wEllipse(pc.x, pc.y, 4, 4, { jitter: 0.6, steps: 8, fill: "#fff", stroke: null });
            this.wText(pc.lbl, pc.x, a.y + 196, { size: 15, align: "center", mono: true });
          });

          this.wText("p ORBITALS", a.x + 460, a.y + 236, { size: 18, align: "center" });
          this.wText("DUMBBELL-SHAPED (3 axes: x, y, z)", a.x + 460, a.y + 262, { size: 14, align: "center" });
          break;
        }

        case "aufbau_full": {
          // Ascending Aufbau order chain + worked examples O, Fe, Xe
          this.wText("AUFBAU ORDER (LOWEST → HIGHEST ENERGY):", a.x + 18, a.y + 24, { size: 14 });
          const chain = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p"];
          const activeIdx = this.frame % chain.length;
          chain.forEach((sub, i) => {
            const col = i % 6;
            const row = Math.floor(i / 6);
            const sx = a.x + 28 + col * 94;
            const sy = a.y + 54 + row * 56;
            const isHi = i === activeIdx;
            this.wRect(sx, sy, 62, 34, {
              jitter: 1.6,
              fill: isHi ? "#ffffff" : "#000000",
              stroke: "#ffffff",
              lw: 2.2,
              passes: 1
            });
            this.wText(sub, sx + 31, sy + 17, {
              size: 16,
              color: isHi ? "#000000" : "#ffffff",
              align: "center",
              mono: true
            });
            if (col < 5 && i < chain.length - 1) {
              this.wText("→", sx + 78, sy + 17, { size: 16, align: "center" });
            }
          });
          this.wText("Note: 4s fills before 3d", a.x + 485, a.y + 128, { size: 12, align: "center" });

          // Examples
          this.wText("O (#8):  1s² 2s² 2p⁴", a.x + 24, a.y + 190, { size: 16, mono: true });
          this.wText("Fe (#26): 1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶", a.x + 24, a.y + 226, { size: 15, mono: true });
          this.wText("Xe (#54): ...4s² 3d¹⁰ 4p⁶ 5s² 4d¹⁰ 5p⁶", a.x + 24, a.y + 262, { size: 15, mono: true });
          break;
        }

        case "noble_gas": {
          // Royal crowned Noble Gas box swallowing the long core chain!
          this.wText("PRECEDING NOBLE GASES (GROUP 18): [He] [Ne] [Ar] [Kr] [Xe]", a.x + a.w / 2, a.y + 26, {
            size: 14,
            align: "center",
            mono: true
          });

          // Tiny hand-drawn crown above [Ar]
          const bx = a.x + 90, by = a.y + 92;
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2.2;
          this.wLine(bx + 22, by - 8, bx + 28, by - 28, 1.3, 1);
          this.wLine(bx + 28, by - 28, bx + 44, by - 14, 1.3, 1);
          this.wLine(bx + 44, by - 14, bx + 56, by - 32, 1.3, 1);
          this.wLine(bx + 56, by - 32, bx + 68, by - 14, 1.3, 1);
          this.wLine(bx + 68, by - 14, bx + 84, by - 28, 1.3, 1);
          this.wLine(bx + 84, by - 28, bx + 90, by - 8, 1.3, 1);
          this.wLine(bx + 22, by - 8, bx + 90, by - 8, 1.3, 1);

          this.wRect(bx, by, 114, 54, { jitter: 2.2, fill: "#ffffff", stroke: "#ffffff", lw: 2.5, passes: 1 });
          this.wText("[Ar]", bx + 57, by + 27, { size: 24, color: "#000000", align: "center", mono: true });
          this.wText("replaces 18 core e⁻!", bx + 57, by + 72, { size: 12, align: "center" });

          this.wText("+   4s² 3d¹⁰ 4p⁵", bx + 132, by + 27, { size: 22, mono: true });
          this.wText("= Bromine (Br, #35)", bx + 150, by + 72, { size: 14 });

          // Sulfur box below
          this.wRect(a.x + 52, a.y + 206, a.w - 104, 68, { jitter: 2.0, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("Sulfur (S, #16):  [Ne] 3s² 3p⁴", a.x + a.w / 2, a.y + 230, { size: 17, align: "center", mono: true });
          this.wText("(since [Ne] = 1s² 2s² 2p⁶ = 10 electrons)", a.x + a.w / 2, a.y + 256, { size: 13, color: "#ccc", align: "center" });
          break;
        }

        case "ions": {
          // Left: Main Group Ions | Right: Transition Metal 4s-FIRST claw!
          this.wText("MAIN GROUP IONS", a.x + 18, a.y + 26, { size: 15 });
          this.wText("Anions (gain e⁻):", a.x + 18, a.y + 56, { size: 13, color: "#ccc" });
          this.wText("O²⁻  (10e⁻) → [Ne]", a.x + 22, a.y + 82, { size: 15, mono: true });
          this.wText("Cl⁻  (18e⁻) → [Ar]", a.x + 22, a.y + 108, { size: 15, mono: true });

          this.wText("Cations (lose e⁻):", a.x + 18, a.y + 152, { size: 13, color: "#ccc" });
          this.wText("Mg²⁺ (10e⁻) → [Ne]", a.x + 22, a.y + 178, { size: 15, mono: true });
          this.wText("Al³⁺ (10e⁻) → [Ne]", a.x + 22, a.y + 204, { size: 15, mono: true });

          ctx.strokeStyle = "rgba(255,255,255,0.45)";
          ctx.lineWidth = 1.6;
          this.wLine(a.x + 252, a.y + 18, a.x + 252, a.y + 286, 1.8, 1);

          // Transition Metals
          const rx = a.x + 272;
          this.wText("TRANSITION METALS (Groups 3–12)", rx, a.y + 26, { size: 15 });
          this.wText("Remove highest s electrons first", rx, a.y + 54, { size: 14 });

          // Neutral Fe with animated X over 4s²
          this.wText("Fe (#26): [Ar]  4s²  3d⁶", rx, a.y + 104, { size: 17, mono: true });
          // Blinking chalk X over 4s²
          if (this.frame % 6 < 4) {
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2.8;
            this.wLine(rx + 148, a.y + 88, rx + 184, a.y + 120, 1.6, 1);
            this.wLine(rx + 184, a.y + 88, rx + 148, a.y + 120, 1.6, 1);
          }
          this.wText("remove 4s first", rx + 166, a.y + 138, { size: 12, align: "center" });

          this.wRect(rx - 4, a.y + 164, 315, 114, { jitter: 2.0, fill: "#000", stroke: "#fff", lw: 2.2, passes: 1 });
          this.wText("Fe²⁺ (lose two 4s):", rx + 12, a.y + 190, { size: 14 });
          this.wText("  [Ar] 3d⁶", rx + 185, a.y + 190, { size: 17, mono: true });
          this.wText("Fe³⁺ (lose 4s² + 1 3d):", rx + 12, a.y + 236, { size: 14 });
          this.wText("  [Ar] 3d⁵", rx + 198, a.y + 236, { size: 17, mono: true });
          break;
        }

        case "orbital_diagrams": {
          // Nitrogen (#7) complete & Phosphorus (#15) abbreviated
          this.wText("HUND'S RULE: 1 ARROW PER BOX (↑) BEFORE PAIRING (↑↓)!", a.x + a.w / 2, a.y + 24, {
            size: 14,
            align: "center"
          });

          // Nitrogen
          this.wText("Nitrogen (N, #7) — Complete:", a.x + 22, a.y + 62, { size: 15 });
          this.drawOrbitalBox(a.x + 36, a.y + 80, 44, 2, "1s");
          this.drawOrbitalBox(a.x + 112, a.y + 80, 44, 2, "2s");
          this.drawOrbitalBox(a.x + 196, a.y + 80, 44, 1, "2p");
          this.drawOrbitalBox(a.x + 246, a.y + 80, 44, 1, "2p");
          this.drawOrbitalBox(a.x + 296, a.y + 80, 44, 1, "2p");
          this.wText("← 3 parallel ↑ (Hund!)", a.x + 362, a.y + 102, { size: 14 });

          // Phosphorus
          this.wText("Phosphorus (P, #15) — Abbreviated:", a.x + 22, a.y + 182, { size: 15 });
          this.wRect(a.x + 36, a.y + 202, 62, 44, { jitter: 1.8, fill: "#fff", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("[Ne]", a.x + 67, a.y + 224, { size: 17, color: "#000", align: "center", mono: true });

          this.drawOrbitalBox(a.x + 122, a.y + 202, 44, 2, "3s");
          this.drawOrbitalBox(a.x + 196, a.y + 202, 44, 1, "3p");
          this.drawOrbitalBox(a.x + 246, a.y + 202, 44, 1, "3p");
          this.drawOrbitalBox(a.x + 296, a.y + 202, 44, 1, "3p");
          this.wText("Pauli: opposite spins ↑↓", a.x + 362, a.y + 224, { size: 14 });
          break;
        }

        case "valence": {
          // Bromine highlight: 4s² + 4p⁵ = 7 (cross out 3d¹⁰!)
          this.wText("VALENCE e⁻ = ELECTRONS IN HIGHEST PRINCIPAL LEVEL (LARGEST n)", a.x + a.w / 2, a.y + 24, {
            size: 13,
            align: "center"
          });

          this.wText("Bromine (Br, #35):", a.x + 24, a.y + 62, { size: 16 });
          this.wText("[Ar]", a.x + 64, a.y + 104, { size: 22, mono: true });
          this.wText("4s²", a.x + 168, a.y + 104, { size: 24, mono: true });
          this.wText("3d¹⁰", a.x + 278, a.y + 104, { size: 22, color: "#777", mono: true });
          this.wText("4p⁵", a.x + 402, a.y + 104, { size: 24, mono: true });

          // Circle 4s² and 4p⁵
          this.wEllipse(a.x + 188, a.y + 102, 34, 22, { jitter: 2.0, steps: 16, stroke: "#fff", lw: 2.4 });
          this.wEllipse(a.x + 422, a.y + 102, 34, 22, { jitter: 2.0, steps: 16, stroke: "#fff", lw: 2.4 });

          // Cross out 3d¹⁰
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2.2;
          this.wLine(a.x + 272, a.y + 90, a.x + 334, a.y + 116, 1.5, 1);
          this.wLine(a.x + 334, a.y + 90, a.x + 272, a.y + 116, 1.5, 1);
          this.wText("ignore inner 3d", a.x + 304, a.y + 134, { size: 12, align: "center" });

          this.wText("4s² + 4p⁵  =  2 + 5  =  7 valence e⁻", a.x + a.w / 2, a.y + 164, { size: 17, align: "center" });

          // Main Group shortcut strip
          this.wRect(a.x + 22, a.y + 190, a.w - 44, 88, { jitter: 2.1, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("MAIN GROUP SHORTCUT:", a.x + a.w / 2, a.y + 212, { size: 14, align: "center" });
          this.wText("G1:1   G2:2   G13:3   G14:4   G15:5   G16:6   G17:7   G18:8*", a.x + a.w / 2, a.y + 240, {
            size: 15,
            align: "center",
            mono: true
          });
          this.wText("*Exception: Helium (He) has 2 valence electrons!", a.x + a.w / 2, a.y + 264, {
            size: 12,
            color: "#ccc",
            align: "center"
          });
          break;
        }

        case "interpret_sulfur": {
          // Worked Sulfur (S, #16) orbital diagram + full stat scorecard
          this.wText("SULFUR (S, #16) — COMPLETE DIAGRAM:", a.x + 18, a.y + 22, { size: 14 });
          // Row 1: 1s, 2s, 2p
          this.drawOrbitalBox(a.x + 22, a.y + 42, 34, 2, "1s");
          this.drawOrbitalBox(a.x + 74, a.y + 42, 34, 2, "2s");
          this.drawOrbitalBox(a.x + 130, a.y + 42, 34, 2, "2p");
          this.drawOrbitalBox(a.x + 168, a.y + 42, 34, 2, "2p");
          this.drawOrbitalBox(a.x + 206, a.y + 42, 34, 2, "2p");

          // Row 1 continued: 3s, 3p
          this.drawOrbitalBox(a.x + 272, a.y + 42, 34, 2, "3s");
          this.drawOrbitalBox(a.x + 328, a.y + 42, 34, 2, "3p");
          this.drawOrbitalBox(a.x + 366, a.y + 42, 34, 1, "3p");
          this.drawOrbitalBox(a.x + 404, a.y + 42, 34, 1, "3p");

          // Highlight the 2 unpaired electrons
          this.wEllipse(a.x + 402, a.y + 59, 44, 25, { jitter: 1.8, steps: 16, stroke: "#fff", lw: 2.2, dashed: true });
          this.wText("2 unpaired", a.x + 514, a.y + 58, { size: 14, align: "center" });

          // Two-column stat grid matching esign.md line 138-145
          const statsL = [
            "• Unpaired e⁻:     2",
            "• Occupied levels: 3 (n=1,2,3)",
            "• Full levels:     2 (n=1,2)",
            "• Valence e⁻:      6 (3s² 3p⁴)"
          ];
          const statsR = [
            "• Occupied sublevels: 5",
            "• Full sublevels:     4 (3p part.)",
            "• Occupied orbitals:  9 (3s+6p)",
            "• Full orbitals:      7 (3s+4p)"
          ];
          statsL.forEach((s, i) => this.wText(s, a.x + 18, a.y + 138 + i * 36, { size: 13, mono: true }));
          statsR.forEach((s, i) => this.wText(s, a.x + 302, a.y + 138 + i * 36, { size: 13, mono: true }));
          break;
        }

        default: {
          // Custom objective fallback using `boardLines` from objectives.json
          const lines = this.customLines.length
            ? this.customLines
            : ["(Add `boardLines` in objectives.json to draw custom notes here.)"];
          lines.forEach((line, idx) => {
            this.wText(line, a.x + 28, a.y + 42 + idx * 36, { size: 17 });
          });
        }
      }
    }

    /**
     * Draws Mr. Dimino — surreal boiling stick figure on his iconic white paper cutout card
     * overlapping the lower-left of the whiteboard (faithful to image1.png!).
     */
    _drawMrDimino() {
      const ctx = this.ctx;
      const t = this.frame * 0.45;
      const cx = 148;
      const cardX = 64;
      const cardY = 166;
      const cardW = 168;
      const cardH = 248;

      // Subtle tilt + jump bounce on celebrate/excited
      const bounceY = (this.pose === "excited" || this.pose === "celebrate")
        ? Math.sin(t * 2.2) * 7
        : this.pose === "spooky"
          ? Math.sin(t * 3.5) * 2
          : Math.sin(t * 0.7) * 2;

      // Iconic white rectangular cutout card (like image1.png, now boiling!)
      this.wRect(cardX, cardY, cardW, cardH, {
        jitter: 2.8,
        fill: "#ffffff",
        stroke: "#d0d0d0",
        lw: 2.5,
        passes: 2
      });

      // Draw Mr. Dimino in bold black ink inside (and sometimes bursting past!) the card
      const headX = cx + (this.pose === "spooky" ? this._jit(3.2) : this._jit(1.2));
      const headY = cardY + 56 + bounceY;
      const neckY = headY + 28;
      const hipY = neckY + 86;

      ctx.strokeStyle = "#000000";
      ctx.fillStyle = "#000000";
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";

      // Head
      this.wEllipse(headX, headY, 27, 27, { jitter: 2.1, steps: 18, fill: "#ffffff", stroke: "#000000", lw: 3.4 });

      // Surreal Face
      const blink = this.frame % 19 === 0;
      if (this.pose === "spooky") {
        // Wide uneven surreal eyes
        this.wEllipse(headX - 9, headY - 4, 6, 6, { jitter: 1.0, steps: 10, stroke: "#000", lw: 2 });
        this.wEllipse(headX + 10, headY - 4, 8, 8, { jitter: 1.0, steps: 10, stroke: "#000", lw: 2 });
        this.wEllipse(headX - 9, headY - 4, 2, 2, { jitter: 0.6, steps: 6, fill: "#000", stroke: null });
        this.wEllipse(headX + 10, headY - 4, 2.5, 2.5, { jitter: 0.6, steps: 6, fill: "#000", stroke: null });
      } else if (blink) {
        this.wLine(headX - 13, headY - 4, headX - 5, headY - 4, 0.8, 1);
        this.wLine(headX + 5, headY - 4, headX + 13, headY - 4, 0.8, 1);
      } else {
        this.wEllipse(headX - 9, headY - 5, 3.2, 3.8, { jitter: 0.7, steps: 8, fill: "#000", stroke: null });
        this.wEllipse(headX + 9, headY - 5, 3.8, 3.2, { jitter: 0.7, steps: 8, fill: "#000", stroke: null });
      }

      // Mouth synced to "shoop a doop" typewriter speaking!
      if (this.isSpeaking && this.frame % 2 === 0) {
        this.wEllipse(headX + 1, headY + 11, 7, 6, { jitter: 1.1, steps: 10, fill: "#000", stroke: "#000", lw: 2 });
      } else if (this.isSpeaking) {
        this.wEllipse(headX + 1, headY + 11, 4, 3, { jitter: 1.0, steps: 8, stroke: "#000", lw: 2.2 });
      } else if (this.pose === "excited" || this.pose === "celebrate") {
        this.wLine(headX - 9, headY + 9, headX, headY + 15, 1.0, 1);
        this.wLine(headX, headY + 15, headX + 10, headY + 8, 1.0, 1);
      } else {
        this.wLine(headX - 8, headY + 10, headX + 8, headY + 9, 1.2, 1);
      }

      // Spine
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 3.4;
      this.wLine(headX, neckY, cx, hipY, 2.0, 1);

      // Legs
      const legKick = this.pose === "celebrate" ? Math.sin(t * 2) * 14 : 0;
      this.wLine(cx, hipY, cx - 44, hipY + 62 - legKick, 2.2, 1);
      this.wLine(cx, hipY, cx + 44, hipY + 62 + legKick, 2.2, 1);

      // Arms per surreal pose!
      const shY = neckY + 14;
      if (this.pose === "point") {
        // Left arm relaxed; RIGHT ARM stretches ridiculously OUTSIDE the white card onto the whiteboard!
        this.wLine(cx, shY, cx - 46, shY + 54, 2.0, 1);
        // Chalk stick / pointing arm crossing into the black board (drawn white outside the card!)
        this.wLine(cx, shY, cardX + cardW, shY - 12, 2.1, 1);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.4;
        this.wLine(cardX + cardW, shY - 12, cardX + cardW + 56, shY - 26 + Math.sin(t) * 6, 2.2, 1);
        // Tiny chalk puff at fingertip
        this.wEllipse(cardX + cardW + 60, shY - 27 + Math.sin(t) * 6, 5, 5, { jitter: 1.2, steps: 8, stroke: "#fff", lw: 1.8 });
      } else if (this.pose === "wave") {
        const wv = Math.sin(t * 2.5) * 18;
        this.wLine(cx, shY, cx - 48, shY + 46, 2.0, 1);
        this.wLine(cx, shY, cx + 38, shY - 22, 2.0, 1);
        this.wLine(cx + 38, shY - 22, cx + 52 + wv, shY - 56, 2.2, 1);
      } else if (this.pose === "excited" || this.pose === "celebrate") {
        const flap = Math.sin(t * 2.5) * 14;
        this.wLine(cx, shY, cx - 54, shY - 38 + flap, 2.4, 1);
        this.wLine(cx, shY, cx + 54, shY - 38 - flap, 2.4, 1);
        // Surreal chalk stars around his head
        this.wText("★", headX - 42, headY - 26, { size: 15, color: "#000" });
        this.wText("✦", headX + 38, headY - 28, { size: 15, color: "#000" });
      } else if (this.pose === "think") {
        this.wLine(cx, shY, cx - 42, shY + 46, 2.0, 1);
        this.wLine(cx, shY, cx + 30, shY + 20, 1.8, 1);
        this.wLine(cx + 30, shY + 20, headX + 12, headY + 22, 1.8, 1);
        this.wText("?", headX + 38, headY - 24 + Math.sin(t) * 4, { size: 22, color: "#000" });
      } else if (this.pose === "spooky") {
        // Wobbly spooky jazz hands
        this.wLine(cx, shY, cx - 52, shY + 10 + Math.sin(t * 3) * 8, 2.8, 1);
        this.wLine(cx, shY, cx + 52, shY + 10 - Math.sin(t * 3) * 8, 2.8, 1);
      } else {
        // Classic idle stick figure (matching image1.png)
        this.wLine(cx, shY, cx - 44, shY + 56, 2.0, 1);
        this.wLine(cx, shY, cx + 44, shY + 56, 2.0, 1);
      }
    }
  }

  window.StageRenderer = StageRenderer;
})();
