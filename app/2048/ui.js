(function () {
  const BEST_KEY = '2048-best-score';
  const boardEl = document.getElementById('board');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const gameOverEl = document.getElementById('game-over');
  const newGameBtn = document.getElementById('new-game');
  const retryBtn = document.getElementById('retry');

  let isAnimating = false;

  function loadBest() {
    try {
      return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch (e) {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(BEST_KEY, String(value));
    } catch (e) {
      // localStorage unavailable, skip persisting
    }
  }

  let best = loadBest();

  function tileClass(value) {
    return value > 2048 ? 'tile-super' : `tile-${value}`;
  }

  function render() {
    const board = Game2048.getBoard();
    const score = Game2048.getScore();

    boardEl.innerHTML = '';

    const cellSize = boardEl.clientWidth;
    const gapRatio = 0.03;
    const gap = cellSize * gapRatio;
    const padding = cellSize * gapRatio;
    const inner = cellSize - padding * 2;
    const cell = (inner - gap * 3) / 4;

    for (let i = 0; i < 16; i++) {
      const cellEl = document.createElement('div');
      cellEl.className = 'cell';
      boardEl.appendChild(cellEl);
    }

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const value = board[r][c];
        if (value === 0) continue;
        const tile = document.createElement('div');
        tile.className = `tile ${tileClass(value)}`;
        tile.textContent = value;
        tile.style.width = `${cell}px`;
        tile.style.height = `${cell}px`;
        tile.style.left = `${padding + c * (cell + gap)}px`;
        tile.style.top = `${padding + r * (cell + gap)}px`;
        boardEl.appendChild(tile);
      }
    }

    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      saveBest(best);
    }
    bestEl.textContent = best;

    if (Game2048.isOver()) {
      gameOverEl.classList.remove('hidden');
    } else {
      gameOverEl.classList.add('hidden');
    }
  }

  function handleMove(direction) {
    if (isAnimating) return;
    isAnimating = true;
    const { moved } = Game2048.move(direction);
    if (moved) {
      render();
    }
    isAnimating = false;
  }

  function startNewGame() {
    Game2048.reset();
    render();
  }

  document.addEventListener('keydown', (e) => {
    const map = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    };
    const direction = map[e.key];
    if (!direction) return;
    e.preventDefault();
    handleMove(direction);
  });

  let touchStartX = 0;
  let touchStartY = 0;

  boardEl.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  boardEl.addEventListener('touchmove', (e) => {
    e.preventDefault();
  }, { passive: false });

  boardEl.addEventListener('touchend', (e) => {
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    const threshold = 30;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      handleMove(dx > 0 ? 'right' : 'left');
    } else {
      handleMove(dy > 0 ? 'down' : 'up');
    }
  });

  newGameBtn.addEventListener('click', startNewGame);
  retryBtn.addEventListener('click', startNewGame);

  window.addEventListener('resize', render);

  Game2048.init();
  render();
})();
