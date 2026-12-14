// Emberfall Tactics — input, sound, game loop and screenshot staging.
import { Game, key, dist } from './engine.js';
import { draw, VIEW } from './render.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const g = new Game(Number(params.get('seed') || 7));
const ui = { reach: null, targets: null, hover: null, hoverUnit: null, forecast: null, mode: 'idle', help: false, abilityArm: false };
let scale = 1, ox = 0, oy = 0, muted = false, audio = null;

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ox = (canvas.width - VIEW.w * scale) / 2; oy = (canvas.height - VIEW.h * scale) / 2;
}
addEventListener('resize', resize); resize();

function beep(f, d = 0.09, type = 'triangle', v = 0.05) {
  if (muted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), gn = audio.createGain();
    o.type = type; o.frequency.value = f; gn.gain.setValueAtTime(v, audio.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + d);
    o.connect(gn).connect(audio.destination); o.start(); o.stop(audio.currentTime + d);
  } catch { /* sound is optional */ }
}
const sfx = { select: () => beep(660), move: () => beep(440, .07), hit: () => beep(160, .16, 'sawtooth', .07), heal: () => { beep(880); setTimeout(() => beep(1180), 90); }, turn: () => beep(520, .14), win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .22), i * 130)) };

function refresh() {
  ui.targets = null; ui.forecast = null;
  if (g.selected && ui.mode === 'moved') ui.targets = g.targetsFrom(g.selected);
  if (g.selected && ui.hoverUnit && ui.hoverUnit.side === 'enemy' && ui.mode === 'moved') ui.forecast = g.forecast(g.selected, ui.hoverUnit);
  status.textContent = `${g.ch.title}. Turn ${g.turn}, ${g.phase} phase. ${g.log[0] || ''}`;
}
function select(u) {
  g.selected = u; ui.mode = 'moving'; ui.abilityArm = false;
  ui.reach = u ? g.reach(u) : null; if (u) { g.cursor = { x: u.x, y: u.y }; sfx.select(); }
  refresh();
}
function finishUnit() { if (g.selected) g.selected.acted = true; g.selected = null; ui.reach = null; ui.mode = 'idle'; ui.abilityArm = false; refresh(); maybeAutoEnd(); }
function maybeAutoEnd() {
  if (g.screen === 'play' && g.phase === 'player' && g.alive('player').every(u => u.acted)) { sfx.turn(); g.endPhase(); }
  refresh();
}
function tryAbility() {
  const u = g.selected; if (!u || ui.mode !== 'moved') return;
  if (u.cls === 'knight' || u.cls === 'archer') { if (g.ability(u)) { sfx.heal(); finishUnit(); } else g.say('No enemy in range for Volley.'); }
  else { ui.abilityArm = true; g.say(u.cls === 'cleric' ? 'Click an ally within 3 tiles to Mend.' : 'Click an enemy in range for the ability.'); }
  refresh();
}
function clickTile(x, y) {
  if (g.screen !== 'play' || g.phase !== 'player') return;
  g.cursor = { x, y };
  const clicked = g.at(x, y);
  if (ui.abilityArm && g.selected) {
    const u = g.selected;
    const ok = u.cls === 'cleric' ? clicked?.side === 'player' && dist(u, clicked) <= 3
      : clicked?.side === 'enemy' && g.targetsFrom(u).includes(clicked);
    if (ok && g.ability(u, clicked)) { sfx.hit(); finishUnit(); return; }
    ui.abilityArm = false; refresh(); return;
  }
  if (ui.mode === 'moved' && g.selected) {
    if (clicked?.side === 'enemy' && g.targetsFrom(g.selected).includes(clicked)) { g.attack(g.selected, clicked); sfx.hit(); finishUnit(); return; }
    if (clicked === g.selected) { g.say(`${g.selected.name} waits.`); finishUnit(); return; }
    return;
  }
  if (clicked?.side === 'player' && !clicked.acted) { select(clicked); return; }
  if (g.selected && ui.reach?.tiles.has(key(x, y))) {
    g.movedFrom = { x: g.selected.x, y: g.selected.y };
    g.selected.x = x; g.selected.y = y; ui.mode = 'moved'; ui.reach = null; sfx.move(); refresh(); return;
  }
  select(null);
}
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * (canvas.width / r.width), py = (e.clientY - r.top) * (canvas.height / r.height);
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}
const inBtn = (p, b) => b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
canvas.addEventListener('pointermove', e => {
  const p = toGame(e);
  const tx = Math.floor((p.x - VIEW.bx) / VIEW.tile), ty = Math.floor((p.y - VIEW.by) / VIEW.tile);
  ui.hover = tx >= 0 && ty >= 0 && tx < 12 && ty < 9 ? { x: tx, y: ty } : null;
  ui.hoverUnit = ui.hover ? g.at(tx, ty) : null;
  if (ui.hover) g.cursor = ui.hover;
  refresh();
});
canvas.addEventListener('pointerdown', e => {
  const p = toGame(e);
  if (g.screen !== 'play') {
    if (inBtn(p, ui.startBtn)) {
      if (g.screen === 'chapterclear') g.load(g.chapter + 1);
      else if (g.screen === 'defeat') g.load(g.chapter);
      else g.load(0);
      g.screen = 'play'; sfx.turn(); refresh();
    }
    return;
  }
  if (inBtn(p, ui.endBtn) && g.phase === 'player') { g.selected = null; ui.reach = null; ui.mode = 'idle'; sfx.turn(); g.endPhase(); refresh(); return; }
  const tx = Math.floor((p.x - VIEW.bx) / VIEW.tile), ty = Math.floor((p.y - VIEW.by) / VIEW.tile);
  if (tx >= 0 && ty >= 0 && tx < 12 && ty < 9) clickTile(tx, ty);
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'm') muted = !muted;
  if (k === 'h') ui.help = !ui.help;
  if (g.screen !== 'play') { if (k === 'enter' || k === ' ') canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: innerWidth / 2, clientY: innerHeight * 0.64 })); return; }
  if (k.startsWith('arrow')) { e.preventDefault(); g.cursor.x = Math.max(0, Math.min(11, g.cursor.x + (k === 'arrowright') - (k === 'arrowleft'))); g.cursor.y = Math.max(0, Math.min(8, g.cursor.y + (k === 'arrowdown') - (k === 'arrowup'))); ui.hover = { ...g.cursor }; ui.hoverUnit = g.at(g.cursor.x, g.cursor.y); refresh(); }
  else if (k === 'enter') clickTile(g.cursor.x, g.cursor.y);
  else if (k === 'tab') { e.preventDefault(); const ready = g.alive('player').filter(u => !u.acted); if (ready.length) select(ready[(ready.indexOf(g.selected) + 1) % ready.length]); }
  else if (k === ' ') { e.preventDefault(); if (g.phase === 'player') { g.selected = null; ui.reach = null; ui.mode = 'idle'; g.endPhase(); refresh(); } }
  else if (k === 'a') tryAbility();
  else if (k === 'r') { g.load(g.chapter); g.screen = 'play'; select(null); }
  else if (k === 'escape') {
    if (ui.mode === 'moved' && g.selected && g.movedFrom) { g.selected.x = g.movedFrom.x; g.selected.y = g.movedFrom.y; g.selected.dx = g.selected.x; g.selected.dy = g.selected.y; select(g.selected); }
    else select(null);
  }
});

