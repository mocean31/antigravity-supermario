const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const GRAVITY = 0.5;
const FRICTION = 0.85;
const JUMP_FORCE = -11;
const WALK_SPEED = 0.6;
const MAX_WALK_SPEED = 4;
const CAMERA_OFFSET_X = 250;

// Game State
let gameState = 'START'; // 'START', 'PLAYING', 'GAMEOVER', 'GAMEWIN'
let score = 0;
let coins = 0;
let lives = 3;
let cameraX = 0;
let screenShake = 0;

// Keyboard Input
const keys = {
  ArrowLeft: false,
  ArrowRight: false,
  Space: false,
  Enter: false
};

// Player Class
class Mario {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 80;
    this.y = 300;
    this.vx = 0;
    this.vy = 0;
    this.width = 24;
    this.height = 32;
    this.grounded = false;
    this.facing = 'right';
    this.invulnerable = 0; // Frames of invulnerability
    this.deathTimer = 0;
  }

  update() {
    if (this.deathTimer > 0) {
      this.deathTimer--;
      this.y += this.vy;
      this.vy += 0.4; // Gravity during death sequence
      return;
    }

    if (this.invulnerable > 0) this.invulnerable--;

    // Horizontal Movement Input
    if (keys.ArrowLeft) {
      this.vx -= WALK_SPEED;
      this.facing = 'left';
    } else if (keys.ArrowRight) {
      this.vx += WALK_SPEED;
      this.facing = 'right';
    } else {
      this.vx *= FRICTION;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }

    // Speed limits
    if (this.vx > MAX_WALK_SPEED) this.vx = MAX_WALK_SPEED;
    if (this.vx < -MAX_WALK_SPEED) this.vx = -MAX_WALK_SPEED;

    // Apply gravity
    this.vy += GRAVITY;

    // Apply velocities
    this.x += this.vx;
    this.y += this.vy;

    // Boundary check (left side of map)
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    }

    // Pit death condition
    if (this.y > canvas.height + 100) {
      this.die();
    }
  }

  jump() {
    if (this.grounded && this.deathTimer === 0) {
      this.vy = JUMP_FORCE;
      this.grounded = false;
      // Small dust particles
      for (let i = 0; i < 5; i++) {
        particles.push(new Particle(this.x + this.width / 2, this.y + this.height, (Math.random() - 0.5) * 2, -Math.random() * 2, '#fff', 3, 20));
      }
    }
  }

  die() {
    if (this.deathTimer > 0) return;
    lives--;
    updateHUD();
    this.deathTimer = 80;
    this.vy = -10; // Death jump
    this.vx = 0;
    screenShake = 15;

    if (lives <= 0) {
      setTimeout(() => {
        setGameState('GAMEOVER');
      }, 1500);
    } else {
      setTimeout(() => {
        this.reset();
      }, 1500);
    }
  }

  draw() {
    ctx.save();
    // Flash if invulnerable
    if (this.invulnerable > 0 && Math.floor(this.invulnerable / 4) % 2 === 0) {
      ctx.restore();
      return;
    }

    // Simple pixel-art styling for Mario
    ctx.translate(this.x, this.y);
    if (this.facing === 'left') {
      ctx.translate(this.width, 0);
      ctx.scale(-1, 1);
    }

    if (this.deathTimer > 0) {
      // Draw dead Mario (facing up/spinning)
      ctx.fillStyle = '#ff4500'; // Dead color tint
    } else {
      ctx.fillStyle = '#f00'; // Hat and shirt
    }

    // Overalls (Blue)
    ctx.fillStyle = '#00f';
    ctx.fillRect(4, 16, 16, 12);
    // Shoes (Brown)
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(2, 28, 8, 4);
    ctx.fillRect(14, 28, 8, 4);
    // Shirt (Red)
    ctx.fillStyle = '#f00';
    ctx.fillRect(4, 8, 16, 8);
    // Face (Skin tone)
    ctx.fillStyle = '#ffcca3';
    ctx.fillRect(6, 2, 14, 8);
    // Hat (Red)
    ctx.fillStyle = '#f00';
    ctx.fillRect(4, 0, 14, 3);
    // Eyes & Mustache
    ctx.fillStyle = '#000';
    ctx.fillRect(14, 3, 2, 2); // Eye
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(12, 6, 8, 2); // Mustache

    ctx.restore();
  }
}

