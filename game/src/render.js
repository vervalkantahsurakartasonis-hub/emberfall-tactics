// Emberfall Tactics — canvas rendering: board, units, panels, overlays.
import { CLASSES, TERRAIN } from './data.js';
import { W, H, key } from './engine.js';

export const VIEW = { w: 1280, h: 720, bx: 24, by: 76, tile: 62 };
const { bx, by, tile } = VIEW;
const TILE_COLORS = { '.': ['#7fae56', '#74a24e'], R: ['#c9b083', '#bfa377'], F: ['#4d7c43', '#456f3c'], H: ['#9a8a5f', '#8d7d55'], T: ['#8b93a7', '#7d8598'], W: ['#3d7ea6', '#357293'] };

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function panel(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(16,20,38,.92)'; rr(c, x, y, w, h, 12); c.fill();
  c.strokeStyle = 'rgba(255,209,102,.45)'; c.lineWidth = 1.5; c.stroke();
  if (title) { c.fillStyle = '#ffd166'; c.font = 'bold 15px Georgia,serif'; c.textAlign = 'left'; c.fillText(title, x + 14, y + 24); }
}
function wrap(c, text, x, y, max, lh) {
  const words = text.split(' '); let line = '';
  for (const w of words) { if (c.measureText(line + w).width > max && line) { c.fillText(line, x, y); y += lh; line = ''; } line += w + ' '; }
  c.fillText(line, x, y); return y + lh;
}

function drawTile(c, g, x, y, t) {
  const ch = g.map[y][x], px = bx + x * tile, py = by + y * tile;
  c.fillStyle = TILE_COLORS[ch][(x + y) % 2]; c.fillRect(px, py, tile, tile);
  const seed = Math.sin(x * 127.1 + y * 311.7) * 43758.5, rnd = seed - Math.floor(seed);
  if (ch === 'F') for (let i = 0; i < 3; i++) {
    const tx = px + 12 + ((rnd * 97 + i * 19) % 38), ty = py + 34 + ((rnd * 57 + i * 13) % 18);
    c.fillStyle = '#5a3d24'; c.fillRect(tx - 2, ty, 4, 9);
    c.fillStyle = i ? '#2f5d33' : '#386b3a'; c.beginPath(); c.moveTo(tx, ty - 26); c.lineTo(tx - 11, ty + 2); c.lineTo(tx + 11, ty + 2); c.fill();
  } else if (ch === 'H') {
    c.fillStyle = '#6f6247'; c.beginPath(); c.moveTo(px + 8, py + 50); c.lineTo(px + 31, py + 14); c.lineTo(px + 54, py + 50); c.fill();
    c.fillStyle = '#e8e4d8'; c.beginPath(); c.moveTo(px + 24, py + 26); c.lineTo(px + 31, py + 14); c.lineTo(px + 38, py + 26); c.lineTo(px + 31, py + 30); c.fill();
  } else if (ch === 'W') {
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
    for (let i = 0; i < 2; i++) { c.beginPath(); const wy = py + 20 + i * 22 + Math.sin(t * 2 + x + i) * 2; c.moveTo(px + 8, wy); c.quadraticCurveTo(px + 20, wy - 6, px + 31, wy); c.quadraticCurveTo(px + 43, wy + 6, px + 54, wy); c.stroke(); }
  } else if (ch === 'T') {
    c.fillStyle = '#6b7280'; c.fillRect(px + 10, py + 18, 42, 34);
    c.fillStyle = '#565d6b'; for (let i = 0; i < 4; i++) c.fillRect(px + 10 + i * 11, py + 10, 7, 10);
    c.fillStyle = '#ffd166'; c.fillRect(px + 27, py + 34, 8, 18);
    c.fillStyle = '#e5484d'; c.beginPath(); c.moveTo(px + 31, py + 2); c.lineTo(px + 45, py + 7); c.lineTo(px + 31, py + 12); c.fill();
  } else if (ch === 'R') { c.fillStyle = 'rgba(120,95,60,.35)'; c.fillRect(px, py + 24, tile, 14); }
  else { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(px + 8 + rnd * 40, py + 10 + rnd * 38, 3, 7); c.fillRect(px + 14 + rnd * 30, py + 16 + rnd * 30, 3, 6); }
  c.strokeStyle = 'rgba(20,30,20,.25)'; c.lineWidth = 1; c.strokeRect(px + .5, py + .5, tile - 1, tile - 1);
}

