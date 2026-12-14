// Emberfall Tactics — rules engine: movement, combat, abilities, enemy AI.
import { CHAPTERS, CLASSES, TERRAIN } from './data.js';

export const W = 12, H = 9;
let uid = 0;
export function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const key = (x, y) => x + ',' + y;

export class Game {
  constructor(seed = 7) { this.rand = mulberry(seed); this.chapter = 0; this.screen = 'title'; this.load(0); }
  load(i) {
    const c = CHAPTERS[i]; this.chapter = i; this.map = c.map; this.turn = 1; this.phase = 'player';
    this.selected = null; this.movedFrom = null; this.log = [c.intro]; this.banner = c.title; this.bannerT = 2.6;
    this.units = c.units.map(u => {
      const b = CLASSES[u.cls], lv = u.lv - 1;
      return { id: ++uid, ...u, maxhp: b.hp + lv * 4, hp: b.hp + lv * 4, atk: b.atk + lv * 2, def: b.def + lv, spd: b.spd, mov: b.mov, rng: [...b.rng], hit: b.hit, crit: b.crit, acted: false, poison: 0, bulwark: 0, flash: 0, dx: u.x, dy: u.y };
    });
    this.cursor = { x: 1, y: 4 };
  }
  get ch() { return CHAPTERS[this.chapter]; }
  terrain(x, y) { return TERRAIN[this.map[y][x]]; }
  at(x, y) { return this.units.find(u => u.hp > 0 && u.x === x && u.y === y); }
  alive(side) { return this.units.filter(u => u.hp > 0 && u.side === side); }
  say(s) { this.log.unshift(s); this.log = this.log.slice(0, 6); }

