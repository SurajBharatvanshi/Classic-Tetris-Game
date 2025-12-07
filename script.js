const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');

const scoreElem = document.getElementById('score');
const levelElem = document.getElementById('level');
const linesElem = document.getElementById('lines');
const startBtn = document.getElementById('startBtn');

const gameOverOverlay = document.getElementById('gameOverOverlay');
const finalScoreElem = document.getElementById('finalScore');
const playerNameInput = document.getElementById('playerName');
const saveScoreBtn = document.getElementById('saveScoreBtn');
const restartBtn = document.getElementById('restartBtn');
const nameInputContainer = document.getElementById('nameInputContainer');
const highscoreElem = document.getElementById('highscore');
const highscorePlayerElem = document.getElementById('highscore-player');

const ROWS = 20;
const COLS = 10;
const BLOCK_SIZE = 24;
const COLORS = [
  null,
  '#FF0D72', '#0DC2FF', '#0DFF72', '#F538FF', '#FF8E0D', '#FFE138', '#3877FF',
];

let board = [];
let currentPiece = null;
let nextPiece = null;
let gameInterval = null;
let score = 0;
let lines = 0;
let level = 1;
let dropInterval = 1000;

class Piece {
  constructor(shape, color) {
    this.shape = shape;
    this.color = color;
    this.x = Math.floor(COLS / 2) - Math.ceil(shape[0].length / 2);
    this.y = 0;
  }
  rotate() {
    this.shape = this.shape[0].map((_, i) =>
      this.shape.map(row => row[i]).reverse()
    );
  }
}

const shapes = [
  [[1, 1, 1, 1]], // I
  [[2, 0, 0], [2, 2, 2]], // J
  [[0, 0, 3], [3, 3, 3]], // L
  [[4, 4], [4, 4]], // O
  [[0, 5, 5], [5, 5, 0]], // S
  [[0, 6, 0], [6, 6, 6]], // T
  [[7, 7, 0], [0, 7, 7]], // Z
];

function createPiece() {
  const rand = Math.floor(Math.random() * shapes.length);
  return new Piece(shapes[rand], COLORS[rand + 1]);
}

function drawSquare(x, y, color) {
  // Draw block fill and border
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 2;
  ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (board[y][x]) {
        drawSquare(x, y, COLORS[board[y][x]]);
      }
    }
  }
  if (currentPiece) {
    for (let y = 0; y < currentPiece.shape.length; y++) {
      for (let x = 0; x < currentPiece.shape[y].length; x++) {
        if (currentPiece.shape[y][x]) {
          drawSquare(currentPiece.x + x, currentPiece.y + y, currentPiece.color);
        }
      }
    }
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  for (let y = 0; y < nextPiece.shape.length; y++) {
    for (let x = 0; x < nextPiece.shape[y].length; x++) {
      if (nextPiece.shape[y][x]) {
        nextCtx.fillStyle = nextPiece.color;
        nextCtx.fillRect(x * (BLOCK_SIZE / 3), y * (BLOCK_SIZE / 3), BLOCK_SIZE / 3, BLOCK_SIZE / 3);
        nextCtx.strokeStyle = '#222';
        nextCtx.lineWidth = 1;
        nextCtx.strokeRect(x * (BLOCK_SIZE / 3), y * (BLOCK_SIZE / 3), BLOCK_SIZE / 3, BLOCK_SIZE / 3);
      }
    }
  }
}

function collide() {
  for (let y = 0; y < currentPiece.shape.length; y++) {
    for (let x = 0; x < currentPiece.shape[y].length; x++) {
      if (currentPiece.shape[y][x]) {
        let px = currentPiece.x + x;
        let py = currentPiece.y + y;
        if (px < 0 || px >= COLS || py >= ROWS || (py >= 0 && board[py][px])) {
          return true;
        }
      }
    }
  }
  return false;
}

function merge() {
  for (let y = 0; y < currentPiece.shape.length; y++) {
    for (let x = 0; x < currentPiece.shape[y].length; x++) {
      if (currentPiece.shape[y][x]) {
        board[currentPiece.y + y][currentPiece.x + x] = COLORS.indexOf(currentPiece.color);
      }
    }
  }
}

