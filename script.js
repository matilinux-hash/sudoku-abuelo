const STORAGE_KEY = "sudoku-abuelo-state";
const difficultyConfig = {
  easy: { label: "facil", clues: 40 },
  medium: { label: "media", clues: 32 },
  hard: { label: "dificil", clues: 26 },
};

const state = {
  solution: [],
  puzzle: [],
  current: [],
  fixed: [],
  difficulty: "medium",
  selectedCell: null,
};

const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const difficultyElement = document.getElementById("difficulty");
const newGameButton = document.getElementById("new-game");
const checkButton = document.getElementById("check-board");
const resetButton = document.getElementById("reset-board");
const keypadElement = document.getElementById("keypad");

function createEmptyBoard() {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isValidMove(board, row, col, value) {
  for (let i = 0; i < 9; i += 1) {
    if (board[row][i] === value || board[i][col] === value) {
      return false;
    }
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;

  for (let r = boxRow; r < boxRow + 3; r += 1) {
    for (let c = boxCol; c < boxCol + 3; c += 1) {
      if (board[r][c] === value) {
        return false;
      }
    }
  }

  return true;
}

function fillBoard(board) {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (board[row][col] !== 0) {
        continue;
      }

      const values = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const value of values) {
        if (!isValidMove(board, row, col, value)) {
          continue;
        }

        board[row][col] = value;
        if (fillBoard(board)) {
          return true;
        }
      }

      board[row][col] = 0;
      return false;
    }
  }

  return true;
}

function generateSolvedBoard() {
  const board = createEmptyBoard();
  fillBoard(board);
  return board;
}

function countFilledCells(board) {
  return board.flat().filter((value) => value !== 0).length;
}

function createPuzzleFromSolution(solution, cluesTarget) {
  const puzzle = cloneBoard(solution);
  const positions = shuffle(
    Array.from({ length: 81 }, (_, index) => ({
      row: Math.floor(index / 9),
      col: index % 9,
    })),
  );

  for (const { row, col } of positions) {
    if (countFilledCells(puzzle) <= cluesTarget) {
      break;
    }

    puzzle[row][col] = 0;
  }

  return puzzle;
}

function buildFixedMap(puzzle) {
  return puzzle.map((row) => row.map((value) => value !== 0));
}

function getCellId(row, col) {
  return `cell-${row}-${col}`;
}

function setStatus(message, tone = "") {
  statusElement.textContent = message;
  statusElement.className = "status";
  if (tone) {
    statusElement.classList.add(tone);
  }
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.maxLength = 1;
      input.className = "cell";
      input.id = getCellId(row, col);
      input.setAttribute("aria-label", `Fila ${row + 1}, columna ${col + 1}`);
      input.dataset.row = String(row);
      input.dataset.col = String(col);

      if ((col + 1) % 3 === 0 && col !== 8) {
        input.classList.add("block-right");
      }

      if ((row + 1) % 3 === 0 && row !== 8) {
        input.classList.add("block-bottom");
      }

      const value = state.current[row][col];
      input.value = value === 0 ? "" : String(value);

      if (state.fixed[row][col]) {
        input.classList.add("fixed");
        input.readOnly = true;
        input.tabIndex = -1;
      }

      input.addEventListener("focus", () => selectCell(row, col));
      input.addEventListener("click", () => selectCell(row, col));
      input.addEventListener("keydown", handleCellKeyDown);
      input.addEventListener("input", handleCellInput);

      boardElement.appendChild(input);
    }
  }

  highlightSelection();
}

function renderKeypad() {
  keypadElement.innerHTML = "";

  for (let value = 1; value <= 9; value += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "key";
    button.textContent = String(value);
    button.addEventListener("click", () => fillSelectedCell(value));
    keypadElement.appendChild(button);
  }

  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "key clear";
  clearButton.textContent = "Borrar";
  clearButton.addEventListener("click", () => fillSelectedCell(0));
  keypadElement.appendChild(clearButton);
}

function selectCell(row, col) {
  if (state.fixed[row][col]) {
    state.selectedCell = null;
  } else {
    state.selectedCell = { row, col };
  }
  highlightSelection();
}

function highlightSelection() {
  document.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.remove("selected");
  });

  if (!state.selectedCell) {
    return;
  }

  const { row, col } = state.selectedCell;
  const target = document.getElementById(getCellId(row, col));
  if (target) {
    target.classList.add("selected");
  }
}

function writeCell(row, col, value) {
  if (state.fixed[row][col]) {
    return;
  }

  state.current[row][col] = value;
  const input = document.getElementById(getCellId(row, col));
  if (input) {
    input.value = value === 0 ? "" : String(value);
    input.classList.remove("error");
  }

  persistState();

  if (isBoardCompleteAndCorrect()) {
    clearErrors();
    setStatus("Muy bien. El sudoku esta completo y correcto.", "success");
  } else {
    setStatus("Partida en curso. Puedes usar Comprobar si quieres revisar errores.");
  }
}

function fillSelectedCell(value) {
  if (!state.selectedCell) {
    setStatus("Primero selecciona una casilla vacia del tablero.", "warning");
    return;
  }

  writeCell(state.selectedCell.row, state.selectedCell.col, value);
}

function handleCellInput(event) {
  const row = Number(event.target.dataset.row);
  const col = Number(event.target.dataset.col);
  const sanitized = event.target.value.replace(/[^1-9]/g, "");
  const value = sanitized ? Number(sanitized[0]) : 0;
  event.target.value = sanitized ? sanitized[0] : "";
  state.selectedCell = state.fixed[row][col] ? null : { row, col };
  writeCell(row, col, value);
}