// Screenshot staging: real game states reached through the real rules.
const shot = params.get('shot');
if (shot === 'play' || shot === 'battle' || shot === 'end') {
  g.screen = 'play';
  if (shot === 'play') { const bram = g.units[0]; select(bram); }
  if (shot === 'battle') {
    g.load(1); g.screen = 'play'; g.turn = 3;
    const [bram, sella, ivo] = g.units; bram.x = 8; bram.y = 4; sella.x = 5; sella.y = 3; ivo.x = 5; ivo.y = 5;
    g.units.forEach(u => { u.dx = u.x; u.dy = u.y; });
    select(bram); g.movedFrom = { x: 7, y: 4 }; ui.mode = 'moved'; ui.reach = null;
    ui.hoverUnit = g.alive('enemy')[0]; g.cursor = { x: ui.hoverUnit.x, y: ui.hoverUnit.y }; refresh();
  }
  if (shot === 'end') { g.load(2); g.screen = 'victory'; g.turn = 9; g.units.forEach(u => { u.dx = u.x; u.dy = u.y; }); }
}
if (shot) g.bannerT = 0;
let last = performance.now(), wasScreen = g.screen;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  g.update(dt);
  if (g.screen !== wasScreen) { if (g.screen === 'victory' || g.screen === 'chapterclear') sfx.win(); wasScreen = g.screen; refresh(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0d1020'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  draw(ctx, g, ui, now / 1000);
  requestAnimationFrame(frame);
}
refresh();
requestAnimationFrame(frame);
