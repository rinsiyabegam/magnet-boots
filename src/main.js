const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WALL_THICKNESS = 28;
const MAGNET_DETECT_RANGE = 22;

const SPAWN = { x: 70, y: 360 };

const levels = [
  {
    name: "Level 1: Tutorial Chamber",
    spawn: { x: 70, y: 360 },
    goal: { x: 830, y: 344, w: 42, h: 56 },
    structures: [
      { x: 0, y: 0, w: WIDTH, h: WALL_THICKNESS, type: "metal" },
      { x: 0, y: HEIGHT - WALL_THICKNESS, w: WIDTH, h: WALL_THICKNESS, type: "metal" },
      { x: 0, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal" },
      { x: WIDTH - WALL_THICKNESS, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal" },
      { x: 28, y: 400, w: 260, h: 24, type: "metal" },
      { x: 264, y: 180, w: 24, h: 220, type: "metal" },
      { x: 264, y: WALL_THICKNESS, w: 460, h: 32, type: "metal" },
      { x: 740, y: 400, w: 192, h: 24, type: "metal" },
      { x: 420, y: 310, w: 160, h: 22, type: "nonmetal" },
      { x: 488, y: 332, w: 24, h: 160, type: "nonmetal" },
      { x: 520, y: WALL_THICKNESS + 32, w: 24, h: 64, type: "nonmetal" }
    ],
    obstacles: [
      { x: 320, y: HEIGHT - WALL_THICKNESS - 20, w: 160, h: 20, kind: "spikes", dir: "up" },
      { x: 520, y: HEIGHT - WALL_THICKNESS - 20, w: 190, h: 20, kind: "spikes", dir: "up" }
    ],
    orbs: [
      { x: 242, y: 260, r: 9 },
      { x: 410, y: 78, r: 9 },
      { x: 640, y: 78, r: 9 }
    ],
    guides: [
      { text: "STEP 1: Walk on metal floor", x: 54, y: 452 },
      { text: "Climb wall with W/S →", x: 96, y: 260 },
      { text: "STEP 2: Cross the metal ceiling upside-down →", x: 340, y: 86 }
    ],
    hazards: [
      { x: 610, y: 120, w: 22, h: 22, axis: "y", min: 90, max: 250, speed: 85, dir: 1 }
    ]
  },
  {
    name: "Level 2: Dual-Path Reactor",
    spawn: { x: 60, y: 450 },
    goal: { x: 860, y: 124, w: 42, h: 56 },
    structures: [
      // Outer boundaries
      { x: 0, y: 0, w: WIDTH, h: WALL_THICKNESS, type: "metal" },
      { x: 0, y: HEIGHT - WALL_THICKNESS, w: WIDTH, h: WALL_THICKNESS, type: "metal" },
      { x: 0, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal" },
      { x: WIDTH - WALL_THICKNESS, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal" },

      // Left metal tower (Upper & Lower split)
      { x: 150, y: 220, w: 26, h: 292, type: "metal" },
      { x: 28, y: 220, w: 148, h: 22, type: "metal" },

      // Upper Path: hanging metal ceiling islands
      { x: 250, y: 110, w: 160, h: 24, type: "metal" },
      { x: 480, y: 140, w: 150, h: 24, type: "metal" },

      // Central non-metal divider pillar
      { x: 430, y: 240, w: 26, h: 170, type: "nonmetal" },

      // Lower Path: alternating metal stepping walls & platforms
      { x: 240, y: 390, w: 140, h: 22, type: "metal" },
      { x: 520, y: 350, w: 26, h: 162, type: "metal" },
      { x: 620, y: 290, w: 130, h: 22, type: "metal" },

      // Right Exit Platform (metal)
      { x: 780, y: 180, w: 152, h: 24, type: "metal" }
    ],
    obstacles: [
      { x: 190, y: HEIGHT - WALL_THICKNESS - 20, w: 310, h: 20, kind: "spikes", dir: "up" },
      { x: 560, y: HEIGHT - WALL_THICKNESS - 20, w: 340, h: 20, kind: "spikes", dir: "up" },
      { x: 290, y: 134, w: 80, h: 16, kind: "spikes", dir: "down" }
    ],
    orbs: [
      { x: 330, y: 86, r: 9 },  // Upper path
      { x: 555, y: 116, r: 9 }, // Upper path 2
      { x: 310, y: 365, r: 9 }  // Lower path reward
    ],
    guides: [
      { text: "UPPER PATH: Ceiling Islands →", x: 195, y: 66 },
      { text: "LOWER PATH: Metal Wall Hops →", x: 210, y: 446 }
    ],
    targets: [
      { x: 555, y: 168, w: 28, h: 28, label: "A" }, // Upper path target
      { x: 670, y: 262, w: 28, h: 28, label: "B" }  // Lower path target
    ],
    hazards: [
      { x: 430, y: 88, w: 22, h: 22, axis: "x", min: 390, max: 540, speed: 115, dir: 1 },
      { x: 580, y: 310, w: 22, h: 22, axis: "y", min: 210, max: 390, speed: 125, dir: -1 }
    ]
  },
  {
    name: "Level 3: Gravity Gauntlet",
    spawn: { x: 56, y: 452 },
    goal: { x: 866, y: 428, w: 42, h: 56 },
    structures: [
      // Outer boundaries
      { x: 0, y: 0, w: WIDTH, h: WALL_THICKNESS, type: "metal" },
      { x: 0, y: HEIGHT - WALL_THICKNESS, w: WIDTH, h: WALL_THICKNESS, type: "metal" },
      { x: 0, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal" },
      { x: WIDTH - WALL_THICKNESS, y: WALL_THICKNESS, w: WALL_THICKNESS, h: HEIGHT - WALL_THICKNESS * 2, type: "metal" },

      // Opening metal wall chute
      { x: 130, y: 150, w: 24, h: 362, type: "metal" },
      // Overhead ceiling rail
      { x: 130, y: WALL_THICKNESS, w: 500, h: 26, type: "metal" },
      // Mid non-metal hanging divider
      { x: 350, y: WALL_THICKNESS + 26, w: 24, h: 120, type: "nonmetal" },
      // Alternating vertical metal pillars (wall-to-wall jumps)
      { x: 290, y: 240, w: 24, h: 180, type: "metal" },
      { x: 470, y: 170, w: 24, h: 200, type: "metal" },
      { x: 650, y: 120, w: 24, h: 240, type: "metal" },
      // High ceiling island near exit
      { x: 740, y: 110, w: 192, h: 24, type: "metal" },
      // Exit floor pad
      { x: 800, y: 484, w: 132, h: 28, type: "metal" }
    ],
    obstacles: [
      { x: 170, y: HEIGHT - WALL_THICKNESS - 20, w: 620, h: 20, kind: "spikes", dir: "up" },
      { x: 410, y: WALL_THICKNESS + 26, w: 100, h: 16, kind: "spikes", dir: "down" }
    ],
    orbs: [
      { x: 220, y: 84, r: 9 },
      { x: 560, y: 220, r: 9 },
      { x: 830, y: 154, r: 9 }
    ],
    guides: [
      { text: "GAUNTLET: Wall → Ceiling → Pillar Hops", x: 180, y: 74 }
    ],
    targets: [
      { x: 210, y: 190, w: 28, h: 28, label: "A" },
      { x: 790, y: 150, w: 28, h: 28, label: "B" }
    ],
    hazards: [
      { x: 220, y: 90, w: 22, h: 22, axis: "x", min: 170, max: 320, speed: 125, dir: 1 },
      { x: 560, y: 200, w: 22, h: 22, axis: "y", min: 120, max: 360, speed: 135, dir: 1 },
      { x: 720, y: 300, w: 22, h: 22, axis: "y", min: 160, max: 400, speed: 115, dir: -1 }
    ]
  }
];

let gameState = "start"; // "start" | "playing" | "paused" | "win" | "lose"
let currentLevelIndex = 0;
let structures = levels[0].structures;
let obstacles = levels[0].obstacles;
let goal = levels[0].goal;
let levelGuides = levels[0].guides;
let levelComplete = false;
let levelTime = 0;
let attempts = 1;
let score = 0;
let orbs = levels[0].orbs.map((o) => ({ ...o, collected: false }));
let targets = (levels[0].targets || []).map((t) => ({ ...t, active: false }));
let hazards = (levels[0].hazards || []).map((h) => ({ ...h }));

function updateHazards(dt) {
  for (const h of hazards) {
    if (h.axis === "x") {
      h.x += h.speed * h.dir * dt;
      if (h.x <= h.min) {
        h.x = h.min;
        h.dir = 1;
      } else if (h.x >= h.max) {
        h.x = h.max;
        h.dir = -1;
      }
    } else {
      h.y += h.speed * h.dir * dt;
      if (h.y <= h.min) {
        h.y = h.min;
        h.dir = 1;
      } else if (h.y >= h.max) {
        h.y = h.max;
        h.dir = -1;
      }
    }
  }
}

function drawHazards() {
  const pulse = 0.7 + 0.3 * Math.sin(performance.now() * 0.012);
  for (const h of hazards) {
    const cx = h.x + h.w / 2;
    const cy = h.y + h.h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, h.w / 2 + 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(249, 115, 22, ${0.25 * pulse})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, h.w / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#f97316";
    ctx.fill();
    ctx.strokeStyle = "#fed7aa";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function allTargetsActive() {
  return targets.length === 0 || targets.every((t) => t.active);
}

function loadLevel(index) {
  currentLevelIndex = index;
  const lvl = levels[index];
  structures = lvl.structures;
  obstacles = lvl.obstacles;
  goal = lvl.goal;
  levelGuides = lvl.guides;
  SPAWN.x = lvl.spawn.x;
  SPAWN.y = lvl.spawn.y;
  levelTime = 0;
  attempts = 1;
  score = 0;
  orbs = lvl.orbs.map((o) => ({ ...o, collected: false }));
  targets = (lvl.targets || []).map((t) => ({ ...t, active: false }));
  hazards = (lvl.hazards || []).map((h) => ({ ...h }));
  levelComplete = false;
  player.x = SPAWN.x;
  player.y = SPAWN.y;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;
  player.attachedNormal = null;
  player.coyoteTimer = 0;
  jumpBufferTimer = 0;
}

// Input state
const keys = {};
let jumpBufferTimer = 0;

window.addEventListener("keydown", (e) => {
  if (!keys[e.code]) {
    if (gameState === "start" && (e.code === "Enter" || e.code === "Space")) {
      gameState = "playing";
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (gameState === "playing") gameState = "paused";
      else if (gameState === "paused") gameState = "playing";
    } else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyZ" || e.code === "KeyJ") {
      if (gameState === "playing") toggleMagnet();
    } else if (e.code === "KeyE") {
      if (gameState === "playing") snapToDetectedSurface();
    } else if (e.code === "KeyR") {
      restartCurrentLevel();
    } else if (e.code === "Digit1") {
      loadLevel(0);
      gameState = "playing";
    } else if (e.code === "Digit2") {
      loadLevel(1);
      gameState = "playing";
    } else if (e.code === "Digit3") {
      loadLevel(2);
      gameState = "playing";
    } else if (e.code === "Enter" && gameState === "win" && currentLevelIndex < levels.length - 1) {
      loadLevel(currentLevelIndex + 1);
      gameState = "playing";
    } else if (e.code === "Space" && gameState === "playing") {
      jumpBufferTimer = 0.14;
    }
  }
  keys[e.code] = true;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();
  }
});

function restartCurrentLevel() {
  loadLevel(currentLevelIndex);
  gameState = "playing";
}

const restartBtn = document.getElementById("restartBtn");
if (restartBtn) {
  restartBtn.addEventListener("click", () => {
    restartCurrentLevel();
    canvas.focus();
  });
}
window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// Particles for landing/collision/magnet feedback
const particles = [];
function spawnParticles(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: (Math.random() - 0.5) * 140,
      life: 0.25 + Math.random() * 0.2,
      maxLife: 0.45,
      size: 2 + Math.random() * 2.5,
      color
    });
  }
}

// Player character
const player = {
  x: SPAWN.x,
  y: SPAWN.y,
  w: 32,
  h: 32,
  vx: 0,
  vy: 0,
  speed: 270,
  accel: 1800,
  friction: 1600,
  jumpForce: 500,
  gravity: 1350,
  grounded: false,
  coyoteTimer: 0,
  magnetOn: true,
  attachedNormal: null,
  detectedSurface: null,
  gravityDir: { x: 0, y: 1 },
  renderAngle: 0,
  targetAngle: 0,
  facing: 1,
  state: "idle",
  animTime: 0,
  squashX: 1,
  squashY: 1,
  collisionFlash: 0
};

function resetPlayer(isRetry = true) {
  player.x = SPAWN.x;
  player.y = SPAWN.y;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;
  player.attachedNormal = null;
  player.coyoteTimer = 0;
  jumpBufferTimer = 0;
  if (levelComplete) {
    levelTime = 0;
    attempts = 1;
  } else if (isRetry) {
    attempts += 1;
  }
  score = 0;
  orbs = levels[currentLevelIndex].orbs.map((o) => ({ ...o, collected: false }));
  targets = (levels[currentLevelIndex].targets || []).map((t) => ({ ...t, active: false }));
  levelComplete = false;
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 10, "#38bdf8");
}

function toggleMagnet() {
  player.magnetOn = !player.magnetOn;
  if (!player.magnetOn) {
    player.attachedNormal = null;
    player.grounded = false;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 6, "#94a3b8");
  } else {
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 8, "#38bdf8");
  }
}

