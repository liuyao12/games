// Axial coordinates. Directions start at east and proceed clockwise.
export const directions = [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const radius = 2;
export const goals = {add:120,multiply:1000000};

// Store large products as decimal strings so matches, scores and saved games
// stay exact even after a chain goes beyond JavaScript's safe integers.
function exact(n) {
  return n > Number.MAX_SAFE_INTEGER ? n.toString() : Number(n);
}
export const hexes = [];
for (let r = -radius; r <= radius; r++) {
  for (let q = -radius; q <= radius; q++) {
    if (Math.abs(q+r) <= radius) hexes.push({q,r,x:q+r/2,y:r*Math.sqrt(3)/2});
  }
}

function indexAt(q,r) {
  return hexes.findIndex(h => h.q === q && h.r === r);
}
const neighbors = hexes.map(({q,r}) =>
  directions.map(([a,b]) => indexAt(q+a,r+b)).filter(i => i >= 0));

// In each lane the first slot is the one at the leading edge of the swipe.
const axes = directions.map(([a,b]) => {
  const front = hexes.map((_,i) => i);
  const depth = ({q,r}) => q*(2*a+b) + r*(2*b+a);
  const side = ({q,r}) => r*a - q*b;
  front.sort((i,j) => depth(hexes[j])-depth(hexes[i]) || side(hexes[i])-side(hexes[j]));
  const lanes = new Map();
  for (const i of front) {
    const line = side(hexes[i]);
    if (!lanes.has(line)) lanes.set(line,[]);
    lanes.get(line).push(i);
  }
  const pairs = [];
  for (const to of front) {
    const {q,r} = hexes[to];
    const from = indexAt(q-a,r-b);
    if (from !== -1) pairs.push([to,from]);
  }
  return {front,lines:[...lanes.values()],pairs};
});

export function nearestDirection(dx,dy) {
  return (Math.round(Math.atan2(dy,dx)*3/Math.PI)+6)%6;
}

function slide(board,axis,frames) {
  const shifts = [];
  for (const line of axis.lines) {
    let n = 0;
    for (const from of line) {
      if (!board[from]) continue;
      const to = line[n++];
      if (to === from) continue;
      shifts.push({from,to});
      board[to] = board[from];
      board[from] = 0;
    }
  }
  if (shifts.length) frames.push({shifts,board:board.slice()});
}

function connected(board,to,claimed,matches) {
  const region = new Set([to]);
  for (const i of region) {
    for (const j of neighbors[i]) {
      if (board[j] && !claimed.has(j) && matches(board[j])) region.add(j);
    }
  }
  return [...region];
}

// Only equal tiles aligned with the swipe can start a merge. Use the original
// pair's value throughout the flood fill. Front pairs claim overlaps first.
function collapse(board,axis,frames,mode) {
  const groups = [];
  const claimed = new Set();
  for (const [to,behind] of axis.pairs) {
    const value = board[to];
    if (!value || board[behind]!==value || claimed.has(to) || claimed.has(behind)) continue;
    const region = connected(board,to,claimed,mode==='multiply' ? n=>n===value : n=>n%value===0);
    region.forEach(i=>claimed.add(i));
    const result = mode==='multiply' ? exact(BigInt(value)**BigInt(region.length)) : region.reduce((sum,i)=>sum+board[i],0);
    groups.push({to,from:region.slice(1),value:result});
  }
  if (!groups.length) return false;
  for (const {to,from,value} of groups) {
    from.forEach(i => { board[i] = 0; });
    board[to] = value;
  }
  frames.push({groups,board:board.slice()});
  return true;
}

export function settle(board,dir,frames,mode='add') {
  const axis = axes[dir];
  do {
    slide(board,axis,frames);
  } while (collapse(board,axis,frames,mode));
}

// Replaying a move after Undo must reproduce the same new tile.
function random(state) {
  state.seed = (Math.imul(state.seed,1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
export function opening(seed,mode='add') {
  const board = hexes.map(() => 0);
  for (const [q,r,n] of [[0,-2,3],[1,-1,2],[-2,0,2],[0,0,2],[0,1,3],[-2,2,2]]) {
    board[indexAt(q,r)] = n;
  }
  return {board,seed,mode,score:0,turn:0,won:false};
}

// A full board can still move if any direction has a matching pair.
export function gameOver(board) {
  return !board.includes(0) && !board.some((n,i) => neighbors[i].some(j => board[j]===n));
}

export function swipe(state,dir) {
  const board = state.board.slice();
  const frames = [];
  settle(board,dir,frames,state.mode);
  if (!frames.length) return null;
  const next = {...state,board,turn:state.turn+1};
  const free = axes[dir].front.filter(i => !board[i]);
  const spawn = free[Math.floor(random(next)*free.length)];
  const roll=random(next);
  board[spawn] = roll<(state.mode==='multiply'?0.8:0.5) ? 2 : 3;
  frames.push({spawn,board:board.slice()});
  // A new tile waits for the next swipe, even if it lands beside a match.
  for (const {groups} of frames) {
    if (groups) for (const {value} of groups) {
      next.score = exact(BigInt(next.score)+BigInt(value));
      if (value >= goals[state.mode]) next.won = true;
    }
  }
  return {next,frames};
}
