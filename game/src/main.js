// Twin Lanterns — a spot-the-difference game in five painted scenes.
// Two panels, seven differences each: click either picture to mark one.
// Canvas 2D only; scenes from scenes.js, sound from audio.js.

import { LEVELS, PW, PH, paintScene } from './scenes.js';
import { sfx } from './audio.js';

const W = 1280, H = 800;
const LX = 36, RX = 684, PY = 108;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const panelCanvas = [document.createElement('canvas'), document.createElement('canvas')];
panelCanvas.forEach((c) => { c.width = PW; c.height = PH; });

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotMode = !!shot;

const SAVE_KEY = 'twin-lanterns-v1';
let save = { stars: [0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0] };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = { ...save, ...JSON.parse(raw) }; } catch { /* offline/private mode */ }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } }

const G = {
  state: 'menu', // menu | play | pause | complete | over | campaign
  level: 0, found: new Set(), foundAt: {}, score: 0, totalScore: 0,
  timeLeft: 180, hints: 3, hintsUsed: 0, mistakes: 0, combo: 1, lastFindAt: -99,
  message: '', messageUntil: 0, hintTarget: -1, hintUntil: 0,
  particles: [], floaters: [], wrongs: [], shakeUntil: 0, shakePanel: 0,
  mouse: { x: -99, y: -99, down: false }, lens: false,
  kb: { panel: 0, x: PW / 2, y: PH / 2, active: false },
  elapsed: 0, lastTickSecond: -1, starsEarned: 0, bonus: 0, completedLevels: new Set(),
};
let buttons = [];
let clock = shotMode ? 2.35 : 0;

function level() { return LEVELS[G.level]; }
function remaining() { return level().diffs.length - G.found.size; }
function say(msg, secs = 3.2) { G.message = msg; G.messageUntil = clock + secs; }

function startLevel(i, keepTotal = false) {
  G.level = i; G.state = 'play';
  G.found = new Set(); G.foundAt = {};
  G.score = 0; if (!keepTotal) { G.totalScore = 0; G.completedLevels = new Set(); }
  G.timeLeft = 180; G.hints = 3; G.hintsUsed = 0; G.mistakes = 0;
  G.combo = 1; G.lastFindAt = -99; G.elapsed = 0; G.lastTickSecond = -1;
  G.particles = []; G.floaters = []; G.wrongs = []; G.hintTarget = -1;
  G.kb = { panel: 0, x: PW / 2, y: PH / 2, active: false };
  say(`${level().name} — find all 7 differences. Click either picture!`, 4);
}

/* ---------- marking ---------- */
function burst(panel, x, y, colors) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const sp = 40 + Math.random() * 130;
    G.particles.push({ panel, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34, life: 0, ttl: 0.65 + Math.random() * 0.4, r: 2 + Math.random() * 3.4, c: colors[i % colors.length] });
  }
}

function mark(panel, x, y) {
  if (G.state !== 'play') return;
  const diffs = level().diffs;
  let best = -1, bestD = 1e9;
  diffs.forEach((d, i) => {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < bestD) { bestD = dist; best = i; }
  });
  if (best >= 0 && bestD <= diffs[best].r) {
    if (G.found.has(best)) { say('Already found — ' + diffs[best].label.toLowerCase() + '.', 1.8); return; }
    G.found.add(best); G.foundAt[best] = clock;
    G.combo = (clock - G.lastFindAt <= 7) ? Math.min(G.combo + 1, 5) : 1;
    G.lastFindAt = clock;
    const pts = 100 * G.combo;
    G.score += pts;
    if (G.hintTarget === best) G.hintTarget = -1;
    burst(0, diffs[best].x, diffs[best].y, ['#ffd76a', '#7fd68a', '#ffffff']);
    burst(1, diffs[best].x, diffs[best].y, ['#ffd76a', '#7fd68a', '#ffffff']);
    G.floaters.push({ panel, x: diffs[best].x, y: diffs[best].y - 34, text: `+${pts}${G.combo > 1 ? '  ×' + G.combo + ' combo' : ''}`, life: 0, c: '#ffe9a8' });
    sfx.found(G.combo);
    say(`${diffs[best].label}!  ${remaining()} remaining.`);
    if (remaining() === 0) completeLevel();
  } else {
    G.mistakes++; G.combo = 1;
    G.score = Math.max(0, G.score - 50);
    G.timeLeft = Math.max(0, G.timeLeft - 5);
    G.wrongs.push({ panel, x, y, life: 0 });
    G.shakeUntil = clock + 0.32; G.shakePanel = panel;
    G.floaters.push({ panel, x, y: y - 26, text: '−50 · −5s', life: 0, c: '#ff9a8a' });
    sfx.wrong();
    say('Not there — a 5 second penalty. Look again…', 2.2);
    if (G.timeLeft <= 0) gameOver();
  }
}

