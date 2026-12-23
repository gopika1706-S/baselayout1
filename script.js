const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuOverlay = document.getElementById("menu-overlay");
const hudOverlay = document.getElementById("hud-overlay");
const startBtn = document.getElementById("start-btn");
const continueBtn = document.getElementById("continue-btn");
const saveBtn = document.getElementById("save-btn");
const saveStatus = document.getElementById("save-status");
const muteBtn = document.getElementById("mute-btn");
const volumeSlider = document.getElementById("volume-slider");
const pauseBtn = document.getElementById("pause-btn");
const restartBtn = document.getElementById("restart-btn");
const backBtn = document.getElementById("back-btn");
const levelCards = document.querySelectorAll(".level-card");
const selectedLevelLabel = document.getElementById("selected-level-label");
const hudLevel = document.getElementById("hud-level");
const hudTime = document.getElementById("hud-time");
const hudScore = document.getElementById("hud-score");
const hudTargetWrap = document.getElementById("hud-target-wrap");
const hudTarget = document.getElementById("hud-target");
const hudBonus = document.getElementById("hud-bonus");
const hudSelectedBuilding = document.getElementById("hud-selected-building");
const hudBuildingCount = document.getElementById("hud-building-count");
const victoryOverlay = document.getElementById("victory-overlay");
const victoryTarget = document.getElementById("victory-target");
const victoryScore = document.getElementById("victory-score");
const nextLevelBtn = document.getElementById("next-level-btn");
const overlayRestartBtn = document.getElementById("overlay-restart-btn");
const overlayMenuBtn = document.getElementById("overlay-menu-btn");
const keepPlayingBtn = document.getElementById("keep-playing-btn");
const trainingGuide = document.getElementById("training-guide");
const trainingDismiss = document.getElementById("training-dismiss");
const trainingComplete = document.getElementById("training-complete");
const stepFirst = document.getElementById("step-first");
const stepHousePower = document.getElementById("step-house-power");
const stepFarmStorage = document.getElementById("step-farm-storage");
const buildingList = document.getElementById("building-list");
const selectedBuildingLabel = document.getElementById("selected-building-label");
const rotateBtn = document.getElementById("rotate-btn");
const rotationLabel = document.getElementById("rotation-label");
const buildingInfo = document.getElementById("building-info");
const infoName = document.getElementById("info-name");
const infoRole = document.getElementById("info-role");
const infoDesc = document.getElementById("info-desc");
const infoCost = document.getElementById("info-cost");
const infoOutput = document.getElementById("info-output");
const infoSize = document.getElementById("info-size");

const BUILDINGS = [
  {
    id: "power-plant",
    name: "Power Plant",
    role: "Power",
    color: "#f59e0b",
    secondary: "#fef3c7",
    cost: "100",
    output: "+20 Power",
    size: "1×1",
    description: "Generates electrical energy to keep your base structures running at full efficiency.",
  },
  {
    id: "house",
    name: "House",
    role: "Housing",
    color: "#10b981",
    secondary: "#d1fae5",
    cost: "60",
    output: "+5 Crew",
    size: "1×1",
    description: "Provides shelter for base personnel required to operate nearby facilities.",
  },
  {
    id: "factory",
    name: "Factory",
    role: "Industry",
    color: "#f97316",
    secondary: "#ffedd5",
    cost: "140",
    output: "+12 Materials",
    size: "1×1",
    description: "Processes raw supplies into structural materials for base expansion.",
  },
  {
    id: "farm",
    name: "Farm",
    role: "Food",
    color: "#84cc16",
    secondary: "#ecfccb",
    cost: "75",
    output: "+10 Food",
    size: "1×1",
    description: "Cultivates essential food rations to sustain your growing colony.",
  },
  {
    id: "storage",
    name: "Storage Building",
    role: "Storage",
    color: "#38bdf8",
    secondary: "#e0f2fe",
    cost: "90",
    output: "+50 Capacity",
    size: "1×1",
    description: "Expands warehouse space to safely stockpile excess food and materials.",
  },
];

const ADJACENCY_RULES = [
  { a: "factory", b: "power-plant", points: 18, label: "Overclocked Grid", color: "#fb923c" },
  { a: "house", b: "power-plant", points: 15, label: "Powered Home", color: "#fbbf24" },
  { a: "farm", b: "storage", points: 15, label: "Fresh Storage", color: "#a3e635" },
  { a: "factory", b: "storage", points: 14, label: "Supply Link", color: "#38bdf8" },
  { a: "house", b: "farm", points: 12, label: "Food Access", color: "#34d399" },
  { a: "power-plant", b: "storage", points: 10, label: "Battery Reserve", color: "#facc15" },
  { a: "house", b: "house", points: 8, label: "Neighborhood", color: "#6ee7b7" },
  { a: "farm", b: "farm", points: 8, label: "Harvest Belt", color: "#bef264" },
  { a: "factory", b: "house", points: 6, label: "Workforce Hub", color: "#fdba74" },
];