function snapToDetectedSurface() {
  if (!player.magnetOn) player.magnetOn = true;
  const det = detectMagneticSurface();
  if (!det) return;

  const s = det.structure;
  const n = det.normal;
  if (n.y === -1) player.y = s.y - player.h;
  else if (n.y === 1) player.y = s.y + s.h;
  else if (n.x === -1) player.x = s.x - player.w;
  else if (n.x === 1) player.x = s.x + s.w;

  player.attachedNormal = { x: n.x, y: n.y };
  player.vx = 0;
  player.vy = 0;
  player.squashX = 1.15;
  player.squashY = 0.85;
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 8, "#7dd3fc");
}

function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function approach(value, target, maxDelta) {
  if (value < target) return Math.min(target, value + maxDelta);
  if (value > target) return Math.max(target, value - maxDelta);
  return target;
}

function detectMagneticSurface() {
  if (!player.magnetOn) return null;

  let best = null;
  let bestDist = MAGNET_DETECT_RANGE + 1;

  for (const s of structures) {
    if (s.type !== "metal") continue;

    const overlapX = player.x + player.w > s.x && player.x < s.x + s.w;
    const overlapY = player.y + player.h > s.y && player.y < s.y + s.h;

    if (overlapX && player.y + player.h <= s.y) {
      const dist = s.y - (player.y + player.h);
      if (dist <= MAGNET_DETECT_RANGE && dist < bestDist) {
        bestDist = dist;
        best = { structure: s, normal: { x: 0, y: -1 }, kind: "Floor", dist };
      }
    }
    if (overlapX && player.y >= s.y + s.h) {
      const dist = player.y - (s.y + s.h);
      if (dist <= MAGNET_DETECT_RANGE && dist < bestDist) {
        bestDist = dist;
        best = { structure: s, normal: { x: 0, y: 1 }, kind: "Ceiling", dist };
      }
    }
    if (overlapY && player.x + player.w <= s.x) {
      const dist = s.x - (player.x + player.w);
      if (dist <= MAGNET_DETECT_RANGE && dist < bestDist) {
        bestDist = dist;
        best = { structure: s, normal: { x: -1, y: 0 }, kind: "Right Wall", dist };
      }
    }
    if (overlapY && player.x >= s.x + s.w) {
      const dist = player.x - (s.x + s.w);
      if (dist <= MAGNET_DETECT_RANGE && dist < bestDist) {
        bestDist = dist;
        best = { structure: s, normal: { x: 1, y: 0 }, kind: "Left Wall", dist };
      }
    }
  }

  return best;
}