function drawUnit(c, u, t) {
  const px = bx + u.dx * tile + tile / 2, py = by + u.dy * tile + tile / 2, cls = CLASSES[u.cls];
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(px, py + 20, 19, 6, 0, 0, 7); c.fill();
  const bob = Math.sin(t * 3 + u.id) * 1.5;
  c.fillStyle = u.flash > 0 ? '#ffffff' : cls.color;
  c.strokeStyle = u.side === 'player' ? '#dff1ff' : '#3a0d12'; c.lineWidth = 3;
  c.beginPath(); c.arc(px, py + bob, 21, 0, 7); c.fill(); c.stroke();
  c.fillStyle = u.side === 'player' ? '#10233f' : '#fff1f1';
  c.font = '22px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(cls.icon, px, py + bob + 1);
  if (u.acted && u.side === 'player') { c.fillStyle = 'rgba(10,14,28,.55)'; c.beginPath(); c.arc(px, py + bob, 21, 0, 7); c.fill(); }
  if (u.poison) { c.fillStyle = '#7ee787'; c.font = 'bold 13px sans-serif'; c.fillText('☠', px + 17, py - 16); }
  c.fillStyle = 'rgba(0,0,0,.65)'; rr(c, px - 20, py + 23, 40, 7, 3); c.fill();
  c.fillStyle = u.hp / u.maxhp > .35 ? '#57d977' : '#ff5d5d'; rr(c, px - 19, py + 24, 38 * u.hp / u.maxhp, 5, 2); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 10px sans-serif'; c.fillText(u.hp + '', px, py + 36);
  c.textBaseline = 'alphabetic';
}