function useHint() {
  if (G.state !== 'play') return;
  if (G.hints <= 0) { say('No hints left this level.', 2); return; }
  const open = level().diffs.map((d, i) => i).filter((i) => !G.found.has(i));
  if (!open.length) return;
  G.hints--; G.hintsUsed++;
  G.score = Math.max(0, G.score - 75);
  G.hintTarget = open[Math.floor(Math.random() * open.length)];
  G.hintUntil = clock + 3;
  sfx.hint();
  say(`A lantern glows near one difference… (−75)  ${G.hints} hints left.`, 3);
}

function completeLevel() {
  G.bonus = Math.ceil(G.timeLeft) * 5;
  G.score += G.bonus;
  G.starsEarned = 1 + (G.mistakes <= 2 ? 1 : 0) + (G.mistakes === 0 && G.hintsUsed === 0 ? 1 : 0);
  G.completedLevels.add(G.level);
  G.totalScore += G.score;
  save.stars[G.level] = Math.max(save.stars[G.level], G.starsEarned);
  save.best[G.level] = Math.max(save.best[G.level], G.score);
  persist();
  G.state = (G.completedLevels.size >= LEVELS.length) ? 'campaign' : 'complete';
  sfx.win();
}

function gameOver() {
  G.state = 'over';
  sfx.lose();
}

