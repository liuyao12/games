import {hexes, directions, nearestDirection, opening, swipe, goal} from './engine.js';

const $ = id => document.getElementById(id);
const colors = ['#ffeab3','#ffc34b','#ff8864','#90dfa9','#86d4e9','#c8abfc','#ff94bd'];
const inks = ['#67432a','#64401b','#67261e','#12483a','#193e53','#46246a','#6c1a44'];
const values = colors.map((_,i) => 3**(i+1));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = ['right','down right','down left','left','up left','up right'];
const coord = i => [hexes[i].x*100,hexes[i].y*100];
const position = i => 'translate('+coord(i).join(' ')+')';
const total = n => n.toLocaleString('en-US');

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

function tile(value,small=false){
  const k=values.indexOf(value), tone=k<0?6:k;
  const digits=String(value).length;
  const size=(small?[0,56,53,42,34]:[0,46,43,36,30])[digits] || 100/digits;
  return `<use href="#hex" y="3" fill="${inks[tone]}"/>
    <use href="#hex" y="-2" fill="${colors[tone]}"/>
    <use href="#hex" y="-2" fill="url(#light)" stroke="#fffeed" stroke-opacity=".5" stroke-width="1.5"/>
    ${small?'':`<g fill="${inks[tone]}" opacity=".39">
      <use href="#star" transform="translate(0 -36) scale(.54)"/>
      <path d="M-13 30Q-5 28 0 36Q-9 37-13 30M13 30Q5 28 0 36Q9 37 13 30"/>
    </g>`}
    <text x="0" y="${size*.345-2}" font-size="${size}" fill="${inks[tone]}" text-anchor="middle">${value}</text>`;
}

$('beds').innerHTML=hexes.map((_,i)=>`<use href="#hex" transform="${position(i)} scale(1.16)" fill="#062c2c"/>`).join('')+
  hexes.map((_,i)=>`<use href="#slot" transform="${position(i)}"/>`).join('');
$('arrows').innerHTML=directions.map((_,d)=>`<g class="direction" data-dir="${d}" transform="rotate(${d*60}) translate(290 0)" role="button" aria-label="Slide ${names[d]}" tabindex="0">
  <circle r="24"/><path d="M-10 0H10M1-9 10 0 1 9" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</g>`).join('');
const arrows = Array.from($('arrows').children);
const key='pocket-arcade-triple-bloom-v1';
const fresh=()=>opening(crypto.getRandomValues(new Uint32Array(1))[0]);
let state=fresh(),history=[],best=0,sound=false,pendingWin=false;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved && saved.state.board.length===hexes.length){
    ({state,history,best,sound,pendingWin}=saved);
  }
} catch { /* Play without storage in private browsing. */ }
function save(){
  try {localStorage.setItem(key,JSON.stringify({state,history,best,sound,pendingWin}))} catch { /* Storage is optional. */ }
}
function draw(board){
  $('pieces').innerHTML=board.map((value,i)=>value?
    `<g transform="${position(i)}" aria-label="${value}"><g class="tile" id="t${i}">${tile(value)}</g></g>`:'').join('');
}
function status(){
  $('undo').disabled=history.length===0;
  $('score').textContent=total(state.score);
  $('best').textContent=total(best);
  const highest=Math.max(...state.board);
  $('ladder').innerHTML=values.map(value=>
    `<svg viewBox="-52 -57 104 116" class="tile" role="img" aria-label="${value}" opacity="${value<=highest?1:.62}">${tile(value,true)}</svg>`
  ).join('<i></i>');
  $('target').textContent=state.won?'Goal reached · Keep growing':'Grow a '+total(goal)+' tile';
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
  return el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.76,.34,1)',fill:'both'}).finished.catch(()=>{});
}
function travel(from,to,merge){
  const [x,y]=coord(from),[u,v]=coord(to);
  return animate($('t'+from),[
    {transform:'translate(0,0) scale(1)',opacity:1},
    {transform:`translate(${u-x}px,${v-y}px) scale(${merge ? .6 : 1})`,opacity:merge ? .12 : 1}
  ],merge?135:145);
}
function pop(i){
  return animate($('t'+i),[{transform:'scale(.74)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],130);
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
  const gained=result.next.score-state.score;
  history.push(state);
  if(history.length>100)history.shift();
  pendingWin=!state.won && result.next.won;
  state=result.next;
  best=Math.max(state.score,best);
  save();
  await playFrames(result.frames);
  status();
  if(gained && !reduced.matches){
    const label=$('gain');
    label.textContent='+'+total(gained);
    label.getAnimations().forEach(a=>a.cancel());
    animate(label,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-18px)'}],800);
  }
  $('announcement').textContent=`Turn ${state.turn}. Score ${state.score}. Highest tile ${Math.max(...state.board)}.`;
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
function restart(){
  state=fresh();history=[];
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
    modal('In full bloom!',`<p>You grew a ${total(goal)} in ${state.turn} swipes. How high can you go?</p>`,
      [['Keep growing',()=>{pendingWin=false;save();checkEnd()}],['New game',restart]],true);
  } else if(!state.board.includes(0)){
    modal('Garden full',`<p>You scored ${total(state.score)}. Your biggest tile was ${total(Math.max(...state.board))}.</p>`,
      [['Undo',undo],['New game',restart]],true);
  }
}

$('undo').onclick=undo;
$('new').onclick=()=>{
  if(busy)return;
  modal('Start over?','<p>Clear this board and start a fresh game? Your best score will stay.</p>',
    [['New game',restart],['Keep playing']]);
};
$('sound').onclick=()=>{sound=!sound;tone(523);save();status()};
$('help').onclick=()=>{
  if(busy)return;
  modal('How to play',`<ol>
    <li>Swipe in any of six directions. Every tile slides until it meets another tile or the edge.</li>
    <li>Three equal tiles joined by edges merge into their sum. Lines, bends and triangles all count.</li>
    <li>The tiles closest to the swipe edge merge first. The sum stays at the front. Tiles slide again and can start a chain reaction.</li>
    <li>Each move adds one tile. Grow a <b>2,187</b> before the garden fills up.</li>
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
