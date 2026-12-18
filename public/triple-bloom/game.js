import {hexes, directions, nearestDirection, opening, swipe, goals, gameOver} from './engine.js';

const $ = id => document.getElementById(id);
const colors = ['#ffeab3','#ffc34b','#ff8864','#90dfa9','#86d4e9','#c8abfc','#ff94bd','#f3fa80'];
const inks = ['#67432a','#64401b','#67261e','#12483a','#193e53','#46246a','#6c1a44','#464417'];
const milestones = {add:[2,3,6,10,24,50,goals.add],multiply:[2,3,9,64,256,4096,goals.multiply]};
const par=45;
const tones = new Map([[2,3],[3,1],[4,5],[8,7],[9,6],[16,0],[27,4],[32,2],[64,5],[81,3],[256,2],[4096,4],[goals.multiply,7]]);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = ['right','down right','down left','left','up left','up right'];
const coord = i => [hexes[i].x*100,hexes[i].y*100];
const position = i => 'translate('+coord(i).join(' ')+')';
const total = n => BigInt(n).toLocaleString('en-US');
const short = new Intl.NumberFormat('en-US',{notation:'compact',maximumSignificantDigits:3});
function compact(n){
  const digits=String(n);
  if(digits.length>15)return digits[0]+'.'+digits[1]+'e'+(digits.length-1);
  return short.format(n);
}
const points = n => n>=100000 ? compact(n) : total(n);
const biggest = () => state.board.reduce((a,b)=>BigInt(a)>BigInt(b)?a:b);

function garden(){
  const {width:w,height:h} = $('garden').getBoundingClientRect();
  let seed = 9931;
  const rand = () => (seed = seed*16807%2147483647)/2147483647;
  let html = `<svg width="100%" height="100%">`;
  for(let i=0;i<w*h/6000;i++){
    const x=rand()*w, y=rand()*h;
    html+=i%7 ? `<circle cx="${x}" cy="${y}" r="${rand()*1.6+.4}" fill="#fff4a2" opacity="${rand()*.42+.05}"/>`
      : `<use href="#star" transform="translate(${x} ${y}) scale(${.27+rand()*.48})" fill="#ffe4a1" opacity=".66"/>`;
  }
  for(const side of [0,1]){
    const unit = Math.min(w/1050,h/750,1.55);
    html+=`<g transform="translate(${w*side} ${h}) scale(${(side?-1:1)*unit*.76} ${unit})">`;
    for(let layer=0;layer<3;layer++){
      html+=`<g opacity="${.33+layer*.24}">`;
      for(let j=0;j<23;j++){
        const t=rand(),x=t*t*365,y=35-(1-t)*(2-layer)*40;
        html+=`<use href="#sprig" transform="translate(${x} ${y}) rotate(${rand()*90-65}) scale(${(1.2-t*.64)*(rand()*1.9+1)})"/>`;
      }
      html+='</g>';
    }
    for(let j=0;j<11;j++){
      const t=rand();
      html+=`<use href="#blossom" fill="${['#f28666','#f7c150','#fee2b5'][j%3]}" transform="translate(${t*280} ${-12-rand()*108*(1-t)}) scale(${rand()*.62+.32}) rotate(${t*274})"/>`;
    }
    html+='</g>';
    html+=`<g transform="translate(${w*side} 0) scale(${side?-unit:unit} ${unit})" opacity=".72">`;
    for(let j=0;j<16;j++){
      const t=rand();
      html+=`<use href="#sprig" transform="translate(${t*t*310} -12) rotate(${rand()*85+99}) scale(${(1.2-t*.85)*(rand()*2.1+.7)})"/>`;
    }
    html+='</g>';
  }
  $('garden').innerHTML=html+'</svg>';
}

