// Damage forecast shown BEFORE committing: damage, hit chance, and every
// reason behind the numbers, so a miss is never a mystery.
import { classOf } from './unit-classes.js';
import { terrainAt, isFlanked, hasLineOfSight } from './terrain-and-fire.js';
import { clamp, manhattan, keyOf } from './seeded-random.js';

export function forecastAttack(state, attacker, defender, opts = {}) {
  const ac = classOf(attacker), dc = classOf(defender);
  const reasons = [];
  let hit = ac.hit + (attacker.hitBonus || 0);
  let dmg = ac.atk + (attacker.atkBonus || 0);
  const aTerr = terrainAt(state.map, attacker.x, attacker.y);
  const dTerr = terrainAt(state.map, defender.x, defender.y);
  reasons.push({ label: 'Base ' + ac.hit + '% · ' + dmg + ' dmg', delta: 0 });
  if (aTerr.height && !dTerr.height) { hit += 15; reasons.push({ label: 'Height +15%', delta: 15 }); }
  if (dTerr.height && !aTerr.height) { hit -= 10; reasons.push({ label: 'Target uphill −10%', delta: -10 }); }
  if (dTerr.cover && !opts.pierce) { hit -= dTerr.cover; reasons.push({ label: 'Forest cover −' + dTerr.cover + '%', delta: -dTerr.cover }); }
  if (opts.pierce && dTerr.cover) reasons.push({ label: 'Piercing: cover ignored', delta: 0 });
  if (isFlanked(state, attacker, defender)) {
    const bonus = attacker.cls === 'skirmisher' ? 15 : 10;
    hit += bonus; reasons.push({ label: 'Flank +' + bonus + '%', delta: bonus });
  }
  const bannerNear = state.units.some(u => u.hp > 0 && u.cls === 'banneret' &&
    u.side === attacker.side && manhattan(u, attacker) <= 1);
  if (bannerNear && attacker.cls !== 'banneret') { hit += 10; reasons.push({ label: 'Banner aura +10%', delta: 10 }); }
  if (attacker.cls === 'lancer' && (attacker.chargeTiles || 0) >= 3) {
    dmg += 3; reasons.push({ label: 'Charge +3 dmg', delta: 0 });
  }
  if (state.fires.has(keyOf(defender.x, defender.y))) {
    dmg += 2; reasons.push({ label: 'Target burning +2 dmg', delta: 0 });
  }
  const guardNear = state.units.some(u => u.hp > 0 && u.cls === 'banneret' &&
    u.side === defender.side && manhattan(u, defender) <= 1 && u !== defender);
  if (guardNear) { dmg = Math.max(1, dmg - 2); reasons.push({ label: 'Banner guard −2 dmg', delta: 0 }); }
  if (defender.shield > 0) reasons.push({ label: 'Shield absorbs ' + defender.shield, delta: 0 });
  hit = clamp(hit, 5, 100);
  const kill = dmg - (defender.shield || 0) >= defender.hp;
  return { hit, dmg, reasons, kill, defenderName: defender.name, defenderClass: dc.name,
    hpAfter: Math.max(0, defender.hp - Math.max(0, dmg - (defender.shield || 0))) };
}
export function canAttack(state, attacker, defender) {
  const c = classOf(attacker), d = manhattan(attacker, defender);
  if (d < c.range[0] || d > c.range[1]) return false;
  if (d > 1 && !hasLineOfSight(state.map, attacker, defender)) return false;
  return true;
}
export function attackTargetsFrom(state, attacker, x, y) {
  const ghost = { ...attacker, x, y };
  return state.units.filter(u => u.hp > 0 && u.side !== attacker.side && canAttack(state, ghost, u));
}
// Explain a miss with the single biggest penalty that applied.
export function explainMiss(forecast) {
  const worst = forecast.reasons.filter(r => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];
  if (!worst) return 'Missed — pure bad luck (' + forecast.hit + '% to hit).';
  const why = worst.label.replace(/ −\d+%$/, '').toLowerCase();
  return 'Missed — ' + why + ' (' + forecast.hit + '% to hit).';
}
export function expectedDamage(forecast) { return forecast.dmg * forecast.hit / 100; }
