const board = document.querySelector('#board');
const boardWrap = document.querySelector('.board-wrap');
const boardControlShell = document.querySelector('#board-control-shell');
const tileLayer = document.querySelector('#tile-layer');
const dimensionOutput = document.querySelector('#dimension-output');
const boardEdgeControls = document.querySelectorAll('.board-edge-control');
const calendarWeekdays = document.querySelector('#calendar-weekdays');
const monthName = document.querySelector('#month-name');
const puzzleKicker = document.querySelector('#puzzle-kicker');
const missingCount = document.querySelector('#missing-count');
const placedCount = document.querySelector('#placed-count');
const totalCount = document.querySelector('#total-count');
const undoButton = document.querySelector('#undo');
const winPanel = document.querySelector('#win');
const specialPiece = document.querySelector('#special-piece');

const triominoes = [
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[1, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
];

let mode = 'calendar';
let boardWidth = 7;
let boardHeight = 6;
let activeCells = new Set();
let blocked = new Set();
let cellLabels = new Map();
let specialKind = 'domino';
let nextTileId = 1;
let cells = [];
let placements = [];
let stroke = null;
let useSpecial = false;
let moves = [];

const indexOf = (x, y) => y * boardWidth + x;

function shapeFor(kind, rotation = 0) {
  if (kind === 'mono') return { cells: [[0, 0]], width: 1, height: 1, className: 'single-shape' };
  if (kind === 'domino') return { cells: [[0, 0], [1, 0]], width: 2, height: 1, className: 'domino-shape' };
  return { cells: triominoes[rotation], width: 2, height: 2, className: 'tile-shape' };
}

function newPuzzle() {
  if (mode === 'calendar') newCalendarPuzzle();
  else newFreePuzzle(boardWidth, boardHeight);
}

function newCalendarPuzzle() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  boardWidth = 7;
  boardHeight = Math.max(5, Math.ceil((firstWeekday + days) / 7));
  activeCells = new Set(Array.from({ length: days }, (_, index) => firstWeekday + index));
  blocked = new Set([firstWeekday + today.getDate() - 1]);
  cellLabels = new Map([[firstWeekday + today.getDate() - 1, today.getDate()]]);
  const remainder = (days - 1) % 3;
  specialKind = remainder === 1 ? 'mono' : remainder === 2 ? 'domino' : null;
  monthName.textContent = today.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  startPuzzle();
}

function newFreePuzzle(nextWidth = boardWidth, nextHeight = boardHeight) {
  boardWidth = Math.max(4, Math.floor(nextWidth) || 4);
  boardHeight = Math.max(4, Math.floor(nextHeight) || 4);
  activeCells = new Set(Array.from({ length: boardWidth * boardHeight }, (_, index) => index));
  blocked = findRandomSolvableHoles(boardWidth, boardHeight);
  cellLabels = new Map();
  specialKind = null;
  startPuzzle();
}

function startPuzzle() {
  cancelStroke();
  moves = [];
  useSpecial = false;
  nextTileId = 1;
  placements = [];
  renderBoard();
  updateUI();
  winPanel.hidden = true;
}

function renderBoard() {
  board.innerHTML = '';
  tileLayer.innerHTML = '';
  board.style.gridTemplateColumns = `repeat(${boardWidth},minmax(0,1fr))`;
  board.style.gridTemplateRows = `repeat(${boardHeight},auto)`;
  board.setAttribute('aria-rowcount', boardHeight);
  board.setAttribute('aria-colcount', boardWidth);
  cells = Array.from({ length: boardWidth * boardHeight }, (_, index) => {
    const cell = document.createElement('div');
    const x = index % boardWidth;
    const y = Math.floor(index / boardWidth);
    cell.className = 'cell';
    if (!activeCells.has(index)) cell.classList.add('inactive');
    if (blocked.has(index)) cell.classList.add('blocked');
    if (cellLabels.has(index)) cell.textContent = cellLabels.get(index);
    cell.setAttribute('role', 'gridcell');
    const label = mode === 'calendar' ? `Today, ${cellLabels.get(index)}` : 'Missing square';
    cell.setAttribute('aria-label', !activeCells.has(index) ? 'Outside this month' : blocked.has(index) ? label : `Square, row ${y + 1}, column ${x + 1}`);
    board.appendChild(cell);
    return cell;
  });
  requestAnimationFrame(fitBoard);
}

