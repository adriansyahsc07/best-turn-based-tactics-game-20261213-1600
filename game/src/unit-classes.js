// The six banner-company classes and six ash-raider kinds (boss included).
// Silhouette ids drive unit-art.js so every class reads at a glance.
export const PLAYER_CLASSES = {
  banneret: { name: 'Banneret', icon: 'B', shape: 'banner', color: '#ffd166', dark: '#8a5a12',
    hp: 30, move: 4, range: [1, 1], atk: 8, hit: 90, speed: 6,
    ability: 'Aegis Oath', abilityText: 'Shield an ally for 8. Aura: neighbours +10% hit, -2 damage taken.',
    blurb: 'Front-line anchor. Her banner makes everyone beside her braver and harder to hurt.' },
  lancer: { name: 'Lancer', icon: 'L', shape: 'lance', color: '#7bd3f7', dark: '#1d5f7a',
    hp: 26, move: 5, range: [1, 1], atk: 9, hit: 85, speed: 8,
    ability: 'Shove', abilityText: 'Push an adjacent enemy 1 tile for 3 damage. Shove them into fire!',
    blurb: 'Charges for +3 damage after moving 3+ tiles, then shoves raiders into the flames.' },
  embermage: { name: 'Embermage', icon: 'E', shape: 'mage', color: '#ff8c42', dark: '#7a2d08',
    hp: 20, move: 4, range: [1, 3], atk: 10, hit: 80, speed: 7,
    ability: 'Ignite', abilityText: 'Set a tile within 3 ablaze. Oil and forest burn hard and spread.',
    blurb: 'Her ember bolts leave oil on the ground. One spark turns a forest into a wall of fire.' },
  raincaller: { name: 'Raincaller', icon: 'R', shape: 'rain', color: '#6ee7b7', dark: '#14532d',
    hp: 22, move: 4, range: [1, 2], atk: 6, hit: 85, speed: 7,
    ability: 'Douse & Mend', abilityText: 'Heal an ally 10 and put out every flame around them.',
    blurb: 'Calls valley rain: heals allies, douses burning tiles, keeps the banner flying.' },
  skirmisher: { name: 'Skirmisher', icon: 'S', shape: 'blades', color: '#c4b5fd', dark: '#4c1d95',
    hp: 22, move: 6, range: [1, 1], atk: 8, hit: 92, speed: 11,
    ability: 'Slip Away', abilityText: 'Passive: may move again after attacking. +15% hit from a flank.',
    blurb: 'Fastest blade in the valley. Strikes from the flank, then is gone before the reply.' },
  arbalist: { name: 'Arbalist', icon: 'A', shape: 'crossbow', color: '#fda4af', dark: '#881337',
    hp: 21, move: 4, range: [2, 4], atk: 11, hit: 82, speed: 5,
    ability: 'Piercing Bolt', abilityText: 'A shot that ignores cover and hits the enemy behind the target too.',
    blurb: 'A heavy crossbow that punches through forest cover and the raider behind it.' },
};
export const ENEMY_CLASSES = {
  raider: { name: 'Ash Raider', icon: 'r', shape: 'axe', color: '#e5e7eb', dark: '#374151',
    hp: 18, move: 4, range: [1, 1], atk: 7, hit: 80, speed: 7,
    ability: 'Rush', abilityText: 'Charges the weakest defender.', blurb: 'Burns first, loots later.' },
  archer: { name: 'Cinder Archer', icon: 'a', shape: 'bow', color: '#fca5a5', dark: '#7f1d1d',
    hp: 15, move: 4, range: [2, 3], atk: 7, hit: 78, speed: 8,
    ability: 'Cover Shot', abilityText: 'Prefers forest and hill tiles.', blurb: 'Fire arrows from the treeline.' },
  brute: { name: 'Soot Brute', icon: 'b', shape: 'brute', color: '#d6d3d1', dark: '#292524',
    hp: 34, move: 3, range: [1, 1], atk: 11, hit: 75, speed: 4,
    ability: 'Crush', abilityText: 'Huge damage, slow feet.', blurb: 'A walking siege engine.' },
  cultist: { name: 'Pyre Cultist', icon: 'c', shape: 'cultist', color: '#fdba74', dark: '#9a3412',
    hp: 16, move: 4, range: [1, 3], atk: 8, hit: 80, speed: 6,
    ability: 'Kindle', abilityText: 'Ignites oil and forest near your units.', blurb: 'Worships the spreading fire.' },
  hound: { name: 'Ash Hound', icon: 'h', shape: 'hound', color: '#fde68a', dark: '#78350f',
    hp: 14, move: 6, range: [1, 1], atk: 6, hit: 88, speed: 9,
    ability: 'Harry', abilityText: 'Runs down wounded units.', blurb: 'All teeth and cinders.' },
  tyrant: { name: 'Pyre Tyrant', icon: 'T', shape: 'tyrant', color: '#ef4444', dark: '#450a0a',
    hp: 62, move: 3, range: [1, 2], atk: 13, hit: 85, speed: 6, boss: true,
    ability: 'Crown of Cinders', abilityText: 'Ignites the tiles around his target. Kill him to end it.',
    blurb: 'The raider king who set the valley alight.' },
  villager: { name: 'Miller Wren', icon: 'W', shape: 'villager', color: '#fef3c7', dark: '#92400e',
    hp: 16, move: 4, range: [1, 1], atk: 2, hit: 70, speed: 6,
    ability: 'Flee', abilityText: 'Escort her to the gate.', blurb: 'Knows every ford in the valley.' },
};
export const CLASS_ORDER = ['banneret', 'lancer', 'embermage', 'raincaller', 'skirmisher', 'arbalist'];
export const HERO_NAMES = { banneret: 'Mara', lancer: 'Tomas', embermage: 'Ilya',
  raincaller: 'Sef', skirmisher: 'Kit', arbalist: 'Odile', villager: 'Wren' };
export const UPGRADES = [
  { id: 'boots', name: 'Valley Boots', text: '+1 move for every hero.', icon: '»' },
  { id: 'hearts', name: 'Oath Hearts', text: '+6 max HP for every hero.', icon: '♥' },
  { id: 'edges', name: 'Whetstone Edges', text: '+2 attack for every hero.', icon: '†' },
  { id: 'eyes', name: 'Hawk Eyes', text: '+8% hit chance for every hero.', icon: '◎' },
  { id: 'cloaks', name: 'Wet Cloaks', text: 'Fire deals half damage to heroes.', icon: '≈' },
  { id: 'swift', name: 'Swift Banners', text: '+2 initiative speed for every hero.', icon: '⚑' },
  { id: 'oil', name: 'Extra Oil', text: 'Embermage bolts splash oil to neighbours.', icon: '●' },
  { id: 'rain', name: 'Deep Rain', text: 'Douse & Mend heals +6 more.', icon: '☂' },
  { id: 'aegis', name: 'Iron Aegis', text: 'Aegis Oath shields for +6 more.', icon: '⛨' },
];
export const DIFFICULTIES = {
  story: { name: 'Story', enemyHp: 0.8, enemyAtk: -2, enemyHit: -8, text: 'Gentle raiders. Learn the fire.' },
  veteran: { name: 'Veteran', enemyHp: 1, enemyAtk: 0, enemyHit: 0, text: 'The valley as it is.' },
  pyre: { name: 'Pyre', enemyHp: 1.25, enemyAtk: 2, enemyHit: 6, text: 'Everything burns faster.' },
};
export function classOf(unit) {
  return PLAYER_CLASSES[unit.cls] || ENEMY_CLASSES[unit.cls];
}
