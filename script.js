const MORSE_MAP = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....",
  I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.",
  Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", ".": ".-.-.-",
  ",": "--..--", "?": "..--..", "/": "-..-.", "-": "-....-", "(": "-.--.",
  ")": "-.--.-", " ": "/"
};

const MORSE_REVERSE = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([key, value]) => [value, key])
);

const THREAT_RULES = [
  { pattern: /\bATTACK\b|\bFIRE\b|\bSTRIKE\b|\bAMBUSH\b/, severity: "High", reason: "Offensive action language detected.", action: "Elevate to tactical command and prepare immediate countermeasure alert." },
  { pattern: /\bDRONE\b|\bMISSILE\b|\bBOMB\b|\bARTILLERY\b/, severity: "High", reason: "Weapons or aerial platform reference detected.", action: "Notify air defence and ISR coordination desk for rapid verification." },
  { pattern: /\bCONVOY\b|\bMOVING\b|\bGRID\s*\d+\b|\bRIDGE\b|\bNORTH\b|\bSOUTH\b|\bEAST\b|\bWEST\b/, severity: "Medium", reason: "Movement or location marker detected.", action: "Track route, compare with existing movement intelligence, and monitor for escalation." },
  { pattern: /\bSUPPLY\b|\bAMMO\b|\bFUEL\b|\bRTB\b|\bLZ\b/, severity: "Low", reason: "Logistics or recovery language detected.", action: "Archive for pattern analysis and continue passive monitoring." }
];

const SCENARIO_CONFIG = {
  "ATTACK AT DAWN": {
    mode: "voice",
    sourceClass: "Hostile command net",
    source: "Forward Patrol Net",
    language: "English",
    sector: "Northern Ridge",
    frequency: 642,
    confidence: 0.94,
    translation: "Enemy attack planned at first light. Probable coordinated assault window before sunrise.",
    advisory: "Raise readiness at ridge checkpoints, push counter-surveillance assets, and alert quick reaction teams.",
    summary: "Intercept indicates planned hostile action timed for first light with likely intent to exploit reduced visibility.",
    recommendation: "Escalate to high-priority threat bulletin and trigger defensive prep for dawn window."
  },
  "DRONE OVER RIDGE": {
    mode: "voice",
    sourceClass: "Air surveillance channel",
    source: "Air Recon Relay",
    language: "English",
    sector: "Northern Ridge",
    frequency: 701,
    confidence: 0.91,
    translation: "Drone sighted above ridge position. Airborne surveillance asset may be adjusting observation track.",
    advisory: "Reduce visible movement, review concealment discipline, and verify if own drone inventory matches contact.",
    summary: "Traffic suggests persistent aerial observation over elevated terrain, possibly preparing for follow-on cueing.",
    recommendation: "Task counter-drone watch and maintain concealment while confirming air picture."
  },
  "CONVOY MOVING EAST GRID 27": {
    mode: "voice",
    sourceClass: "Ground logistics relay",
    source: "Border Listening Post",
    language: "Mixed Tactical Slang",
    sector: "Eastern Corridor",
    frequency: 588,
    confidence: 0.88,
    translation: "Vehicle convoy moving eastbound. Reference grid 27 flagged for attention.",
    advisory: "Cross-check route with map overlays, update movement board, and flag grid 27 for persistent watch.",
    summary: "Intercept points to organised ground movement through the eastern corridor with a location callout worth monitoring.",
    recommendation: "Maintain medium alert and continue collection for destination, size, and escort indicators."
  }
};

const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition || null;

