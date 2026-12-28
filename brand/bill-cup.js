/* The small box shown from the moment a receipt is scanned until LINE's receive page opens: paper cups drop and stack,
   black, white and clear in random order, never more than five; the receipt's points and details come up under them.
   const cup = BillCup();
   cup.show('กำลังตรวจใบเสร็จ', 'รอสักครู่');     still checking (waits 300 ms first, so a fast answer goes straight to the details)
   const act = cup.bill({title, points, unit, rows: [[label, value]], seconds, loading, opening});
   the answer: the details are up for `seconds`. await act.wound (nearly over: time to ask for the link), await act.finished,
   then cup.hide(); hide(true) removes it at once */
(function () {
'use strict';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const WAIT = 300, EARLY = .5; // ms before the box shows; seconds before the end at which the link may be asked for
const MOST = 4, EVERY = .36, FALL = .26, HIGH = 36, STEP = 11, VIEW = 142, FLOOR = 132; // cups standing (one more is always on its way: five in all); seconds; the rest in cup units
const BLACK = 0, WHITE = 1;
const LOOK = [
  { body: [[0, '#101011'], [.24, '#4b4c50'], [.5, '#28292b'], [1, '#0a0a0b']], edge: 'rgba(255,255,255,.28)', line: .8, rim: '#f7f5f1' },
  { body: [[0, '#cbc7be'], [.24, '#ffffff'], [.6, '#f1eee8'], [1, '#bdb8ae']], edge: 'rgba(20,20,21,.24)', line: .8, rim: '#f7f5f1' },
  { body: [[0, 'rgba(255,255,255,.46)'], [.16, 'rgba(255,255,255,.12)'], [.3, 'rgba(255,255,255,.34)'], [.42, 'rgba(255,255,255,.08)'], [.82, 'rgba(255,255,255,.08)'], [1, 'rgba(255,255,255,.4)']], edge: 'rgba(255,255,255,.85)', line: 1.1, rim: 'rgba(255,255,255,.95)' },
];
// one cup standing upside down; x, y: the middle of its rim
const drawCup = (c, x, y, cup, press, alpha) => {
  const look = LOOK[cup.kind]; c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(cup.turn); c.scale(1 + press, 1 - press);
  c.beginPath(); c.moveTo(-14.5, -1); c.lineTo(-10.8, -HIGH + 1.5); c.quadraticCurveTo(-10.6, -HIGH, -9, -HIGH); c.lineTo(9, -HIGH); c.quadraticCurveTo(10.6, -HIGH, 10.8, -HIGH + 1.5); c.lineTo(14.5, -1); c.closePath();
  const g = c.createLinearGradient(-14, 0, 14, 0); for (const [at, color] of look.body) g.addColorStop(at, color); c.fillStyle = g; c.fill();
  c.lineWidth = look.line; c.strokeStyle = look.edge; c.stroke();
  c.lineCap = 'round'; c.lineWidth = 3.2; c.strokeStyle = cup.kind === WHITE ? 'rgba(20,20,21,.3)' : 'rgba(10,10,11,.35)'; c.beginPath(); c.moveTo(-15, -.6); c.lineTo(15, -.6); c.stroke();
  c.lineWidth = 2.4; c.strokeStyle = look.rim; c.beginPath(); c.moveTo(-15, -1.3); c.lineTo(15, -1.3); c.stroke(); c.restore();
};
// the stack at time t. Once it is full every new cup presses the stack down a step, so it goes on for as long as it takes
const paint = (c, t, cups) => {
  const down = Math.max(0, Math.floor((t - FALL) / EVERY) + 1), last = t - FALL - (down - 1) * EVERY; // cups that have landed, seconds since the last
  while (cups.length <= down) { // never the same colour twice in a row
    const before = cups.at(-1), side = cups.length % 2 ? 1 : -1;
    cups.push({ kind: before ? (before.kind + 1 + Math.floor(Math.random() * 2)) % 3 : Math.floor(Math.random() * 3), turn: side * (.015 + Math.random() * .055), x: side * Math.random() * 2.6 });
  }
  const bump = down ? Math.exp(-9 * last) * Math.sin(24 * last) : 0, sunk = Math.max(0, down - MOST - 1) + (down > MOST ? smooth(last / .16) : 0), first = Math.max(0, down - MOST - 1);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, FLOOR + 1, 27, 3, 0, 0, 7); c.fill();
  c.save(); c.beginPath(); c.rect(-200, -300, 400, 300 + FLOOR + 1); c.clip();
  for (let i = first; i < down; i++) { const up = i - sunk, top = i === down - 1; drawCup(c, cups[i].x + bump * up * .5, FLOOR - up * STEP, cups[i], top ? bump * .2 : 0, clamp(1 + up)); }
  c.restore();
  const k = clamp((t - down * EVERY) / FALL), next = cups[down], goal = FLOOR - Math.min(down, MOST) * STEP;
  if (t >= down * EVERY) drawCup(c, next.x * k, mix(goal - 51, goal, k * k), { kind: next.kind, turn: mix(next.turn * 6, next.turn, k) }, 0, clamp(k * 3));
};

const CSS = `.cup-load{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:rgba(14,14,15,.92);opacity:0;transition:opacity .18s}.cup-load.on{opacity:1}
.cup-load>div{width:min(100%,300px);max-height:100%;overflow:hidden;box-sizing:border-box;padding:14px 24px 22px;border-radius:28px;background:radial-gradient(circle at 50% 26%,#6e5c44,#34302b 46%,#232425 72%);color:#fff;text-align:center}
.cup-load.on>div{animation:cup-load .38s cubic-bezier(.3,1.6,.5,1)}@keyframes cup-load{from{transform:scale(.72)}}
.cup-load canvas{display:block;width:100%;height:clamp(104px,23vh,180px);margin-bottom:8px}
.cup-load section{display:grid}.cup-load section>*{grid-area:1/1}.cup-load p{margin:0;line-height:1.5}
.cup-load .say{align-self:center;font-size:15px;color:#c9cccd}.cup-load .say b{display:block;font-size:18px;font-weight:600;color:#fff}
.cup-load .sum{visibility:hidden;font-size:15px;line-height:1.6}.cup-load .up .sum{visibility:visible}.cup-load .up .say{visibility:hidden}
.cup-load .sum strong{display:flex;align-items:baseline;justify-content:center;gap:8px;margin-bottom:8px;font-size:20px;font-weight:600}.cup-load .sum strong b{font:700 56px/1.1 var(--num,inherit);letter-spacing:-.03em}
.cup-load .up strong{animation:cup-load .38s cubic-bezier(.3,1.6,.5,1)}
.cup-load dl{margin:0}.cup-load dl div{display:flex;justify-content:space-between;gap:16px}.cup-load dt{flex:none;color:#b9bdbf}.cup-load dd{margin:0;text-align:right;font-weight:600;overflow-wrap:anywhere}
@media(max-height:460px){.cup-load .sum strong{margin-bottom:2px}.cup-load .sum strong b{font-size:40px}.cup-load>div{padding:8px 24px 14px}.cup-load canvas{margin-bottom:2px}}
@media(prefers-reduced-motion:reduce){.cup-load.on>div,.cup-load .up strong{animation:none}}`;
const ROW = '<div><dt>&nbsp;</dt><dd></dd></div>';
const HTML = `<div><canvas aria-hidden="true"></canvas><section role="status"><p class="say"><b></b><span></span></p><div class="sum"><p>&nbsp;</p><strong><b>&nbsp;</b><span></span></strong><dl>${ROW.repeat(3)}</dl></div></section></div>`;

window.BillCup = function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let el = null, wait = 0, frame = 0, timers = [];
  const set = (query, text) => { el.querySelector(query).textContent = text; };
  const remove = (now) => {
    clearTimeout(wait); timers.forEach(clearTimeout); timers = []; const old = el; el = null; if (!old) return;
    if (now) { cancelAnimationFrame(frame); old.remove(); return; }
    old.classList.remove('on'); old.style.pointerEvents = 'none'; setTimeout(() => old.remove(), 200);
  };
  const open = (title, note) => {
    if (!document.getElementById('cup-load-css')) { const style = document.createElement('style'); style.id = 'cup-load-css'; style.textContent = CSS; document.head.append(style); }
    el = document.createElement('div'); el.className = 'cup-load'; el.innerHTML = HTML; set('.say b', title); set('.say span', note || ''); document.body.append(el);
    const here = el, canvas = here.querySelector('canvas'), cups = []; let from = 0;
    const run = (now) => {
      if (!here.isConnected) return; from ||= now;
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), c = canvas.getContext('2d'), k = h / VIEW * dpr;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(k, 0, 0, k, canvas.width / 2, 0);
      paint(c, calm.matches ? MOST * EVERY - .001 : (now - from) / 1000, cups); // less motion: a finished stack that stands still
      if (!calm.matches) frame = requestAnimationFrame(run);
    };
    requestAnimationFrame((now) => { here.classList.add('on'); run(now); });
  };
  return {
    show(title, note) { remove(true); wait = setTimeout(() => open(title, note), WAIT); },
    hide(now = false) { remove(now); },
    bill(o) {
      clearTimeout(wait); if (!el) open(...o.loading);
      const here = el, after = (seconds) => new Promise((done) => { timers.push(setTimeout(done, seconds * 1000)); });
      set('.sum p', o.title); set('.sum strong b', '+' + o.points); set('.sum strong span', o.unit);
      here.querySelector('dl').replaceChildren(...o.rows.map(([label, value]) => { const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = label; dd.textContent = value; row.append(dt, dd); return row; }));
      here.querySelector('section').className = 'up';
      const finished = after(o.seconds); finished.then(() => { here.querySelector('.sum p').textContent = o.opening; });
      return { wound: after(Math.max(0, o.seconds - EARLY)), finished };
    },
  };
};
})();
