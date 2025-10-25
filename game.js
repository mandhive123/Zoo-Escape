// Game constants
const TILE_SIZE = 40;
const ROWS = 15;
const COLS = 15;
const GAME_TIME = 120;
const ENERGY_MAX = 100;

// Elements
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const messageBox = document.getElementById('message-box');
const messageTitle = document.getElementById('message-title');
const messageText = document.getElementById('message-text');
const restartButton = document.getElementById('restart-button');
const startButton = document.getElementById('start-game');
const timeDisplay = document.getElementById('time-left');
const energyDisplay = document.getElementById('energy-left');
const animalOptions = document.querySelectorAll('.animal-option');

// Sound effects - Added safety checks for elements
const bgMusic = document.getElementById('bg-music');
const elephantSound = document.getElementById('elephant-sound');
const lionSound = document.getElementById('lion-sound');
const monkeySound = document.getElementById('monkey-sound');
const gameOverSound = document.getElementById('game-over-sound');
const footstepsSound = document.getElementById('footsteps-sound');

// Ensure canvas dimensions match CSS
canvas.width = COLS * TILE_SIZE;
canvas.height = ROWS * TILE_SIZE;

// Game state
let gameActive = false;
let gameTime = GAME_TIME;
let energy = ENERGY_MAX;
let selectedAnimal = 'zebra';
let player = { x: 1, y: 1 };
let exit = { x: 13, y: 13 };
let zookeepers = [];
let obstacles = [];
let hiddenObstacles = [];
let footprints = [];
let discoveredObstacles = [];
let safeSpots = [];
let zookeeperCloseAlertPlayed = false;

// Timers
let gameTimer;
let zookeeperTimer;
let energyTimer;

// Images
const images = {};
const imageList = [
  { name: 'zebra', src: 'zebra.png' },
  { name: 'lion', src: 'lion.png' },
  { name: 'elephant', src: 'elephant.png' },
  { name: 'monkey', src: 'animal.png' }, // Added monkey image
  { name: 'zookeeper', src: 'police.png' },
  { name: 'exit', src: 'emergency-exit.png' },
  { name: 'paw', src: 'dog-paw.png' },
  { name: 'grass', src: 'pexels-pixmike-413195.jpg' },
  { name: 'wall', src: 'pexels-pixabay-207142.jpg' },
  { name: 'river', src: 'river.png' },
  { name: 'street', src: 'pexels-photo-1525937.jpeg' },
  { name: 'brick', src: 'fence.png' }
];

// Load images and start game setup when done
let loadedImages = 0;

// Preload audio function
function preloadAudio() {
  // Create function to handle audio loading
  const safePlayAudio = (audioElement) => {
    if (audioElement) {
      audioElement.load();
      audioElement.volume = 0.5; // Set default volume
    }
  };
  
  // Preload all audio files
  safePlayAudio(bgMusic);
  safePlayAudio(elephantSound);
  safePlayAudio(lionSound);
  safePlayAudio(monkeySound);
  safePlayAudio(gameOverSound);
  safePlayAudio(footstepsSound);
}

function loadImages() {
  preloadAudio(); // Preload audio files first
  
  imageList.forEach(img => {
    images[img.name] = new Image();
    images[img.name].src = img.src;
    images[img.name].onload = () => {
      loadedImages++;
      if (loadedImages === imageList.length) {
        initGame();
      }
    };
    images[img.name].onerror = () => {
      console.error(`Failed to load image: ${img.src}`);
      // Create fallback colored rectangles for missing images
      createFallbackImage(img.name);
      loadedImages++;
      if (loadedImages === imageList.length) {
        initGame();
      }
    };
  });
}

function createFallbackImage(name) {
  // Create colored rectangles as fallbacks
  const colors = {
    zebra: '#FFFFFF',
    lion: '#FFA500',
    elephant: '#808080',
    monkey: '#8B4513', // Added monkey color
    zookeeper: '#FF0000',
    exit: '#00FF00',
    paw: '#8B4513',
    grass: '#90EE90',
    wall: '#8B4513',
    river: '#0000FF',
    street: '#808080',
    brick: '#CD5C5C'
  };
  
  images[name] = {
    isCanvas: true,
    color: colors[name] || '#000000'
  };
}

