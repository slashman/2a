const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const selectionScreen = document.getElementById('selection-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');
const charOptions = document.querySelectorAll('.char-option');

// Game Constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PLAYER_SPEED = 7;
const INITIAL_SPAWN_INTERVAL = 1000;
const SPAWN_INTERVAL_DECREMENT = 10;
const MIN_SPAWN_INTERVAL = 200;
const STAR_FALL_SPEED = 4;
const POWERUP_FALL_SPEED = 6;
const POWERUP_DURATION = 10000;
const CAT_SPEED = 10; // Fast distraction

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// Game State
let score = 0;
let lives = 3;
let isGameOver = false;
let isSelectingChar = true;
let spawnInterval = INITIAL_SPAWN_INTERVAL;
let lastSpawnTime = 0;
let lastPowerupSpawnTime = 0;
let powerupSpawnInterval = 8000;
let stars = [];
let powerups = [];
let cats = [];
let bombs = [];
let keys = {};
let touches = {};

// Fixed Timestep Variables
let lastTime = 0;
const timestep = 1000 / 60; // 60 FPS target
let accumulator = 0;
let gameTime = 0;

// Powerup Effects
let jirafaActive = false;
let flotadorActive = false;
let jirafaTimer = null;
let flotadorTimer = null;

// Assets
const backgroundImage = new Image();
backgroundImage.src = 'background.jpg';

const playerImage = new Image();

const starImage = new Image();
starImage.src = 'star.png';

const jirafaImage = new Image();
jirafaImage.src = 'jirafa.png';

const flotadorImage = new Image();
flotadorImage.src = 'flotador.png';

const gatoImage = new Image();
gatoImage.src = 'gato.png';

const bombaImage = new Image();
bombaImage.src = 'bomba.png';

const player = {
    x: CANVAS_WIDTH / 2 - 40,
    y: CANVAS_HEIGHT - 100,
    width: 80,
    height: 80,
    originalHeight: 80,
    tallHeight: 160
};

// Input Handling
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (isGameOver && e.key === 'Enter') {
        showSelectionScreen();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Touch Handling
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handleTouches(e.touches);
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    handleTouches(e.touches);
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    handleTouches(e.touches);
}, { passive: false });

function handleTouches(touchList) {
    touches = {};
    for (let i = 0; i < touchList.length; i++) {
        const touch = touchList[i];
        const rect = canvas.getBoundingClientRect();
        const scaleX = CANVAS_WIDTH / rect.width;
        const x = (touch.clientX - rect.left) * scaleX;
        
        if (x < CANVAS_WIDTH / 2) {
            touches['left'] = true;
        } else {
            touches['right'] = true;
        }
    }
}

// Scaling Logic
function resizeGame() {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const scale = Math.min(windowWidth / 800, windowHeight / 600);
    document.documentElement.style.setProperty('--game-scale', scale);
}

window.addEventListener('resize', resizeGame);
resizeGame();

charOptions.forEach(option => {
    option.addEventListener('click', () => {
        const charSrc = option.getAttribute('data-char');
        startGame(charSrc);
    });
});

function startGame(charSrc) {
    playerImage.src = charSrc;
    isSelectingChar = false;
    selectionScreen.classList.add('hidden');
    resetGameState();
}

function showSelectionScreen() {
    isGameOver = false;
    isSelectingChar = true;
    gameOverScreen.classList.add('hidden');
    selectionScreen.classList.remove('hidden');
    stars = []; 
    powerups = [];
    cats = [];
    bombs = [];
    clearPowerups();
}

function clearPowerups() {
    jirafaActive = false;
    flotadorActive = false;
    player.height = player.originalHeight;
    player.y = CANVAS_HEIGHT - 100;
    if (jirafaTimer) clearTimeout(jirafaTimer);
    if (flotadorTimer) clearTimeout(flotadorTimer);
}

function resetGameState() {
    score = 0;
    lives = 3;
    spawnInterval = INITIAL_SPAWN_INTERVAL;
    stars = [];
    powerups = [];
    cats = [];
    bombs = [];
    clearPowerups();
    isGameOver = false;
    player.x = CANVAS_WIDTH / 2 - 40;
    
    scoreElement.textContent = score;
    livesElement.textContent = lives;
    
    // Reset timers for fixed timestep
    gameTime = 0;
    lastSpawnTime = 0;
    lastPowerupSpawnTime = 0;
    lastTime = performance.now();
    accumulator = 0;
}

