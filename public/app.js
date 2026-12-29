(() => {
  "use strict";

  // --- Built-in Audio-First Mandarin Decks ---
  const DECKS = {
    recall: [
      { en: "I haven't decided yet.", zh: "我还没决定呢。", py: "Wǒ hái méi juédìng ne." },
      { en: "It's a bit further than I thought.", zh: "比我想的远一点儿。", py: "Bǐ wǒ xiǎng de yuǎn yìdiǎnr." },
      { en: "Let me think about it for a second.", zh: "让我想一下。", py: "Ràng wǒ xiǎng yíxià." },
      { en: "We might as well walk there.", zh: "我们干脆走过去吧。", py: "Wǒmen gāncuì zǒu guòqù ba." },
      { en: "Have you ever tried this restaurant?", zh: "你去过这家餐厅吗？", py: "Nǐ qùguo zhè jiā cāntīng ma?" },
      { en: "I'm not really used to the weather here.", zh: "我不太习惯这里的天气。", py: "Wǒ bú tài xíguàn zhèlǐ de tiānqì." },
      { en: "No wonder it's so crowded today.", zh: "难怪今天这么挤。", py: "Nánguài jīntiān zhème jǐ." },
      { en: "Actually, it's not as hard as it looks.", zh: "其实没看起来那么难。", py: "Qíshí méi kàn qǐlái nàme nán." },
      { en: "Could you say that one more time, a bit slower?", zh: "你能再说一遍吗，慢一点？", py: "Nǐ néng zài shuō yí biàn ma, màn yìdiǎn?" },
      { en: "I'll text you once I get home.", zh: "我到家了给你发消息。", py: "Wǒ dào jiā le gěi nǐ fā xiāoxi." },
      { en: "It depends on how tired I am tonight.", zh: "看我今晚累不累吧。", py: "Kàn wǒ jīnwǎn lèi bú lèi ba." },
      { en: "That sounds like a pretty good plan.", zh: "听起来挺不错的。", py: "Tīng qǐlái tǐng búcuò de." },
    ],
    habits: [
      { en: "I went to a great restaurant last night. (not 酒店)", zh: "昨晚我去了一家很棒的餐厅。", py: "Zuówǎn wǒ qù le yì jiā hěn bàng de cāntīng." },
      { en: "We stayed at a quiet hotel near the station.", zh: "我们住在车站附近一家安静的酒店。", py: "Wǒmen zhù zài chēzhàn fùjìn yì jiā ānjìng de jiǔdiàn." },
      { en: "I ate noodles for lunch today. (completed, not 过)", zh: "我今天午饭吃了面条。", py: "Wǒ jīntiān wǔfàn chī le miàntiáo." },
      { en: "Have you ever eaten Lanzhou beef noodles? (experience: 过)", zh: "你吃过兰州牛肉面吗？", py: "Nǐ chīguo Lánzhōu niúròumiàn ma?" },
      { en: "My friend's house is near the park. (minimal 的)", zh: "我朋友家在公园附近。", py: "Wǒ péngyou jiā zài gōngyuán fùjìn." },
      { en: "I just finished reading that book. (完)", zh: "我刚看完那本书。", py: "Wǒ gāng kànwán nà běn shū." },
      { en: "I didn't buy anything yesterday. (没, no 了)", zh: "我昨天什么都没买。", py: "Wǒ zuótiān shénme dōu méi mǎi." },
      { en: "This coffee tastes really good.", zh: "这杯咖啡很好喝。", py: "Zhè bēi kāfēi hěn hǎohē." },
    ],
    listening: [
      { en: "Wait for me at the subway exit.", zh: "在地铁口等我一下。", py: "Zài dìtiěkǒu děng wǒ yíxià." },
      { en: "I completely forgot about that.", zh: "我把那件事忘得一干二净。", py: "Wǒ bǎ nà jiàn shì wàng de yìgān'èrjìng." },
      { en: "Do you want to split the bill?", zh: "我们AA吧？", py: "Wǒmen AA ba?" },
      { en: "I've been meaning to ask you something.", zh: "我一直想问你一件事。", py: "Wǒ yìzhí xiǎng wèn nǐ yí jiàn shì." },
      { en: "It's already this late, let's head back.", zh: "都这么晚了，我们回去吧。", py: "Dōu zhème wǎn le, wǒmen huíqù ba." },
      { en: "Don't worry, take your time.", zh: "别着急，慢慢来。", py: "Bié zháojí, mànmàn lái." },
    ],
  };

  // --- DOM Elements ---
  const el = {
    sessionBadge: document.getElementById("sessionBadge"),
    progressText: document.getElementById("progressText"),
    phaseBadge: document.getElementById("phaseBadge"),
    promptLabel: document.getElementById("promptLabel"),
    promptMain: document.getElementById("promptMain"),
    promptPinyin: document.getElementById("promptPinyin"),
    promptAnswer: document.getElementById("promptAnswer"),
    timerBar: document.getElementById("timerBar"),
    startStopBtn: document.getElementById("startStopBtn"),
    revealBtn: document.getElementById("revealBtn"),
    againBtn: document.getElementById("againBtn"),
    goodBtn: document.getElementById("goodBtn"),
    tapModeLabel: document.getElementById("tapModeLabel"),
    deckSelect: document.getElementById("deckSelect"),
    pauseSelect: document.getElementById("pauseSelect"),
    tapModeSelect: document.getElementById("tapModeSelect"),
    rateSlider: document.getElementById("rateSlider"),
    rateValue: document.getElementById("rateValue"),
    zhVoiceSelect: document.getElementById("zhVoiceSelect"),
    wakeLockCheck: document.getElementById("wakeLockCheck"),
    customDeckDetails: document.getElementById("customDeckDetails"),
    customDeckInput: document.getElementById("customDeckInput"),
    eventLog: document.getElementById("eventLog"),
    clearLogBtn: document.getElementById("clearLogBtn"),
  };

  // --- State ---
  const state = {
    running: false,
    paused: false,
    phase: "idle", // idle | prompt | thinking | answer
    queue: [],
    completed: 0,
    againCount: 0,
    currentCard: null,
    thinkTimer: null,
    thinkRaf: null,
    thinkEndAt: 0,
    thinkDuration: 0,
    silentAudio: null,
    audioCtx: null,
    wakeLock: null,
    voices: [],
    utteranceToken: 0,
    activeUtterance: null,
  };

  // --- Event Diagnostics Logger ---
  function logEvent(tag, detail) {
    const li = document.createElement("li");
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    li.innerHTML = `<span class="event-time">${ts}</span><span class="event-tag">${escapeHtml(tag)}</span><span>${escapeHtml(detail)}</span>`;
    el.eventLog.prepend(li);
    while (el.eventLog.children.length > 60) {
      el.eventLog.removeChild(el.eventLog.lastChild);
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  // --- Silent WAV Loop (claims OS / Bluetooth AVRCP Media Session) ---
  function createSilentWavUrl() {
    const sampleRate = 8000;
    const numSamples = sampleRate * 2; // 2 seconds of silence
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true); // PCM
    view.setUint16(20, 1, true);  // linear PCM
    view.setUint16(22, 1, true);  // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, numSamples * 2, true);

    // Samples remain 0 (silence)
    const blob = new Blob([buffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  }

  async function startSilentAudio() {
    if (!state.silentAudio) {
      const audio = new Audio(createSilentWavUrl());
      audio.loop = true;
      audio.volume = 0.01;
      audio.setAttribute("playsinline", "");
      state.silentAudio = audio;
    }
    try {
      await state.silentAudio.play();
      logEvent("AUDIO", "Silent MediaSession anchor playing");
    } catch (err) {
      logEvent("AUDIO_ERR", err.message || String(err));
    }
  }

  function stopSilentAudio() {
    if (state.silentAudio) {
      state.silentAudio.pause();
      state.silentAudio.currentTime = 0;
    }
  }

  // --- Subtle Web Audio Chimes ---
  function ensureAudioCtx() {
    if (!state.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) state.audioCtx = new Ctx();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freqs, duration = 0.09, volume = 0.12) {
    ensureAudioCtx();
    if (!state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    freqs.forEach((freq, idx) => {
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = now + idx * (duration * 0.85);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  }

  // --- Speech Synthesis ---
  function loadVoices() {
    if (!("speechSynthesis" in window)) return;
    const all = window.speechSynthesis.getVoices();
    if (!all.length) return;
    state.voices = all;

    const zhVoices = all.filter((v) => /^zh/i.test(v.lang));
    const currentVal = el.zhVoiceSelect.value;
    el.zhVoiceSelect.innerHTML = `<option value="">Auto (${zhVoices[0]?.name || "zh-CN"})</option>`;
    zhVoices.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      el.zhVoiceSelect.appendChild(opt);
    });
    if (currentVal) el.zhVoiceSelect.value = currentVal;
  }

  function pickVoice(langPrefix) {
    if (!state.voices.length && "speechSynthesis" in window) {
      loadVoices();
    }
    if (langPrefix === "zh" && el.zhVoiceSelect.value) {
      const exact = state.voices.find((v) => v.name === el.zhVoiceSelect.value);
      if (exact) return exact;
    }
    const matching = state.voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (!matching.length) return null;
    // Prefer local/on-device voices first (Chrome remote cloud voices often stall or fail silently after cancel())
    const local = matching.filter((v) => v.localService);
    const pool = local.length ? local : matching;
    const preferred = pool.find((v) => /tingting|meijia|sinji|siri|natural|enhanced|daniel|samantha|karen|moira/i.test(v.name));
    return preferred || pool[0];
  }

  function primeSpeech() {
    if (!("speechSynthesis" in window)) return;
    try {
      const primer = new SpeechSynthesisUtterance("");
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    } catch {
      // Ignore primer errors
    }
  }

  function speak(text, lang, rate = 1.0) {
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) {
        logEvent("TTS_ERR", "speechSynthesis not supported");
        resolve(true);
        return;
      }

      const synth = window.speechSynthesis;
      const needsCancel = synth.speaking || synth.pending;
      if (needsCancel) {
        synth.cancel();
      }
      if (synth.paused) {
        synth.resume();
      }

      const myToken = ++state.utteranceToken;

      const startSpeaking = () => {
        if (myToken !== state.utteranceToken) {
          resolve(false);
          return;
        }

        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        u.rate = rate;
        u.volume = 1.0;
        const voice = pickVoice(lang.slice(0, 2).toLowerCase());
        if (voice) u.voice = voice;

        // Hold reference on state to prevent Chrome GC from dropping onend/audio
        state.activeUtterance = u;

        let settled = false;
        let safetyTimer = null;
        const done = (reason) => {
          if (settled) return;
          settled = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          if (state.activeUtterance === u) state.activeUtterance = null;
          if (reason && reason !== "end" && reason !== "canceled" && reason !== "interrupted") {
            logEvent("TTS_ERR", `${lang} (${voice?.name || "default"}): ${reason}`);
          }
          resolve(myToken === state.utteranceToken);
        };

        u.onend = () => done("end");
        u.onerror = (e) => done(e?.error || "error");

        // Fallback safety timeout in case browser drops onend
        const estMs = Math.max(4000, Math.min(18000, text.length * 420));
        safetyTimer = setTimeout(() => done("timeout"), estMs);

        if (synth.paused) synth.resume();
        logEvent("TTS", `${lang} @ ${rate.toFixed(2)}× [${voice ? `${voice.name}${voice.localService ? "" : " (cloud)"}` : "default"}]`);
        synth.speak(u);
      };

      // Chrome/Safari drop new utterances if speak() is called in the same tick as cancel()
      if (needsCancel) {
        setTimeout(startSpeaking, 60);
      } else {
        startSpeaking();
      }
    });
  }

  function stopSpeech() {
    state.utteranceToken++;
    state.activeUtterance = null;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  // --- Wake Lock ---
  async function syncWakeLock() {
    if (!("wakeLock" in navigator)) return;
    if (state.running && !state.paused && el.wakeLockCheck.checked) {
      if (!state.wakeLock) {
        try {
          state.wakeLock = await navigator.wakeLock.request("screen");
          state.wakeLock.addEventListener("release", () => {
            state.wakeLock = null;
          });
        } catch {
          // Ignore wake lock rejection
        }
      }
    } else if (state.wakeLock) {
      try {
        await state.wakeLock.release();
      } catch {
        // Ignore
      }
      state.wakeLock = null;
    }
  }

  // --- Media Session API Wiring ---
  function updateMediaMetadata() {
    if (!("mediaSession" in navigator)) return;
    const card = state.currentCard;
    const total = state.completed + state.queue.length + (card ? 1 : 0);
    const idx = state.completed + 1;
    const title = card
      ? (state.phase === "answer" ? `${card.zh} (${card.py})` : card.en)
      : "ThunderCards";

    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: card ? `Card ${idx}/${total} · Swipe → Got it · ← Again` : "Flashcards that you hear first",
      album: "ThunderCards · Audio-First Mandarin",
    });
    navigator.mediaSession.playbackState = state.running && !state.paused ? "playing" : "paused";
  }

  function registerMediaSessionHandlers() {
    if (!("mediaSession" in navigator)) {
      logEvent("WARN", "navigator.mediaSession not supported in this browser");
      return;
    }

    const bind = (action, handler) => {
      try {
        navigator.mediaSession.setActionHandler(action, (details) => {
          logEvent(`AVRCP:${action}`, details?.seekOffset ? `offset=${details.seekOffset}` : "received");
          handler(details);
        });
      } catch {
        // Some browsers don't support every action
      }
    };

    bind("nexttrack", () => {
      if (!state.running) return;
      handleGood("headphone");
    });

    bind("previoustrack", () => {
      if (!state.running) return;
      handleAgain("headphone");
    });

    bind("play", () => handleHeadphoneTap("play"));
    bind("pause", () => handleHeadphoneTap("pause"));

    // Some headsets map long-swipe / hold to seekforward/seekbackward
    bind("seekforward", () => {
      if (state.running) handleGood("headphone-seek");
    });
    bind("seekbackward", () => {
      if (state.running) handleAgain("headphone-seek");
    });
  }

  function handleHeadphoneTap(sourceAction) {
    if (!state.running) return;
    const mode = el.tapModeSelect.value;

    if (mode === "reveal") {
      // Keep silent audio alive so iOS/Android doesn't relinquish AVRCP control
      if (state.silentAudio && state.silentAudio.paused) {
        state.silentAudio.play().catch(() => {});
      }
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "playing";
      }
      handleRevealOrReplay("headphone-tap");
    } else {
      if (sourceAction === "pause" || !state.paused) {
        setPaused(true);
      } else {
        setPaused(false);
      }
    }
  }

  // --- Deck Loading ---
  function parseCustomDeck(raw) {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.includes("\t") ? line.split("\t") : line.split("|");
        return {
          en: (parts[0] || "").trim(),
          zh: (parts[1] || parts[0] || "").trim(),
          py: (parts[2] || "").trim(),
        };
      })
      .filter((c) => c.en && c.zh);
  }

  function getSelectedDeck() {
    const key = el.deckSelect.value;
    if (key === "custom") {
      const parsed = parseCustomDeck(el.customDeckInput.value);
      if (parsed.length) return parsed;
      logEvent("DECK", "Custom deck empty — falling back to Audio-First Recall");
      return DECKS.recall.map((c) => ({ ...c }));
    }
    return (DECKS[key] || DECKS.recall).map((c) => ({ ...c }));
  }

  // --- Drill Engine ---
  function clearThinkTimers() {
    if (state.thinkTimer) {
      clearTimeout(state.thinkTimer);
      state.thinkTimer = null;
    }
    if (state.thinkRaf) {
      cancelAnimationFrame(state.thinkRaf);
      state.thinkRaf = null;
    }
    el.timerBar.style.width = "0%";
  }

  function renderUI() {
    const running = state.running;
    el.startStopBtn.textContent = running ? "Stop Drill" : "Start Drill";
    el.startStopBtn.dataset.running = running ? "true" : "false";
    el.revealBtn.disabled = !running;
    el.againBtn.disabled = !running;
    el.goodBtn.disabled = !running;

    el.sessionBadge.dataset.state = !running ? "idle" : state.paused ? "paused" : "active";
    el.sessionBadge.textContent = !running ? "Idle" : state.paused ? "Paused" : "Listening";

    const phaseMap = {
      idle: "Stopped",
      prompt: "Speaking Prompt",
      thinking: "Your Turn (Speak Aloud)",
      answer: "Answer · Swipe → or ←",
    };
    el.phaseBadge.textContent = state.paused ? "Paused" : (phaseMap[state.phase] || "Idle");

    const remaining = state.queue.length + (state.currentCard ? 1 : 0);
    el.progressText.textContent = running
      ? `Done: ${state.completed} · Left: ${remaining} · Requeued: ${state.againCount}`
      : "Ready";

    el.tapModeLabel.textContent = el.tapModeSelect.value === "reveal"
      ? "Reveal / Replay"
      : "Pause / Resume";
  }

  async function startDrill() {
    const cards = getSelectedDeck();
    state.queue = cards;
    state.completed = 0;
    state.againCount = 0;
    state.running = true;
    state.paused = false;

    ensureAudioCtx();
    primeSpeech();
    await startSilentAudio();
    registerMediaSessionHandlers();
    await syncWakeLock();
    logEvent("SESSION", `Started (${cards.length} cards, deck=${el.deckSelect.value})`);
    nextCard();
  }

  function stopDrill() {
    clearThinkTimers();
    stopSpeech();
    stopSilentAudio();
    state.running = false;
    state.paused = false;
    state.phase = "idle";
    state.currentCard = null;
    syncWakeLock();

    el.promptLabel.textContent = "Session stopped";
    el.promptMain.textContent = "🎧 Tap Start Drill to begin again";
    el.promptPinyin.textContent = "";
    el.promptAnswer.textContent = "";
    renderUI();
    updateMediaMetadata();
    logEvent("SESSION", "Stopped");
  }

  function setPaused(paused) {
    state.paused = paused;
    if (paused) {
      clearThinkTimers();
      stopSpeech();
      if (state.silentAudio) state.silentAudio.pause();
    } else {
      startSilentAudio();
      if (state.currentCard) runCard(state.currentCard);
    }
    syncWakeLock();
    renderUI();
    updateMediaMetadata();
  }

  function nextCard() {
    clearThinkTimers();
    stopSpeech();

    if (!state.queue.length) {
      playTone([523.25, 659.25, 783.99], 0.11, 0.14);
      el.promptLabel.textContent = "Deck complete!";
      el.promptMain.textContent = `Finished ${state.completed} cards`;
      el.promptPinyin.textContent = `Requeued ${state.againCount} time(s)`;
      el.promptAnswer.textContent = "很好！";
      state.currentCard = null;
      state.running = false;
      state.phase = "idle";
      stopSilentAudio();
      syncWakeLock();
      renderUI();
      updateMediaMetadata();
      logEvent("SESSION", `Completed ${state.completed} cards`);
      return;
    }

    state.currentCard = state.queue.shift();
    runCard(state.currentCard);
  }

  async function runCard(card) {
    if (!state.running || state.paused) return;
    const isListeningFirst = el.deckSelect.value === "listening";

    state.phase = "prompt";
    el.promptLabel.textContent = isListeningFirst ? "Listen & recall meaning" : "Say in Mandarin";
    el.promptMain.textContent = isListeningFirst ? "🔊 Listening…" : card.en;
    el.promptPinyin.textContent = "";
    el.promptAnswer.textContent = "";
    renderUI();
    updateMediaMetadata();

    const rate = parseFloat(el.rateSlider.value) || 0.95;
    const stillActive = isListeningFirst
      ? await speak(card.zh, "zh-CN", rate)
      : await speak(card.en, "en-GB", 1.0);

    if (!stillActive || !state.running || state.paused || state.currentCard !== card) return;

    // Think phase
    state.phase = "thinking";
    renderUI();
    playTone([440], 0.05, 0.06);

    const pauseMs = parseInt(el.pauseSelect.value, 10);
    if (pauseMs > 0) {
      state.thinkDuration = pauseMs;
      state.thinkEndAt = performance.now() + pauseMs;
      const tickBar = () => {
        if (state.phase !== "thinking") return;
        const left = Math.max(0, state.thinkEndAt - performance.now());
        const pct = ((state.thinkDuration - left) / state.thinkDuration) * 100;
        el.timerBar.style.width = `${Math.min(100, pct)}%`;
        if (left > 0) state.thinkRaf = requestAnimationFrame(tickBar);
      };
      state.thinkRaf = requestAnimationFrame(tickBar);

      state.thinkTimer = setTimeout(() => {
        if (state.running && !state.paused && state.currentCard === card) {
          revealAnswer(card, false);
        }
      }, pauseMs);
    } else {
      el.timerBar.style.width = "100%";
    }
  }

  async function revealAnswer(card, slow = false) {
    clearThinkTimers();
    if (!card || !state.running || state.paused) return;

    const isListeningFirst = el.deckSelect.value === "listening";
    state.phase = "answer";
    el.promptLabel.textContent = slow ? "Slow replay (0.75×)" : "Answer";
    el.promptMain.textContent = card.en;
    el.promptPinyin.textContent = card.py;
    el.promptAnswer.textContent = card.zh;
    renderUI();
    updateMediaMetadata();

    const baseRate = parseFloat(el.rateSlider.value) || 0.95;
    const rate = slow ? Math.max(0.65, baseRate - 0.2) : baseRate;

    if (isListeningFirst && !slow) {
      const ok = await speak(card.en, "en-GB", 1.0);
      if (!ok || !state.running || state.currentCard !== card) return;
    }
    await speak(card.zh, "zh-CN", rate);
  }

  function handleGood(source) {
    if (!state.running || !state.currentCard) return;
    playTone([523.25, 659.25], 0.08, 0.12);
    state.completed++;
    logEvent("ACTION", `Got it (${source}) → "${state.currentCard.zh}"`);
    nextCard();
  }

  function handleAgain(source) {
    if (!state.running || !state.currentCard) return;
    const card = state.currentCard;
    playTone([330, 277.18], 0.09, 0.12);
    state.againCount++;

    // Requeue 2 slots ahead so it comes back quickly while fresh
    const insertAt = Math.min(2, state.queue.length);
    state.queue.splice(insertAt, 0, { ...card });
    logEvent("ACTION", `Again + slow replay (${source}) → requeued at +${insertAt + 1}`);

    // Replay slowly right now, then user can swipe forward when ready
    revealAnswer(card, true);
  }

  function handleRevealOrReplay(source) {
    if (!state.running || !state.currentCard) return;
    logEvent("ACTION", `Reveal / Replay (${source})`);
    revealAnswer(state.currentCard, state.phase === "answer");
  }

  // --- UI & Keyboard Listeners ---
  el.startStopBtn.addEventListener("click", () => {
    if (state.running) stopDrill();
    else startDrill();
  });

  el.revealBtn.addEventListener("click", () => handleRevealOrReplay("button"));
  el.goodBtn.addEventListener("click", () => handleGood("button"));
  el.againBtn.addEventListener("click", () => handleAgain("button"));
  el.clearLogBtn.addEventListener("click", () => {
    el.eventLog.innerHTML = "";
  });

  el.rateSlider.addEventListener("input", () => {
    el.rateValue.textContent = `${parseFloat(el.rateSlider.value).toFixed(2)}×`;
  });

  el.tapModeSelect.addEventListener("change", renderUI);
  el.wakeLockCheck.addEventListener("change", syncWakeLock);

  el.deckSelect.addEventListener("change", () => {
    if (el.deckSelect.value === "custom") {
      el.customDeckDetails.open = true;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.matches("textarea, input, select")) return;
    if (!state.running) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleGood("keyboard");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleAgain("keyboard");
    } else if (e.code === "Space") {
      e.preventDefault();
      handleRevealOrReplay("keyboard");
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncWakeLock();
    }
  });

  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
  }

  renderUI();
})();