const ui = {
  systemStatus: document.getElementById("systemStatus"),
  missionClock: document.getElementById("missionClock"),
  sessionLabel: document.getElementById("sessionLabel"),
  startMicBtn: document.getElementById("startMicBtn"),
  stopBtn: document.getElementById("stopBtn"),
  speakBtn: document.getElementById("speakBtn"),
  audioFileInput: document.getElementById("audioFileInput"),
  audioPlayer: document.getElementById("audioPlayer"),
  modeSelect: document.getElementById("modeSelect"),
  sourceSelect: document.getElementById("sourceSelect"),
  languageSelect: document.getElementById("languageSelect"),
  sectorSelect: document.getElementById("sectorSelect"),
  thresholdInput: document.getElementById("thresholdInput"),
  thresholdValue: document.getElementById("thresholdValue"),
  minToneInput: document.getElementById("minToneInput"),
  minToneValue: document.getElementById("minToneValue"),
  clearBtn: document.getElementById("clearBtn"),
  morseOutput: document.getElementById("morseOutput"),
  textOutput: document.getElementById("textOutput"),
  translationOutput: document.getElementById("translationOutput"),
  voiceOutput: document.getElementById("voiceOutput"),
  advisoryOutput: document.getElementById("advisoryOutput"),
  summaryOutput: document.getElementById("summaryOutput"),
  recommendationOutput: document.getElementById("recommendationOutput"),
  alertsOutput: document.getElementById("alertsOutput"),
  feedOutput: document.getElementById("feedOutput"),
  packetOutput: document.getElementById("packetOutput"),
  freqStat: document.getElementById("freqStat"),
  wpmStat: document.getElementById("wpmStat"),
  confidenceStat: document.getElementById("confidenceStat"),
  confidenceReason: document.getElementById("confidenceReason"),
  threatStat: document.getElementById("threatStat"),
  priorityReason: document.getElementById("priorityReason"),
  sourceClassStat: document.getElementById("sourceClassStat"),
  languageStat: document.getElementById("languageStat"),
  actionStat: document.getElementById("actionStat"),
  actionDetail: document.getElementById("actionDetail"),
  profileMode: document.getElementById("profileMode"),
  profileSource: document.getElementById("profileSource"),
  profileLanguage: document.getElementById("profileLanguage"),
  profileSector: document.getElementById("profileSector"),
  profileState: document.getElementById("profileState"),
  profileBanner: document.getElementById("profileBanner"),
  capabilityBanner: document.getElementById("capabilityBanner"),
  energyCanvas: document.getElementById("energyCanvas"),
  timelineCanvas: document.getElementById("timelineCanvas")
};

const state = {
  audioContext: null,
  analyser: null,
  sourceNode: null,
  mediaElementSource: null,
  stream: null,
  recognition: null,
  recognitionActive: false,
  rafId: null,
  clockId: null,
  feedCounter: 0,
  packetCounter: 0,
  lastFrameTime: 0,
  toneActive: false,
  toneStartedAt: 0,
  silenceStartedAt: 0,
  currentSymbol: "",
  rawMorse: "",
  decodedText: "",
  translatedText: "",
  durations: [],
  energyHistory: [],
  timelineHistory: [],
  feedItems: [],
  packetItems: [],
  estimatedUnit: 120,
  detectedFrequency: 0,
  confidence: 0,
  threshold: 120,
  minToneMs: 70,
  lastGapMarker: "",
  sourceClass: "Unknown",
  advisory: "No advisory generated.",
  summary: "No intercept summary available.",
  recommendation: "Awaiting decoded traffic before recommending action.",
  spokenOutput: "No spoken output yet.",
  sessionLabel: "No active intercept",
  recognitionErrorCount: 0,
  recognitionFailed: false
};

function tickClock() {
  const now = new Date();
  ui.missionClock.textContent = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata"
  }) + " IST";
}

function updateStatus(text, sessionText = state.sessionLabel) {
  state.sessionLabel = sessionText;
  ui.systemStatus.textContent = text;
  ui.sessionLabel.textContent = sessionText;
}

function getSelectedProfile() {
  return {
    mode: ui.modeSelect.value,
    source: ui.sourceSelect.value,
    language: ui.languageSelect.value,
    sector: ui.sectorSelect.value
  };
}

function modeLabel(value) {
  return value === "voice" ? "Voice communications" : "Morse / tone signal";
}

function syncProfileCard(signalStateText) {
  const profile = getSelectedProfile();
  ui.profileMode.textContent = modeLabel(profile.mode);
  ui.profileSource.textContent = profile.source;
  ui.profileLanguage.textContent = profile.language;
  ui.profileSector.textContent = profile.sector;
  ui.profileState.textContent = signalStateText;
  ui.languageStat.textContent = `Language: ${profile.language}`;
  ui.capabilityBanner.textContent = profile.mode === "voice"
    ? "Voice mode uses browser speech recognition for live spoken interception."
    : "Tone mode uses the adaptive Morse decoder for single-tone signal traffic.";
}

function setMetrics() {
  ui.freqStat.textContent = state.detectedFrequency ? `${Math.round(state.detectedFrequency)} Hz` : "-- Hz";
  ui.wpmStat.textContent = state.estimatedUnit
    ? `${Math.max(5, Math.min(45, Math.round(1200 / state.estimatedUnit)))} WPM`
    : "-- WPM";
  ui.confidenceStat.textContent = `${Math.round(state.confidence * 100)}%`;

  if (ui.modeSelect.value === "voice") {
    ui.confidenceReason.textContent = state.confidence > 0.65
      ? "Voice transcript is stable"
      : "Listening for clearer speech";
  } else {
    ui.confidenceReason.textContent = state.confidence > 0.82
      ? "Stable timing lock"
      : state.confidence > 0.48
        ? "Partial lock, continue monitoring"
        : "Awaiting stronger signal definition";
  }

  ui.sourceClassStat.textContent = state.sourceClass;
  ui.actionDetail.textContent = state.recommendation;
}