export function draw(c, g, ui, t) {
  const grad = c.createLinearGradient(0, 0, 0, VIEW.h); grad.addColorStop(0, '#171c36'); grad.addColorStop(1, '#0d1020');
  c.fillStyle = grad; c.fillRect(0, 0, VIEW.w, VIEW.h);
  // header
  c.textAlign = 'left'; c.fillStyle = '#ffd166'; c.font = 'bold 26px Georgia,serif'; c.fillText('⚔ EMBERFALL TACTICS', 24, 38);
  c.fillStyle = '#cdd6f4'; c.font = '15px sans-serif';
  c.fillText(`${g.ch.title}   ·   Turn ${g.turn}   ·   ${g.phase === 'player' ? 'Player phase' : 'Enemy phase'}`, 24, 60);
  c.textAlign = 'right'; c.fillText(`Enemies left: ${g.alive('enemy').length}   Party: ${g.alive('player').length}/5`, VIEW.w - 24, 38);
  // board frame
  c.fillStyle = '#232a4a'; rr(c, bx - 8, by - 8, W * tile + 16, H * tile + 16, 14); c.fill();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTile(c, g, x, y, t);
  // move / attack overlays
  if (ui.reach && g.phase === 'player') {
    for (const k of ui.reach.tiles.keys()) { const [x, y] = k.split(',').map(Number); c.fillStyle = 'rgba(56,150,255,.55)'; c.fillRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4); }
    if (ui.hover && ui.reach.tiles.has(key(ui.hover.x, ui.hover.y)) && g.selected) {
      const path = g.pathTo(g.selected, ui.hover.x, ui.hover.y);
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath();
      path.forEach((p, i) => { const px = bx + p.x * tile + tile / 2, py = by + p.y * tile + tile / 2; i ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.stroke(); c.setLineDash([]);
    }
  }
  if (ui.targets) for (const u of ui.targets) { c.strokeStyle = '#ff5d5d'; c.lineWidth = 3; rr(c, bx + u.x * tile + 3, by + u.y * tile + 3, tile - 6, tile - 6, 8); c.stroke(); }
  if (g.selected) { c.strokeStyle = '#ffd166'; c.lineWidth = 3; rr(c, bx + g.selected.x * tile + 2, by + g.selected.y * tile + 2, tile - 4, tile - 4, 8); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; rr(c, bx + g.cursor.x * tile + 5, by + g.cursor.y * tile + 5, tile - 10, tile - 10, 6); c.stroke();
  for (const u of g.units) if (u.hp > 0) drawUnit(c, u, t);
  drawSide(c, g, ui);
  if (g.bannerT > 0 && g.screen === 'play') {
    c.fillStyle = 'rgba(10,13,28,.55)'; c.fillRect(0, 300, VIEW.w, 92);
    c.fillStyle = '#ffd166'; c.font = 'bold 44px Georgia,serif'; c.textAlign = 'center'; c.fillText(g.banner, VIEW.w / 2, 360);
  }
  if (g.screen !== 'play') drawOverlay(c, g, ui, t);
}

function drawSide(c, g, ui) {
  const x = bx + W * tile + 28, w = VIEW.w - x - 20;
  panel(c, x, by - 8, w, 150, 'OBJECTIVE');
  c.fillStyle = '#e6ebff'; c.font = '15px sans-serif'; c.textAlign = 'left';
  wrap(c, g.ch.objective, x + 14, by + 42, w - 28, 20);
  c.fillStyle = '#9fb3d9'; c.font = '13px sans-serif';
  const terr = TERRAIN[g.map[g.cursor.y][g.cursor.x]];
  c.fillText(`Cursor: ${terr.name}  DEF+${terr.def}  AVOID+${terr.avoid}${terr.heal ? '  heals ' + terr.heal : ''}`, x + 14, by + 108);
  // turn order
  panel(c, x, by + 158, w, 196, 'TURN ORDER');
  const order = [...g.units].filter(u => u.hp > 0).sort((a, b) => b.spd - a.spd);
  order.slice(0, 9).forEach((u, i) => {
    const y = by + 196 + i * 17;
    c.fillStyle = CLASSES[u.cls].color; c.beginPath(); c.arc(x + 22, y - 4, 7, 0, 7); c.fill();
    c.fillStyle = u.acted ? '#7d8598' : '#e6ebff'; c.font = '14px sans-serif';
    c.fillText(`${u.name} · ${CLASSES[u.cls].label}`, x + 38, y);
    c.textAlign = 'right'; c.fillText(`${u.hp}/${u.maxhp}`, x + w - 14, y); c.textAlign = 'left';
  });
  // selected / forecast
  panel(c, x, by + 370, w, 150, ui.forecast ? 'COMBAT FORECAST' : 'UNIT');
  c.fillStyle = '#e6ebff'; c.font = '14px sans-serif';
  if (ui.forecast && g.selected && ui.hoverUnit) {
    const a = g.selected, d = ui.hoverUnit, f = ui.forecast;
    c.fillText(`${a.name} → ${d.name}`, x + 14, by + 408);
    c.fillText(`Damage ${f.dmg}${f.strikes === 2 ? ' ×2' : ''}   Hit ${f.hit}%   Crit ${f.crit}%`, x + 14, by + 430);
    c.fillText(f.counter === null ? 'No counterattack' : `Counter ${f.counter} dmg`, x + 14, by + 452);
    c.fillStyle = '#ffd166'; c.fillText('Click again to attack · Esc cancels', x + 14, by + 480);
  } else if (g.selected) {
    const u = g.selected, cls = CLASSES[u.cls];
    c.fillText(`${u.name} — ${cls.label}  HP ${u.hp}/${u.maxhp}`, x + 14, by + 408);
    c.fillText(`ATK ${u.atk}  DEF ${u.def}  SPD ${u.spd}  MOV ${u.mov}  RNG ${u.rng[0]}-${u.rng[1]}`, x + 14, by + 430);
    if (cls.ability) { c.fillStyle = '#ffd166'; c.fillText(`[A] ${cls.ability}: ${cls.abDesc}`, x + 14, by + 452); }
    c.fillStyle = '#9fb3d9'; c.fillText(ui.mode === 'moved' ? 'Click red foe, [A] ability, or click self to Wait' : 'Click a blue tile to move', x + 14, by + 480);
  } else if (ui.hoverUnit) {
    const u = ui.hoverUnit;
    c.fillText(`${u.name} — ${CLASSES[u.cls].label}  HP ${u.hp}/${u.maxhp}`, x + 14, by + 408);
    c.fillText(`ATK ${u.atk}  DEF ${u.def}  SPD ${u.spd}  MOV ${u.mov}  RNG ${u.rng[0]}-${u.rng[1]}`, x + 14, by + 430);
  } else { c.fillStyle = '#9fb3d9'; wrap(c, 'Click a blue unit to move. Tab cycles units, Space ends the phase, H for help.', x + 14, by + 408, w - 28, 20); }
  // log + end turn button
  panel(c, x, by + 536, w, 92, 'BATTLE LOG');
  c.fillStyle = '#cdd6f4'; c.font = '13px sans-serif';
  g.log.slice(0, 3).forEach((s, i) => wrap(c, s, x + 14, by + 572 + i * 18, w - 28, 16));
  ui.endBtn = { x, y: VIEW.h - 46, w, h: 36 };
  c.fillStyle = g.phase === 'player' ? '#b7791f' : '#3a4166'; rr(c, x, VIEW.h - 46, w, 36, 10); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center';
  c.fillText(g.phase === 'player' ? 'END PHASE  [Space]' : 'ENEMY PHASE…', x + w / 2, VIEW.h - 22);
}

function drawOverlay(c, g, ui, t) {
  c.fillStyle = 'rgba(8,10,24,.72)'; c.fillRect(0, 0, VIEW.w, VIEW.h);
  c.textAlign = 'center';
  if (g.screen === 'title') {
    c.fillStyle = '#ffd166'; c.font = 'bold 76px Georgia,serif'; c.fillText('EMBERFALL', VIEW.w / 2, 210);
    c.font = 'bold 40px Georgia,serif'; c.fillStyle = '#ff9f68'; c.fillText('T A C T I C S', VIEW.w / 2, 262);
    c.fillStyle = '#e6ebff'; c.font = '19px sans-serif';
    wrap(c, 'Lead five heroes across three battles. Terrain, range and turn order decide who burns.', VIEW.w / 2 - 320, 320, 640, 26);
    c.font = '16px sans-serif'; c.fillStyle = '#9fb3d9';
    c.fillText('Click a unit → blue tiles move → red foes attack · [A] ability · Tab cycle · Space end phase', VIEW.w / 2, 400);
    c.fillStyle = '#b7791f'; rr(c, VIEW.w / 2 - 150, 440, 300, 56, 14); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 24px sans-serif'; c.fillText('BEGIN CHAPTER I', VIEW.w / 2, 477);
    ui.startBtn = { x: VIEW.w / 2 - 150, y: 440, w: 300, h: 56 };
  } else {
    const title = g.screen === 'victory' ? 'EMBERFALL AVERTED' : g.screen === 'defeat' ? 'THE PARTY HAS FALLEN' : 'CHAPTER CLEAR';
    c.fillStyle = '#ffd166'; c.font = 'bold 58px Georgia,serif'; c.fillText(title, VIEW.w / 2, 280);
    c.fillStyle = '#e6ebff'; c.font = '20px sans-serif';
    c.fillText(g.screen === 'victory' ? `The Warden is ash. Victory in ${g.turn} turns on the final field.` : g.screen === 'defeat' ? 'The embers claim another party. Try the chapter again.' : `${g.ch.title} complete in ${g.turn} turns. The party levels up!`, VIEW.w / 2, 340);
    c.fillStyle = '#b7791f'; rr(c, VIEW.w / 2 - 150, 400, 300, 56, 14); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif';
    c.fillText(g.screen === 'chapterclear' ? 'NEXT CHAPTER' : 'PLAY AGAIN', VIEW.w / 2, 437);
    ui.startBtn = { x: VIEW.w / 2 - 150, y: 400, w: 300, h: 56 };
  }
  if (ui.help) {
    panel(c, VIEW.w / 2 - 330, 120, 660, 480, 'HOW TO PLAY');
    c.fillStyle = '#e6ebff'; c.font = '16px sans-serif'; c.textAlign = 'left';
    const lines = ['• Each hero moves once and acts once per player phase.', '• Blue tiles are movement (terrain costs apply); red frames are foes in weapon range.', '• Forest +2 DEF/+20 avoid · Hill +1 DEF, archers +1 range · Fort +3 DEF and heals.', '• Faster units (SPD +4) strike twice. Defenders counter if you are in their range.', '• Abilities [A]: Bulwark, Volley, Fireball splash, Mend heal, Venom poison.', '• Archers cannot hit adjacent foes. Mages and cultists reach 2 tiles.', '• Keys: arrows move cursor, Enter select/confirm, Tab next unit, Space end phase,', '  Esc cancel (undoes a move), M mute, R restart chapter, H close help.', '• Win all three chapters to defeat the Ember Warden.'];
    lines.forEach((s, i) => c.fillText(s, VIEW.w / 2 - 300, 180 + i * 34));
  }
}