/* ---------- drawing helpers ---------- */
function rr(x, y, w, h, r, fill) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
function rrs(x, y, w, h, r, stroke, lw = 2) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
function circ(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); }
function text(s, x, y, size, fill, align = 'center', weight = 700, font = 'Georgia,serif') {
  ctx.fillStyle = fill; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillText(s, x, y);
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  rr(x, y, w, h, h / 2, opts.primary ? (hover ? '#e8a03c' : '#d98a2b') : (hover ? 'rgba(255,235,200,0.24)' : 'rgba(255,235,200,0.12)'));
  rrs(x, y, w, h, h / 2, opts.primary ? '#ffd76a' : 'rgba(255,215,106,0.55)', 1.6);
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.primary ? '#2c1c08' : '#ffe9c4', 'center', 700, 'Verdana,sans-serif');
  buttons.push({ x, y, w, h, action });
}
function star(x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function lanternIcon(x, y, s, lit) {
  if (lit) { const g = ctx.createRadialGradient(x, y, 0, x, y, 30 * s); g.addColorStop(0, 'rgba(255,190,90,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 30 * s, y - 30 * s, 60 * s, 60 * s); }
  rr(x - 10 * s, y - 13 * s, 20 * s, 26 * s, 8 * s, lit ? '#e8875a' : '#5a4a52');
  rr(x - 12 * s, y - 17 * s, 24 * s, 6 * s, 3 * s, '#3a2a1a');
  rr(x - 12 * s, y + 11 * s, 24 * s, 6 * s, 3 * s, '#3a2a1a');
  if (lit) { ctx.beginPath(); ctx.ellipse(x, y, 4.5 * s, 7.5 * s, 0, 0, 7); ctx.fillStyle = '#ffe9a8'; ctx.fill(); }
}

function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#191230'); g.addColorStop(0.55, '#2c1e44'); g.addColorStop(1, '#170f28');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint stars + corner lanterns, identical every frame position
  let s = 12345; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.16 + rnd() * 0.4; circ(rnd() * W, rnd() * H, 0.8 + rnd() * 1.5, '#e8e0ff'); }
  ctx.globalAlpha = 1;
  lanternIcon(30, 44, 1.05, true); lanternIcon(W - 30, 44, 1.05, true);
}

function drawPanels() {
  for (let side = 0; side < 2; side++) {
    const pc = panelCanvas[side];
    paintScene(pc.getContext('2d'), G.level, side === 1, clock);
  }
  [LX, RX].forEach((px, side) => {
    let dx = 0;
    if (clock < G.shakeUntil && G.shakePanel === side) dx = Math.sin(clock * 90) * 5;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    rr(px - 5 + dx, PY - 5, PW + 10, PH + 10, 18, '#120b20');
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(px + dx, PY, PW, PH, 13); ctx.clip();
    ctx.drawImage(panelCanvas[side], px + dx, PY);
    drawMarkers(side, px + dx);
    ctx.restore();
    rrs(px + dx, PY, PW, PH, 13, 'rgba(255,215,106,0.75)', 2.4);
    // panel caption chip
    const label = side === 0 ? 'ORIGINAL' : 'TWIN';
    rr(px + 14, PY + 12, 104, 28, 14, 'rgba(18,11,32,0.72)');
    text(label, px + 66, PY + 27, 13, '#ffd76a', 'center', 700, 'Verdana,sans-serif');
  });
  // centre divider medallion
  circ(W / 2, PY + PH / 2, 27, '#241740');
  ctx.beginPath(); ctx.arc(W / 2, PY + PH / 2, 27, 0, 7); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.4; ctx.stroke();
  text('≠', W / 2, PY + PH / 2 + 1, 30, '#ffd76a');
}

function drawMarkers(side, px) {
  const diffs = level().diffs;
  // hint spotlight
  if (G.hintTarget >= 0 && clock < G.hintUntil && !G.found.has(G.hintTarget)) {
    const d = diffs[G.hintTarget];
    const pulse = 0.6 + 0.4 * Math.sin(clock * 6);
    const g = ctx.createRadialGradient(px + d.x, PY + d.y, 4, px + d.x, PY + d.y, d.r + 34);
    g.addColorStop(0, `rgba(255,220,130,${0.5 * pulse})`); g.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = g; ctx.fillRect(px + d.x - d.r - 40, PY + d.y - d.r - 40, (d.r + 40) * 2, (d.r + 40) * 2);
    ctx.beginPath(); ctx.arc(px + d.x, PY + d.y, d.r + 10 + Math.sin(clock * 6) * 5, 0, 7);
    ctx.strokeStyle = `rgba(255,215,106,${pulse})`; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.stroke(); ctx.setLineDash([]);
  }
  // found rings on BOTH panels
  G.found.forEach((i) => {
    const d = diffs[i];
    const age = shotMode ? 1 : Math.min(1, (clock - (G.foundAt[i] ?? clock)) * 2.6);
    const ease = 1 - Math.pow(1 - age, 3);
    const r = (d.r + 7) * (0.55 + 0.45 * ease) + Math.sin(clock * 2.4 + i) * 1.4;
    ctx.beginPath(); ctx.arc(px + d.x, PY + d.y, r + 5, 0, 7);
    ctx.strokeStyle = 'rgba(18,11,32,0.55)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(px + d.x, PY + d.y, r, 0, 7);
    ctx.strokeStyle = '#7fd68a'; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(px + d.x, PY + d.y, r, -0.6, 1.5);
    ctx.strokeStyle = '#eaffea'; ctx.lineWidth = 4.4; ctx.stroke();
    // check badge
    const bx = px + d.x + r * 0.72, by = PY + d.y - r * 0.72;
    circ(bx, by, 13, '#2e8a4a'); ctx.beginPath(); ctx.arc(bx, by, 13, 0, 7); ctx.strokeStyle = '#eaffea'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 6.5, by - 5);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
  });
  // wrong marks
  G.wrongs.filter((w) => w.panel === side).forEach((w) => {
    const a = shotMode ? 1 : Math.max(0, 1 - w.life / 0.85);
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + w.x - 13, PY + w.y - 13); ctx.lineTo(px + w.x + 13, PY + w.y + 13);
    ctx.moveTo(px + w.x + 13, PY + w.y - 13); ctx.lineTo(px + w.x - 13, PY + w.y + 13);
    ctx.stroke(); ctx.globalAlpha = 1;
  });
  // particles + floaters for this panel
  G.particles.filter((pt) => pt.panel === side).forEach((pt) => {
    ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.ttl);
    circ(px + pt.x, PY + pt.y, pt.r, pt.c);
  });
  ctx.globalAlpha = 1;
  G.floaters.filter((f) => f.panel === side).forEach((f) => {
    ctx.globalAlpha = shotMode ? 1 : Math.max(0, 1 - f.life / 1.25);
    text(f.text, px + f.x, PY + f.y - f.life * 42, 21, f.c, 'center', 800, 'Verdana,sans-serif');
  });
  ctx.globalAlpha = 1;
  // keyboard crosshair
  if (G.kb.active && G.kb.panel === side && G.state === 'play') {
    const x = px + G.kb.x, y = PY + G.kb.y;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 28, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 28, y);
    ctx.moveTo(x, y - 28); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 28);
    ctx.stroke(); circ(x, y, 2.6, '#ffd76a');
  }
}