function addFeed(title, copy, tone = "neutral") {
  state.feedCounter += 1;
  state.feedItems.unshift({
    id: state.feedCounter,
    time: new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata"
    }),
    title,
    copy,
    tone
  });
  state.feedItems = state.feedItems.slice(0, 8);
  renderFeed();
}

function addPacket(title, copy, badge) {
  state.packetCounter += 1;
  state.packetItems.unshift({ id: state.packetCounter, title, copy, badge });
  state.packetItems = state.packetItems.slice(0, 8);
  renderPackets();
}

function renderFeed() {
  ui.feedOutput.innerHTML = state.feedItems.map((item) => `
    <article class="feed-item">
      <div class="feed-top">
        <span>${item.time}</span>
        <span>${item.tone.toUpperCase()}</span>
      </div>
      <div class="feed-title">${item.title}</div>
      <div class="feed-copy">${item.copy}</div>
    </article>
  `).join("");
}

function renderPackets() {
  ui.packetOutput.innerHTML = state.packetItems.map((item) => `
    <article class="packet-item">
      <div class="packet-top">
        <span class="packet-badge">${item.badge}</span>
        <span>Packet ${item.id}</span>
      </div>
      <div class="packet-title">${item.title}</div>
      <div class="packet-copy">${item.copy}</div>
    </article>
  `).join("");
}

function resetOutputs() {
  state.toneActive = false;
  state.toneStartedAt = 0;
  state.silenceStartedAt = 0;
  state.currentSymbol = "";
  state.rawMorse = "";
  state.decodedText = "";
  state.translatedText = "";
  state.durations = [];
  state.energyHistory = [];
  state.timelineHistory = [];
  state.confidence = 0;
  state.detectedFrequency = 0;
  state.lastGapMarker = "";
  state.sourceClass = "Unknown";
  state.advisory = "No advisory generated.";
  state.summary = "No intercept summary available.";
  state.recommendation = "Awaiting decoded traffic before recommending action.";
  state.spokenOutput = "No spoken output yet.";
  state.recognitionErrorCount = 0;
  state.recognitionFailed = false;
  state.feedItems = [];
  state.packetItems = [];
  state.feedCounter = 0;
  state.packetCounter = 0;
  ui.morseOutput.textContent = "Waiting for signal...";
  ui.textOutput.textContent = "No transcription yet.";
  ui.translationOutput.textContent = "No translation yet.";
  ui.voiceOutput.textContent = state.spokenOutput;
  ui.advisoryOutput.textContent = state.advisory;
  ui.summaryOutput.textContent = state.summary;
  ui.recommendationOutput.textContent = state.recommendation;
  ui.alertsOutput.innerHTML = '<div class="alert neutral">No active threat indicators.</div>';
  ui.threatStat.textContent = "Low";
  ui.priorityReason.textContent = "No active intercept.";
  ui.actionStat.textContent = "Stand by";
  ui.actionDetail.textContent = "No field advisory generated.";
  ui.sourceClassStat.textContent = "Unknown";
  ui.profileBanner.textContent = "No intercept loaded. Start live voice interception, upload a file, or run a demo traffic pattern.";
  syncProfileCard("Standby");
  renderFeed();
  renderPackets();
  setMetrics();
  drawEnergyChart();
  drawTimelineChart();
}

function buildTranslation(text) {
  if (!text) {
    return "";
  }

  if (SCENARIO_CONFIG[text]) {
    return SCENARIO_CONFIG[text].translation;
  }

  let translated = text;
  translated = translated.replace(/\bGRID (\d+)\b/g, "Reference grid $1 flagged for attention.");
  translated = translated.replace(/\bRTB\b/g, "Return to base.");
  translated = translated.replace(/\bLZ\b/g, "Landing zone.");
  translated = translated.replace(/\bASAP\b/g, "Immediate action required.");

  if (translated === text) {
    translated = `${text}. Translation layer found no coded replacements.`;
  }

  return translated;
}

function deriveSummary(text, translation) {
  if (!text) {
    return "No intercept summary available.";
  }
  if (SCENARIO_CONFIG[text]) {
    return SCENARIO_CONFIG[text].summary;
  }
  return `Decoded traffic reads "${text}" with translated interpretation: ${translation}`;
}

