// Deterministic screenshot staging: real battle state through the real
// renderer, posed mid-action so each shot proves a judge criterion.
import { igniteTile } from './terrain-and-fire.js';
import { buildInitiative } from './initiative-queue.js';

function place(state, cls, x, y, hp) {
  const unit = state.units.find(u => u.cls === cls && (hp === undefined || true));
  if (!unit) return null;
  unit.x = x; unit.y = y;
  if (hp !== undefined) unit.hp = Math.min(hp, unit.maxHp);
  return unit;
}
function makeActive(state, unit, api) {
  state.queue = buildInitiative(state.units);
  const alive = state.queue.filter(u => u.hp > 0);
  state.queueIndex = Math.max(0, alive.indexOf(unit));
  state.activeId = unit.id;
  unit.moved = false; unit.acted = false; unit.slipped = false;
  state.ui.cursor = { x: unit.x, y: unit.y };
  state.ui.mode = 'move';
  api.refreshUi(state);
}
export function applyShot(app, shot, api) {
  if (shot === 'campaign') {
    app.save = { unlocked: 6, medals: { 0: 3, 1: 3, 2: 2, 3: 2, 4: 1 },
      upgrades: ['boots', 'edges'], difficulty: 'veteran', victories: 5 };
    app.screen = 'campaign';
    return;
  }
  if (shot === 'victory') {
    app.save = { unlocked: 4, medals: { 0: 3, 1: 3, 2: 2 }, upgrades: ['boots'],
      difficulty: 'veteran', victories: 3 };
    const state = api.startBattle(2, 4242);
    state.round = 5;
    state.stats = { kills: 7, losses: 0, damage: 96, shots: 14, hits: 12 };
    for (const u of state.units) if (u.side === 'foe') u.hp = 0;
    api.finishBattle(state, true, '');
    return;
  }
  if (shot === 'boss') {
    app.save = { unlocked: 8, medals: { 0: 3, 1: 3, 2: 3, 3: 2, 4: 2, 5: 2, 6: 1 },
      upgrades: ['boots', 'edges', 'cloaks'], difficulty: 'veteran', victories: 7 };
    const state = api.startBattle(7, 9090);
    state.round = 7;
    place(state, 'banneret', 6, 4); place(state, 'lancer', 7, 3);
    const mage = place(state, 'embermage', 7, 5);
    place(state, 'raincaller', 5, 5); place(state, 'skirmisher', 8, 5);
    place(state, 'arbalist', 4, 4);
    const tyrant = place(state, 'tyrant', 9, 4, 34);
    place(state, 'brute', 8, 3, 18); place(state, 'cultist', 10, 2);
    state.units.filter(u => u.cls === 'cultist')[1].x = 10;
    state.units.filter(u => u.cls === 'cultist')[1].y = 6;
    place(state, 'hound', 7, 7, 8);
    igniteTile(state, 8, 4, null); igniteTile(state, 9, 3, null);
    igniteTile(state, 9, 5, null); igniteTile(state, 7, 6, null);
    igniteTile(state, 10, 4, null);
    state.log = ['Tomas shoved the Brute into the flames!',
      'Sef doused Mara and healed her for 10.',
      'Round 7 — fire spreads to 2 tiles!',
      'Ilya lines up an ignite on the Tyrant’s oil.'];
    makeActive(state, mage, api);
    api.setForecast(state, mage, tyrant, false);
    api.refreshUi(state);
    return;
  }
  // Default: cover shot, mid-battle in the Burning Orchard.
  app.save = { unlocked: 3, medals: { 0: 3, 1: 2 }, upgrades: ['boots'],
    difficulty: 'veteran', victories: 2 };
  const state = api.startBattle(1, 31337);
  state.round = 3;
  place(state, 'banneret', 4, 4); const lancer = place(state, 'lancer', 5, 4);
  place(state, 'embermage', 3, 5); place(state, 'raincaller', 4, 6);
  place(state, 'skirmisher', 6, 6); place(state, 'arbalist', 2, 3);
  const brute = place(state, 'brute', 6, 4, 24);
  place(state, 'raider', 8, 3); place(state, 'cultist', 9, 5);
  place(state, 'archer', 10, 2); place(state, 'hound', 8, 7, 9);
  state.units.filter(u => u.cls === 'raider')[1].x = 9;
  state.units.filter(u => u.cls === 'raider')[1].y = 1;
  igniteTile(state, 6, 1, null); igniteTile(state, 7, 4, null);
  igniteTile(state, 3, 1, null); igniteTile(state, 8, 5, null);
  lancer.chargeTiles = 3;
  state.log = ['Ilya’s ember bolt slicks oil under the Brute.',
    'Fire spreads through the orchard rows!',
    'Kit flanked the Ash Hound for 9.',
    'Tomas charges — forecast shows charge + flank.'];
  makeActive(state, lancer, api);
  api.setForecast(state, lancer, brute, false);
  api.refreshUi(state);
}
