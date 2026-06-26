const Game2048 = (() => {
  const SIZE = 4;
  let board = [];
  let score = 0;
  let over = false;
  let won = false;

  function createEmptyBoard() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }

  function getEmptyCells() {
    const cells = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 0) cells.push([r, c]);
      }
    }
    return cells;
  }

  function spawnTile() {
    const empty = getEmptyCells();
    if (empty.length === 0) return false;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
    return true;
  }

  function init() {
    board = createEmptyBoard();
    score = 0;
    over = false;
    won = false;
    spawnTile();
    spawnTile();
  }

  function transpose(b) {
    const result = createEmptyBoard();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        result[c][r] = b[r][c];
      }
    }
    return result;
  }

  function reverseRows(b) {
    return b.map((row) => row.slice().reverse());
  }

  function slideAndMergeRow(row) {
    const compact = row.filter((v) => v !== 0);
    const merged = [];
    let gained = 0;
    let i = 0;
    while (i < compact.length) {
      if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
        const value = compact[i] * 2;
        merged.push(value);
        gained += value;
        i += 2;
      } else {
        merged.push(compact[i]);
        i += 1;
      }
    }
    while (merged.length < SIZE) merged.push(0);
    return { row: merged, gained };
  }

  function moveLeft(b) {
    let gained = 0;
    const result = b.map((row) => {
      const { row: newRow, gained: rowGained } = slideAndMergeRow(row);
      gained += rowGained;
      return newRow;
    });
    return { board: result, gained };
  }

  function boardsEqual(a, b) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (a[r][c] !== b[r][c]) return false;
      }
    }
    return true;
  }

  function move(direction) {
    if (over) return { moved: false, scoreGained: 0 };

    const before = board;
    let working = before;
    let needsTranspose = false;
    let needsReverse = false;

    if (direction === 'up') {
      needsTranspose = true;
    } else if (direction === 'down') {
      needsTranspose = true;
      needsReverse = true;
    } else if (direction === 'right') {
      needsReverse = true;
    }

    if (needsTranspose) working = transpose(working);
    if (needsReverse) working = reverseRows(working);

    const { board: movedBoard, gained } = moveLeft(working);

    let result = movedBoard;
    if (needsReverse) result = reverseRows(result);
    if (needsTranspose) result = transpose(result);

    const moved = !boardsEqual(before, result);

    if (moved) {
      board = result;
      score += gained;
      spawnTile();
      if (!won && hasTile(2048)) {
        won = true;
      }
      if (isBoardFull() && !hasAnyMove()) {
        over = true;
      }
    }

    return { moved, scoreGained: gained };
  }

  function hasTile(value) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === value) return true;
      }
    }
    return false;
  }

  function isBoardFull() {
    return getEmptyCells().length === 0;
  }

  function hasAnyMove() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const value = board[r][c];
        if (c + 1 < SIZE && board[r][c + 1] === value) return true;
        if (r + 1 < SIZE && board[r + 1][c] === value) return true;
      }
    }
    return false;
  }

  function isGameOver() {
    if (!isBoardFull()) return false;
    return !hasAnyMove();
  }

  function getBoard() {
    return board.map((row) => row.slice());
  }

  function getScore() {
    return score;
  }

  function isOver() {
    return over;
  }

  function isWon() {
    return won;
  }

  function reset() {
    init();
  }

  return {
    init,
    move,
    getBoard,
    getScore,
    isOver,
    isWon,
    reset,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Game2048;
}
