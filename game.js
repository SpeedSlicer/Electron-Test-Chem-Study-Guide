/**
 * Main Game Controller
 * Loads configuration from config.json, lessons from objectives.json,
 * and individual worksheet questions from questions/*.json.
 */
(function () {
  let config = {
    teacherName: "Mr. Dimino",
    typewriterMsPerChar: 22,
    boilFps: 7.5
  };
  let objectives = [];

  const dom = {
    canvas: document.getElementById("stage-canvas"),
    githubLink: document.getElementById("github-link"),
    bgMusic: document.getElementById("bg-music"),
    btnMusicMute: document.getElementById("btn-music-mute"),
    volumeSlider: document.getElementById("volume-slider"),
    speakerName: document.getElementById("speaker-name"),
    dialogueBox: document.getElementById("dialogue-box"),
    dialogueText: document.getElementById("dialogue-text"),
    btnPrev: document.getElementById("btn-prev"),
    btnNext: document.getElementById("btn-next"),
    menuTrack: document.getElementById("objective-menu"),
    startOverlay: document.getElementById("start-overlay"),
    btnStart: document.getElementById("btn-start"),
    wsOverlay: document.getElementById("worksheet-overlay"),
    wsTitle: document.getElementById("ws-title"),
    wsTimerValue: document.getElementById("ws-timer-value"),
    wsForm: document.getElementById("ws-form"),
    wsCommentary: document.getElementById("ws-commentary"),
    btnWsSubmit: document.getElementById("btn-ws-submit"),
    summaryOverlay: document.getElementById("summary-overlay"),
    summaryScore: document.getElementById("summary-score"),
    btnSummaryRestart: document.getElementById("btn-summary-restart")
  };

  const audio = new window.SurrealAudio();
  const stage = new window.StageRenderer(dom.canvas);

  const state = {
    started: false,
    musicMuted: false,
    masterVolume: 1.0,
    baseMusicVolume: 0.42,
    objIdx: 0,
    beatIdx: 0,
    completedWorksheets: {},
    typingTimer: null,
    isTyping: false,
    fullLine: "",
    charPos: 0,
    boilFrame: 0,
    questionCache: {},
    activeWs: null,
    wsSubmitted: false,
    wsAnswers: {},
    wsRemainingSec: 0,
    wsTimerInterval: null
  };

  /* ==================== CHEMISTRY ANSWER NORMALIZER ==================== */
  function normalizeChemAnswer(raw) {
    if (typeof raw !== "string") return "";
    const supMap = {
      "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
      "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
      "⁺": "+", "⁻": "-"
    };
    let s = raw.trim().toLowerCase();
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (ch) => supMap[ch] || ch);
    s = s.replace(/\^/g, "");
    s = s.replace(/\s+/g, " ");
    return s;
  }

  function compactChemAnswer(raw) {
    return normalizeChemAnswer(raw).replace(/\s+/g, "");
  }

  function isShortAnswerCorrect(userVal, acceptedList) {
    const normUser = normalizeChemAnswer(userVal);
    const compUser = compactChemAnswer(userVal);
    if (!normUser) return false;
    return acceptedList.some((acc) => {
      return normalizeChemAnswer(acc) === normUser || compactChemAnswer(acc) === compUser;
    });
  }

  function formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  /* ==================== WIGGLE LOOP ==================== */
  let boilTimer = null;
  function startBoilLoop(fps) {
    if (boilTimer) clearInterval(boilTimer);
    const boilIntervalMs = Math.round(1000 / (fps || 7.5));
    boilTimer = setInterval(() => {
      state.boilFrame = (state.boilFrame + 1) % 4;
      document.body.setAttribute("data-boil-frame", String(state.boilFrame));
      stage.renderFrame();
    }, boilIntervalMs);
  }

  /* ==================== BOTTOM OBJECTIVE MENU ==================== */
  function buildBottomMenu() {
    dom.menuTrack.innerHTML = "";
    objectives.forEach((obj, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "obj-pill";
      btn.dataset.objIdx = String(idx);
      btn.textContent = obj.shortLabel;
      btn.addEventListener("click", () => {
        audio.playButtonClick(idx);
        closeWorksheetSilently();
        dom.summaryOverlay.classList.add("hidden");
        loadObjective(idx, 0);
      });
      dom.menuTrack.appendChild(btn);
    });
    refreshBottomMenu();
  }

  function refreshBottomMenu() {
    dom.menuTrack.querySelectorAll(".obj-pill").forEach((pill) => {
      const idx = Number(pill.dataset.objIdx);
      pill.classList.toggle("active", !state.activeWs && state.objIdx === idx);
    });
  }

  /* ==================== DIALOGUE & TYPEWRITER ==================== */
  function loadObjective(objIdx, beatIdx = 0) {
    if (!objectives.length) return;
    state.objIdx = Math.max(0, Math.min(objectives.length - 1, objIdx));
    const obj = objectives[state.objIdx];
    state.beatIdx = Math.max(0, Math.min(obj.beats.length - 1, beatIdx));

    const beat = obj.beats[state.beatIdx];
    dom.speakerName.textContent = config.teacherName || "Mr. Dimino";

    stage.setScene({
      diagram: obj.diagram,
      title: obj.title,
      pose: beat.pose || "idle",
      customLines: obj.boardLines || []
    });

    dom.btnPrev.disabled = state.objIdx === 0 && state.beatIdx === 0;
    refreshBottomMenu();
    startTypewriter(beat.text);
  }

  function startTypewriter(text) {
    stopTypewriter();
    state.fullLine = text;
    state.charPos = 0;
    state.isTyping = true;
    stage.setSpeaking(true);
    dom.dialogueText.textContent = "";
    dom.dialogueText.classList.add("typing");

    const speed = config.typewriterMsPerChar || 22;
    state.typingTimer = setInterval(() => {
      state.charPos++;
      dom.dialogueText.textContent = state.fullLine.slice(0, state.charPos);

      const ch = state.fullLine[state.charPos - 1];
      if (state.started && ch && /\S/.test(ch) && state.charPos % 4 === 1) {
        audio.playShoopSyllable();
      }

      if (state.charPos >= state.fullLine.length) {
        finishTypewriter();
      }
    }, speed);
  }

  function finishTypewriter() {
    stopTypewriter();
    dom.dialogueText.textContent = state.fullLine;
    dom.dialogueText.classList.remove("typing");
    state.isTyping = false;
    stage.setSpeaking(false);
  }

  function stopTypewriter() {
    if (state.typingTimer) {
      clearInterval(state.typingTimer);
      state.typingTimer = null;
    }
    stage.setSpeaking(false);
  }

  function advanceDialogue() {
    if (!state.started || state.activeWs) return;
    if (state.isTyping) {
      finishTypewriter();
      return;
    }

    const obj = objectives[state.objIdx];
    if (!obj) return;
    if (state.beatIdx < obj.beats.length - 1) {
      audio.playButtonClick(1);
      loadObjective(state.objIdx, state.beatIdx + 1);
    } else if (obj.afterWorksheet) {
      openWorksheet(obj.afterWorksheet);
    } else if (state.objIdx < objectives.length - 1) {
      audio.playButtonClick(2);
      loadObjective(state.objIdx + 1, 0);
    } else {
      showSummary();
    }
  }

  function stepBackDialogue() {
    if (!state.started || state.activeWs) return;
    audio.playButtonClick(0);
    if (state.beatIdx > 0) {
      loadObjective(state.objIdx, state.beatIdx - 1);
    } else if (state.objIdx > 0) {
      const prevObj = objectives[state.objIdx - 1];
      loadObjective(state.objIdx - 1, prevObj.beats.length - 1);
    }
  }

  // Loads and caches an individual question JSON file
  async function loadQuestionJson(filePath) {
    if (state.questionCache[filePath]) {
      return state.questionCache[filePath];
    }
    const res = await fetch(filePath);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading ${filePath}`);
    }
    const data = await res.json();
    state.questionCache[filePath] = data;
    return data;
  }

  async function openWorksheet(wsConfig) {
    let questions;
    try {
      questions = await Promise.all(wsConfig.questionFiles.map(loadQuestionJson));
    } catch (err) {
      console.error(err);
      stopTypewriter();
      clearWorksheetTimer();
      state.activeWs = { id: wsConfig.id, title: wsConfig.title, questions: [] };
      state.wsSubmitted = true;
      dom.wsTitle.textContent = "Could not load questions";
      dom.wsTimerValue.textContent = "--:--";
      dom.wsForm.innerHTML = `<p class="ws-q-prompt">Unable to fetch the question JSON files. Serve this folder with a local server (for example, <code>python3 -m http.server</code>) so the browser can load files from <code>questions/</code>.</p>`;
      dom.wsCommentary.textContent = "";
      dom.btnWsSubmit.textContent = "CONTINUE →";
      dom.wsOverlay.classList.remove("hidden");
      refreshBottomMenu();
      return;
    }

    const ws = {
      id: wsConfig.id,
      title: wsConfig.title,
      timeSeconds: wsConfig.timeSeconds || 45,
      introLine: wsConfig.introLine || "",
      questions
    };

    stopTypewriter();
    clearWorksheetTimer();
    state.activeWs = ws;
    state.wsSubmitted = false;
    state.wsAnswers = {};
    state.wsRemainingSec = ws.timeSeconds;

    audio.playWorksheetAppear();
    stage.setPose("spooky");

    dom.wsTitle.textContent = ws.title;
    dom.wsCommentary.textContent = ws.introLine;
    dom.btnWsSubmit.textContent = "CHECK ANSWERS";

    renderWorksheetQuestions(ws);
    updateWorksheetTimerUI();
    dom.wsOverlay.classList.remove("hidden");
    refreshBottomMenu();

    state.wsTimerInterval = setInterval(() => {
      if (state.wsSubmitted) return;
      state.wsRemainingSec--;
      updateWorksheetTimerUI();
      if (state.wsRemainingSec <= 10 && state.wsRemainingSec > 0) {
        audio.playTimerTick(state.wsRemainingSec <= 5);
      }
      if (state.wsRemainingSec <= 0) {
        clearWorksheetTimer();
        gradeActiveWorksheet(true);
      }
    }, 1000);
  }

  function renderWorksheetQuestions(ws) {
    dom.wsForm.innerHTML = "";
    ws.questions.forEach((q, qi) => {
      const block = document.createElement("div");
      block.className = "ws-q-block";
      block.dataset.qIndex = String(qi);

      const prompt = document.createElement("p");
      prompt.className = "ws-q-prompt";
      prompt.textContent = `${qi + 1}. ${q.prompt}`;
      block.appendChild(prompt);

      if (q.type === "short") {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "ws-short-input";
        input.placeholder = q.placeholder || "Answer...";
        input.setAttribute("aria-label", q.prompt);
        input.addEventListener("input", (e) => {
          state.wsAnswers[qi] = e.target.value;
          audio.playKeyScratch();
        });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") e.preventDefault();
        });
        block.appendChild(input);
      } else if (q.type === "mc") {
        const list = document.createElement("div");
        list.className = "ws-mc-list";
        const letters = ["a", "b", "c", "d", "e"];
        q.options.forEach((optText, oi) => {
          const optBtn = document.createElement("button");
          optBtn.type = "button";
          optBtn.className = "ws-mc-option";
          optBtn.dataset.optionIndex = String(oi);
          optBtn.innerHTML = `
            <span class="mc-checkbox" aria-hidden="true"></span>
            <span>${letters[oi] || oi + 1}. ${optText}</span>
          `;
          optBtn.addEventListener("click", () => {
            if (state.wsSubmitted) return;
            state.wsAnswers[qi] = oi;
            audio.playOptionClick(oi);
            list.querySelectorAll(".ws-mc-option").forEach((el) => {
              const sel = Number(el.dataset.optionIndex) === oi;
              el.classList.toggle("selected", sel);
              el.querySelector(".mc-checkbox").textContent = sel ? "✓" : "";
            });
          });
          list.appendChild(optBtn);
        });
        block.appendChild(list);
      }

      const feedback = document.createElement("div");
      feedback.className = "ws-feedback hidden";
      block.appendChild(feedback);

      dom.wsForm.appendChild(block);
    });
  }

  function updateWorksheetTimerUI() {
    dom.wsTimerValue.textContent = formatClock(Math.max(0, state.wsRemainingSec));
    dom.wsTimerValue.classList.toggle("urgent", state.wsRemainingSec <= 10 && !state.wsSubmitted);
  }

  function clearWorksheetTimer() {
    if (state.wsTimerInterval) {
      clearInterval(state.wsTimerInterval);
      state.wsTimerInterval = null;
    }
  }

  function gradeActiveWorksheet(timedOut = false) {
    const ws = state.activeWs;
    if (!ws || state.wsSubmitted) return;

    state.wsSubmitted = true;
    clearWorksheetTimer();
    dom.wsTimerValue.classList.remove("urgent");

    let correctCount = 0;
    ws.questions.forEach((q, qi) => {
      const block = dom.wsForm.querySelector(`.ws-q-block[data-q-index="${qi}"]`);
      const fb = block.querySelector(".ws-feedback");
      let isRight = false;

      if (q.type === "short") {
        const input = block.querySelector(".ws-short-input");
        input.disabled = true;
        isRight = isShortAnswerCorrect(state.wsAnswers[qi] || "", q.accepted || []);
        fb.innerHTML = isRight
          ? `<strong>✓</strong> ${q.explanation}`
          : `<strong>✗</strong> Answer: <code>${q.displayAnswer}</code> — ${q.explanation}`;
      } else if (q.type === "mc") {
        isRight = state.wsAnswers[qi] === q.answerIndex;
        block.querySelectorAll(".ws-mc-option").forEach((btn) => {
          btn.disabled = true;
          if (Number(btn.dataset.optionIndex) === q.answerIndex) {
            btn.classList.add("correct-choice");
          }
        });
        fb.innerHTML = isRight
          ? `<strong>✓</strong> ${q.explanation}`
          : `<strong>✗</strong> ${q.options[q.answerIndex]} — ${q.explanation}`;
      }

      if (isRight) correctCount++;
      fb.classList.toggle("wrong", !isRight);
      fb.classList.remove("hidden");
    });

    const total = ws.questions.length;
    const passed = correctCount / total >= 0.66;
    state.completedWorksheets[ws.id] = { correct: correctCount, total };

    audio.playSubmit(passed);
    stage.setPose(passed ? "celebrate" : "think");

    dom.wsCommentary.textContent = timedOut
      ? `Time's up! ${correctCount}/${total}`
      : `${correctCount}/${total}`;

    dom.btnWsSubmit.textContent = "CONTINUE →";
  }

  function closeWorksheetSilently() {
    clearWorksheetTimer();
    state.activeWs = null;
    state.wsSubmitted = false;
    dom.wsOverlay.classList.add("hidden");
    refreshBottomMenu();
  }

  function continueAfterWorksheet() {
    audio.playButtonClick(3);
    closeWorksheetSilently();
    if (state.objIdx < objectives.length - 1) {
      loadObjective(state.objIdx + 1, 0);
    } else {
      showSummary();
    }
  }

  /* ==================== END OVERLAY ==================== */
  function showSummary() {
    stopTypewriter();
    stage.setPose("celebrate");
    audio.playSubmit(true);

    let correct = 0;
    let total = 0;
    Object.values(state.completedWorksheets).forEach((r) => {
      correct += r.correct;
      total += r.total;
    });
    dom.summaryScore.textContent = total > 0 ? `${correct} / ${total}` : "";
    dom.summaryOverlay.classList.remove("hidden");
  }

  function syncAudioLevels() {
    audio.setVolume(state.masterVolume);
    if (dom.bgMusic) {
      dom.bgMusic.volume = Math.max(0, Math.min(1, state.baseMusicVolume * state.masterVolume));
      dom.bgMusic.muted = state.musicMuted;
    }
    if (dom.btnMusicMute) {
      dom.btnMusicMute.classList.toggle("muted", state.musicMuted);
      dom.btnMusicMute.setAttribute("aria-pressed", String(state.musicMuted));
      dom.btnMusicMute.title = state.musicMuted ? "Unmute music" : "Mute music";
      dom.btnMusicMute.setAttribute("aria-label", state.musicMuted ? "Unmute music" : "Mute music");
    }
  }

  /* ==================== EVENTS ==================== */
  if (dom.btnMusicMute) {
    dom.btnMusicMute.addEventListener("click", () => {
      state.musicMuted = !state.musicMuted;
      audio.playButtonClick(state.musicMuted ? 0 : 2);
      syncAudioLevels();
      if (!state.musicMuted && state.started && dom.bgMusic && dom.bgMusic.paused) {
        dom.bgMusic.play().catch(() => {});
      }
    });
  }

  if (dom.volumeSlider) {
    dom.volumeSlider.addEventListener("input", (e) => {
      state.masterVolume = Number(e.target.value) / 100;
      syncAudioLevels();
    });
  }

  dom.btnStart.addEventListener("click", () => {
    state.started = true;
    audio.unlock();
    syncAudioLevels();
    audio.playButtonClick(4);
    if (dom.bgMusic && !state.musicMuted) {
      dom.bgMusic.play().catch(() => {});
    }
    dom.startOverlay.classList.add("hidden");
    loadObjective(0, 0);
  });

  dom.btnNext.addEventListener("click", (e) => {
    e.stopPropagation();
    advanceDialogue();
  });

  dom.btnPrev.addEventListener("click", (e) => {
    e.stopPropagation();
    stepBackDialogue();
  });

  dom.dialogueBox.addEventListener("click", () => {
    advanceDialogue();
  });

  dom.btnWsSubmit.addEventListener("click", () => {
    if (!state.wsSubmitted) {
      gradeActiveWorksheet(false);
    } else {
      continueAfterWorksheet();
    }
  });

  dom.btnSummaryRestart.addEventListener("click", () => {
    audio.playButtonClick(3);
    state.completedWorksheets = {};
    dom.summaryOverlay.classList.add("hidden");
    loadObjective(0, 0);
  });

  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (!state.started && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      dom.btnStart.click();
      return;
    }

    if (state.activeWs) return;

    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
      e.preventDefault();
      advanceDialogue();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepBackDialogue();
    }
  });

  async function init() {
    try {
      const [cfgRes, objRes] = await Promise.all([
        fetch("config.json"),
        fetch("objectives.json")
      ]);
      if (!cfgRes.ok) throw new Error(`HTTP ${cfgRes.status} loading config.json`);
      if (!objRes.ok) throw new Error(`HTTP ${objRes.status} loading objectives.json`);

      config = await cfgRes.json();
      objectives = await objRes.json();
      audio.setSyllables(config.voiceSyllables);
      if (dom.githubLink && config.githubUrl) {
        dom.githubLink.href = config.githubUrl;
      }
      if (dom.bgMusic && config.backingTrack) {
        if (config.backingTrack.src) dom.bgMusic.src = config.backingTrack.src;
        if (typeof config.backingTrack.volume === "number") {
          state.baseMusicVolume = config.backingTrack.volume;
        }
      }
      syncAudioLevels();

      startBoilLoop(config.boilFps);
      buildBottomMenu();
      loadObjective(0, 0);
      stage.renderFrame();
    } catch (err) {
      console.error(err);
      startBoilLoop(7.5);
      dom.dialogueText.textContent =
        "Unable to load config.json or objectives.json. Serve this folder with a local server (for example, python3 -m http.server).";
    }
  }

  init();
})();
