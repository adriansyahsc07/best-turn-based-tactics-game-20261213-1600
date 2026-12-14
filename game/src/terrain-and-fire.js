// Terrain rules and the spreading fire that makes the ground a weapon.
// Fire spreads to flammable neighbours each round; water and rain stop it.
import { keyOf, manhattan } from './seeded-random.js';

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, cover: 0, flammable: false },
  f: { name: 'Forest', cost: 2, cover: 20, flammable: true },
  h: { name: 'Hill', cost: 2, cover: 0, height: true, flammable: false },
  w: { name: 'Water', cost: Infinity, cover: 0, flammable: false, wet: true },
  '#': { name: 'Rock', cost: Infinity, cover: 0, flammable: false, blocks: true },
  '=': { name: 'Bridge', cost: 1, cover: 0, flammable: true },
  o: { name: 'Oil slick', cost: 1, cover: 0, flammable: true, oily: true },
};
export function tileAt(map, x, y) {
  if (x < 0 || y < 0 || x >= map.rows[0].length || y >= map.rows.length) return '#';
  return map.rows[y][x];
}
export function terrainAt(map, x, y) { return TERRAIN[tileAt(map, x, y)]; }
export function neighbours(x, y) {
  return [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }];
}
// Breadth-first reachable tiles with terrain costs; units block passage.
export function reachableTiles(state, unit, budget) {
  const map = state.map, out = new Map();
  const occupied = new Set(state.units.filter(u => u.hp > 0 && u !== unit).map(u => keyOf(u.x, u.y)));
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  const best = new Map([[keyOf(unit.x, unit.y), 0]]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > (best.get(keyOf(cur.x, cur.y)) ?? 1e9)) continue;
    if (cur.cost > 0 || (cur.x === unit.x && cur.y === unit.y)) out.set(keyOf(cur.x, cur.y), cur);
    for (const n of neighbours(cur.x, cur.y)) {
      const t = terrainAt(map, n.x, n.y);
      if (!isFinite(t.cost) || occupied.has(keyOf(n.x, n.y))) continue;
      const cost = cur.cost + t.cost + (state.fires.has(keyOf(n.x, n.y)) ? 1 : 0);
      if (cost > budget || cost >= (best.get(keyOf(n.x, n.y)) ?? 1e9)) continue;
      best.set(keyOf(n.x, n.y), cost);
      queue.push({ x: n.x, y: n.y, cost, path: cur.path.concat([{ x: n.x, y: n.y }]) });
    }
  }
  out.delete(keyOf(unit.x, unit.y));
  return out;
}
// Line of sight: only rock blocks, sampled along the line between centres.
export function hasLineOfSight(map, a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + (b.x - a.x) * i / steps);
    const y = Math.round(a.y + (b.y - a.y) * i / steps);
    if ((x !== a.x || y !== a.y) && (x !== b.x || y !== b.y) && terrainAt(map, x, y).blocks) return false;
  }
  return true;
}
// Ignite a tile. Oil and forest burn for 2 rounds; plain ground only smoulders 1.
export function igniteTile(state, x, y, log) {
  const t = terrainAt(state.map, x, y);
  if (t.wet || t.blocks) return false;
  const k = keyOf(x, y);
  const rounds = t.oily ? 3 : t.flammable ? 2 : 1;
  if ((state.fires.get(k) || 0) < rounds) state.fires.set(k, rounds);
  if (log) log.push(t.oily ? 'Oil catches — the tile erupts!' : t.name + ' catches fire!');
  return true;
}
export function douseArea(state, cx, cy, radius) {
  let put = 0;
  for (const k of [...state.fires.keys()]) {
    const [x, y] = k.split(',').map(Number);
    if (Math.abs(x - cx) + Math.abs(y - cy) <= radius) { state.fires.delete(k); put++; }
  }
  return put;
}
// End-of-round fire: burning tiles hurt whoever stands there, then spread.
export function spreadFire(state, rng, log) {
  const fresh = [];
  for (const [k, left] of [...state.fires.entries()]) {
    const [x, y] = k.split(',').map(Number);
    for (const n of neighbours(x, y)) {
      const t = terrainAt(state.map, n.x, n.y);
      if (!t.flammable || state.fires.has(keyOf(n.x, n.y))) continue;
      const chance = t.oily ? 90 : 55;
      if (rng.chance(chance)) fresh.push(n);
    }
    if (left <= 1) state.fires.delete(k); else state.fires.set(k, left - 1);
  }
  for (const n of fresh) igniteTile(state, n.x, n.y, null);
  if (fresh.length && log) log.push('Fire spreads to ' + fresh.length + ' tile' + (fresh.length > 1 ? 's' : '') + '!');
  return fresh.length;
}
export function fireDamageAt(state, unit) {
  if (!state.fires.has(keyOf(unit.x, unit.y))) return 0;
  const oily = terrainAt(state.map, unit.x, unit.y).oily;
  let dmg = oily ? 7 : 4;
  if (unit.side === 'hero' && state.upgrades.includes('cloaks')) dmg = Math.ceil(dmg / 2);
  return dmg;
}
export function isFlanked(state, attacker, defender) {
  // A friendly unit on the opposite side of the defender grants the flank bonus.
  const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
  return state.units.some(u => u.hp > 0 && u.side === attacker.side && u !== attacker &&
    manhattan(u, defender) === 1 && (Math.sign(u.x - defender.x) === dx || Math.sign(u.y - defender.y) === dy));
}
