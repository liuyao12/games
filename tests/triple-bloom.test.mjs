import test from 'node:test';
import assert from 'node:assert/strict';
import { hexes, directions, nearestDirection, opening, settle, swipe, gameOver } from '../public/triple-bloom/engine.js';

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

test('addition games use twos and threes and demonstrate a group merge on the first right swipe',()=>{
  const start=opening(1);
  assert.deepEqual(new Set(start.board),new Set([0,2,3]));
  const first=swipe(start,0).frames.find(f=>f.groups);
  assert.equal(first.groups[0].value,6);
});

test('unequal tiles never trigger a merge, even when one divides the other',()=>{
  for (const [a,b] of [[3,6],[6,3],[6,9],[2,3]]) {
    const board=layout([[1,0,a],[2,0,b]]);
    assert.equal(swipe({...opening(1),board},0),null);
  }
});

test('two twos leave larger neighboring multiples in place',()=>{
  const board=layout([[1,0,2],[2,0,2],[2,-1,6],[2,-2,8],[1,1,48],[0,2,12]]);
  settle(board,0,[]);
  assert.deepEqual(board,layout([[2,0,4],[2,-1,6],[2,-2,8],[1,1,48],[0,2,12]]));
});

test('a larger tile breaks the connection between matching tiles',()=>{
  const board=layout([[1,0,6],[2,0,6],[2,-1,12],[2,-2,6],[1,1,3]]);
  settle(board,0,[]);
  assert.deepEqual(board,layout([[2,0,12],[2,-1,12],[2,-2,6],[1,1,3]]));
});

test('multiplication still collects equal neighbors only',()=>{
  const board=layout([[1,0,3],[2,0,3],[2,-1,6]]);
  settle(board,0,[],'multiply');
  assert.deepEqual(board,layout([[2,0,9],[2,-1,6]]));
});

test('multiplication starts with twos and threes and includes side branches in the product',()=>{
  const start=opening(1,'multiply');
  assert.deepEqual(new Set(start.board),new Set([0,2,3]));
  assert.equal(swipe(start,0).next.score,8);
  const board=layout([[1,0,3],[2,0,3],[2,-1,3],[2,-2,3],[0,2,3]]);
  const {next,frames}=swipe({...start,board},0);
  assert.equal(next.score,81);
  assert.deepEqual(frames[0].board,layout([[2,0,81],[0,2,3]]));
  assert.ok([2,3].includes(next.board[frames.at(-1).spawn]));
});

test('large products and chained scores remain exact after saving and reloading',()=>{
  const n=3**10;
  const board=layout([[-1,0,n],[0,0,n],[1,0,n],[2,0,n]]);
  const {next}=swipe({...opening(1,'multiply'),board,score:1},0);
  const product=3n**40n;
  const saved=JSON.parse(JSON.stringify(next));
  assert.equal(saved.score,String(product+1n));
  assert.ok(saved.board.includes(String(product)));
  assert.equal(gameOver(saved.board),false);
  const tile=String(product);
  saved.board=layout([[1,0,tile],[2,0,tile]]);
  const replay=swipe(saved,0).next;
  assert.equal(replay.score,String(product**2n+product+1n));
});

test('only a collision along the swipe triggers a merge, in all six directions',()=>{
  for (const [dir,[a,b]] of directions.entries()) {
    const turn = ([q,r,n]) => [a*q-b*r,b*q+(a+b)*r,n];
    const pair=layout([[0,0,10],[2,0,10],[2,-1,30]].map(turn));
    settle(pair,dir,[]);
    assert.deepEqual(pair,layout([[2,0,20],[2,-1,30]].map(turn)));
    const sideways=layout([[0,-1,3],[0,0,3]].map(turn));
    settle(sideways,dir,[]);
    assert.deepEqual(sideways,layout([[2,-1,3],[2,0,3]].map(turn)));
    assert.equal(swipe({...opening(1),board:sideways},dir),null);
  }
});

test('a collision collects the entire connected region around corners, leaving isolated matches alone',()=>{
  const board=layout([[1,0,3],[2,0,3],[2,-1,3],[2,-2,3],[0,2,3]]);
  settle(board,0,[]);
  assert.deepEqual(board,layout([[2,0,12],[0,2,3]]));
});

test('overlapping pairs count each tile once and separate groups merge simultaneously',()=>{
  const board=layout([[2,-1,3],[2,0,3],[1,-1,3],[1,0,3],[-1,2,3],[0,2,3]]);
  const frames=[];
  settle(board,0,frames);
  assert.equal(frames.length,1);
  assert.equal(frames[0].groups.length,2);
  assert.deepEqual(board,layout([[2,0,12],[0,2,6]]));
});

test('a new sum can start a chain and score both waves',()=>{
  const board=layout([[-2,0,2],[-1,0,2],[0,0,2],[1,0,3],[2,0,3]]);
  const {frames,next}=swipe({...opening(1,'add'),board},0);
  assert.deepEqual(frames.filter(f=>f.groups).map(f=>f.groups.map(g=>g.value)),[[6,6],[12]]);
  assert.equal(next.score,24);
});

test('a full board needs adjacent equals to keep playing',()=>{
  const board=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67];
  assert.equal(gameOver(board),true);
  board[0]=6;
  assert.equal(gameOver(board),true);
  board[1]=6;
  assert.equal(gameOver(board),false);
  assert.ok(swipe({...opening(1),board},0));
});

test('large merges keep play open, spawn once and replay identically',()=>{
  for (const n of [60,96,1024]) {
    const state={...opening(1,'add'),turn:100,board:layout([[1,0,n],[2,0,n]])};
    const result=swipe(state,0);
    assert.deepEqual(swipe(state,0),result);
    assert.equal(result.next.score,2*n);
    assert.equal(result.next.turn,101);
    assert.equal(gameOver(result.next.board),false);
    assert.ok(swipe(result.next,3));
    assert.equal(result.frames.filter(f=>f.spawn!==undefined).length,1);
  }
});

test('each turn preserves the sum and ends with a single new two or three',()=>{
  let state=opening(5432,'add');
  for (let i=0;i<1500;i++) {
    if (gameOver(state.board)) state=opening(i,'add');
    const dir=(i*7+Math.floor(i/13))%6;
    const result=swipe(state,dir);
    if (!result) continue;
    const spawn=result.frames.at(-1);
    const tile=spawn.board[spawn.spawn];
    assert.ok([2,3].includes(tile));
    assert.equal(mass(result.next.board),mass(state.board)+tile);
    state=result.next;
  }
});