// Particle Class
class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.maxLife = life;
    this.life = life;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1; // Slow gravity
    this.life--;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.life / this.maxLife;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
    ctx.restore();
  }
}

// Goomba Enemy Class
class Goomba {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = -1.2;
    this.vy = 0;
    this.width = 24;
    this.height = 24;
    this.isDead = false;
    this.deadTimer = 0;
  }

  update() {
    if (this.isDead) {
      this.deadTimer--;
      return;
    }

    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;

    // Platform/Ground collision checks for Goomba
    let grounded = false;
    blocks.forEach(block => {
      // Horizontal check
      if (this.x + this.width > block.x && this.x < block.x + block.width &&
          this.y + this.height > block.y && this.y < block.y + block.height) {
        
        // Horizontal rebound
        if (this.vx > 0) {
          this.x = block.x - this.width;
          this.vx = -this.vx;
        } else {
          this.x = block.x + block.width;
          this.vx = -this.vx;
        }
      }
    });

    // Check ground collision
    blocks.forEach(block => {
      if (this.x + this.width > block.x + 2 && this.x < block.x + block.width - 2 &&
          this.y + this.height >= block.y && this.y + this.height <= block.y + 10) {
        this.y = block.y - this.height;
        this.vy = 0;
        grounded = true;
      }
    });

    if (!grounded && this.y > canvas.height + 100) {
      this.isDead = true;
    }
  }

  draw() {
    ctx.save();
    if (this.isDead) {
      // Flat/crushed frame
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(this.x, this.y + 16, this.width, 8);
      ctx.fillStyle = '#ffcca3';
      ctx.fillRect(this.x + 4, this.y + 14, this.width - 8, 2);
    } else {
      // Mushroom body (Brown)
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.arc(this.x + 12, this.y + 10, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(this.x, this.y + 10, 24, 8);

      // Face/stem (Cream)
      ctx.fillStyle = '#ffcca3';
      ctx.fillRect(6, this.y + 18, 12, 6);

      // Eyes (Black)
      ctx.fillStyle = '#000';
      ctx.fillRect(this.x + 6, this.y + 8, 2, 4);
      ctx.fillRect(this.x + 16, this.y + 8, 2, 4);

      // Feet (Dark Brown)
      ctx.fillStyle = '#3E2723';
      ctx.fillRect(this.x + 2, this.y + 22, 6, 2);
      ctx.fillRect(this.x + 16, this.y + 22, 6, 2);
    }
    ctx.restore();
  }
}

// Block/Platform Class
class Block {
  constructor(x, y, width, height, type = 'ground') {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = type; // 'ground', 'brick', 'question', 'question-empty', 'pipe'
    this.animOffset = 0;
  }

  draw() {
    ctx.save();
    if (this.type === 'ground') {
      ctx.fillStyle = '#d88b48';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.strokeStyle = '#6b4c35';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);
    } else if (this.type === 'brick') {
      ctx.fillStyle = '#b05a2b';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.strokeStyle = '#5c2d14';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);
      // Small brick lines
      ctx.fillStyle = '#5c2d14';
      ctx.fillRect(this.x, this.y + 10, this.width, 2);
      ctx.fillRect(this.x, this.y + 20, this.width, 2);
      ctx.fillRect(this.x + 16, this.y, 2, 10);
      ctx.fillRect(this.x + 8, this.y + 10, 2, 10);
      ctx.fillRect(this.x + 24, this.y + 10, 2, 10);
      ctx.fillRect(this.x + 16, this.y + 20, 2, 12);
    } else if (this.type === 'question') {
      // Golden yellow flashing animation
      const val = Math.sin(Date.now() / 150) * 20;
      ctx.fillStyle = `rgb(${255 - val}, ${215 - val}, 0)`;
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.strokeStyle = '#8B6508';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);
      
      // Draw "?"
      ctx.fillStyle = '#8B6508';
      ctx.font = '16px "Press Start 2P"';
      ctx.fillText('?', this.x + 10, this.y + 24);
    } else if (this.type === 'question-empty') {
      ctx.fillStyle = '#7a7a7a';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.strokeStyle = '#424242';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.x, this.y, this.width, this.height);
    } else if (this.type === 'pipe') {
      ctx.fillStyle = '#00a800';
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.fillStyle = '#00d800';
      ctx.fillRect(this.x, this.y, 8, this.height); // highlights
      ctx.strokeStyle = '#004c00';
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.width, this.height);
    }
    ctx.restore();
  }
}

