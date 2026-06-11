const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');

// Game Constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PLAYER_SPEED = 7;
const INITIAL_SPAWN_INTERVAL = 1000;
const SPAWN_INTERVAL_DECREMENT = 10;
const MIN_SPAWN_INTERVAL = 200;
const STAR_FALL_SPEED = 4;

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// Game State
let score = 0;
let lives = 3;
let isGameOver = false;
let spawnInterval = INITIAL_SPAWN_INTERVAL;
let lastSpawnTime = 0;
let stars = [];
let keys = {};

// Assets
const backgroundImage = new Image();
backgroundImage.src = 'background.jpg';

const playerImage = new Image();
playerImage.src = 'character1.png';

const starImage = new Image();
starImage.src = 'star.png';

const player = {
    x: CANVAS_WIDTH / 2 - 40,
    y: CANVAS_HEIGHT - 100,
    width: 80,
    height: 80
};

// Input Handling
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (isGameOver && e.key === 'Enter') {
        restartGame();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

function spawnStar() {
    const starWidth = 40;
    const starHeight = 40;
    
    // Calculate star travel time (distance to player's Y / speed)
    const starTravelDistance = player.y - 0;
    const starTravelTime = starTravelDistance / STAR_FALL_SPEED;
    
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

function update(timestamp) {
    if (isGameOver) return;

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

    // Update Stars
    for (let i = stars.length - 1; i >= 0; i--) {
        const star = stars[i];
        star.y += STAR_FALL_SPEED;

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
}

function draw() {
    // Background
    ctx.drawImage(backgroundImage, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Player
    ctx.drawImage(playerImage, player.x, player.y, player.width, player.height);

    // Stars
    stars.forEach(star => {
        ctx.drawImage(starImage, star.x, star.y, star.width, star.height);
    });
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

function restartGame() {
    score = 0;
    lives = 3;
    spawnInterval = INITIAL_SPAWN_INTERVAL;
    stars = [];
    isGameOver = false;
    player.x = CANVAS_WIDTH / 2 - 40;
    
    scoreElement.textContent = score;
    livesElement.textContent = lives;
    gameOverScreen.classList.add('hidden');
}

// Start Game
requestAnimationFrame(gameLoop);
