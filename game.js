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
const POWERUP_FALL_SPEED = 6; // Harder to catch (faster)
const POWERUP_DURATION = 10000; // 10 seconds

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
let powerupSpawnInterval = 8000; // Powerups spawn every 8 seconds
let stars = [];
let powerups = [];
let keys = {};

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
    clearPowerups();
    isGameOver = false;
    player.x = CANVAS_WIDTH / 2 - 40;
    
    scoreElement.textContent = score;
    livesElement.textContent = lives;
    lastSpawnTime = performance.now();
    lastPowerupSpawnTime = performance.now();
}

function spawnStar() {
    const starWidth = 40;
    const starHeight = 40;
    
    // Calculate star travel time (distance to player's Y / speed)
    const currentStarSpeed = flotadorActive ? STAR_FALL_SPEED / 2 : STAR_FALL_SPEED;
    const starTravelDistance = player.y - 0;
    const starTravelTime = starTravelDistance / currentStarSpeed;
    
    // Calculate max horizontal distance player can cover in that time
    const maxPlayerDistance = starTravelTime * PLAYER_SPEED;
    
    // Define reachable range based on current player position
    const minX = Math.max(0, player.x - maxPlayerDistance);
    const maxX = Math.min(CANVAS_WIDTH - starWidth, player.x + player.width + maxPlayerDistance);
    
    // Randomize within the reachable range
    const x = Math.random() * (maxX - minX) + minX;
    
    stars.push({
        x: x,
        y: -starHeight,
        width: starWidth,
        height: starHeight
    });
}

function spawnPowerup() {
    const type = Math.random() > 0.5 ? 'jirafa' : 'flotador';
    const width = 40;
    const height = 40;
    // Powerups spawn randomly across the screen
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

function update(timestamp) {
    if (isGameOver || isSelectingChar) return;

    // Player Movement
    if (keys['ArrowLeft'] && player.x > 0) {
        player.x -= PLAYER_SPEED;
    }
    if (keys['ArrowRight'] && player.x < CANVAS_WIDTH - player.width) {
        player.x += PLAYER_SPEED;
    }

    // Star Spawning
    if (timestamp - lastSpawnTime > spawnInterval) {
        spawnStar();
        lastSpawnTime = timestamp;
    }

    // Powerup Spawning
    if (timestamp - lastPowerupSpawnTime > powerupSpawnInterval) {
        spawnPowerup();
        lastPowerupSpawnTime = timestamp;
        // Randomize next interval a bit
        powerupSpawnInterval = 7000 + Math.random() * 5000;
    }

    // Update Stars
    const currentStarSpeed = flotadorActive ? STAR_FALL_SPEED / 2 : STAR_FALL_SPEED;
    for (let i = stars.length - 1; i >= 0; i--) {
        const star = stars[i];
        star.y += currentStarSpeed;

        // Collision with Player
        if (
            star.x < player.x + player.width &&
            star.x + star.width > player.x &&
            star.y < player.y + player.height &&
            star.y + star.height > player.y
        ) {
            stars.splice(i, 1);
            score += 100;
            scoreElement.textContent = score;
            
            // Difficulty Scaling
            spawnInterval = Math.max(MIN_SPAWN_INTERVAL, spawnInterval - SPAWN_INTERVAL_DECREMENT);
            continue;
        }

        // Missed Star
        if (star.y > CANVAS_HEIGHT) {
            stars.splice(i, 1);
            lives--;
            livesElement.textContent = lives;
            if (lives <= 0) {
                endGame();
            }
        }
    }

    // Update Powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
        const pu = powerups[i];
        pu.y += POWERUP_FALL_SPEED;

        // Collision with Player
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

        // Missed Powerup
        if (pu.y > CANVAS_HEIGHT) {
            powerups.splice(i, 1);
        }
    }
}

function applyPowerup(type) {
    if (type === 'jirafa') {
        jirafaActive = true;
        player.height = player.tallHeight;
        player.y = CANVAS_HEIGHT - player.tallHeight - 20; // Move up a bit to match base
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
    // Background
    ctx.drawImage(backgroundImage, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (!isSelectingChar) {
        // Player
        ctx.drawImage(playerImage, player.x, player.y, player.width, player.height);

        // Stars
        stars.forEach(star => {
            ctx.drawImage(starImage, star.x, star.y, star.width, star.height);
        });

        // Powerups
        powerups.forEach(pu => {
            ctx.drawImage(pu.image, pu.x, pu.y, pu.width, pu.height);
        });

        // Active Powerup Indicators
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
    update(timestamp);
    draw();
    requestAnimationFrame(gameLoop);
}

function endGame() {
    isGameOver = true;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
}

// Start Loop
requestAnimationFrame(gameLoop);