function checkAttachedSurface() {
  if (!player.attachedNormal || !player.magnetOn) return false;
  const probe = {
    x: player.x - player.attachedNormal.x * 3,
    y: player.y - player.attachedNormal.y * 3,
    w: player.w,
    h: player.h
  };
  for (const s of structures) {
    if (s.type === "metal" && aabb(probe, s)) {
      return true;
    }
  }
  return false;
}

function updateGravityAndRotation(dt) {
  if (player.attachedNormal && player.magnetOn) {
    player.gravityDir = { x: -player.attachedNormal.x, y: -player.attachedNormal.y };
    const n = player.attachedNormal;
    if (n.y === -1) player.targetAngle = 0;
    else if (n.y === 1) player.targetAngle = Math.PI;
    else if (n.x === 1) player.targetAngle = Math.PI / 2;
    else if (n.x === -1) player.targetAngle = -Math.PI / 2;
  } else {
    player.gravityDir = { x: 0, y: 1 };
    player.targetAngle = 0;
  }

  // Shortest-angle smooth interpolation
  let diff = player.targetAngle - player.renderAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  player.renderAngle += diff * Math.min(1, dt * 16);
}

function updatePlayer(dt) {
  if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
  player.detectedSurface = detectMagneticSurface();
  const n = player.attachedNormal;

  if (n && player.magnetOn) {
    player.coyoteTimer = 0.12;
    const isHorizontalSurface = n.y !== 0;
    let moveDir = 0;

    if (isHorizontalSurface) {
      if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;
      const targetVx = moveDir * player.speed;
      player.vx = approach(player.vx, targetVx, (moveDir !== 0 ? player.accel : player.friction) * dt);
      player.vy = -n.y * 40;
    } else {
      if (keys["KeyW"] || keys["ArrowUp"]) moveDir -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) moveDir += 1;
      const targetVy = moveDir * player.speed;
      player.vy = approach(player.vy, targetVy, (moveDir !== 0 ? player.accel : player.friction) * dt);
      player.vx = -n.x * 40;
    }

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.state = "run";
    } else {
      player.state = "idle";
    }

    // Surface-normal jump (buffered)
    if (jumpBufferTimer > 0) {
      jumpBufferTimer = 0;
      player.vx = n.x * player.jumpForce + (isHorizontalSurface ? moveDir * 140 : 0);
      player.vy = n.y * player.jumpForce + (!isHorizontalSurface ? moveDir * 140 : 0);
      player.attachedNormal = null;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.squashX = 0.82;
      player.squashY = 1.22;
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 6, "#38bdf8");
    }
  } else {
    if (player.grounded) {
      player.coyoteTimer = 0.12;
    } else if (player.coyoteTimer > 0) {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    let moveDir = 0;
    if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
    }
    const targetVx = moveDir * player.speed;
    player.vx = approach(player.vx, targetVx, (moveDir !== 0 ? player.accel * 0.85 : player.friction * 0.7) * dt);

    if (jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      jumpBufferTimer = 0;
      player.vy = -player.jumpForce;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.squashX = 0.82;
      player.squashY = 1.22;
      spawnParticles(player.x + player.w / 2, player.y + player.h, 5, "#38bdf8");
    }

    player.vy += player.gravity * dt;
    if (player.vy > 900) player.vy = 900;
  }

  // Move X & resolve collisions (with smooth corner transition to metal walls)
  player.x += player.vx * dt;
  for (const s of structures) {
    if (aabb(player, s)) {
      if (player.vx > 0) {
        player.x = s.x - player.w;
        if (player.magnetOn && s.type === "metal") {
          player.attachedNormal = { x: -1, y: 0 };
          spawnParticles(player.x + player.w, player.y + player.h / 2, 5, "#38bdf8");
        }
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
        if (player.magnetOn && s.type === "metal") {
          player.attachedNormal = { x: 1, y: 0 };
          spawnParticles(player.x, player.y + player.h / 2, 5, "#38bdf8");
        }
      }
      player.vx = 0;
    }
  }

  // Move Y & resolve collisions (with smooth corner transition to metal floors/ceilings)
  const wasGrounded = player.grounded;
  player.grounded = false;
  player.y += player.vy * dt;

  for (const s of structures) {
    if (aabb(player, s)) {
      if (player.vy > 0) {
        player.y = s.y - player.h;
        if (player.magnetOn && s.type === "metal") {
          player.attachedNormal = { x: 0, y: -1 };
        }
        if (!wasGrounded && player.vy > 180) {
          player.squashX = 1.24;
          player.squashY = 0.78;
          spawnParticles(player.x + player.w / 2, player.y + player.h, 7, "#94a3b8");
        }
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        if (player.magnetOn && s.type === "metal") {
          player.attachedNormal = { x: 0, y: 1 };
          spawnParticles(player.x + player.w / 2, player.y, 6, "#38bdf8");
        }
        player.vy = 0;
      }
    }
  }

  if (player.attachedNormal && !checkAttachedSurface()) {
    player.attachedNormal = null;
  }

  clampToBoundaries();
  checkObstacleCollisions();

  if (!player.attachedNormal) {
    if (!player.grounded) {
      player.state = player.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(player.vx) > 15) {
      player.state = "run";
    } else {
      player.state = "idle";
    }
  }

  player.animTime += dt;
  updateGravityAndRotation(dt);
  player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);
  if (player.collisionFlash > 0) player.collisionFlash = Math.max(0, player.collisionFlash - dt);
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 200 * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#0b1120");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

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
  const isDetected = player.detectedSurface && player.detectedSurface.structure === s;

  if (s.type === "metal") {
    ctx.fillStyle = isDetected ? "#3b4c66" : "#334155";
    ctx.fillRect(s.x, s.y, s.w, s.h);

    ctx.strokeStyle = isDetected ? "#7dd3fc" : "#38bdf8";
    ctx.lineWidth = isDetected ? 3 : 2;
    ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);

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
    ctx.fillStyle = "#475569";
    ctx.fillRect(s.x, s.y, s.w, s.h);

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
  }
}

