(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const levelBadge = document.getElementById('level-badge');
  const scoreBadge = document.getElementById('score-badge');
  const timeBadge = document.getElementById('time-badge');
  const targetsBadge = document.getElementById('targets-badge');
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
    moveSpeed: 300,
    accel: 2400,
    friction: 2000,
    airAccel: 1700,
    airFriction: 600,
    gravity: 1450,
    jumpSpeed: 540,
    maxFallSpeed: 760,
    coyoteTime: 0.1,
    jumpBuffer: 0.1,
  };

  // Gravity direction vectors for all 4 surfaces
  const DIRS = {
    down: { gx: 0, gy: 1, label: 'FLOOR', isAlt: false },
    right: { gx: 1, gy: 0, label: 'RIGHT WALL', isAlt: true },
    up: { gx: 0, gy: -1, label: 'CEILING', isAlt: true },
    left: { gx: -1, gy: 0, label: 'LEFT WALL', isAlt: false },
  };
  const DIR_ORDER = ['down', 'right', 'up', 'left'];

  // Input state
  const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
  };

  // Core game state
  const game = {
    mode: 'ready', // 'ready' | 'playing' | 'paused' | 'won' | 'timeout'
    levelIndex: 0,
    surfaceDir: 'down', // 'down' | 'up' | 'left' | 'right'
    bootsOn: true,
    elapsed: 0,
    timeLeft: 60,
    score: 0,
    flips: 0,
    deaths: 0,
    usedCeiling: false,
    lastTime: 0,
  };

  // Player entity (uses square hitbox so 90-degree surface rotation is seamless)
  const player = {
    x: 84,
    y: FLOOR_Y - 38,
    w: 38,
    h: 38,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    magnetized: false,
    wasMagnetized: false,
    visualAngle: 0,
    scaleX: 1,
    scaleY: 1,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    animTime: 0,
  };

  // Magnetic attachment & detachment particles
  let particles = [];

  const OUTER_WALLS = [
    { x: 0, y: 0, w: WIDTH, h: CEIL_Y, type: 'ceiling', magnetic: true },
    { x: 0, y: FLOOR_Y, w: WIDTH, h: HEIGHT - FLOOR_Y, type: 'floor', magnetic: true },
    { x: 0, y: CEIL_Y, w: WALL_T, h: FLOOR_Y - CEIL_Y, type: 'wall', magnetic: true },
    { x: WIDTH - WALL_T, y: CEIL_Y, w: WALL_T, h: FLOOR_Y - CEIL_Y, type: 'wall', magnetic: true },
  ];

  // Level definitions
  const LEVELS = [
    {
      name: 'LEVEL 1',
      timeLimit: 60,
      spawn: { x: 84, y: FLOOR_Y - 38 },
      requireCeiling: true,
      showTutorial: true,
      solids: [
        ...OUTER_WALLS,
        { x: 350, y: 240, w: 46, h: FLOOR_Y - 240, type: 'wall', magnetic: false },
        { x: 560, y: 220, w: 200, h: 24, type: 'platform', magnetic: true },
        { x: 640, y: FLOOR_Y - 36, w: 44, h: 36, type: 'obstacle', magnetic: false },
      ],
      hazards: [
        { x: 256, y: FLOOR_Y - 14, w: 94, h: 14, side: 'floor' },
        { x: 740, y: CEIL_Y, w: 120, h: 14, side: 'ceiling' },
        { x: 632, y: 206, w: 56, h: 14, side: 'floor' },
      ],
      goal: { x: WIDTH - WALL_T - 72, y: FLOOR_Y - 72, w: 46, h: 72 },
      targets: [],
      dynamicHazards: [],
    },
    {
      name: 'LEVEL 2',
      timeLimit: 75,
      spawn: { x: 70, y: FLOOR_Y - 38 },
      requireCeiling: true,
      showTutorial: false,
      solids: [
        ...OUTER_WALLS,
        // Lower-left magnetic step up
        { x: 165, y: 370, w: 110, h: 24, type: 'platform', magnetic: true },
        // First vertical magnetic pillar from ceiling
        { x: 300, y: CEIL_Y, w: 36, h: 230, type: 'wall', magnetic: true },
        // Mid-lower magnetic bridge
        { x: 390, y: 350, w: 140, h: 24, type: 'platform', magnetic: true },
        // Second vertical magnetic pillar from floor
        { x: 580, y: 240, w: 36, h: FLOOR_Y - 240, type: 'wall', magnetic: true },
        // Upper-right magnetic landing deck near exit
        { x: 720, y: 185, w: 204, h: 24, type: 'platform', magnetic: true },
        // Central obstacle block
        { x: 436, y: 314, w: 42, h: 36, type: 'obstacle', magnetic: false },
      ],
      hazards: [
        // Floor spikes under the first ceiling pillar
        { x: 250, y: FLOOR_Y - 14, w: 180, h: 14, side: 'floor' },
        // Floor spikes before the second pillar
        { x: 496, y: FLOOR_Y - 14, w: 84, h: 14, side: 'floor' },
        // Ceiling spikes between pillars
        { x: 410, y: CEIL_Y, w: 140, h: 14, side: 'ceiling' },
        // Floor spikes beneath the upper-right exit deck
        { x: 660, y: FLOOR_Y - 14, w: 200, h: 14, side: 'floor' },
      ],
      goal: { x: WIDTH - WALL_T - 66, y: 185 - 72, w: 46, h: 72 },
      targets: [
        { x: 206, y: 74, w: 28, h: 28, label: 'A', collected: false },
        { x: 444, y: 266, w: 28, h: 28, label: 'B', collected: false },
      ],
      dynamicHazards: [
        // Moving plasma drone patrolling horizontally between the two pillars
        { type: 'mover', x1: 356, y1: 180, x2: 530, y2: 180, w: 26, h: 26, speed: 1.5, phase: 0 },
        // Timed vertical laser gate guarding the approach to the exit deck
        { type: 'laser', x: 676, y: CEIL_Y, w: 10, h: FLOOR_Y - CEIL_Y, cycle: 3.4, onTime: 1.1, warnTime: 0.6, phase: 0.5 },
      ],
    },
    {
      name: 'LEVEL 3',
      timeLimit: 90,
      spawn: { x: 66, y: FLOOR_Y - 38 },
      requireCeiling: true,
      showTutorial: false,
      solids: [
        ...OUTER_WALLS,
        // Narrow magnetic stepping platforms
        { x: 150, y: 380, w: 72, h: 20, type: 'platform', magnetic: true },
        { x: 280, y: 270, w: 68, h: 20, type: 'platform', magnetic: true },
        // Staggered vertical magnetic pillars
        { x: 400, y: CEIL_Y, w: 30, h: 220, type: 'wall', magnetic: true },
        { x: 520, y: 230, w: 30, h: FLOOR_Y - 230, type: 'wall', magnetic: true },
        // Narrow high bridge for Target B
        { x: 600, y: 155, w: 80, h: 20, type: 'platform', magnetic: true },
        // Narrow lower-right recovery ledge
        { x: 700, y: 355, w: 78, h: 20, type: 'platform', magnetic: true },
        // Final exit perch
        { x: 810, y: 220, w: 114, h: 22, type: 'platform', magnetic: true },
        // Solid block forcing a flip near the first pillar
        { x: 446, y: FLOOR_Y - 46, w: 42, h: 46, type: 'obstacle', magnetic: false },
      ],
      hazards: [
        { x: 180, y: FLOOR_Y - 14, w: 240, h: 14, side: 'floor' },
        { x: 550, y: FLOOR_Y - 14, w: 300, h: 14, side: 'floor' },
        { x: 220, y: CEIL_Y, w: 160, h: 14, side: 'ceiling' },
        { x: 690, y: CEIL_Y, w: 150, h: 14, side: 'ceiling' },
      ],
      goal: { x: WIDTH - WALL_T - 64, y: 220 - 72, w: 46, h: 72 },
      targets: [
        { x: 298, y: 226, w: 28, h: 28, label: 'A', collected: false },
        { x: 626, y: 112, w: 28, h: 28, label: 'B', collected: false },
      ],
      dynamicHazards: [
        // Fast horizontal drone sweeping mid-chamber
        { type: 'mover', x1: 220, y1: 180, x2: 360, y2: 180, w: 24, h: 24, speed: 2.3, phase: 0 },
        // Vertical drone guarding the right corridor
        { type: 'mover', x1: 760, y1: 130, x2: 760, y2: 310, w: 24, h: 24, speed: 2.1, phase: 1.2 },
        // Timed laser gate between the two pillars
        { type: 'laser', x: 472, y: CEIL_Y, w: 10, h: FLOOR_Y - CEIL_Y, cycle: 2.9, onTime: 1.0, warnTime: 0.55, phase: 0.2 },
        // Second timed laser gate near the exit perch
        { type: 'laser', x: 682, y: CEIL_Y, w: 10, h: FLOOR_Y - CEIL_Y, cycle: 3.1, onTime: 1.0, warnTime: 0.55, phase: 1.5 },
      ],
    },
  ];

  let solids = LEVELS[0].solids;
  let hazards = LEVELS[0].hazards;
  let goal = LEVELS[0].goal;
  let targets = LEVELS[0].targets.map((t) => ({ ...t }));
  let dynamicHazards = LEVELS[0].dynamicHazards;

  function loadLevel(index) {
    game.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[game.levelIndex];
    solids = lvl.solids;
    hazards = lvl.hazards;
    goal = lvl.goal;
    dynamicHazards = lvl.dynamicHazards;
    resetGame();
  }

  const bgLights = [180, 480, 780];
  const bgPipes = [
    { x: 110, w: 14 },
    { x: 132, w: 8 },
    { x: 820, w: 14 },
    { x: 842, w: 10 },
  ];

  function getDir() {
    return DIRS[game.surfaceDir];
  }

  function resetGame() {
    game.mode = 'ready';
    game.surfaceDir = 'down';
    game.bootsOn = true;
    game.elapsed = 0;
    game.score = 0;
    game.flips = 0;
    game.deaths = 0;
    game.usedCeiling = false;

    const lvl = LEVELS[game.levelIndex];
    game.timeLeft = lvl.timeLimit;
    targets = lvl.targets.map((t) => ({ ...t, collected: false }));
    player.x = lvl.spawn.x;
    player.y = lvl.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = true;
    player.magnetized = true;
    player.wasMagnetized = true;
    player.visualAngle = 0;
    player.scaleX = 1;
    player.scaleY = 1;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.animTime = 0;
    particles = [];

    updateHud();
  }

  function updateHud() {
    const dir = getDir();
    levelBadge.textContent = `LEVEL ${game.levelIndex + 1}/${LEVELS.length}`;
    scoreBadge.textContent = `SCORE: ${game.score}`;
    const secs = Math.ceil(game.timeLeft);
    timeBadge.textContent = `TIME: ${secs}s`;
    timeBadge.className = `badge ${secs <= 15 ? 'polarity-up' : 'polarity-down'}`;
    if (targets.length > 0) {
      const done = targets.filter((t) => t.collected).length;
      targetsBadge.style.display = 'inline-block';
      targetsBadge.textContent = `TARGETS: ${done}/${targets.length}`;
      targetsBadge.className = `badge ${done === targets.length ? 'polarity-down' : 'polarity-up'}`;
    } else {
      targetsBadge.style.display = 'none';
    }
    statusBadge.textContent = game.mode.toUpperCase();
    bootsBadge.textContent = game.bootsOn ? 'BOOTS: ON' : 'BOOTS: OFF';
    bootsBadge.className = `badge ${game.bootsOn ? (dir.isAlt ? 'polarity-up' : 'polarity-down') : ''}`;
    polarityBadge.textContent = `SURFACE: ${dir.label}`;
    polarityBadge.className = `badge ${dir.isAlt ? 'polarity-up' : 'polarity-down'}`;
  }

  function getTargetAngle() {
    if (game.surfaceDir === 'right') return -Math.PI / 2;
    if (game.surfaceDir === 'up') return Math.PI;
    if (game.surfaceDir === 'left') return Math.PI / 2;
    return 0;
  }

  function spawnParticles(count, isAttach) {
    const dir = getDir();
    const color = dir.isAlt ? '#f97316' : '#38bdf8';
    const cx = player.x + player.w / 2 + dir.gx * (player.w / 2);
    const cy = player.y + player.h / 2 + dir.gy * (player.h / 2);

    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 1.4;
      const speed = isAttach ? 70 + Math.random() * 140 : 40 + Math.random() * 90;
      const baseAngle = Math.atan2(-dir.gy, -dir.gx) + spread;
      particles.push({
        x: cx + (Math.random() - 0.5) * 18 * Math.abs(dir.gy),
        y: cy + (Math.random() - 0.5) * 18 * Math.abs(dir.gx),
        vx: Math.cos(baseAngle) * speed,
        vy: Math.sin(baseAngle) * speed,
        life: 0,
        maxLife: isAttach ? 0.25 + Math.random() * 0.18 : 0.2 + Math.random() * 0.15,
        size: isAttach ? 3 + Math.random() * 2.5 : 2.5 + Math.random() * 2,
        color,
      });
    }
  }

  function setSurfaceDir(newDir) {
    if (game.mode === 'ready') {
      game.mode = 'playing';
    }
    if (game.mode !== 'playing') return;
    if (game.surfaceDir !== newDir || !game.bootsOn) {
      if (player.magnetized) spawnParticles(7, false);
      player.scaleX = 0.84;
      player.scaleY = 1.22;
      game.flips += 1;
    }
    game.bootsOn = true;
    game.surfaceDir = newDir;
    player.grounded = false;
    player.magnetized = false;
    player.coyoteTimer = 0;
    updateHud();
  }

  function rotateSurface(step) {
    const idx = DIR_ORDER.indexOf(game.surfaceDir);
    const nextIdx = (idx + step + DIR_ORDER.length) % DIR_ORDER.length;
    setSurfaceDir(DIR_ORDER[nextIdx]);
  }

  function flipOpposite() {
    if (game.mode === 'ready') {
      game.mode = 'playing';
      updateHud();
      return;
    }
    if (game.mode === 'timeout') {
      resetGame();
      return;
    }
    if (game.mode === 'won') {
      if (game.levelIndex < LEVELS.length - 1) {
        loadLevel(game.levelIndex + 1);
      } else {
        loadLevel(0);
      }
      return;
    }
    rotateSurface(2);
  }

  function toggleBoots() {
    if (game.mode !== 'playing') return;
    game.bootsOn = !game.bootsOn;
    if (!game.bootsOn && game.surfaceDir !== 'down') {
      game.surfaceDir = 'down';
      player.grounded = false;
      player.magnetized = false;
    }
    updateHud();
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

  function cutJumpVelocity() {
    const { gx, gy } = getDir();
    if (gx === 0 && player.vy * gy < 0) player.vy *= 0.5;
    if (gy === 0 && player.vx * gx < 0) player.vx *= 0.5;
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.left = true;
      if (e.shiftKey && !e.repeat) {
        setSurfaceDir('left');
        return;
      }
      if (!e.repeat && game.surfaceDir === 'right') triggerJump();
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.right = true;
      if (e.shiftKey && !e.repeat) {
        setSurfaceDir('right');
        return;
      }
      if (!e.repeat && game.surfaceDir === 'left') triggerJump();
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.up = true;
      if (e.shiftKey && !e.repeat) {
        setSurfaceDir('up');
        return;
      }
      if (!e.repeat && game.surfaceDir === 'down') triggerJump();
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      keys.down = true;
      if (e.shiftKey && !e.repeat) {
        setSurfaceDir('down');
        return;
      }
      if (!e.repeat && game.surfaceDir === 'up') triggerJump();
    }

    if (e.repeat) return;

    if (e.code === 'Space') flipOpposite();
    if (e.code === 'KeyQ') rotateSurface(-1);
    if (e.code === 'KeyE') rotateSurface(1);
    if (e.code === 'KeyM' || e.code === 'KeyF') toggleBoots();
    if (e.code === 'KeyP') togglePause();
    if (e.code === 'KeyR') resetGame();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      keys.left = false;
      if (game.surfaceDir === 'right') cutJumpVelocity();
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      keys.right = false;
      if (game.surfaceDir === 'left') cutJumpVelocity();
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.up = false;
      if (game.surfaceDir === 'down') cutJumpVelocity();
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      keys.down = false;
      if (game.surfaceDir === 'up') cutJumpVelocity();
    }
  });

  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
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

  function getDynamicHazardRect(dh) {
    if (dh.type === 'mover') {
      const t = 0.5 + 0.5 * Math.sin(game.elapsed * dh.speed + dh.phase);
      return {
        x: dh.x1 + (dh.x2 - dh.x1) * t,
        y: dh.y1 + (dh.y2 - dh.y1) * t,
        w: dh.w,
        h: dh.h,
        active: true,
        state: 'on',
      };
    }
    // Timed laser beam
    const localT = (game.elapsed + dh.phase) % dh.cycle;
    const warnStart = dh.cycle - dh.onTime - dh.warnTime;
    const onStart = dh.cycle - dh.onTime;
    let state = 'off';
    if (localT >= onStart) state = 'on';
    else if (localT >= warnStart) state = 'warn';
    return { x: dh.x, y: dh.y, w: dh.w, h: dh.h, active: state === 'on', state };
  }

  function resetPlayerToSpawn() {
    const lvl = LEVELS[game.levelIndex];
    game.deaths += 1;
    game.score = Math.max(0, game.score - 50);
    spawnParticles(14, false);
    player.x = lvl.spawn.x;
    player.y = lvl.spawn.y;
    player.vx = 0;
    player.vy = 0;
    game.surfaceDir = 'down';
    game.bootsOn = true;
    player.grounded = true;
    player.magnetized = true;
    player.wasMagnetized = true;
    updateHud();
  }

  function update(dt) {
    if (game.mode !== 'playing') return;

    game.elapsed += dt;
    game.timeLeft = Math.max(0, game.timeLeft - dt);
    if (game.timeLeft <= 0) {
      game.mode = 'timeout';
      updateHud();
      return;
    }
    timeBadge.textContent = `TIME: ${Math.ceil(game.timeLeft)}s`;
    timeBadge.className = `badge ${game.timeLeft <= 15 ? 'polarity-up' : 'polarity-down'}`;
    const { gx, gy } = getDir();
    const horizontalGravity = gy === 0; // attached to left or right wall

    // Tangent movement axis (parallel to current surface) with grounded vs air tuning
    const activeAccel = player.grounded ? CONFIG.accel : CONFIG.airAccel;
    const activeFriction = player.grounded ? CONFIG.friction : CONFIG.airFriction;
    let moveDir = 0;
    if (!horizontalGravity) {
      if (keys.left) moveDir -= 1;
      if (keys.right) moveDir += 1;
      if (moveDir !== 0) {
        player.facing = moveDir * (gy === 1 ? 1 : -1);
        player.vx = approach(player.vx, moveDir * CONFIG.moveSpeed, activeAccel * dt);
      } else {
        player.vx = approach(player.vx, 0, activeFriction * dt);
      }
    } else {
      if (keys.up) moveDir -= 1;
      if (keys.down) moveDir += 1;
      if (moveDir !== 0) {
        player.facing = moveDir * (gx === 1 ? -1 : 1);
        player.vy = approach(player.vy, moveDir * CONFIG.moveSpeed, activeAccel * dt);
      } else {
        player.vy = approach(player.vy, 0, activeFriction * dt);
      }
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

    // Execute buffered jump away from current surface
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      if (!horizontalGravity) {
        player.vy = -CONFIG.jumpSpeed * gy;
      } else {
        player.vx = -CONFIG.jumpSpeed * gx;
      }
      player.grounded = false;
      player.magnetized = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
    }

    // Apply gravity along active surface axis
    if (!horizontalGravity) {
      player.vy += CONFIG.gravity * gy * dt;
      player.vy = Math.max(-CONFIG.maxFallSpeed, Math.min(CONFIG.maxFallSpeed, player.vy));
    } else {
      player.vx += CONFIG.gravity * gx * dt;
      player.vx = Math.max(-CONFIG.maxFallSpeed, Math.min(CONFIG.maxFallSpeed, player.vx));
    }

    player.grounded = false;
    player.magnetized = false;

    // Sub-stepped AABB collision resolution prevents tunneling through thin platforms/walls
    const maxStepDist = Math.max(Math.abs(player.vx * dt), Math.abs(player.vy * dt));
    const steps = Math.max(1, Math.ceil(maxStepDist / 8));
    const stepDt = dt / steps;

    for (let i = 0; i < steps; i++) {
      // Move & resolve X axis
      player.x += player.vx * stepDt;
      for (const s of solids) {
        if (!rectsOverlap(player, s)) continue;
        if (player.vx > 0) {
          player.x = s.x - player.w;
          if (gx === 1) {
            player.grounded = true;
            if (game.bootsOn && s.magnetic) player.magnetized = true;
          }
        } else if (player.vx < 0) {
          player.x = s.x + s.w;
          if (gx === -1) {
            player.grounded = true;
            if (game.bootsOn && s.magnetic) player.magnetized = true;
          }
        }
        player.vx = 0;
      }

      // Move & resolve Y axis
      player.y += player.vy * stepDt;
      for (const s of solids) {
        if (!rectsOverlap(player, s)) continue;
        if (player.vy > 0) {
          player.y = s.y - player.h;
          if (gy === 1) {
            player.grounded = true;
            if (game.bootsOn && s.magnetic) player.magnetized = true;
          }
        } else if (player.vy < 0) {
          player.y = s.y + s.h;
          if (gy === -1) {
            player.grounded = true;
            if (game.bootsOn && s.magnetic) player.magnetized = true;
          }
        }
        player.vy = 0;
      }
    }

    // Clamp strictly inside outer chamber bounds
    player.x = Math.max(WALL_T, Math.min(WIDTH - WALL_T - player.w, player.x));
    player.y = Math.max(CEIL_Y, Math.min(FLOOR_Y - player.h, player.y));

    // Walk animation phase
    const speedAlongSurface = horizontalGravity ? Math.abs(player.vy) : Math.abs(player.vx);
    if (player.grounded && speedAlongSurface > 20) {
      player.animTime += dt * 12;
    } else {
      player.animTime = 0;
    }

    // Trigger attach/detach feedback animations & navigation reward
    if (player.magnetized && !player.wasMagnetized) {
      player.scaleX = 1.24;
      player.scaleY = 0.78;
      spawnParticles(10, true);
      game.score += 25;
      if (game.surfaceDir === 'up') {
        game.usedCeiling = true;
      }
      updateHud();
    } else if (!player.magnetized && player.wasMagnetized) {
      player.scaleX = 0.86;
      player.scaleY = 1.18;
      spawnParticles(6, false);
    }
    player.wasMagnetized = player.magnetized;

    // Smooth visual rotation towards active surface angle
    const targetAngle = getTargetAngle();
    let diff = targetAngle - player.visualAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.visualAngle += diff * Math.min(1, dt * 16);

    // Smooth squash & stretch recovery
    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    // Check stationary hazards
    for (const h of hazards) {
      if (rectsOverlap(player, h)) {
        resetPlayerToSpawn();
        return;
      }
    }

    // Check dynamic hazards (moving drones & timed lasers)
    for (const dh of dynamicHazards) {
      const r = getDynamicHazardRect(dh);
      if (r.active && rectsOverlap(player, r)) {
        resetPlayerToSpawn();
        return;
      }
    }

    // Check dual targets
    for (const t of targets) {
      if (!t.collected && rectsOverlap(player, t)) {
        t.collected = true;
        game.score += 250;
        spawnParticles(14, true);
        updateHud();
      }
    }

    // Check goal portal (requires ceiling verification & all targets collected)
    const allTargetsCollected = targets.every((t) => t.collected);
    if (game.usedCeiling && allTargetsCollected && rectsOverlap(player, goal)) {
      const noHitBonus = game.deaths === 0 ? 300 : 0;
      const speedBonus = Math.max(0, Math.round(250 - game.elapsed * 10));
      game.score += 500 + noHitBonus + speedBonus;
      game.mode = 'won';
      spawnParticles(18, true);
      updateHud();
    }
  }

  function drawBackground() {
    const bgGrad = ctx.createLinearGradient(0, CEIL_Y, 0, FLOOR_Y);
    bgGrad.addColorStop(0, '#0c1320');
    bgGrad.addColorStop(0.5, '#111a2b');
    bgGrad.addColorStop(1, '#0b111c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = WALL_T; x < WIDTH - WALL_T; x += 96) {
      for (let y = CEIL_Y; y < FLOOR_Y; y += 88) {
        ctx.strokeRect(x + 2, y + 2, 92, 84);
      }
    }

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(WALL_T, CEIL_Y);
    ctx.lineTo(WIDTH - WALL_T, FLOOR_Y);
    ctx.moveTo(WIDTH - WALL_T, CEIL_Y);
    ctx.lineTo(WALL_T, FLOOR_Y);
    ctx.stroke();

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

    // Center axis guide line matching current gravity orientation
    const dir = getDir();
    ctx.strokeStyle = dir.isAlt ? 'rgba(249, 115, 22, 0.08)' : 'rgba(56, 189, 248, 0.08)';
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (dir.gy !== 0) {
      ctx.moveTo(WALL_T, HEIGHT / 2);
      ctx.lineTo(WIDTH - WALL_T, HEIGHT / 2);
    } else {
      ctx.moveTo(WIDTH / 2, CEIL_Y);
      ctx.lineTo(WIDTH / 2, FLOOR_Y);
    }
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
    if (s.type === 'obstacle') {
      ctx.fillStyle = '#332418';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(s.x + 2, s.y + 2, s.w - 4, s.h - 4);
      ctx.clip();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 8;
      for (let dx = -s.h; dx < s.w + s.h; dx += 18) {
        ctx.beginPath();
        ctx.moveTo(s.x + dx, s.y);
        ctx.lineTo(s.x + dx - s.h, s.y + s.h);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
      return;
    }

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

    // Magnetic contact strips on floors, ceilings, platforms, AND metal walls
    if (s.magnetic) {
      if (s.type === 'floor' || s.type === 'platform') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(s.x, s.y, s.w, 4);
      }
      if (s.type === 'ceiling' || s.type === 'platform') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(s.x, s.y + s.h - 4, s.w, 4);
      }
      if (s.type === 'wall') {
        if (s.x === 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(s.x + s.w - 4, s.y, 4, s.h);
        } else if (s.x + s.w === WIDTH) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(s.x, s.y, 4, s.h);
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(s.x, s.y, 3, s.h);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(s.x + s.w - 3, s.y, 3, s.h);
        }
      }
    }
  }

  function drawEnvironment() {
    for (const s of solids) {
      drawMetalBlock(s);
    }

    // Guided Level 1 diegetic step markers
    if (LEVELS[game.levelIndex].showTutorial) {
      ctx.textAlign = 'center';
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';

      ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.fillText('STEP 1', 210, 140);
      ctx.fillStyle = 'rgba(230, 237, 247, 0.72)';
      ctx.font = '500 12px system-ui, -apple-system, sans-serif';
      ctx.fillText('Press SPACE to flip up', 210, 158);
      ctx.fillText('▲', 210, 120);

      ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.fillText('STEP 2', 505, 118);
      ctx.fillStyle = 'rgba(230, 237, 247, 0.72)';
      ctx.font = '500 12px system-ui, -apple-system, sans-serif';
      ctx.fillText('Cross ceiling, then flip down', 505, 136);
      ctx.fillText('→', 505, 154);
    }

    // Stationary hazard spike strips
    for (const h of hazards) {
      const spikeW = 14;
      const count = Math.floor(h.w / spikeW);
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < count; i++) {
        const sx = h.x + i * spikeW;
        ctx.beginPath();
        if (h.side === 'floor') {
          ctx.moveTo(sx, h.y + h.h);
          ctx.lineTo(sx + spikeW / 2, h.y);
          ctx.lineTo(sx + spikeW, h.y + h.h);
        } else {
          ctx.moveTo(sx, h.y);
          ctx.lineTo(sx + spikeW / 2, h.y + h.h);
          ctx.lineTo(sx + spikeW, h.y);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#7f1d1d';
      if (h.side === 'floor') {
        ctx.fillRect(h.x, h.y + h.h - 3, h.w, 3);
      } else {
        ctx.fillRect(h.x, h.y, h.w, 3);
      }
    }

    // Dynamic hazards (moving drones & timed lasers)
    for (const dh of dynamicHazards) {
      const r = getDynamicHazardRect(dh);
      if (dh.type === 'mover') {
        // Patrol rail
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.25)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dh.x1 + dh.w / 2, dh.y1 + dh.h / 2);
        ctx.lineTo(dh.x2 + dh.w / 2, dh.y2 + dh.h / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing drone body
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16);
      } else {
        // Laser emitter caps
        ctx.fillStyle = '#475569';
        ctx.fillRect(r.x - 5, r.y, r.w + 10, 6);
        ctx.fillRect(r.x - 5, r.y + r.h - 6, r.w + 10, 6);

        if (r.state === 'warn') {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(r.x + r.w / 2, r.y + 6);
          ctx.lineTo(r.x + r.w / 2, r.y + r.h - 6);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (r.state === 'on') {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
          ctx.fillRect(r.x - 6, r.y + 6, r.w + 12, r.h - 12);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(r.x + 2, r.y + 6, r.w - 4, r.h - 12);
          ctx.fillStyle = '#fee2e2';
          ctx.fillRect(r.x + 4, r.y + 6, r.w - 8, r.h - 12);
        }
      }
    }

    // Dual Targets (energy cores)
    for (const t of targets) {
      if (t.collected) continue;
      const bob = Math.sin(game.elapsed * 4 + (t.label === 'A' ? 0 : 1.8)) * 4;
      const cx = t.x + t.w / 2;
      const cy = t.y + t.h / 2 + bob;

      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, t.w * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(cx, cy - t.h / 2);
      ctx.lineTo(cx + t.w / 2, cy);
      ctx.lineTo(cx, cy + t.h / 2);
      ctx.lineTo(cx - t.w / 2, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0b0f17';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, cx, cy + 4);
    }

    // Goal Exit Portal (locked until all targets are collected)
    const allTargetsCollected = targets.every((t) => t.collected);
    const pulse = 0.65 + Math.sin(game.elapsed * 5) * 0.25;
    if (allTargetsCollected) {
      ctx.fillStyle = `rgba(34, 197, 94, ${0.18 * pulse})`;
      ctx.fillRect(goal.x - 8, goal.y - 6, goal.w + 16, goal.h + 12);
      ctx.fillStyle = '#0f2e1f';
      ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
      ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
      ctx.fillStyle = '#86efac';
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      ctx.fillText('EXIT', goal.x + goal.w / 2, goal.y - 10);
    } else {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
      ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 10px system-ui, -apple-system, sans-serif';
      ctx.fillText('LOCKED', goal.x + goal.w / 2, goal.y - 10);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    const dir = getDir();
    const bootColor = dir.isAlt ? '#f97316' : '#38bdf8';
    const stride = player.grounded ? Math.sin(player.animTime) * 4 : 0;

    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
    ctx.rotate(player.visualAngle);
    ctx.scale(player.facing * player.scaleX, player.scaleY);

    const hw = player.w / 2;
    const hh = player.h / 2;

    // Boot glow and magnetic snap pulse
    if (game.bootsOn) {
      ctx.fillStyle = dir.isAlt ? 'rgba(249, 115, 22, 0.28)' : 'rgba(56, 189, 248, 0.28)';
      ctx.fillRect(-hw - 2, hh - 8, player.w + 4, 11);

      if (player.magnetized) {
        ctx.strokeStyle = dir.isAlt ? 'rgba(249, 115, 22, 0.9)' : 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 1.5;
        const pulse = Math.sin(game.elapsed * 14) * 1.5;
        ctx.beginPath();
        ctx.moveTo(-hw + 3, hh + 2 + pulse * 0.4);
        ctx.lineTo(hw - 3, hh + 2 + pulse * 0.4);
        ctx.stroke();
      }
    }

    // Legs / boots
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-hw + 6 + stride, hh - 13, 8, 7);
    ctx.fillRect(hw - 14 - stride, hh - 13, 8, 7);

    ctx.fillStyle = game.bootsOn ? bootColor : '#64748b';
    ctx.fillRect(-hw + 4 + stride, hh - 7, 11, 7);
    ctx.fillRect(hw - 15 - stride, hh - 7, 11, 7);

    // Torso
    ctx.fillStyle = '#e6edf7';
    ctx.fillRect(-hw + 7, -hh + 13, player.w - 14, 14);

    // Helmet
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-hw + 6, -hh + 1, player.w - 12, 13);

    // Visor
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(0, -hh + 4, 9, 6);
    ctx.fillStyle = bootColor;
    ctx.fillRect(4, -hh + 5, 4, 4);

    ctx.restore();
  }

  function drawOverlay() {
    if (game.mode === 'playing') return;

    ctx.fillStyle = 'rgba(11, 15, 23, 0.55)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle =
      game.mode === 'won' ? '#86efac' : game.mode === 'timeout' ? '#f87171' : '#e6edf7';
    ctx.font = '700 32px system-ui, -apple-system, sans-serif';
    const titleText =
      game.mode === 'ready'
        ? 'MAGNET BOOTS'
        : game.mode === 'won'
          ? `${LEVELS[game.levelIndex].name} COMPLETE`
          : game.mode === 'timeout'
            ? "TIME'S UP"
            : 'PAUSED';
    ctx.fillText(titleText, WIDTH / 2, HEIGHT / 2 - 12);

    ctx.fillStyle = '#8b9bb4';
    ctx.font = '500 16px system-ui, -apple-system, sans-serif';
    const hasNext = game.levelIndex < LEVELS.length - 1;
    const subText =
      game.mode === 'ready'
        ? 'Press SPACE to start'
        : game.mode === 'won'
          ? hasNext
            ? 'Press SPACE for Level 2  •  R to replay'
            : 'Press SPACE to play again  •  R to replay'
          : game.mode === 'timeout'
            ? 'Press SPACE or R to retry'
            : 'Press P to resume';
    ctx.fillText(subText, WIDTH / 2, HEIGHT / 2 + 22);

    if (game.mode === 'timeout') {
      resetGame();
      return;
    }
    if (game.mode === 'won') {
      ctx.fillStyle = '#e6edf7';
      ctx.font = '500 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Score: ${game.score}  •  Time: ${game.elapsed.toFixed(1)}s  •  Flips: ${game.flips}  •  Retries: ${game.deaths}`,
        WIDTH / 2,
        HEIGHT / 2 + 54
      );
    }
  }

  function render() {
    drawBackground();
    drawEnvironment();
    drawParticles();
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
