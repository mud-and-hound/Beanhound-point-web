/* Beanhound loader. One file for every Beanhound page.
   const loader = BeanLoader();
   loader.show('กำลังดึงบิล', 'รอได้ถึง 1 นาที', {onSkip});   start (waits 300 ms first, so a fast load shows nothing)
   loader.hide();                                              finish: beans drop back in, lid closes, then it fades
   options.quick plays the whole story once, fast (about 1.5 s), for a page that opens quickly; options.wait: ms before it shows
   loader.hide(true);                                          remove at once
   const act = loader.bill({title, points, unit, rows, go, seconds, logo, loading, opening});
   the answer comes up out of the cup as a bill; await act.wound (bill is round the cup), await act.finished, then hide() */
(function () {
'use strict';
// One loop is T seconds. pose(t) returns every shape at time t, so the page only copies it in.
const T = 6.8, H = 100, TOP = 34, BOT = 25, N = 8, PI = Math.PI;
const LETTERS = [[103,496,81,395,70,242,65,23,67,-175,71,-272,76,-362,87,-449,108,-426,128,-403,149,-327,157,-113,157,104,152,270,144,383,131,458,119,500,103,496],[216,500,196,413,190,324,185,128,186,-408,203,-460,208,-462,210,-438,211,140,213,213,218,252,224,264,232,255,236,220,240,109,240,-442,246,-473,263,-484,264,-406,264,117,261,287,255,402,241,483,229,492,216,500],[-499,474,-500,340,-499,-452,-496,-477,-475,-486,-456,-478,-437,-471,-430,-455,-424,-396,-420,-269,-421,-179,-425,-72,-429,-44,-423,22,-417,155,-419,304,-423,389,-429,438,-442,477,-461,476,-480,475,-499,474],[-380,475,-381,460,-382,346,-381,-425,-371,-462,-357,-477,-344,-492,-331,-496,-318,-500,-313,-479,-311,-457,-311,-292,-314,-257,-334,-257,-355,-257,-357,-230,-357,-158,-356,-140,-335,-131,-315,-121,-315,77,-322,94,-339,94,-355,94,-357,133,-357,225,-350,244,-331,246,-313,248,-310,270,-311,465,-314,479,-336,478,-358,477,-380,475],[-281,475,-282,450,-279,354,-266,-45,-252,-444,-244,-477,-222,-471,-207,-5,-191,462,-193,479,-212,478,-215,468,-220,343,-222,330,-244,331,-252,332,-257,456,-261,477,-281,475],[-163,472,-164,334,-164,-430,-162,-458,-142,-489,-138,-472,-123,-218,-109,36,-107,26,-107,-477,-84,-478,-83,451,-84,471,-96,471,-109,471,-123,218,-138,-34,-140,-26,-140,451,-142,477,-163,472],[-45,474,-47,453,-46,-470,-42,-483,-22,-440,-22,-166,-19,-138,-4,-140,10,-142,12,-158,13,-455,34,-474,37,-458,37,466,18,479,13,462,12,134,10,102,-5,102,-19,102,-22,136,-22,460,-24,477,-45,474],[302,475,300,455,300,-460,301,-479,325,-487,327,-467,342,-215,357,38,358,-466,364,-485,381,-453,382,-304,381,463,379,479,357,477,343,235,329,-8,325,-32,325,455,323,475,302,475],[420,475,418,457,419,-432,438,-447,457,-462,471,-423,483,-418,490,-356,497,-242,500,-32,498,198,495,274,488,367,480,429,464,477,442,476,420,475],[119,253,129,164,132,100,132,-94,125,-225,112,-274,105,-266,96,-200,92,-82,92,77,95,164,99,224,109,262,119,253],[-447,236,-443,192,-443,139,-448,91,-460,90,-473,89,-475,104,-475,238,-461,237,-447,236],[458,238,467,212,473,148,475,2,472,-172,464,-238,444,-257,442,-228,442,224,446,244,458,238],[-229,85,-229,16,-236,-183,-238,-160,-244,77,-229,85],[-448,-121,-445,-149,-445,-193,-447,-249,-461,-252,-474,-255,-475,-238,-475,-136,-474,-119,-461,-120,-448,-121]];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const EASE = { io: smooth, out: (k) => 1 - Math.pow(1 - k, 3), in: (k) => k * k * k, lin: (k) => k, back: (k) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2) };
const track = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const a = keys[i - 1], b = keys[i]; return mix(a[1], b[1], EASE[b[2] || 'io']((t - a[0]) / (b[0] - a[0]))); }
  return keys[keys.length - 1][1];
};
const ring = (t, at, size, decay, speed) => t < at ? 0 : size * Math.exp(-decay * (t - at)) * Math.sin(speed * (t - at));
const bez = (a, b, c, k) => (1 - k) * (1 - k) * a + 2 * k * (1 - k) * b + k * k * c;
const f = (v) => v.toFixed(1);
const POP = 1.86, SPIN = 1.12, BACK = 4.12, GAP = SPIN / N, CATCH = 0.2, LID = 5.52, BEAT = 2 * PI / SPIN;
const SY = [[0, 1], [.35, 1], [.95, .69], [1.2, .675], [1.33, 1.2, 'out'], [1.43, .9], [1.53, 1.07], [1.62, .97], [1.75, .8], [1.88, 1.36, 'out'], [2.02, .84], [2.15, 1.11], [2.28, .95], [2.41, 1.02], [2.54, 1], [3.98, 1], [4.2, .84], [4.32, .95], [5.36, .97], [5.5, 1.03], [5.6, 1]];
const PINCH = [[0, 0], [1.2, 0], [1.33, .3, 'out'], [1.5, 0], [1.74, .12], [1.87, 1, 'out'], [2.0, .8], [2.2, -.12], [2.36, .04], [2.5, 0]];
const orbit = (i, t) => { const a = PI / 2 + 2 * PI / SPIN * (t - BACK) - i * 2 * PI / N; return { a, x: 27 * Math.cos(a), y: -166 + 3.5 * Math.sin(BEAT * t) + 27 * Math.sin(a) }; };

// ---- scan: the sleeve flies out from behind the QR button as a ribbon, up and round, into the arc above the cup
const REACH = 70, ARC = .98;
const swirl = (by) => {
  const top = Math.min(by, -130), p = [[0, by], [58, by - 62], [94, mix(top, -238, .7)], [58, -312], [-28, -330], [-98, -290], [-100, -243], [80 * Math.sin(-ARC), -231]];
  const pts = [], g = [[0, by + 60], ...p, [-34, -226]];
  for (let i = 1; i < g.length - 2; i++) for (let j = 0; j < 24; j++) {
    const u = j / 24, [a, b, c, d] = [g[i - 1], g[i], g[i + 1], g[i + 2]];
    pts.push([0, 1].map((n) => .5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)));
  }
  pts.push(p[p.length - 1]);
  let len = 0; const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { len, find: (s) => { // s = 0 at the button, len at the arc: point and direction
    s = clamp(s, 0, len); let i = 1; while (i < at.length - 1 && at[i] < s) i++;
    const a = pts[i - 1], b = pts[i], k = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [mix(a[0], b[0], k), mix(a[1], b[1], k), (b[0] - a[0]) / d, (b[1] - a[1]) / d];
  } };
};

