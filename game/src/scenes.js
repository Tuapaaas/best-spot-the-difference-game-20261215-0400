// Twin Lanterns — five hand-built procedural scenes.
// Every scene is painted by one function; the right-hand panel calls it
// with alt=true, which flips exactly seven details. Ambient motion uses
// the same clock and the same seeded positions on both panels, so the
// panels stay identical apart from those seven differences.

export const PW = 560, PH = 550;

function rng(seed) {
  let s = (Math.imul(seed + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

class P {
  constructor(ctx) { this.x = ctx; }
  grad(y0, y1, stops) { const g = this.x.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
  rect(x, y, w, h, f) { this.x.fillStyle = f; this.x.fillRect(x, y, w, h); }
  rr(x, y, w, h, r, f) { const c = this.x; c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); }
  circ(x, y, r, f) { const c = this.x; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); }
  ell(x, y, rx, ry, f, rot = 0) { const c = this.x; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = f; c.fill(); }
  poly(pts, f) { const c = this.x; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fillStyle = f; c.fill(); }
  line(x1, y1, x2, y2, w, f) { const c = this.x; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
  arc(x, y, r, a0, a1, w, f) { const c = this.x; c.beginPath(); c.arc(x, y, r, a0, a1); c.strokeStyle = f; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
  glow(x, y, r, color, a = 0.55) {
    const g = this.x.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    this.x.save(); this.x.globalAlpha = a; this.x.fillStyle = g;
    this.x.fillRect(x - r, y - r, r * 2, r * 2); this.x.restore();
  }
  text(s, x, y, size, f, align = 'center', weight = 700, font = 'Georgia,serif') {
    const c = this.x; c.fillStyle = f; c.textAlign = align; c.textBaseline = 'middle';
    c.font = `${weight} ${size}px ${font}`; c.fillText(s, x, y);
  }
  stars(seed, n, ymax, t, color = '#ffffff') {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * PW, y = r() * ymax, s = 0.8 + r() * 1.9, ph = r() * 7;
      this.x.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.3 + ph));
      this.circ(x, y, s, color);
    }
    this.x.globalAlpha = 1;
  }
  cloud(x, y, s, f, a = 0.9) {
    this.x.save(); this.x.globalAlpha = a;
    this.ell(x, y, 46 * s, 17 * s, f); this.ell(x - 30 * s, y + 5 * s, 32 * s, 13 * s, f);
    this.ell(x + 32 * s, y + 5 * s, 34 * s, 14 * s, f); this.ell(x + 4 * s, y - 11 * s, 30 * s, 15 * s, f);
    this.x.restore();
  }
  lantern(x, y, s, body, lit, t, ph = 0) {
    if (lit) this.glow(x, y, 52 * s, 'rgba(255,190,90,0.85)', 0.5 + 0.12 * Math.sin(t * 5 + ph));
    this.line(x, y - 26 * s, x, y - 14 * s, 3 * s, '#2b2118');
    this.rr(x - 13 * s, y - 15 * s, 26 * s, 30 * s, 9 * s, body);
    this.rr(x - 15 * s, y - 19 * s, 30 * s, 7 * s, 3 * s, '#3a2a1a');
    this.rr(x - 15 * s, y + 12 * s, 30 * s, 7 * s, 3 * s, '#3a2a1a');
    if (lit) this.ell(x, y, 6 * s, 9 * s, '#ffe9a8');
    this.line(x, y + 19 * s, x, y + 30 * s, 2.5 * s, '#c0392b');
    this.circ(x, y + 33 * s, 3.5 * s, '#e8b64c');
  }
  tree(x, y, s, dark, mid) {
    this.poly([[x - 7 * s, y], [x + 7 * s, y], [x + 3 * s, y - 70 * s], [x - 3 * s, y - 70 * s]], '#3a2a20');
    for (let i = 0; i < 4; i++) {
      const w = (58 - i * 11) * s, yy = y - (52 + i * 34) * s;
      this.poly([[x - w, yy], [x + w, yy], [x, yy - 62 * s]], i % 2 ? mid : dark);
    }
  }
  bottle(x, y, w, h, f) {
    this.rr(x - w / 2, y - h, w, h, 5, f);
    this.rect(x - w / 5, y - h - 12, w * 0.4, 14, f);
    this.rect(x - w / 4, y - h - 17, w / 2, 6, '#8a6a42');
    this.rr(x - w / 2 + 3, y - h + 6, 5, h - 16, 2, 'rgba(255,255,255,0.45)');
  }
  cat(x, y, s, f, tailUp = true) {
    this.ell(x, y, 26 * s, 15 * s, f);
    this.circ(x + 24 * s, y - 13 * s, 13 * s, f);
    this.poly([[x + 14 * s, y - 22 * s], [x + 19 * s, y - 36 * s], [x + 25 * s, y - 23 * s]], f);
    this.poly([[x + 26 * s, y - 23 * s], [x + 34 * s, y - 35 * s], [x + 36 * s, y - 20 * s]], f);
    if (tailUp) this.arc(x - 30 * s, y - 8 * s, 17 * s, Math.PI * 0.9, Math.PI * 1.9, 6 * s, f);
    else this.line(x - 24 * s, y + 6 * s, x - 52 * s, y + 10 * s, 6 * s, f);
    this.circ(x + 28 * s, y - 14 * s, 2.2 * s, '#ffd76a');
  }
}

/* ---------------- 1 · Harbor Dawn ---------------- */
function harbor(p, alt, t) {
  p.rect(0, 0, PW, PH, p.grad(0, PH, [[0, '#2e4a7a'], [0.42, '#e8875a'], [0.62, '#f7c873'], [1, '#274b63']]));
  p.stars(11, 40, 150, t);
  // sun (diff: smaller + paler on the right)
  const sunR = alt ? 30 : 40;
  p.glow(392, 238, 130, 'rgba(255,180,90,0.9)', 0.65);
  p.circ(392, 238, sunR, alt ? '#f2d492' : '#ffd76a');
  p.circ(392, 238, sunR * 0.78, alt ? '#f7e3ae' : '#ffe9a8');
  const drift = Math.sin(t * 0.11) * 10;
  p.cloud(120 + drift, 82, 1.0, '#f4c9a8', 0.85); p.cloud(430 - drift, 58, 0.8, '#eeb894', 0.8);
  p.cloud(288 + drift * 0.6, 128, 0.65, '#f7d7b4', 0.75);
  // hills
  p.poly([[0, 300], [90, 238], [190, 292], [300, 252], [430, 300], [560, 262], [560, 340], [0, 340]], '#3d5a74');
  p.poly([[0, 322], [130, 276], [270, 318], [410, 284], [560, 320], [560, 360], [0, 360]], '#2c4356');
  // sea
  p.rect(0, 336, PW, 214, p.grad(336, PH, [[0, '#e8a05c'], [0.25, '#4d7d99'], [1, '#1d3d55']]));
  for (let i = 0; i < 46; i++) {
    const r = rng(700 + i), y = 348 + r() * 150, w = 14 + r() * 42;
    const x = (r() * PW + Math.sin(t * 0.9 + i) * 7 + PW) % PW;
    p.x.globalAlpha = 0.16 + r() * 0.3;
    p.line(x, y, x + w, y, 2.4, i % 3 ? '#ffe0ae' : '#bfe0ee');
  }
  p.x.globalAlpha = 1;
  // sun path on water
  for (let i = 0; i < 12; i++) { const y = 344 + i * 13, w = 26 + i * 7; p.x.globalAlpha = 0.35; p.line(392 - w / 2 + Math.sin(t * 2 + i * 1.7) * 5, y, 392 + w / 2, y, 3.4, '#ffd76a'); }
  p.x.globalAlpha = 1;
  // lighthouse (diff: stripe colour)
  p.poly([[52, 352], [118, 352], [104, 196], [66, 196]], '#f3ead8');
  p.poly([[61, 300], [109, 300], [105, 262], [65, 262]], alt ? '#2e7d8c' : '#c0392b');
  p.poly([[65, 236], [105, 236], [103, 210], [67, 210]], alt ? '#2e7d8c' : '#c0392b');
  p.rr(60, 168, 50, 30, 4, '#33414f');
  p.glow(85, 183, 58, 'rgba(255,220,130,0.95)', 0.75);
  p.circ(85, 183, 11, '#ffe9a8');
  p.poly([[54, 168], [116, 168], [85, 140]], '#24313f');
  p.rr(76, 316, 18, 36, 7, '#33414f');
  p.circ(85, 244, 7, '#ffe9a8');
  // rocks
  p.poly([[18, 378], [70, 348], [140, 356], [168, 384], [30, 392]], '#22384a');
  p.poly([[120, 388], [180, 366], [228, 388], [150, 400]], '#2c465c');
  // big boat (diff: sail colour)
  const bob = Math.sin(t * 1.1) * 3;
  p.line(318, 300 + bob, 318, 404 + bob, 5, '#4a3421');
  p.poly([[324, 308 + bob], [324, 396 + bob], [386, 396 + bob]], alt ? '#7fb069' : '#f3ead8');
  p.poly([[312, 318 + bob], [312, 396 + bob], [262, 396 + bob]], alt ? '#a7c98b' : '#e8dcc2');
  p.poly([[318, 300 + bob], [348, 308 + bob], [318, 318 + bob]], '#c0392b');
  p.poly([[246, 404 + bob], [402, 404 + bob], [378, 434 + bob], [270, 434 + bob]], '#7a4a2b');
  p.rect(246, 400 + bob, 156, 8, '#96603a');
  p.circ(300, 419 + bob, 6, '#ffd76a'); p.circ(330, 419 + bob, 6, '#ffd76a'); p.circ(360, 419 + bob, 6, '#ffd76a');
  // small boat
  const bob2 = Math.sin(t * 1.3 + 2) * 2.5;
  p.line(478, 368 + bob2, 478, 430 + bob2, 4, '#4a3421');
  p.poly([[483, 374 + bob2], [483, 426 + bob2], [522, 426 + bob2]], '#f7d7b4');
  p.poly([[442, 432 + bob2], [528, 432 + bob2], [512, 452 + bob2], [456, 452 + bob2]], '#5d7d8c');
  // gulls (diff: one gull missing)
  const gull = (x, y, s) => { const f = Math.sin(t * 6 + x) * 4 * s; p.arc(x - 11 * s, y + f, 12 * s, Math.PI * 1.15, Math.PI * 1.85, 3 * s, '#24313f'); p.arc(x + 11 * s, y + f, 12 * s, Math.PI * 1.15, Math.PI * 1.85, 3 * s, '#24313f'); };
  gull(178, 96, 1); gull(232, 72, 0.8); if (!alt) gull(478, 118, 1.05); gull(520, 84, 0.7);
  // buoy (diff: colour)
  const bb = Math.sin(t * 1.6) * 3;
  p.poly([[168, 470 + bb], [196, 470 + bb], [188, 446 + bb], [176, 446 + bb]], alt ? '#e8b64c' : '#c0392b');
  p.rect(174, 456 + bb, 16, 6, '#f3ead8'); p.circ(182, 442 + bb, 5, '#ffd76a');
  p.ell(182, 476 + bb, 30, 6, 'rgba(255,255,255,0.25)');
  // dock foreground
  p.rect(0, 486, PW, 64, '#4a3421');
  for (let i = 0; i < 9; i++) p.rect(i * 64 + 3, 486, 58, 64, i % 2 ? '#5a4028' : '#523a24');
  p.rect(0, 486, PW, 7, '#6e4f30');
  // crates & barrel (diff: barrel missing)
  p.rr(36, 438, 52, 50, 3, '#96603a'); p.line(36, 438, 88, 488, 4, '#7a4a2b'); p.line(88, 438, 36, 488, 4, '#7a4a2b');
  p.rr(58, 402, 44, 38, 3, '#a9713f'); p.line(58, 402, 102, 440, 4, '#7a4a2b'); p.line(102, 402, 58, 440, 4, '#7a4a2b');
  if (!alt) { p.rr(452, 436, 42, 52, 9, '#7a4a2b'); p.rect(452, 448, 42, 6, '#4a3421'); p.rect(452, 468, 42, 6, '#4a3421'); p.ell(473, 437, 21, 6, '#96603a'); }
  // dock lantern post (diff: unlit)
  p.rect(516, 392, 7, 96, '#33414f'); p.line(519, 392, 492, 392, 6, '#33414f');
  p.lantern(490, 414, 0.95, '#e8875a', !alt, t, 1);
  // rope coil + fish basket
  p.arc(150, 512, 22, 0, 7, 6, '#c9a86a'); p.arc(150, 512, 13, 0, 7, 5, '#b8945a');
  p.poly([[238, 488], [292, 488], [284, 518], [246, 518]], '#8a6a42');
  p.ell(258, 486, 15, 7, '#bfe0ee', -0.4); p.ell(276, 484, 14, 7, '#8fc3d9', 0.3);
}

/* ---------------- 2 · Alchemist's Workshop ---------------- */
function workshop(p, alt, t) {
  p.rect(0, 0, PW, PH, p.grad(0, PH, [[0, '#3b2d4a'], [0.7, '#4a3550'], [1, '#2c2038']]));
  for (let i = 0; i < 7; i++) p.rect(0, i * 80 + 40, PW, 2, 'rgba(0,0,0,0.16)');
  // arched window + moon (diff: extra star cluster -> moon crescent flip)
  p.rr(392, 42, 128, 196, 60, '#1c2745');
  p.rr(402, 52, 108, 176, 50, p.grad(52, 228, [[0, '#16233f'], [1, '#33507a']]));
  p.stars(31, 26, 210, t);
  p.glow(472, 104, 62, 'rgba(220,232,255,0.8)', 0.5);
  p.circ(472, 104, 27, '#f2ead2');
  if (alt) p.circ(488, 96, 23, '#22355a'); else p.circ(456, 96, 23, '#22355a');
  p.line(456, 52, 456, 228, 6, '#2c2038'); p.line(402, 140, 510, 140, 6, '#2c2038');
  p.rr(384, 232, 144, 12, 4, '#5a4028');
  // shelves with bottles (diff: one bottle missing)
  const shelf = (y) => { p.rect(34, y, 300, 10, '#5a4028'); p.poly([[48, y + 10], [48, y + 34], [74, y + 10]], '#4a3421'); p.poly([[296, y + 10], [296, y + 34], [322, y + 10]], '#4a3421'); };
  shelf(150); shelf(252);
  const cols = ['#7fb069', '#e8875a', '#5d9ec4', '#c46a9e', '#e8b64c', '#8a7fd6'];
  for (let i = 0; i < 6; i++) p.bottle(62 + i * 46, 150, 26, 44 + (i % 3) * 12, cols[i]);
  for (let i = 0; i < 6; i++) { if (alt && i === 3) continue; p.bottle(62 + i * 46, 252, 24, 40 + ((i + 1) % 3) * 11, cols[(i + 2) % 6]); }
  // hanging herbs (diff: bundle missing)
  p.line(30, 30, 360, 30, 3, '#8a6a42');
  const herb = (x) => { p.line(x, 30, x, 58, 2.5, '#c9a86a'); for (let i = 0; i < 6; i++) p.ell(x + (i % 3 - 1) * 9, 72 + Math.floor(i / 3) * 18, 8, 16, i % 2 ? '#5d8a4a' : '#7fb069', (i % 3 - 1) * 0.5); };
  herb(76); herb(150); if (!alt) herb(224); herb(298);
  // wall clock (diff: hands time)
  p.circ(356, 92, 38, '#5a4028'); p.circ(356, 92, 31, '#f3ead8');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.circ(356 + Math.sin(a) * 25, 92 - Math.cos(a) * 25, 2.2, '#4a3421'); }
  const ha = alt ? 2.6 : 5.2, ma = alt ? 0.6 : 3.9;
  p.line(356, 92, 356 + Math.sin(ha) * 16, 92 - Math.cos(ha) * 16, 5, '#33414f');
  p.line(356, 92, 356 + Math.sin(ma) * 24, 92 - Math.cos(ma) * 24, 3.5, '#c0392b');
  p.circ(356, 92, 4, '#33414f');
  // floor
  p.rect(0, 470, PW, 80, '#33241c');
  for (let i = 0; i < 8; i++) p.rect(i * 72 + 2, 470, 68, 80, i % 2 ? '#3d2b20' : '#37271e');
  p.ell(280, 512, 190, 30, '#6a3a4a'); p.ell(280, 512, 160, 22, '#7d4658'); p.ell(280, 512, 120, 15, '#6a3a4a');
  // work table
  p.rect(56, 392, 448, 16, '#6e4f30'); p.rect(72, 408, 14, 66, '#523a24'); p.rect(474, 408, 14, 66, '#523a24');
  p.rect(56, 392, 448, 5, '#8a6a42');
  // cauldron with bubbles (diff: brew colour)
  p.glow(196, 356, 76, alt ? 'rgba(196,106,158,0.8)' : 'rgba(127,216,140,0.8)', 0.45);
  p.ell(196, 378, 58, 34, '#2c2c34'); p.ell(196, 352, 54, 15, '#3a3a44');
  p.ell(196, 350, 47, 12, alt ? '#c46a9e' : '#5fd68a');
  for (let i = 0; i < 6; i++) { const bx = 166 + i * 12, by = 348 - ((t * 14 + i * 9) % 16); p.circ(bx, by, 3 + (i % 3), alt ? '#e8a8cc' : '#a8ecc0'); }
  p.line(150, 330, 232, 366, 6, '#8a6a42'); p.circ(148, 328, 7, '#a9713f');
  p.poly([[168, 406], [182, 406], [176, 424]], '#2c2c34'); p.poly([[212, 406], [226, 406], [220, 424]], '#2c2c34');
  // candle (diff: flame out)
  p.rr(308, 356, 20, 38, 4, '#f3ead8'); p.ell(318, 357, 10, 4, '#e8dcc2');
  if (!alt) { p.glow(318, 338, 52, 'rgba(255,190,90,0.9)', 0.6); p.ell(318, 340 + Math.sin(t * 7) * 1.5, 6, 12, '#ffb84c'); p.ell(318, 344, 3, 6, '#ffe9a8'); }
  else p.line(318, 356, 322, 344, 2.5, '#555');
  p.ell(318, 396, 24, 6, '#8a6a42');
  // open spell book (diff: page rune colour/shape)
  p.poly([[368, 392], [420, 380], [420, 356], [368, 366]], '#f3ead8');
  p.poly([[472, 392], [420, 380], [420, 356], [472, 366]], '#e8dcc2');
  p.poly([[368, 392], [420, 380], [472, 392], [472, 398], [420, 387], [368, 398]], '#7a3a4a');
  p.text(alt ? '☾' : '★', 394, 372, 22, alt ? '#5d9ec4' : '#c0392b');
  for (let i = 0; i < 3; i++) { p.line(432, 366 + i * 8, 460, 362 + i * 8, 2.5, '#9a8a72'); }
  // stacked books left (diff: top book colour)
  p.rr(70, 374, 62, 18, 3, '#33507a'); p.rr(76, 358, 54, 17, 3, '#7a3a4a'); p.rr(82, 342, 46, 17, 3, '#3f7d5a');
  p.rect(88, 346, 6, 10, '#f3ead8');
  // flask on table right + mortar
  p.bottle(498, 392, 30, 46, '#5d9ec4');
  p.poly([[258, 392], [292, 392], [284, 372], [266, 372]], '#5a5a66'); p.line(284, 374, 300, 356, 7, '#8a8a96');
  // cat on the rug, identical in both pictures
  p.cat(448, 500, 1.05, '#241c2c', true);
  p.circ(476, 486, 2.4, '#ffd76a');
  // stool + scrolls
  p.ell(112, 452, 34, 10, '#6e4f30'); p.line(92, 458, 84, 492, 7, '#523a24'); p.line(132, 458, 140, 492, 7, '#523a24');
  p.rr(150, 496, 56, 14, 7, '#e8dcc2'); p.rr(158, 484, 48, 13, 6, '#f3ead8');
}