// Game Instances
let player = new Mario();
let blocks = [];
let enemies = [];
let particles = [];
let flagPole = { x: 2600, y: 120, width: 8, height: 260 };

// Setup Level
function initLevel() {
  blocks = [];
  enemies = [];
  particles = [];
  
  // Floor blocks (segmenting ground to allow pit falls)
  createFloor(0, 700);
  createFloor(800, 1300);
  createFloor(1450, 2000);
  createFloor(2100, 3000);

  // Pipes
  blocks.push(new Block(350, 320, 48, 60, 'pipe'));
  blocks.push(new Block(950, 290, 48, 90, 'pipe'));
  blocks.push(new Block(1750, 320, 48, 60, 'pipe'));

  // Bricks & Questions
  // First cluster
  createBrickRow(220, 260, 3);
  blocks.push(new Block(252, 260, 32, 32, 'question'));
  
  // Second cluster
  blocks.push(new Block(600, 260, 32, 32, 'question'));
  blocks.push(new Block(632, 160, 32, 32, 'question'));
  
  // Third cluster
  createBrickRow(1100, 260, 5);
  blocks.push(new Block(1132, 260, 32, 32, 'question'));
  blocks.push(new Block(1196, 260, 32, 32, 'question'));
  
  // Stair structures near the end
  createStairs(2300, 4);

  // Spawn enemies
  enemies.push(new Goomba(480, 350));
  enemies.push(new Goomba(850, 350));
  enemies.push(new Goomba(1200, 350));
  enemies.push(new Goomba(1300, 350));
  enemies.push(new Goomba(1600, 350));
  enemies.push(new Goomba(1900, 350));
  enemies.push(new Goomba(2200, 350));
}

function createFloor(startX, endX) {
  for (let x = startX; x < endX; x += 32) {
    blocks.push(new Block(x, 380, 32, 32, 'ground'));
    blocks.push(new Block(x, 412, 32, 68, 'ground'));
  }
}

function createBrickRow(startX, y, count) {
  for (let i = 0; i < count; i++) {
    blocks.push(new Block(startX + (i * 32), y, 32, 32, 'brick'));
  }
}

function createStairs(startX, steps) {
  for (let s = 1; s <= steps; s++) {
    for (let c = s; c <= steps; c++) {
      blocks.push(new Block(startX + (c * 32), 380 - (s * 32), 32, 32, 'ground'));
    }
  }
}

// Keyboard Listeners
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'ArrowUp'].includes(e.code)) {
    // Prevent default scrolling behaviour
    e.preventDefault();
  }

  if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
  if (e.code === 'ArrowRight') keys.ArrowRight = true;
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    keys.Space = true;
    if (gameState === 'PLAYING') player.jump();
  }
  if (e.code === 'Enter') {
    keys.Enter = true;
    if (gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'GAMEWIN') {
      startGame();
    }
  }
});

window.addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
  if (e.code === 'ArrowRight') keys.ArrowRight = false;
  if (e.code === 'Space' || e.code === 'ArrowUp') keys.Space = false;
  if (e.code === 'Enter') keys.Enter = false;
});

// HUD & Overlay State management
function updateHUD() {
  document.getElementById('score').innerText = String(score).padStart(6, '0');
  document.getElementById('coins').innerText = `🪙 x${String(coins).padStart(2, '0')}`;
  document.getElementById('lives').innerText = `❤️ x${lives}`;
}

function setGameState(state) {
  gameState = state;
  const overlay = document.getElementById('screenOverlay');
  const title = document.getElementById('overlayTitle');
  const subtitle = document.getElementById('overlaySubtitle');

  if (state === 'START') {
    title.innerText = 'SUPER MARIO';
    subtitle.innerText = 'PRESS ENTER TO START';
    overlay.classList.add('show');
  } else if (state === 'PLAYING') {
    overlay.classList.remove('show');
  } else if (state === 'GAMEOVER') {
    title.innerText = 'GAME OVER';
    subtitle.innerText = 'PRESS ENTER TO RESTART';
    title.style.color = '#ff0000';
    overlay.classList.add('show');
  } else if (state === 'GAMEWIN') {
    title.innerText = 'STAGE CLEAR!';
    subtitle.innerText = 'PRESS ENTER TO PLAY AGAIN';
    title.style.color = '#ffd700';
    overlay.classList.add('show');
  }
}