function pose(t, o = {}) {
  t = ((t % T) + T) % T;
  // ---- cup body
  let sy = o.sy ? o.sy(track(SY, t)) : track(SY, t), hop = o.hop ?? 0;
  if (t > .95 && t < 1.22) sy += .014 * Math.sin(t * 150);
  if (t > 2.5 && t < 4) sy += .016 * Math.sin((t - 2.5) * 2 * BEAT) * smooth((4 - t) / .1);
  for (let i = 0; i < N; i++) sy -= ring(t, BACK + i * GAP + CATCH, .15, 10, 25);
  sy -= ring(t, LID, .24, 5.2, 17);
  if (t > 5.72 && t < 6.02) hop = 11 * Math.sin(PI * (t - 5.72) / .3);
  if (t > 6.02 && t < 6.2) hop = 4 * Math.sin(PI * (t - 6.02) / .18);
  sy -= ring(t, 6.02, .1, 11, 24) + ring(t, 6.2, .05, 13, 26);
  if (t > 6.55) sy = mix(sy, 1, smooth((t - 6.55) / .2));
  const sx = Math.pow(sy, -.8), pinch = track(PINCH, t);
  let shake = t > .8 && t < 1.24 ? 1.5 * Math.sin(t * 165) * smooth((t - .8) / .3) : 0;
  let lean = ring(t, 1.28, 6, 5, 21) + ring(t, POP, 4, 5, 17) + ring(t, BACK + .2, 1.6, 1.2, 22) * (t < 5.6 ? 1 : 0);
  if (t > 6.4) lean *= 1 - smooth((t - 6.4) / .2);
  const h = H * sy, a = TOP * sx * (1 + .1 * Math.max(0, pinch)), b = BOT * sx * (1 - .46 * pinch);
  const c1 = mix(a, b, .3) + 7 * pinch, c2 = mix(a, b, .72) - 6 * pinch;
  const wide = (v) => { const m = 1 - v; return m * m * m * a + 3 * m * m * v * c1 + 3 * m * v * v * c2 + v * v * v * b; };
  const lip = 6 * sx, r = Math.min(6, b * .4);
  const body = `M${f(-a)} ${f(-h)}Q0 ${f(-h + lip * 1.5)} ${f(a)} ${f(-h)}C${f(c1)} ${f(-h * .667)} ${f(c2)} ${f(-h * .333)} ${f(b)} ${f(-r)}Q${f(b - .4)} 0 ${f(b - r)} 1Q0 ${f(3)} ${f(-b + r)} 1Q${f(-b + .4)} 0 ${f(-b)} ${f(-r)}C${f(-c2)} ${f(-h * .333)} ${f(-c1)} ${f(-h * .667)} ${f(-a)} ${f(-h)}Z`;
  const shade = `M${f(a * .52)} ${f(-h + lip * .5)}Q${f(a * .8)} ${f(-h + lip * .3)} ${f(a)} ${f(-h)}C${f(c1)} ${f(-h * .667)} ${f(c2)} ${f(-h * .333)} ${f(b)} ${f(-r)}Q${f(b - .4)} 0 ${f(b - r)} 1L${f(b * .5)} 2Z`;
  const cup = `translate(${f(shake)} ${f(-hop)}) rotate(${f(lean)})`;
  const rad = lean * PI / 180, onCup = (x, y) => [x * Math.cos(rad) - y * Math.sin(rad) + shake, x * Math.sin(rad) + y * Math.cos(rad) - hop];
  // ---- lid
  let lid; const seat = onCup(0, -h);
  if (t < POP - .03 || t >= LID) lid = [seat[0], seat[1], lean, sx];
  else {
    const out = clamp((t - POP + .03) / .6), home = clamp((t - 4.98) / (LID - 4.98)), bob = 4 * Math.sin(BEAT * t + 1) * smooth((t - 2.3) / .3) * (1 - smooth(home * 3));
    if (home <= 0) { const k = EASE.out(out); lid = [bez(0, -34, -84, k), bez(-122, -290, -128, k) + bob, mix(0, -392, k) + 3 * Math.sin(BEAT * t) * smooth((t - 2.3) / .4), 1]; if (out < .12) lid[3] = mix(sx, 1, out / .12); }
    else { const k = home * home * (2.2 - 1.2 * home); lid = [bez(-84, -52, seat[0], k), bez(-128, -232, seat[1], k), mix(-392, -720, smooth(home * 1.12)), mix(1, sx, home)]; }
  }
  // ---- beans: burst out, circle, then peel off at the bottom of the circle one by one
  const beans = [];
  for (let i = 0; i < N; i++) {
    const go = POP + (i % 4) * .035 + (i > 3 ? .05 : 0), leave = BACK + i * GAP, o = orbit(i, t);
    let x = 0, y = -52, turn = 0, size = 1;
    if (t > go && t <= leave) {
      const k = clamp((t - go) / .74), e = EASE.out(k), side = [-1, .55, 1, -.45, -.8, .85, .15, -.1][i];
      x = bez(0, side * 108, o.x, e); y = bez(-62, -262 + 46 * Math.abs(side), o.y, e);
      turn = mix(i * 70, o.a * 180 / PI + 90 + 360, smooth(k));
    } else if (t > leave) {
      const s = orbit(i, leave), k = clamp((t - leave) / .3), e = k * (.45 + .55 * k);
      x = bez(s.x, s.x - 17, seat[0] * .5, e); y = bez(s.y, s.y + 14, -46, e);
      turn = s.a * 180 / PI + 90 + 360 + 210 * k; size = mix(1, .92, k);
      if (k >= 1) size = 0;
    } else size = 0;
    beans.push(`translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${size.toFixed(2)})`);
  }
  // ---- logo ribbon: one strip on a spiral that starts as an arc above the beans and ends as the sleeve
  const TURNS = 4 * PI, fly = clamp((t - POP) / .75), rewind = o.run != null || t >= BACK + .06;
  const p = t < POP || t > 5.75 ? 0 : 1 + ring(t, POP, 0, 1, 1) - Math.pow(1 - fly, 3) + (rewind ? 0 : .16 * Math.sin(PI * clamp(fly * 1.35)) * (1 - fly));
  const q = clamp((t - BACK - .06) / 1.46), run = o.run ?? (rewind ? mix(q * q * (3 - 2 * q), EASE.out(q), .25 * q) : 0);
  let center = run * TURNS;
  if (rewind) center += ring(t, 5.5, .22, 6, 19) * (t > 6.4 ? 1 - smooth((t - 6.4) / .2) : 1); else center += ring(t, POP, .5, 3.2, 9) * (1 - smooth((t - 2.4) / .35)) + .07 * Math.sin(BEAT * (t - POP)) * smooth((t - 2.55) / .2) * (1 - smooth((t - 3.92) / .2));
  const settle = rewind ? smooth((run - .25) / .75) : 1 - clamp(p), half = mix(.98, PI, settle), text = mix(.82, 1.16, settle);
  const near = (phi) => rewind ? smooth((phi - .98) / (3 * PI - .98)) : 1 - p;
  const drift = 3.5 * Math.sin(BEAT * t + .8), sway = 4 * Math.sin(BEAT * t + 2) * p;
  const at = (phi, v) => { // v runs -.5 (upper edge) to .5 (lower edge)
    const g = near(phi), cv = .53 + v * .36, s = Math.sin(phi), c = Math.cos(phi);
    const cy = -h * (1 - cv) + (7 * sx) * c * (1 - cv * .3) - 2, hy = -236 + drift + v * 23 + 9 * c + sway * s;
    const cx = (wide(cv) + .5) * s, hx = 80 * s;
    const lift = rewind ? -10 * Math.sin(PI * clamp(g)) : 0;
    if (o.fly && phi / ARC * REACH - o.fly.back < -REACH) { // still on the way from the button
      const s = o.fly.path.len + phi / ARC * REACH - o.fly.back + REACH, e = o.fly.path.find(s), m = smooth((s - o.fly.path.len + 34) / 34), wide = v * 23 * mix(.7, 1, smooth(s / 160));
      return [e[0] - e[3] * wide * (1 - m), e[1] + mix(e[2], 1, m) * wide + (drift + sway * Math.sin(-ARC)) * smooth(s / o.fly.path.len), 1];
    }
    if (o.fly) { const a = phi - o.fly.back / REACH * ARC; return [80 * Math.sin(a), -236 + drift + v * 23 + 9 * Math.cos(a) + sway * Math.sin(a), 1]; }
    const w = onCup(cx, cy), k = clamp(g, -.3, 1), belly = rewind ? 14 * Math.sin(PI * clamp(g)) * s : 0;
    return [mix(hx, w[0], k) + belly, mix(hy, w[1], k) + lift, c];
  };
  const M = 72, front = [], rear = [], edge = [];
  let run0 = null;
  const flush = (list, isFront) => { if (list.length < 2) return; const up = list.map((e) => `${f(e[0][0])} ${f(e[0][1])}`), dn = list.map((e) => `${f(e[1][0])} ${f(e[1][1])}`).reverse(); (isFront ? front : rear).push(`M${up.join('L')}L${dn.join('L')}Z`); if (isFront) edge.push(`M${up.join('L')}M${dn.join('L')}`); };
  let list = [], was = null;
  for (let i = 0; i <= M; i++) {
    const phi = center - half + 2 * half * i / M, u = at(phi, -.5), d = at(phi, .5), isFront = u[2] >= 0;
    if (was !== null && isFront !== was) { list.push([u, d]); flush(list, was); list = []; }
    list.push([u, d]); was = isFront;
  }
  flush(list, was);
  let word = '';
  const tall = .0822 * 2 * text * mix(80, 31, settle) / mix(23, 36, settle);
  for (const g of LETTERS) {
    let mid = 0; for (let i = 0; i < g.length; i += 2) mid += g[i]; mid /= g.length / 2;
    if (Math.cos(center + mid / 500 * text) < .12) continue;
    let d = '';
    for (let i = 0; i < g.length; i += 2) { const w = at(center + g[i] / 500 * text, g[i + 1] / 1000 * tall * 1.25); d += (i ? 'L' : 'M') + w[0].toFixed(2) + ' ' + w[1].toFixed(2); }
    word += d + 'Z';
  }
  const open = t >= POP - .03 && t < LID;
  return { cup, body, shade, mouth: `M${f(-a)} ${f(-h)}Q0 ${f(-h - lip)} ${f(a)} ${f(-h)}Q0 ${f(-h + lip * 1.5)} ${f(-a)} ${f(-h)}Z`, open, lid: `translate(${f(lid[0])} ${f(lid[1])}) rotate(${f(lid[2])}) scale(${lid[3].toFixed(3)} 1)`, beans, front: front.join(''), rear: rear.join(''), edge: edge.join(''), word, floor: [f(34 * sx * (1 - hop / 30)), hop] };
}