function drawLens() {
  if (!G.lens || G.state !== 'play') return;
  const { x, y } = G.mouse;
  const side = x >= RX && x <= RX + PW ? 1 : (x >= LX && x <= LX + PW ? 0 : -1);
  if (side < 0 || y < PY || y > PY + PH) return;
  const px = side ? RX : LX;
  const lx = x - px, ly = y - PY, R = 92, zoom = 2.1;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip();
  ctx.drawImage(panelCanvas[side], lx - R / zoom, ly - R / zoom, (R * 2) / zoom, (R * 2) / zoom, x - R, y - R, R * 2, R * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R + 5, 0, 7); ctx.strokeStyle = 'rgba(18,11,32,0.7)'; ctx.lineWidth = 3; ctx.stroke();
  circ(x, y, 3, '#ffd76a');
}

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawHUD() {
  rr(36, 16, W - 72, 78, 18, 'rgba(255,235,200,0.07)');
  rrs(36, 16, W - 72, 78, 18, 'rgba(255,215,106,0.35)', 1.6);
  text(`LEVEL ${G.level + 1} OF 5`, 66, 38, 13, '#c9a86a', 'left', 700, 'Verdana,sans-serif');
  text(level().name, 66, 68, 27, '#fff3d6', 'left');
  // centre: pips + remaining counter
  const total = level().diffs.length;
  const pipW = 30, startX = W / 2 - (total * pipW) / 2 + 15;
  for (let i = 0; i < total; i++) {
    const x = startX + i * pipW;
    if (i < G.found.size) { lanternIcon(x, 40, 0.78, true); }
    else { ctx.beginPath(); ctx.arc(x, 40, 10, 0, 7); ctx.strokeStyle = 'rgba(255,233,196,0.5)'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  const rem = remaining();
  text(rem === 0 ? 'All 7 found!' : `${rem} difference${rem === 1 ? '' : 's'} remaining`, W / 2, 73, 21, rem <= 2 && rem > 0 ? '#ffd76a' : '#ffe9c4', 'center', 800, 'Verdana,sans-serif');
  // right: timer + score
  const urgent = G.timeLeft <= 30 && G.state === 'play';
  text('TIME', W - 252, 36, 12, '#c9a86a', 'center', 700, 'Verdana,sans-serif');
  text(fmtTime(G.timeLeft), W - 252, 66, 30, urgent && Math.sin(clock * 6) > 0 ? '#ff8a7a' : '#fff3d6', 'center', 800, 'Verdana,sans-serif');
  text('SCORE', W - 128, 36, 12, '#c9a86a', 'center', 700, 'Verdana,sans-serif');
  text(String(G.score), W - 128, 66, 30, '#ffd76a', 'center', 800, 'Verdana,sans-serif');
  if (G.combo > 1 && G.state === 'play') text(`combo ×${G.combo}`, W - 128, 86, 12, '#7fd68a', 'center', 700, 'Verdana,sans-serif');
  // timer bar
  rr(LX, 98, W - 72, 6, 3, 'rgba(255,235,200,0.14)');
  const frac = Math.max(0, G.timeLeft / 180);
  if (frac > 0) rr(LX, 98, (W - 72) * frac, 6, 3, urgent ? '#ff7a6a' : '#e8b64c');
}

function drawBottomBar() {
  rr(36, 674, W - 72, 106, 18, 'rgba(255,235,200,0.07)');
  rrs(36, 674, W - 72, 106, 18, 'rgba(255,215,106,0.35)', 1.6);
  const msg = clock < G.messageUntil ? G.message : 'Compare the twins — click a difference on either picture.';
  text(msg, 62, 706, 19, '#ffe9c4', 'left', 600, 'Verdana,sans-serif');
  text('Mouse: click to mark · M lens · H hint · Arrows/WASD + Enter · Tab switch picture · P pause · R restart', 62, 752, 14.5, 'rgba(255,233,196,0.62)', 'left', 400, 'Verdana,sans-serif');
  button(806, 692, 150, 44, `Hint  (${G.hints})`, () => useHint(), { primary: G.hints > 0 });
  button(968, 692, 118, 44, G.lens ? 'Lens ON' : 'Lens', () => { G.lens = !G.lens; sfx.click(); });
  button(1098, 692, 56, 44, '❚❚', () => { if (G.state === 'play') G.state = 'pause'; });
  button(806, 744, 118, 32, 'Restart', () => startLevel(G.level, true), { size: 14 });
  button(936, 744, 118, 32, 'Menu', () => { G.state = 'menu'; }, { size: 14 });
  button(1066, 744, 88, 32, sfx.muted ? 'Unmute' : 'Mute', () => sfx.toggleMute(), { size: 14 });
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(14,8,26,0.62)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  rr(x, y, w, h, 24, '#2c1e44'); ctx.restore();
  rrs(x, y, w, h, 24, '#ffd76a', 2.4);
  lanternIcon(x + 44, y + 48, 1.1, true); lanternIcon(x + w - 44, y + 48, 1.1, true);
  return { x, y };
}

function drawComplete(campaign) {
  const { x, y } = overlayCard(600, 430);
  text(campaign ? 'Both Lanterns Lit!' : 'Level Complete!', W / 2, y + 56, 40, '#fff3d6');
  text(campaign ? 'You found every difference in all five scenes.' : `${level().name} — all 7 differences found.`, W / 2, y + 98, 18, '#e8d9b8', 'center', 400, 'Verdana,sans-serif');
  for (let i = 0; i < 3; i++) star(W / 2 - 64 + i * 64, y + 152, 27, i < G.starsEarned ? '#ffd76a' : 'rgba(255,233,196,0.22)');
  const rows = [
    ['Time left', fmtTime(G.timeLeft) + `  (bonus +${G.bonus})`],
    ['Mistakes', String(G.mistakes)], ['Hints used', String(G.hintsUsed)],
    ['Level score', String(G.score)],
  ];
  if (campaign) rows.push(['Campaign total', String(G.totalScore)]);
  rows.forEach(([k, v], i) => {
    text(k, x + 120, y + 204 + i * 34, 17, 'rgba(255,233,196,0.75)', 'left', 400, 'Verdana,sans-serif');
    text(v, x + 480, y + 204 + i * 34, 17, '#ffe9c4', 'right', 700, 'Verdana,sans-serif');
  });
  const by = y + 204 + rows.length * 34 + 14;
  if (!campaign && G.level < LEVELS.length - 1) button(W / 2 - 252, by, 240, 52, 'Next level  →', () => startLevel(G.level + 1, true), { primary: true, size: 19 });
  else button(W / 2 - 252, by, 240, 52, 'Play again', () => startLevel(0), { primary: true, size: 19 });
  button(W / 2 + 12, by, 240, 52, 'Level menu', () => { G.state = 'menu'; }, { size: 19 });
}

function drawOver() {
  const { y } = overlayCard(560, 380);
  text('The Lanterns Dimmed…', W / 2, y + 62, 38, '#fff3d6');
  text(`Time ran out on ${level().name} with ${remaining()} still hiding.`, W / 2, y + 108, 18, '#e8d9b8', 'center', 400, 'Verdana,sans-serif');
  text(`${G.found.size} of 7 found · score ${G.score}`, W / 2, y + 152, 20, '#ffd76a', 'center', 700, 'Verdana,sans-serif');
  const missed = level().diffs.filter((d, i) => !G.found.has(i)).map((d) => d.label);
  text('Still hiding: ' + missed.join(' · '), W / 2, y + 196, 15.5, 'rgba(255,233,196,0.75)', 'center', 400, 'Verdana,sans-serif');
  button(W / 2 - 252, y + 244, 240, 52, 'Try again', () => startLevel(G.level, true), { primary: true, size: 19 });
  button(W / 2 + 12, y + 244, 240, 52, 'Level menu', () => { G.state = 'menu'; }, { size: 19 });
}

function drawPause() {
  const { y } = overlayCard(480, 340);
  text('Paused', W / 2, y + 62, 40, '#fff3d6');
  text(`${level().name} · ${remaining()} remaining · ${fmtTime(G.timeLeft)} left`, W / 2, y + 106, 17, '#e8d9b8', 'center', 400, 'Verdana,sans-serif');
  button(W / 2 - 140, y + 142, 280, 52, 'Resume  (P)', () => { G.state = 'play'; }, { primary: true, size: 19 });
  button(W / 2 - 140, y + 208, 280, 48, 'Restart level', () => startLevel(G.level, true), { size: 17 });
  button(W / 2 - 140, y + 266, 280, 48, 'Level menu', () => { G.state = 'menu'; }, { size: 17 });
}

function drawMenu() {
  backdrop();
  lanternIcon(210, 108, 1.9, true); lanternIcon(W - 210, 108, 1.9, true);
  text('TWIN LANTERNS', W / 2, 104, 72, '#fff3d6');
  text('a spot-the-difference game in five painted scenes', W / 2, 152, 21, '#e8c98a', 'center', 400, 'Verdana,sans-serif');
  text('Two near-identical pictures. Seven differences hiding in each. Click either picture to mark one —', W / 2, 196, 17.5, '#ffe9c4', 'center', 400, 'Verdana,sans-serif');
  text('quick finds build a combo, wrong clicks cost 5 seconds, and each level gives you 3 lantern hints.', W / 2, 222, 17.5, '#ffe9c4', 'center', 400, 'Verdana,sans-serif');
  // level cards with live mini previews
  const cw = 228, gap = 16, x0 = W / 2 - (5 * cw + 4 * gap) / 2, cy = 262;
  LEVELS.forEach((lv, i) => {
    const x = x0 + i * (cw + gap);
    const hover = G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= cy && G.mouse.y <= cy + 292;
    rr(x, cy, cw, 292, 18, hover ? 'rgba(255,235,200,0.16)' : 'rgba(255,235,200,0.08)');
    rrs(x, cy, cw, 292, 18, hover ? '#ffd76a' : 'rgba(255,215,106,0.4)', hover ? 2.6 : 1.6);
    const pc = panelCanvas[0];
    paintScene(pc.getContext('2d'), i, false, clock);
    ctx.save(); ctx.beginPath(); ctx.roundRect(x + 12, cy + 12, cw - 24, 168, 12); ctx.clip();
    ctx.drawImage(pc, 0, 60, PW, 430, x + 12, cy + 12, cw - 24, 168);
    ctx.restore();
    text(`${i + 1}`, x + 30, cy + 206, 15, '#c9a86a', 'center', 800, 'Verdana,sans-serif');
    text(lv.name, x + cw / 2, cy + 208, 19.5, '#fff3d6');
    text(lv.sub, x + cw / 2, cy + 234, 13.5, 'rgba(255,233,196,0.7)', 'center', 400, 'Verdana,sans-serif');
    for (let sIdx = 0; sIdx < 3; sIdx++) star(x + cw / 2 - 34 + sIdx * 34, cy + 264, 13, sIdx < save.stars[i] ? '#ffd76a' : 'rgba(255,233,196,0.2)');
    if (save.best[i]) text(`best ${save.best[i]}`, x + cw - 14, cy + 264, 12.5, '#c9a86a', 'right', 400, 'Verdana,sans-serif');
    buttons.push({ x, y: cy, w: cw, h: 292, action: () => { sfx.unlock(); sfx.click(); startLevel(i); } });
  });
  const totalStars = save.stars.reduce((a, b) => a + b, 0);
  text(totalStars ? `Progress: ${totalStars} of 15 stars — pick a scene, or press 1–5.` : 'Pick a scene to begin, or press 1–5.  Keyboard: arrows/WASD aim, Enter marks, Tab switches picture, H hint, M lens, P pause.', W / 2, 606, 16.5, '#ffe9c4', 'center', 400, 'Verdana,sans-serif');
  button(W / 2 - 170, 640, 340, 58, '▶  Start — Harbor Dawn', () => { sfx.unlock(); startLevel(0); }, { primary: true, size: 20 });
  text('Original procedural art & sound · plays fully offline · progress saved on this device', W / 2, 740, 14, 'rgba(255,233,196,0.5)', 'center', 400, 'Verdana,sans-serif');
}

function draw() {
  buttons = [];
  if (G.state === 'menu') { drawMenu(); return; }
  backdrop();
  drawHUD();
  drawPanels();
  drawBottomBar();
  drawLens();
  if (G.state === 'pause') drawPause();
  else if (G.state === 'complete') drawComplete(false);
  else if (G.state === 'campaign') drawComplete(true);
  else if (G.state === 'over') drawOver();
}

/* ---------- update ---------- */
function update(dt) {
  if (shotMode) return;
  clock += dt;
  if (G.state === 'play') {
    G.elapsed += dt;
    G.timeLeft -= dt;
    const sec = Math.ceil(G.timeLeft);
    if (sec <= 10 && sec > 0 && sec !== G.lastTickSecond) { G.lastTickSecond = sec; sfx.tick(); }
    if (G.timeLeft <= 0) { G.timeLeft = 0; gameOver(); }
    if (clock - G.lastFindAt > 7) G.combo = 1;
  }
  G.particles = G.particles.filter((pt) => (pt.life += dt) < pt.ttl);
  G.particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 190 * dt; });
  G.floaters = G.floaters.filter((f) => (f.life += dt) < 1.25);
  G.wrongs = G.wrongs.filter((w) => (w.life += dt) < 0.85);
}