function deriveAdvisory(text) {
  if (!text) {
    return "No advisory generated.";
  }
  if (SCENARIO_CONFIG[text]) {
    return SCENARIO_CONFIG[text].advisory;
  }
  if (/\bATTACK\b|\bAMBUSH\b|\bSTRIKE\b/.test(text)) {
    return "Raise local alert, validate source, and notify command with immediate priority.";
  }
  if (/\bDRONE\b|\bMISSILE\b|\bARTILLERY\b/.test(text)) {
    return "Confirm aerial or indirect fire threat and alert relevant defensive teams.";
  }
  if (/\bCONVOY\b|\bMOVING\b|\bGRID\b/.test(text)) {
    return "Track movement corridor and compare location callouts with surveillance overlays.";
  }
  return "Continue monitoring and store traffic for analyst review.";
}

function deriveSourceClass(text) {
  if (SCENARIO_CONFIG[text]) {
    return SCENARIO_CONFIG[text].sourceClass;
  }
  if (/\bDRONE\b|\bMISSILE\b/.test(text)) {
    return "Air surveillance channel";
  }
  if (/\bCONVOY\b|\bSUPPLY\b|\bFUEL\b/.test(text)) {
    return "Ground logistics relay";
  }
  if (/\bATTACK\b|\bFIRE\b|\bAMBUSH\b/.test(text)) {
    return "Hostile command net";
  }
  return ui.modeSelect.value === "voice" ? "Live voice intercept" : "Unclassified signal traffic";
}

function renderThreats(text) {
  if (!text) {
    ui.alertsOutput.innerHTML = '<div class="alert neutral">No active threat indicators.</div>';
    ui.threatStat.textContent = "Low";
    ui.priorityReason.textContent = "No active intercept.";
    ui.actionStat.textContent = "Stand by";
    return;
  }

  const hits = THREAT_RULES.filter((rule) => rule.pattern.test(text));
  ui.alertsOutput.innerHTML = hits.length
    ? hits.map((rule) => `
      <div class="alert ${rule.severity.toLowerCase()}">
        <strong>${rule.severity} priority:</strong> ${rule.reason}
      </div>
    `).join("")
    : '<div class="alert low">Traffic decoded, but no strong threat keywords were found.</div>';

  const dominant = hits[0];
  if (dominant) {
    ui.threatStat.textContent = dominant.severity;
    ui.priorityReason.textContent = dominant.reason;
    ui.actionStat.textContent = dominant.severity === "High" ? "Escalate" : dominant.severity === "Medium" ? "Monitor" : "Archive";
    state.recommendation = SCENARIO_CONFIG[text]?.recommendation || dominant.action;
  } else {
    ui.threatStat.textContent = "Low";
    ui.priorityReason.textContent = "Decoded traffic contains no major threat trigger.";
    ui.actionStat.textContent = "Archive";
    state.recommendation = "Store transcript and continue collection for context.";
  }
  ui.recommendationOutput.textContent = state.recommendation;
}

function renderOutputs() {
  const translation = buildTranslation(state.decodedText);
  state.translatedText = translation;
  state.summary = deriveSummary(state.decodedText, translation);
  state.advisory = deriveAdvisory(state.decodedText);
  state.sourceClass = deriveSourceClass(state.decodedText);
  state.spokenOutput = translation
    ? `Ready for spoken playback: ${translation}`
    : "No spoken output yet.";

  ui.morseOutput.textContent = state.rawMorse || "Waiting for signal...";
  ui.textOutput.textContent = state.decodedText || "No transcription yet.";
  ui.translationOutput.textContent = translation || "No translation yet.";
  ui.voiceOutput.textContent = state.spokenOutput;
  ui.advisoryOutput.textContent = state.advisory;
  ui.summaryOutput.textContent = state.summary;
  ui.recommendationOutput.textContent = state.recommendation;
  ui.profileBanner.textContent = state.summary;
  renderThreats(state.decodedText);
  setMetrics();
}

function updateThresholdViews() {
  state.threshold = Number(ui.thresholdInput.value);
  state.minToneMs = Number(ui.minToneInput.value);
  ui.thresholdValue.textContent = String(state.threshold);
  ui.minToneValue.textContent = String(state.minToneMs);
}