function clearLines() {
  let linesCleared = 0;
  outer: for (let y = ROWS - 1; y >= 0; y--) {
    for (let x = 0; x < COLS; x++) {
      if (!board[y][x]) continue outer;
    }
    board.splice(y, 1);
    board.unshift(new Array(COLS).fill(0));
    linesCleared++;
    y++;
  }
  if (linesCleared > 0) {
    lines += linesCleared;
    score += linesCleared * 100;
    if (lines >= level * 10) {
      level++;
      dropInterval = Math.max(100, dropInterval * 0.8);
      if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = setInterval(drop, dropInterval);
      }
    }
    updateScore();
  }
}

function updateScore() {
  scoreElem.textContent = score;
  levelElem.textContent = level;
  linesElem.textContent = lines;
}

function showGameOver() {
  gameOverOverlay.classList.remove('hidden');
  finalScoreElem.textContent = score;

  let highscoreData = getHighscore();
  if (!highscoreData || score > highscoreData.score) {
    nameInputContainer.classList.remove('hidden');
    playerNameInput.value = '';
    playerNameInput.focus();
  } else {
    nameInputContainer.classList.add('hidden');
  }
}

function hideGameOver() {
  gameOverOverlay.classList.add('hidden');
  nameInputContainer.classList.add('hidden');
}

function gameOver() {
  clearInterval(gameInterval);
  gameInterval = null;
  showGameOver();
}

function drop() {
  currentPiece.y++;
  if (collide()) {
    currentPiece.y--;
    merge();
    clearLines();
    spawnPiece();
    if (collide()) {
      gameOver();
    }
  }
  drawBoard();
}

function spawnPiece() {
  currentPiece = nextPiece || createPiece();
  nextPiece = createPiece();
  drawNext();
  currentPiece.x = Math.floor(COLS / 2) - Math.ceil(currentPiece.shape[0].length / 2);
  currentPiece.y = 0;
}

function startGame() {
  board = Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
  score = 0;
  lines = 0;
  level = 1;
  dropInterval = 1000;
  updateScore();
  spawnPiece();
  drawBoard();
  if (gameInterval) clearInterval(gameInterval);
  gameInterval = setInterval(drop, dropInterval);
  hideGameOver();
}

document.addEventListener('keydown', (e) => {
  if (!currentPiece || !gameInterval) return;

  if (e.key === 'ArrowLeft') {
    currentPiece.x--;
    if (collide()) currentPiece.x++;
  } else if (e.key === 'ArrowRight') {
    currentPiece.x++;
    if (collide()) currentPiece.x--;
  } else if (e.key === 'ArrowDown') {
    drop();
  } else if (e.key === 'ArrowUp') {
    currentPiece.rotate();
    if (collide()) {
      // rotate back thrice to revert rotation
      for (let i = 0; i < 3; i++) currentPiece.rotate();
    }
  } else if (e.key === ' ') {
    while (!collide()) {
      currentPiece.y++;
    }
    currentPiece.y--;
    merge();
    clearLines();
    spawnPiece();
  }
  drawBoard();
});

// Button event listeners
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
saveScoreBtn.addEventListener('click', () => {
  const name = playerNameInput.value.trim() || 'Anonymous';
  saveHighscore(name, score);
  updateHighscoreDisplay();
  hideGameOver();
  startGame();
});

// LocalStorage high score functions
function getHighscore() {
  let data = localStorage.getItem('tetrisHighscore');
  return data ? JSON.parse(data) : null;
}

function saveHighscore(name, score) {
  localStorage.setItem('tetrisHighscore', JSON.stringify({ name, score }));
}

function updateHighscoreDisplay() {
  let highscoreData = getHighscore();
  if (highscoreData) {
    highscoreElem.textContent = highscoreData.score;
    highscorePlayerElem.textContent = `by ${highscoreData.name}`;
  } else {
    highscoreElem.textContent = 'None';
    highscorePlayerElem.textContent = '';
  }
}

// Initialize UI and game board on load
updateHighscoreDisplay();
hideGameOver();
drawBoard();