  // Dijkstra over terrain costs; enemies block, allies can be passed but not stopped on.
  reach(u) {
    const best = new Map([[key(u.x, u.y), 0]]), prev = new Map(), q = [[0, u.x, u.y]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]); const [c, x, y] = q.shift();
      if (c > best.get(key(x, y))) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const occ = this.at(nx, ny); if (occ && occ.side !== u.side) continue;
        const nc = c + this.terrain(nx, ny).cost; if (nc > u.mov) continue;
        if (nc < (best.get(key(nx, ny)) ?? 99)) { best.set(key(nx, ny), nc); prev.set(key(nx, ny), key(x, y)); q.push([nc, nx, ny]); }
      }
    }
    const tiles = new Map();
    for (const [k, c] of best) { const [x, y] = k.split(',').map(Number); const occ = this.at(x, y); if (!occ || occ === u) tiles.set(k, c); }
    return { tiles, prev };
  }
  pathTo(u, tx, ty) {
    const { prev } = this.reach(u), path = []; let k = key(tx, ty);
    if (k !== key(u.x, u.y) && !prev.has(k)) return path;
    while (k) { const [x, y] = k.split(',').map(Number); path.unshift({ x, y }); if (k === key(u.x, u.y)) break; k = prev.get(k); }
    return path;
  }
  rangeOf(u, x = u.x, y = u.y) { const r = [...u.rng]; if (u.cls === 'archer' && this.map[y][x] === 'H') r[1]++; return r; }
  targetsFrom(u, x = u.x, y = u.y) {
    const [lo, hi] = this.rangeOf(u, x, y);
    return this.alive(u.side === 'player' ? 'enemy' : 'player').filter(t => { const d = Math.abs(t.x - x) + Math.abs(t.y - y); return d >= lo && d <= hi; });
  }
  forecast(a, d) {
    const t = this.terrain(d.x, d.y);
    const dmg = Math.max(0, a.atk - d.def - t.def - (d.bulwark ? 4 : 0));
    const hit = Math.max(5, Math.min(100, a.hit + (a.spd - d.spd) * 2 - t.avoid));
    const crit = Math.max(0, a.crit - Math.floor(d.spd / 2));
    const strikes = a.spd >= d.spd + 4 ? 2 : 1;
    const [lo, hi] = this.rangeOf(d); const dd = dist(a, d);
    const counter = dd >= lo && dd <= hi ? Math.max(0, d.atk - a.def - this.terrain(a.x, a.y).def - (a.bulwark ? 4 : 0)) : null;
    return { dmg, hit, crit, strikes, counter };
  }
  strike(a, d, scale = 1) {
    const f = this.forecast(a, d);
    if (this.rand() * 100 >= f.hit) { this.say(`${a.name} misses ${d.name}!`); return 0; }
    let dmg = Math.max(1, Math.round(f.dmg * scale));
    const crit = this.rand() * 100 < f.crit; if (crit) dmg *= 2;
    d.hp = Math.max(0, d.hp - dmg); d.flash = 0.35;
    this.say(`${a.name} hits ${d.name} for ${dmg}${crit ? ' — CRITICAL!' : ''}${d.hp === 0 ? ' — defeated!' : ''}`);
    return dmg;
  }
  attack(a, d) {
    const f = this.forecast(a, d);
    this.strike(a, d);
    if (d.hp > 0 && f.counter !== null) this.strike(d, a);
    if (d.hp > 0 && a.hp > 0 && f.strikes === 2) this.strike(a, d);
    a.acted = true; this.checkEnd();
  }
  ability(u, target) {
    const cls = u.cls;
    if (cls === 'knight') { u.hp = Math.min(u.maxhp, u.hp + 8); u.bulwark = 1; this.say(`${u.name} raises Bulwark (+8 HP, +4 DEF).`); }
    else if (cls === 'archer') { const ts = this.targetsFrom(u); if (!ts.length) return false; ts.forEach(t => this.strike(u, t, 0.6)); this.say(`${u.name}'s Volley rains on ${ts.length} foe(s).`); }
    else if (cls === 'mage' && target) { [target, ...this.alive('enemy').filter(e => e !== target && dist(e, target) === 1)].forEach(t => this.strike(u, t, 0.7)); this.say(`${u.name}'s Fireball bursts!`); }
    else if (cls === 'cleric' && target) { target.hp = Math.min(target.maxhp, target.hp + 14); target.flash = 0.35; this.say(`${u.name} mends ${target.name} (+14 HP).`); }
    else if (cls === 'rogue' && target) { this.strike(u, target); if (target.hp > 0) { target.poison = 2; this.say(`${target.name} is poisoned!`); } }
    else return false;
    u.acted = true; this.checkEnd(); return true;
  }
  checkEnd() {
    if (this.screen !== 'play') return;
    if (!this.alive('enemy').length) { this.screen = this.chapter >= CHAPTERS.length - 1 ? 'victory' : 'chapterclear'; this.banner = this.screen === 'victory' ? 'EMBERFALL AVERTED' : 'CHAPTER CLEAR'; this.bannerT = 3; }
    else if (!this.alive('player').length) { this.screen = 'defeat'; this.banner = 'THE PARTY HAS FALLEN'; this.bannerT = 3; }
  }
  endPhase() {
    this.selected = null;
    if (this.phase === 'player') { this.phase = 'enemy'; this.banner = 'ENEMY PHASE'; this.bannerT = 1.2; this.enemyQueue = this.alive('enemy'); this.enemyT = 0.7; }
    else {
      this.phase = 'player'; this.turn++; this.banner = 'PLAYER PHASE — Turn ' + this.turn; this.bannerT = 1.2;
      for (const u of this.units) {
        u.acted = false; if (u.bulwark) u.bulwark = 0;
        if (u.hp > 0 && u.poison > 0) { u.hp = Math.max(1, u.hp - 4); u.poison--; u.flash = 0.35; this.say(`${u.name} suffers poison (-4).`); }
        if (u.hp > 0 && this.terrain(u.x, u.y).heal) u.hp = Math.min(u.maxhp, u.hp + this.terrain(u.x, u.y).heal);
      }
    }
  }
  // Enemy AI: score every reachable tile by best attack it enables, cover, and distance.
  enemyStep() {
    const u = this.enemyQueue?.shift();
    if (!u) { if (this.screen === 'play') this.endPhase(); return; }
    if (u.hp <= 0) return;
    const { tiles } = this.reach(u); let best = null;
    for (const k of tiles.keys()) {
      const [x, y] = k.split(',').map(Number), ts = this.targetsFrom(u, x, y);
      let score = -Math.min(...this.alive('player').map(p => Math.abs(p.x - x) + Math.abs(p.y - y))) * 2 + this.terrain(x, y).def * 3 + this.terrain(x, y).avoid / 10;
      let target = null;
      for (const t of ts) { const f = this.forecast({ ...u, x, y }, t); const s = f.dmg * f.hit / 100 * f.strikes + (f.dmg * f.strikes >= t.hp ? 60 : 0) - (f.counter || 0) * 0.4; if (!target || s > target.s) target = { t, s }; }
      if (target) score += 40 + target.s;
      if (!best || score > best.score) best = { x, y, score, target: target?.t };
    }
    if (best) { u.x = best.x; u.y = best.y; if (best.target && best.target.hp > 0) this.attack(u, best.target); }
    u.acted = true; this.checkEnd();
  }
  update(dt) {
    if (this.bannerT > 0) this.bannerT -= dt;
    for (const u of this.units) { u.dx += (u.x - u.dx) * Math.min(1, dt * 10); u.dy += (u.y - u.dy) * Math.min(1, dt * 10); if (u.flash > 0) u.flash -= dt; }
    if (this.screen === 'play' && this.phase === 'enemy') { this.enemyT -= dt; if (this.enemyT <= 0) { this.enemyStep(); this.enemyT = 0.85; } }
  }
}
