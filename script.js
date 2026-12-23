const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuOverlay = document.getElementById("menu-overlay");
const hudOverlay = document.getElementById("hud-overlay");
const startBtn = document.getElementById("start-btn");
const backBtn = document.getElementById("back-btn");
const levelCards = document.querySelectorAll(".level-card");
const selectedLevelLabel = document.getElementById("selected-level-label");
const hudLevel = document.getElementById("hud-level");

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
  nodes: [
    { rx: 0.14, ry: 0.22, label: "RELAY-A" },
    { rx: 0.86, ry: 0.2, label: "RELAY-B" },
    { rx: 0.18, ry: 0.8, label: "TURRET-1" },
    { rx: 0.82, ry: 0.78, label: "TURRET-2" },
    { rx: 0.5, ry: 0.5, label: "CORE", isCore: true },
  ],
};

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  state.width = rect.width;
  state.height = rect.height;

  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function update(dt) {
  state.elapsed += dt;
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

startBtn.addEventListener("click", () => {
  state.mode = "playing";
  const { id, name } = state.selectedLevel;
  hudLevel.textContent = `SECTOR ${String(id).padStart(2, "0")} · ${name.toUpperCase()}`;
  menuOverlay.classList.add("hidden");
  hudOverlay.classList.remove("hidden");
});

backBtn.addEventListener("click", () => {
  state.mode = "menu";
  hudOverlay.classList.add("hidden");
  menuOverlay.classList.remove("hidden");
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(gameLoop);