// Initialize the game
function initGame() {
  setupEventListeners();
  setupGame();
  drawGame();
}

function setupEventListeners() {
  startButton.addEventListener('click', startGame);
  restartButton.addEventListener('click', restartGame);
  window.addEventListener('keydown', handleKeyPress);
  
  // Add click listeners to animal options
  animalOptions.forEach(option => {
    option.addEventListener('click', () => {
      animalOptions.forEach(opt => opt.classList.remove('selected'));
      option.classList.add('selected');
      selectedAnimal = option.dataset.animal;
      
      // Play animal sound when selected
      playAnimalSound(selectedAnimal);
    });
  });
  
  // Add special event listener for monkey option if it exists
  const monkeyOption = document.querySelector('.animal-option[data-animal="monkey"]');
  if (monkeyOption) {
    monkeyOption.addEventListener('click', () => {
      selectedAnimal = 'monkey';
      playAnimalSound('monkey');
    });
  }
}

function playAnimalSound(animal) {
  // Play appropriate animal sound with error handling
  try {
    switch(animal) {
      case 'elephant':
        if (elephantSound) {
          elephantSound.currentTime = 0;
          elephantSound.play().catch(err => console.log('Audio playback error:', err));
        }
        break;
      case 'lion':
        if (lionSound) {
          lionSound.currentTime = 0;
          lionSound.play().catch(err => console.log('Audio playback error:', err));
        }
        break;
      case 'monkey':
        if (monkeySound) {
          monkeySound.currentTime = 0;
          monkeySound.play().catch(err => console.log('Audio playback error:', err));
        }
        break;
      // Zebras don't have a specific sound file, but you could add one
    }
  } catch (error) {
    console.error(`Error playing animal sound: ${error}`);
  }
}

function setupGame() {
  // Set default positions
  player = { x: 1, y: 1 };
  generateRandomExit();
  generateZookeepers(3);
  generateObstacles(15);
  generateHiddenObstacles(20);
  generateSafeSpots(5);
  
  footprints = [];
  discoveredObstacles = [];
  zookeeperCloseAlertPlayed = false;
  
  timeDisplay.textContent = gameTime;
  energyDisplay.textContent = energy;
}

function startGame() {
  if (gameActive) return;
  
  gameActive = true;
  startButton.disabled = true;
  energy = ENERGY_MAX;
  gameTime = GAME_TIME;
  
  // Start timers
  gameTimer = setInterval(updateGameTime, 1000);
  zookeeperTimer = setInterval(moveZookeepers, 1000);
  energyTimer = setInterval(updateEnergy, 1000);
  
  // Start background music with error handling
  try {
    if (bgMusic) {
      bgMusic.volume = 0.3;
      bgMusic.currentTime = 0;
      const playPromise = bgMusic.play();
      
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.log('Autoplay prevented. User interaction needed to play audio:', error);
          // We can add a UI element to inform user to click for sound if needed
        });
      }
    }
  } catch (error) {
    console.error(`Error playing background music: ${error}`);
  }
  
  drawGame();
}

function restartGame() {
  clearAllTimers();
  messageBox.classList.add('hidden');
  startButton.disabled = false;
  gameActive = false;
  setupGame();
  drawGame();
  
  // Stop all sounds with error handling
  try {
    if (bgMusic) bgMusic.pause();
    if (elephantSound) elephantSound.pause();
    if (lionSound) lionSound.pause();
    if (monkeySound) monkeySound.pause();
    if (gameOverSound) gameOverSound.pause();
    if (footstepsSound) footstepsSound.pause();
  } catch (error) {
    console.error(`Error stopping audio: ${error}`);
  }
}

function clearAllTimers() {
  clearInterval(gameTimer);
  clearInterval(zookeeperTimer);
  clearInterval(energyTimer);
}

function generateRandomExit() {
  // Place exit on one of the edges (not corners)
  const side = Math.floor(Math.random() * 4);
  
  switch (side) {
    case 0: // Top edge
      exit = { x: Math.floor(Math.random() * (COLS - 2)) + 1, y: 0 };
      break;
    case 1: // Right edge
      exit = { x: COLS - 1, y: Math.floor(Math.random() * (ROWS - 2)) + 1 };
      break;
    case 2: // Bottom edge
      exit = { x: Math.floor(Math.random() * (COLS - 2)) + 1, y: ROWS - 1 };
      break;
    case 3: // Left edge
      exit = { x: 0, y: Math.floor(Math.random() * (ROWS - 2)) + 1 };
      break;
  }
}