function drawPlayer() {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(player.renderAngle);
  ctx.scale(player.facing * player.squashX, player.squashY);

  const idleBob = player.state === "idle" ? Math.sin(player.animTime * 4) * 1.2 : 0;
  const runCycle = player.state === "run" ? Math.sin(player.animTime * 16) : 0;
  const runBob = player.state === "run" ? Math.abs(runCycle) * -2.5 : 0;

  const leftBootOffset = player.state === "run" ? runCycle * 4 : 0;
  const rightBootOffset = player.state === "run" ? -runCycle * 4 : 0;
  ctx.fillStyle = player.magnetOn ? "#38bdf8" : "#64748b";
  ctx.fillRect(-10 + leftBootOffset, 9, 9, 7);
  ctx.fillRect(2 + rightBootOffset, 9, 9, 7);

  const torsoY = -8 + idleBob + runBob;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(-9, torsoY, 18, 17);

  ctx.fillStyle = player.magnetOn ? "#38bdf8" : "#475569";
  ctx.fillRect(-3, torsoY + 5, 7, 5);

  const headY = torsoY - 10;
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(-8, headY, 16, 10);
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(1, headY + 2, 7, 4);

  ctx.restore();
}

function drawObstacle(o) {
  ctx.fillStyle = "#ef4444";
  const toothW = 20;
  const count = Math.max(1, Math.floor(o.w / toothW));
  const step = o.w / count;

  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const sx = o.x + i * step;
    if (o.dir === "up") {
      ctx.moveTo(sx, o.y + o.h);
      ctx.lineTo(sx + step / 2, o.y);
      ctx.lineTo(sx + step, o.y + o.h);
    } else {
      ctx.moveTo(sx, o.y);
      ctx.lineTo(sx + step / 2, o.y + o.h);
      ctx.lineTo(sx + step, o.y);
    }
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#fca5a5";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function clampToBoundaries() {
  const minX = WALL_THICKNESS;
  const maxX = WIDTH - WALL_THICKNESS - player.w;
  const minY = WALL_THICKNESS;
  const maxY = HEIGHT - WALL_THICKNESS - player.h;

  if (player.x < minX) {
    player.x = minX;
    player.vx = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    player.vx = 0;
  }
  if (player.y < minY) {
    player.y = minY;
    player.vy = 0;
  } else if (player.y > maxY) {
    player.y = maxY;
    player.vy = 0;
  }
}

