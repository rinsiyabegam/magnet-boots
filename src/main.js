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

// Input state
const keys = {};
window.addEventListener("keydown", (e) => {
  if (!keys[e.code]) {
    if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyZ" || e.code === "KeyJ") {
      toggleMagnet();
    }
  }
  keys[e.code] = true;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();
  }
});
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
  x: 80,
  y: HEIGHT - WALL_THICKNESS - 44,
  w: 32,
  h: 32,
  vx: 0,
  vy: 0,
  speed: 260,
  jumpForce: 490,
  gravity: 1350,
  grounded: false,
  magnetOn: true,
  // Surface normal when attached: { x: 0, y: -1 } = floor, { x: 0, y: 1 } = ceiling,
  // { x: 1, y: 0 } = left wall, { x: -1, y: 0 } = right wall
  attachedNormal: null,
  facing: 1,
  state: "idle",
  animTime: 0,
  squashX: 1,
  squashY: 1,
  collisionFlash: 0
};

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

function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// Check if player is still touching a metal surface along attachedNormal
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

function updatePlayer(dt) {
  const n = player.attachedNormal;

  if (n && player.magnetOn) {
    // Attached to a metal surface!
    const isHorizontalSurface = n.y !== 0; // floor or ceiling
    let moveDir = 0;

    if (isHorizontalSurface) {
      if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;
      player.vx = moveDir * player.speed;
      player.vy = -n.y * 40; // gentle adhesion pull into surface
    } else {
      // Vertical wall
      if (keys["KeyW"] || keys["ArrowUp"]) moveDir -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) moveDir += 1;
      player.vy = moveDir * player.speed;
      player.vx = -n.x * 40; // gentle adhesion pull into wall
    }

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.state = "run";
    } else {
      player.state = "idle";
    }

    // Surface-normal jump (Space)
    if (keys["Space"]) {
      player.vx = n.x * player.jumpForce + (isHorizontalSurface ? moveDir * 120 : 0);
      player.vy = n.y * player.jumpForce + (!isHorizontalSurface ? moveDir * 120 : 0);
      player.attachedNormal = null;
      player.grounded = false;
      player.squashX = 0.82;
      player.squashY = 1.22;
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 6, "#38bdf8");
    }
  } else {
    // Free-fall / normal platforming
    let moveDir = 0;
    if (keys["KeyA"] || keys["ArrowLeft"]) moveDir -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.vx = moveDir * player.speed;
    } else {
      player.vx *= Math.pow(0.001, dt);
      if (Math.abs(player.vx) < 5) player.vx = 0;
    }

    if ((keys["Space"] || keys["KeyW"] || keys["ArrowUp"]) && player.grounded) {
      player.vy = -player.jumpForce;
      player.grounded = false;
      player.squashX = 0.82;
      player.squashY = 1.22;
      spawnParticles(player.x + player.w / 2, player.y + player.h, 5, "#38bdf8");
    }

    player.vy += player.gravity * dt;
    if (player.vy > 900) player.vy = 900;
  }

  // Move X & resolve collisions
  player.x += player.vx * dt;
  for (const s of structures) {
    if (aabb(player, s)) {
      if (player.vx > 0) {
        player.x = s.x - player.w;
        if (player.magnetOn && s.type === "metal" && !player.attachedNormal) {
          player.attachedNormal = { x: -1, y: 0 };
          spawnParticles(player.x + player.w, player.y + player.h / 2, 5, "#38bdf8");
        }
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
        if (player.magnetOn && s.type === "metal" && !player.attachedNormal) {
          player.attachedNormal = { x: 1, y: 0 };
          spawnParticles(player.x, player.y + player.h / 2, 5, "#38bdf8");
        }
      }
      player.vx = 0;
    }
  }

  // Move Y & resolve collisions
  const wasGrounded = player.grounded;
  player.grounded = false;
  player.y += player.vy * dt;

  for (const s of structures) {
    if (aabb(player, s)) {
      if (player.vy > 0) {
        player.y = s.y - player.h;
        if (player.magnetOn && s.type === "metal" && !player.attachedNormal) {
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
        if (player.magnetOn && s.type === "metal" && !player.attachedNormal) {
          player.attachedNormal = { x: 0, y: 1 };
          spawnParticles(player.x + player.w / 2, player.y, 6, "#38bdf8");
        }
        player.vy = 0;
      }
    }
  }

  // Detach if walked off the edge of the attached metal surface
  if (player.attachedNormal && !checkAttachedSurface()) {
    player.attachedNormal = null;
  }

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
  if (s.type === "metal") {
    ctx.fillStyle = "#334155";
    ctx.fillRect(s.x, s.y, s.w, s.h);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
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

  // Determine rotation angle from attachedNormal
  let angle = 0;
  if (player.attachedNormal) {
    const n = player.attachedNormal;
    if (n.y === -1) angle = 0;
    else if (n.y === 1) angle = Math.PI;
    else if (n.x === 1) angle = Math.PI / 2;
    else if (n.x === -1) angle = -Math.PI / 2;
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(player.facing * player.squashX, player.squashY);

  const idleBob = player.state === "idle" ? Math.sin(player.animTime * 4) * 1.2 : 0;
  const runCycle = player.state === "run" ? Math.sin(player.animTime * 16) : 0;
  const runBob = player.state === "run" ? Math.abs(runCycle) * -2.5 : 0;

  // Boots
  const leftBootOffset = player.state === "run" ? runCycle * 4 : 0;
  const rightBootOffset = player.state === "run" ? -runCycle * 4 : 0;
  ctx.fillStyle = player.magnetOn ? "#38bdf8" : "#64748b";
  ctx.fillRect(-10 + leftBootOffset, 9, 9, 7);
  ctx.fillRect(2 + rightBootOffset, 9, 9, 7);

  // Torso
  const torsoY = -8 + idleBob + runBob;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(-9, torsoY, 18, 17);

  // Chest magnetic core
  ctx.fillStyle = player.magnetOn ? "#38bdf8" : "#475569";
  ctx.fillRect(-3, torsoY + 5, 7, 5);

  // Head / Visor
  const headY = torsoY - 10;
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(-8, headY, 16, 10);
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(1, headY + 2, 7, 4);

  ctx.restore();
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
  ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
  ctx.fillRect(40, 40, 150, 28);
  ctx.strokeStyle = player.magnetOn ? "#38bdf8" : "#64748b";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, 150, 28);

  ctx.fillStyle = player.magnetOn ? "#38bdf8" : "#94a3b8";
  ctx.font = "bold 13px Segoe UI, sans-serif";
  ctx.fillText(`MAGNET: ${player.magnetOn ? "ON" : "OFF"}`, 52, 59);
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  updatePlayer(dt);
  updateParticles(dt);

  drawBackground();
  for (const s of structures) {
    drawStructure(s);
  }
  drawPlayer();
  drawParticles();
  drawHUD();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