const ORTHO_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const state = {
  width: 0,
  height: 0,
  gridSize: 48,
  lastTime: 0,
  elapsed: 0,
  mode: "menu", // "menu" | "playing"
  selectedLevel: {
    id: 1,
    name: "Outpost Alpha",
    diff: "Easy",
  },
  selectedBuilding: BUILDINGS[0],
  rotation: 0, // 0, 90, 180, 270 degrees
  hoverCell: null,
  placed: new Map(), // "col,row" -> { col, row, typeId }
  score: 0,
  spentPoints: 0,
  levelCompleted: false,
  levelFailed: false,
  timeRemaining: null, // number in seconds for timed levels, null for unlimited
  buildZone: null, // { minCol, maxCol, minRow, maxRow } or null for full grid
  obstacles: new Set(), // "col,row" keys for static blocked cells
  movingBlockers: [], // [{ startCol, endCol, startRow, endRow, speed, phase, curCol, curRow }]
  ripples: [], // { x, y, color, timer, duration }
  popups: [], // { x, y, text, color, timer, duration }
  warning: null, // { col, row, message, timer, duration }
  nodes: [
    { rx: 0.14, ry: 0.22, label: "RELAY-A" },
    { rx: 0.86, ry: 0.2, label: "RELAY-B" },
    { rx: 0.18, ry: 0.8, label: "TURRET-1" },
    { rx: 0.82, ry: 0.78, label: "TURRET-2" },
    { rx: 0.5, ry: 0.5, label: "CORE", isCore: true },
  ],
};

function drawBuilding(targetCtx, typeId, x, y, size, rotationDeg = 0) {
  const b = BUILDINGS.find((item) => item.id === typeId);
  if (!b) return;

  const pad = size * 0.14;
  const w = size - pad * 2;
  const h = size - pad * 2;
  const left = x + pad;
  const top = y + pad;
  const cx = x + size / 2;
  const cy = y + size / 2;

  targetCtx.save();
  if (rotationDeg) {
    targetCtx.translate(cx, cy);
    targetCtx.rotate((rotationDeg * Math.PI) / 180);
    targetCtx.translate(-cx, -cy);
  }

  // Soft base plate
  targetCtx.fillStyle = "rgba(8, 17, 30, 0.75)";
  targetCtx.strokeStyle = b.color;
  targetCtx.lineWidth = Math.max(1.5, size * 0.045);
  targetCtx.beginPath();
  targetCtx.roundRect(left, top, w, h, size * 0.12);
  targetCtx.fill();
  targetCtx.stroke();

  if (typeId === "power-plant") {
    // Turbine / lightning bolt core
    targetCtx.fillStyle = b.color;
    targetCtx.beginPath();
    targetCtx.moveTo(cx + w * 0.06, top + h * 0.16);
    targetCtx.lineTo(cx - w * 0.2, cy + h * 0.04);
    targetCtx.lineTo(cx + w * 0.02, cy + h * 0.04);
    targetCtx.lineTo(cx - w * 0.06, top + h * 0.84);
    targetCtx.lineTo(cx + w * 0.2, cy - h * 0.04);
    targetCtx.lineTo(cx - w * 0.02, cy - h * 0.04);
    targetCtx.closePath();
    targetCtx.fill();
  } else if (typeId === "house") {
    // Pitched roof
    targetCtx.fillStyle = b.color;
    targetCtx.beginPath();
    targetCtx.moveTo(cx, top + h * 0.16);
    targetCtx.lineTo(left + w * 0.82, cy - h * 0.02);
    targetCtx.lineTo(left + w * 0.18, cy - h * 0.02);
    targetCtx.closePath();
    targetCtx.fill();

    // Walls
    targetCtx.fillStyle = b.secondary;
    targetCtx.fillRect(left + w * 0.25, cy - h * 0.02, w * 0.5, h * 0.36);

    // Door
    targetCtx.fillStyle = "#064e3b";
    targetCtx.fillRect(cx - w * 0.08, cy + h * 0.14, w * 0.16, h * 0.2);
  } else if (typeId === "factory") {
    // Smokestack
    targetCtx.fillStyle = b.secondary;
    targetCtx.fillRect(left + w * 0.64, top + h * 0.18, w * 0.14, h * 0.28);

    // Sawtooth roof + main hall
    targetCtx.fillStyle = b.color;
    targetCtx.beginPath();
    targetCtx.moveTo(left + w * 0.16, top + h * 0.82);
    targetCtx.lineTo(left + w * 0.16, cy - h * 0.04);
    targetCtx.lineTo(left + w * 0.42, top + h * 0.36);
    targetCtx.lineTo(left + w * 0.42, cy - h * 0.04);
    targetCtx.lineTo(left + w * 0.68, top + h * 0.36);
    targetCtx.lineTo(left + w * 0.84, top + h * 0.36);
    targetCtx.lineTo(left + w * 0.84, top + h * 0.82);
    targetCtx.closePath();
    targetCtx.fill();

    // Windows
    targetCtx.fillStyle = b.secondary;
    targetCtx.fillRect(left + w * 0.24, cy + h * 0.12, w * 0.14, h * 0.12);
    targetCtx.fillRect(left + w * 0.46, cy + h * 0.12, w * 0.14, h * 0.12);
  } else if (typeId === "farm") {
    // Crop rows
    targetCtx.strokeStyle = b.color;
    targetCtx.lineWidth = Math.max(2, size * 0.07);
    targetCtx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const ry = top + h * (0.28 + i * 0.22);
      targetCtx.beginPath();
      targetCtx.moveTo(left + w * 0.18, ry);
      targetCtx.lineTo(left + w * 0.82, ry);
      targetCtx.stroke();
    }
  } else if (typeId === "storage") {
    // Warehouse crate blocks
    targetCtx.fillStyle = b.color;
    targetCtx.fillRect(left + w * 0.18, top + h * 0.24, w * 0.64, h * 0.56);

    targetCtx.strokeStyle = b.secondary;
    targetCtx.lineWidth = Math.max(1.5, size * 0.045);
    targetCtx.strokeRect(left + w * 0.26, top + h * 0.34, w * 0.48, h * 0.36);

    // Cross brace
    targetCtx.beginPath();
    targetCtx.moveTo(left + w * 0.26, top + h * 0.52);
    targetCtx.lineTo(left + w * 0.74, top + h * 0.52);
    targetCtx.stroke();
  }

  targetCtx.restore();
}