function spawnStar() {
    const starWidth = 40;
    const starHeight = 40;
    const currentStarSpeed = flotadorActive ? STAR_FALL_SPEED / 2 : STAR_FALL_SPEED;
    const starTravelDistance = player.y - 0;
    const starTravelTime = starTravelDistance / currentStarSpeed;
    const maxPlayerDistance = starTravelTime * PLAYER_SPEED;
    const minX = Math.max(0, player.x - maxPlayerDistance);
    const maxX = Math.min(CANVAS_WIDTH - starWidth, player.x + player.width + maxPlayerDistance);
    const x = Math.random() * (maxX - minX) + minX;
    
    stars.push({
        x: x,
        y: -starHeight,
        width: starWidth,
        height: starHeight
    });
}

function spawnBomb() {
    const bombWidth = 40;
    const bombHeight = 40;
    const currentSpeed = flotadorActive ? STAR_FALL_SPEED / 2 : STAR_FALL_SPEED;
    const travelDistance = player.y - 0;
    const travelTime = travelDistance / currentSpeed;
    const maxPlayerDistance = travelTime * PLAYER_SPEED;
    const minX = Math.max(0, player.x - maxPlayerDistance);
    const maxX = Math.min(CANVAS_WIDTH - bombWidth, player.x + player.width + maxPlayerDistance);
    const x = Math.random() * (maxX - minX) + minX;
    
    bombs.push({
        x: x,
        y: -bombHeight,
        width: bombWidth,
        height: bombHeight
    });
}

function spawnPowerup() {
    const type = Math.random() > 0.5 ? 'jirafa' : 'flotador';
    const width = 40;
    const height = 40;
    const x = Math.random() * (CANVAS_WIDTH - width);
    
    powerups.push({
        x: x,
        y: -height,
        width: width,
        height: height,
        type: type,
        image: type === 'jirafa' ? jirafaImage : flotadorImage
    });
}

function spawnCat() {
    const width = 80;
    const height = 80;
    // Spawn from left or right
    const fromLeft = Math.random() > 0.5;
    const x = fromLeft ? -width : CANVAS_WIDTH;
    const speed = fromLeft ? CAT_SPEED : -CAT_SPEED;
    
    cats.push({
        x: x,
        y: player.y + (player.height / 2) - (height / 2), // Near player height
        width: width,
        height: height,
        speed: speed
    });
}