/* ---------- input ---------- */
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (e) => { G.mouse = { ...G.mouse, ...toGame(e) }; });
canvas.addEventListener('mousedown', (e) => { G.mouse.down = true; sfx.unlock(); });
canvas.addEventListener('mouseup', () => { G.mouse.down = false; });
canvas.addEventListener('click', (e) => {
  const { x, y } = toGame(e);
  sfx.unlock();
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.action(); return; }
  }
  if (G.state !== 'play') return;
  if (y >= PY && y <= PY + PH) {
    if (x >= LX && x <= LX + PW) { G.kb.active = false; mark(0, x - LX, y - PY); }
    else if (x >= RX && x <= RX + PW) { G.kb.active = false; mark(1, x - RX, y - PY); }
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) || e.key === 'Tab') e.preventDefault();
  sfx.unlock();
  if (G.state === 'menu') {
    if (k >= '1' && k <= '5') startLevel(Number(k) - 1);
    else if (k === 'enter' || k === ' ') startLevel(0);
    return;
  }
  if (k === 'escape') { G.state = G.state === 'play' || G.state === 'pause' ? 'menu' : G.state; return; }
  if (k === 'p') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause') G.state = 'play'; return; }
  if (G.state === 'complete' || G.state === 'campaign' || G.state === 'over') {
    if (k === 'enter' || k === ' ') {
      if (G.state === 'over') startLevel(G.level, true);
      else if (G.state === 'complete' && G.level < 4) startLevel(G.level + 1, true);
      else startLevel(0);
    }
    return;
  }
  if (G.state !== 'play') return;
  const step = e.shiftKey ? 26 : 13;
  const move = (dx, dy) => { G.kb.active = true; G.kb.x = Math.max(8, Math.min(PW - 8, G.kb.x + dx)); G.kb.y = Math.max(8, Math.min(PH - 8, G.kb.y + dy)); };
  if (k === 'arrowleft' || k === 'a') move(-step, 0);
  else if (k === 'arrowright' || k === 'd') move(step, 0);
  else if (k === 'arrowup' || k === 'w') move(0, -step);
  else if (k === 'arrowdown' || k === 's') move(0, step);
  else if (e.key === 'Tab') { G.kb.active = true; G.kb.panel = 1 - G.kb.panel; }
  else if (k === 'enter' || k === ' ') { G.kb.active = true; mark(G.kb.panel, G.kb.x, G.kb.y); }
  else if (k === 'h') useHint();
  else if (k === 'm') G.lens = !G.lens;
  else if (k === 'r') startLevel(G.level, true);
});