function checkObstacleCollisions() {
  for (const o of obstacles) {
    if (aabb(player, o)) {
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 14, "#ef4444");
      player.collisionFlash = 0.25;
      resetPlayer();
      return;
    }
  }
  for (const h of hazards) {
    if (aabb(player, h)) {
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 14, "#f97316");
      player.collisionFlash = 0.25;
      resetPlayer();
      return;
    }
  }

  // Collect magnetic orbs
  for (const orb of orbs) {
    if (orb.collected) continue;
    const dx = player.x + player.w / 2 - orb.x;
    const dy = player.y + player.h / 2 - orb.y;
    if (Math.hypot(dx, dy) < orb.r + 18) {
      orb.collected = true;
      score += 200;
      spawnParticles(orb.x, orb.y, 12, "#facc15");
    }
  }

  // Activate dual target switches
  for (const t of targets) {
    if (!t.active && aabb(player, t)) {
      t.active = true;
      score += 150;
      spawnParticles(t.x + t.w / 2, t.y + t.h / 2, 16, "#38bdf8");
    }
  }

  if (!levelComplete && allTargetsActive() && aabb(player, goal)) {
    levelComplete = true;
    gameState = "win";
    score += 500;
    spawnParticles(goal.x + goal.w / 2, goal.y + goal.h / 2, 24, "#22c55e");
  }
}

