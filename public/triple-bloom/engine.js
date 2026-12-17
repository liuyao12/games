// Axial coordinates. Directions start at east and proceed clockwise.
export const directions = [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const radius = 2;
export const goal = 2187;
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
  const adjacent = neighbors.map(ns => front.filter(i => ns.includes(i)));
  return {front,lines:[...lanes.values()],adjacent};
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

// Find disjoint connected triples from the front. Breadth first prefers
// direct neighbors, then reaches one step farther for lines and elbows.
function collapse(board,axis,frames) {
  const groups = [];
  const claimed = new Set();
  for (const to of axis.front) {
    const value = board[to];
    if (!value || claimed.has(to)) continue;
    const path = [to];
    for (const i of path) {
      for (const j of axis.adjacent[i]) {
        if (board[j] !== value || claimed.has(j) || path.includes(j)) continue;
        path.push(j);
        if (path.length === 3) break;
      }
      if (path.length === 3) break;
    }
    if (path.length !== 3) continue;
    path.forEach(i => claimed.add(i));
    groups.push({to,from:path.slice(1),value:value*3});
  }
  if (!groups.length) return false;
  for (const {to,from,value} of groups) {
    from.forEach(i => { board[i] = 0; });
    board[to] = value;
  }
  frames.push({groups,board:board.slice()});
  return true;
}

export function settle(board,dir,frames) {
  const axis = axes[dir];
  do {
    slide(board,axis,frames);
  } while (collapse(board,axis,frames));
}

// Replaying a move after Undo must reproduce the same new tile.
function random(state) {
  state.seed = (Math.imul(state.seed,1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
export function opening(seed) {
  const board = hexes.map(() => 0);
  for (const [q,r,n] of [[0,-2,3],[1,-1,9],[-2,0,9],[0,0,3],[0,1,27],[-2,2,3]]) {
    board[indexAt(q,r)] = n;
  }
  return {board,seed,score:0,turn:0,won:false};
}

export function swipe(state,dir) {
  const board = state.board.slice();
  const frames = [];
  settle(board,dir,frames);
  if (!frames.length) return null;
  const next = {...state,board,turn:state.turn+1};
  const free = axes[dir].front.filter(i => !board[i]);
  const spawn = free[Math.floor(random(next)*free.length)];
  const roll = random(next);
  if (roll < 0.46) board[spawn] = 3;
  else if (roll < 0.77) board[spawn] = 9;
  else board[spawn] = roll >= 0.94 && Math.max(...board) >= 243 ? 81 : 27;
  frames.push({spawn,board:board.slice()});
  // A spawn may complete a triple, but does not itself trigger a second slide.
  if (collapse(board,axes[dir],frames)) settle(board,dir,frames);
  for (const {groups} of frames) {
    if (groups) for (const {value} of groups) {
      next.score += value;
      if (value >= goal) next.won = true;
    }
  }
  return {next,frames};
}
