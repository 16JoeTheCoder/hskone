// HSK1 flashcards. Requires words.js (defines WORDS) to load first.

const KEY_KNOWN = 'hsk1-known-v1';
const KEY_STATS = 'hsk1-stats-v1';
const KEY_THEME = 'hsk1-theme';

let known = loadKnown();
let stats = loadStats();
let batch = 1, queue = [], cur = null, stage = 0, armed = false;
let sess = { right: 0, wrong: 0, streak: 0 };

// ---------- storage (wrapped: may be unavailable in some browsers) ----------
function loadKnown(){ try { return new Set(JSON.parse(localStorage.getItem(KEY_KNOWN) || '[]')); } catch (e) { return new Set(); } }
function saveKnown(){ try { localStorage.setItem(KEY_KNOWN, JSON.stringify([...known])); } catch (e) {} }
function loadStats(){
  try {
    const s = JSON.parse(localStorage.getItem(KEY_STATS) || 'null');
    if (s && s.r && s.w) return { r: s.r, w: s.w, best: s.best || 0 };
  } catch (e) {}
  return { r: {}, w: {}, best: 0 };
}
function saveStats(){ try { localStorage.setItem(KEY_STATS, JSON.stringify(stats)); } catch (e) {} }

// ---------- helpers ----------
function inBatch(b){ return WORDS.filter(w => w.b === b); }
function allDone(b){ return inBatch(b).every(w => known.has(w.h)); }
function unlocked(b){ return b === 1 || allDone(1); }
function shuffle(a){
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function status(w){
  if (known.has(w.h)) return 'mastered';
  if ((stats.r[w.h] || 0) + (stats.w[w.h] || 0) > 0) return 'learning';
  return 'new';
}
function sheen(){
  const s = document.getElementById('sheen');
  s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
}

// ---------- study flow ----------
function startBatch(b){
  if (!unlocked(b)) return;
  batch = b;
  queue = shuffle(inBatch(b).filter(w => !known.has(w.h)));
  cur = queue[0] || null;
  stage = 0;
  render(true);
}

// Stage cycle: 0 = word only, 1 = pinyin + meaning, 2 = example (flipped), then 0
function tapCard(){
  if (!cur) return;
  const prev = stage;
  stage = (stage + 1) % 3;
  if (prev > 0) sheen();
  render(false);
}

function answer(ok){
  if (!cur) return;
  stats.r[cur.h] = (stats.r[cur.h] || 0) + (ok ? 1 : 0);
  stats.w[cur.h] = (stats.w[cur.h] || 0) + (ok ? 0 : 1);
  if (ok){
    known.add(cur.h); saveKnown();
    sess.right++; sess.streak++;
    stats.best = Math.max(stats.best, sess.streak);
    queue.shift();
  } else {
    sess.wrong++; sess.streak = 0;
    const c = queue.shift();
    const pos = Math.min(queue.length, 3 + Math.floor(Math.random() * 5));
    queue.splice(pos, 0, c);
  }
  saveStats();
  cur = queue[0] || null;
  stage = 0;
  render(true);
}

function resetAll(){
  if (!armed){
    armed = true; render(false);
    setTimeout(() => { armed = false; render(false); }, 3000);
    return;
  }
  known.clear(); saveKnown();
  stats = { r: {}, w: {}, best: 0 }; saveStats();
  sess = { right: 0, wrong: 0, streak: 0 };
  armed = false;
  startBatch(1);
}

// ---------- theme ----------
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t);
  document.getElementById('theme').textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
  try { localStorage.setItem(KEY_THEME, t); } catch (e) {}
}
function toggleTheme(){
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
}
function initTheme(){
  let t = null;
  try { t = localStorage.getItem(KEY_THEME); } catch (e) {}
  if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(t);
}

// ---------- stats panel ----------
function renderStats(){
  const total = WORDS.length;
  let m = 0, l = 0;
  WORDS.forEach(w => { const s = status(w); if (s === 'mastered') m++; else if (s === 'learning') l++; });
  const n = total - m - l;
  const pct = v => (v / total * 100) + '%';
  document.getElementById('segM').style.width = pct(m);
  document.getElementById('segL').style.width = pct(l);
  document.getElementById('legend').innerHTML =
    '<span><i style="background:var(--ok)"></i>Mastered ' + m + '</span>' +
    '<span><i style="background:var(--warn)"></i>Learning ' + l + '</span>' +
    '<span><i style="background:var(--seg-new)"></i>New ' + n + '</span>';

  let allR = 0, allW = 0;
  Object.keys(stats.r).forEach(h => allR += stats.r[h]);
  Object.keys(stats.w).forEach(h => allW += stats.w[h]);
  const allAnswers = allR + allW;
  document.getElementById('kAcc').textContent = allAnswers ? Math.round(allR / allAnswers * 100) + '%' : '–';
  const sessTotal = sess.right + sess.wrong;
  document.getElementById('kSess').textContent = sessTotal ? sess.right + '/' + sessTotal : '0/0';
  document.getElementById('kStreak').textContent = sess.streak;
  document.getElementById('kBest').textContent = stats.best;

  const p1 = inBatch(1), p2 = inBatch(2);
  const p1k = p1.filter(w => known.has(w.h)).length;
  const p2k = p2.filter(w => known.has(w.h)).length;
  document.getElementById('bP1').style.width = (p1k / p1.length * 100) + '%';
  document.getElementById('bP2').style.width = (p2k / p2.length * 100) + '%';
  document.getElementById('tP1').textContent = 'P1 ' + p1k + '/' + p1.length;
  document.getElementById('tP2').textContent = 'P2 ' + p2k + '/' + p2.length;

  const hard = WORDS
    .filter(w => (stats.w[w.h] || 0) > 0 && !known.has(w.h))
    .sort((a, b) => ((stats.w[b.h] || 0) - (stats.r[b.h] || 0)) - ((stats.w[a.h] || 0) - (stats.r[a.h] || 0)) || ((stats.w[b.h] || 0) - (stats.w[a.h] || 0)))
    .slice(0, 5);
  const hardEl = document.getElementById('hard');
  hardEl.innerHTML = hard.length
    ? hard.map(w => '<li>' + w.h + ' <span>' + w.m + ' · missed ' + stats.w[w.h] + '×</span></li>').join('')
    : '<li class="empty">No trouble words yet.</li>';
}