function fitBoard() {
  boardWrap.style.width = '100%';
  const maxWidth = boardWrap.getBoundingClientRect().width;
  const top = boardWrap.getBoundingClientRect().top + window.scrollY;
  const labelHeight = mode === 'calendar' ? monthName.getBoundingClientRect().height + calendarWeekdays.getBoundingClientRect().height + 10 : 0;
  const controlSpace = mode === 'free' ? (window.innerWidth <= 420 ? 80 : 96) : 0;
  const availableWidth = Math.max(120, maxWidth - controlSpace);
  const availableHeight = Math.max(160, window.innerHeight - top - labelHeight - controlSpace - 18);
  const fittedBoardWidth = Math.min(availableWidth, availableHeight * boardWidth / boardHeight);
  boardWrap.style.width = `${fittedBoardWidth + controlSpace}px`;
}

function candidateAt(x, y, shape) {
  return shape.cells.map(([dx, dy]) => indexOf(x + dx, y + dy));
}

function isOpen(index) {
  return activeCells.has(index) && !blocked.has(index) && !cells[index].dataset.tile;
}

function isValid(candidate, x, y, shape, kind) {
  if (x < 0 || y < 0 || x + shape.width > boardWidth || y + shape.height > boardHeight) return false;
  if (kind !== 'tri' && placements.some(item => item.kind !== 'tri')) return false;
  return candidate.every(isOpen);
}

function findRandomSolvableHoles(width, height) {
  const holeCount = (width * height) % 3;
  if (holeCount === 0) return new Set();
  const total = width * height;
  for (let attempt = 0; attempt < 160; attempt++) {
    const holes = new Set();
    while (holes.size < holeCount) holes.add(Math.floor(Math.random() * total));
    if (hasTiling(width, height, holes, performance.now() + 35)) return holes;
  }
  for (let first = 0; first < total; first++) {
    if (holeCount === 1) {
      const holes = new Set([first]);
      if (hasTiling(width, height, holes, performance.now() + 100)) return holes;
      continue;
    }
    for (let second = first + 1; second < total; second++) {
      const holes = new Set([first, second]);
      if (hasTiling(width, height, holes, performance.now() + 100)) return holes;
    }
  }
  throw new Error('No tilable puzzle could be generated');
}

function hasTiling(width, height, holes, deadline) {
  const total = width * height;
  const used = new Uint8Array(total);
  holes.forEach(index => { used[index] = 1; });
  const options = Array.from({ length: total }, () => []);
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      triominoes.forEach(shape => {
        const placement = shape.map(([dx, dy]) => (y + dy) * width + x + dx);
        placement.forEach(index => options[index].push(placement));
      });
    }
  }
  function search(remaining) {
    if (remaining === 0) return true;
    if (performance.now() > deadline) return false;
    let choices = null;
    for (let index = 0; index < total; index++) {
      if (used[index]) continue;
      const available = options[index].filter(placement => placement.every(cell => !used[cell]));
      if (choices === null || available.length < choices.length) {
        choices = available;
        if (available.length === 0) return false;
      }
    }
    for (const placement of choices) {
      placement.forEach(index => { used[index] = 1; });
      if (search(remaining - 3)) return true;
      placement.forEach(index => { used[index] = 0; });
    }
    return false;
  }
  return search(total - holes.size);
}

function placeTile({ x, y, kind, rotation, shape, id }) {
  const candidate = candidateAt(x, y, shape);
  if (!isValid(candidate, x, y, shape, kind)) return;
  useSpecial = false;
  const placement = { id: id ?? nextTileId++, cells: candidate, x, y, kind, rotation, shape };
  // An existing id means Undo is restoring a removed piece.
  if (id == null) moves.push({ action: 'place', tile: placement });
  candidate.forEach(index => { cells[index].dataset.tile = placement.id; });
  placements.push(placement);
  renderPlacedTile(placement);
  updateUI();
  const covered = placements.reduce((sum, item) => sum + item.cells.length, 0);
  if (covered === activeCells.size - blocked.size) winPanel.hidden = false;
}

function renderPlacedTile(placement, preview = false) {
  const first = cells[indexOf(placement.x, placement.y)].getBoundingClientRect();
  const last = cells[indexOf(placement.x + placement.shape.width - 1, placement.y + placement.shape.height - 1)].getBoundingClientRect();
  const layerRect = tileLayer.getBoundingClientRect();
  const tile = document.createElement(preview ? 'div' : 'button');
  tile.className = `placed-tile ${placement.shape.className}`;
  if (placement.kind === 'tri') tile.dataset.rotation = placement.rotation;
  tile.style.left = `${first.left - layerRect.left}px`;
  tile.style.top = `${first.top - layerRect.top}px`;
  tile.style.width = `${last.right - first.left}px`;
  tile.style.height = `${last.bottom - first.top}px`;
  if (preview) {
    tile.classList.add('preview');
    tile.setAttribute('aria-hidden', 'true');
  } else {
    tile.type = 'button';
    tile.dataset.id = placement.id;
    tile.setAttribute('aria-label', `Remove piece at row ${placement.y + 1}, column ${placement.x + 1}`);
    // A tap can send its delayed click to the piece it just created.
    // Only remove a piece on a tap that started on it, or keyboard activation.
    let pressed = false;
    tile.addEventListener('pointerdown', event => {
      pressed = event.isPrimary && event.button === 0 && !stroke;
    });
    tile.addEventListener('click', event => {
      if ((event.detail && !pressed) || stroke || !winPanel.hidden) return;
      moves.push({ action: 'remove', tile: placement });
      removeTile(placement.id);
    });
  }
  tileLayer.appendChild(tile);
  return tile;
}