function ensureAudioContext() {
  if (!state.audioContext) {
    state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return state.audioContext;
}

function activateVoiceFallback(errorCode) {
  state.recognitionActive = false;
  state.recognitionFailed = true;

  try {
    if (state.recognition) {
      state.recognition.stop();
    }
  } catch (error) {
    console.debug(error);
  }

  state.recognition = null;
  updateStatus("Voice service unavailable", "Use assisted voice demo flow");
  syncProfileCard("Voice fallback mode");
  ui.translationOutput.textContent = "Live browser speech recognition is unavailable in this session. Use the sample intercept buttons below as assisted live voice traffic.";
  ui.voiceOutput.textContent = "Speech playback still works after a demo or captured transcript is available.";
  ui.profileBanner.textContent = "Voice recognition backend failed. For a reliable presentation, keep voice mode selected and use the sample intercept buttons to simulate live spoken traffic.";
  ui.capabilityBanner.textContent = `Voice recognition reported "${errorCode}". Assisted live voice fallback is active.`;
  addFeed("Voice fallback activated", `Speech service reported ${errorCode}. Switched to assisted live demo mode.`, "warning");
}

function setupSpeechRecognition() {
  if (!SpeechRecognitionClass) {
    return null;
  }

  const recognition = new SpeechRecognitionClass();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  recognition.onresult = (event) => {
    let finalTranscript = "";
    let interimTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0].transcript.trim();
      if (event.results[i].isFinal) {
        finalTranscript += `${transcript} `;
      } else {
        interimTranscript += `${transcript} `;
      }
    }

    if (finalTranscript) {
      state.decodedText = `${state.decodedText} ${finalTranscript}`.trim().replace(/\s+/g, " ");
      addPacket("Voice segment confirmed", finalTranscript.trim(), "VOICE");
      addFeed("Speech captured", `Transcript updated with: ${finalTranscript.trim()}`, "info");
    }

    if (!finalTranscript && interimTranscript) {
      ui.textOutput.textContent = `${state.decodedText}${state.decodedText ? " " : ""}${interimTranscript.trim()}`;
      ui.translationOutput.textContent = "Listening for stable phrase completion...";
      ui.voiceOutput.textContent = "Spoken output will be generated after stable transcription.";
      state.confidence = 0.56;
      setMetrics();
      return;
    }

    if (finalTranscript) {
      state.confidence = 0.86;
      state.detectedFrequency = 0;
      renderOutputs();
      autoSpeakTranslation();
    }
  };

  recognition.onerror = (event) => {
    state.recognitionErrorCount += 1;

    if (event.error === "network") {
      activateVoiceFallback(event.error);
      return;
    }

    if (state.recognitionErrorCount <= 1) {
      addFeed("Voice recognition issue", `Browser reported: ${event.error}`, "warning");
    }
    updateStatus("Voice recognition issue", "Check microphone permission");
  };

  recognition.onend = () => {
    if (state.recognitionActive && !state.recognitionFailed) {
      try {
        recognition.start();
      } catch (error) {
        console.debug(error);
      }
    }
  };

  return recognition;
}

async function startVoiceIntercept() {
  stopAll();
  resetOutputs();
  const profile = getSelectedProfile();

  if (!SpeechRecognitionClass) {
    updateStatus("Voice mode unavailable", "Browser does not support live speech recognition");
    ui.translationOutput.textContent = "This browser does not expose the speech recognition API. Use a Chromium browser for live voice interception.";
    ui.voiceOutput.textContent = "Spoken output unavailable until transcript exists.";
    ui.profileBanner.textContent = "Live voice recognition is not supported in this browser. Use the sample intercept buttons for a presentation-safe fallback.";
    addFeed("Voice mode unavailable", "Speech recognition is not supported in this browser.", "warning");
    return;
  }

  const audioContext = ensureAudioContext();
  await audioContext.resume();
  state.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const source = audioContext.createMediaStreamSource(state.stream);
  attachVoiceAnalyser(source);

  state.recognition = setupSpeechRecognition();
  if (!state.recognition) {
    updateStatus("Voice mode unavailable", "Speech recognition engine missing");
    return;
  }

  state.recognitionActive = true;
  state.recognition.lang = profile.language === "Arabic" ? "ar-SA" : profile.language === "Russian" ? "ru-RU" : "en-US";
  state.recognition.start();

  if (state.recognitionFailed) {
    return;
  }

  updateStatus("Voice intercept active", `${profile.source} live voice channel`);
  syncProfileCard("Listening to speech");
  state.sourceClass = "Live voice intercept";
  state.confidence = 0.42;
  setMetrics();
  addFeed("Voice intercept started", `Listening for spoken traffic on ${profile.source} in ${profile.sector}.`, "info");
}

async function startToneIntercept() {
  stopAll();
  resetOutputs();
  const profile = getSelectedProfile();
  const audioContext = ensureAudioContext();
  await audioContext.resume();
  state.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const source = audioContext.createMediaStreamSource(state.stream);
  attachToneAnalyser(source);
  updateStatus("Tone intercept active", `${profile.source} tone channel`);
  syncProfileCard("Monitoring tone signal");
  state.sourceClass = "Live tone intercept";
  addFeed("Tone intercept started", `Listening for Morse-like signal traffic on ${profile.source}.`, "info");
}