// ---------- render ----------
function render(instant){
  const p1 = inBatch(1), p2 = inBatch(2);
  const p1k = p1.filter(w => known.has(w.h)).length;
  const p2k = p2.filter(w => known.has(w.h)).length;

  const bt = document.getElementById('batches');
  bt.innerHTML = '';
  [[1, 'P1', p1k, p1.length], [2, 'P2', p2k, p2.length]].forEach(([b, l, k, nn]) => {
    const btn = document.createElement('button');
    btn.className = 'btn small' + (batch === b ? ' on' : '');
    btn.disabled = !unlocked(b);
    btn.textContent = unlocked(b) ? (l + ' ' + k + '/' + nn) : (l + ' locked');
    btn.onclick = () => startBatch(b);
    bt.appendChild(btn);
  });

  const cards = inBatch(batch);
  const learned = cards.filter(w => known.has(w.h)).length;
  document.getElementById('prog').textContent = 'Batch ' + (batch === 1 ? 'P1' : 'P2') + ': ' + learned + '/' + cards.length + ' learned';
  document.getElementById('fill').style.width = (cards.length ? learned / cards.length * 100 : 0) + '%';
  document.getElementById('reset').textContent = armed ? 'Tap again to confirm reset' : 'Reset all progress';
  renderStats();

  const done = document.getElementById('done');
  const scene = document.getElementById('scene');
  const actions = document.getElementById('actions');

  if (!cur){
    scene.style.display = 'none';
    actions.style.display = 'none';
    done.style.display = 'block';
    if (batch === 1 && !allDone(2)){
      done.innerHTML = '<h2>P1 cleared</h2><p>P2 is now unlocked.</p><button class="btn on" onclick="startBatch(2)">Start P2</button>';
    } else {
      done.innerHTML = '<h2>Batch cleared</h2><p>Session: ' + sess.right + ' right, ' + sess.wrong + ' missed.</p><button class="btn" onclick="startBatch(' + batch + ')">Run again</button>';
    }
    return;
  }

  done.style.display = 'none';
  scene.style.display = '';
  actions.style.display = '';

  const showDetails = stage > 0;
  const flipped = stage === 2;

  document.getElementById('fTag').textContent = cur.c + ' · ' + (cur.b === 1 ? 'P1' : 'P2');
  const fh = document.getElementById('fHanzi');
  fh.textContent = cur.h;
  fh.style.fontSize = cur.h.length > 4 ? '56px' : '';
  document.getElementById('fPin').textContent = cur.p;
  document.getElementById('fPin').className = 'pin' + (showDetails ? '' : ' hidden');
  document.getElementById('fMean').textContent = cur.m;
  document.getElementById('fMean').className = 'mean' + (showDetails ? '' : ' hidden');
  document.getElementById('fHint').textContent = stage === 0
    ? 'Space / tap to see pinyin and meaning'
    : (stage === 1 ? 'Space / tap for the example' : 'Space / tap to return to the word');

  const sentence = cur.z.split(cur.h).join('<mark>' + cur.h + '</mark>');
  document.getElementById('bZh').innerHTML = sentence;
  document.getElementById('bPin').textContent = cur.y;
  document.getElementById('bEn').textContent = cur.e;

  const c3 = document.getElementById('c3d');
  if (instant){
    c3.style.transition = 'none';
    c3.classList.toggle('flipped', flipped);
    void c3.offsetWidth;
    c3.style.transition = '';
  } else {
    c3.classList.toggle('flipped', flipped);
  }
}

// ---------- input ----------
document.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.key;
  if (k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'ArrowDown'){
    if (!cur) return;
    e.preventDefault();
    tapCard();
  } else if (k === 'ArrowRight' || k === '1'){
    e.preventDefault(); answer(true);
  } else if (k === 'ArrowLeft' || k === '2'){
    e.preventDefault(); answer(false);
  }
});

if ('serviceWorker' in navigator){
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

initTheme();
startBatch(1);
