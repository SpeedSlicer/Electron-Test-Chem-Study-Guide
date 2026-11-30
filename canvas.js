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
          // Wave anatomy + accelerating EM spectrum (Radio -> Gamma) + constants
          this.wText("λ = crest-to-crest   |   ν = cycles/s (s⁻¹)   |   amplitude = 0 to crest", a.x + a.w / 2, a.y + 18, {
            size: 12,
            color: "#d0d0d0",
            align: "center",
            mono: true
          });

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          const midY = a.y + 92;
          const samples = 130;
          let phase = -t * 1.4;
          for (let i = 0; i <= samples; i++) {
            const u = i / samples;
            const px = a.x + 12 + u * (a.w - 24);
            phase += 0.08 + Math.pow(u, 2.35) * 1.45;
            const amp = 36 - u * 8;
            const py = midY + Math.sin(phase) * amp + this._jit(1.4);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Spectrum bands (matching WS#1 Q5 including Radar + ROYGBIV)
          const labels = ["RADIO", "RADAR", "MICRO", "IR", "ROYGBIV", "UV", "X-RAY", "GAMMA"];
          labels.forEach((lbl, idx) => {
            const lx = a.x + 28 + (idx / (labels.length - 1)) * (a.w - 56);
            this.wText(lbl, lx, a.y + 158, { size: 11.5, align: "center", mono: true });
            ctx.strokeStyle = "#888";
            ctx.lineWidth = 1.3;
            this.wLine(lx, a.y + 136, lx, a.y + 148, 0.9, 1);
          });

          // Direction line
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1.8;
          this.wLine(a.x + 20, a.y + 182, a.x + a.w - 20, a.y + 182, 1.5, 1);
          this.wLine(a.x + a.w - 20, a.y + 182, a.x + a.w - 32, a.y + 175, 1.2, 1);
          this.wLine(a.x + a.w - 20, a.y + 182, a.x + a.w - 32, a.y + 189, 1.2, 1);
          this.wText("Long λ / Low E, ν  ─────────→  Short λ / High E, ν   (ALL move at speed c!)", a.x + a.w / 2, a.y + 202, {
            size: 12,
            align: "center"
          });

          // Key Equations & Constants boxes
          this.wRect(a.x + 18, a.y + 224, 280, 68, { jitter: 1.9, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("c = λν  (inverse)", a.x + 158, a.y + 246, { size: 17, align: "center", mono: true });
          this.wText("c = 3.00 × 10⁸ m/s (E + M fields)", a.x + 158, a.y + 272, { size: 11.5, color: "#ccc", align: "center", mono: true });

          this.wRect(a.x + a.w - 298, a.y + 224, 280, 68, { jitter: 1.9, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("E = hν  (direct)", a.x + a.w - 158, a.y + 246, { size: 17, align: "center", mono: true });
          this.wText("h = 6.63 × 10⁻³⁴ J·s  (photons)", a.x + a.w - 158, a.y + 272, { size: 11.5, color: "#ccc", align: "center", mono: true });
          break;
        }

        case "bohr_jumps": {
          // Left: Converging energy level ladder (n=1..6) matching WS#1 Q13 & Slide 23
          this.wText("CONVERGING ENERGY LEVELS (H)", a.x + 148, a.y + 18, { size: 13, align: "center" });
          const lx1 = a.x + 28, lx2 = a.x + 270;
          const levelY = [
            { n: "n=6", y: a.y + 42 },
            { n: "n=5", y: a.y + 56 },
            { n: "n=4", y: a.y + 74 },
            { n: "n=3", y: a.y + 102 },
            { n: "n=2", y: a.y + 148 },
            { n: "n=1", y: a.y + 248 }
          ];
          levelY.forEach((lv) => {
            ctx.strokeStyle = "rgba(255,255,255,0.75)";
            ctx.lineWidth = 1.6;
            this.wLine(lx1, lv.y, lx2, lv.y, 1.2, 1);
            this.wText(lv.n, lx1 - 4, lv.y, { size: 11, align: "right", mono: true });
          });

          // Upward absorption arrow (left) & downward emission arrows (Lyman, Balmer, Paschen)
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          // Absorb up
          this.wLine(lx1 + 26, a.y + 248, lx1 + 26, a.y + 74, 1.3, 1);
          this.wText("▲", lx1 + 26, a.y + 74, { size: 10, align: "center" });
          this.wText("absorb", lx1 + 28, a.y + 268, { size: 11, align: "center" });

          // Lyman drop (to n=1, UV, highest E)
          this.wLine(lx1 + 98, a.y + 56, lx1 + 98, a.y + 248, 1.3, 1);
          this.wText("▼", lx1 + 98, a.y + 246, { size: 10, align: "center" });
          this.wText("UV", lx1 + 98, a.y + 268, { size: 11, align: "center", mono: true });

          // Balmer drop (to n=2, Visible)
          this.wLine(lx1 + 166, a.y + 56, lx1 + 166, a.y + 148, 1.3, 1);
          this.wText("▼", lx1 + 166, a.y + 146, { size: 10, align: "center" });
          this.wText("VIS", lx1 + 166, a.y + 164, { size: 11, align: "center", mono: true });

          // Paschen drop (to n=3, IR, lowest E)
          this.wLine(lx1 + 228, a.y + 56, lx1 + 228, a.y + 102, 1.3, 1);
          this.wText("▼", lx1 + 228, a.y + 100, { size: 10, align: "center" });
          this.wText("IR", lx1 + 228, a.y + 118, { size: 11, align: "center", mono: true });

          this.wText("Higher n = farther & more PE", a.x + 148, a.y + 290, { size: 12, color: "#ccc", align: "center" });

          // Right: H 4 visible converging lines + key test points
          const rx = a.x + 300;
          this.wText("HYDROGEN EMISSION (CONVERGES AT HIGH E)", rx, a.y + 24, { size: 12 });
          const bw = a.w - 314;
          this.wRect(rx, a.y + 40, bw, 52, { jitter: 1.8, fill: "#000", stroke: "#fff", lw: 2.2, passes: 1 });
          const hLines = [
            { u: 0.12, lbl: "410" },
            { u: 0.24, lbl: "434" },
            { u: 0.48, lbl: "486" },
            { u: 0.86, lbl: "656nm" }
          ];
          hLines.forEach((ln, idx) => {
            const hx = rx + ln.u * bw;
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2.4 + Math.sin(t + idx) * 0.9;
            this.wLine(hx, a.y + 43, hx, a.y + 89, 0.9, 2);
            this.wText(ln.lbl, hx, a.y + 106, { size: 10.5, align: "center", mono: true });
          });

          this.wText("• Absorb E → higher n (excited)", rx, a.y + 142, { size: 13 });
          this.wText("• Drop down → emits LIGHT (EMR)", rx, a.y + 170, { size: 13 });
          this.wText("• Bigger drop = higher E & ν", rx, a.y + 198, { size: 13 });
          this.wText("• Lines converge at higher E", rx, a.y + 226, { size: 13 });
          this.wRect(rx, a.y + 248, bw, 42, { jitter: 1.8, fill: "#000", stroke: "#fff", lw: 1.8, passes: 1 });
          this.wText("Bohr limit: works for H (1 e⁻) only", rx + bw / 2, a.y + 269, { size: 12.5, align: "center" });
          break;
        }

        case "modern_orbitals": {
          // Combined concise board: 90% orbital definition + s/p shapes + 4 quantum descriptors + 2n² table
          this.wText("ATOMIC ORBITAL = 3D region with 90% probability of e⁻ (max 2 e⁻, ↑↓)", a.x + a.w / 2, a.y + 18, {
            size: 12.5,
            align: "center"
          });

          // Left top: Nested s spheres (1s < 2s < 3s)
          const sx = a.x + 88, sy = a.y + 104;
          [20, 38, 56].forEach((r, i) => {
            this.wEllipse(sx, sy, r, r, { jitter: 1.7, steps: 18, stroke: "#fff", lw: i === 2 ? 2.2 : 1.5, dashed: i === 1 });
          });
          this.wText("s: sphere (1s < 2s < 3s)", sx + 14, a.y + 178, { size: 12, align: "center" });

          // Left bottom: 3 p dumbbells (px, py, pz)
          const pCenters = [
            { x: a.x + 48, y: a.y + 236, ang: 0, lbl: "pₓ" },
            { x: a.x + 114, y: a.y + 236, ang: Math.PI / 2, lbl: "pᵧ" },
            { x: a.x + 180, y: a.y + 236, ang: -Math.PI / 4, lbl: "p_z" }
          ];
          pCenters.forEach((pc, idx) => {
            const ang = pc.ang + Math.sin(t * 0.6 + idx) * 0.1;
            const dx = Math.cos(ang) * 16, dy = Math.sin(ang) * 16;
            ctx.save(); ctx.translate(pc.x + dx, pc.y + dy); ctx.rotate(ang);
            this.wEllipse(0, 0, 15, 9, { jitter: 1.2, steps: 12, stroke: "#fff", lw: 1.9 });
            ctx.restore();
            ctx.save(); ctx.translate(pc.x - dx, pc.y - dy); ctx.rotate(ang);
            this.wEllipse(0, 0, 15, 9, { jitter: 1.2, steps: 12, stroke: "#fff", lw: 1.9 });
            ctx.restore();
            this.wText(pc.lbl, pc.x, a.y + 278, { size: 12, align: "center", mono: true });
          });

          // Vertical divider
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth = 1.5;
          this.wLine(a.x + 232, a.y + 38, a.x + 232, a.y + 292, 1.5, 1);

          // Right top: 4 Quantum Descriptors
          const rx = a.x + 248;
          this.wText("4 ELECTRON DESCRIPTORS:", rx, a.y + 50, { size: 13 });
          this.wText("1. Level (n)   → distance & size", rx, a.y + 76, { size: 12.5, mono: true });
          this.wText("2. Sublevel    → shape (s, p, d, f)", rx, a.y + 100, { size: 12.5, mono: true });
          this.wText("3. Magnetic    → orientation (1,3,5,7)", rx, a.y + 124, { size: 12.5, mono: true });
          this.wText("4. Spin        → +1/2 or -1/2 (Pauli)", rx, a.y + 148, { size: 12.5, mono: true });

          // Right bottom: Compact n / n² / 2n² table
          this.wRect(rx, a.y + 170, a.w - 256, 120, { jitter: 1.8, fill: "#000", stroke: "#fff", lw: 1.8, passes: 1 });
          this.wText("n    Sublevels      Orb(n²)  Max(2n²)", rx + 12, a.y + 188, { size: 11.5, mono: true });
          this.wText("1    1s               1         2", rx + 12, a.y + 212, { size: 12, mono: true });
          this.wText("2    2s, 2p           4         8", rx + 12, a.y + 234, { size: 12, mono: true });
          this.wText("3    3s, 3p, 3d       9        18", rx + 12, a.y + 256, { size: 12, mono: true });
          this.wText("4    4s, 4p, 4d, 4f  16        32", rx + 12, a.y + 278, { size: 12, mono: true });
          break;
        }

        case "aufbau_full": {
          // Subatomic roles + Aufbau order + Periodic Table s/p/d/f block sketch + examples
          this.wText("p⁺ = identity   |   n⁰ = mass   |   e⁻ = reactivity", a.x + a.w / 2, a.y + 18, {
            size: 13,
            color: "#d0d0d0",
            align: "center"
          });

          const chain = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p"];
          const activeIdx = this.frame % chain.length;
          chain.forEach((sub, i) => {
            const col = i % 6;
            const row = Math.floor(i / 6);
            const sx = a.x + 24 + col * 94;
            const sy = a.y + 42 + row * 48;
            const isHi = i === activeIdx;
            this.wRect(sx, sy, 60, 30, {
              jitter: 1.5,
              fill: isHi ? "#ffffff" : "#000000",
              stroke: "#ffffff",
              lw: 2,
              passes: 1
            });
            this.wText(sub, sx + 30, sy + 15, {
              size: 15,
              color: isHi ? "#000000" : "#ffffff",
              align: "center",
              mono: true
            });
            if (col < 5 && i < chain.length - 1) {
              this.wText("→", sx + 76, sy + 15, { size: 15, align: "center" });
            }
          });
          this.wText("4s fills before 3d", a.x + 510, a.y + 106, { size: 12, align: "center" });

          // Mini periodic table block reminder on right + worked examples on left
          this.wText("O (#8):  1s² 2s² 2p⁴", a.x + 20, a.y + 168, { size: 15, mono: true });
          this.wText("Fe (#26): ...3p⁶ 4s² 3d⁶", a.x + 20, a.y + 200, { size: 15, mono: true });
          this.wText("Ni (#28): ...3p⁶ 4s² 3d⁸", a.x + 20, a.y + 232, { size: 15, mono: true });
          this.wText("ID element: sum superscripts = atomic #", a.x + 20, a.y + 268, { size: 13, color: "#ccc" });

          // Mini s-d-p block diagram
          const px = a.x + 375, py = a.y + 156;
          this.wRect(px, py, 36, 94, { jitter: 1.4, fill: "#000", stroke: "#fff", lw: 1.8, passes: 1 });
          this.wText("s", px + 18, py + 47, { size: 15, align: "center", mono: true });
          this.wRect(px + 42, py + 34, 96, 60, { jitter: 1.4, fill: "#000", stroke: "#fff", lw: 1.8, passes: 1 });
          this.wText("d (n-1)", px + 90, py + 64, { size: 13, align: "center", mono: true });
          this.wRect(px + 144, py + 12, 66, 82, { jitter: 1.4, fill: "#000", stroke: "#fff", lw: 1.8, passes: 1 });
          this.wText("p", px + 177, py + 53, { size: 15, align: "center", mono: true });
          this.wText("Periodic Table Blocks", px + 105, py + 112, { size: 12, align: "center" });
          break;
        }

        case "noble_gas": {
          // Preceding noble gas box + examples including Ne itself
          this.wText("PRECEDING NOBLE GAS (GROUP 18): [He]  [Ne]  [Ar]  [Kr]  [Xe]", a.x + a.w / 2, a.y + 22, {
            size: 13.5,
            align: "center",
            mono: true
          });

          const bx = a.x + 84, by = a.y + 72;
          this.wRect(bx, by, 104, 48, { jitter: 2.0, fill: "#ffffff", stroke: "#ffffff", lw: 2.4, passes: 1 });
          this.wText("[Ar]", bx + 52, by + 24, { size: 22, color: "#000000", align: "center", mono: true });
          this.wText("18 core e⁻", bx + 52, by + 64, { size: 12, align: "center" });

          this.wText("+  4s² 3d¹⁰ 4p⁵   = Br (#35)", bx + 118, by + 24, { size: 19, mono: true });
          this.wText("ID from shorthand: noble gas Z + outer e⁻", bx + 118, by + 64, { size: 12.5, color: "#ccc" });

          // Worked examples box
          this.wRect(a.x + 36, a.y + 168, a.w - 72, 118, { jitter: 1.9, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("Mg (#12):  [Ne] 3s²", a.x + 62, a.y + 194, { size: 15, mono: true });
          this.wText("S  (#16):  [Ne] 3s² 3p⁴", a.x + 62, a.y + 226, { size: 15, mono: true });
          this.wText("Ni (#28):  [Ar] 4s² 3d⁸", a.x + 62, a.y + 258, { size: 15, mono: true });
          this.wText("Ne (#10):  [He] 2s² 2p⁶", a.x + 332, a.y + 194, { size: 14, mono: true });
          this.wText("(use preceding gas!)", a.x + 332, a.y + 222, { size: 12, color: "#ccc" });
          break;
        }

        case "ions": {
          // Left: Ion definition & Main Group Ions | Right: Transition Metals (4s first!)
          this.wText("ION = unequal protons & electrons", a.x + 124, a.y + 20, { size: 13, align: "center" });
          this.wText("Anions (− charge: add e⁻):", a.x + 16, a.y + 52, { size: 12.5, color: "#ccc" });
          this.wText("O²⁻, N³⁻ → [He] 2s² 2p⁶ ([Ne])", a.x + 18, a.y + 78, { size: 13, mono: true });
          this.wText("P³⁻, Cl⁻ → [Ne] 3s² 3p⁶ ([Ar])", a.x + 18, a.y + 104, { size: 13, mono: true });

          this.wText("Main-Group Cations (+: remove e⁻):", a.x + 16, a.y + 148, { size: 12.5, color: "#ccc" });
          this.wText("Na⁺, Mg²⁺, Al³⁺ → [Ne]", a.x + 18, a.y + 174, { size: 13.5, mono: true });
          this.wText("Sr²⁺            → [Kr]", a.x + 18, a.y + 200, { size: 13.5, mono: true });
          this.wText("Write neutral first, then adjust", a.x + 16, a.y + 246, { size: 12, color: "#ccc" });
          this.wText("the outermost energy level!", a.x + 16, a.y + 268, { size: 12, color: "#ccc" });

          ctx.strokeStyle = "rgba(255,255,255,0.4)";
          ctx.lineWidth = 1.5;
          this.wLine(a.x + 266, a.y + 18, a.x + 266, a.y + 288, 1.6, 1);

          // Transition Metals
          const rx = a.x + 282;
          this.wText("TRANSITION METALS (Groups 3–12)", rx, a.y + 20, { size: 14 });
          this.wText("Always remove highest s first", rx, a.y + 46, { size: 13.5 });

          this.wText("Fe (#26): [Ar] 4s² 3d⁶", rx, a.y + 88, { size: 16, mono: true });
          if (this.frame % 6 < 4) {
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2.6;
            this.wLine(rx + 140, a.y + 74, rx + 176, a.y + 102, 1.4, 1);
            this.wLine(rx + 176, a.y + 74, rx + 140, a.y + 102, 1.4, 1);
          }

          this.wRect(rx - 4, a.y + 120, 314, 166, { jitter: 1.9, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("Ti²⁺ → [Ar] 3d²", rx + 14, a.y + 148, { size: 15, mono: true });
          this.wText("Fe²⁺ → [Ar] 3d⁶", rx + 14, a.y + 180, { size: 15, mono: true });
          this.wText("Fe³⁺ → [Ar] 3d⁵  (4s² + 1 3d)", rx + 14, a.y + 212, { size: 14, mono: true });
          this.wText("Ni²⁺ → [Ar] 3d⁸  |  Zn²⁺ → [Ar] 3d¹⁰", rx + 14, a.y + 248, { size: 13.5, mono: true });
          break;
        }

        case "orbital_diagrams": {
          // Shows all 4 descriptors + Hund's Rule + Pauli Exclusion (N, P, Ti)
          this.wText("HUND'S RULE: 1 arrow per orbital (↑) before pairing (↑↓)   |   Shows all 4 descriptors", a.x + a.w / 2, a.y + 18, {
            size: 12,
            align: "center"
          });

          // Nitrogen complete
          this.wText("Nitrogen (N, #7):", a.x + 18, a.y + 52, { size: 14 });
          this.drawOrbitalBox(a.x + 28, a.y + 68, 38, 2, "1s");
          this.drawOrbitalBox(a.x + 90, a.y + 68, 38, 2, "2s");
          this.drawOrbitalBox(a.x + 158, a.y + 68, 38, 1, "2p");
          this.drawOrbitalBox(a.x + 202, a.y + 68, 38, 1, "2p");
          this.drawOrbitalBox(a.x + 246, a.y + 68, 38, 1, "2p");
          this.wText("3 parallel ↑", a.x + 306, a.y + 87, { size: 13 });

          // Phosphorus abbreviated
          this.wText("Phosphorus (P, #15):", a.x + 18, a.y + 144, { size: 14 });
          this.wRect(a.x + 28, a.y + 160, 54, 38, { jitter: 1.6, fill: "#fff", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("[Ne]", a.x + 55, a.y + 179, { size: 15, color: "#000", align: "center", mono: true });
          this.drawOrbitalBox(a.x + 98, a.y + 160, 38, 2, "3s");
          this.drawOrbitalBox(a.x + 158, a.y + 160, 38, 1, "3p");
          this.drawOrbitalBox(a.x + 202, a.y + 160, 38, 1, "3p");
          this.drawOrbitalBox(a.x + 246, a.y + 160, 38, 1, "3p");

          // Titanium abbreviated (from WS#3 Q4!)
          this.wText("Titanium (Ti, #22):", a.x + 18, a.y + 230, { size: 14 });
          this.wRect(a.x + 28, a.y + 246, 54, 38, { jitter: 1.6, fill: "#fff", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("[Ar]", a.x + 55, a.y + 265, { size: 15, color: "#000", align: "center", mono: true });
          this.drawOrbitalBox(a.x + 98, a.y + 246, 38, 2, "4s");
          this.drawOrbitalBox(a.x + 158, a.y + 246, 38, 1, "3d");
          this.drawOrbitalBox(a.x + 202, a.y + 246, 38, 1, "3d");
          this.drawOrbitalBox(a.x + 246, a.y + 246, 38, 0, "3d");
          this.drawOrbitalBox(a.x + 290, a.y + 246, 38, 0, "3d");
          this.drawOrbitalBox(a.x + 334, a.y + 246, 38, 0, "3d");
          this.wText("2 unpaired in 3d", a.x + 392, a.y + 265, { size: 13 });
          break;
        }

        case "valence": {
          // Bromine & Iron examples + Periodic table pattern including He=2 & Transition Metals=2
          this.wText("VALENCE e⁻ = ELECTRONS IN OUTERMOST (HIGHEST n) ENERGY LEVEL", a.x + a.w / 2, a.y + 20, {
            size: 13,
            align: "center"
          });

          this.wText("Br (#35): [Ar]", a.x + 20, a.y + 68, { size: 18, mono: true });
          this.wText("4s²", a.x + 190, a.y + 68, { size: 20, mono: true });
          this.wText("3d¹⁰", a.x + 270, a.y + 68, { size: 18, color: "#777", mono: true });
          this.wText("4p⁵", a.x + 362, a.y + 68, { size: 20, mono: true });
          this.wText("→ 7 valence", a.x + 432, a.y + 68, { size: 16 });

          this.wEllipse(a.x + 208, a.y + 67, 28, 18, { jitter: 1.8, steps: 16, stroke: "#fff", lw: 2.1 });
          this.wEllipse(a.x + 380, a.y + 67, 28, 18, { jitter: 1.8, steps: 16, stroke: "#fff", lw: 2.1 });
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          this.wLine(a.x + 265, a.y + 56, a.x + 322, a.y + 78, 1.3, 1);
          this.wLine(a.x + 322, a.y + 56, a.x + 265, a.y + 78, 1.3, 1);

          this.wText("Fe (#26): [Ar] 4s² 3d⁶   →  2 valence (from 4s²; ignore 3d)", a.x + 20, a.y + 124, { size: 15, mono: true });
          this.wText("N  (#7):  1s²  2s² 2p³   →  5 valence (from n = 2)", a.x + 20, a.y + 156, { size: 15, mono: true });

          // Periodic table shortcut box (matching WS#3 Q7!)
          this.wRect(a.x + 18, a.y + 188, a.w - 36, 102, { jitter: 2.0, fill: "#000", stroke: "#fff", lw: 2, passes: 1 });
          this.wText("PERIODIC TABLE PATTERN:", a.x + a.w / 2, a.y + 208, { size: 13.5, align: "center" });
          this.wText("G1:1   G2:2   G13:3   G14:4   G15:5   G16:6   G17:7   G18:8", a.x + a.w / 2, a.y + 236, {
            size: 14.5,
            align: "center",
            mono: true
          });
          this.wText("Helium (He) = 2   |   Transition Metals (Groups 3–12) = 2", a.x + a.w / 2, a.y + 266, {
            size: 13,
            align: "center"
          });
          break;
        }

        case "interpret_diagrams":
        case "interpret_sulfur": {
          // Worked Phosphorus (WS#3 Q6) + Sulfur (esign #12) scorecard!
          this.wText("PHOSPHORUS (P, #15) — COMPLETE ORBITAL DIAGRAM:", a.x + 18, a.y + 18, { size: 13.5 });
          this.drawOrbitalBox(a.x + 20, a.y + 36, 34, 2, "1s");
          this.drawOrbitalBox(a.x + 70, a.y + 36, 34, 2, "2s");
          this.drawOrbitalBox(a.x + 126, a.y + 36, 34, 2, "2p");
          this.drawOrbitalBox(a.x + 164, a.y + 36, 34, 2, "2p");
          this.drawOrbitalBox(a.x + 202, a.y + 36, 34, 2, "2p");
          this.drawOrbitalBox(a.x + 264, a.y + 36, 34, 2, "3s");
          this.drawOrbitalBox(a.x + 320, a.y + 36, 34, 1, "3p");
          this.drawOrbitalBox(a.x + 358, a.y + 36, 34, 1, "3p");
          this.drawOrbitalBox(a.x + 396, a.y + 36, 34, 1, "3p");

          this.wEllipse(a.x + 375, a.y + 53, 62, 24, { jitter: 1.7, steps: 16, stroke: "#fff", lw: 2, dashed: true });
          this.wText("3 unpaired", a.x + 516, a.y + 53, { size: 13.5, align: "center" });

          const pLeft = [
            "• Unpaired e⁻:          3",
            "• Occ. orbitals in n=3: 4 (3s+3p)",
            "• Dumbbell (p) sublvls: 2 (2p,3p)",
            "• Valence e⁻:           5 (3s²3p³)"
          ];
          const pRight = [
            "• Full sublevels:  4 (1s,2s,2p,3s)",
            "• Full orbitals:   6",
            "• Full levels:     2 (n=1, n=2)",
            "• Occ. levels:     3 (n=1,2,3)"
          ];
          pLeft.forEach((s, i) => this.wText(s, a.x + 16, a.y + 114 + i * 28, { size: 12.5, mono: true }));
          pRight.forEach((s, i) => this.wText(s, a.x + 314, a.y + 114 + i * 28, { size: 12.5, mono: true }));

          // Sulfur (#16) quick comparison bar below
          this.wRect(a.x + 16, a.y + 230, a.w - 32, 58, { jitter: 1.8, fill: "#000", stroke: "#fff", lw: 1.8, passes: 1 });
          this.wText("SULFUR (S, #16 — adds 1 e⁻ to 3p):  2 unpaired  |  6 valence", a.x + a.w / 2, a.y + 248, {
            size: 12.5,
            align: "center",
            mono: true
          });
          this.wText("5 occ. / 4 full sublevels  |  9 occ. / 7 full orbitals  |  2 full levels", a.x + a.w / 2, a.y + 272, {
            size: 12,
            color: "#ccc",
            align: "center",
            mono: true
          });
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