function updateBuildingInfo(b) {
  selectedBuildingLabel.textContent = `Selected: ${b.name}`;
  if (hudSelectedBuilding) hudSelectedBuilding.textContent = b.name;
  if (hudBuildingCount) hudBuildingCount.textContent = String(BUILDINGS.length);
  buildingInfo.style.setProperty("--info-color", b.color);
  infoName.textContent = b.name;
  infoRole.textContent = b.role;
  infoDesc.textContent = b.description;
  infoCost.textContent = b.cost;
  infoOutput.textContent = b.output;
  infoSize.textContent = b.size;
}

function renderBuildingPanel() {
  buildingList.innerHTML = "";

  BUILDINGS.forEach((b) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "building-card" + (b.id === state.selectedBuilding.id ? " selected" : "");
    btn.style.setProperty("--b-color", b.color);
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(b.id === state.selectedBuilding.id));

    const preview = document.createElement("canvas");
    preview.className = "building-preview";
    preview.width = 44;
    preview.height = 44;
    drawBuilding(preview.getContext("2d"), b.id, 0, 0, 44);

    const name = document.createElement("span");
    name.className = "building-name";
    name.textContent = b.name;

    const role = document.createElement("span");
    role.className = "building-role";
    role.textContent = b.role;

    btn.append(preview, name, role);

    btn.addEventListener("click", () => {
      state.selectedBuilding = b;
      audio.select();
      updateBuildingInfo(b);
      document.querySelectorAll(".building-card").forEach((card) => {
        card.classList.remove("selected");
        card.setAttribute("aria-checked", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-checked", "true");
    });

    buildingList.appendChild(btn);
  });

  updateBuildingInfo(state.selectedBuilding);
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  state.width = rect.width;
  state.height = rect.height;

  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function update(dt) {
  state.elapsed += dt;

  // Continuously update moving blocker positions smoothly
  if (state.mode === "playing" && state.movingBlockers.length > 0) {
    for (const mb of state.movingBlockers) {
      const t = 0.5 - 0.5 * Math.cos(state.elapsed * mb.speed + mb.phase);
      mb.curCol = mb.startCol + (mb.endCol - mb.startCol) * t;
      mb.curRow = mb.startRow + (mb.endRow - mb.startRow) * t;
    }
  }

  // Countdown timer for timed levels (e.g., Level 2)
  if (
    state.mode === "playing" &&
    state.timeRemaining !== null &&
    !state.levelCompleted &&
    !state.levelFailed
  ) {
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (hudTime) {
      hudTime.textContent = formatTime(state.timeRemaining);
      if (state.timeRemaining <= 10) {
        hudTime.style.color = "#f87171";
      } else if (state.timeRemaining <= 30) {
        hudTime.style.color = "#fbbf24";
      } else {
        hudTime.style.color = "";
      }
    }
    if (state.timeRemaining <= 0) {
      state.levelFailed = true;
      showEndOverlay(false);
    }
  }

  if (state.warning) {
    state.warning.timer -= dt;
    if (state.warning.timer <= 0) {
      state.warning = null;
    }
  }
  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const r = state.ripples[i];
    r.timer -= dt;
    if (r.timer <= 0) {
      state.ripples.splice(i, 1);
    }
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.timer -= dt;
    p.y -= 28 * dt;
    if (p.timer <= 0) {
      state.popups.splice(i, 1);
    }
  }
}

function getAdjacencyRule(typeA, typeB) {
  return ADJACENCY_RULES.find(
    (r) => (r.a === typeA && r.b === typeB) || (r.a === typeB && r.b === typeA)
  );
}

function getActiveAdjacencyLinks() {
  const links = [];
  const seen = new Set();

  for (const b of state.placed.values()) {
    for (const [dc, dr] of ORTHO_DIRS) {
      const nb = state.placed.get(cellKey(b.col + dc, b.row + dr));
      if (!nb) continue;

      const pairKey = [cellKey(b.col, b.row), cellKey(nb.col, nb.row)].sort().join("|");
      if (seen.has(pairKey)) continue;

      const rule = getAdjacencyRule(b.typeId, nb.typeId);
      if (rule) {
        seen.add(pairKey);
        links.push({ from: b, to: nb, rule });
      }
    }
  }
  return links;
}

function updateTrainingGuide() {
  if (!trainingGuide) return;
  const links = getActiveAdjacencyLinks();
  const hasPlaced = state.placed.size > 0;
  const hasHousePower = links.some(
    (l) => l.rule.label === "Powered Home"
  );
  const hasFarmStorage = links.some(
    (l) => l.rule.label === "Fresh Storage"
  );

  const setStep = (el, done) => {
    if (!el) return;
    el.classList.toggle("done", done);
    const check = el.querySelector(".step-check");
    if (check) check.textContent = done ? "✓" : "○";
  };

  setStep(stepFirst, hasPlaced);
  setStep(stepHousePower, hasHousePower);
  setStep(stepFarmStorage, hasFarmStorage);

  if (trainingComplete) {
    trainingComplete.classList.toggle("hidden", !(hasPlaced && hasHousePower && hasFarmStorage));
  }
}

const PLACEMENT_POINTS = 10;
const LEVEL_CONFIGS = {
  1: { target: 100, timeLimit: null, zoneCols: null, zoneRows: null },
  2: { target: 220, timeLimit: 90, zoneCols: 10, zoneRows: 6 },
};

function getLevelTarget(id) {
  return LEVEL_CONFIGS[id]?.target ?? null;
}

function showEndOverlay(won) {
  if (!victoryOverlay) return;
  const { id } = state.selectedLevel;
  const target = getLevelTarget(id) ?? 0;

  const badge = victoryOverlay.querySelector(".victory-badge");
  const title = victoryOverlay.querySelector(".victory-title");
  const text = victoryOverlay.querySelector(".victory-text");

  if (badge) badge.textContent = won ? "MISSION COMPLETE" : "TIME EXPIRED";
  if (title) {
    title.textContent = won ? `Level ${id} Cleared!` : `Level ${id} Failed`;
  }
  if (text) {
    text.innerHTML = won
      ? `You reached the target score of <strong>${target}</strong> with a final score of <strong class="accent">${state.score}</strong>.`
      : `Time ran out at <strong class="accent">${state.score}</strong> / <strong>${target}</strong> points. Try again with tighter adjacency combos!`;
  }
  if (nextLevelBtn) {
    if (won && id === 1) {
      nextLevelBtn.querySelector("span").textContent = "Proceed to Level 2 →";
    } else if (won && id === 2) {
      nextLevelBtn.querySelector("span").textContent = "Replay Level 2 ↻";
    } else {
      nextLevelBtn.querySelector("span").textContent = "Retry Level " + id + " ↻";
    }
  }
  if (won) {
    state.mode = "won";
    audio.win();
    saveProgress(false);
  } else {
    state.mode = "lost";
    audio.lose();
  }
  victoryOverlay.classList.remove("hidden");
}

function checkLevelCompletion() {
  const target = getLevelTarget(state.selectedLevel.id);
  if (!target || state.levelCompleted || state.levelFailed) return;
  if (state.score >= target) {
    state.levelCompleted = true;
    showEndOverlay(true);
  }
}

const UPGRADE_COSTS = { 1: 40, 2: 75 }; // cost to upgrade from key -> key+1
const MAX_BUILDING_LEVEL = 3;

function getUpgradeMultiplier(level = 1) {
  return 1 + (level - 1) * 0.5; // Lv1: 1.0x, Lv2: 1.5x, Lv3: 2.0x
}

function getEffectiveLinkPoints(link) {
  const levelA = link.from.level || 1;
  const levelB = link.to.level || 1;
  const mult = Math.max(getUpgradeMultiplier(levelA), getUpgradeMultiplier(levelB));
  return Math.round(link.rule.points * mult);
}

function recalculateScore() {
  const placementPoints = state.placed.size * PLACEMENT_POINTS;
  const links = getActiveAdjacencyLinks();
  const bonusPoints = links.reduce((sum, link) => sum + getEffectiveLinkPoints(link), 0);

  state.score = Math.max(0, placementPoints + bonusPoints - state.spentPoints);

  if (hudScore) {
    hudScore.textContent = String(state.score);
  }
  if (hudBonus) {
    hudBonus.textContent = `+${bonusPoints}`;
  }

  if (state.selectedLevel.id === 1) {
    updateTrainingGuide();
  }
  checkLevelCompletion();
}

function spawnBonusPopup(col, row, text, color) {
  state.popups.push({
    x: col * state.gridSize + state.gridSize / 2,
    y: row * state.gridSize + 6,
    text,
    color,
    timer: 1.6,
    duration: 1.6,
  });
}

function cellKey(col, row) {
  return `${col},${row}`;
}

function isInsideBuildZone(col, row) {
  if (!state.buildZone) return true;
  const { minCol, maxCol, minRow, maxRow } = state.buildZone;
  return col >= minCol && col <= maxCol && row >= minRow && row <= maxRow;
}

function isCellBlockedByMover(col, row) {
  for (const mb of state.movingBlockers) {
    if (Math.round(mb.curCol) === col && Math.round(mb.curRow) === row) {
      return true;
    }
  }
  return false;
}

function isCellOccupied(col, row) {
  const key = cellKey(col, row);
  return state.placed.has(key) || state.obstacles.has(key) || isCellBlockedByMover(col, row);
}

// --- Web Audio API Sound Effects & Ambient Music ---
const audio = {
  ctx: null,
  master: null,
  muted: false,
  volume: 0.5,
  musicTimer: null,
  musicStep: 0,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.startMusic();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : this.volume;
    if (muteBtn) muteBtn.textContent = m ? "🔇" : "🔊";
  },
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && !this.muted) this.master.gain.value = this.volume;
  },
  tone(freq, dur, type = "sine", vol = 0.15, delay = 0) {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },
  select() { this.tone(520, 0.07, "triangle", 0.12); },
  place() { this.tone(330, 0.09, "triangle", 0.16); this.tone(495, 0.14, "sine", 0.14, 0.05); },
  invalid() { this.tone(160, 0.16, "sawtooth", 0.1); this.tone(120, 0.18, "sawtooth", 0.09, 0.06); },
  bonus() { this.tone(587, 0.12, "sine", 0.13); this.tone(880, 0.2, "triangle", 0.13, 0.07); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.32, "triangle", 0.16, i * 0.09));
  },
  lose() {
    [330, 277, 220].forEach((f, i) => this.tone(f, 0.28, "sawtooth", 0.08, i * 0.14));
  },
  startMusic() {
    if (this.musicTimer) return;
    const bass = [110, 110, 130.8, 98, 110, 110, 146.8, 130.8];
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted || state.mode !== "playing") return;
      const freq = bass[this.musicStep % bass.length];
      this.musicStep++;
      this.tone(freq, 0.45, "sine", 0.045);
    }, 650);
  },
};