function redrawTiles() {
  tileLayer.innerHTML = '';
  placements.forEach(placement => renderPlacedTile(placement));
}

function removeTile(id) {
  const placement = placements.find(item => item.id === id);
  if (!placement) return;
  placement.cells.forEach(index => { delete cells[index].dataset.tile; });
  placements = placements.filter(item => item.id !== id);
  tileLayer.querySelector(`[data-id="${id}"]`)?.remove();
  updateUI();
}

function undo() {
  cancelStroke();
  const move = moves.pop();
  if (!move) return;
  winPanel.hidden = true;
  useSpecial = false;
  if (move.action === 'place') removeTile(move.tile.id);
  else placeTile(move.tile);
}

function clearPreview() {
  if (!stroke) return;
  for (const index of stroke.path) cells[index].classList.remove('tracing');
  stroke.preview?.remove();
  stroke.preview = null;
}

function cancelStroke() {
  if (!stroke) return;
  const { pointerId } = stroke;
  clearPreview();
  stroke = null;
  if (board.hasPointerCapture(pointerId)) board.releasePointerCapture(pointerId);
}

function beginStroke(event) {
  if (stroke || !event.isPrimary || event.button !== 0 || !winPanel.hidden) return;
  const start = cells.indexOf(event.target);
  if (start < 0 || !isOpen(start)) return;
  event.preventDefault();
  board.setPointerCapture(event.pointerId);
  const first = cells[0].getBoundingClientRect();
  stroke = {
    pointerId: event.pointerId, path: [start], current: start,
    kind: useSpecial ? specialKind : 'tri', preview: null,
    pitchX: cells[1].getBoundingClientRect().left - first.left,
    pitchY: cells[boardWidth].getBoundingClientRect().top - first.top,
    originX: first.left + first.width / 2, originY: first.top + first.height / 2,
    lastX: event.clientX, lastY: event.clientY,
  };
  showStroke();
}

function drawnPiece() {
  const { path, kind } = stroke;
  if (stroke.current !== path.at(-1)) return null;
  const x = Math.min(...path.map(i => i % boardWidth));
  const y = Math.min(...path.map(i => Math.floor(i / boardWidth)));
  // Compare the covered cells, so drawing from either tip gives the same piece.
  const rotation = kind === 'tri' ? triominoes.findIndex(shape =>
    shape.every(([dx, dy]) => path.includes(indexOf(x + dx, y + dy)))) : 0;
  if (rotation < 0) return null;
  const shape = shapeFor(kind, rotation);
  if (shape.cells.length !== path.length || x + shape.width > boardWidth ||
      !candidateAt(x, y, shape).every(i => path.includes(i))) return null;
  return { x, y, kind, rotation, shape };
}

function showStroke() {
  const piece = drawnPiece();
  if (piece) stroke.preview = renderPlacedTile(piece, true);
  else for (const index of stroke.path) cells[index].classList.add('tracing');
}

function visitSquare(index) {
  if (stroke.current === index) return;
  clearPreview();
  const { path, kind } = stroke;
  const last = path.at(-1);
  const previous = path.indexOf(index);
  if (previous !== -1) {
    path.length = previous + 1;
  } else if (isOpen(index) && stroke.current === last) {
    const dx = Math.abs(index % boardWidth - last % boardWidth);
    const dy = Math.abs(Math.floor(index / boardWidth) - Math.floor(last / boardWidth));
    if (dx + dy === 1 && path.length < shapeFor(kind).cells.length) path.push(index);
  }
  // Leaving the path is reversible, but never bridge a gap or cross a tile.
  stroke.current = index;
  showStroke();
}

function samplePoint(x, y) {
  const col = (x - stroke.originX) / stroke.pitchX;
  const row = (y - stroke.originY) / stroke.pitchY;
  const cx = Math.round(col);
  const cy = Math.round(row);
  if (cx < 0 || cy < 0 || cx >= boardWidth || cy >= boardHeight) {
    visitSquare(-1);
    return;
  }
  // Ignore a narrow strip along grid lines to avoid jitter on a turn.
  if (Math.abs(col - cx) < 0.44 && Math.abs(row - cy) < 0.44) {
    visitSquare(indexOf(cx, cy));
  }
}