function drawTargets() {
  for (const t of targets) {
    ctx.fillStyle = t.active ? "rgba(34, 197, 94, 0.35)" : "rgba(251, 191, 36, 0.25)";
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.strokeStyle = t.active ? "#4ade80" : "#fbbf24";
    ctx.lineWidth = 2;
    ctx.strokeRect(t.x, t.y, t.w, t.h);

    ctx.fillStyle = t.active ? "#4ade80" : "#fef08a";
    ctx.font = "bold 13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.active ? "✓" : t.label, t.x + t.w / 2, t.y + 19);
    ctx.textAlign = "left";
  }
}

function drawOrbs() {
  const pulse = Math.sin(performance.now() * 0.006) * 2;
  for (const orb of orbs) {
    if (orb.collected) continue;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y + pulse, orb.r, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawLevelGuides() {
  ctx.fillStyle = "rgba(125, 211, 252, 0.9)";
  ctx.font = "bold 12px Segoe UI, sans-serif";
  for (const g of levelGuides) {
    ctx.fillText(g.text, g.x, g.y);
  }
  const activeCount = targets.filter((t) => t.active).length;
  ctx.fillText(allTargetsActive() ? "EXIT" : `LOCKED ${activeCount}/${targets.length}`, goal.x - (allTargetsActive() ? -6 : 12), goal.y - 10);
}

function drawGoal() {
  const unlocked = allTargetsActive();
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
  ctx.fillStyle = unlocked
    ? `rgba(34, 197, 94, ${0.22 + pulse * 0.15})`
    : `rgba(239, 68, 68, ${0.18 + pulse * 0.1})`;
  ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
  ctx.strokeStyle = unlocked ? "#4ade80" : "#f87171";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
}

function drawStateOverlay() {
  if (gameState === "playing") return;

  if (gameState === "win") {
    drawCompleteBanner();
    return;
  }

  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(WIDTH / 2 - 190, HEIGHT / 2 - 70, 380, 140);
  ctx.strokeStyle = gameState === "lose" ? "#f87171" : "#38bdf8";
  ctx.lineWidth = 2;
  ctx.strokeRect(WIDTH / 2 - 190, HEIGHT / 2 - 70, 380, 140);

  ctx.textAlign = "center";
  if (gameState === "start") {
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 28px Segoe UI, sans-serif";
    ctx.fillText("MAGNET BOOTS", WIDTH / 2, HEIGHT / 2 - 16);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.fillText("Press ENTER or SPACE to Start", WIDTH / 2, HEIGHT / 2 + 24);
  } else if (gameState === "paused") {
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 26px Segoe UI, sans-serif";
    ctx.fillText("PAUSED", WIDTH / 2, HEIGHT / 2 - 12);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.fillText("Press P / ESC to Resume  |  R to Restart", WIDTH / 2, HEIGHT / 2 + 24);
  } else if (gameState === "lose") {
    ctx.fillStyle = "#f87171";
    ctx.font = "bold 26px Segoe UI, sans-serif";
    ctx.fillText("TIME'S UP!", WIDTH / 2, HEIGHT / 2 - 12);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.fillText("Press R or Click Restart to Try Again", WIDTH / 2, HEIGHT / 2 + 24);
  }
  ctx.textAlign = "left";
}

function drawCompleteBanner() {
  if (!levelComplete) return;
  const collectedCount = orbs.filter((o) => o.collected).length;
  const stars = collectedCount === 3 && attempts === 1 ? 3 : collectedCount >= 2 ? 2 : 1;
  const starText = "★".repeat(stars) + "☆".repeat(3 - stars);

  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fillRect(WIDTH / 2 - 190, HEIGHT / 2 - 80, 380, 160);
  ctx.strokeStyle = "#4ade80";
  ctx.lineWidth = 2;
  ctx.strokeRect(WIDTH / 2 - 190, HEIGHT / 2 - 80, 380, 160);

  ctx.fillStyle = "#4ade80";
  ctx.font = "bold 24px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`LEVEL ${currentLevelIndex + 1} COMPLETE!`, WIDTH / 2, HEIGHT / 2 - 38);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 26px Segoe UI, sans-serif";
  ctx.fillText(starText, WIDTH / 2, HEIGHT / 2 - 4);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "13px Segoe UI, sans-serif";
  ctx.fillText(`Score: ${score}  |  Orbs: ${collectedCount}/3  |  Time: ${levelTime.toFixed(1)}s`, WIDTH / 2, HEIGHT / 2 + 28);
  ctx.fillStyle = "#94a3b8";
  const nextHint = currentLevelIndex < levels.length - 1
    ? `Press ENTER for Level ${currentLevelIndex + 2}  |  R to Replay`
    : "Press R to Replay  |  1/2/3 Switch Level";
  ctx.fillText(nextHint, WIDTH / 2, HEIGHT / 2 + 56);
  ctx.textAlign = "left";
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawHUD() {
  const timeLimits = [60, 90, 120];
  const limit = timeLimits[currentLevelIndex] || 90;
  const remaining = Math.max(0, limit - levelTime);
  const collectedOrbs = orbs.filter((o) => o.collected).length;
  const activeTargets = targets.filter((t) => t.active).length;
  const totalObjectives = orbs.length + targets.length + 1;
  const completedObjectives = collectedOrbs + activeTargets + (levelComplete ? 1 : 0);
  const progress = Math.min(1, completedObjectives / totalObjectives);

  // Left status card (Magnet / Surface / Gravity)
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(40, 40, 210, 64);
  ctx.strokeStyle = player.magnetOn ? "#38bdf8" : "#64748b";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, 210, 64);

  ctx.fillStyle = player.magnetOn ? "#38bdf8" : "#94a3b8";
  ctx.font = "bold 13px Segoe UI, sans-serif";
  ctx.fillText(`MAGNET: ${player.magnetOn ? "ON" : "OFF"}`, 52, 59);

  const surfaceText = player.detectedSurface
    ? `SURFACE: ${player.detectedSurface.kind.toUpperCase()}`
    : "SURFACE: NONE";
  ctx.fillStyle = player.detectedSurface ? "#7dd3fc" : "#64748b";
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.fillText(surfaceText, 52, 77);

  let gravLabel = "DOWN ↓";
  if (player.gravityDir.y === -1) gravLabel = "UP ↑";
  else if (player.gravityDir.x === -1) gravLabel = "LEFT ←";
  else if (player.gravityDir.x === 1) gravLabel = "RIGHT →";
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(`GRAVITY: ${gravLabel}`, 52, 95);

  // Center Score, Timer & Progress HUD
  const hudX = 270;
  const hudW = 330;
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(hudX, 40, hudW, 64);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(hudX, 40, hudW, 64);

  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`LVL ${currentLevelIndex + 1}/${levels.length}`, hudX + 12, 58);

  ctx.fillStyle = "#facc15";
  ctx.fillText(`SCORE: ${score}`, hudX + 86, 58);

  ctx.fillStyle = remaining < 15 ? "#f87171" : "#e2e8f0";
  ctx.fillText(`TIME: ${remaining.toFixed(1)}s`, hudX + 206, 58);

  ctx.font = "11px Segoe UI, sans-serif";
  ctx.fillStyle = "#cbd5e1";
  const objText = targets.length > 0
    ? `ORBS: ${collectedOrbs}/${orbs.length}   TARGETS: ${activeTargets}/${targets.length}`
    : `ORBS: ${collectedOrbs}/${orbs.length}`;
  ctx.fillText(objText, hudX + 12, 77);

  // Progress bar
  const barX = hudX + 12;
  const barY = 86;
  const barW = hudW - 24;
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(barX, barY, barW, 8);
  ctx.fillStyle = progress >= 1 ? "#4ade80" : "#38bdf8";
  ctx.fillRect(barX, barY, barW * progress, 8);

  // Right controls hint
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fillRect(WIDTH - 340, 40, 300, 28);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1;
  ctx.strokeRect(WIDTH - 340, 40, 300, 28);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.fillText("A/D Move  W/S Climb  Space Jump  Shift Toggle  E Snap  R Reset", WIDTH - 330, 58);
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (gameState === "playing") {
    levelTime += dt;
    const timeLimits = [60, 90, 120];
    if (levelTime >= (timeLimits[currentLevelIndex] || 90)) {
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 16, "#ef4444");
      gameState = "lose";
    } else {
      updateHazards(dt);
      updatePlayer(dt);
    }
  }
  updateParticles(dt);

  drawBackground();
  for (const s of structures) {
    drawStructure(s);
  }
  drawLevelGuides();
  drawGoal();
  drawTargets();
  drawOrbs();
  for (const o of obstacles) {
    drawObstacle(o);
  }
  drawHazards();
  drawPlayer();
  drawParticles();
  drawHUD();
  drawStateOverlay();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
