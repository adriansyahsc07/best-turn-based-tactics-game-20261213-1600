// Enemy AI: scores every reachable tile against every target. It hunts weak
// units, takes cover and hills, avoids standing in fire, and cultists ignite
// oil or forest beside heroes instead of wasting a weak shot.
import { classOf } from './unit-classes.js';
import { reachableTiles, terrainAt, neighbours } from './terrain-and-fire.js';
import { forecastAttack, attackTargetsFrom, expectedDamage } from './damage-forecast.js';
import { manhattan, keyOf } from './seeded-random.js';

function tileScore(state, unit, x, y) {
  const t = terrainAt(state.map, x, y);
  let score = 0;
  if (t.cover) score += 3;
  if (t.height) score += 3;
  if (state.fires.has(keyOf(x, y))) score -= 30;
  if (t.oily) score -= 6;
  for (const n of neighbours(x, y)) if (state.fires.has(keyOf(n.x, n.y))) score -= 4;
  const heroes = state.units.filter(u => u.hp > 0 && u.side === 'hero');
  const nearest = Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y)), 99);
  const ranged = classOf(unit).range[1] > 1;
  score += ranged ? -Math.abs(nearest - 3) * 1.2 : -nearest * 2.2;
  // Escort maps: hounds and raiders smell the miller first.
  const villager = heroes.find(h => h.cls === 'villager');
  if (villager && (unit.cls === 'hound' || unit.cls === 'raider')) {
    score -= (Math.abs(villager.x - x) + Math.abs(villager.y - y)) * 1.5;
  }
  return score;
}
export function planEnemyTurn(state, unit) {
  const cls = classOf(unit);
  const spots = [{ x: unit.x, y: unit.y, cost: 0, path: [] },
    ...reachableTiles(state, unit, cls.move).values()];
  let best = null;
  for (const spot of spots) {
    const ghost = { ...unit, x: spot.x, y: spot.y, chargeTiles: spot.path ? spot.path.length : 0 };
    const base = tileScore(state, unit, spot.x, spot.y) - (spot.cost || 0) * 0.15;
    const targets = attackTargetsFrom(state, unit, spot.x, spot.y);
    if (!targets.length) {
      const score = base;
      if (!best || score > best.score) best = { score, moveTo: spot, target: null };
      continue;
    }
    for (const target of targets) {
      const fc = forecastAttack(state, ghost, target);
      let score = base + expectedDamage(fc) * 2.4;
      if (fc.kill) score += 26;
      score += (1 - target.hp / target.maxHp) * 9;      // finish the wounded
      if (target.cls === 'villager') score += 14;
      if (target.cls === 'raincaller' || target.cls === 'embermage') score += 4;
      if (!best || score > best.score) best = { score, moveTo: spot, target };
    }
  }
  // Cultists and the Tyrant prefer kindling a hero's tile when it will burn.
  if (unit.cls === 'cultist' || unit.cls === 'tyrant') {
    const kindle = findKindleTile(state, unit, best);
    if (kindle) return { moveTo: kindle.moveTo, target: null, ignite: kindle.tile };
  }
  return best || { moveTo: { x: unit.x, y: unit.y }, target: null };
}
function findKindleTile(state, unit, bestAttack) {
  const heroes = state.units.filter(u => u.hp > 0 && u.side === 'hero');
  const spots = [{ x: unit.x, y: unit.y }, ...reachableTiles(state, unit, classOf(unit).move).values()];
  for (const spot of spots) {
    for (const hero of heroes) {
      if (Math.abs(hero.x - spot.x) + Math.abs(hero.y - spot.y) > 3) continue;
      const t = terrainAt(state.map, hero.x, hero.y);
      if ((t.oily || t.flammable) && !state.fires.has(keyOf(hero.x, hero.y))) {
        const value = t.oily ? 30 : 20;
        if (!bestAttack || value > bestAttack.score - 8) {
          return { moveTo: spot, tile: { x: hero.x, y: hero.y } };
        }
      }
    }
  }
  return null;
}
export function describePlan(unit, plan) {
  if (plan.ignite) return unit.name + ' kindles the ground!';
  if (plan.target) return unit.name + ' attacks ' + plan.target.name + '.';
  return unit.name + ' advances.';
}
export { manhattan };