function generateZookeepers(count) {
  zookeepers = [];
  for (let i = 0; i < count; i++) {
    let x, y;
    
    do {
      x = Math.floor(Math.random() * (COLS - 2)) + 1;
      y = Math.floor(Math.random() * (ROWS - 2)) + 1;
    } while (
      (x === player.x && y === player.y) ||
      (x === exit.x && y === exit.y) ||
      isPositionOccupied(x, y)
    );
    
    zookeepers.push({ x, y });
  }
}

function generateObstacles(count) {
  obstacles = [];
  const types = ['wall', 'river', 'street'];
  
  for (let i = 0; i < count; i++) {
    let x, y;
    const type = types[Math.floor(Math.random() * types.length)];
    
    do {
      x = Math.floor(Math.random() * COLS);
      y = Math.floor(Math.random() * ROWS);
    } while (
      (x === player.x && y === player.y) ||
      (x === exit.x && y === exit.y) ||
      isPositionOccupied(x, y)
    );
    
    obstacles.push({ x, y, type });
  }
}

function generateHiddenObstacles(count) {
  hiddenObstacles = [];
  const types = ['wall', 'river', 'brick'];
  
  for (let i = 0; i < count; i++) {
    let x, y;
    const type = types[Math.floor(Math.random() * types.length)];
    
    do {
      x = Math.floor(Math.random() * COLS);
      y = Math.floor(Math.random() * ROWS);
    } while (
      (x === player.x && y === player.y) ||
      (x === exit.x && y === exit.y) ||
      isPositionOccupied(x, y)
    );
    
    hiddenObstacles.push({ x, y, type });
  }
}

function generateSafeSpots(count) {
  safeSpots = [];
  
  for (let i = 0; i < count; i++) {
    let x, y;
    
    do {
      x = Math.floor(Math.random() * COLS);
      y = Math.floor(Math.random() * ROWS);
    } while (
      (x === player.x && y === player.y) ||
      (x === exit.x && y === exit.y) ||
      isPositionOccupied(x, y)
    );
    
    safeSpots.push({ x, y });
  }
}

function isPositionOccupied(x, y) {
  return (
    obstacles.some(o => o.x === x && o.y === y) ||
    hiddenObstacles.some(o => o.x === x && o.y === y) ||
    zookeepers.some(z => z.x === x && z.y === y) ||
    safeSpots.some(s => s.x === x && s.y === y) ||
    discoveredObstacles.some(d => d.x === x && d.y === y)
  );
}

function drawGame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const tileSize = canvas.width / COLS;
  
  // Draw grass background
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      drawTile('grass', x, y, tileSize);
    }
  }
  
  // Draw safe spots
  safeSpots.forEach(spot => {
    ctx.fillStyle = 'rgba(100, 255, 100, 0.3)';
    ctx.fillRect(spot.x * tileSize, spot.y * tileSize, tileSize, tileSize);
  });
  
  // Draw footprints
  footprints.forEach(print => {
    drawTile('paw', print.x, print.y, tileSize, 0.5);
  });
  
  // Draw obstacles
  obstacles.forEach(obstacle => {
    drawTile(obstacle.type, obstacle.x, obstacle.y, tileSize);
  });
  
  // Draw discovered obstacles
  discoveredObstacles.forEach(obstacle => {
    drawTile(obstacle.type, obstacle.x, obstacle.y, tileSize);
  });
  
  // Draw exit
  drawTile('exit', exit.x, exit.y, tileSize);
  
  // Draw player
  drawTile(selectedAnimal, player.x, player.y, tileSize);
  
  // Draw zookeepers
  zookeepers.forEach(keeper => {
    drawTile('zookeeper', keeper.x, keeper.y, tileSize);
  });
  
  // Draw grid (optional - can comment this out for cleaner look)
  drawGrid(tileSize);
}