function moveSelection(rowDelta, colDelta) {
  if (!state.selectedCell) {
    selectFirstEditableCell();
    return;
  }

  let { row, col } = state.selectedCell;

  for (let attempts = 0; attempts < 81; attempts += 1) {
    row = (row + rowDelta + 9) % 9;
    col = (col + colDelta + 9) % 9;
    if (!state.fixed[row][col]) {
      const nextCell = document.getElementById(getCellId(row, col));
      if (nextCell) {
        nextCell.focus();
      }
      selectCell(row, col);
      return;
    }
  }
}

function handleCellKeyDown(event) {
  const row = Number(event.target.dataset.row);
  const col = Number(event.target.dataset.col);

  if (state.fixed[row][col]) {
    return;
  }

  if (/^[1-9]$/.test(event.key)) {
    event.preventDefault();
    writeCell(row, col, Number(event.key));
    return;
  }

  if (event.key === "Backspace" || event.key === "Delete" || event.key === "0") {
    event.preventDefault();
    writeCell(row, col, 0);
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    moveSelection(-1, 0);
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    moveSelection(1, 0);
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveSelection(0, -1);
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveSelection(0, 1);
  }
}

function clearErrors() {
  document.querySelectorAll(".cell.error").forEach((cell) => {
    cell.classList.remove("error");
  });
}

function findConflicts() {
  const conflicts = new Set();

  function markConflict(cells) {
    const seen = new Map();

    cells.forEach(({ row, col, value }) => {
      if (value === 0) {
        return;
      }

      if (!seen.has(value)) {
        seen.set(value, []);
      }
      seen.get(value).push({ row, col });
    });

    seen.forEach((positions) => {
      if (positions.length > 1) {
        positions.forEach(({ row, col }) => {
          conflicts.add(`${row}-${col}`);
        });
      }
    });
  }

  for (let index = 0; index < 9; index += 1) {
    markConflict(
      Array.from({ length: 9 }, (_, col) => ({
        row: index,
        col,
        value: state.current[index][col],
      })),
    );

    markConflict(
      Array.from({ length: 9 }, (_, row) => ({
        row,
        col: index,
        value: state.current[row][index],
      })),
    );
  }

  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxCol = 0; boxCol < 3; boxCol += 1) {
      const cells = [];
      for (let row = boxRow * 3; row < boxRow * 3 + 3; row += 1) {
        for (let col = boxCol * 3; col < boxCol * 3 + 3; col += 1) {
          cells.push({ row, col, value: state.current[row][col] });
        }
      }
      markConflict(cells);
    }
  }

  return conflicts;
}

function isBoardCompleteAndCorrect() {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (state.current[row][col] !== state.solution[row][col]) {
        return false;
      }
    }
  }
  return true;
}

function checkBoard() {
  clearErrors();

  const conflicts = findConflicts();
  conflicts.forEach((key) => {
    const [row, col] = key.split("-").map(Number);
    const input = document.getElementById(getCellId(row, col));
    if (input) {
      input.classList.add("error");
    }
  });

  if (conflicts.size > 0) {
    setStatus("Hay numeros en conflicto. Las casillas marcadas deben revisarse.", "error");
    return;
  }

  if (isBoardCompleteAndCorrect()) {
    setStatus("Muy bien. El sudoku esta completo y correcto.", "success");
    return;
  }

  setStatus("No hay conflictos visibles. El sudoku aun no esta terminado.", "success");
}

function resetBoard() {
  state.current = cloneBoard(state.puzzle);
  state.selectedCell = null;
  renderBoard();
  clearErrors();
  persistState();
  setStatus("Tablero reiniciado. Se han limpiado tus numeros.", "warning");
}

function persistState() {
  const payload = {
    solution: state.solution,
    puzzle: state.puzzle,
    current: state.current,
    difficulty: state.difficulty,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function restoreSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return false;
    }

    const saved = JSON.parse(raw);
    if (!saved || !saved.solution || !saved.puzzle || !saved.current || !saved.difficulty) {
      return false;
    }

    state.solution = saved.solution;
    state.puzzle = saved.puzzle;
    state.current = saved.current;
    state.fixed = buildFixedMap(saved.puzzle);
    state.difficulty = saved.difficulty in difficultyConfig ? saved.difficulty : "medium";
    difficultyElement.value = state.difficulty;
    return true;
  } catch (error) {
    return false;
  }
}

function generateGame(difficulty) {
  state.difficulty = difficulty;
  state.solution = generateSolvedBoard();
  state.puzzle = createPuzzleFromSolution(
    state.solution,
    difficultyConfig[difficulty].clues,
  );
  state.current = cloneBoard(state.puzzle);
  state.fixed = buildFixedMap(state.puzzle);
  state.selectedCell = null;
  renderBoard();
  clearErrors();
  persistState();
  setStatus(`Nuevo sudoku ${difficultyConfig[difficulty].label} listo para jugar.`);
  selectFirstEditableCell();
}

function selectFirstEditableCell() {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (!state.fixed[row][col]) {
        const cell = document.getElementById(getCellId(row, col));
        if (cell) {
          cell.focus();
        }
        selectCell(row, col);
        return;
      }
    }
  }
}

function startApp() {
  renderKeypad();

  if (restoreSavedState()) {
    renderBoard();
    setStatus("Se ha recuperado la partida guardada automaticamente.");
    return;
  }

  generateGame(state.difficulty);
}

difficultyElement.addEventListener("change", (event) => {
  generateGame(event.target.value);
});

newGameButton.addEventListener("click", () => {
  generateGame(difficultyElement.value);
});

checkButton.addEventListener("click", checkBoard);
resetButton.addEventListener("click", resetBoard);

startApp();
