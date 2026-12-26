(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const statusBadge = document.getElementById('status-badge');
  const polarityBadge = document.getElementById('polarity-badge');

  // Logical game dimensions (single-screen arena)
  const WIDTH = 960;
  const HEIGHT = 540;
  const FLOOR_Y = HEIGHT - 40;
  const CEIL_Y = 40;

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
    x: 120,
    y: FLOOR_Y - 48,
    w: 32,
    h: 48,
    vx: 0,
    vy: 0,
    grounded: false,
  };

  // Basic single-screen level geometry (walls & floor/ceiling)
  const platforms = [
    { x: 0, y: 0, w: WIDTH, h: CEIL_Y, magnetic: true },
    { x: 0, y: FLOOR_Y, w: WIDTH, h: HEIGHT - FLOOR_Y, magnetic: true },
    { x: 300, y: 340, w: 160, h: 20, magnetic: true },
    { x: 560, y: 200, w: 160, h: 20, magnetic: true },
  ];

  function resetGame() {
    game.mode = 'ready';
    game.gravityDir = 1;
    game.elapsed = 0;

    player.x = 120;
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

  function update(dt) {
    if (game.mode !== 'playing') return;

    game.elapsed += dt;

    // Horizontal movement
    let moveDir = 0;
    if (keys.left) moveDir -= 1;
    if (keys.right) moveDir += 1;
    player.vx = moveDir * CONFIG.moveSpeed;
    player.x += player.vx * dt;

    // Keep player inside screen bounds horizontally
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > WIDTH) player.x = WIDTH - player.w;

    // Vertical gravity movement (placeholder for full Phase 2 physics)
    player.vy += CONFIG.gravity * game.gravityDir * dt;
    if (player.vy > CONFIG.maxFallSpeed) player.vy = CONFIG.maxFallSpeed;
    if (player.vy < -CONFIG.maxFallSpeed) player.vy = -CONFIG.maxFallSpeed;

    player.y += player.vy * dt;
    player.grounded = false;

    // Simple collision with floor and ceiling
    if (player.y + player.h > FLOOR_Y) {
      player.y = FLOOR_Y - player.h;
      player.vy = 0;
      if (game.gravityDir === 1) player.grounded = true;
    } else if (player.y < CEIL_Y) {
      player.y = CEIL_Y;
      player.vy = 0;
      if (game.gravityDir === -1) player.grounded = true;
    }
  }

  function drawBackground() {
    ctx.fillStyle = '#0d131f';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle industrial grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    const grid = 40;
    for (let x = 0; x <= WIDTH; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= HEIGHT; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }
  }

  function drawPlatforms() {
    for (const p of platforms) {
      ctx.fillStyle = '#1d283b';
      ctx.fillRect(p.x, p.y, p.w, p.h);

      if (p.magnetic) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(p.x, p.y, p.w, 3);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(p.x, p.y + p.h - 3, p.w, 3);
      }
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
    drawPlatforms();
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