function startGame() {
  score = 0;
  coins = 0;
  lives = 3;
  updateHUD();
  player.reset();
  initLevel();
  setGameState('PLAYING');
}

// Collision detection helpers
function getIntersection(rect1, rect2) {
  const distX = (rect1.x + rect1.width/2) - (rect2.x + rect2.width/2);
  const distY = (rect1.y + rect1.height/2) - (rect2.y + rect2.height/2);
  const widthHalf = (rect1.width/2) + (rect2.width/2);
  const heightHalf = (rect1.height/2) + (rect2.height/2);

  if (Math.abs(distX) < widthHalf && Math.abs(distY) < heightHalf) {
    const overlapX = widthHalf - Math.abs(distX);
    const overlapY = heightHalf - Math.abs(distY);
    return { overlapX, overlapY, distX, distY };
  }
  return null;
}

// Game Loop
function update() {
  if (gameState !== 'PLAYING') return;

  player.update();

  // Screen shake decay
  if (screenShake > 0) screenShake -= 0.8;

  // Collision with blocks (Mario)
  if (player.deathTimer === 0) {
    let wasGrounded = false;
    blocks.forEach(block => {
      const collision = getIntersection(player, block);
      if (collision) {
        if (collision.overlapX < collision.overlapY) {
          // Resolve X axis collision
          if (collision.distX > 0) {
            player.x += collision.overlapX;
          } else {
            player.x -= collision.overlapX;
          }
          player.vx = 0;
        } else {
          // Resolve Y axis collision
          if (collision.distY > 0) {
            // Player hit head on block bottom
            player.y += collision.overlapY;
            player.vy = 0;
            handleBlockHit(block);
          } else {
            // Player landed on top of block
            player.y -= collision.overlapY;
            player.vy = 0;
            wasGrounded = true;
          }
        }
      }
    });
    player.grounded = wasGrounded;
  }

  // Camera follow player (smooth scroll)
  const targetCameraX = player.x - CAMERA_OFFSET_X;
  cameraX += (targetCameraX - cameraX) * 0.1;
  cameraX = Math.max(0, Math.min(cameraX, flagPole.x - canvas.width + 100));

  // Update enemies
  enemies.forEach(enemy => {
    enemy.update();

    // Check collision with player
    if (!enemy.isDead && player.deathTimer === 0) {
      const collision = getIntersection(player, enemy);
      if (collision) {
        // Did player land on top of enemy?
        if (player.vy > 0 && player.y + player.height - player.vy <= enemy.y + 12) {
          enemy.isDead = true;
          enemy.deadTimer = 20; // crushed display duration
          player.vy = -7; // small bounce
          score += 100;
          updateHUD();
          // Spawn impact particles
          for (let i = 0; i < 8; i++) {
            particles.push(new Particle(enemy.x + 12, enemy.y + 12, (Math.random() - 0.5) * 4, -Math.random() * 4, '#ffcca3', 4, 30));
          }
        } else {
          // Side hit -> hurt/kill player
          if (player.invulnerable === 0) {
            player.die();
          }
        }
      }
    }
  });

  // Remove fully dead enemies
  enemies = enemies.filter(enemy => !enemy.isDead || enemy.deadTimer > 0);

  // Check Flagpole Collision (Victory!)
  if (player.deathTimer === 0) {
    const poleCollision = getIntersection(player, flagPole);
    if (poleCollision) {
      // Transition to Win state
      setGameState('GAMEWIN');
    }
  }

  // Update particles
  particles.forEach(p => p.update());
  particles = particles.filter(p => p.life > 0);
}