function attachVoiceAnalyser(sourceNode) {
  if (state.analyser) {
    state.analyser.disconnect();
  }

  const audioContext = ensureAudioContext();
  state.analyser = audioContext.createAnalyser();
  state.analyser.fftSize = 1024;
  state.analyser.smoothingTimeConstant = 0.65;
  sourceNode.connect(state.analyser);
  state.sourceNode = sourceNode;
  monitorVoiceSignal();
}

function attachToneAnalyser(sourceNode) {
  if (state.analyser) {
    state.analyser.disconnect();
  }

  const audioContext = ensureAudioContext();
  state.analyser = audioContext.createAnalyser();
  state.analyser.fftSize = 2048;
  state.analyser.smoothingTimeConstant = 0.55;
  sourceNode.connect(state.analyser);
  state.sourceNode = sourceNode;
  state.lastFrameTime = performance.now();
  monitorToneSignal();
}

function monitorVoiceSignal() {
  cancelAnimationFrame(state.rafId);
  const timeData = new Uint8Array(state.analyser.fftSize);

  const tick = () => {
    if (!state.analyser) {
      return;
    }

    state.analyser.getByteTimeDomainData(timeData);
    let total = 0;
    for (let i = 0; i < timeData.length; i += 1) {
      total += Math.abs(timeData[i] - 128);
    }

    const activity = total / timeData.length;
    state.energyHistory.push(Math.min(255, activity * 5));
    state.timelineHistory.push(activity > 8 ? 1 : 0);
    if (state.energyHistory.length > 180) {
      state.energyHistory.shift();
    }
    if (state.timelineHistory.length > 180) {
      state.timelineHistory.shift();
    }

    state.confidence = Math.max(state.confidence, Math.min(0.82, activity / 35));
    drawEnergyChart();
    drawTimelineChart();
    setMetrics();
    state.rafId = requestAnimationFrame(tick);
  };

  state.rafId = requestAnimationFrame(tick);
}

function monitorToneSignal() {
  cancelAnimationFrame(state.rafId);
  const freqData = new Uint8Array(state.analyser.frequencyBinCount);
  const sampleRate = state.audioContext.sampleRate;

  const tick = (time) => {
    if (!state.analyser) {
      return;
    }

    state.analyser.getByteFrequencyData(freqData);

    let dominantIndex = 0;
    let dominantValue = 0;
    const lowBin = Math.floor(250 * freqData.length * 2 / sampleRate);
    const highBin = Math.min(freqData.length - 1, Math.floor(1400 * freqData.length * 2 / sampleRate));

    for (let i = lowBin; i <= highBin; i += 1) {
      if (freqData[i] > dominantValue) {
        dominantValue = freqData[i];
        dominantIndex = i;
      }
    }

    const frequency = dominantIndex * sampleRate / state.analyser.fftSize;
    const frameDelta = time - state.lastFrameTime || 16;
    state.lastFrameTime = time;
    state.detectedFrequency = Number.isFinite(frequency) ? frequency : state.detectedFrequency;

    state.energyHistory.push(dominantValue);
    state.timelineHistory.push(dominantValue >= state.threshold ? 1 : 0);
    if (state.energyHistory.length > 180) {
      state.energyHistory.shift();
    }
    if (state.timelineHistory.length > 180) {
      state.timelineHistory.shift();
    }

    processToneState(dominantValue >= state.threshold, frameDelta);
    state.confidence = Math.max(0, Math.min(1, (dominantValue - state.threshold + 40) / 120));
    setMetrics();
    drawEnergyChart();
    drawTimelineChart();
    state.rafId = requestAnimationFrame(tick);
  };

  state.rafId = requestAnimationFrame(tick);
}

function processToneState(isTone, frameDelta) {
  const now = performance.now();

  if (isTone && !state.toneActive) {
    const silenceDuration = state.silenceStartedAt ? now - state.silenceStartedAt : 0;
    classifyGap(silenceDuration);
    state.toneActive = true;
    state.toneStartedAt = now;
  } else if (!isTone && state.toneActive) {
    const toneDuration = now - state.toneStartedAt;
    state.toneActive = false;
    state.silenceStartedAt = now;
    classifyTone(toneDuration);
  } else if (!isTone && state.silenceStartedAt) {
    classifyGap(now - state.silenceStartedAt, true);
  }

  if (frameDelta > 0 && frameDelta < 1000) {
    state.estimatedUnit = Math.max(50, Math.min(240, state.estimatedUnit));
  }
}

function classifyTone(durationMs) {
  if (durationMs < state.minToneMs) {
    return;
  }

  state.durations.push(durationMs);
  if (state.durations.length > 30) {
    state.durations.shift();
  }

  state.estimatedUnit = state.durations.length === 1
    ? Math.min(durationMs, 120)
    : Math.min(...state.durations);

  const symbol = durationMs < state.estimatedUnit * 2.2 ? "." : "-";
  state.lastGapMarker = "";
  state.currentSymbol += symbol;
  state.rawMorse += symbol;
  renderOutputs();
}