const draw = (root, p) => {
  const el = root.__parts || (root.__parts = Object.fromEntries([...root.querySelectorAll('[data-p]')].map((e) => [e.getAttribute('data-p'), e])));
  for (const k of ['rear', 'mouth', 'body', 'shade', 'front', 'edge', 'word']) el[k].setAttribute('d', p[k]);
  el.cup.setAttribute('transform', p.cup); el.cupback.setAttribute('transform', p.cup); el.lid.setAttribute('transform', p.lid);
  p.beans.forEach((v, i) => el['bean' + i].setAttribute('transform', v));
};


// Scan scene, in seconds. scan = { x, y: middle of the QR button, w, h: page size, frame(view), done() }
const FLY = [.1, .92], WRAP = [.92, 1.72], CUP = [.5, .86], DIP = 1.64, POPS = 1.84, ZOOM = [2.95, 3.62], HOLE = 21;
const scene = (now, o) => {
  const base = Math.min(o.w, 480) / 260, foot = o.h * .66;
  o.path ??= swirl((o.y - foot) / base);
  const span = ([a, b]) => clamp((now - a) / (b - a));
  let t = 0; const how = {};
  if (now < POPS) {
    const f = span(FLY), q = span(WRAP);
    if (f < 1) { how.fly = { path: o.path, back: (o.path.len + 2 * REACH) * (1 - f * (.8 + .2 * f)) }; how.run = 0; }
    else how.run = .97 * (q * q * q - 2 * q * q + q) + q * q * (3 - 2 * q);
    how.hop = -((o.h - foot) / base + 150) * (1 - EASE.back(span(CUP)));
    const dip = track([[CUP[0], 1.25], [CUP[1], 1.12], [.96, .9], [1.08, 1.04], [1.2, 1], [DIP, 1], [POPS, .7]], now) - (f === 1 && q < 1 ? .03 * Math.sin(q * 26) * (1 - q) : 0);
    how.sy = () => dip;
  } else {
    const go = now - POPS;
    t = 1.75 + go * 1.3 + 1.1 * Math.max(0, now - ZOOM[0]) ** 2;
    how.sy = (v) => mix(.7, v, smooth(go / .07));
    while (t >= LOOP_END) t -= SPIN;
  }
  const z = span(ZOOM), pull = z * z * (2.4 * z - 1.4), ry = -166 + 3.5 * Math.sin(BEAT * t);
  const last = 1.16 * Math.hypot(o.w, o.h) / 2 / HOLE, px = base * Math.pow(last / base, pull);
  const y = mix(foot + ry * base, o.h / 2, smooth(z * 1.5)), x = o.w / 2;
  const open = smooth((now - 2.42) / .3);
  return { pose: pose(t, how), box: [-x / px, ry - y / px, o.w / px, o.h / px], view: { now, x, y, r: HOLE * px * open, ring: HOLE * px, zoom: pull, dark: smooth((now - .34) / .3), end: now >= ZOOM[1] } };
};

