// EMBER BANNER — main game flow: battle state, player actions, abilities,
// enemy turns, objectives, medals, upgrades, input and the render loop.
import { CAMPAIGN_MAPS, mapByIndex } from './campaign-maps.js';
import { PLAYER_CLASSES, ENEMY_CLASSES, HERO_NAMES, UPGRADES, DIFFICULTIES, classOf } from './unit-classes.js';
import { reachableTiles, terrainAt, igniteTile, douseArea, spreadFire, fireDamageAt, neighbours } from './terrain-and-fire.js';
import { buildInitiative, advanceInitiative } from './initiative-queue.js';
import { forecastAttack, canAttack, attackTargetsFrom, explainMiss } from './damage-forecast.js';
import { planEnemyTurn } from './enemy-ai.js';
import { drawBoard, drawInitiativeBar, tileFromPixel, LAYOUT } from './board-renderer.js';
import { drawSidePanel, drawLogBar, drawTitle, drawCampaign, drawVictory, drawDefeat, drawHelp } from './hud-and-panels.js';
import { loadSave, storeSave, recordVictory } from './save-game.js';
import { makeRng, keyOf, manhattan, clamp, shuffleWith } from './seeded-random.js';
import { sfx, setMuted, isMuted } from './audio-synth.js';
import { applyShot } from './shots.js';

export const app = { screen: 'title', save: loadSave(), battle: null, buttons: [],
  help: false, upgradeChoices: [], lastResult: null, shot: null, fixedTime: null, mapIndex: 0 };
let battleToken = 0;
let nextUnitId = 1;