function drawTile(imageName, x, y, tileSize, scale = 1) {
  const img = images[imageName];
  
  if (!img) {
    // Fallback if image doesn't exist
    ctx.fillStyle = '#FF00FF'; // Magenta for missing images
    ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
    return;
  }
  
  if (img.isCanvas) {
    // Draw colored rectangle as fallback
    ctx.fillStyle = img.color;
    ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
  } else {
    // Draw the actual image
    if (scale === 1) {
      ctx.drawImage(img, x * tileSize, y * tileSize, tileSize, tileSize);
    } else {
      // For scaled images (like footprints)
      const scaledSize = tileSize * scale;
      const offset = (tileSize - scaledSize) / 2;
      ctx.drawImage(
        img, 
        x * tileSize + offset, 
        y * tileSize + offset, 
        scaledSize, 
        scaledSize
      );
    }
  }
}

function drawGrid(tileSize) {
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.lineWidth = 1;
  
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
  }
}

function handleKeyPress(e) {
  if (!gameActive) return;
  
  const oldX = player.x;
  const oldY = player.y;
  
  switch (e.key) {
    case 'ArrowUp':
      if (player.y > 0) player.y--;
      break;
    case 'ArrowDown':
      if (player.y < ROWS - 1) player.y++;
      break;
    case 'ArrowLeft':
      if (player.x > 0) player.x--;
      break;
    case 'ArrowRight':
      if (player.x < COLS - 1) player.x++;
      break;
    default:
      return; // Ignore other keys
  }
  
  // If player moved
  if (oldX !== player.x || oldY !== player.y) {
    // Play footstep sound with error handling
    try {
      if (footstepsSound) {
        footstepsSound.currentTime = 0;
        footstepsSound.play().catch(err => console.log('Audio playback error:', err));
      }
    } catch (error) {
      console.error(`Error playing footstep sound: ${error}`);
    }
    
    // Check for game conditions
    checkGameConditions(oldX, oldY);
  }
}

function checkGameConditions(oldX, oldY) {
  // Reduce energy for movement
  energy -= 2;
  updateEnergyDisplay();
  
  // Check for zookeeper collision
  if (zookeepers.some(k => k.x === player.x && k.y === player.y)) {
    endGame('caught');
    return;
  }
  
  // Check for visible obstacle collision
  if (obstacles.some(o => o.x === player.x && o.y === player.y) ||
      discoveredObstacles.some(o => o.x === player.x && o.y === player.y)) {
    // Move player back
    player.x = oldX;
    player.y = oldY;
    energy -= 5; // Extra energy penalty
    updateEnergyDisplay();
    return;
  }
  
  // Check for hidden obstacle
  const hiddenObstacle = hiddenObstacles.find(o => o.x === player.x && o.y === player.y);
  if (hiddenObstacle) {
    // Discover the obstacle
    discoveredObstacles.push({...hiddenObstacle});
    hiddenObstacles = hiddenObstacles.filter(o => 
      o.x !== hiddenObstacle.x || o.y !== hiddenObstacle.y);
    
    // Move back and energy penalty
    player.x = oldX;
    player.y = oldY;
    energy -= 10;
    updateEnergyDisplay();
    return;
  }
  
  // Add footprint
  footprints.push({ x: oldX, y: oldY });
  
  // Check if player is on safe spot (energy boost)
  if (safeSpots.some(s => s.x === player.x && s.y === player.y)) {
    energy = Math.min(ENERGY_MAX, energy + 10);
    updateEnergyDisplay();
  }
  
  // Check if reached exit
  if (player.x === exit.x && player.y === exit.y) {
    endGame('win');
    return;
  }
  
  // Redraw game
  drawGame();
}

