const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const state = {
  width: 0,
  height: 0,
  gridSize: 48,
  lastTime: 0,
  elapsed: 0,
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

  ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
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
}

function draw() {
  const { width, height, elapsed } = state;

  // Clear background
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, width, height);

  // Draw base layout grid
  drawGrid();

  // Draw centered title banner
  const centerX = width / 2;
  const centerY = height / 2;
  const pulse = 0.85 + 0.15 * Math.sin(elapsed * 2.5);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 40px system-ui, -apple-system, sans-serif";
  ctx.fillText("G0616: Base Layout", centerX, centerY - 20);

  ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("Canvas ready — 2D game loop running", centerX, centerY + 24);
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

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(gameLoop);