function advanceStroke(event) {
  if (!stroke || stroke.pointerId !== event.pointerId) return;
  // A fast swipe can span multiple cells between pointer events.
  const dx = event.clientX - stroke.lastX;
  const dy = event.clientY - stroke.lastY;
  const steps = Math.ceil(4 * Math.max(Math.abs(dx) / stroke.pitchX, Math.abs(dy) / stroke.pitchY));
  for (let step = 1; step <= steps; step++) {
    samplePoint(stroke.lastX + dx * step / steps, stroke.lastY + dy * step / steps);
  }
  stroke.lastX = event.clientX;
  stroke.lastY = event.clientY;
}

function endStroke(event) {
  if (!stroke || stroke.pointerId !== event.pointerId) return;
  advanceStroke(event);
  const piece = drawnPiece();
  cancelStroke();
  if (piece) placeTile(piece);
}

function updateSpecialButton() {
  specialPiece.hidden = !specialKind;
  if (!specialKind) return;
  const single = specialKind === 'mono';
  const name = single ? 'single square' : 'domino';
  specialPiece.disabled = placements.some(item => item.kind !== 'tri');
  specialPiece.setAttribute('aria-pressed', String(useSpecial));
  specialPiece.textContent = specialPiece.disabled ? (single ? 'Single square placed' : 'Domino placed')
    : useSpecial ? (single ? 'Tap one square · Cancel' : 'Drag across two squares in a row · Cancel')
    : 'Use the ' + name;
}

function updateUI() {
  const playable = activeCells.size - blocked.size;
  const specialSize = specialKind === 'mono' ? 1 : specialKind === 'domino' ? 2 : 0;
  const expectedTiles = (playable - specialSize) / 3 + (specialSize ? 1 : 0);
  placedCount.textContent = placements.length;
  totalCount.textContent = expectedTiles;
  undoButton.disabled = moves.length === 0;
  boardControlShell.classList.toggle('free-sizing', mode === 'free');
  boardEdgeControls.forEach(button => { button.hidden = mode !== 'free'; });
  dimensionOutput.hidden = mode !== 'free';
  calendarWeekdays.hidden = mode !== 'calendar';
  monthName.hidden = mode !== 'calendar';
  updateSpecialButton();
  if (mode === 'free') {
    dimensionOutput.textContent = `${boardWidth} × ${boardHeight}`;
    missingCount.textContent = blocked.size === 0 ? 'No squares missing' : `${blocked.size} ${blocked.size === 1 ? 'square' : 'squares'} missing`;
  } else {
    const specialCopy = specialKind === 'mono' ? ' · one single square included' : specialKind === 'domino' ? ' · one domino included' : '';
    missingCount.textContent = `${cellLabels.values().next().value} stays visible${specialCopy}`;
  }
  document.querySelectorAll('[data-step="-1"]').forEach(button => {
    const value = button.dataset.dimension === 'width' ? boardWidth : boardHeight;
    button.disabled = value <= 4;
  });
}

document.querySelectorAll('[data-mode]').forEach(button => {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(item => item.classList.toggle('active', item === button));
    puzzleKicker.textContent = mode === 'calendar' ? 'TODAY’S CALENDAR' : 'L–TRIOMINO · FREE BOARD';
    if (mode === 'calendar') newCalendarPuzzle();
    else newFreePuzzle(8, 8);
  });
});

document.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => {
    const amount = Number(button.dataset.step);
    newFreePuzzle(button.dataset.dimension === 'width' ? boardWidth + amount : boardWidth, button.dataset.dimension === 'height' ? boardHeight + amount : boardHeight);
  });
});

specialPiece.addEventListener('click', () => {
  cancelStroke();
  useSpecial = !useSpecial;
  updateSpecialButton();
});

board.addEventListener('pointerdown', beginStroke);
board.addEventListener('pointermove', event => {
  if (!stroke || stroke.pointerId !== event.pointerId) return;
  for (const sample of event.getCoalescedEvents?.() || []) advanceStroke(sample);
  advanceStroke(event);
});
board.addEventListener('pointerup', endStroke);
for (const type of ['pointercancel', 'lostpointercapture']) {
  board.addEventListener(type, event => {
    if (stroke?.pointerId === event.pointerId) cancelStroke();
  });
}
window.addEventListener('blur', cancelStroke);
document.addEventListener('visibilitychange', cancelStroke);

undoButton.addEventListener('click', undo);
document.querySelector('#reset').addEventListener('click', startPuzzle);
document.querySelector('#new-puzzle').addEventListener('click', newPuzzle);
document.querySelector('#play-again').addEventListener('click', newPuzzle);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') cancelStroke();
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') undo();
});
window.addEventListener('resize', () => {
  cancelStroke();
  fitBoard();
  requestAnimationFrame(redrawTiles);
});

newCalendarPuzzle();