function tile(value,small=false,pairs=[]){
  const adding=state.mode==='add';
  const tone=adding ? (value%6===0 ? 2 : value%2===0 ? 3 : value%3===0 ? 1 : 5) :
    tones.get(value) ?? Number(BigInt(value)%7n);
  const hint=pairs.filter(n=>n<value && value%n===0).join(', ');
  const label=value>=1000000 ? compact(value) : String(value);
  const digits=label.length;
  const size=(small?[0,56,53,42,34]:[0,46,43,36,30])[digits] || 129/digits;
  return `<use href="#hex" y="3" fill="${inks[tone]}"/>
    <use href="#hex" y="-2" fill="${colors[tone]}"/>
    <use href="#hex" y="-2" fill="url(#light)" stroke="#fffeed" stroke-opacity=".5" stroke-width="1.5"/>
    ${small?'':`<g fill="${inks[tone]}" opacity=".39">
      <use href="#star" transform="translate(0 -36) scale(.54)"/>
      ${hint?'':'<path d="M-13 30Q-5 28 0 36Q-9 37-13 30M13 30Q5 28 0 36Q9 37 13 30"/>'}
    </g>`}
    ${hint?`<text y="35" font-size="${Math.min(15,92/hint.length)}" text-anchor="middle" fill="${inks[tone]}">${hint}</text>`:''}
    <text x="0" y="${size*.345-2}" font-size="${size}" fill="${inks[tone]}" text-anchor="middle">${label}</text>`;
}

$('beds').innerHTML=hexes.map((_,i)=>`<use href="#hex" transform="${position(i)} scale(1.16)" fill="#062c2c"/>`).join('')+
  hexes.map((_,i)=>`<use href="#slot" transform="${position(i)}"/>`).join('');
$('arrows').innerHTML=directions.map((_,d)=>`<g class="direction" data-dir="${d}" transform="rotate(${d*60}) translate(290 0)" role="button" aria-label="Slide ${names[d]}" tabindex="0">
  <circle r="24"/><path d="M-10 0H10M1-9 10 0 1 9" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</g>`).join('');