/* ---------- deterministic screenshot setups ---------- */
function setupShot() {
  const setups = {
    cover: { level: 3, found: [2, 5, 6], score: 1450, time: 142, hints: 2, combo: 3, msg: 'Fruit changed!  4 differences remaining.' },
    play: { level: 0, found: [1, 2, 4], score: 1250, time: 138, hints: 3, combo: 2, msg: 'Buoy colour!  4 differences remaining.' },
    level3: { level: 2, found: [0, 3, 4], score: 980, time: 121, hints: 2, combo: 1, msg: 'Mushroom cap!  4 differences remaining.' },
    end: { level: 0, found: [0, 1, 2, 3, 4, 5, 6], score: 2185, time: 97, hints: 2, combo: 1, msg: 'All 7 found!', complete: true },
    start: null,
  };
  if (shot === 'start') { G.state = 'menu'; return; }
  const cfg = setups[shot] ?? setups.play;
  startLevel(cfg.level);
  cfg.found.forEach((i) => { G.found.add(i); G.foundAt[i] = 0; });
  G.score = cfg.score; G.timeLeft = cfg.time; G.hints = cfg.hints; G.combo = cfg.combo;
  G.mistakes = cfg.complete ? 1 : 0; G.hintsUsed = 3 - cfg.hints;
  say(cfg.msg, 999);
  // a few frozen sparkles around the newest marker
  const last = level().diffs[cfg.found[cfg.found.length - 1]];
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      G.particles.push({ panel: side, x: last.x + Math.cos(a) * (last.r + 16), y: last.y + Math.sin(a) * (last.r + 16), vx: 0, vy: 0, life: 0.15, ttl: 1, r: 3.2, c: i % 2 ? '#ffd76a' : '#7fd68a' });
    }
  }
  if (cfg.complete) {
    G.bonus = 485; G.starsEarned = 2; G.state = 'complete';
  }
}
if (shotMode) setupShot();

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