// ---- the bill: comes up out of the cup, waits to be read, then winds round the cup as a second sleeve.
// Times in seconds. o = { ready: when the answer arrives, close: when the bill is closed, n: seconds to read it, w, h: page size,
// s: slices, base, foot: size and floor of the cup in the loader, bill: {w, h, top} on the page, paper: {w, h} as it is laid out }
const IN = 1.35, WIND = 1.7, RISE = .55, HOME = .92, REACH_OUT = 112;
const hyp = (a) => Math.hypot(a[0], a[1], a[2]) || 1, unit = (a) => { const d = hyp(a); return [a[0] / d, a[1] / d, a[2] / d]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// CSS matrix that puts a w by h box on four corners (clockwise from its top left)
const quad = (w, h, a, b, c, d) => {
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], ux = b[0] - c[0], uy = b[1] - c[1], vx = d[0] - c[0], vy = d[1] - c[1], det = ux * vy - vx * uy;
  if (Math.abs(det) < .4) return null;
  let g = (sx * vy - vx * sy) / det, k = (ux * sy - sx * uy) / det;
  if (1 + g < .15 || 1 + k < .15 || 1 + g + k < .15) { g = 0; k = 0; } // corners crossed: a thin twist, drawn flat
  const v = [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1];
  return `matrix3d(${v.map((x) => x.toFixed(6)).join()})`;
};
const loopAt = (t) => { while (t >= LOOP_END) t -= SPIN; return t; };
const billAct = (now, o) => {
  const { ready: R, bill: B, base, foot: foot0 } = o, x0 = o.w / 2, foot1 = o.h - 46, foot2 = o.h * .56;
  const shut = o.close ?? Infinity, inn = clamp((now - R) / IN), k = clamp((now - shut) / WIND), up = clamp((now - shut - WIND) / RISE);
  // ---- cup
  const how = {};
  let t = loopAt(START + now);
  if (now >= R) {
    const from = loopAt(START + R), q = clamp((now - R) / HOME);
    how.run = mix(.07 * Math.sin(BEAT * (from - POP)) / (4 * PI), 1, q * q * (3 - 2 * q));
  }
  if (now >= shut) { const from = loopAt(START + shut); t = mix(from, 6.2, k); }
  if (now > shut + WIND) t = 0;
  const go = EASE.back(up), c = mix(base, base * 1.42, go);
  let foot = mix(mix(foot0, foot1, smooth((inn - .02) / .62)), foot2, go);
  const rest = now - shut - WIND - RISE; // small hops while the points page opens
  if (rest > 0) { const p = (rest % .9) / .9; how.hop = p < .36 ? 9 * Math.sin(PI * p / .36) : 0; const land = p >= .36 ? .07 * Math.exp(-9 * (p - .36)) * Math.sin(30 * (p - .36)) : 0; how.sy = () => 1 - land; }
  else if (up > 0) { const st = track([[0, 1], [.16, .8], [.5, 1.12], [.8, .95], [1, 1]], up); how.sy = () => st; }
  const p = pose(t, how);
  // ---- bill: S slices, each a flat piece on a curve in space (x right, y down, z to the viewer)
  const sy = how.sy ? how.sy(1) : track(SY, t), sx = Math.pow(sy, -.8), hop = (how.hop ?? (t > 5.72 && t < 6.02 ? 11 * Math.sin(PI * (t - 5.72) / .3) : 0)) * c;
  const cupR = 30.8 * c * sx, cupY = foot - hop - 49.6 * c * sy, tilt = 6.4 * c * sx, tall = 31 * c * sy;
  const slices = [], wind = clamp(k / .82), n = o.s, mouth = foot - 100 * c;
  const TRAVEL = 470, TURN = 2 * PI, LAPS = 2, lapLen = 1.12 * TURN * cupR;
  const yb = B.top + B.h, gust = smooth(wind / .28), len = mix(B.h, lapLen, smooth(wind * 1.25));
  const e = wind * wind * (1.9 - .9 * wind), lead = e * (TRAVEL + lapLen);
  const lineAt = (u) => [x0 + 16 * gust * Math.sin(u * .012 + 1), yb - 46 * gust + u, 70];
  const windAt = (u) => { // u: way along the path. 0 = foot of the resting bill, TRAVEL = first touch of the cup, then on round it
    const v = clamp(u / TRAVEL), near = smooth(v), a = u < TRAVEL ? -.9 + (LAPS - .25) * TURN * v * (.62 + .38 * v) : -.9 + (LAPS - .25) * TURN + (u - TRAVEL) / cupR;
    const r = mix(REACH_OUT, cupR, 1 - Math.pow(1 - v, 1.7)), y = mix(yb - 30, cupY, 1 - Math.pow(1 - v, 1.5));
    return [x0 + r * Math.sin(a), y + mix(20, tilt, near) * Math.cos(a), r * Math.cos(a) * (1 + .04 * (1 - v))];
  };
  const pathAt = (u) => { if (u <= 0) return lineAt(u); const m = smooth(u / 110), a = lineAt(u), b = windAt(u); return m >= 1 ? b : [mix(a[0], b[0], m), mix(a[1], b[1], m), mix(a[2], b[2], m)]; };
  const riseAt = (y) => { // y: where this point of the bill rests. It comes up from the cup, thin first, swaying as it climbs
    const z = EASE.out(clamp((inn - .06) / .94)), far = (1 - z), climb = mouth + 26 - (B.top - 30), yy = y + far * climb * 1.32;
    const above = mouth + 8 - yy, live = smooth(1 - (inn - .55) / .45);
    const sway = live * (25 * Math.sin(yy * .0125 + now * 5.2) + 12 * Math.sin(yy * .03 - now * 6)) * smooth(above / 160);
    return { at: [x0 + sway, Math.min(yy, mouth + 8), 60 + live * 34 * Math.sin(yy * .021 + now * 7.5)], wide: mix(smooth(above / 250) * .92 + .08, 1, smooth((inn - .45) / .5)), show: above > 0 };
  };
  // The two long edges are worked out first, so neighbouring slices share their corners and the paper never splits.
  const edgeAt = (s) => {
    const y = B.top + B.h * s;
    if (now < shut) { if (inn >= 1) return { at: [x0, y, 60], W: [1, 0, 0], wide: B.w, show: true }; const m = riseAt(y); return { ...m, W: [1, 0, 0], wide: m.wide * B.w }; }
    const u = lead - (1 - s) * len, z = pathAt(u), flap = gust * (1 - smooth(u / TRAVEL)) * 15 * Math.sin(u * .03 - now * 13), m = smooth(u / 240);
    let W = [Math.cos(m * PI / 2), -Math.sin(m * PI / 2), 0];
    if (u > TRAVEL - 60) { const g = smooth((u - TRAVEL + 60) / 60) * .09; W = [W[0] + g * (z[0] - x0) / cupR, W[1], g * z[2] / cupR]; }
    return { at: [z[0] + flap * .35, z[1], z[2] + flap], W, wide: mix(B.w * mix(1, .42, smooth((u + 230) / 330) * gust), tall, smooth(u / (TRAVEL * .8))), show: true };
  };
  if (now >= R) {
    const cut = Array.from({ length: n + 1 }, (_, j) => { const e = edgeAt(j / n), q = e.wide / 2; return { ...e, l: e.at.map((v, i) => v - e.W[i] * q), r: e.at.map((v, i) => v + e.W[i] * q) }; });
    for (let i = 0; i < n; i++) {
      const p = cut[i], q = cut[i + 1], T = unit(q.at.map((v, j) => v - p.at[j])), W = unit(p.W.map((v, j) => v + q.W[j])), N = unit(cross(W, T));
      const lit = N[2] >= 0 ? clamp(.03 + .42 * (1 - N[2]) + .1 * N[0], 0, .42) : clamp(.1 + .3 * (1 + N[2]), 0, .4), m = p.show && quad(o.paper.w, o.paper.h / n, p.l, p.r, q.r, q.l);
      slices.push({ show: Boolean(m), m, back: N[2] < 0, blank: smooth((k - .62) / .2), dim: inn >= 1 && now < shut ? 0 : lit * (now < shut ? smooth((1 - inn) / .2) : gust), z: Math.round((p.at[2] + q.at[2]) / 2) || 1 });
    }
  }
  const stamp = clamp((k - .8) / .2);
  return { pose: p, box: [-x0 / c, -foot / c, o.w / c, o.h / c], slices, foot, c, load: 1 - smooth((now - R) / .25), open: smooth((up - .3) / .6),
    left: now < R + IN ? 1 : 1 - clamp((now - R - IN) / o.n), stamp: { on: stamp > 0, size: EASE.back(stamp), x: x0, y: cupY + tilt, unit: c * sx, tall: c * sy }, reading: inn >= 1 && now < shut, done: now >= shut + WIND + RISE };
};