function makeUnit(cls, x, y, side, save, difficulty) {
  const c = PLAYER_CLASSES[cls] || ENEMY_CLASSES[cls];
  const up = save.upgrades;
  const diff = DIFFICULTIES[difficulty];
  let hp = c.hp, atkBonus = 0, hitBonus = 0, speed = c.speed;
  if (side === 'hero' && cls !== 'villager') {
    if (up.includes('hearts')) hp += 6;
    if (up.includes('edges')) atkBonus += 2;
    if (up.includes('eyes')) hitBonus += 8;
    if (up.includes('swift')) speed += 2;
  }
  if (side === 'foe') {
    hp = Math.round(hp * diff.enemyHp);
    atkBonus += diff.enemyAtk; hitBonus += diff.enemyHit;
  }
  return { id: nextUnitId++, cls, side, x, y, hp, maxHp: hp, shield: 0,
    name: side === 'hero' ? (HERO_NAMES[cls] || c.name) : c.name,
    speed, atkBonus, hitBonus, moved: false, acted: false, chargeTiles: 0 };
}
export function createBattle(mapIndex, save, seed) {
  const base = mapByIndex(mapIndex);
  const map = { ...base, rows: base.rows.slice() }; // mutable copy: oil can be spilled
  const units = [
    ...base.heroes.map(([cls, x, y]) => makeUnit(cls, x, y, 'hero', save, save.difficulty)),
    ...base.foes.map(([cls, x, y]) => makeUnit(cls, x, y, 'foe', save, save.difficulty)),
  ];
  const fires = new Map();
  const state = { map, mapIndex, units, fires, queue: [], queueIndex: 0, round: 1,
    objectiveText: base.objectiveText, log: [], ui: { mode: 'move', cursor: { x: 1, y: 4 }, floaters: [] },
    forecast: null, undoSnapshot: null, over: false, activeId: null,
    rng: makeRng(seed || (1234 + mapIndex * 777)), upgrades: save.upgrades.slice(),
    difficulty: save.difficulty, token: ++battleToken,
    stats: { kills: 0, losses: 0, damage: 0, shots: 0, hits: 0 } };
  for (const [x, y] of base.fires) igniteTile(state, x, y, null);
  state.queue = buildInitiative(units);
  state.log.push(base.name + ': ' + base.objectiveText + '.');
  state.log.push('Fire spreads every round. Use it — or douse it.');
  return state;
}
export function activeOf(state) {
  const alive = state.queue.filter(u => u.hp > 0);
  return alive[clamp(state.queueIndex, 0, Math.max(0, alive.length - 1))] || null;
}
export function refreshUi(state) {
  const active = activeOf(state);
  state.activeId = active ? active.id : null;
  state.ui.moveTiles = null; state.ui.attackTargets = []; state.ui.abilityTiles = null;
  if (!active || active.side !== 'hero' || state.over) return;
  const c = classOf(active);
  const canMove = !active.moved || (active.cls === 'skirmisher' && active.acted && !active.slipped);
  if (canMove && state.ui.mode !== 'ability') {
    const budget = c.move + (state.upgrades.includes('boots') && active.cls !== 'villager' ? 1 : 0);
    state.ui.moveTiles = reachableTiles(state, active, budget);
  }
  if (!active.acted) state.ui.attackTargets = attackTargetsFrom(state, active, active.x, active.y);
  if (state.ui.mode === 'ability' && !active.acted) {
    state.ui.abilityTiles = abilityTiles(state, active);
    if (active.cls === 'arbalist') state.ui.attackTargets = attackTargetsFrom(state, active, active.x, active.y);
  }
}
function abilityTiles(state, unit) {
  const tiles = new Set();
  const range = unit.cls === 'lancer' ? 1 : unit.cls === 'banneret' ? 2 : 3;
  for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
    if (Math.abs(x - unit.x) + Math.abs(y - unit.y) <= range) tiles.add(keyOf(x, y));
  }
  return tiles;
}
function addFloater(state, x, y, text, color) {
  state.ui.floaters.push({ x, y, text, color, age: 0 });
}
function damageUnit(state, unit, raw, source) {
  let dmg = raw;
  if (unit.shield > 0) { const absorbed = Math.min(unit.shield, dmg); unit.shield -= absorbed; dmg -= absorbed; }
  unit.hp -= dmg;
  addFloater(state, unit.x, unit.y, '-' + raw, unit.side === 'hero' ? '#fca5a5' : '#fde68a');
  if (unit.hp <= 0) {
    unit.hp = 0;
    state.log.push(unit.name + ' falls' + (source ? ' to ' + source : '') + '!');
    if (unit.side === 'foe') state.stats.kills++; else state.stats.losses++;
    sfx.death();
  }
  return dmg;
}
export function setForecast(state, attacker, defender, pierce) {
  state.forecast = { attacker, defender, pierce: !!pierce,
    fc: forecastAttack(state, attacker, defender, { pierce }) };
}
function resolveAttack(state, attacker, defender, pierce) {
  const fc = forecastAttack(state, attacker, defender, { pierce });
  state.stats.shots += attacker.side === 'hero' ? 1 : 0;
  if (state.rng.chance(fc.hit)) {
    state.stats.hits += attacker.side === 'hero' ? 1 : 0;
    if (attacker.side === 'hero') state.stats.damage += fc.dmg;
    state.log.push(attacker.name + ' hits ' + defender.name + ' for ' + fc.dmg +
      ' (' + fc.hit + '% to hit).');
    sfx.hit();
    damageUnit(state, defender, fc.dmg, attacker.name);
    if (attacker.cls === 'embermage' && defender.hp > 0) spillOil(state, defender.x, defender.y);
    if (attacker.cls === 'tyrant') {
      igniteTile(state, defender.x, defender.y, state.log);
      for (const n of neighbours(defender.x, defender.y)) {
        if (state.rng.chance(45)) igniteTile(state, n.x, n.y, null);
      }
      state.log.push('The Tyrant’s crown sets the ground ablaze!');
      sfx.fire();
    }
    if (pierce) {
      const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
      const behind = state.units.find(u => u.hp > 0 && u.side !== attacker.side &&
        u.x === defender.x + dx && u.y === defender.y + dy);
      if (behind) {
        state.log.push('The bolt pierces through into ' + behind.name + '!');
        damageUnit(state, behind, Math.ceil(fc.dmg / 2), 'the piercing bolt');
      }
    }
  } else {
    state.log.push(attacker.name + ': ' + explainMiss(fc));
    addFloater(state, defender.x, defender.y, 'MISS', '#e5e7eb');
    sfx.miss();
  }
  attacker.acted = true;
  state.forecast = null;
}
function spillOil(state, x, y) {
  const t = terrainAt(state.map, x, y);
  if (t.wet || t.blocks) return;
  const row = state.map.rows[y];
  state.map.rows[y] = row.slice(0, x) + 'o' + row.slice(x + 1);
  state.log.push('Ember oil slicks the ground — ignite it!');
  if (state.upgrades.includes('oil')) {
    for (const n of neighbours(x, y)) {
      const nt = terrainAt(state.map, n.x, n.y);
      if (!nt.wet && !nt.blocks && nt.name === 'Plain') {
        const r = state.map.rows[n.y];
        state.map.rows[n.y] = r.slice(0, n.x) + 'o' + r.slice(n.x + 1);
      }
    }
  }
}
function useAbility(state, unit, x, y) {
  const target = state.units.find(u => u.hp > 0 && u.x === x && u.y === y);
  const dist = Math.abs(x - unit.x) + Math.abs(y - unit.y);
  if (unit.cls === 'banneret' && target && target.side === 'hero' && dist <= 2) {
    const amount = 8 + (state.upgrades.includes('aegis') ? 6 : 0);
    target.shield += amount;
    state.log.push(unit.name + ' shields ' + target.name + ' for ' + amount + ' (Aegis Oath).');
    addFloater(state, x, y, '⛨+' + amount, '#7dd3fc'); sfx.heal();
  } else if (unit.cls === 'lancer' && target && target.side === 'foe' && dist === 1) {
    const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
    const nx = target.x + dx, ny = target.y + dy;
    const blocked = state.units.some(u => u.hp > 0 && u.x === nx && u.y === ny) ||
      !isFinite(terrainAt(state.map, nx, ny).cost);
    state.log.push(unit.name + ' shoves ' + target.name + (blocked ? ' into the obstacle!' : '!'));
    sfx.shove();
    damageUnit(state, target, blocked ? 6 : 3, 'the shove');
    if (!blocked && target.hp > 0) {
      target.x = nx; target.y = ny;
      if (state.fires.has(keyOf(nx, ny))) {
        state.log.push(target.name + ' lands in the flames!');
        damageUnit(state, target, 4, 'the fire');
        sfx.fire();
      }
    }
  } else if (unit.cls === 'embermage' && dist <= 3) {
    if (!igniteTile(state, x, y, state.log)) { state.log.push('That tile cannot burn.'); return false; }
    state.log.push(unit.name + ' ignites the ' + terrainAt(state.map, x, y).name.toLowerCase() + '!');
    if (target && target.side === 'foe') damageUnit(state, target, 4, 'the ignition');
    sfx.fire();
  } else if (unit.cls === 'raincaller' && dist <= 3) {
    const put = douseArea(state, x, y, 1);
    if (target && target.side === 'hero') {
      const heal = 10 + (state.upgrades.includes('rain') ? 6 : 0);
      target.hp = Math.min(target.maxHp, target.hp + heal);
      state.log.push(unit.name + ' mends ' + target.name + ' (+' + heal + ' HP)' +
        (put ? ' and douses ' + put + ' fire' + (put > 1 ? 's' : '') : '') + '.');
      addFloater(state, x, y, '+' + heal, '#6ee7b7');
    } else {
      state.log.push(unit.name + ' calls rain — ' + put + ' fire' + (put === 1 ? '' : 's') + ' doused.');
    }
    sfx.heal();
  } else if (unit.cls === 'arbalist' && target && target.side === 'foe' && canAttack(state, unit, target)) {
    state.log.push(unit.name + ' looses a piercing bolt!');
    resolveAttack(state, unit, target, true);
    state.ui.mode = 'move';
    afterAction(state);
    return true;
  } else {
    state.log.push('No valid target there.'); return false;
  }
  unit.acted = true;
  state.ui.mode = 'move';
  state.forecast = null;
  afterAction(state);
  return true;
}
function checkEnd(state) {
  if (state.over) return true;
  const heroes = state.units.filter(u => u.side === 'hero' && u.hp > 0);
  const foes = state.units.filter(u => u.side === 'foe' && u.hp > 0);
  const map = state.map;
  let win = false, lose = false, reason = '';
  if (map.objective === 'rout' && !foes.length) win = true;
  if (map.objective === 'boss' && !state.units.some(u => u.cls === 'tyrant' && u.hp > 0)) win = true;
  if (map.objective === 'seize' && heroes.some(u => u.x === map.gateTile[0] && u.y === map.gateTile[1])) win = true;
  if (map.objective === 'escort') {
    const wren = state.units.find(u => u.cls === 'villager');
    if (wren.hp <= 0) { lose = true; reason = 'Miller Wren has fallen.'; }
    else if (wren.x === map.gateTile[0] && wren.y === map.gateTile[1]) win = true;
  }
  if (map.objective === 'hold' && state.round > map.holdRounds) win = true;
  if (!heroes.length) { lose = true; reason = 'The whole company has fallen.'; }
  if (win) finishBattle(state, true, '');
  else if (lose) finishBattle(state, false, reason);
  return win || lose;
}
function finishBattle(state, won, reason) {
  state.over = true;
  const map = state.map;
  const noLosses = state.stats.losses === 0;
  const underPar = state.round <= map.par;
  const medals = won ? 1 + (noLosses ? 1 : 0) + (underPar ? 1 : 0) : 0;
  app.lastResult = { won, reason, mapName: map.name, mapIndex: state.mapIndex,
    nextMap: state.mapIndex + 1, rounds: Math.min(state.round, map.holdRounds || state.round),
    par: map.par, medals, noLosses, underPar, kills: state.stats.kills,
    losses: state.stats.losses, damage: state.stats.damage };
  if (won) {
    if (!app.shot) recordVictory(app.save, state.mapIndex, medals);
    const owned = new Set(app.save.upgrades);
    app.upgradeChoices = app.shot ? UPGRADES.slice(0, 3)
      : shuffleWith(state.rng, UPGRADES.filter(u => !owned.has(u.id))).slice(0, 3);
    app.screen = 'victory'; sfx.victory();
  } else {
    app.screen = 'defeat'; sfx.defeat();
  }
}
function afterAction(state) {
  refreshUi(state);
  if (checkEnd(state)) return;
  const active = activeOf(state);
  if (active && active.side === 'hero' && active.moved && active.acted &&
      !(active.cls === 'skirmisher' && !active.slipped)) {
    endActivation(state);
  }
}
function endActivation(state) {
  if (state.over) return;
  state.forecast = null; state.undoSnapshot = null; state.ui.mode = 'move';
  const newRound = advanceInitiative(state);
  if (newRound) {
    spreadFire(state, state.rng, state.log);
    state.log.push('— Round ' + state.round + ' —');
    if (checkEnd(state)) return;
  }
  beginActivation(state);
}
function beginActivation(state) {
  if (state.over) return;
  const active = activeOf(state);
  if (!active) return;
  state.activeId = active.id;
  state.ui.cursor = { x: active.x, y: active.y };
  const burn = fireDamageAt(state, active);
  if (burn > 0) {
    state.log.push(active.name + ' stands in fire and takes ' + burn + '!');
    damageUnit(state, active, burn, 'the flames');
    sfx.fire();
    if (checkEnd(state)) return;
    if (active.hp <= 0) { endActivation(state); return; }
  }
  refreshUi(state);
  if (active.side === 'foe' && !app.shot) {
    const token = state.token;
    setTimeout(() => { if (state.token === token && app.battle === state && !state.over) enemyAct(state, active); }, 620);
  } else if (active.side === 'hero') {
    sfx.turn();
  }
}
function enemyAct(state, unit) {
  if (unit.hp <= 0) { endActivation(state); return; }
  const plan = planEnemyTurn(state, unit);
  if (plan.moveTo && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
    unit.x = plan.moveTo.x; unit.y = plan.moveTo.y;
    unit.chargeTiles = plan.moveTo.path ? plan.moveTo.path.length : 0;
    unit.moved = true;
  }
  if (plan.ignite) {
    igniteTile(state, plan.ignite.x, plan.ignite.y, state.log);
    state.log.push(unit.name + ' kindles the ground beneath the heroes!');
    sfx.fire();
    unit.acted = true;
  } else if (plan.target && plan.target.hp > 0 && canAttack(state, unit, plan.target)) {
    resolveAttack(state, unit, plan.target, false);
  } else {
    state.log.push(unit.name + ' advances through the smoke.');
    unit.acted = true;
  }
  refreshUi(state);
  if (!checkEnd(state)) {
    const token = state.token;
    setTimeout(() => { if (state.token === token && app.battle === state) endActivation(state); }, 420);
  }
}
export function startBattle(mapIndex, seed) {
  app.mapIndex = mapIndex;
  app.battle = createBattle(mapIndex, app.save, seed);
  app.screen = 'battle'; app.help = false;
  beginActivation(app.battle);
  refreshUi(app.battle);
  return app.battle;
}
function playerTile(state, x, y) {
  const active = activeOf(state);
  if (!active || active.side !== 'hero' || state.over) return;
  state.ui.cursor = { x, y };
  const clicked = state.units.find(u => u.hp > 0 && u.x === x && u.y === y);
  if (state.ui.mode === 'ability') { useAbility(state, active, x, y); refreshUi(state); return; }
  if (clicked && clicked.side === 'foe' && !active.acted && canAttack(state, active, clicked)) {
    if (state.forecast && state.forecast.defender === clicked) {
      resolveAttack(state, active, clicked, false);
      if (active.cls === 'skirmisher') active.slipped = false;
      afterAction(state);
    } else {
      setForecast(state, active, clicked, false);
      sfx.select(); refreshUi(state);
    }
    return;
  }
  const dest = state.ui.moveTiles && state.ui.moveTiles.get(keyOf(x, y));
  if (dest) {
    if (!active.acted) state.undoSnapshot = { x: active.x, y: active.y };
    active.x = x; active.y = y;
    active.chargeTiles = dest.path.length;
    if (active.cls === 'skirmisher' && active.acted) active.slipped = true;
    active.moved = true;
    state.forecast = null;
    state.log.push(active.name + ' moves to ' + terrainAt(state.map, x, y).name.toLowerCase() + '.');
    sfx.move();
    afterAction(state);
    return;
  }
  if (clicked) {
    state.log.push(clicked.name + ' (' + classOf(clicked).name + ') HP ' + clicked.hp + '/' + clicked.maxHp +
      ' — ' + classOf(clicked).blurb);
    sfx.select();
  }
}
function handleAction(action) {
  const state = app.battle;
  if (action.startsWith('map:')) { startBattle(Number(action.slice(4))); sfx.select(); return; }
  if (action.startsWith('difficulty:')) {
    app.save.difficulty = action.slice(11); storeSave(app.save); sfx.select(); return;
  }
  if (action.startsWith('upgrade:')) {
    const id = action.slice(8);
    if (!app.save.upgrades.includes(id)) app.save.upgrades.push(id);
    storeSave(app.save); app.upgradeChoices = []; sfx.upgrade(); return;
  }
  switch (action) {
    case 'campaign': app.screen = 'campaign'; app.help = false; break;
    case 'title': app.screen = 'title'; app.help = false; break;
    case 'help': app.help = true; break;
    case 'close-help': app.help = false; break;
    case 'retry': startBattle(app.mapIndex); break;
    case 'restart': if (state) startBattle(state.mapIndex); break;
    case 'ability':
      if (state) { state.ui.mode = state.ui.mode === 'ability' ? 'move' : 'ability'; refreshUi(state); }
      break;
    case 'confirm':
      if (state && state.forecast) {
        const { attacker, defender } = state.forecast;
        resolveAttack(state, attacker, defender, false);
        afterAction(state);
      }
      break;
    case 'undo':
      if (state && state.undoSnapshot) {
        const active = activeOf(state);
        active.x = state.undoSnapshot.x; active.y = state.undoSnapshot.y;
        active.moved = false; active.chargeTiles = 0;
        state.undoSnapshot = null; state.forecast = null;
        state.log.push(active.name + ' takes the move back.');
        refreshUi(state);
      }
      break;
    case 'wait': if (state) endActivation(state); break;
  }
}
// ---- Browser shell -------------------------------------------------------
function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) {
    app.shot = shot; app.fixedTime = 2400;
    applyShot(app, shot, { startBattle, createBattle, refreshUi, setForecast, activeOf,
      finishBattle, CAMPAIGN_MAPS });
  }
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * LAYOUT.W / rect.width,
             y: (event.clientY - rect.top) * LAYOUT.H / rect.height };
  }
  canvas.addEventListener('pointerdown', event => {
    const p = toLogical(event);
    for (let i = app.buttons.length - 1; i >= 0; i--) {
      const b = app.buttons[i];
      if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        handleAction(b.action); return;
      }
    }
    if (app.screen === 'battle' && app.battle && !app.help) {
      const tile = tileFromPixel(p.x, p.y);
      if (tile) playerTile(app.battle, tile.x, tile.y);
    }
  });
  window.addEventListener('keydown', event => {
    const state = app.battle;
    const k = event.key.toLowerCase();
    if (k === 'm') { setMuted(!isMuted()); return; }
    if (k === 'h') { app.help = !app.help; return; }
    if (app.screen !== 'battle' || !state) {
      if (k === 'enter' || k === ' ') handleAction(app.screen === 'title' ? 'campaign' : 'title');
      return;
    }
    const cursor = state.ui.cursor;
    if (k === 'arrowleft' || k === 'a') cursor.x = clamp(cursor.x - 1, 0, 11);
    else if (k === 'arrowright' || k === 'd') cursor.x = clamp(cursor.x + 1, 0, 11);
    else if (k === 'arrowup' || k === 'w') cursor.y = clamp(cursor.y - 1, 0, 8);
    else if (k === 'arrowdown' || k === 's') cursor.y = clamp(cursor.y + 1, 0, 8);
    else if (k === 'enter') playerTile(state, cursor.x, cursor.y);
    else if (k === 'escape') { state.ui.mode = 'move'; state.forecast = null; app.help = false; refreshUi(state); }
    else if (k === 'f') handleAction('ability');
    else if (k === 'u') handleAction('undo');
    else if (k === ' ') { event.preventDefault(); handleAction('wait'); }
    else if (k === 'tab') {
      event.preventDefault();
      const active = activeOf(state);
      if (active) cursor.x = active.x, cursor.y = active.y;
    }
  });
  function frame(now) {
    const time = app.fixedTime !== null ? app.fixedTime : now;
    app.buttons = [];
    if (app.screen === 'battle' && app.battle) {
      drawBoard(ctx, app.battle, time);
      drawInitiativeBar(ctx, app.battle, time);
      drawSidePanel(ctx, app, app.battle, time);
      drawLogBar(ctx, app.battle);
      if (app.fixedTime === null) {
        for (const f of app.battle.ui.floaters) f.age += 16;
        app.battle.ui.floaters = app.battle.ui.floaters.filter(f => f.age < 1100);
      }
    } else if (app.screen === 'campaign') drawCampaign(ctx, app, time);
    else if (app.screen === 'victory') drawVictory(ctx, app, time);
    else if (app.screen === 'defeat') drawDefeat(ctx, app, time);
    else drawTitle(ctx, app, time);
    if (app.help) drawHelp(ctx, app);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (typeof document !== 'undefined') boot();
export { handleAction, playerTile, resolveAttack, damageUnit, checkEnd };