/* ---------------- 3 · Forest Shrine ---------------- */
function shrine(p, alt, t) {
  p.rect(0, 0, PW, PH, p.grad(0, PH, [[0, '#16283e'], [0.5, '#2c5a5a'], [1, '#1d3d33']]));
  p.stars(47, 70, 220, t);
  p.glow(96, 84, 80, 'rgba(220,232,255,0.85)', 0.5); p.circ(96, 84, 30, '#f2ead2'); p.circ(110, 76, 26, '#1d3350');
  // distant tree line
  for (let i = 0; i < 9; i++) p.tree(20 + i * 66, 330, 1.15, '#1d3d33', '#26503f');
  // ground + path
  p.rect(0, 318, PW, 232, p.grad(318, PH, [[0, '#2c5a44'], [1, '#173d2c']]));
  p.poly([[238, 550], [322, 550], [296, 372], [264, 372]], '#c9b48a');
  for (let i = 0; i < 6; i++) p.ell(280 + (i % 2 ? 9 : -9), 400 + i * 26, 20 - i, 8, '#b89a6e');
  // stone arch gate
  p.rr(196, 196, 26, 190, 6, '#7d8a8c'); p.rr(338, 196, 26, 190, 6, '#7d8a8c');
  p.rr(168, 158, 224, 30, 10, '#5d6e70'); p.rr(188, 196, 184, 20, 6, '#6a7d7f');
  p.rect(196, 250, 26, 8, '#5d6e70'); p.rect(338, 250, 26, 8, '#5d6e70');
  // hanging sign (diff: glyph)
  p.line(280, 188, 280, 208, 3, '#3a2a1a');
  p.rr(252, 208, 56, 44, 6, '#8a5a34'); p.rr(257, 213, 46, 34, 4, '#a9713f');
  p.text(alt ? '月' : '森', 280, 231, 26, '#ffe9a8');
  // shrine house behind arch
  p.rr(238, 300, 84, 72, 4, '#6e4f30');
  p.poly([[226, 302], [334, 302], [312, 268], [248, 268]], '#3a4a5a');
  p.glow(280, 330, 44, 'rgba(255,200,110,0.9)', 0.55);
  p.rr(262, 314, 36, 40, 4, '#ffd76a'); p.line(280, 314, 280, 354, 4, '#6e4f30'); p.line(262, 334, 298, 334, 4, '#6e4f30');
  // big foreground trees
  p.tree(58, 470, 1.9, '#14332a', '#1d4a3a'); p.tree(510, 478, 2.0, '#14332a', '#1d4a3a');
  p.tree(140, 420, 1.25, '#1d4a3a', '#265c46'); p.tree(432, 416, 1.2, '#1d4a3a', '#265c46');
  // owl on branch (diff: missing)
  p.line(430, 236, 512, 218, 9, '#3a2a20');
  if (!alt) {
    p.ell(472, 206, 20, 26, '#8a6a42'); p.circ(472, 182, 17, '#a9713f');
    p.circ(465, 180, 6, '#f3ead8'); p.circ(479, 180, 6, '#f3ead8');
    p.circ(465, 180, 3, '#241c14'); p.circ(479, 180, 3, '#241c14');
    p.poly([[468, 188], [476, 188], [472, 195]], '#e8b64c');
    p.ell(472, 212, 12, 16, '#c9a86a');
  }
  // stone lanterns (diff: left one unlit)
  const stoneLantern = (x, y, lit) => {
    p.rr(x - 10, y, 20, 52, 4, '#7d8a8c'); p.rr(x - 22, y - 34, 44, 36, 5, '#8d9a9c');
    if (lit) { p.glow(x, y - 16, 54, 'rgba(255,200,110,0.9)', 0.55); p.rr(x - 12, y - 27, 24, 22, 3, '#ffd76a'); }
    else p.rr(x - 12, y - 27, 24, 22, 3, '#3a4a4c');
    p.poly([[x - 30, y - 34], [x + 30, y - 34], [x, y - 58]], '#5d6e70');
    p.circ(x, y - 62, 6, '#7d8a8c'); p.rr(x - 26, y + 50, 52, 12, 4, '#6a7d7f');
  };
  stoneLantern(178, 428, !alt); stoneLantern(384, 428, true);
  // pond (diff: koi colour / extra lily)
  p.ell(112, 508, 104, 34, '#2c6e7d'); p.ell(112, 504, 92, 28, '#3d8a99');
  for (let i = 0; i < 8; i++) { const r = rng(900 + i); p.x.globalAlpha = 0.35; p.line(40 + r() * 140, 492 + r() * 26, 62 + r() * 140, 492 + r() * 26, 2.2, '#bfe8ee'); }
  p.x.globalAlpha = 1;
  const koi = (x, y, f, flip) => { p.ell(x, y, 17, 7, f, flip ? 0.35 : -0.3); p.poly(flip ? [[x - 16, y - 2], [x - 28, y - 9], [x - 27, y + 6]] : [[x + 16, y - 2], [x + 28, y - 9], [x + 27, y + 6]], f); };
  koi(84 + Math.sin(t * 0.7) * 6, 506, alt ? '#5d9ec4' : '#e8875a', false);
  koi(146 + Math.cos(t * 0.6) * 5, 518, '#f3ead8', true);
  p.ell(58, 492, 17, 8, '#3f8a5a'); p.circ(58, 488, 6, '#e8a8cc');
  p.ell(168, 494, 15, 7, '#3f8a5a'); p.circ(168, 490, 5, '#ffd76a');
  // mushrooms (diff: cap colour of big one)
  const shroom = (x, y, s, cap) => { p.rr(x - 6 * s, y - 20 * s, 12 * s, 22 * s, 5 * s, '#f3ead8'); p.arc(x, y - 18 * s, 20 * s, Math.PI, 0, 15 * s, cap); p.circ(x - 8 * s, y - 30 * s, 3.4 * s, '#fff'); p.circ(x + 7 * s, y - 26 * s, 2.8 * s, '#fff'); };
  shroom(452, 522, 1.25, alt ? '#5d9ec4' : '#c0392b'); shroom(492, 532, 0.85, '#e8875a'); shroom(420, 536, 0.7, '#c46a9e');
  // fox statue right (diff: scarf missing/added)
  p.ell(486, 448, 30, 20, '#8d9a9c'); p.circ(514, 426, 16, '#8d9a9c');
  p.poly([[502, 414], [506, 394], [516, 412]], '#7d8a8c'); p.poly([[518, 412], [528, 394], [530, 416]], '#7d8a8c');
  p.poly([[524, 432], [544, 440], [522, 444]], '#7d8a8c');
  p.arc(458, 438, 20, Math.PI * 0.8, Math.PI * 1.9, 11, '#7d8a8c');
  if (alt) { p.rr(498, 438, 30, 13, 6, '#c0392b'); p.rr(518, 448, 11, 26, 5, '#c0392b'); }
  p.rr(448, 466, 84, 14, 4, '#6a7d7f');
  // flowers + grass tufts (diff: flower colour patch left)
  for (let i = 0; i < 26; i++) {
    const r = rng(1200 + i), x = 16 + r() * 528, y = 400 + r() * 138;
    if (x > 232 && x < 330 && y > 390) continue;
    p.line(x, y, x - 3, y - 11, 2.4, '#3f8a5a'); p.line(x, y, x + 3, y - 13, 2.4, '#35754c');
    if (i % 3 === 0) p.circ(x, y - 14, 4, (alt && x < 200) ? '#e8b64c' : ['#e8a8cc', '#ffd76a', '#f3ead8'][i % 3]);
  }
  // fireflies (synchronised)
  for (let i = 0; i < 22; i++) {
    const r = rng(1500 + i), bx = r() * PW, by = 240 + r() * 270, ph = r() * 7;
    const x = bx + Math.sin(t * 0.8 + ph) * 16, y = by + Math.cos(t * 1.1 + ph) * 10;
    p.x.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.7 + ph));
    p.glow(x, y, 13, 'rgba(255,230,140,0.95)', 0.8); p.circ(x, y, 2.4, '#ffe98a');
  }
  p.x.globalAlpha = 1;
}