const SCENE = `<svg viewBox="-129.500 -262 259 280" fill="none" aria-hidden="true" style="display: block; width: 100%; height: auto; overflow: visible"><path data-p="rear" d="M-0.0 -73.3L-2.7 -73.2L-5.4 -73.2L-8.1 -73.1L-10.7 -72.9L-13.3 -72.7L-15.7 -72.4L-18.0 -72.1L-20.2 -71.8L-22.2 -71.4L-24.0 -71.0L-25.7 -70.6L-27.2 -70.1L-28.4 -69.6L-29.5 -69.1L-30.3 -68.6L-30.9 -68.1L-31.2 -67.5L-31.4 -67.0L-28.0 -31.0L-27.8 -31.5L-27.5 -32.0L-27.0 -32.4L-26.3 -32.9L-25.3 -33.3L-24.2 -33.8L-22.9 -34.2L-21.4 -34.5L-19.8 -34.9L-18.0 -35.2L-16.0 -35.5L-14.0 -35.8L-11.8 -36.0L-9.6 -36.2L-7.2 -36.3L-4.9 -36.4L-2.4 -36.5L-0.0 -36.5ZM31.2 -67.5L30.9 -68.1L30.3 -68.6L29.5 -69.1L28.4 -69.6L27.2 -70.1L25.7 -70.6L24.0 -71.0L22.2 -71.4L20.2 -71.8L18.0 -72.1L15.7 -72.4L13.3 -72.7L10.7 -72.9L8.1 -73.1L5.4 -73.2L2.7 -73.2L0.0 -73.3L0.0 -36.5L2.4 -36.5L4.9 -36.4L7.2 -36.3L9.6 -36.2L11.8 -36.0L14.0 -35.8L16.0 -35.5L18.0 -35.2L19.8 -34.9L21.4 -34.5L22.9 -34.2L24.2 -33.8L25.3 -33.3L26.3 -32.9L27.0 -32.4L27.5 -32.0L27.8 -31.5Z" fill="#6d7275"></path><g data-p="cupback" transform="translate(0.0 0.0) rotate(0.0)"><path data-p="mouth" d="M-34.0 -100.0Q0 -106.0 34.0 -100.0Q0 -91.0 -34.0 -100.0Z" fill="#2b211a"></path></g><g data-p="bean0" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#b5743f"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean1" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#8f5630"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean2" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#a16237"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean3" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#b5743f"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean4" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#8f5630"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean5" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#a16237"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean6" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#b5743f"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="bean7" transform="translate(0.0 -52.0) rotate(0.0) scale(0.00)"><ellipse rx="9" ry="6.400" fill="#a16237"></ellipse><path d="M-8 1.400C-3.500 -3.300 3 3.700 8 -1.400" stroke="#432614" stroke-width="1.700" stroke-linecap="round"></path></g><g data-p="cup" transform="translate(0.0 0.0) rotate(0.0)"><path data-p="body" d="M-34.0 -100.0Q0 -91.0 34.0 -100.0C31.3 -66.7 27.5 -33.3 25.0 -6.0Q24.6 0 19.0 1Q0 3.0 -19.0 1Q-24.6 0 -25.0 -6.0C-27.5 -33.3 -31.3 -66.7 -34.0 -100.0Z" fill="#f2f1ee"></path><path data-p="shade" d="M17.7 -97.0Q27.2 -98.2 34.0 -100.0C31.3 -66.7 27.5 -33.3 25.0 -6.0Q24.6 0 19.0 1L12.5 2Z" fill="#dcdad5"></path></g><g data-p="lid" transform="translate(0.0 -100.0) rotate(0.0) scale(1.000 1)"><rect x="-27" y="-17" width="54" height="16" rx="6" fill="#7b8083"></rect><rect x="-39" y="-7" width="78" height="15" rx="7" fill="#b9bdbf"></rect></g><path data-p="front" d="M-31.4 -67.0L-31.2 -66.5L-30.9 -65.9L-30.3 -65.4L-29.5 -64.9L-28.4 -64.4L-27.2 -63.9L-25.7 -63.4L-24.0 -63.0L-22.2 -62.6L-20.2 -62.2L-18.0 -61.9L-15.7 -61.6L-13.3 -61.3L-10.7 -61.1L-8.1 -60.9L-5.4 -60.8L-2.7 -60.8L0.0 -60.7L2.7 -60.8L5.4 -60.8L8.1 -60.9L10.7 -61.1L13.3 -61.3L15.7 -61.6L18.0 -61.9L20.2 -62.2L22.2 -62.6L24.0 -63.0L25.7 -63.4L27.2 -63.9L28.4 -64.4L29.5 -64.9L30.3 -65.4L30.9 -65.9L31.2 -66.5L31.4 -67.0L31.2 -67.5L27.8 -31.5L28.0 -31.0L27.8 -30.5L27.5 -30.0L27.0 -29.6L26.3 -29.1L25.3 -28.7L24.2 -28.2L22.9 -27.8L21.4 -27.5L19.8 -27.1L18.0 -26.8L16.0 -26.5L14.0 -26.2L11.8 -26.0L9.6 -25.8L7.2 -25.7L4.9 -25.6L2.4 -25.5L0.0 -25.5L-2.4 -25.5L-4.9 -25.6L-7.2 -25.7L-9.6 -25.8L-11.8 -26.0L-14.0 -26.2L-16.0 -26.5L-18.0 -26.8L-19.8 -27.1L-21.4 -27.5L-22.9 -27.8L-24.2 -28.2L-25.3 -28.7L-26.3 -29.1L-27.0 -29.6L-27.5 -30.0L-27.8 -30.5L-28.0 -31.0Z" fill="#26282b"></path><path data-p="edge" d="M-31.4 -67.0L-31.2 -66.5L-30.9 -65.9L-30.3 -65.4L-29.5 -64.9L-28.4 -64.4L-27.2 -63.9L-25.7 -63.4L-24.0 -63.0L-22.2 -62.6L-20.2 -62.2L-18.0 -61.9L-15.7 -61.6L-13.3 -61.3L-10.7 -61.1L-8.1 -60.9L-5.4 -60.8L-2.7 -60.8L0.0 -60.7L2.7 -60.8L5.4 -60.8L8.1 -60.9L10.7 -61.1L13.3 -61.3L15.7 -61.6L18.0 -61.9L20.2 -62.2L22.2 -62.6L24.0 -63.0L25.7 -63.4L27.2 -63.9L28.4 -64.4L29.5 -64.9L30.3 -65.4L30.9 -65.9L31.2 -66.5L31.4 -67.0L31.2 -67.5M27.8 -31.5L28.0 -31.0L27.8 -30.5L27.5 -30.0L27.0 -29.6L26.3 -29.1L25.3 -28.7L24.2 -28.2L22.9 -27.8L21.4 -27.5L19.8 -27.1L18.0 -26.8L16.0 -26.5L14.0 -26.2L11.8 -26.0L9.6 -25.8L7.2 -25.7L4.9 -25.6L2.4 -25.5L0.0 -25.5L-2.4 -25.5L-4.9 -25.6L-7.2 -25.7L-9.6 -25.8L-11.8 -26.0L-14.0 -26.2L-16.0 -26.5L-18.0 -26.8L-19.8 -27.1L-21.4 -27.5L-22.9 -27.8L-24.2 -28.2L-25.3 -28.7L-26.3 -29.1L-27.0 -29.6L-27.5 -30.0L-27.8 -30.5L-28.0 -31.0" stroke="#84898c" stroke-width="1.100" stroke-linejoin="round"></path><path data-p="word" d="M6.93 -39.69L5.49 -40.36L4.77 -41.44L4.45 -43.01L4.61 -44.45L4.89 -45.16L5.24 -45.82L6.01 -46.48L7.43 -46.38L8.76 -46.29L10.12 -45.83L10.59 -44.32L10.53 -42.75L10.17 -41.52L9.63 -40.66L8.78 -40.07L7.98 -39.72L6.93 -39.69ZM14.07 -40.21L12.89 -40.72L12.55 -41.33L12.30 -42.72L12.52 -46.61L13.60 -47.09L13.91 -47.14L14.02 -46.97L13.89 -42.79L13.99 -42.27L14.28 -42.02L14.63 -41.97L15.10 -42.09L15.35 -42.38L15.63 -43.21L15.83 -47.21L16.20 -47.48L17.18 -47.69L17.21 -47.13L17.00 -43.33L16.76 -42.08L16.37 -41.19L15.54 -40.50L14.84 -40.35L14.07 -40.21ZM-26.85 -43.16L-26.96 -44.16L-27.44 -49.95L-27.38 -50.09L-26.75 -49.90L-26.13 -49.61L-25.45 -49.33L-25.18 -49.13L-24.91 -48.63L-24.68 -47.66L-24.67 -47.01L-24.76 -46.28L-24.90 -46.12L-24.63 -45.57L-24.32 -44.53L-24.31 -43.46L-24.41 -42.89L-24.61 -42.60L-25.06 -42.46L-25.70 -42.69L-26.30 -42.92L-26.85 -43.16ZM-22.62 -41.79L-22.67 -41.91L-22.78 -42.75L-23.16 -48.37L-22.73 -48.53L-22.09 -48.49L-21.48 -48.47L-20.84 -48.38L-20.18 -48.28L-19.91 -48.08L-19.80 -47.90L-19.72 -46.70L-19.86 -46.48L-20.87 -46.66L-21.88 -46.87L-21.96 -46.69L-21.92 -46.17L-21.87 -46.03L-20.85 -45.76L-19.84 -45.50L-19.75 -44.06L-20.10 -44.00L-20.94 -44.16L-21.70 -44.31L-21.77 -44.05L-21.72 -43.38L-21.39 -43.17L-20.47 -42.97L-19.57 -42.79L-19.40 -42.61L-19.36 -41.20L-19.51 -41.12L-20.60 -41.33L-21.64 -41.55L-22.62 -41.79ZM-17.78 -40.87L-17.85 -41.06L-17.73 -41.73L-17.17 -44.53L-16.53 -47.31L-16.08 -47.49L-14.77 -47.29L-13.70 -43.82L-12.57 -40.33L-12.69 -40.22L-13.84 -40.34L-14.02 -40.44L-14.36 -41.38L-14.49 -41.48L-15.77 -41.63L-16.23 -41.68L-16.47 -40.82L-16.68 -40.70L-17.78 -40.87ZM-10.82 -40.11L-10.92 -41.11L-11.12 -46.65L-11.00 -46.84L-9.70 -46.97L-9.44 -46.83L-8.39 -44.93L-7.41 -43.04L-7.28 -43.11L-7.37 -46.75L-5.81 -46.68L-5.61 -39.96L-5.68 -39.82L-6.47 -39.85L-7.33 -39.89L-8.30 -41.77L-9.34 -43.66L-9.47 -43.61L-9.36 -40.15L-9.48 -39.97L-10.82 -40.11ZM-3.05 -39.72L-3.19 -39.87L-3.19 -46.55L-2.92 -46.64L-1.53 -46.30L-1.52 -44.32L-1.31 -44.12L-0.28 -44.13L0.69 -44.14L0.83 -44.26L0.90 -46.41L2.36 -46.56L2.57 -46.45L2.51 -39.76L1.22 -39.65L0.88 -39.77L0.82 -42.15L0.69 -42.38L-0.34 -42.38L-1.30 -42.38L-1.51 -42.14L-1.50 -39.79L-1.63 -39.67L-3.05 -39.72ZM18.90 -41.05L18.80 -41.17L19.22 -47.83L19.28 -47.97L20.53 -48.25L20.62 -48.13L21.24 -46.44L21.82 -44.74L22.13 -48.42L22.42 -48.62L23.17 -48.57L23.13 -47.49L22.67 -41.89L22.57 -41.75L21.59 -41.54L21.06 -43.17L20.50 -44.80L20.31 -44.94L20.07 -41.40L19.97 -41.23L18.90 -41.05ZM24.25 -42.22L24.18 -42.33L24.74 -48.84L25.47 -49.17L26.15 -49.50L26.59 -49.39L26.96 -49.50L27.13 -49.13L27.25 -48.38L27.20 -46.88L27.00 -45.17L26.86 -44.58L26.60 -43.81L26.33 -43.26L25.80 -42.72L25.06 -42.47L24.25 -42.22ZM8.03 -41.50L8.71 -42.19L8.92 -42.66L8.96 -44.07L8.52 -44.99L7.67 -45.29L7.20 -45.21L6.58 -44.71L6.29 -43.84L6.27 -42.69L6.46 -42.07L6.71 -41.65L7.37 -41.40L8.03 -41.50ZM-25.38 -44.28L-25.26 -44.55L-25.30 -44.94L-25.50 -45.35L-25.91 -45.50L-26.33 -45.66L-26.38 -45.58L-26.30 -44.60L-25.85 -44.44L-25.38 -44.28ZM25.75 -44.39L26.06 -44.69L26.29 -45.23L26.45 -46.33L26.46 -47.56L26.24 -47.95L25.57 -47.85L25.48 -47.61L25.21 -44.31L25.34 -44.21L25.75 -44.39ZM-14.99 -43.31L-15.01 -43.81L-15.50 -45.30L-15.61 -45.15L-15.87 -43.47L-14.99 -43.31ZM-25.63 -46.90L-25.54 -47.07L-25.57 -47.39L-25.67 -47.83L-26.15 -48.01L-26.58 -48.19L-26.60 -48.08L-26.53 -47.34L-26.49 -47.20L-26.07 -47.05L-25.63 -46.90Z" fill="#ffffff"></path></svg>`;
const CSS = `.bean-load{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;overflow:auto;background:#0e0e0f;color:#fff;text-align:center;opacity:0;transition:opacity .2s}
.bean-load.on{opacity:1}.bean-load>div:first-child{width:min(280px,72vw);margin-top:-14vh}
.bean-load b{display:block;font-size:20px;font-weight:600}.bean-load p{margin:2px 0 0;color:#b9bdbf}
.bean-load button{min-height:48px;padding:0 20px;border:1px solid rgba(255,255,255,.34);border-radius:18px;background:transparent;color:#fff;font:inherit;font-size:16px;font-weight:500;cursor:pointer}
.bean-load button:focus-visible{outline:3px solid #f0b45a;outline-offset:2px}
.bean-load.bill{overflow:hidden}.bean-load.bill>.bill-cup{position:absolute;inset:0;width:auto;margin:0}.bean-load.bill>.bill-cup>svg{position:absolute;inset:0;width:100%!important;height:100%!important}
.bean-load.bill>[role=status]{position:absolute;left:24px;right:24px}
.bill-slice{position:absolute;left:0;top:0;transform-origin:0 0;visibility:hidden;color:#0e0e0f;text-align:left}.bill-slice>div{position:absolute;inset:0 0 -1px;overflow:hidden}.bill-slice>div>div{position:absolute;left:0}.bill-slice>u{position:absolute;inset:-.5px -.5px -1.5px;opacity:0}
.bill-paper{position:relative;box-sizing:border-box;padding:24px 22px 18px;display:flex;flex-direction:column;background:#fff;border-radius:10px 10px 0 0;font-size:15px;line-height:1.5}
.bill-paper .logo{width:150px;height:24px;display:block;margin:0 auto;color:#0e0e0f}.bill-paper h2{margin:14px 0 0;font-size:17px;font-weight:600;line-height:1.5;text-align:center}
.bill-paper .sum{display:flex;align-items:baseline;justify-content:center;gap:10px;font-size:24px;font-weight:600}.bill-paper .sum b{display:inline;font:700 100px/1.08 var(--num,inherit);font-variant-numeric:tabular-nums}
.bill-paper hr{width:100%;margin:12px 0 6px;border:0;border-top:2px dashed #d5d3ce}.bill-paper p{margin:6px 0 0;display:flex;justify-content:space-between;gap:16px;color:#5d6163}.bill-paper p b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font-size:15px;font-weight:500;color:#0e0e0f;text-align:right}
.bill-paper .go{height:60px;margin-top:auto;padding:0 12px 0 22px;display:flex;align-items:center;justify-content:space-between;border-radius:18px;background:#0e0e0f;color:#fff;font-size:18px;font-weight:600}.bill-paper .go span{position:relative;width:40px;height:40px;display:grid;place-items:center;font:700 17px/1 var(--num,inherit)}.bill-paper .go svg{position:absolute;inset:0;transform:rotate(-90deg)}
.bill-stamp{position:absolute;left:0;top:0;width:80px;height:36px;margin:-18px 0 0 -40px;display:grid;place-items:center;z-index:200;color:#0e0e0f;font:700 23px/1 var(--num,inherit);white-space:nowrap;visibility:hidden}
.bean-load .bill-close{position:absolute;z-index:300;padding:0;border:0;border-radius:10px;background:transparent}`;
const PAPER = { w: 306, h: 476 }, SLICES = 34, SEEN = 1.9; // SEEN: the cup has opened and its ribbon is up, so the bill can come out
const billPaper = (o) => {
  const paper = document.createElement('div');
  paper.innerHTML = `<div class="bill-paper" style="width:${PAPER.w}px;height:${PAPER.h - 14}px"><svg class="logo" aria-hidden="true"><use href="${o.logo}"/></svg><h2></h2><span class="sum"><b></b><i style="font-style:normal"></i></span><hr><span class="go"><i style="font-style:normal"></i><span><svg width="40" height="40" viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="17" stroke="#45494d" stroke-width="3"/><circle cx="20" cy="20" r="17" stroke="#f0b45a" stroke-width="3" stroke-linecap="round" pathLength="100" style="stroke-dasharray:var(--left) 200"/></svg><em style="position:relative;font-style:normal"></em></span></span></div>
<svg viewBox="0 0 306 14" preserveAspectRatio="none" style="display:block;width:${PAPER.w}px;height:14px;margin-top:-1px"><path d="M0 0H306V6L297 13L288 6L279 13L270 6L261 13L252 6L243 13L234 6L225 13L216 6L207 13L198 6L189 13L180 6L171 13L162 6L153 13L144 6L135 13L126 6L117 13L108 6L99 13L90 6L81 13L72 6L63 13L54 6L45 13L36 6L27 13L18 6L9 13L0 6Z" fill="#fff"/></svg>`;
  const set = (query, text) => { paper.querySelector(query).textContent = text; };
  set('h2', o.title); set('.sum b', o.points); set('.sum i', o.unit); set('.go i', o.go);
  for (const [name, value] of o.rows) { const row = document.createElement('p'), say = document.createElement('span'), is = document.createElement('b'); say.textContent = name; is.textContent = value; row.append(say, is); paper.querySelector('.go').before(row); }
  return paper;
};
const START = .75, LOOP_END = 3.9, STOP = 6.2, QUICK = 3.6, WAIT = 300, SKIP_AFTER = 4000;
window.BeanLoader = function () {
  let box = null, wait = 0, skip = 0, frame = 0, time = 0, last = 0, ending = false, quick = false, act = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const remove = (now) => {
    clearTimeout(wait); clearTimeout(skip); cancelAnimationFrame(frame);
    const old = box; box = null; act = null; if (!old) return;
    if (now) { old.remove(); return; }
    old.classList.remove('on'); old.style.pointerEvents = 'none'; setTimeout(() => old.remove(), 220);
  };
  const tick = (now) => {
    if (!box || act) return;
    const step = Math.min(.05, (now - last) / 1000); last = now;
    time += step * (quick ? QUICK : ending ? 2.4 : 1);
    if (!ending) while (time >= LOOP_END) { time -= SPIN; quick = false; } // keep circling until the page says it is ready
    if (ending && time >= STOP) { draw(box.querySelector('svg'), pose(0)); remove(); return; }
    draw(box.querySelector('svg'), pose(time)); frame = requestAnimationFrame(tick);
  };
  const open = (title, note, onSkip) => {
    if (!document.getElementById('bean-load-css')) { const style = document.createElement('style'); style.id = 'bean-load-css'; style.textContent = CSS; document.head.append(style); }
    box = document.createElement('div'); box.className = 'bean-load'; box.innerHTML = '<div>' + SCENE + '</div><div role="status"><b></b><p></p></div>';
    box.querySelector('b').textContent = title; box.querySelector('p').textContent = note || '';
    document.body.append(box); const here = box; requestAnimationFrame(() => here.classList.add('on'));
    if (onSkip) skip = setTimeout(() => { if (box !== here) return; const button = document.createElement('button'); button.type = 'button'; button.textContent = 'ทำอย่างอื่นก่อน'; button.onclick = () => { remove(); onSkip(); }; here.append(button); }, SKIP_AFTER);
    time = START; last = performance.now(); ending = false;
    if (!calm.matches) frame = requestAnimationFrame(tick);
  };
  // The answer is in: the bill comes up out of the cup, waits o.seconds (or a tap), then winds round the cup.
  const bill = (o) => {
    clearTimeout(wait); clearTimeout(skip); cancelAnimationFrame(frame);
    if (!box) open(...o.loading); cancelAnimationFrame(frame);
    const here = box, host = here.firstElementChild, svg = host.querySelector('svg'), said = here.querySelector('[role=status]'), still = calm.matches;
    here.querySelector(':scope>button')?.remove(); said.removeAttribute('aria-hidden');
    const was = svg.getBoundingClientRect(), base = was.width / 259, foot = was.top + 262 * base, sayTop = said.getBoundingClientRect().top;
    host.className = 'bill-cup'; here.classList.add('bill'); said.style.top = sayTop + 'px';
    const paper = billPaper(o), counts = [], slices = Array.from({ length: SLICES }, (_, i) => {
      const slice = document.createElement('div'), clip = document.createElement('div'), copy = paper.cloneNode(true);
      slice.className = 'bill-slice'; slice.setAttribute('aria-hidden', 'true'); slice.style.width = PAPER.w + 'px'; slice.style.height = PAPER.h / SLICES + 'px';
      copy.style.top = -i * PAPER.h / SLICES + 'px'; clip.append(copy); slice.append(clip, document.createElement('u')); counts.push(copy.querySelector('em')); return slice;
    });
    const stamp = document.createElement('div'); stamp.className = 'bill-stamp'; stamp.setAttribute('aria-hidden', 'true'); stamp.innerHTML = '<span></span>'; stamp.firstChild.textContent = '+' + o.points;
    // While it is being read the bill is one piece, so no hairline shows between the slices.
    const whole = document.createElement('div'), sheet = paper.cloneNode(true);
    whole.className = 'bill-slice bill-whole'; whole.setAttribute('aria-hidden', 'true'); whole.style.width = PAPER.w + 'px'; whole.style.height = PAPER.h + 'px'; whole.style.zIndex = 61;
    whole.append(document.createElement('div')); whole.firstChild.append(sheet); counts.push(sheet.querySelector('em'));
    host.append(...slices, whole, stamp);
    let now = ending || quick ? SEEN : Math.max(0, time - START), shut = null, left = -1, button = null, wound, finished, stage = 0;
    const ready = still ? 0 : Math.max(now, SEEN), mine = act = { wound: new Promise((done) => { wound = done; }), finished: new Promise((done) => { finished = done; }) };
    if (still) now = IN;
    ending = quick = false; last = performance.now();
    const close = () => { if (shut === null && now >= ready + IN) { shut = now; button.remove(); } };
    const paint = () => {
      const w = here.clientWidth, h = here.clientHeight, room = h - 46 - 100 * base - 64, k = clamp(Math.min((w - 40) / PAPER.w, room / PAPER.h), .4, 1);
      const size = { w: PAPER.w * k, h: PAPER.h * k, top: 24 + Math.max(0, room - PAPER.h * k) * .45 };
      const s = billAct(still && shut !== null ? shut + WIND + RISE + .89 : now, { ready, close: shut, n: o.seconds, w, h, s: SLICES, base, foot, bill: size, paper: PAPER });
      svg.setAttribute('viewBox', s.box.map((v) => v.toFixed(3)).join(' ')); draw(svg, s.pose);
      slices.forEach((el, i) => {
        const q = s.slices[i];
        if (!q || !q.show || s.reading) { el.style.visibility = 'hidden'; return; }
        const face = q.blank > 0 ? Math.round(255 * (1 - q.dim)) : 20, dim = el.lastElementChild;
        el.style.visibility = 'visible'; el.style.transform = q.m; el.style.zIndex = q.z;
        dim.style.background = q.back ? '#d8d4cb' : `rgb(${face},${face},${face})`; dim.style.opacity = q.back ? 1 : Math.max(q.blank, q.dim).toFixed(3);
      });
      whole.style.visibility = s.reading ? 'visible' : 'hidden';
      if (s.reading) whole.style.transform = `translate(${((w - size.w) / 2).toFixed(2)}px,${size.top.toFixed(2)}px) scale(${k.toFixed(4)})`;
      host.style.setProperty('--left', (100 * s.left).toFixed(1));
      const count = Math.max(1, Math.ceil(s.left * o.seconds - .001)), mark = s.stamp;
      if (count !== left) { left = count; for (const el of counts) el.textContent = count; }
      stamp.style.visibility = mark.on ? 'visible' : 'hidden';
      if (mark.on) stamp.style.transform = `translate(${mark.x.toFixed(1)}px,${mark.y.toFixed(1)}px) scale(${(mark.unit * mark.size).toFixed(3)},${(mark.tall * mark.size).toFixed(3)})`;
      if (stage === 0) said.style.opacity = s.load; // the words of the loader go as the bill comes
      if (stage === 0 && s.reading) {
        stage = 1; button = document.createElement('button'); button.type = 'button'; button.className = 'bill-close';
        button.setAttribute('aria-label', [o.title, o.points, o.unit, o.go].join(' ')); button.onclick = close;
        Object.assign(button.style, { left: (w - size.w) / 2 + 'px', top: size.top + 'px', width: size.w + 'px', height: size.h + 'px' });
        here.append(button); said.querySelector('b').textContent = [o.title, o.points, o.unit].join(' '); said.querySelector('p').textContent = ''; // read out, not seen
      }
      if (stage === 1 && s.open > 0) { stage = 2; said.style.top = h * .56 + 40 + 'px'; [said.querySelector('b').textContent, said.querySelector('p').textContent] = o.opening; }
      if (stage === 2) said.style.opacity = s.open;
    };
    const run = (time) => {
      if (box !== here || act !== mine) return;
      now += Math.min(.05, Math.max(0, time - last) / 1000); last = time;
      if (stage === 1 && now >= ready + IN + o.seconds) close();
      paint();
      if (shut !== null && (still || now >= shut + WIND)) wound();
      if (shut !== null && (still || now >= shut + WIND + RISE)) finished();
      frame = requestAnimationFrame(run);
    };
    paint(); frame = requestAnimationFrame(run);
    return mine;
  };
  return {
    bill,
    show(title, note, options = {}) { remove(true); quick = Boolean(options.quick) && !calm.matches; wait = setTimeout(() => open(title, note, options.onSkip), calm.matches ? Math.max(WAIT, options.wait ?? 0) : options.wait ?? WAIT); },
    hide(now = false) { if (!box || now || act || calm.matches || time < POP && !quick) remove(now); else { clearTimeout(skip); box.querySelector('button')?.remove(); ending = true; } }
  };
};
window.BeanLoader.pose = pose;
// The same loop inside a page (no overlay): const stop = BeanLoader.mount(node); stop();
window.BeanLoader.mount = function (host) {
  host.innerHTML = SCENE;
  const svg = host.querySelector('svg'), started = performance.now();
  let frame = 0;
  const run = (now) => { draw(svg, pose(((now - started) / 1000) % T)); frame = requestAnimationFrame(run); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw(svg, pose(0)); else frame = requestAnimationFrame(run);
  return () => { cancelAnimationFrame(frame); host.replaceChildren(); };
};
// The scan button turns into the cup and its circle of beans opens the camera. scan = the button and page size, see scene().
// const act = BeanLoader.scan(node, scan); act.skip() jumps to the end.
window.BeanLoader.scan = function (host, scan) {
  host.innerHTML = SCENE;
  const svg = host.querySelector('svg');
  let from = null, skip = false;
  const step = (time) => {
    from ??= time;
    const s = scene(skip ? 99 : (time - from) / 1000, scan);
    svg.setAttribute('viewBox', s.box.map((v) => v.toFixed(3)).join(' ')); draw(svg, s.pose); scan.frame(s.view);
    if (s.view.end) { host.replaceChildren(); scan.done(); } else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return { skip() { skip = true; } };
};
})();
