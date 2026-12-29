const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WALL_THICKNESS = 28;

// Surface types: "metal" (ferromagnetic) | "nonmetal" (insulated)
const structures = [
  // Outer Game Boundaries (Metal)
  { x: 0, y: 0, w: WIDTH, h: WALL_THICKNESS, type: "metal", label: "Ceiling" },
  { x: 0, y: HEIGHT - WALL_THICKNESS, w: WIDTH, h: WALL_THICKNESS, type: "metal", label: "Floor" },
  { x: 0, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal", label: "Left Wall" },
  { x: WIDTH - WALL_THICKNESS, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal", label: "Right Wall" },

  // Interior Platforms (Metal & Non-Metal)
  { x: 120, y: 400, w: 180, h: 24, type: "metal" },
  { x: 380, y: 330, w: 160, h: 24, type: "nonmetal" },
  { x: 630, y: 260, w: 190, h: 24, type: "metal" },

  // Interior Vertical Wall Structures (Metal)
  { x: 260, y: 140, w: 26, h: 170, type: "metal" },
  { x: 580, y: 340, w: 26, h: 172, type: "metal" },

  // Interior Ceiling Structure (Metal)
  { x: 360, y: WALL_THICKNESS, w: 240, h: 36, type: "metal" }
];

function drawBackground() {
  // Subtle vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#0b1120");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Blueprint grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
  ctx.lineWidth = 1;
  const gridSize = 40;

  ctx.beginPath();
  for (let x = 0; x <= WIDTH; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
  }
  for (let y = 0; y <= HEIGHT; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
  }
  ctx.stroke();
}

function drawStructure(s) {
  if (s.type === "metal") {
    // Metallic base
    ctx.fillStyle = "#334155";
    ctx.fillRect(s.x, s.y, s.w, s.h);

    // Subtle cyan magnetic trim
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);

    // Rivets at corners
    ctx.fillStyle = "#94a3b8";
    const r = 2.5;
    const pad = 7;
    if (s.w >= 24 && s.h >= 24) {
      const corners = [
        [s.x + pad, s.y + pad],
        [s.x + s.w - pad, s.y + pad],
        [s.x + pad, s.y + s.h - pad],
        [s.x + s.w - pad, s.y + s.h - pad]
      ];
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Non-metal / insulated surface
    ctx.fillStyle = "#475569";
    ctx.fillRect(s.x, s.y, s.w, s.h);

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
  }
}

function render() {
  drawBackground();
  for (const s of structures) {
    drawStructure(s);
  }
  requestAnimationFrame(render);
}

requestAnimationFrame(render);