function update(timestamp) {
    if (isGameOver || isSelectingChar) return;

    // Player Movement
    if ((keys['ArrowLeft'] || touches['left']) && player.x > 0) {
        player.x -= PLAYER_SPEED;
    }
    if ((keys['ArrowRight'] || touches['right']) && player.x < CANVAS_WIDTH - player.width) {
        player.x += PLAYER_SPEED;
    }

    // Star Spawning
    if (timestamp - lastSpawnTime > spawnInterval) {
        if (Math.random() < 0.2) { // 20% chance for a bomb
            spawnBomb();
        } else {
            spawnStar();
        }
        lastSpawnTime = timestamp;
    }

    // Powerup Spawning
    if (timestamp - lastPowerupSpawnTime > powerupSpawnInterval) {
        spawnPowerup();
        lastPowerupSpawnTime = timestamp;
        powerupSpawnInterval = 7000 + Math.random() * 5000;
    }
    
    // Cat Spawning (Distraction)
    // Individual random chance for each cat - Unlimited
    if (Math.random() < 0.003) { // Slightly adjusted probability
        spawnCat();
    }

    // Update Stars
    const currentStarSpeed = flotadorActive ? STAR_FALL_SPEED / 2 : STAR_FALL_SPEED;
    for (let i = stars.length - 1; i >= 0; i--) {
        const star = stars[i];
        star.y += currentStarSpeed;

        if (
            star.x < player.x + player.width &&
            star.x + star.width > player.x &&
            star.y < player.y + player.height &&
            star.y + star.height > player.y
        ) {
            stars.splice(i, 1);
            score += 100;
            scoreElement.textContent = score;
            spawnInterval = Math.max(MIN_SPAWN_INTERVAL, spawnInterval - SPAWN_INTERVAL_DECREMENT);
            continue;
        }

        if (star.y > CANVAS_HEIGHT) {
            stars.splice(i, 1);
            lives--;
            livesElement.textContent = lives;
            if (lives <= 0) endGame();
        }
    }

    // Update Bombs
    const currentBombSpeed = currentStarSpeed;
    for (let i = bombs.length - 1; i >= 0; i--) {
        const bomb = bombs[i];
        bomb.y += currentBombSpeed;

        if (
            bomb.x < player.x + player.width &&
            bomb.x + bomb.width > player.x &&
            bomb.y < player.y + player.height &&
            bomb.y + bomb.height > player.y
        ) {
            endGame();
            continue;
        }

        if (bomb.y > CANVAS_HEIGHT) {
            bombs.splice(i, 1);
        }
    }

    // Update Powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
        const pu = powerups[i];
        pu.y += POWERUP_FALL_SPEED;

        if (
            pu.x < player.x + player.width &&
            pu.x + pu.width > player.x &&
            pu.y < player.y + player.height &&
            pu.y + pu.height > player.y
        ) {
            applyPowerup(pu.type);
            powerups.splice(i, 1);
            continue;
        }

        if (pu.y > CANVAS_HEIGHT) powerups.splice(i, 1);
    }
    
    // Update Cats
    for (let i = cats.length - 1; i >= 0; i--) {
        const cat = cats[i];
        cat.x += cat.speed;
        
        // Remove when off-screen
        if (cat.x < -cat.width || cat.x > CANVAS_WIDTH) {
            cats.splice(i, 1);
        }
    }
}

function applyPowerup(type) {
    if (type === 'jirafa') {
        jirafaActive = true;
        player.height = player.tallHeight;
        player.y = CANVAS_HEIGHT - player.tallHeight - 20;
        if (jirafaTimer) clearTimeout(jirafaTimer);
        jirafaTimer = setTimeout(() => {
            jirafaActive = false;
            player.height = player.originalHeight;
            player.y = CANVAS_HEIGHT - player.originalHeight - 20;
        }, POWERUP_DURATION);
    } else if (type === 'flotador') {
        flotadorActive = true;
        if (flotadorTimer) clearTimeout(flotadorTimer);
        flotadorTimer = setTimeout(() => {
            flotadorActive = false;
        }, POWERUP_DURATION);
    }
}

function draw() {
    ctx.drawImage(backgroundImage, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (!isSelectingChar) {
        ctx.drawImage(playerImage, player.x, player.y, player.width, player.height);

        stars.forEach(star => {
            ctx.drawImage(starImage, star.x, star.y, star.width, star.height);
        });

        bombs.forEach(bomb => {
            ctx.drawImage(bombaImage, bomb.x, bomb.y, bomb.width, bomb.height);
        });

        powerups.forEach(pu => {
            ctx.drawImage(pu.image, pu.x, pu.y, pu.width, pu.height);
        });
        
        cats.forEach(cat => {
            ctx.drawImage(gatoImage, cat.x, cat.y, cat.width, cat.height);
        });

        if (jirafaActive || flotadorActive) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
            ctx.font = "bold 20px Arial";
            let offset = 0;
            if (jirafaActive) {
                ctx.fillText("🦒 JIRAFA ACTIVE", 20, 100);
                offset += 30;
            }
            if (flotadorActive) {
                ctx.fillText("🛟 FLOTADOR ACTIVE", 20, 100 + offset);
            }
        }
    }
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    
    let elapsed = timestamp - lastTime;
    lastTime = timestamp;

    // Cap elapsed time to avoid "spiral of death" (e.g. after tab was backgrounded)
    if (elapsed > 250) elapsed = 250;

    accumulator += elapsed;

    while (accumulator >= timestep) {
        update(gameTime);
        gameTime += timestep;
        accumulator -= timestep;
    }

    draw();
    requestAnimationFrame(gameLoop);
}

function endGame() {
    isGameOver = true;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
}

requestAnimationFrame(gameLoop);