/* ---------------- 4 · Night Market ---------------- */
function market(p, alt, t) {
  p.rect(0, 0, PW, PH, p.grad(0, PH, [[0, '#1c2340'], [0.55, '#4a2d52'], [1, '#2c2038']]));
  p.stars(61, 60, 170, t);
  p.glow(500, 66, 66, 'rgba(220,232,255,0.85)', 0.5); p.circ(500, 66, 26, '#f2ead2'); p.circ(512, 58, 22, '#252c4a');
  // rooftops silhouette
  p.poly([[0, 210], [70, 160], [150, 210], [230, 150], [320, 210], [410, 158], [490, 210], [560, 168], [560, 300], [0, 300]], '#241c38');
  for (let i = 0; i < 14; i++) { const r = rng(2100 + i); p.rr(14 + r() * 520, 216 + r() * 52, 13, 17, 2, i % 3 ? '#ffd76a' : '#8fc3d9'); }
  // string lights (diff: one bulb colour run)
  const stringLights = (y0, sag, seed) => {
    p.x.beginPath(); p.x.moveTo(-6, y0);
    p.x.quadraticCurveTo(PW / 2, y0 + sag * 2, PW + 6, y0);
    p.x.strokeStyle = 'rgba(20,14,24,0.85)'; p.x.lineWidth = 2.6; p.x.stroke();
    const cols = ['#ffb84c', '#ff7a6a', '#7fd68a', '#6ab8e8', '#e8a8cc'];
    for (let i = 0; i < 13; i++) {
      const u = (i + 0.5) / 13, x = -6 + u * (PW + 12);
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * y0;
      let c = cols[(i + seed) % 5];
      if (alt && seed === 0 && i >= 5 && i <= 7) c = '#f3ead8';
      p.glow(x, y + 9, 20, c, 0.4 + 0.15 * Math.sin(t * 3 + i));
      p.line(x, y, x, y + 6, 2.4, '#241c14'); p.circ(x, y + 11, 5.2, c);
    }
  };
  stringLights(96, 34, 0); stringLights(158, 26, 2);
  // ground
  p.rect(0, 452, PW, 98, '#3a2a3e');
  for (let i = 0; i < 10; i++) p.ell(30 + i * 58, 486 + (i % 2) * 30, 30, 10, 'rgba(255,255,255,0.05)');
  // left stall (diff: awning stripes colour)
  const stall = (x, awnA, awnB, sign, signCol) => {
    p.rect(x + 8, 330, 10, 140, '#5a4028'); p.rect(x + 182, 330, 10, 140, '#5a4028');
    p.rect(x, 418, 200, 52, '#6e4f30'); p.rect(x, 418, 200, 9, '#8a6a42');
    for (let i = 0; i < 6; i++) p.poly([[x - 8 + i * 36, 300], [x + 28 + i * 36, 300], [x + 20 + i * 36, 338], [x - 16 + i * 36, 338]], i % 2 ? awnA : awnB);
    p.rr(x + 52, 262, 96, 34, 7, '#3a2a1a'); p.text(sign, x + 100, 280, 21, signCol);
  };
  stall(18, alt ? '#2e7d8c' : '#c0392b', '#f3ead8', 'NOODLES', '#ffd76a');
  stall(342, '#7a4a9e', '#f3ead8', 'SWEETS', '#e8a8cc');
  // noodle stall: pot, steam, bowls (diff: steam swirl / bowl count)
  p.ell(78, 404, 40, 22, '#5a5a66'); p.ell(78, 392, 38, 11, '#8a8a96'); p.ell(78, 391, 31, 8, '#e8a05c');
  for (let i = 0; i < 3; i++) {
    const sx = 60 + i * 18, ph = (t * 0.55 + i * 0.33) % 1;
    p.x.globalAlpha = 0.55 * (1 - ph);
    p.arc(sx + Math.sin(ph * 9) * 6, 378 - ph * 40, 7 + ph * 6, Math.PI * 0.2, Math.PI * 1.5, 4, '#f3ead8');
  }
  p.x.globalAlpha = 1;
  const bowl = (x, y) => { p.arc(x, y, 17, 0, Math.PI, 13, '#33507a'); p.ell(x, y - 1, 17, 5, '#f7c873'); p.line(x + 6, y - 4, x + 24, y - 22, 3, '#8a6a42'); p.line(x + 11, y - 3, x + 29, y - 18, 3, '#8a6a42'); };
  bowl(142, 408); bowl(184, 408); if (!alt) bowl(163, 382);
  // vendor (diff: hat colour)
  p.circ(118, 356, 17, '#e8b48c'); p.rr(98, 372, 40, 46, 10, '#2e7d8c');
  p.ell(118, 342, 30, 8, alt ? '#7fb069' : '#e8b64c'); p.arc(118, 342, 17, Math.PI, 0, 14, alt ? '#5d8a4a' : '#d9a03c');
  p.circ(112, 356, 2.4, '#241c14'); p.circ(124, 356, 2.4, '#241c14'); p.arc(118, 362, 6, 0.2, Math.PI - 0.2, 2.4, '#8a5a34');
  // sweets stall: jars + lollipops (diff: lollipop missing)
  const jarCols = ['#ff7a6a', '#7fd68a', '#6ab8e8', '#e8b64c'];
  for (let i = 0; i < 4; i++) { p.rr(364 + i * 42, 378, 34, 40, 7, 'rgba(220,235,245,0.85)'); p.rr(367 + i * 42, 392, 28, 23, 6, jarCols[i]); p.rect(362 + i * 42, 372, 38, 9, '#8a6a42'); }
  const lolli = (x, y, c) => { p.line(x, y, x, y + 44, 4, '#f3ead8'); p.circ(x, y - 14, 16, c); p.arc(x, y - 14, 10, 0, 4.4, 4.5, '#f3ead8'); p.arc(x, y - 14, 5, 2, 6.6, 4, '#f3ead8'); };
  lolli(392, 352, '#ff7a6a'); lolli(442, 346, '#6ab8e8'); if (!alt) lolli(492, 352, '#7fd68a');
  // centre lantern pole (diff: big lantern colour)
  p.rect(276, 250, 8, 240, '#33414f');
  p.lantern(280, 232, 1.7, alt ? '#2e9e8c' : '#e8543c', true, t, 0);
  p.text('★', 280, 233, 26, '#ffe9a8');
  p.lantern(238, 300, 0.9, '#e8b64c', true, t, 2); p.lantern(324, 300, 0.9, '#c46a9e', true, t, 4);
  // fruit crates foreground (diff: oranges -> apples colour)
  const crate = (x, y, fruit) => {
    p.rr(x, y, 86, 44, 4, '#96603a'); p.line(x, y + 15, x + 86, y + 15, 4, '#7a4a2b'); p.line(x, y + 30, x + 86, y + 30, 4, '#7a4a2b');
    for (let i = 0; i < 5; i++) { p.circ(x + 14 + i * 15, y - 4, 10, fruit); p.ell(x + 17 + i * 15, y - 14, 5, 3, '#3f8a5a', -0.6); }
    for (let i = 0; i < 4; i++) p.circ(x + 21 + i * 15, y - 17, 10, fruit);
  };
  crate(36, 492, alt ? '#c0392b' : '#f08c2e');
  crate(438, 492, '#a8d65a');
  // balloons (diff: one missing)
  const balloon = (x, y, c) => { p.line(x, y + 26, x + Math.sin(t + x) * 5, y + 86, 2, 'rgba(243,234,216,0.7)'); p.ell(x, y, 21, 26, c); p.ell(x - 7, y - 9, 6, 10, 'rgba(255,255,255,0.5)', -0.4); };
  balloon(238, 404, '#ff7a6a'); balloon(282, 388, '#6ab8e8'); balloon(326, 406, '#e8b64c');
  // cat under stall
  p.cat(258, 512, 0.8, '#241c2c', true);
}