function classifyGap(durationMs, isOngoing = false) {
  if (!durationMs || state.rawMorse.length === 0) {
    return;
  }

  const unit = state.estimatedUnit || 120;
  if (durationMs >= unit * 6) {
    commitCurrentSymbol();
    if (!isOngoing && state.lastGapMarker !== "/") {
      if (!state.decodedText.endsWith(" ")) {
        state.decodedText += " ";
      }
      state.rawMorse += " / ";
      state.lastGapMarker = "/";
      addPacket("Word boundary confirmed", `Decoded phrase so far: ${state.decodedText.trim() || "pending"}`, "SPACE");
      renderOutputs();
    }
    state.silenceStartedAt = performance.now();
  } else if (durationMs >= unit * 2.5 && !isOngoing && state.lastGapMarker !== " ") {
    commitCurrentSymbol();
    state.rawMorse += " ";
    state.lastGapMarker = " ";
    addPacket("Character resolved", `Transcript now reads: ${state.decodedText || "pending"}`, "CHAR");
    renderOutputs();
  }
}

function commitCurrentSymbol() {
  if (!state.currentSymbol) {
    return;
  }
  const decodedChar = MORSE_REVERSE[state.currentSymbol] || "[?]";
  state.decodedText += decodedChar;
  state.currentSymbol = "";
}

function stopAll() {
  cancelAnimationFrame(state.rafId);
  state.rafId = null;

  if (state.recognition) {
    state.recognitionActive = false;
    try {
      state.recognition.stop();
    } catch (error) {
      console.debug(error);
    }
    state.recognition = null;
  }

  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
  }

  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }

  if (ui.audioPlayer) {
    ui.audioPlayer.pause();
    ui.audioPlayer.currentTime = 0;
    ui.audioPlayer.hidden = true;
  }

  if (state.sourceNode) {
    try {
      state.sourceNode.disconnect();
    } catch (error) {
      console.debug(error);
    }
    state.sourceNode = null;
  }

  if (state.analyser) {
    try {
      state.analyser.disconnect();
    } catch (error) {
      console.debug(error);
    }
    state.analyser = null;
  }

  updateStatus("System idle", "No active intercept");
  syncProfileCard("Standby");
}

function applyScenarioConfig(message) {
  const config = SCENARIO_CONFIG[message];
  if (!config) {
    return;
  }

  ui.modeSelect.value = config.mode;
  ui.sourceSelect.value = config.source;
  ui.languageSelect.value = config.language;
  ui.sectorSelect.value = config.sector;
  syncProfileCard("Scenario loaded");
  state.sourceClass = config.sourceClass;
  state.detectedFrequency = config.frequency;
  state.confidence = config.confidence;
  state.advisory = config.advisory;
  state.summary = config.summary;
  state.recommendation = config.recommendation;
  ui.profileBanner.textContent = config.summary;
}

