/* The cup of this bill: shown from the moment a receipt is scanned until LINE's receive page opens.
   Three layers are poured into a clear cup. What they are and how they lie comes from the bill itself:
   the same bill always gets the same cup, another bill gets its own ("Imperfect but Unique").
   const cup = BillCup({stone: 'brand/concrete.jpg', logo: 'brand/logo.svg'});
   cup.show('กำลังตรวจใบเสร็จ', 'รอสักครู่');       an empty cup (waits 300 ms first, so a fast answer shows nothing)
   cup.know('2017|0103698|2026-12-25', '0103698');   the bill is known: its drink is poured
   const act = cup.bill({title, points, unit, note, go, seconds, loading, opening});
   the answer: the pour is finished, the order sticker goes on, the points come up and count down (a tap closes sooner).
   await act.wound (the cup is leaving), await act.finished (it has left), then cup.hide(); hide(true) removes it at once */
(function () {
'use strict';
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const outC = (k) => 1 - Math.pow(1 - clamp(k), 3), back = (k) => { k = clamp(k); return 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); };
const ring = (t, size, decay, speed) => t < 0 ? 0 : size * Math.exp(-decay * t) * Math.sin(speed * t);
const hash = (text) => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const dice = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ---- the drink of a bill: Beanhound's own layered drinks, bottom layer first
const COLOR = { milk: '#eadcc9', coconut: '#f4f0e8', espresso: '#2b1710', cocoa: '#5d3626', orange: '#ee8a28', thaitea: '#dd6b2b', matcha: '#7e983a', pea: '#8dc3d6', berry: '#cf3138', yuzu: '#f1c04a' };
const RECIPES = [['orange', 'yuzu', 'espresso'], ['milk', 'thaitea', 'espresso'], ['berry', 'milk', 'matcha'], ['pea', 'coconut', 'espresso'], ['matcha', 'coconut', 'pea'], ['coconut', 'cocoa', 'espresso'], ['berry', 'yuzu', 'coconut'], ['coconut', 'matcha', 'espresso']];
const N = 3; // layers in every recipe
const drink = (key) => {
  const seed = hash(key), r = dice(seed), names = RECIPES[seed % RECIPES.length], share = names.map(() => .7 + r() * .9), sum = share.reduce((a, b) => a + b);
  let at = 0;
  return {
    layers: names.map((name, i) => { const from = at; at += share[i] / sum; return { color: COLOR[name], from, to: at, tilt: (r() - .5) * 26, amp: 6 + r() * 12, wave: 1.1 + r() * 1.6, phase: r() * 6.3 }; }),
    lean: (r() < .5 ? -1 : 1) * (1.2 + r() * 1.8), ice: Array.from({ length: 5 }, (_, i) => ({ x: -58 + i * 28 + r() * 10, y: r() * 34, a: r() * 1.6, s: 34 + r() * 12 })),
  };
};

// ---- the picture. Cup units: 0,0 is the middle of its floor, the rim is at -HT, the shadow of its block ends at FOOT.
const HT = 322, FULL = 262, FOOT = 76, TABLE = -58;
const ROUGH = ((r) => ({ top: Array.from({ length: 17 }, () => (r() - .5) * 4), foot: Array.from({ length: 17 }, () => (r() - .5) * 6) }))(dice(7));
const outline = (c) => { c.beginPath(); c.moveTo(-107, -HT); c.lineTo(-76, -8); c.quadraticCurveTo(-74, 0, -64, 1); c.lineTo(64, 1); c.quadraticCurveTo(74, 0, 76, -8); c.lineTo(107, -HT); c.closePath(); };
const fade = (c, x, stops) => { const g = c.createLinearGradient(-x, 0, x, 0); for (const [k, color] of stops) g.addColorStop(k, color); return g; };
const SHINE = [[0, .5], [.07, .1], [.14, .34], [.2, .04], [.8, 0], [.9, .22], [.94, .04], [1, .4]].map(([k, a]) => [k, `rgba(255,255,255,${a})`]);
const ROUND = [[0, .34], [.22, .04], [.6, 0], [1, .36]].map(([k, a]) => [k, `rgba(20,14,10,${a})`]);
// s: w, h page size; x, y, k where the cup stands and its scale; t clock; pour 0..N layers in; on, away: seconds since the
// sticker and since the cup was sent off (below 0: not yet); brew, name: the drink and the number on the sticker
const paint = (c, s, pics) => {
  const { t, pour } = s, m = s.brew, gone = clamp(s.away / .85), out = gone * gone * gone;
  c.fillStyle = '#0e0e0f'; c.fillRect(0, 0, s.w, s.h);
  const edge = s.y + TABLE * s.k, table = c.createLinearGradient(0, edge, 0, s.h); table.addColorStop(0, '#c9cccd'); table.addColorStop(1, '#eeeeec'); c.fillStyle = table; c.fillRect(0, edge, s.w, s.h - edge);
  if (gone >= 1) return;
  c.save(); c.translate(s.x + out * (s.w / 2 + 190 * s.k), s.y + ring(s.on - .16, 5, 8, 34)); c.rotate(out * .12); c.scale(s.k, s.k);
  // stone block under the cup
  c.globalAlpha = .28; c.fillStyle = '#2a2a2b'; c.beginPath(); c.ellipse(6, 62, 138, 13, 0, 0, 2 * PI); c.fill(); c.globalAlpha = 1;
  c.save(); c.beginPath(); ROUGH.top.forEach((y, i) => c.lineTo(-122 + i * 15.25, y)); ROUGH.foot.forEach((y, i) => c.lineTo(124 - i * 15.5, 58 + y)); c.closePath(); c.clip();
  c.fillStyle = '#b4b8b9'; c.fillRect(-130, -20, 270, 110); if (pics.stone) c.drawImage(pics.stone, -130, -20, 270, 270 * pics.stone.height / pics.stone.width);
  const face = c.createLinearGradient(0, 0, 0, 62); face.addColorStop(0, 'rgba(255,255,255,.35)'); face.addColorStop(.25, 'rgba(255,255,255,0)'); face.addColorStop(1, 'rgba(14,14,15,.42)'); c.fillStyle = face; c.fillRect(-130, -20, 270, 110); c.restore();
  // cup and drink
  const lean = m ? m.lean * smooth(pour) : 0;
  c.rotate(lean * PI / 180 + ring(s.on - .16, .03, 5, 20)); c.translate(0, -2);
  c.save(); outline(c); c.fillStyle = 'rgba(255,255,255,.10)'; c.fill(); c.clip();
  if (m) {
    const waiting = pour >= N && s.on < 0 ? .5 - .5 * Math.cos(t * 2.8) : 0; // still no answer: the drink keeps moving
    const surface = (l, i, x) => {
      const stir = 1 + 1.9 * clamp(1 - Math.abs(pour - i - 1.15) / .9) + waiting, top = -4 - FULL * mix(l.from, l.to, smooth(pour - i));
      return top + (i === N - 1 ? .35 : 1) * (l.tilt * x / 210 + l.amp * stir * Math.sin(x / 100 * l.wave * PI + l.phase + t * .7) * .55 + l.amp * .35 * Math.sin(x / 31 + l.phase * 2 - t * 1.1));
    };
    for (let i = N - 1; i >= 0; i--) {
      const l = m.layers[i]; if (pour <= i) continue;
      const fill = (dy, alpha, sway) => { c.globalAlpha = alpha; c.fillStyle = l.color; c.beginPath(); c.moveTo(-120, 10); for (let x = -120; x <= 120; x += 6) c.lineTo(x, surface(l, i, x) + dy + sway * Math.sin(x / 17 + l.phase * 3 + t * .8) * Math.sin(x / 43 + l.phase)); c.lineTo(120, 10); c.closePath(); c.fill(); };
      fill(0, 1, 0); if (i < N - 1) { fill(-9, .5, 9); fill(-20, .28, 15); fill(-34, .14, 22); }
    }
    c.globalAlpha = 1;
    const now = clamp(Math.floor(pour), 0, N - 1), level = surface(m.layers[now], now, 0), high = -s.y / s.k - 40;
    if (pour > 0 && pour < N) { // the stream comes from above the page
      const k = pour - now, x = 14 * Math.sin(now * 2.4 + 1), y0 = mix(high, level, clamp((k - .84) / .16)), y1 = mix(high, level + 14, clamp(k / .16)), w = 7 + 1.5 * Math.sin(t * 21);
      c.restore(); c.fillStyle = m.layers[now].color; c.beginPath();
      c.moveTo(x - w, y0); c.quadraticCurveTo(x - w + 3 * Math.sin(t * 13), (y0 + y1) / 2, x - w * .7, y1); c.lineTo(x + w * .7, y1); c.quadraticCurveTo(x + w + 3 * Math.sin(t * 13 + 1), (y0 + y1) / 2, x + w, y0); c.closePath(); c.fill();
      c.save(); outline(c); c.clip();
    }
    const ice = smooth((pour - N + 1) * 1.7);
    if (ice > 0) for (const q of m.ice) {
      c.save(); c.translate(q.x, level + 16 + q.y + 2.5 * Math.sin(t * 2 + q.a * 4) - (1 - ice) * 130); c.rotate(q.a + .05 * Math.sin(t * 1.6 + q.x)); c.globalAlpha = .9 * ice;
      c.fillStyle = 'rgba(255,255,255,.34)'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; box(c, -q.s / 2, -q.s / 2, q.s, q.s, 9); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; box(c, -q.s / 2 + 5, -q.s / 2 + 5, q.s * .3, q.s * .55, 5); c.fill(); c.restore();
    }
  }
  c.fillStyle = fade(c, 107, SHINE); c.fillRect(-110, -HT, 220, HT + 2);
  if (m) { c.globalAlpha = smooth(pour); c.fillStyle = fade(c, 100, ROUND); c.fillRect(-110, -24 - FULL, 220, FULL + 30); }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 1.5; outline(c); c.stroke();
  c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.moveTo(-109, -HT); c.lineTo(109, -HT); c.stroke();
  if (pics.logo) c.drawImage(pics.logo, -68, -186, 136, 136 * 102.3 / 645);
  if (s.on > 0) { // the order sticker, never quite straight
    const k = mix(1.7, 1, outC(s.on / .24)); c.globalAlpha = clamp(s.on / .08); c.translate(6, -92); c.rotate(-lean * 2.1 * PI / 180); c.scale(k, k);
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 14; c.shadowOffsetY = 4; c.fillStyle = '#fff'; box(c, -64, -31, 128, 62, 3); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#141415'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = '500 12.5px Prompt, sans-serif'; c.fillText('แก้วเดียวของบิล', -53, -9, 106); c.font = '700 21px Montserrat, sans-serif'; c.fillText(s.name, -53, 17, 106);
  }
  c.restore();
};
const box = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

const CSS = `.cup-load{position:fixed;inset:0;z-index:50;overflow:hidden;background:#0e0e0f;color:#fff;text-align:center;opacity:0;transition:opacity .2s}.cup-load.on{opacity:1}
.cup-load>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cup-load>div{position:absolute;left:24px;right:24px}.cup-load b{display:block;font-size:20px;font-weight:600;line-height:1.5}.cup-load p{margin:2px 0 0;line-height:1.5}
.cup-load .say{bottom:calc(20px + env(safe-area-inset-bottom));min-height:64px;color:#141415}.cup-load .say p{color:#54575a}
.cup-load .say.up{bottom:auto;color:#fff}.cup-load .say.up p{color:#b9bdbf}
.cup-load .sum{top:0;visibility:hidden;font-size:15px;line-height:1.5}.cup-load .sum>span{display:block;font-size:18px;font-weight:600}
.cup-load .sum>span+span{display:flex;align-items:baseline;justify-content:center;gap:12px;font-size:26px}.cup-load .sum b{font:700 clamp(64px,15.6vh,132px)/1.04 var(--num,inherit);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.cup-load .sum p{max-width:420px;margin:0 auto;color:#b9bdbf}
.cup-load button{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));width:min(calc(100% - 48px),420px);height:64px;margin:0;padding:0 14px 0 24px;transform:translateX(-50%);display:flex;align-items:center;justify-content:space-between;border:0;border-radius:20px;background:#141415;color:#fff;font:inherit;font-size:18px;font-weight:600;cursor:pointer;visibility:hidden}
.cup-load button:focus-visible{outline:3px solid #a35f0a;outline-offset:3px}.cup-load button span{position:relative;width:40px;height:40px;display:grid;place-items:center;font:700 17px/1 var(--num,inherit)}
.cup-load button svg{position:absolute;inset:0;transform:rotate(-90deg)}.cup-load button em{position:relative;font-style:normal}`;
const HTML = `<canvas aria-hidden="true"></canvas><div class="say" role="status"><b></b><p></p></div><div class="sum" role="status"><span></span><span><b></b><i style="font-style:normal"></i></span><p></p></div>
<button type="button" disabled><i style="font-style:normal"></i><span aria-hidden="true"><svg width="40" height="40" viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="17" stroke="#45494d" stroke-width="3"/><circle cx="20" cy="20" r="17" stroke="#f0b45a" stroke-width="3" stroke-linecap="round" pathLength="100" style="stroke-dasharray:var(--left) 200"/></svg><em></em></span></button>`;
const WAIT = 300, LAYER = .87, FAST = 2.6, READ = .8, LEFT = .95; // seconds: one layer, how much faster it is poured once the answer is in, the sticker and points settle, the cup is gone

window.BillCup = function (files) {
  const pics = {}, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const stone = new Image(); stone.onload = () => { pics.stone = stone; repaint(); }; stone.src = files.stone;
  fetch(files.logo).then((reply) => reply.text()).then((text) => { // painted once: the logo is slow to draw on every frame
    const copy = document.createElement('canvas'), c = copy.getContext('2d'); copy.width = 645; copy.height = 103; c.fillStyle = '#fff';
    c.fill(new Path2D(text.match(/ d="([^"]+)"/)[1]), 'evenodd'); pics.logo = copy; repaint();
  }).catch(() => { /* The cup works without its logo. */ });
  let el = null, wait = 0, frame = 0, last = 0, repaint = () => {}, s = null, brew = null, name = '', act = null, lag = 16, fine = 2;
  const remove = (now) => {
    clearTimeout(wait); cancelAnimationFrame(frame); repaint = () => {};
    const old = el; el = act = brew = null; if (!old) return;
    if (now) { old.remove(); return; }
    old.classList.remove('on'); old.style.pointerEvents = 'none'; setTimeout(() => old.remove(), 220);
  };
  const set = (query, text) => { el.querySelector(query).textContent = text; };
  const open = (title, note) => {
    if (!document.getElementById('cup-load-css')) { const style = document.createElement('style'); style.id = 'cup-load-css'; style.textContent = CSS; document.head.append(style); }
    document.fonts?.load('700 21px Montserrat', '0'); document.fonts?.load('500 12px Prompt', 'แก้ว');
    el = document.createElement('div'); el.className = 'cup-load'; el.innerHTML = HTML; set('.say b', title); set('.say p', note || '');
    document.body.append(el); const here = el; requestAnimationFrame(() => here.classList.add('on'));
    s = { t: 0, pour: 0, rate: 1, on: -1, away: -1 }; last = performance.now();
    repaint = () => { if (el === here) draw(); };
    const run = (now) => { if (el !== here) return; const gap = Math.max(0, now - last); step(Math.min(.1, gap / 1000)); last = now;
      lag += (Math.min(gap, 200) - lag) * .15; if (lag > 26 && fine > .8) { fine = fine > 1.4 ? 1.2 : .8; lag = 16; } // a slow phone gets a coarser picture, not a jerky one
      draw(); frame = requestAnimationFrame(run); };
    draw(); frame = requestAnimationFrame(run);
  };
  const step = (dt) => {
    s.t += dt;
    s.rate += ((act ? FAST : 1) - s.rate) * Math.min(1, dt * 7);
    if (brew) s.pour = calm.matches ? N + .3 : Math.min(N + .3, s.pour + dt / LAYER * s.rate); // .3: the last layer settles
    if (!act) return;
    if (s.on < 0) { if (s.pour >= N + .3) { s.on = 0; act.ready(); } } else s.on += dt;
    if (s.away < 0) { if (s.on >= READ + act.seconds) act.close(); }
    else { s.away += dt; if (s.away >= .45) act.leaving(); if (s.away >= LEFT) act.left(); }
  };
  const draw = () => {
    const canvas = el.querySelector('canvas'), sum = el.querySelector('.sum'), say = el.querySelector('.say'), button = el.querySelector('button');
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(fine, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    // from the bottom up: the button (or the words) on the table, the block and cup, the points above the rim
    const floor = button.offsetTop - 8, tall = Math.max(sum.offsetHeight, h * .19), k = clamp((floor - tall - 40) / (HT + FOOT), .3, Math.min(1.2, (w - 16) / 280)), y = floor - FOOT * k, rim = y - HT * k;
    const calmly = calm.matches, on = calmly && s.on >= 0 ? 9 : s.on, away = calmly && s.away >= 0 ? 9 : s.away, c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); paint(c, { w, h, x: w / 2, y, k, t: calmly ? 1 : s.t, pour: Math.min(N, s.pour), on, away, brew, name }, pics);
    const mid = (rim - 10) / 2, show = on < 0 ? 0 : clamp((on - .12) / .2) * (1 - clamp(away / .3)), grow = calmly ? 1 : mix(.7, 1, back((on - .12) / .4));
    sum.style.opacity = show; sum.style.transform = `translateY(${(mid - sum.offsetHeight / 2).toFixed(1)}px) scale(${grow.toFixed(3)})`;
    if (away < 0) say.style.opacity = on < 0 ? 1 : 1 - clamp(on / .2);
    else { say.style.top = mid - say.offsetHeight / 2 + 'px'; say.style.opacity = clamp((away - .35) / .3); }
    if (!act || on < 0) return;
    const spent = clamp((s.on - READ) / act.seconds), left = String(Math.max(1, Math.ceil((1 - spent) * act.seconds - .001))), em = button.querySelector('em');
    button.style.opacity = smooth((on - .3) / .25); button.style.visibility = away < 0 && on >= .3 ? 'visible' : 'hidden';
    button.style.setProperty('--left', (100 * (1 - spent)).toFixed(1)); if (em.textContent !== left) em.textContent = left;
  };
  const know = (key, number) => { if (!brew) { brew = drink(key); name = number; } };
  return {
    know,
    show(title, note) { remove(true); wait = setTimeout(() => open(title, note), WAIT); },
    hide(now = false) { remove(now); },
    bill(o) {
      clearTimeout(wait); if (!el) open(...o.loading); know(o.key, o.number);
      let leaving, left; const here = el, mine = { wound: new Promise((done) => { leaving = done; }), finished: new Promise((done) => { left = done; }) };
      act = { seconds: o.seconds, leaving, left,
        ready() { set('.sum span', o.title); set('.sum b', o.points); set('.sum i', o.unit); set('.sum p', o.note); set('button i', o.go); here.querySelector('button').disabled = false; /* a busy page locks every button it finds */ here.querySelector('.sum').style.visibility = 'visible'; here.querySelector('.say').setAttribute('aria-hidden', 'true'); },
        close() { if (s.on < .3 || s.away >= 0) return; s.away = 0; const say = here.querySelector('.say'); here.querySelector('.sum').setAttribute('aria-hidden', 'true'); say.classList.add('up'); say.removeAttribute('aria-hidden'); set('.say b', o.opening[0]); set('.say p', o.opening[1]); } };
      here.querySelector('button').onclick = act.close;
      return mine;
    },
  };
};
})();