/* ---------------- 5 · Observatory Roof ---------------- */
function observatory(p, alt, t) {
  p.rect(0, 0, PW, PH, p.grad(0, PH, [[0, '#0e1830'], [0.6, '#24365e'], [1, '#3a3a5e']]));
  p.stars(83, 130, 380, t);
  // milky way band
  for (let i = 0; i < 90; i++) {
    const r = rng(3100 + i), u = r(), x = u * PW, y = 30 + u * 190 + (r() - 0.5) * 56;
    p.x.globalAlpha = 0.12 + r() * 0.3; p.circ(x, y, 1 + r() * 2.4, '#cfe0ff');
  }
  p.x.globalAlpha = 1;
  // ringed planet (diff: ring tilt/colour)
  p.glow(452, 108, 84, 'rgba(232,184,120,0.7)', 0.45);
  p.circ(452, 108, 34, '#e8b878'); p.arc(452, 100, 30, Math.PI * 0.15, Math.PI * 0.85, 7, '#d99a5a'); p.arc(452, 116, 30, Math.PI * 0.2, Math.PI * 0.8, 6, '#c47f42');
  p.x.save(); p.x.translate(452, 108); p.x.rotate(alt ? 0.32 : -0.28);
  p.x.beginPath(); p.x.ellipse(0, 0, 62, 16, 0, 0, 7); p.x.strokeStyle = alt ? '#8fc3d9' : '#f2d492'; p.x.lineWidth = 7; p.x.stroke();
  p.x.beginPath(); p.x.ellipse(0, 0, 74, 20, 0, 0, 7); p.x.strokeStyle = 'rgba(242,212,146,0.45)'; p.x.lineWidth = 4; p.x.stroke();
  p.x.restore();
  // crescent moon + constellation (diff: one star missing)
  p.glow(84, 78, 66, 'rgba(220,232,255,0.85)', 0.5); p.circ(84, 78, 29, '#f2ead2'); p.circ(98, 70, 25, '#16233f');
  const cons = [[196, 66], [232, 96], [268, 78], [300, 116], [344, 96]];
  for (let i = 0; i < cons.length - 1; i++) { if (alt && i === 2) continue; p.line(cons[i][0], cons[i][1], cons[i + 1][0], cons[i + 1][1], 1.8, 'rgba(180,205,255,0.65)'); }
  cons.forEach(([x, y], i) => { if (alt && i === 3) return; p.glow(x, y, 15, 'rgba(200,220,255,0.95)', 0.7); p.circ(x, y, 3.6, '#ffffff'); });
  // shooting star (synchronised)
  const ph = (t * 0.22) % 1;
  if (ph < 0.32) { const u = ph / 0.32, x = 120 + u * 240, y = 150 + u * 70; p.line(x, y, x - 52, y - 15, 3.4, 'rgba(255,255,255,0.9)'); p.circ(x, y, 3.4, '#fff'); }
  // distant rooftops + lit windows (diff: one window dark)
  p.poly([[0, 392], [80, 340], [170, 392], [260, 336], [360, 392], [450, 344], [560, 392], [560, 470], [0, 470]], '#1a2438');
  const wins = [[52, 404], [104, 418], [196, 402], [300, 414], [402, 404], [492, 416], [150, 436], [352, 438]];
  wins.forEach(([x, y]) => p.rr(x, y, 16, 21, 2, '#ffd76a'));
  // main roof
  p.poly([[0, 550], [0, 470], [280, 408], [560, 470], [560, 550]], '#4a3550');
  for (let i = 0; i < 7; i++) { const y = 452 + i * 15; p.line(0, y + 26, 280, y - 36, 3, 'rgba(0,0,0,0.22)'); p.line(560, y + 26, 280, y - 36, 3, 'rgba(0,0,0,0.22)'); }
  // dome (diff: dome colour)
  p.rr(56, 392, 176, 96, 6, '#8d7d9c');
  p.arc(144, 396, 92, Math.PI, 0, 92, alt ? '#2e7d8c' : '#5d6e9e');
  p.arc(144, 396, 92, Math.PI, 0, 6, 'rgba(255,255,255,0.25)');
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) / 5 * Math.PI; p.line(144, 396, 144 + Math.cos(a) * 92, 396 + Math.sin(a) * 92, 3, 'rgba(0,0,0,0.2)'); }
  // dome slit + telescope poking out (diff: telescope angle)
  const ta = alt ? -0.95 : -0.55;
  p.poly([[196, 396], [228, 396], [206, 318], [182, 330]], '#141c2c');
  const tx = 204, ty = 348, ex = tx + Math.cos(ta) * 118, ey = ty + Math.sin(ta) * 118;
  p.line(tx, ty, ex, ey, 21, '#c9a86a'); p.line(tx, ty, ex, ey, 13, '#e8c98a');
  p.circ(ex, ey, 13, '#8a6a42'); p.circ(ex, ey, 8, '#bfe0ee');
  p.line(tx - 14, ty + 12, tx - 34, ty + 52, 6, '#5a4028'); p.line(tx + 12, ty + 12, tx + 30, ty + 52, 6, '#5a4028');
  p.circ(144, 300, 7, '#ffd76a'); p.line(144, 300, 144, 282, 4, '#8a6a42');
  p.rr(120, 428, 48, 60, 20, '#3a2a4a'); p.circ(158, 460, 4, '#ffd76a');
  // chimney + smoke (diff: smoke puffs missing -> extra)
  p.rr(462, 396, 44, 74, 4, '#7a4a4a'); p.rr(454, 386, 60, 16, 4, '#5d3838');
  const puffs = alt ? 5 : 3;
  for (let i = 0; i < puffs; i++) {
    const u = ((t * 0.16 + i / puffs) % 1), x = 484 + u * 34 + Math.sin(u * 9 + i) * 6, y = 378 - u * 86;
    p.x.globalAlpha = 0.5 * (1 - u); p.circ(x, y, 9 + u * 17, '#cfd8e8');
  }
  p.x.globalAlpha = 1;
  // chart table + lantern (diff: lantern unlit)
  p.rect(300, 470, 150, 12, '#6e4f30'); p.line(316, 482, 308, 528, 8, '#523a24'); p.line(434, 482, 442, 528, 8, '#523a24');
  p.poly([[322, 470], [396, 458], [410, 470], [336, 480]], '#f3ead8');
  p.circ(356, 467, 3, '#33507a'); p.circ(378, 463, 3, '#33507a'); p.line(356, 467, 378, 463, 1.8, '#8a9ec4'); p.circ(392, 469, 2.6, '#c0392b');
  p.lantern(428, 442, 0.95, '#e8875a', !alt, t, 3);
  // small telescope on tripod (diff: pointing / colour band)
  p.line(508, 500, 552, 462, 15, '#7d8a9c'); p.line(508, 500, 552, 462, 8, '#a8b8cc');
  p.circ(554, 460, 10, '#8a6a42');
  p.line(512, 502, 492, 540, 6, '#5a4028'); p.line(516, 504, 534, 540, 6, '#5a4028');
  // cat on roof ridge (diff: missing)
  if (!alt) p.cat(258, 430, 0.95, '#14101e', true);
  // potted plants
  const pot = (x, y) => { p.poly([[x - 18, y], [x + 18, y], [x + 13, y + 30], [x - 13, y + 30]], '#a85a3c'); for (let i = 0; i < 6; i++) p.ell(x + (i % 3 - 1) * 13, y - 12 - Math.floor(i / 3) * 13, 8, 15, i % 2 ? '#3f8a5a' : '#35754c', (i % 3 - 1) * 0.55); };
  pot(66, 502); pot(120, 516);
  // string of pennants across roof (diff: one flag colour)
  p.x.beginPath(); p.x.moveTo(240, 452); p.x.quadraticCurveTo(380, 496, 540, 452);
  p.x.strokeStyle = 'rgba(243,234,216,0.6)'; p.x.lineWidth = 2.4; p.x.stroke();
  const flagCols = ['#ff7a6a', '#e8b64c', '#7fd68a', '#6ab8e8', '#e8a8cc', '#ff7a6a', '#e8b64c'];
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7, x = 240 + u * 300, y = (1 - u) * (1 - u) * 452 + 2 * (1 - u) * u * 496 + u * u * 452;
    p.poly([[x - 13, y], [x + 13, y], [x, y + 26]], flagCols[i]);
  }
}