function handleBlockHit(block) {
  if (block.type === 'question') {
    block.type = 'question-empty';
    coins++;
    score += 200;
    updateHUD();
    
    // Jump effect / coin pop up particles
    for (let i = 0; i < 12; i++) {
      particles.push(new Particle(block.x + 16, block.y, (Math.random() - 0.5) * 3, -3 - Math.random() * 3, '#ffd700', 5, 25));
    }
  } else if (block.type === 'brick') {
    // Brick breaking effect (remove brick, spawn particle shards)
    blocks = blocks.filter(b => b !== block);
    score += 50;
    updateHUD();
    screenShake = 6;
    for (let i = 0; i < 16; i++) {
      particles.push(new Particle(block.x + 16, block.y + 16, (Math.random() - 0.5) * 6, -2 - Math.random() * 5, '#b05a2b', 6, 30));
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  // Apply Screen Shake
  if (screenShake > 0) {
    const dx = (Math.random() - 0.5) * screenShake;
    const dy = (Math.random() - 0.5) * screenShake;
    ctx.translate(dx, dy);
  }

  // Draw static beautiful sky background with gradient clouds
  drawBackgroundSky();

  // Translate camera view for sidescrolling level
  ctx.translate(-cameraX, 0);

  // Draw Flagpole
  drawFlagpole();

  // Draw blocks
  blocks.forEach(block => block.draw());

  // Draw enemies
  enemies.forEach(enemy => enemy.draw());

  // Draw particles
  particles.forEach(p => p.draw());

  // Draw player
  player.draw();

  ctx.restore();
}

function drawBackgroundSky() {
  // Deep Blue to cyan sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  skyGrad.addColorStop(0, '#5c94fc');
  skyGrad.addColorStop(1, '#a0c4ff');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Retro stylized backdrop mountains/hills (parallax style but simple drawing)
  ctx.fillStyle = '#4cb050';
  ctx.beginPath();
  ctx.arc(150 - cameraX * 0.2, 380, 100, Math.PI, 0);
  ctx.arc(350 - cameraX * 0.2, 380, 130, Math.PI, 0);
  ctx.arc(650 - cameraX * 0.2, 380, 90, Math.PI, 0);
  ctx.arc(950 - cameraX * 0.2, 380, 120, Math.PI, 0);
  ctx.arc(1350 - cameraX * 0.2, 380, 100, Math.PI, 0);
  ctx.arc(1650 - cameraX * 0.2, 380, 130, Math.PI, 0);
  ctx.arc(2050 - cameraX * 0.2, 380, 90, Math.PI, 0);
  ctx.arc(2450 - cameraX * 0.2, 380, 120, Math.PI, 0);
  ctx.fill();

  // Light green highlights on hills
  ctx.fillStyle = '#81c784';
  ctx.beginPath();
  ctx.arc(150 - cameraX * 0.2, 380, 95, Math.PI, 0);
  ctx.arc(350 - cameraX * 0.2, 380, 124, Math.PI, 0);
  ctx.arc(650 - cameraX * 0.2, 380, 85, Math.PI, 0);
  ctx.arc(950 - cameraX * 0.2, 380, 114, Math.PI, 0);
  ctx.arc(1350 - cameraX * 0.2, 380, 95, Math.PI, 0);
  ctx.arc(1650 - cameraX * 0.2, 380, 124, Math.PI, 0);
  ctx.arc(2050 - cameraX * 0.2, 380, 85, Math.PI, 0);
  ctx.arc(2450 - cameraX * 0.2, 380, 114, Math.PI, 0);
  ctx.fill();
}

function drawFlagpole() {
  // Flag pole shaft
  ctx.fillStyle = '#cccccc';
  ctx.fillRect(flagPole.x, flagPole.y, flagPole.width, flagPole.height);
  ctx.strokeStyle = '#666666';
  ctx.lineWidth = 1;
  ctx.strokeRect(flagPole.x, flagPole.y, flagPole.width, flagPole.height);

  // Flag pole top sphere
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.arc(flagPole.x + 4, flagPole.y - 8, 8, 0, Math.PI * 2);
  ctx.fill();

  // Flag (Green retro style flag)
  ctx.fillStyle = '#00a800';
  ctx.beginPath();
  ctx.moveTo(flagPole.x - 32, flagPole.y + 10);
  ctx.lineTo(flagPole.x, flagPole.y + 10);
  ctx.lineTo(flagPole.x, flagPole.y + 34);
  ctx.lineTo(flagPole.x - 32, flagPole.y + 34);
  ctx.closePath();
  ctx.fill();
  
  // Custom design inside flag
  ctx.fillStyle = '#fff';
  ctx.fillRect(flagPole.x - 24, flagPole.y + 16, 16, 12);
}

// Ticker game loop
function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Run loop
loop();
