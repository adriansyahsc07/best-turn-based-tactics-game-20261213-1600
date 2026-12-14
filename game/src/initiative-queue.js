// Individual initiative: every unit acts in speed order, shown as a queue bar.
// Heroes win ties so the player plans first; the boss is never first.
export function buildInitiative(units) {
  return units.filter(u => u.hp > 0).slice().sort((a, b) =>
    (b.speed - a.speed) ||
    ((a.side === 'hero' ? 0 : 1) - (b.side === 'hero' ? 0 : 1)) ||
    (a.id - b.id));
}
export function activeUnit(state) {
  const alive = state.queue.filter(u => u.hp > 0);
  if (!alive.length) return null;
  return alive[Math.min(state.queueIndex, alive.length - 1)] || null;
}
export function upcomingUnits(state, count) {
  const alive = state.queue.filter(u => u.hp > 0);
  const out = [];
  for (let i = 0; i < Math.min(count, alive.length); i++) {
    out.push(alive[(state.queueIndex + i) % alive.length]);
  }
  return out;
}
// Advance to the next living unit; returns true when a new round begins.
export function advanceInitiative(state) {
  const alive = state.queue.filter(u => u.hp > 0);
  state.queueIndex += 1;
  if (state.queueIndex >= alive.length) {
    state.queueIndex = 0;
    state.round += 1;
    state.queue = buildInitiative(state.units);
    for (const u of state.units) { u.moved = false; u.acted = false; u.chargeTiles = 0; }
    return true;
  }
  return false;
}
export function speedLabel(unit) { return 'SPD ' + unit.speed; }