if (muteBtn) {
  muteBtn.addEventListener("click", () => {
    audio.ensure();
    audio.setMuted(!audio.muted);
  });
}
if (volumeSlider) {
  volumeSlider.addEventListener("input", (e) => {
    audio.ensure();
    audio.setVolume(parseFloat(e.target.value));
    if (audio.muted && parseFloat(e.target.value) > 0) audio.setMuted(false);
  });
}

function triggerWarning(col, row, message) {
  audio.invalid();
  state.warning = {
    col,
    row,
    message,
    timer: 1.4,
    duration: 1.4,
  };
}

function drawGrid() {
  const { width, height, gridSize } = state;

  // Minor grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= width; x += gridSize) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = 0; y <= height; y += gridSize) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();

  // Major sector grid
  const major = gridSize * 4;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
  ctx.beginPath();
  for (let x = 0; x <= width; x += major) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = 0; y <= height; y += major) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();
}

function drawRadar() {
  const { width, height, elapsed } = state;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = Math.min(width, height) * 0.42;

  ctx.save();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 1;

  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, (maxR / 3) * i, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sweeping line
  const angle = elapsed * 0.45;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawTacticalNodes() {
  const { width, height, elapsed, nodes } = state;
  const core = nodes.find((n) => n.isCore);
  const coreX = core.rx * width;
  const coreY = core.ry * height;

  // Supply lines
  ctx.save();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.lineDashOffset = -elapsed * 24;

  for (const node of nodes) {
    if (node.isCore) continue;
    ctx.beginPath();
    ctx.moveTo(coreX, coreY);
    ctx.lineTo(node.rx * width, node.ry * height);
    ctx.stroke();
  }
  ctx.restore();

  // Nodes
  for (const node of nodes) {
    const x = node.rx * width;
    const y = node.ry * height;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.5 + node.rx * 6);

    if (node.isCore) {
      const r = 18 + pulse * 4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#38bdf8";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 9 + pulse * 4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(node.label, x, y + 22);
    }
  }
}

