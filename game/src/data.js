// Emberfall Tactics — chapters, terrain and unit classes.
// Terrain: . plain  F forest(+def/avoid, cost2)  H hill(+def, archer range+1, cost2)
//          W water(impassable)  T fort(heals, +def)  R road(cost1, no cover)
export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0, avoid: 0 },
  R: { name: 'Road', cost: 1, def: 0, avoid: 0 },
  F: { name: 'Forest', cost: 2, def: 2, avoid: 20 },
  H: { name: 'Hill', cost: 2, def: 1, avoid: 10 },
  T: { name: 'Fort', cost: 1, def: 3, avoid: 15, heal: 6 },
  W: { name: 'River', cost: 99, def: 0, avoid: 0 },
};
export const CLASSES = {
  knight: { label: 'Knight', icon: '♞', hp: 34, atk: 11, def: 7, spd: 5, mov: 5, rng: [1, 1], hit: 90, crit: 5, color: '#4da3ff', ability: 'Bulwark', abDesc: 'Heal 8 and +4 DEF until next turn' },
  archer: { label: 'Archer', icon: '➶', hp: 24, atk: 10, def: 3, spd: 8, mov: 5, rng: [2, 3], hit: 92, crit: 15, color: '#57d977', ability: 'Volley', abDesc: 'Strike every enemy in range for 60%' },
  mage: { label: 'Mage', icon: '✦', hp: 22, atk: 13, def: 2, spd: 6, mov: 4, rng: [1, 2], hit: 88, crit: 10, color: '#c792ff', ability: 'Fireball', abDesc: 'Splash: target and neighbours take 70%' },
  cleric: { label: 'Cleric', icon: '✚', hp: 25, atk: 7, def: 4, spd: 7, mov: 5, rng: [1, 1], hit: 90, crit: 0, color: '#ffd166', ability: 'Mend', abDesc: 'Heal an ally in 3 tiles for 14' },
  rogue: { label: 'Rogue', icon: '🗡', hp: 26, atk: 10, def: 4, spd: 11, mov: 6, rng: [1, 1], hit: 95, crit: 25, color: '#ff9f68', ability: 'Venom', abDesc: 'Attack that poisons for 4/turn' },
  brute: { label: 'Brute', icon: '♜', hp: 38, atk: 12, def: 5, spd: 4, mov: 4, rng: [1, 1], hit: 85, crit: 5, color: '#ff5d5d' },
  cultist: { label: 'Cultist', icon: '☾', hp: 23, atk: 12, def: 2, spd: 6, mov: 4, rng: [1, 2], hit: 86, crit: 10, color: '#ff5d8f' },
  lancer: { label: 'Lancer', icon: '♟', hp: 28, atk: 11, def: 5, spd: 9, mov: 7, rng: [1, 1], hit: 90, crit: 10, color: '#ff7a59' },
  warden: { label: 'Warden', icon: '♜', hp: 46, atk: 13, def: 8, spd: 5, mov: 4, rng: [1, 1], hit: 88, crit: 5, color: '#e5484d' },
};
const U = (cls, name, x, y, side, lv = 1) => ({ cls, name, x, y, side, lv });
export const CHAPTERS = [
  {
    title: 'Chapter I — The Ford at Dusk', objective: 'Rout the raiders holding the ford',
    intro: 'Raiders burned the tollhouse. Cross the river road and drive them off.',
    map: [
      '....FF....H.',
      '.FF....RR...',
      '....WW.R.FF.',
      '.H..WW.R....',
      '....WWRRR.T.',
      '.FF.WW.R....',
      '....WW.R.HF.',
      '..F....R....',
      '....FF.R..F.',
    ],
    units: [
      U('knight', 'Bram', 1, 4, 'player'), U('archer', 'Sella', 0, 3, 'player'), U('mage', 'Ivo', 0, 5, 'player'),
      U('cleric', 'Maren', 1, 6, 'player'), U('rogue', 'Pip', 1, 2, 'player'),
      U('brute', 'Raider', 9, 4, 'enemy'), U('lancer', 'Raider', 10, 3, 'enemy'), U('cultist', 'Hexer', 10, 5, 'enemy'),
      U('brute', 'Raider', 8, 6, 'enemy'), U('lancer', 'Raider', 9, 2, 'enemy'),
    ],
  },
  {
    title: 'Chapter II — Ashwood Ambush', objective: 'Defeat every cultist in the Ashwood',
    intro: 'The forest itself seems to watch. Forests grant cover — use them, or be used by them.',
    map: [
      'FF..F....FF.',
      'F.F...HH..F.',
      '..FF.F....F.',
      '.F...RRR..F.',
      '...F.RTR.F..',
      '.F...RRR...F',
      '..FF....FF..',
      '.F..HH....F.',
      'FF....F...FF',
    ],
    units: [
      U('knight', 'Bram', 1, 4, 'player', 2), U('archer', 'Sella', 0, 3, 'player', 2), U('mage', 'Ivo', 0, 5, 'player', 2),
      U('cleric', 'Maren', 1, 6, 'player', 2), U('rogue', 'Pip', 1, 2, 'player', 2),
      U('cultist', 'Cultist', 9, 4, 'enemy', 2), U('cultist', 'Cultist', 10, 2, 'enemy', 2), U('brute', 'Acolyte', 8, 6, 'enemy', 2),
      U('lancer', 'Acolyte', 10, 6, 'enemy', 2), U('rogue', 'Shade', 7, 1, 'enemy', 2), U('cultist', 'Cultist', 9, 7, 'enemy', 2),
    ],
  },
  {
    title: 'Chapter III — The Ember Warden', objective: 'Defeat the Ember Warden',
    intro: 'The Warden waits on the fort, wreathed in stolen fire. End the Emberfall.',
    map: [
      '..H....WW...',
      '.FF....WW.F.',
      '....RR.WW...',
      '.F..R..WW.H.',
      '....RRRRT...',
      '.H..R..WW.F.',
      '....RR.WW...',
      '.FF....WW...',
      '..H..F....F.',
    ],
    units: [
      U('knight', 'Bram', 1, 4, 'player', 3), U('archer', 'Sella', 0, 3, 'player', 3), U('mage', 'Ivo', 0, 5, 'player', 3),
      U('cleric', 'Maren', 1, 6, 'player', 3), U('rogue', 'Pip', 1, 2, 'player', 3),
      U('warden', 'Ember Warden', 9, 4, 'enemy', 3), U('cultist', 'Pyre Cultist', 10, 3, 'enemy', 3), U('cultist', 'Pyre Cultist', 10, 5, 'enemy', 3),
      U('brute', 'Gate Brute', 8, 2, 'enemy', 3), U('lancer', 'Gate Lancer', 8, 6, 'enemy', 3), U('brute', 'Gate Brute', 11, 4, 'enemy', 3),
    ],
  },
];