function autoSpeakTranslation() {
  if (!state.translatedText || !window.speechSynthesis) {
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(state.translatedText);
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.onstart = () => {
    ui.voiceOutput.textContent = `Speaking: ${state.translatedText}`;
  };
  utterance.onend = () => {
    ui.voiceOutput.textContent = `Spoken output complete: ${state.translatedText}`;
  };
  window.speechSynthesis.speak(utterance);
}

function simulateDemo(message) {
  stopAll();
  resetOutputs();
  applyScenarioConfig(message);
  const assistedVoiceMode = ui.modeSelect.value === "voice";
  updateStatus(assistedVoiceMode ? "Running assisted voice intercept" : "Running demo intercept", `${message} scenario`);
  syncProfileCard(assistedVoiceMode ? "Assisted voice playback" : "Scenario playback");

  const config = SCENARIO_CONFIG[message];
  if (config) {
    addFeed(assistedVoiceMode ? "Assisted voice sample loaded" : "Scenario loaded", `Routing ${config.sourceClass.toLowerCase()} traffic from ${config.source}.`, "info");
  }

  const words = message.split(" ");
  let index = 0;

  const step = () => {
    if (index >= words.length) {
      state.confidence = config?.confidence || 0.9;
      state.detectedFrequency = config?.frequency || 0;
      renderOutputs();
      autoSpeakTranslation();
      updateStatus(assistedVoiceMode ? "Assisted voice intercept complete" : "Demo intercept complete", `${message} scenario complete`);
      addFeed("Assessment generated", state.recommendation, ui.threatStat.textContent.toLowerCase());
      return;
    }

    const nextWord = words[index];
    state.decodedText = `${state.decodedText} ${nextWord}`.trim();
    state.rawMorse = ui.modeSelect.value === "tone"
      ? state.rawMorse
      : "VOICE SEGMENT LOCKED";
    state.confidence = Math.min(0.92, 0.45 + ((index + 1) / words.length) * 0.45);
    state.timelineHistory.push(1);
    state.energyHistory.push(190 - index * 12);
    if (state.timelineHistory.length > 180) {
      state.timelineHistory.shift();
    }
    if (state.energyHistory.length > 180) {
      state.energyHistory.shift();
    }
    renderOutputs();
    drawEnergyChart();
    drawTimelineChart();
    addPacket("Voice segment confirmed", nextWord, "VOICE");
    index += 1;
    setTimeout(step, 650);
  };

  step();
}

function drawEnergyChart() {
  const ctx = ui.energyCanvas.getContext("2d");
  const { width, height } = ui.energyCanvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(7, 17, 26, 0.96)";
  ctx.fillRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "rgba(80, 224, 177, 0.95)");
  gradient.addColorStop(1, "rgba(123, 179, 214, 0.15)");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 3;
  ctx.beginPath();

  state.energyHistory.forEach((value, index) => {
    const x = (index / Math.max(1, state.energyHistory.length - 1)) * width;
    const y = height - (value / 255) * (height - 24) - 12;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  const thresholdY = height - (state.threshold / 255) * (height - 24) - 12;
  ctx.strokeStyle = "rgba(246, 190, 99, 0.72)";
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(0, thresholdY);
  ctx.lineTo(width, thresholdY);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTimelineChart() {
  const ctx = ui.timelineCanvas.getContext("2d");
  const { width, height } = ui.timelineCanvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(7, 17, 26, 0.96)";
  ctx.fillRect(0, 0, width, height);
  const barWidth = width / Math.max(1, state.timelineHistory.length);
  state.timelineHistory.forEach((value, index) => {
    ctx.fillStyle = value ? "rgba(123, 179, 214, 0.95)" : "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(index * barWidth, value ? 8 : height - 20, Math.max(1, barWidth - 1), value ? height - 14 : 12);
  });
}

function initSelectSync() {
  [ui.modeSelect, ui.sourceSelect, ui.languageSelect, ui.sectorSelect].forEach((element) => {
    element.addEventListener("change", () => syncProfileCard(ui.profileState.textContent));
  });
}

async function startSelectedMode() {
  if (ui.modeSelect.value === "voice") {
    await startVoiceIntercept();
  } else {
    await startToneIntercept();
  }
}

ui.thresholdInput.addEventListener("input", updateThresholdViews);
ui.minToneInput.addEventListener("input", updateThresholdViews);

ui.startMicBtn.addEventListener("click", async () => {
  try {
    await startSelectedMode();
  } catch (error) {
    updateStatus("Microphone unavailable", "Permission or device issue");
    ui.translationOutput.textContent = "Microphone access failed. Check browser permission or audio device.";
    ui.voiceOutput.textContent = "Spoken output unavailable until a transcript exists.";
    ui.profileBanner.textContent = "Microphone access failed. For a presentation-safe flow, keep voice mode selected and use the sample intercept buttons.";
    addFeed("Microphone unavailable", "Live monitoring could not start. Check browser permission or audio device.", "warning");
  }
});

ui.stopBtn.addEventListener("click", () => {
  stopAll();
  addFeed("Monitoring stopped", "Operator ended current intercept session.", "neutral");
});

ui.speakBtn.addEventListener("click", () => {
  if (!state.translatedText) {
    ui.voiceOutput.textContent = "Nothing to speak yet. Capture or demo an intercept first.";
    return;
  }
  autoSpeakTranslation();
});

ui.clearBtn.addEventListener("click", () => {
  stopAll();
  resetOutputs();
});

ui.audioFileInput.addEventListener("change", (event) => {
  const [file] = event.target.files || [];
  if (!file) {
    return;
  }

  stopAll();
  resetOutputs();
  updateStatus(`Analysing file: ${file.name}`, "Offline file decode");
  syncProfileCard("Offline analysis");
  addFeed("Audio file loaded", `Running offline decode on ${file.name}.`, "info");
  ui.translationOutput.textContent = "Offline upload is available for audio review, but live speech transcription works through microphone mode.";
  ui.voiceOutput.textContent = "Use microphone voice mode or a demo scenario for spoken output.";
});

document.querySelectorAll(".demo-btn").forEach((button) => {
  button.addEventListener("click", () => simulateDemo(button.dataset.demo));
});

tickClock();
state.clockId = setInterval(tickClock, 1000);
initSelectSync();
updateThresholdViews();
resetOutputs();