export const LEVELS = [
  { name: 'Harbor Dawn', sub: 'First light over the water', paint: harbor, diffs: [
    { x: 392, y: 238, r: 48, label: 'The sun shrank' }, { x: 87, y: 268, r: 44, label: 'Lighthouse stripes' },
    { x: 352, y: 352, r: 52, label: 'Sail colour' }, { x: 478, y: 118, r: 40, label: 'A gull vanished' },
    { x: 182, y: 458, r: 38, label: 'Buoy colour' }, { x: 473, y: 462, r: 42, label: 'The barrel is gone' },
    { x: 490, y: 414, r: 42, label: 'Dock lantern went dark' } ] },
  { name: "Alchemist's Workshop", sub: 'Bubbles, books and a cat', paint: workshop, diffs: [
    { x: 472, y: 104, r: 44, label: 'The moon flipped' }, { x: 200, y: 222, r: 42, label: 'A bottle vanished' },
    { x: 224, y: 76, r: 44, label: 'Herbs went missing' }, { x: 356, y: 92, r: 46, label: 'The clock changed' },
    { x: 196, y: 352, r: 52, label: 'Brew colour' }, { x: 318, y: 344, r: 40, label: 'Candle went out' },
    { x: 420, y: 374, r: 50, label: 'Spell-book rune' } ] },
  { name: 'Forest Shrine', sub: 'Fireflies and stone lanterns', paint: shrine, diffs: [
    { x: 280, y: 230, r: 44, label: 'The sign glyph' }, { x: 472, y: 198, r: 48, label: 'The owl left' },
    { x: 178, y: 412, r: 46, label: 'Stone lantern dark' }, { x: 88, y: 498, r: 38, label: 'Koi colour' },
    { x: 452, y: 492, r: 40, label: 'Mushroom cap' }, { x: 510, y: 442, r: 50, label: 'Fox gained a scarf' },
    { x: 96, y: 452, r: 58, label: 'Flower colours' } ] },
  { name: 'Night Market', sub: 'Lanterns, noodles and sweets', paint: market, diffs: [
    { x: 280, y: 130, r: 58, label: 'String-light colours' }, { x: 110, y: 318, r: 54, label: 'Awning colour' },
    { x: 163, y: 384, r: 42, label: 'A bowl vanished' }, { x: 118, y: 344, r: 44, label: 'Vendor hat colour' },
    { x: 492, y: 338, r: 46, label: 'Lollipop vanished' }, { x: 280, y: 232, r: 54, label: 'Big lantern colour' },
    { x: 78, y: 486, r: 54, label: 'Fruit changed' } ] },
  { name: 'Observatory Roof', sub: 'Charts under the Milky Way', paint: observatory, diffs: [
    { x: 452, y: 108, r: 62, label: 'Planet ring flipped' }, { x: 300, y: 108, r: 52, label: 'A star vanished' },
    { x: 130, y: 360, r: 56, label: 'Dome colour' }, { x: 272, y: 296, r: 50, label: 'Telescope swung' },
    { x: 500, y: 340, r: 56, label: 'Extra chimney smoke' }, { x: 428, y: 442, r: 42, label: 'Lantern went dark' },
    { x: 276, y: 422, r: 50, label: 'The roof cat left' } ] },
];

export function paintScene(ctx, levelIndex, alt, t) {
  const p = new P(ctx);
  LEVELS[levelIndex].paint(p, alt, t);
  // soft vignette + inner frame, identical on both panels
  const g = ctx.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PH * 0.86);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,18,0.34)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
}
