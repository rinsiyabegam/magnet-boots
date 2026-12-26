(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const statusBadge = document.getElementById('status-badge');
  const polarityBadge = document.getElementById('polarity-badge');

  // Logical game dimensions (single-screen arena)
  const WIDTH = 960;
  const HEIGHT = 540;
  const WALL_T = 36;
  const FLOOR_Y = HEIGHT - 44;
  const CEIL_Y = 44;

  // Game configuration
  const CONFIG = {
    moveSpeed: 280,
    gravity: 1400,
    maxFallSpeed: 760,
  };

  // Input state
  const keys = {
    left: false,
    right: false,
  };

  // Core game state
  const game = {
    mode: 'ready', // 'ready' | 'playing' | 'paused'
    gravityDir: 1, // 1 = down, -1 = up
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
    grounded: false,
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
    game.elapsed = 0;

    player.x = 84;
    player.y = FLOOR_Y - player.h;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;

    updateHud();
  }

  function updateHud() {
    statusBadge.textContent = game.mode.toUpperCase();
    const isDown = game.gravityDir === 1;
    polarityBadge.textContent = isDown ? 'GRAVITY: DOWN' : 'GRAVITY: UP';
    polarityBadge.className = `badge ${isDown ? 'polarity-down' : 'polarity-up'}`;
  }

  function handleAction() {
    if (game.mode === 'ready') {
      game.mode = 'playing';
      updateHud();
      return;
    }

    if (game.mode === 'playing') {
      game.gravityDir *= -1;
      player.grounded = false;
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

  // Input listeners
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;

    if (e.repeat) return;

    if (e.code === 'Space') handleAction();
    if (e.code === 'KeyP') togglePause();
    if (e.code === 'KeyR') resetGame();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  });

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function update(dt) {
    if (game.mode !== 'playing') return;

    game.elapsed += dt;

    // Horizontal movement & wall collisions
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;
    player.vx = moveDir * CONFIG.moveSpeed;
    player.x += player.vx * dt;

    for (const s of solids) {
      if (!rectsOverlap(player, s)) continue;
      if (player.vx > 0) {
        player.x = s.x - player.w;
      } else if (player.vx < 0) {
        player.x = s.x + s.w;
      }
      player.vx = 0;
    }

    // Vertical gravity movement & floor/ceiling/platform collisions
    player.vy += CONFIG.gravity * game.gravityDir * dt;
    if (player.vy > CONFIG.maxFallSpeed) player.vy = CONFIG.maxFallSpeed;
    if (player.vy < -CONFIG.maxFallSpeed) player.vy = -CONFIG.maxFallSpeed;

    player.y += player.vy * dt;
    player.grounded = false;

    for (const s of solids) {
      if (!rectsOverlap(player, s)) continue;
      if (player.vy > 0) {
        player.y = s.y - player.h;
        player.vy = 0;
        if (game.gravityDir === 1) player.grounded = true;
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
        if (game.gravityDir === -1) player.grounded = true;
      }
    }
  }

  function drawBackground() {
    // Deep industrial base gradient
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
      // Pipe clamps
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

      // Light fixture housing
      ctx.fillStyle = '#2c3c56';
      ctx.fillRect(lx - 30, CEIL_Y, 60, 8);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(lx - 22, CEIL_Y + 5, 44, 3);
    }

    // Subtle horizontal polarity guide stripe in the middle of the chamber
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
    // Base brushed-metal fill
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

    // Subtle bevel border
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(s.x + 0.75, s.y + 0.75, s.w - 1.5, s.h - 1.5);

    if (s.type === 'wall') {
      // Vertical rivets along metal walls
      ctx.fillStyle = '#0b0f17';
      for (let ry = s.y + 18; ry < s.y + s.h - 10; ry += 38) {
        ctx.beginPath();
        ctx.arc(s.x + 8, ry, 2.2, 0, Math.PI * 2);
        ctx.arc(s.x + s.w - 8, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle diagonal warning stripes on inner pillar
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

    // Magnetic contact strips (blue = top/down polarity, orange = bottom/up polarity)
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

    // Body
    ctx.fillStyle = '#e6edf7';
    ctx.fillRect(player.x + 4, player.y + 6, player.w - 8, player.h - 12);

    // Visor
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(player.x + 8, player.y + 12, player.w - 16, 8);

    // Magnet boots (highlight edge facing current gravity direction)
    ctx.fillStyle = bootColor;
    if (isDown) {
      ctx.fillRect(player.x, player.y + player.h - 8, player.w, 8);
    } else {
      ctx.fillRect(player.x, player.y, player.w, 8);
    }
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
