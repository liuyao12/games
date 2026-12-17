import test from 'node:test';
import assert from 'node:assert/strict';
import { hexes, directions, nearestDirection, opening, settle, swipe, goal } from '../public/triple-bloom/engine.js';

const layout = tiles => {
  const board = hexes.map(() => 0);
  for (const [q,r,n] of tiles) board[hexes.findIndex(p=>p.q===q && p.r===r)] = n;
  return board;
};
const mass = a => a.reduce((s,n)=>s+n,0);

test('one gesture slides all five lanes to the rim, in each of six directions',()=>{
  for (const [dir,[a,b]] of directions.entries()) {
    const turn = ([q,r,n]) => [a*q-b*r,b*q+(a+b)*r,n];
    const board = layout([[0,-2,3],[0,-1,9],[0,0,27],[-1,1,81],[-1,2,243]].map(turn));
    const expected = layout([[2,-2,3],[2,-1,9],[2,0,27],[1,1,81],[0,2,243]].map(turn));
    assert.equal(nearestDirection(a+b/2,Math.sqrt(3)*b/2),dir);
    settle(board,dir,[]);
    assert.deepEqual(board,expected);
    assert.equal(swipe({...opening(1),board},dir),null);
  }
});

test('lines, bends and triangles of three merge toward the leading edge',()=>{
  for (const tiles of [
    [[0,0,3],[1,0,3],[2,0,3]],
    [[2,-1,3],[2,0,3],[1,1,3]],
    [[1,0,3],[2,0,3],[1,1,3]]
  ]) {
    const board=layout(tiles);
    settle(board,0,[]);
    assert.deepEqual(board,layout([[2,0,9]]));
  }
  const pair = layout([[1,0,3],[2,0,3]]);
  settle(pair,0,[]);
  assert.equal(pair.filter(Boolean).length,2);
});

test('overlapping triples consume only three tiles and chain reactions preserve the sum',()=>{
  const board=layout([[-1,0,3],[0,0,3],[1,0,3],[2,0,3]]);
  settle(board,0,[]);
  assert.deepEqual(board,layout([[1,0,3],[2,0,9]]));
  const chain=layout([[-2,0,9],[-1,0,9],[0,0,3],[1,0,3],[2,0,3]]);
  const frames=[];
  settle(chain,0,frames);
  assert.equal(frames.filter(f=>f.groups).length,2);
  assert.deepEqual(chain,layout([[2,0,27]]));
});

test('a winning move awards points, spawns once and replays identically',()=>{
  const state={...opening(1),board:layout([[0,0,729],[1,0,729],[2,0,729]])};
  const result=swipe(state,0);
  assert.deepEqual(swipe(state,0),result);
  assert.equal(result.next.score,goal);
  assert.equal(result.next.won,true);
  assert.equal(result.frames.filter(f=>f.spawn!==undefined).length,1);
});

test('every turn ends with no touching triple, including after a spawn',()=>{
  let state=opening(5432);
  for (let i=0;i<1500;i++) {
    const dir=(i*7+Math.floor(i/13))%6;
    const result=swipe(state,dir);
    if (!result) {
      if (!state.board.includes(0)) state=opening(i);
      continue;
    }
    const spawn=result.frames.find(f=>f.spawn!==undefined);
    const tile=spawn.board[spawn.spawn];
    assert.ok([3,9,27,81].includes(tile));
    assert.equal(mass(result.next.board),mass(state.board)+tile);
    state=result.next;
    for (const [j,at] of hexes.entries()) {
      if (!state.board[j]) continue;
      const same = hexes.filter((p,k) =>
        state.board[j]===state.board[k] && j!==k && Math.hypot(at.x-p.x,at.y-p.y)<1.01);
      assert.ok(same.length<2);
    }
  }
});