const arrows = Array.from($('arrows').children);
const key='pocket-arcade-triple-bloom-v1';
const fresh=mode=>opening(crypto.getRandomValues(new Uint32Array(1))[0],mode);
let state=fresh(),history=[],best={add:0,multiply:0},sound=false,pendingWin=false;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved && saved.state.board.length===hexes.length){
    sound=saved.sound;
    if(saved.state.mode) {
      ({state,history,best,pendingWin}=saved);
    } else {
      best.add=saved.best;
      if(saved.state.turn>0){
        // Existing games used addition. Preserve their boards and undo history.
        const upgrade=s=>({...s,mode:'add',won:Math.max(...s.board)>=goals.add});
        state=upgrade(saved.state);
        history=saved.history.map(upgrade);
      }
    }
  }
} catch { /* Play without storage in private browsing. */ }
function save(){
  try {localStorage.setItem(key,JSON.stringify({state,history,best,sound,pendingWin}))} catch { /* Storage is optional. */ }
}
function draw(board){
  const pairs=state.mode==='add' ? [...new Set(board)]
    .filter(n=>n && board.indexOf(n)!==board.lastIndexOf(n)).sort((a,b)=>a-b) : [];
  $('pieces').innerHTML=board.map((value,i)=>value?
    `<g transform="${position(i)}" aria-label="${value}"><g class="tile" id="t${i}">${tile(value,false,pairs)}</g></g>`:'').join('');
}
function status(){
  $('undo').disabled=history.length===0;
  $('score').textContent=points(state.score);
  $('best').textContent=points(best[state.mode]);
  $('score').title=total(state.score);
  $('best').title=total(best[state.mode]);
  const highest=biggest(), goal=goals[state.mode];
  $('rule').textContent=state.mode==='multiply' ? 'When two equal tiles collide, multiply the whole matching group.' : 'When two equal tiles collide, connected multiples join the sum.';
  $('ladder').innerHTML=milestones[state.mode].map(value=>
    `<svg viewBox="-52 -57 104 116" class="tile" role="img" aria-label="${value}" opacity="${value<=highest?1:.62}">${tile(value,true)}</svg>`
  ).join('<i></i>');
  const aim=state.mode==='add' ? (state.turn<par ? 'Reach '+goal+' in '+par+' swipes' : 'Reach '+goal) : 'Aim for '+total(goal)+' or more';
  const progress=state.mode==='add' ? ' · Swipes '+total(state.turn) : '';
  $('target').textContent=(highest>=goal ? 'Biggest tile · '+total(highest) : aim)+progress;
  $('sound').setAttribute('aria-pressed',String(sound));
  $('sound').innerHTML=`<svg class="icon"><use href="#${sound?'on':'off'}"/></svg>`;
}
let audio;
function tone(note){
  if(!sound) return;
  try{
    audio??=new (window.AudioContext || window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume();
    const t=audio.currentTime, osc=audio.createOscillator(), volume=audio.createGain();
    osc.frequency.value=note;
    volume.gain.setValueAtTime(0,t);
    volume.gain.linearRampToValueAtTime(.078,t+.016);
    volume.gain.exponentialRampToValueAtTime(.0001,t+.32);
    osc.connect(volume);volume.connect(audio.destination);
    osc.start(t);osc.stop(t+.32);
  }catch{ /* Silent play is always available. */ }
}

function animate(el,frames,ms){
  if(!el || reduced.matches || !el.animate)return Promise.resolve();
  return el.animate(frames,{duration:ms,easing:'cubic-bezier(.25,.42,.32,1)',fill:'both'}).finished.catch(()=>{});
}
function travel(from,to,merge){
  const [x,y]=coord(from),[u,v]=coord(to);
  return animate($('t'+from),[
    {transform:'translate(0,0) scale(1)',opacity:1,offset:merge ? .20 : 0},
    {transform:`translate(${u-x}px,${v-y}px) scale(${merge ? .6 : 1})`,opacity:merge ? .12 : 1}
  ],merge ? 210 : 230);
}
function pop(i){
  return animate($('t'+i),[{transform:'scale(.74)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],160);
}

async function playFrames(frames){
  let chain=0;
  for(const {shifts,groups,spawn,board} of frames){
    if(shifts)await Promise.all(shifts.map(({from,to})=>travel(from,to,false)));
    if(groups){
      await Promise.all(groups.flatMap(({from,to})=>from.map(i=>travel(i,to,true))));
      tone([392,493.88,587.33,784,987.77][Math.min(chain++,4)]);
    }
    draw(board);
    if(groups)await Promise.all(groups.map(({to})=>pop(to)));
    if(spawn!==undefined)await pop(spawn);
  }
}

let busy=false,queued=null,pointer=null;
function select(dir){
  arrows.forEach((el,i)=>el.classList.toggle('selected',i===dir));
}
function cancel(){
  pointer=null;
  select(null);
}
async function move(dir){
  if($('modal').open)return;
  if(busy){queued=dir;return;}
  const result=swipe(state,dir);
  if(!result){
    const angle=Math.PI*dir/3;
    await animate($('board'),[{transform:'translate(0,0)'},{transform:`translate(${6*Math.cos(angle)}px,${6*Math.sin(angle)}px)`},{transform:'translate(0,0)'}],160);
    return;
  }
  busy=true;
  tone(245);
  const gained=BigInt(result.next.score)-BigInt(state.score);
  history.push(state);
  if(history.length>100)history.shift();
  pendingWin=!state.won && result.next.won;
  state=result.next;
  if(BigInt(state.score)>BigInt(best[state.mode]))best[state.mode]=state.score;
  save();
  await playFrames(result.frames);
  status();
  if(gained && !reduced.matches){
    const label=$('gain');
    label.textContent='+'+points(gained);
    label.getAnimations().forEach(a=>a.cancel());
    animate(label,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-18px)'}],800);
  }
  $('announcement').textContent=`Turn ${state.turn}. Score ${state.score}. Highest tile ${biggest()}.`;
  busy=false;
  checkEnd();
  const next=queued;
  queued=null;
  if(next!==null)move(next);
}

function restore(){
  cancel();
  queued=null;
  pendingWin=false;
  $('gain').textContent='';
  draw(state.board);
  status();
  save();
}
function undo(){
  if(busy || !history.length)return;
  state=history.pop();
  restore();
}
function restart(mode=state.mode){
  state=fresh(mode);history=[];
  restore();
}
function modal(title,copy,buttons,preventCancel=false){
  cancel();
  queued=null;
  const dialog=$('modal');
  $('title').textContent=title;
  $('copy').innerHTML=copy;
  $('actions').replaceChildren();
  for(const [text,action] of buttons){
    const button=document.createElement('button');
    button.textContent=text;
    button.onclick=()=>{dialog.close();action?.()};
    $('actions').append(button);
  }
  dialog.oncancel=preventCancel?event=>event.preventDefault():null;
  dialog.showModal();
}
function checkEnd(){
  if(pendingWin){
    modal('In full bloom!',`<p>Your biggest tile is ${total(biggest())} after ${state.turn} swipes. How high can you go?</p>`,
      [['Keep growing',()=>{pendingWin=false;save();checkEnd()}],['New game',restart]],true);
  } else if(gameOver(state.board)){
    modal('Garden full',`<p>You scored ${total(state.score)}. Your biggest tile was ${total(biggest())}.</p>`,
      [['Undo',undo],['New game',restart]],true);
  }
}

$('undo').onclick=undo;
$('new').onclick=()=>{
  if(busy)return;
  modal('New game','<p>Collide equal tiles. Add includes connected multiples. Multiply uses only equal tiles. Both games start with twos and threes and keep separate best scores.</p>',
    [['Add',()=>restart('add')],['Multiply',()=>restart('multiply')],['Keep playing']]);
};
$('sound').onclick=()=>{sound=!sound;tone(523);save();status()};
$('help').onclick=()=>{
  if(busy)return;
  const multiply=state.mode==='multiply';
  modal('How to play',`<ol>
    <li>Swipe in any of six directions. Every tile slides until it meets another tile or the edge.</li>
    ${multiply ? `<li>Swipe one tile into another with the same number. Multiply all matching tiles connected to that pair by shared edges.</li>
    <li>Four connected threes make <b>81</b>, even around a corner.</li>` :
    `<li>Swipe one tile into an equal tile. Add both tiles and every multiple of their original number connected by shared edges.</li>
    <li>Two 3s can pull in a 6 and a 9 to make <b>21</b>. A 3 and a 6 alone stay separate. Small numbers show which smaller pairs on the board could pull a tile in.</li>`}
    <li>Tiles slide again and can start a chain reaction. Then a new 2 or 3 appears. Grow a tile worth <b>${total(goals[state.mode])} or more</b> to win.${multiply?'':' Try for '+par+' swipes or fewer. You can take as many as you need.'}</li>
  </ol><p>You can also tap the six arrows or use the keys <b>Q W</b>, <b>A D</b> and <b>Z X</b>.</p>`,[['Got it']]);
};

const play=$('play');
play.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || pointer)return;
  const arrow=e.target.closest('[data-dir]');
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dir:arrow?Number(arrow.dataset.dir):null,swiping:false};
  play.setPointerCapture(e.pointerId);
  select(pointer.dir);
});
function track(e){
  if(!pointer || pointer.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y;
  if(Math.hypot(dx,dy)>Math.min(22,innerWidth*.043)){
    pointer.swiping=true;
    pointer.dir=nearestDirection(dx,dy);
  }else if(pointer.swiping)pointer.dir=null;
  select(pointer.dir);
}
play.addEventListener('pointermove',track);
play.addEventListener('pointerup',e=>{
  if(!pointer || pointer.id!==e.pointerId)return;
  track(e);
  const dir=pointer.dir;
  cancel();
  if(dir!==null)move(dir);
});
for(const type of ['pointercancel','lostpointercapture']){
  play.addEventListener(type,e=>{if(pointer?.id===e.pointerId)cancel()});
}
window.addEventListener('blur',cancel);
window.addEventListener('resize',()=>{cancel();garden()});
document.addEventListener('keydown',e=>{
  if($('modal').open || e.metaKey || e.ctrlKey || e.altKey || e.repeat)return;
  if(e.key==='Escape'){cancel();return}
  const keys={d:0,x:1,z:2,a:3,q:4,w:5,arrowright:0,arrowleft:3};
  let dir=keys[e.key.toLowerCase()];
  if((e.key==='Enter' || e.key===' ') && e.target.hasAttribute('data-dir'))dir=Number(e.target.dataset.dir);
  if(dir!==undefined){e.preventDefault();move(dir)}
});
garden();
draw(state.board);
status();
checkEnd();
