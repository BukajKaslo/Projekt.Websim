/* ...existing code... */
const startBtn = document.getElementById('startBtn');
const retryBtn = document.getElementById('retryBtn');
const resetBtn = document.getElementById('resetBtn');
const target = document.getElementById('target');
const lastResult = document.getElementById('lastResult');
const avgResult = document.getElementById('avgResult');
const historyList = document.getElementById('historyList');
const instructions = document.getElementById('instructions');

let state = 'idle'; // idle, waiting, ready, clicked
let startTime = 0;
let timeoutId = null;
let results = [];

function randDelay(){
  // random 800ms - 3000ms
  return 800 + Math.floor(Math.random() * 2200);
}

function setState(newState){
  state = newState;
  // update UI affordances
  if(state === 'idle'){
    startBtn.disabled = false;
    retryBtn.disabled = true;
    target.classList.remove('flashing','false');
    target.setAttribute('aria-pressed','false');
    instructions.textContent = 'When the box shows a funny picture, click anywhere on the box as fast as you can. Don\'t click before it appears or it will count as a false start.';
  } else if(state === 'waiting'){
    startBtn.disabled = true;
    retryBtn.disabled = true;
    target.classList.remove('flashing','false');
    instructions.textContent = 'Wait for the picture...';
  } else if(state === 'ready'){
    retryBtn.disabled = true;
    target.classList.add('flashing');
    instructions.textContent = 'A funny picture appeared! Click now!';
  } else if(state === 'clicked'){
    retryBtn.disabled = false;
    target.classList.remove('flashing');
    target.setAttribute('aria-pressed','true');
  }
}

function startRound(){
  clearTimeout(timeoutId);
  setState('waiting');
  // small random delay then flash
  timeoutId = setTimeout(() => {
    startTime = performance.now();
    setState('ready');
  }, randDelay());
}

function falseStart(){
  // clicked too early
  clearTimeout(timeoutId);
  setState('clicked');
  target.classList.add('false');
  instructions.textContent = 'False start — clicked before flash. Retry!';
  recordResult(null, true);
}

function recordResult(ms, isFalse=false){
  const timeLabel = isFalse ? 'False start' : (ms !== null ? `${ms.toFixed(0)} ms` : '—');
  if(!isFalse && ms !== null){
    results.unshift(ms);
  } else if(isFalse){
    results.unshift(null);
  }
  // cap history to 20
  results = results.slice(0,20);
  renderResults();
}

function renderResults(){
  // last result
  const last = results[0];
  lastResult.textContent = last === null || last === undefined ? '—' : `${last.toFixed(0)} ms`;
  // avg of last 5 valid
  const valid = results.filter(r => typeof r === 'number').slice(0,5);
  avgResult.textContent = valid.length ? `${(valid.reduce((a,b)=>a+b,0)/valid.length).toFixed(0)} ms` : '—';

  // history
  historyList.innerHTML = '';
  results.forEach((r, idx)=>{
    const li = document.createElement('li');
    li.textContent = (typeof r === 'number') ? `${r.toFixed(0)} ms` : 'False start';
    historyList.appendChild(li);
  });

  // persist
  try{ localStorage.setItem('reaction_results_v1', JSON.stringify(results)); }catch(e){}
}

function loadHistory(){
  try{
    const raw = localStorage.getItem('reaction_results_v1');
    if(raw){
      results = JSON.parse(raw);
      if(!Array.isArray(results)) results = [];
    }
  }catch(e){ results = []; }
  renderResults();
}

function onTargetClick(){
  if(state === 'waiting'){
    falseStart();
  } else if(state === 'ready'){
    const elapsed = performance.now() - startTime;
    recordResult(elapsed, false);
    setState('clicked');
    instructions.textContent = `Nice — ${elapsed.toFixed(0)} ms. Click Retry or Start to try again.`;
  } else if(state === 'idle'){
    // no-op or start a new round
  } else if(state === 'clicked'){
    // allow clicking to do nothing
  }
}

startBtn.addEventListener('click', ()=>{
  startRound();
});

retryBtn.addEventListener('click', ()=>{
  // allow quick retry
  startRound();
});

resetBtn.addEventListener('click', ()=>{
  results = [];
  try{ localStorage.removeItem('reaction_results_v1'); }catch(e){}
  renderResults();
});

target.addEventListener('click', onTargetClick);

// support keyboard activation for accessibility
target.addEventListener('keydown', (e)=>{
  if(e.key === ' ' || e.key === 'Enter'){
    e.preventDefault();
    onTargetClick();
  }
});

// clean up if user navigates away
window.addEventListener('blur', ()=>{
  clearTimeout(timeoutId);
  if(state === 'waiting') setState('idle');
});

loadHistory();
setState('idle');
/* ...existing code... */