function drawAdjacencyLinks() {
  const links = getActiveAdjacencyLinks();
  if (!links.length) return;

  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 4]);
  ctx.lineDashOffset = -state.elapsed * 22;

  for (const { from, to, rule } of links) {
    const x1 = from.col * state.gridSize + state.gridSize / 2;
    const y1 = from.row * state.gridSize + state.gridSize / 2;
    const x2 = to.col * state.gridSize + state.gridSize / 2;
    const y2 = to.row * state.gridSize + state.gridSize / 2;

    ctx.strokeStyle = rule.color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Small midpoint badge
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(8, 17, 30, 0.92)";
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rule.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = rule.color;
    ctx.font = "700 9px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`+${getEffectiveLinkPoints({ from, to, rule })}`, mx, my + 0.5);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2.5;
  }
  ctx.restore();
}

function drawPopups() {
  if (!state.popups.length) return;
  ctx.save();
  ctx.font = "800 13px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const p of state.popups) {
    const alpha = Math.min(1, p.timer / (p.duration * 0.45));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(8, 17, 30, 0.85)";
    const tw = ctx.measureText(p.text).width;
    ctx.beginPath();
    ctx.roundRect(p.x - tw / 2 - 8, p.y - 11, tw + 16, 22, 6);
    ctx.fill();
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

function drawRipples() {
  if (!state.ripples.length) return;
  ctx.save();
  for (const r of state.ripples) {
    const progress = 1 - r.timer / r.duration;
    const radius = state.gridSize * (0.35 + progress * 0.65);
    const alpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = 2.5 * (1 - progress * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlacedBuildings() {
  for (const b of state.placed.values()) {
    const x = b.col * state.gridSize;
    const y = b.row * state.gridSize;
    const lvl = b.level || 1;

    // Smooth placement pop-in animation
    const age = b.placedAt !== undefined ? state.elapsed - b.placedAt : 1;
    const animDur = 0.22;
    let scale = 1;
    if (age < animDur) {
      const t = age / animDur;
      // Ease-out back overshoot
      scale = 0.5 + 0.5 * (1 - Math.pow(1 - t, 3)) + Math.sin(t * Math.PI) * 0.1;
    }

    ctx.save();
    if (scale !== 1) {
      const cx = x + state.gridSize / 2;
      const cy = y + state.gridSize / 2;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    drawBuilding(ctx, b.typeId, x, y, state.gridSize, b.rotation || 0);
    ctx.restore();

    // Upgrade visual indicator: glowing border + level pips
    if (lvl > 1) {
      ctx.save();
      ctx.strokeStyle = lvl === 3 ? "#fbbf24" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, state.gridSize - 6, state.gridSize - 6, 7);
      ctx.stroke();

      for (let i = 0; i < lvl; i++) {
        ctx.fillStyle = lvl === 3 ? "#fbbf24" : "#7dd3fc";
        ctx.beginPath();
        ctx.arc(x + state.gridSize - 9 - i * 8, y + 9, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function drawBuildZone() {
  if (!state.buildZone) return;
  const { minCol, maxCol, minRow, maxRow } = state.buildZone;
  const x = minCol * state.gridSize;
  const y = minRow * state.gridSize;
  const w = (maxCol - minCol + 1) * state.gridSize;
  const h = (maxRow - minRow + 1) * state.gridSize;

  ctx.save();
  // Darken outside the restricted buildable zone
  ctx.fillStyle = "rgba(4, 9, 18, 0.62)";
  ctx.fillRect(0, 0, state.width, y);
  ctx.fillRect(0, y + h, state.width, state.height - (y + h));
  ctx.fillRect(0, y, x, h);
  ctx.fillRect(x + w, y, state.width - (x + w), h);

  // Highlighted zone border
  ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  // Blocked obstacle cells inside the build zone
  for (const key of state.obstacles) {
    const [col, row] = key.split(",").map(Number);
    const ox = col * state.gridSize;
    const oy = row * state.gridSize;
    ctx.fillStyle = "rgba(51, 65, 85, 0.85)";
    ctx.fillRect(ox + 2, oy + 2, state.gridSize - 4, state.gridSize - 4);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox + 2, oy + 2, state.gridSize - 4, state.gridSize - 4);

    // Subtle diagonal hazard cross
    ctx.beginPath();
    ctx.moveTo(ox + 10, oy + 10);
    ctx.lineTo(ox + state.gridSize - 10, oy + state.gridSize - 10);
    ctx.moveTo(ox + state.gridSize - 10, oy + 10);
    ctx.lineTo(ox + 10, oy + state.gridSize - 10);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Draw smoothly animated moving blockers
  for (const mb of state.movingBlockers) {
    const mx = mb.curCol * state.gridSize;
    const my = mb.curRow * state.gridSize;
    const s = state.gridSize;

    ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
    ctx.fillRect(mx + 1, my + 1, s - 2, s - 2);

    ctx.fillStyle = "rgba(185, 28, 28, 0.88)";
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx + 5, my + 5, s - 10, s - 10, 7);
    ctx.fill();
    ctx.stroke();

    // Inner hazard bar
    ctx.fillStyle = "#fef2f2";
    ctx.fillRect(mx + s * 0.28, my + s * 0.44, s * 0.44, s * 0.12);
  }

  ctx.restore();
}

function drawHoverPreview() {
  if (state.mode !== "playing" || !state.hoverCell || !state.selectedBuilding) return;
  const { col, row } = state.hoverCell;
  const x = col * state.gridSize;
  const y = row * state.gridSize;
  const invalid = !isInsideBuildZone(col, row) || isCellOccupied(col, row);

  ctx.save();
  if (invalid) {
    // Red invalid-placement indicator over occupied or out-of-bounds cell
    ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
    ctx.fillRect(x, y, state.gridSize, state.gridSize);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, state.gridSize - 2, state.gridSize - 2);

    ctx.beginPath();
    ctx.moveTo(x + 10, y + 10);
    ctx.lineTo(x + state.gridSize - 10, y + state.gridSize - 10);
    ctx.moveTo(x + state.gridSize - 10, y + 10);
    ctx.lineTo(x + 10, y + state.gridSize - 10);
    ctx.strokeStyle = "rgba(254, 202, 202, 0.9)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    // Valid empty-cell preview
    ctx.fillStyle = "rgba(52, 211, 153, 0.14)";
    ctx.fillRect(x, y, state.gridSize, state.gridSize);
    ctx.strokeStyle = "rgba(52, 211, 153, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y + 1, state.gridSize - 2, state.gridSize - 2);

    ctx.globalAlpha = 0.65;
    drawBuilding(ctx, state.selectedBuilding.id, x, y, state.gridSize, state.rotation);
  }
  ctx.restore();
}

function drawWarning() {
  if (!state.warning) return;
  const { col, row, message, timer, duration } = state.warning;
  const alpha = Math.min(1, timer / (duration * 0.4));
  const x = col * state.gridSize;
  const y = row * state.gridSize;

  ctx.save();
  // Flashing cell border
  ctx.strokeStyle = `rgba(248, 113, 113, ${alpha.toFixed(2)})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, state.gridSize - 3, state.gridSize - 3);

  // Floating warning pill centered at top of canvas below HUD bar
  ctx.font = "700 13px system-ui, -apple-system, sans-serif";
  const textWidth = ctx.measureText(message).width;
  const pillW = textWidth + 28;
  const pillH = 34;
  const pillX = (state.width - pillW) / 2;
  const pillY = 72;

  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(127, 29, 29, 0.92)";
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fef2f2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, state.width / 2, pillY + pillH / 2);
  ctx.restore();
}

function draw() {
  const { width, height } = state;

  // Deep strategy background gradient
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    40,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.75
  );
  grad.addColorStop(0, "#10233d");
  grad.addColorStop(1, "#08111e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  drawGrid();
  drawRadar();
  drawTacticalNodes();
  drawBuildZone();
  drawRipples();
  drawPlacedBuildings();
  drawAdjacencyLinks();
  drawHoverPreview();
  drawPopups();
  drawWarning();
}

function gameLoop(timestamp) {
  if (!state.lastTime) {
    state.lastTime = timestamp;
  }

  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

// UI Event Handlers
levelCards.forEach((card) => {
  card.addEventListener("click", () => {
    levelCards.forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");

    const id = Number(card.dataset.level);
    const name = card.dataset.name;
    const diff = card.dataset.diff;

    state.selectedLevel = { id, name, diff };
    selectedLevelLabel.textContent = `Level ${id} · ${diff}`;
  });
});

function setupBuildZoneForLevel(id) {
  const cfg = LEVEL_CONFIGS[id];
  state.obstacles.clear();
  state.movingBlockers = [];

  if (!cfg || !cfg.zoneCols || !cfg.zoneRows) {
    state.buildZone = null;
    return;
  }

  const totalCols = Math.max(cfg.zoneCols, Math.floor(state.width / state.gridSize));
  const totalRows = Math.max(cfg.zoneRows, Math.floor(state.height / state.gridSize));
  const minCol = Math.max(0, Math.floor((totalCols - cfg.zoneCols) / 2));
  const minRow = Math.max(1, Math.floor((totalRows - cfg.zoneRows) / 2) - 1);
  const maxCol = minCol + cfg.zoneCols - 1;
  const maxRow = minRow + cfg.zoneRows - 1;

  state.buildZone = { minCol, maxCol, minRow, maxRow };

  if (id === 2) {
    // Strategic obstacles inside Sector Bravo to make adjacency planning tougher
    const midCol = Math.floor((minCol + maxCol) / 2);
    const midRow = Math.floor((minRow + maxRow) / 2);
    state.obstacles.add(cellKey(midCol, midRow));
    state.obstacles.add(cellKey(midCol + 1, midRow));
    state.obstacles.add(cellKey(minCol + 2, minRow + 1));
    state.obstacles.add(cellKey(maxCol - 2, maxRow - 1));

    // Smoothly patrolling moving blockers inside the build zone
    state.movingBlockers = [
      {
        startCol: minCol,
        endCol: maxCol,
        startRow: minRow + 2,
        endRow: minRow + 2,
        speed: 0.75,
        phase: 0,
        curCol: minCol,
        curRow: minRow + 2,
      },
      {
        startCol: minCol + 3,
        endCol: minCol + 3,
        startRow: minRow,
        endRow: maxRow,
        speed: 0.9,
        phase: Math.PI / 2,
        curCol: minCol + 3,
        curRow: minRow,
      },
    ];
  }
}

function startLevel(level) {
  state.selectedLevel = level;
  state.mode = "playing";
  state.placed.clear();
  state.spentPoints = 0;
  state.ripples = [];
  state.popups = [];
  state.warning = null;
  state.levelCompleted = false;
  state.levelFailed = false;

  const { id, name, diff } = level;
  const cfg = LEVEL_CONFIGS[id] || { target: null, timeLimit: null };
  state.timeRemaining = cfg.timeLimit;
  setupBuildZoneForLevel(id);

  hudLevel.textContent = `SECTOR ${String(id).padStart(2, "0")} · ${name.toUpperCase()}`;
  selectedLevelLabel.textContent = `Level ${id} · ${diff}`;
  if (hudTime) {
    hudTime.textContent = cfg.timeLimit !== null ? formatTime(cfg.timeLimit) : "NO LIMIT";
  }
  if (hudTargetWrap && hudTarget) {
    hudTargetWrap.style.display = cfg.target ? "" : "none";
    hudTarget.textContent = cfg.target ? String(cfg.target) : "";
  }
  if (trainingGuide) {
    trainingGuide.classList.toggle("hidden", id !== 1);
  }
  if (victoryOverlay) {
    victoryOverlay.classList.add("hidden");
  }

  // Sync menu level card selection
  levelCards.forEach((c) => {
    c.classList.toggle("selected", Number(c.dataset.level) === id);
  });

  recalculateScore();
  menuOverlay.classList.add("hidden");
  hudOverlay.classList.remove("hidden");
}

startBtn.addEventListener("click", () => {
  startLevel(state.selectedLevel);
});

if (nextLevelBtn) {
  nextLevelBtn.addEventListener("click", () => {
    if (state.levelCompleted && state.selectedLevel.id === 1) {
      startLevel({ id: 2, name: "Sector Bravo", diff: "Medium" });
    } else {
      startLevel(state.selectedLevel);
    }
  });
}

if (overlayRestartBtn) {
  overlayRestartBtn.addEventListener("click", () => {
    if (pauseBtn) pauseBtn.textContent = "❚❚ Pause";
    startLevel(state.selectedLevel);
  });
}

if (overlayMenuBtn) {
  overlayMenuBtn.addEventListener("click", () => {
    state.mode = "menu";
    state.hoverCell = null;
    if (pauseBtn) pauseBtn.textContent = "❚❚ Pause";
    if (trainingGuide) trainingGuide.classList.add("hidden");
    if (victoryOverlay) victoryOverlay.classList.add("hidden");
    hudOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
  });
}

if (keepPlayingBtn) {
  keepPlayingBtn.addEventListener("click", () => {
    state.mode = "playing";
    if (victoryOverlay) victoryOverlay.classList.add("hidden");
  });
}

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      if (state.mode === "playing") {
        state.mode = "paused";
        pauseBtn.textContent = "▶ Resume";
      } else if (state.mode === "paused") {
        state.mode = "playing";
        pauseBtn.textContent = "❚❚ Pause";
      }
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      if (pauseBtn) pauseBtn.textContent = "❚❚ Pause";
      startLevel(state.selectedLevel);
    });
  }

backBtn.addEventListener("click", () => {
  state.mode = "menu";
  state.hoverCell = null;
  if (trainingGuide) {
    trainingGuide.classList.add("hidden");
  }
  if (victoryOverlay) {
    victoryOverlay.classList.add("hidden");
  }
  hudOverlay.classList.add("hidden");
  menuOverlay.classList.remove("hidden");
});

if (trainingDismiss) {
  trainingDismiss.addEventListener("click", () => {
    trainingGuide.classList.add("hidden");
  });
}

canvas.addEventListener("mousemove", (e) => {
  if (state.mode !== "playing") return;
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor((e.clientX - rect.left) / state.gridSize);
  const row = Math.floor((e.clientY - rect.top) / state.gridSize);
  state.hoverCell = { col, row };
});

canvas.addEventListener("mouseleave", () => {
  state.hoverCell = null;
});

canvas.addEventListener("click", (e) => {
  if (state.mode !== "playing" || !state.selectedBuilding || state.levelFailed) return;
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor((e.clientX - rect.left) / state.gridSize);
  const row = Math.floor((e.clientY - rect.top) / state.gridSize);

  if (!isInsideBuildZone(col, row)) {
    triggerWarning(col, row, "Outside buildable zone — place inside the highlighted grid");
    return;
  }

  if (isCellOccupied(col, row)) {
    const existing = state.placed.get(cellKey(col, row));
    if (existing && e.shiftKey) {
      const curLvl = existing.level || 1;
      if (curLvl >= MAX_BUILDING_LEVEL) {
        triggerWarning(col, row, "Building already at MAX level (Lv.3)");
        return;
      }
      const cost = UPGRADE_COSTS[curLvl];
      if (state.score < cost) {
        triggerWarning(col, row, `Need ${cost} score to upgrade to Lv.${curLvl + 1}`);
        return;
      }
      state.spentPoints += cost;
      existing.level = curLvl + 1;
      spawnBonusPopup(col, row, `★ Lv.${existing.level} (${getUpgradeMultiplier(existing.level)}× bonus)`, "#fbbf24");
      recalculateScore();
      return;
    }
    triggerWarning(col, row, existing ? "Cell occupied — Shift+Click to upgrade" : "Cell blocked — cannot place building here");
    return;
  }

  const placedBuilding = {
    col,
    row,
    typeId: state.selectedBuilding.id,
    rotation: state.rotation,
    level: 1,
    placedAt: state.elapsed,
  };
  state.placed.set(cellKey(col, row), placedBuilding);
  audio.place();

  // Expanding placement success ripple
  state.ripples.push({
    x: col * state.gridSize + state.gridSize / 2,
    y: row * state.gridSize + state.gridSize / 2,
    color: state.selectedBuilding.color,
    timer: 0.45,
    duration: 0.45,
  });

  // Trigger floating bonus indicators for compatible adjacent neighbors
  let bonusOffset = 0;
  for (const [dc, dr] of ORTHO_DIRS) {
    const nb = state.placed.get(cellKey(col + dc, row + dr));
    if (!nb) continue;
    const rule = getAdjacencyRule(placedBuilding.typeId, nb.typeId);
    if (rule) {
      if (bonusOffset === 0) audio.bonus();
      spawnBonusPopup(col, row - bonusOffset * 0.45, `+${rule.points} ${rule.label}`, rule.color);
      bonusOffset += 1;
    }
  }
  recalculateScore();
});

canvas.addEventListener("contextmenu", (e) => {
  if (state.mode !== "playing") return;
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor((e.clientX - rect.left) / state.gridSize);
  const row = Math.floor((e.clientY - rect.top) / state.gridSize);
  state.placed.delete(cellKey(col, row));
  recalculateScore();
});

function rotateSelection(deltaDeg) {
  state.rotation = (state.rotation + deltaDeg + 360) % 360;
  if (rotationLabel) {
    rotationLabel.textContent = `${state.rotation}°`;
  }
}

if (rotateBtn) {
  rotateBtn.addEventListener("click", () => rotateSelection(90));
}

window.addEventListener("keydown", (e) => {
  if (state.mode !== "playing") return;
  if (e.key === "q" || e.key === "Q") {
    rotateSelection(-90);
    return;
  }
  if (e.key === "e" || e.key === "E") {
    rotateSelection(90);
    return;
  }
  if (e.key === "r" || e.key === "R") {
    state.placed.clear();
    state.popups = [];
    state.warning = null;
    recalculateScore();
  }
});

// --- LocalStorage Save / Load System ---
const SAVE_KEY = "g0616_base_layout_save";

function getSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function updateSaveUI() {
  const saved = getSaveData();
  if (continueBtn) {
    continueBtn.disabled = !saved;
    continueBtn.style.opacity = saved ? "1" : "0.5";
  }
}

function saveProgress(showMessage = false) {
  const prev = getSaveData() || {};
  const completed = new Set(prev.completedLevels || []);
  const unlocked = new Set(prev.unlockedLevels || [1]);

  if (state.levelCompleted) {
    completed.add(state.selectedLevel.id);
    if (state.selectedLevel.id < 4) {
      unlocked.add(state.selectedLevel.id + 1);
    }
  }

  const payload = {
    selectedLevel: state.selectedLevel,
    completedLevels: Array.from(completed),
    unlockedLevels: Array.from(unlocked),
    score: state.score,
    spentPoints: state.spentPoints,
    timeRemaining: state.timeRemaining,
    rotation: state.rotation,
    placed: Array.from(state.placed.values()),
    savedAt: Date.now(),
  };

  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    updateSaveUI();
    if (showMessage && saveStatus) {
      saveStatus.textContent = "Progress saved to browser storage.";
    }
  } catch {
    if (showMessage && saveStatus) {
      saveStatus.textContent = "Unable to save progress.";
    }
  }
}

function loadProgress() {
  const saved = getSaveData();
  if (!saved) return;

  const level = saved.selectedLevel || { id: 1, name: "Outpost Alpha", diff: "Easy" };
  startLevel(level);

  state.spentPoints = saved.spentPoints || 0;
  state.rotation = saved.rotation || 0;
  if (rotationLabel) rotationLabel.textContent = `${state.rotation}°`;

  if (typeof saved.timeRemaining === "number") {
    state.timeRemaining = saved.timeRemaining;
    if (hudTime) hudTime.textContent = formatTime(state.timeRemaining);
  }

  state.placed.clear();
  for (const b of saved.placed || []) {
    state.placed.set(cellKey(b.col, b.row), { ...b, placedAt: state.elapsed - 1 });
  }
  recalculateScore();
}

if (saveBtn) {
  saveBtn.addEventListener("click", () => saveProgress(true));
}
if (continueBtn) {
  continueBtn.addEventListener("click", () => loadProgress());
}

window.addEventListener("resize", () => {
  resizeCanvas();
  if (state.mode === "playing" && state.selectedLevel.id === 2 && state.placed.size === 0) {
    setupBuildZoneForLevel(2);
  }
});
renderBuildingPanel();
updateSaveUI();
resizeCanvas();
requestAnimationFrame(gameLoop);
