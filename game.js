(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const statusBadge = document.getElementById('status-badge');
  const bootsBadge = document.getElementById('boots-badge');
  const polarityBadge = document.getElementById('polarity-badge');

  // Logical game dimensions (single-screen arena)
  const WIDTH = 960;
  const HEIGHT = 540;
  const WALL_T = 36;
  const FLOOR_Y = HEIGHT - 44;
  const CEIL_Y = 44;

  // Game configuration
  const CONFIG = {
    moveSpeed: 290,
    accel: 2200,
    friction: 1800,
    gravity: 1450,
    jumpSpeed: 540,
    maxFallSpeed: 760,
    coyoteTime: 0.1,
    jumpBuffer: 0.1,
  };

  // Input state
  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
  };

  // Core game state
  const game = {
    mode: 'ready', // 'ready' | 'playing' | 'paused'
    gravityDir: 1, // 1 = down, -1 = up
    bootsOn: true, // Magnet boots enabled/disabled
    elapsed: 0,
    lastTime: 0,
  };

  // Player entity
  const player = {
    x: 84,
    y: FLOOR_Y - 48,
    w: 32,
    h: 48,
    vx: 0,
    vy: 0,
    facing: 1, // 1 = right, -1 = left
    grounded: false,
    magnetized: false, // Currently locked onto a magnetic metal surface
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    animTime: 0,
  };

  // Level geometry: floors, metal ceilings, metal walls, and platforms
  const solids = [
    // Metal ceiling
    { x: 0, y: 0, w: WIDTH, h: CEIL_Y, type: 'ceiling', magnetic: true },
    // Metal floor
    { x: 0, y: FLOOR_Y, w: WIDTH, h: HEIGHT - FLOOR_Y, type: 'floor', magnetic: true },
    // Outer metal walls
    { x: 0, y: CEIL_Y, w: WALL_T, h: FLOOR_Y - CEIL_Y, type: 'wall', magnetic: false },
    { x: WIDTH - WALL_T, y: CEIL_Y, w: WALL_T, h: FLOOR_Y - CEIL_Y, type: 'wall', magnetic: false },

    // Interior vertical metal pillar (wall)
    { x: 462, y: 230, w: 36, h: 150, type: 'wall', magnetic: false },

    // Elevated metal platforms
    { x: 140, y: 360, w: 180, h: 24, type: 'platform', magnetic: true },
    { x: 240, y: 210, w: 150, h: 24, type: 'platform', magnetic: true },
    { x: 560, y: 340, w: 170, h: 24, type: 'platform', magnetic: true },
    { x: 640, y: 180, w: 190, h: 24, type: 'platform', magnetic: true },
    { x: 790, y: 380, w: 134, h: 24, type: 'platform', magnetic: true },
  ];

  // Decorative background elements
  const bgLights = [180, 480, 780];
  const bgPipes = [
    { x: 110, w: 14 },
    { x: 132, w: 8 },
    { x: 820, w: 14 },
    { x: 842, w: 10 },
  ];

  function resetGame() {
    game.mode = 'ready';
    game.gravityDir = 1;
    game.bootsOn = true;
    game.elapsed = 0;

    player.x = 84;
    player.y = FLOOR_Y - player.h;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = true;
    player.magnetized = true;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.animTime = 0;

    updateHud();
  }

  function updateHud() {
    statusBadge.textContent = game.mode.toUpperCase();
    const isDown = game.gravityDir === 1;
    bootsBadge.textContent = game.bootsOn ? 'BOOTS: ON' : 'BOOTS: OFF';
    bootsBadge.className = `badge ${game.bootsOn ? (isDown ? 'polarity-down' : 'polarity-up') : ''}`;
    polarityBadge.textContent = isDown ? 'GRAVITY: DOWN' : 'GRAVITY: UP';
    polarityBadge.className = `badge ${isDown ? 'polarity-down' : 'polarity-up'}`;
  }

  function toggleBoots() {
    if (game.mode !== 'playing') return;
    game.bootsOn = !game.bootsOn;
    if (!game.bootsOn && game.gravityDir === -1) {
      // Turning boots off releases from ceilings and restores normal gravity
      game.gravityDir = 1;
      player.grounded = false;
      player.magnetized = false;
    }
    updateHud();
  }

  function handleAction() {
    if (game.mode === 'ready') {
      game.mode = 'playing';
      updateHud();
      return;
    }

    if (game.mode === 'playing') {
      if (!game.bootsOn) {
        game.bootsOn = true;
      }
      game.gravityDir *= -1;
      player.grounded = false;
      player.magnetized = false;
      player.coyoteTimer = 0;
      updateHud();
    }
  }

  function togglePause() {
    if (game.mode === 'playing') {
      game.mode = 'paused';
    } else if (game.mode === 'paused') {
      game.mode = 'playing';
    }
    updateHud();
  }

  function triggerJump() {
    if (game.mode === 'ready') {
      game.mode = 'playing';
      updateHud();
    }
    player.jumpBufferTimer = CONFIG.jumpBuffer;
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.jumpHeld = true;
      if (!e.repeat) triggerJump();
    }

    if (e.repeat) return;

    if (e.code === 'Space') handleAction();
    if (e.code === 'KeyM' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') toggleBoots();
    if (e.code === 'KeyP') togglePause();
    if (e.code === 'KeyR') resetGame();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.jumpHeld = false;
      // Variable jump height: cut upward velocity if jump is released early
      if (player.vy * game.gravityDir < 0) {
        player.vy *= 0.5;
      }
    }
  });

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function approach(current, target, maxDelta) {
    if (current < target) return Math.min(current + maxDelta, target);
    if (current > target) return Math.max(current - maxDelta, target);
    return target;
  }

  function update(dt) {
    if (game.mode !== 'playing') return;

    game.elapsed += dt;

    // Horizontal movement with acceleration & friction
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.vx = approach(player.vx, moveDir * CONFIG.moveSpeed, CONFIG.accel * dt);
    } else {
      player.vx = approach(player.vx, 0, CONFIG.friction * dt);
    }

    player.x += player.vx * dt;

    // X-axis collision resolution
    for (const s of solids) {
      if (!rectsOverlap(player, s)) continue;
      if (player.vx > 0) {
        player.x = s.x - player.w;
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
      }
      player.vx = 0;
    }

    // Update coyote & jump buffer timers
    if (player.grounded) {
      player.coyoteTimer = CONFIG.coyoteTime;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    // Execute buffered jump if grounded (or within coyote time)
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = -CONFIG.jumpSpeed * game.gravityDir;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
    }

    // Vertical gravity movement
    player.vy += CONFIG.gravity * game.gravityDir * dt;
    if (player.vy > CONFIG.maxFallSpeed) player.vy = CONFIG.maxFallSpeed;
    if (player.vy < -CONFIG.maxFallSpeed) player.vy = -CONFIG.maxFallSpeed;

    player.y += player.vy * dt;
    player.grounded = false;
    player.magnetized = false;

    // Y-axis collision resolution & magnetic surface attachment
    for (const s of solids) {
      if (!rectsOverlap(player, s)) continue;
      if (player.vy > 0) {
        player.y = s.y - player.h;
        player.vy = 0;
        if (game.gravityDir === 1) {
          player.grounded = true;
          if (game.bootsOn && s.magnetic) player.magnetized = true;
        }
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
        if (game.gravityDir === -1) {
          player.grounded = true;
          if (game.bootsOn && s.magnetic) player.magnetized = true;
        }
      }
    }

    // Walk animation phase
    if (player.grounded && Math.abs(player.vx) > 20) {
      player.animTime += dt * 12;
    } else {
      player.animTime = 0;
    }
  }

  function drawBackground() {
    const bgGrad = ctx.createLinearGradient(0, CEIL_Y, 0, FLOOR_Y);
    bgGrad.addColorStop(0, '#0c1320');
    bgGrad.addColorStop(0.5, '#111a2b');
    bgGrad.addColorStop(1, '#0b111c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Wall paneling grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    const panelW = 96;
    const panelH = 88;
    for (let x = WALL_T; x < WIDTH - WALL_T; x += panelW) {
      for (let y = CEIL_Y; y < FLOOR_Y; y += panelH) {
        ctx.strokeRect(x + 2, y + 2, panelW - 4, panelH - 4);
      }
    }

    // Structural cross-brace girder in center
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(WALL_T, CEIL_Y);
    ctx.lineTo(WIDTH - WALL_T, FLOOR_Y);
    ctx.moveTo(WIDTH - WALL_T, CEIL_Y);
    ctx.lineTo(WALL_T, FLOOR_Y);
    ctx.stroke();

    // Recessed vertical conduits / pipes
    for (const pipe of bgPipes) {
      ctx.fillStyle = '#182235';
      ctx.fillRect(pipe.x, CEIL_Y, pipe.w, FLOOR_Y - CEIL_Y);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(pipe.x + 2, CEIL_Y, 3, FLOOR_Y - CEIL_Y);
      ctx.fillStyle = '#253247';
      for (let y = CEIL_Y + 40; y < FLOOR_Y; y += 90) {
        ctx.fillRect(pipe.x - 2, y, pipe.w + 4, 8);
      }
    }

    // Overhead lab lights with soft cones
    for (const lx of bgLights) {
      const cone = ctx.createLinearGradient(lx, CEIL_Y, lx, FLOOR_Y - 80);
      cone.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      cone.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx - 26, CEIL_Y);
      ctx.lineTo(lx + 26, CEIL_Y);
      ctx.lineTo(lx + 115, FLOOR_Y);
      ctx.lineTo(lx - 115, FLOOR_Y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2c3c56';
      ctx.fillRect(lx - 30, CEIL_Y, 60, 8);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(lx - 22, CEIL_Y + 5, 44, 3);
    }

    // Subtle horizontal polarity guide stripe
    ctx.strokeStyle =
      game.gravityDir === 1 ? 'rgba(56, 189, 248, 0.08)' : 'rgba(249, 115, 22, 0.08)';
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WALL_T, HEIGHT / 2);
    ctx.lineTo(WIDTH - WALL_T, HEIGHT / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawRivets(x, y, w, h, step = 48) {
    ctx.fillStyle = '#0f172a';
    for (let rx = x + 12; rx < x + w - 8; rx += step) {
      ctx.beginPath();
      ctx.arc(rx, y + h / 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMetalBlock(s) {
    const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    if (s.type === 'wall') {
      grad.addColorStop(0, '#334155');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#0f172a');
    } else {
      grad.addColorStop(0, '#2c3b52');
      grad.addColorStop(1, '#162033');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(s.x, s.y, s.w, s.h);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(s.x + 0.75, s.y + 0.75, s.w - 1.5, s.h - 1.5);

    if (s.type === 'wall') {
      ctx.fillStyle = '#0b0f17';
      for (let ry = s.y + 18; ry < s.y + s.h - 10; ry += 38) {
        ctx.beginPath();
        ctx.arc(s.x + 8, ry, 2.2, 0, Math.PI * 2);
        ctx.arc(s.x + s.w - 8, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (s.x > WALL_T && s.x < WIDTH - WALL_T) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(s.x + 4, s.y + 4, s.w - 8, s.h - 8);
        ctx.clip();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.lineWidth = 6;
        for (let dy = -40; dy < s.h + 40; dy += 20) {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y + dy);
          ctx.lineTo(s.x + s.w, s.y + dy + 24);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else {
      drawRivets(s.x, s.y, s.w, s.h);
    }

    if (s.magnetic) {
      if (s.type === 'floor' || s.type === 'platform') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(s.x, s.y, s.w, 4);
      }
      if (s.type === 'ceiling' || s.type === 'platform') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4);
      }
    }
  }

  function drawEnvironment() {
    for (const s of solids) {
      drawMetalBlock(s);
    }
  }

  function drawPlayer() {
    const isDown = game.gravityDir === 1;
    const bootColor = isDown ? '#38bdf8' : '#f97316';
    const stride = player.grounded ? Math.sin(player.animTime) * 4 : 0;

    ctx.save();
    // Flip character vertically around center when gravity is inverted
    ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
    ctx.scale(player.facing, game.gravityDir);

    const hw = player.w / 2;
    const hh = player.h / 2;

    // Subtle boot glow when magnet boots are enabled
    if (game.bootsOn) {
      ctx.fillStyle = isDown ? 'rgba(56, 189, 248, 0.28)' : 'rgba(249, 115, 22, 0.28)';
      ctx.fillRect(-hw - 3, hh - 9, player.w + 6, 13);

      // Extra magnetic field pulse when locked onto a metal surface
      if (player.magnetized) {
        ctx.strokeStyle = isDown ? 'rgba(56, 189, 248, 0.85)' : 'rgba(249, 115, 22, 0.85)';
        ctx.lineWidth = 1.5;
        const pulse = Math.sin(game.elapsed * 14) * 2;
        ctx.beginPath();
        ctx.moveTo(-hw + 2, hh + 2 + pulse * 0.4);
        ctx.lineTo(hw - 2, hh + 2 + pulse * 0.4);
        ctx.stroke();
      }
    }

    // Legs / boots
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-hw + 4 + stride, hh - 16, 9, 10);
    ctx.fillRect(hw - 13 - stride, hh - 16, 9, 10);

    ctx.fillStyle = game.bootsOn ? bootColor : '#64748b';
    ctx.fillRect(-hw + 2 + stride, hh - 8, 12, 8);
    ctx.fillRect(hw - 14 - stride, hh - 8, 12, 8);

    // Torso
    ctx.fillStyle = '#e6edf7';
    ctx.fillRect(-hw + 5, -hh + 16, player.w - 10, 18);

    // Helmet
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-hw + 4, -hh + 2, player.w - 8, 16);

    // Visor facing right in local space
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(-1, -hh + 6, 11, 7);
    ctx.fillStyle = bootColor;
    ctx.fillRect(5, -hh + 7, 4, 5);

    ctx.restore();
  }

  function drawOverlay() {
    if (game.mode === 'playing') return;

    ctx.fillStyle = 'rgba(11, 15, 23, 0.55)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6edf7';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      game.mode === 'ready' ? 'MAGNET BOOTS' : 'PAUSED',
      WIDTH / 2,
      HEIGHT / 2 - 12
    );

    ctx.fillStyle = '#8b9bb4';
    ctx.font = '500 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      game.mode === 'ready' ? 'Press SPACE to start' : 'Press P to resume',
      WIDTH / 2,
      HEIGHT / 2 + 22
    );
  }

  function render() {
    drawBackground();
    drawEnvironment();
    drawPlayer();
    drawOverlay();
  }

  function loop(timestamp) {
    if (!game.lastTime) game.lastTime = timestamp;
    const dt = Math.min((timestamp - game.lastTime) / 1000, 0.05);
    game.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  resetGame();
  requestAnimationFrame(loop);
})();