function moveZookeepers() {
  if (!gameActive) return;
  
  let zookeeperIsClose = false;
  
  zookeepers.forEach(keeper => {
    const oldX = keeper.x;
    const oldY = keeper.y;
    
    // If zookeeper is close to player, try to move towards player
    const distanceToPlayer = Math.abs(keeper.x - player.x) + Math.abs(keeper.y - player.y);
    
    // Check if any zookeeper is close to player
    if (distanceToPlayer <= 3) {
      zookeeperIsClose = true;
    }
    
    if (distanceToPlayer <= 5) {
      // Move towards player (improved AI)
      if (Math.random() < 0.7) { // 70% chance to move towards player
        // Move horizontally or vertically towards player
        if (Math.random() < 0.5) {
          // Move horizontally
          keeper.x += keeper.x < player.x ? 1 : (keeper.x > player.x ? -1 : 0);
        } else {
          // Move vertically
          keeper.y += keeper.y < player.y ? 1 : (keeper.y > player.y ? -1 : 0);
        }
      } else {
        // Random movement
        randomMove(keeper);
      }
    } else {
      // Random movement
      randomMove(keeper);
    }
    
    // Check if new position is valid
    if (
      keeper.x < 0 || keeper.x >= COLS || 
      keeper.y < 0 || keeper.y >= ROWS ||
      obstacles.some(o => o.x === keeper.x && o.y === keeper.y) ||
      discoveredObstacles.some(o => o.x === keeper.x && o.y === keeper.y) ||
      (keeper.x === exit.x && keeper.y === exit.y)
    ) {
      // Invalid move, revert position
      keeper.x = oldX;
      keeper.y = oldY;
    }
    
    // Check if zookeeper caught player
    if (keeper.x === player.x && keeper.y === player.y) {
      endGame('caught');
    }
  });
  
  // Play animal sound if zookeeper is close and alert not played yet
  if (zookeeperIsClose && !zookeeperCloseAlertPlayed) {
    zookeeperCloseAlertPlayed = true;
    playAnimalSound(selectedAnimal);
    
    // Reset the alert flag after a delay to allow repeated alerts
    setTimeout(() => {
      zookeeperCloseAlertPlayed = false;
    }, 5000); // 5 second delay before next alert
  }
  
  // Redraw game if still active
  if (gameActive) {
    drawGame();
  }
}

function randomMove(keeper) {
  const directions = [
    { dx: 0, dy: -1 }, // up
    { dx: 1, dy: 0 },  // right
    { dx: 0, dy: 1 },  // down
    { dx: -1, dy: 0 }  // left
  ];
  
  const direction = directions[Math.floor(Math.random() * directions.length)];
  keeper.x += direction.dx;
  keeper.y += direction.dy;
}

function updateGameTime() {
  if (!gameActive) return;
  
  gameTime--;
  timeDisplay.textContent = gameTime;
  
  if (gameTime <= 0) {
    endGame('timeout');
  }
}

function updateEnergy() {
  if (!gameActive) return;
  
  // Passive energy drain
  energy -= 1;
  updateEnergyDisplay();
  
  if (energy <= 0) {
    endGame('exhausted');
  }
}

function updateEnergyDisplay() {
  energyDisplay.textContent = Math.max(0, Math.floor(energy));
  
  if (energy <= 20) {
    energyDisplay.classList.add('energy-low');
  } else {
    energyDisplay.classList.remove('energy-low');
  }
}

function endGame(reason) {
  gameActive = false;
  clearAllTimers();
  
  // Play appropriate sounds based on game outcome
  try {
    // Stop background music
    if (bgMusic) {
      bgMusic.pause();
    }
    
    if (reason === 'caught') {
      // Play animal sound one more time if caught
      playAnimalSound(selectedAnimal);
      
      // After a short delay, play game over sound
      setTimeout(() => {
        if (gameOverSound) {
          gameOverSound.play().catch(err => console.log('Audio playback error:', err));
        }
      }, 500);
    } else if (reason !== 'win') {
      // Play game over sound for non-win scenarios
      if (gameOverSound) {
        gameOverSound.play().catch(err => console.log('Audio playback error:', err));
      }
    }
  } catch (error) {
    console.error(`Error playing end game sound: ${error}`);
  }
  
  // Set appropriate message
  switch (reason) {
    case 'win':
      messageTitle.textContent = 'YOU ESCAPED!';
      messageText.textContent = 'Congratulations! You made it out of the zoo safely!';
      break;
    case 'caught':
      messageTitle.textContent = 'CAUGHT!';
      messageText.textContent = 'A zookeeper caught you! Back to your enclosure...';
      break;
    case 'timeout':
      messageTitle.textContent = 'TIME\'S UP!';
      messageText.textContent = 'You ran out of time. The zoo security has been alerted!';
      break;
    case 'exhausted':
      messageTitle.textContent = 'EXHAUSTED!';
      messageText.textContent = 'Your animal is too tired to continue and has collapsed!';
      break;
  }
  
  messageBox.classList.remove('hidden');
}

// Start loading images
window.addEventListener('load', function() {
  loadImages();
});

