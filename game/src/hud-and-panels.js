// HUD and screens: side panel with unit card + damage forecast, combat log,
// title, campaign map select, victory/defeat, and the how-to panel.
import { LAYOUT, roundRect, drawFlames } from './board-renderer.js';
import { drawUnitArt } from './unit-art.js';
import { classOf, CLASS_ORDER, PLAYER_CLASSES, UPGRADES, DIFFICULTIES } from './unit-classes.js';
import { CAMPAIGN_MAPS } from './campaign-maps.js';
import { totalMedals } from './save-game.js';

export function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++;
      if (maxLines && lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}
export function drawButton(ctx, app, btn) {
  app.buttons.push(btn);
  const { x, y, w, h } = btn;
  ctx.fillStyle = btn.disabled ? 'rgba(75,85,99,0.55)' : btn.primary ? '#b45309' : 'rgba(28,36,28,0.94)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = btn.disabled ? 'rgba(255,255,255,0.2)' : btn.primary ? '#fbbf24' : 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = btn.disabled ? '#9ca3af' : '#fff7ed';
  ctx.font = 'bold ' + (btn.fontSize || 18) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(btn.label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  if (btn.sub) {
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#d6d3d1';
    ctx.fillText(btn.sub, x + w / 2, y + h / 2 + 24);
  }
}
function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(12,16,12,0.92)';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 16, y + 26);
  }
}
export function drawSidePanel(ctx, app, state, time) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  const active = state.units.find(u => u.id === state.activeId);
  panelBox(ctx, x, 96, w, 168, state.objectiveText.toUpperCase().slice(0, 42));
  ctx.fillStyle = '#e7e5e4'; ctx.font = '16px sans-serif'; ctx.textAlign = 'left';
  wrapText(ctx, state.map.intro, x + 16, 146, w - 32, 21, 2);
  if (active) {
    const c = classOf(active);
    drawUnitArt(ctx, active, x + 52, 216, 76, time);
    ctx.textAlign = 'left';
    ctx.fillStyle = active.side === 'hero' ? '#ffd166' : '#fca5a5';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText((active.side === 'hero' ? '▶ ' : '☠ ') + active.name + ' · ' + c.name, x + 100, 202);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText('HP ' + active.hp + '/' + active.maxHp + (active.shield ? '  ⛨' + active.shield : '') +
      '   Move ' + c.move + '   Range ' + c.range[0] + '–' + c.range[1] + '   ATK ' + (c.atk + (active.atkBonus || 0)), x + 100, 228);
    ctx.fillStyle = '#d6d3d1'; ctx.font = '15px sans-serif';
    wrapText(ctx, '✦ ' + c.ability + ': ' + c.abilityText, x + 100, 250, w - 116, 19, 1);
  }
  // Damage forecast: the heart of the tactics feel.
  panelBox(ctx, x, 276, w, 196, 'DAMAGE FORECAST — before you commit');
  const f = state.forecast;
  if (f) {
    drawUnitArt(ctx, f.attacker, x + 48, 348, 62, time);
    ctx.fillStyle = '#fff7ed'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('➜', x + 96, 356);
    drawUnitArt(ctx, f.defender, x + 142, 348, 62, time);
    ctx.textAlign = 'left';
    ctx.fillStyle = f.fc.hit >= 75 ? '#4ade80' : f.fc.hit >= 50 ? '#facc15' : '#f87171';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(f.fc.hit + '% hit', x + 196, 344);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText(f.fc.dmg + ' damage' + (f.fc.kill ? '  ☠ LETHAL' : '  → HP ' + f.fc.hpAfter), x + 196, 376);
    ctx.font = '16px sans-serif'; ctx.fillStyle = '#e7e5e4';
    f.fc.reasons.slice(0, 4).forEach((r, i) => {
      ctx.fillStyle = r.delta > 0 ? '#86efac' : r.delta < 0 ? '#fca5a5' : '#e7e5e4';
      ctx.fillText('• ' + r.label, x + 20 + (i % 2) * 228, 408 + Math.floor(i / 2) * 24);
    });
    if (f.fc.reasons.length > 4) {
      ctx.fillStyle = '#e7e5e4';
      ctx.fillText('• ' + f.fc.reasons[4].label, x + 20, 456);
    }
  } else {
    ctx.fillStyle = '#d6d3d1'; ctx.font = '18px sans-serif'; ctx.textAlign = 'left';
    const hint = !active ? '' : active.side !== 'hero'
      ? 'Raider turn — watch the queue bar above.'
      : state.ui.mode === 'ability'
        ? 'Choose a gold target tile for ' + classOf(active).ability + '. Esc cancels.'
        : 'Blue tiles = move. Red brackets = attack.\nClick an enemy to preview damage,\nthen click again (or Enter) to strike.';
    hint.split('\n').forEach((line, i) => ctx.fillText(line, x + 20, 348 + i * 28));
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 17px sans-serif';
    ctx.fillText('Forest cover −20% · Hill +15% · Flank +10% · Fire 4/round', x + 20, 452);
  }
  // Action buttons.
  const heroTurn = active && active.side === 'hero' && !state.over;
  const c = active ? classOf(active) : null;
  drawButton(ctx, app, { x, y: 484, w: 224, h: 54, action: 'ability', primary: state.ui.mode === 'ability',
    disabled: !heroTurn || active.acted || active.cls === 'skirmisher' || active.cls === 'villager',
    label: '✦ ' + (c ? c.ability : 'Ability') + '  [F]', fontSize: 17 });
  drawButton(ctx, app, { x: x + 240, y: 484, w: 224, h: 54, action: 'confirm',
    disabled: !heroTurn || !state.forecast, label: '⚔ Strike!  [Enter]', primary: !!state.forecast, fontSize: 18 });
  drawButton(ctx, app, { x, y: 548, w: 144, h: 48, action: 'undo',
    disabled: !heroTurn || !state.undoSnapshot, label: '↩ Undo move', fontSize: 16 });
  drawButton(ctx, app, { x: x + 156, y: 548, w: 144, h: 48, action: 'wait',
    disabled: !heroTurn, label: '⏭ End turn', fontSize: 16 });
  drawButton(ctx, app, { x: x + 312, y: 548, w: 152, h: 48, action: 'restart', label: '⟳ Restart map', fontSize: 16 });
  drawButton(ctx, app, { x, y: 606, w: 224, h: 44, action: 'campaign', label: '🗺 Campaign map', fontSize: 16 });
  drawButton(ctx, app, { x: x + 240, y: 606, w: 224, h: 44, action: 'help', label: '? How to play  [H]', fontSize: 16 });
}
export function drawLogBar(ctx, state) {
  const x = 24, y = LAYOUT.logY, w = 744, h = 112;
  panelBox(ctx, x, y, w, h, 'COMBAT LOG');
  ctx.font = '17px sans-serif'; ctx.textAlign = 'left';
  state.log.slice(-3).forEach((line, i, arr) => {
    ctx.fillStyle = i === arr.length - 1 ? '#ffffff' : 'rgba(231,229,228,0.72)';
    ctx.fillText('• ' + line.slice(0, 86), x + 16, y + 46 + i * 18);
  });
  ctx.fillStyle = '#a8a29e'; ctx.font = '14px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('Arrows/WASD cursor · Enter select/strike · Tab next · F ability · Esc cancel · Space end turn', x + w - 12, y + h - 8);
}
function backdrop(ctx, time, title, subtitle) {
  const grad = ctx.createLinearGradient(0, 0, 0, LAYOUT.H);
  grad.addColorStop(0, '#1c1410'); grad.addColorStop(0.55, '#2b1a12'); grad.addColorStop(1, '#141c14');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  for (let i = 0; i < 9; i++) drawFlames(ctx, 80 + i * 140, LAYOUT.H - 40, 90, time, i * 3 + 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(title, LAYOUT.W / 2, 92);
  ctx.fillStyle = '#fde68a'; ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText(subtitle, LAYOUT.W / 2, 130);
}
export function drawTitle(ctx, app, time) {
  backdrop(ctx, time, '⚑ EMBER BANNER', 'The ground itself is a weapon — fire spreads every round.');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 25px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('8 campaign maps · 6 hero classes · 24 medals · 3 difficulties · 9 upgrades', LAYOUT.W / 2, 178);
  ctx.font = '19px sans-serif'; ctx.fillStyle = '#e7e5e4';
  ctx.fillText('Defend valley towns from ash-raiders: ignite oil, shove foes into flames, douse your friends.', LAYOUT.W / 2, 210);
  // Hero roster strip with silhouettes.
  CLASS_ORDER.forEach((cls, i) => {
    const cx = 190 + i * 180, cy = 330;
    panelBox(ctx, cx - 82, 248, 164, 196, null);
    drawUnitArt(ctx, { id: i + 1, cls, side: 'hero', hp: 1, maxHp: 1, shield: 0 }, cx, cy, 104, time);
    const c = PLAYER_CLASSES[cls];
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(c.name, cx, 404);
    ctx.fillStyle = '#d6d3d1'; ctx.font = '14px sans-serif';
    wrapText(ctx, c.ability, cx, 426, 150, 17, 1);
  });
  drawButton(ctx, app, { x: 440, y: 478, w: 400, h: 66, action: 'campaign', primary: true,
    label: '▶  Campaign — ' + totalMedals(app.save) + '/24 medals', fontSize: 24 });
  drawButton(ctx, app, { x: 440, y: 558, w: 400, h: 54, action: 'help', label: '?  How to play', fontSize: 20 });
  ctx.fillStyle = '#a8a29e'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Mouse or keyboard · progress saves automatically · M mutes sound', LAYOUT.W / 2, 656);
}
export function drawCampaign(ctx, app, time) {
  backdrop(ctx, time, 'CAMPAIGN', 'Eight maps. Three medals each: win · no hero lost · under par rounds.');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Medals ' + totalMedals(app.save) + '/24   ·   Difficulty: ' + DIFFICULTIES[app.save.difficulty].name +
    '   ·   Upgrades: ' + (app.save.upgrades.length || 'none yet'), LAYOUT.W / 2, 168);
  CAMPAIGN_MAPS.forEach((map, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 48 + col * 304, y = 196 + row * 196, w = 280, h = 176;
    const locked = i + 1 > app.save.unlocked;
    panelBox(ctx, x, y, w, h, null);
    ctx.fillStyle = locked ? '#6b7280' : '#ffd166';
    ctx.font = 'bold 21px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText((locked ? '🔒 ' : '') + map.name, x + 16, y + 34);
    ctx.fillStyle = locked ? '#9ca3af' : '#ffffff'; ctx.font = '16px sans-serif';
    wrapText(ctx, map.objectiveText, x + 16, y + 62, w - 32, 20, 2);
    ctx.fillStyle = '#d6d3d1'; ctx.font = '15px sans-serif';
    ctx.fillText('Par ' + map.par + ' rounds · ' + map.foes.length + ' raiders' +
      (map.objective === 'boss' ? ' + BOSS' : ''), x + 16, y + 112);
    const medals = app.save.medals[i] || 0;
    ctx.font = '26px sans-serif';
    ctx.fillText('★'.repeat(medals) + '☆'.repeat(3 - medals), x + 16, y + 146);
    if (!locked) app.buttons.push({ x, y, w, h, action: 'map:' + i, invisible: true });
  });
  // Roster + difficulty + upgrades summary strip.
  CLASS_ORDER.forEach((cls, i) => {
    drawUnitArt(ctx, { id: i + 1, cls, side: 'hero', hp: 1, maxHp: 1, shield: 0 },
      92 + i * 74, 646, 62, time);
  });
  ctx.fillStyle = '#e7e5e4'; ctx.font = '16px sans-serif'; ctx.textAlign = 'left';
  const owned = app.save.upgrades.map(id => (UPGRADES.find(u => u.id === id) || {}).name).filter(Boolean);
  ctx.fillText('Company: Mara · Tomas · Ilya · Sef · Kit · Odile', 48, 706);
  ctx.fillText('Upgrades: ' + (owned.length ? owned.join(', ') : 'win a map to choose one'), 48, 732);
  Object.keys(DIFFICULTIES).forEach((key, i) => {
    drawButton(ctx, app, { x: 700 + i * 172, y: 612, w: 160, h: 50, action: 'difficulty:' + key,
      primary: app.save.difficulty === key, label: DIFFICULTIES[key].name, fontSize: 18 });
  });
  drawButton(ctx, app, { x: 700, y: 676, w: 504, h: 50, action: 'title', label: '← Title screen', fontSize: 18 });
}
export function drawVictory(ctx, app, time) {
  const r = app.lastResult;
  backdrop(ctx, time, '⚑ VICTORY', r.mapName + ' — the banner still flies.');
  ctx.textAlign = 'center';
  ctx.font = '72px sans-serif'; ctx.fillStyle = '#fbbf24';
  ctx.fillText('★'.repeat(r.medals) + '☆'.repeat(3 - r.medals), LAYOUT.W / 2, 218);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 23px sans-serif';
  ctx.fillText('Medals: win' + (r.noLosses ? ' · no hero lost' : '') +
    (r.underPar ? ' · under par' : '') + '   (' + totalMedals(app.save) + '/24 total)', LAYOUT.W / 2, 262);
  ctx.font = '20px sans-serif'; ctx.fillStyle = '#e7e5e4';
  ctx.fillText('Rounds ' + r.rounds + ' (par ' + r.par + ')  ·  Raiders defeated ' + r.kills +
    '  ·  Heroes lost ' + r.losses + '  ·  Damage dealt ' + r.damage, LAYOUT.W / 2, 300);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 26px sans-serif';
  ctx.fillText(app.upgradeChoices.length ? 'Choose 1 of 3 upgrades for the company:' : 'Upgrade chosen — onward!', LAYOUT.W / 2, 356);
  app.upgradeChoices.forEach((up, i) => {
    const x = 170 + i * 330, y = 386, w = 300, h = 190;
    panelBox(ctx, x, y, w, h, null);
    ctx.font = '54px sans-serif'; ctx.fillStyle = '#fbbf24'; ctx.textAlign = 'center';
    ctx.fillText(up.icon, x + w / 2, y + 72);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 23px sans-serif';
    ctx.fillText(up.name, x + w / 2, y + 116);
    ctx.fillStyle = '#d6d3d1'; ctx.font = '17px sans-serif';
    wrapText(ctx, up.text, x + w / 2, y + 146, w - 40, 21, 2);
    app.buttons.push({ x, y, w, h, action: 'upgrade:' + up.id, invisible: true });
  });
  if (r.nextMap < 8) {
    drawButton(ctx, app, { x: 250, y: 606, w: 400, h: 54, action: 'map:' + r.nextMap, primary: true,
      label: '▶ Next: ' + CAMPAIGN_MAPS[r.nextMap].name, fontSize: 19 });
    drawButton(ctx, app, { x: 670, y: 606, w: 360, h: 54, action: 'campaign', label: '🗺 Campaign map', fontSize: 20 });
  } else {
    drawButton(ctx, app, { x: 440, y: 606, w: 400, h: 54, action: 'campaign', primary: true,
      label: '🗺 Campaign complete — replay for medals', fontSize: 19 });
  }
}
export function drawDefeat(ctx, app, time) {
  const r = app.lastResult;
  backdrop(ctx, time, 'THE BANNER FALLS', r.reason || 'The raiders take the valley… this time.');
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 23px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(r.mapName + ' · survived ' + r.rounds + ' rounds · raiders defeated ' + r.kills, LAYOUT.W / 2, 240);
  ctx.font = '19px sans-serif'; ctx.fillStyle = '#e7e5e4';
  ctx.fillText('Tip: forest gives cover, hills give +15% hit, and fire hurts raiders too.', LAYOUT.W / 2, 286);
  ctx.fillText('Shove enemies into flames. Douse your own. Check the forecast before striking.', LAYOUT.W / 2, 318);
  drawButton(ctx, app, { x: 440, y: 380, w: 400, h: 64, action: 'retry', primary: true, label: '⟳ Retry this map', fontSize: 23 });
  drawButton(ctx, app, { x: 440, y: 462, w: 400, h: 54, action: 'campaign', label: '🗺 Campaign map', fontSize: 20 });
}
export function drawHelp(ctx, app) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  panelBox(ctx, 240, 70, 800, 660, null);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 36px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('How to play EMBER BANNER', LAYOUT.W / 2, 128);
  const lines = [
    'Units act one at a time in initiative order (queue bar on top).',
    'On a hero turn: click a blue tile to move, click a red-bracketed',
    'enemy to see the damage forecast, click again or Enter to strike.',
    'Press F (or the gold button) for the class ability, then a gold tile.',
    '',
    '🔥 Fire spreads to forest, bridge and oil every round and deals',
    '4 damage (7 on oil) to whoever stands in it — raiders included.',
    'Embermage bolts leave oil. Lancer shoves foes into flames.',
    'Raincaller douses and heals. Arbalist pierces cover.',
    'Forest: −20% to be hit. Hill: +15% hit. Flank: +10%. Banner aura: +10%.',
    '',
    'Win medals: victory · no hero lost · finish under par rounds.',
    'After each victory, pick 1 of 3 permanent upgrades.',
    'Keys: arrows/WASD cursor · Enter select · Tab cycle · Esc cancel ·',
    'Space end turn · U undo · H help · M mute.',
  ];
  ctx.font = '20px sans-serif'; ctx.fillStyle = '#ffffff';
  lines.forEach((line, i) => ctx.fillText(line, LAYOUT.W / 2, 176 + i * 31));
  drawButton(ctx, app, { x: 490, y: 648, w: 300, h: 54, action: 'close-help', primary: true, label: 'Back to battle', fontSize: 20 });
}
