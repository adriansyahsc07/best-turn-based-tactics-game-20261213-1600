// Board renderer: terrain, spreading fire, translucent range overlays that
// never hide the board, units with HP bars, and the initiative queue bar.
import { MAP_W, MAP_H } from './campaign-maps.js';
import { tileAt } from './terrain-and-fire.js';
import { drawUnitArt, drawHpBar } from './unit-art.js';
import { upcomingUnits } from './initiative-queue.js';
import { keyOf } from './seeded-random.js';

export const LAYOUT = { W: 1280, H: 800, boardX: 24, boardY: 96, tile: 62,
  panelX: 792, panelW: 464, queueY: 8, queueH: 76, logY: 664 };
export const tileCenter = (x, y) => ({
  cx: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
  cy: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2 });
export function tileFromPixel(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  return (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) ? { x, y } : null;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { roundRect };

function drawTerrainTile(ctx, state, x, y, time) {
  const { boardX, boardY, tile } = LAYOUT;
  const px = boardX + x * tile, py = boardY + y * tile;
  const pal = state.map.palette, ch = tileAt(state.map, x, y);
  ctx.fillStyle = (x + y) % 2 ? pal.plain : pal.plain2;
  ctx.fillRect(px, py, tile, tile);
  // Deterministic speckle so plains are not flat colour.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  const seed = (x * 37 + y * 91) % 5;
  for (let i = 0; i < 3; i++) ctx.fillRect(px + 8 + ((seed + i * 17) % 44), py + 10 + ((seed * 3 + i * 13) % 40), 3, 3);
  if (ch === 'w' || ch === '=') {
    ctx.fillStyle = pal.water; ctx.fillRect(px, py, tile, tile);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = py + 18 + i * 24 + Math.sin(time / 500 + x + i) * 2;
      ctx.beginPath(); ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(px + tile / 2, wy - 6, px + tile - 8, wy); ctx.stroke();
    }
    if (ch === '=') {
      ctx.fillStyle = '#a16207'; ctx.fillRect(px, py + 10, tile, tile - 20);
      ctx.strokeStyle = '#713f12'; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * tile / 4, py + 10); ctx.lineTo(px + i * tile / 4, py + tile - 10); ctx.stroke(); }
    }
  }
  if (ch === 'f') {
    ctx.fillStyle = pal.forest; ctx.fillRect(px, py, tile, tile);
    for (const [dx, dy, r] of [[18, 24, 15], [42, 18, 13], [30, 42, 16]]) {
      ctx.fillStyle = '#2f5d2a';
      ctx.beginPath(); ctx.moveTo(px + dx, py + dy - r * 1.5);
      ctx.lineTo(px + dx - r, py + dy + r * 0.7); ctx.lineTo(px + dx + r, py + dy + r * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5b3a1a'; ctx.fillRect(px + dx - 2, py + dy + r * 0.6, 4, 8);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('cover', px + 4, py + tile - 5);
  }
  if (ch === 'h') {
    ctx.fillStyle = pal.hill; ctx.fillRect(px, py, tile, tile);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.moveTo(px + 6, py + tile - 8); ctx.lineTo(px + tile / 2, py + 12);
    ctx.lineTo(px + tile - 6, py + tile - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7ed'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('▲ +15%', px + tile / 2, py + tile - 6);
  }
  if (ch === '#') {
    ctx.fillStyle = pal.rock; ctx.fillRect(px, py, tile, tile);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(px + 10, py + tile - 8); ctx.lineTo(px + 26, py + 14);
    ctx.lineTo(px + 42, py + 30); ctx.lineTo(px + tile - 8, py + tile - 8); ctx.closePath(); ctx.fill();
  }
  if (ch === 'o') {
    ctx.fillStyle = 'rgba(30,20,10,0.55)';
    ctx.beginPath(); ctx.ellipse(px + tile / 2, py + tile / 2, tile * 0.4, tile * 0.3, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(251,191,36,0.75)'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('OIL', px + tile / 2, py + tile - 6);
  }
  const gate = state.map.gateTile, banner = state.map.bannerTile;
  if ((gate && gate[0] === x && gate[1] === y) || (banner && banner[0] === x && banner[1] === y)) {
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
    ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(gate && gate[0] === x ? '⛩' : '⚑', px + tile / 2, py + 24);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
}
export function drawFlames(ctx, cx, cy, tile, time, seed) {
  for (let i = 0; i < 5; i++) {
    const fx = cx + Math.sin(seed * 7 + i * 2.4) * tile * 0.3;
    const fh = tile * (0.42 + 0.2 * Math.sin(time / 130 + seed + i * 1.9));
    const grad = ctx.createLinearGradient(fx, cy + tile * 0.34, fx, cy + tile * 0.34 - fh);
    grad.addColorStop(0, 'rgba(220,38,38,0.92)');
    grad.addColorStop(0.55, 'rgba(249,115,22,0.92)');
    grad.addColorStop(1, 'rgba(253,224,71,0.95)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx - tile * 0.13, cy + tile * 0.36);
    ctx.quadraticCurveTo(fx - tile * 0.1, cy - fh * 0.3, fx, cy + tile * 0.34 - fh);
    ctx.quadraticCurveTo(fx + tile * 0.12, cy - fh * 0.25, fx + tile * 0.13, cy + tile * 0.36);
    ctx.closePath(); ctx.fill();
  }
}
export function drawBoard(ctx, state, time) {
  const { boardX, boardY, tile } = LAYOUT;
  ctx.fillStyle = state.map.palette.sky;
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, boardX - 8, boardY - 8, MAP_W * tile + 16, MAP_H * tile + 16, 14); ctx.fill();
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) drawTerrainTile(ctx, state, x, y, time);
  const ui = state.ui || {};
  // Move overlay: translucent blue wash + border, terrain stays visible.
  if (ui.moveTiles) for (const k of ui.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(56,189,248,0.34)';
    ctx.fillRect(boardX + x * tile + 2, boardY + y * tile + 2, tile - 4, tile - 4);
    ctx.strokeStyle = 'rgba(125,211,252,0.95)'; ctx.lineWidth = 2;
    ctx.strokeRect(boardX + x * tile + 3, boardY + y * tile + 3, tile - 6, tile - 6);
  }
  if (ui.abilityTiles) for (const k of ui.abilityTiles) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(251,191,36,0.36)';
    ctx.fillRect(boardX + x * tile + 2, boardY + y * tile + 2, tile - 4, tile - 4);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    ctx.strokeRect(boardX + x * tile + 3, boardY + y * tile + 3, tile - 6, tile - 6);
  }
  // Attack range: red corner brackets on targetable enemies only.
  if (ui.attackTargets) for (const u of ui.attackTargets) {
    const px = boardX + u.x * tile, py = boardY + u.y * tile, m = 5, l = 16;
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const [sx, sy, dx, dy] of [[px+m,py+m,1,1],[px+tile-m,py+m,-1,1],[px+m,py+tile-m,1,-1],[px+tile-m,py+tile-m,-1,-1]]) {
      ctx.beginPath(); ctx.moveTo(sx + dx * l, sy); ctx.lineTo(sx, sy); ctx.lineTo(sx, sy + dy * l); ctx.stroke();
    }
  }
  for (const [k] of state.fires) {
    const [x, y] = k.split(',').map(Number);
    const { cx, cy } = tileCenter(x, y);
    ctx.fillStyle = 'rgba(249,115,22,0.3)';
    ctx.fillRect(boardX + x * tile + 1, boardY + y * tile + 1, tile - 2, tile - 2);
    drawFlames(ctx, cx, cy, tile, time, x * 3 + y * 7);
  }
  if (ui.cursor) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(boardX + ui.cursor.x * tile + 2, boardY + ui.cursor.y * tile + 2, tile - 4, tile - 4);
  }
  const sorted = state.units.filter(u => u.hp > 0).slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const { cx, cy } = tileCenter(u.x, u.y);
    const isActive = state.activeId === u.id;
    if (isActive) {
      const pulse = 0.65 + Math.sin(time / 220) * 0.3;
      ctx.strokeStyle = 'rgba(255,209,102,' + pulse + ')'; ctx.lineWidth = 4;
      ctx.strokeRect(boardX + u.x * tile + 3, boardY + u.y * tile + 3, tile - 6, tile - 6);
    }
    drawUnitArt(ctx, u, cx, cy + 2, tile * 0.92, time);
    drawHpBar(ctx, u, cx, boardY + u.y * tile + 3, tile - 14);
    if (u.shield > 0) {
      ctx.fillStyle = '#bae6fd'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('⛨' + u.shield, boardX + u.x * tile + tile - 4, boardY + u.y * tile + tile - 5);
    }
  }
  if (ui.floaters) for (const f of ui.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    const yy = cy - 26 - (f.age || 0) * 0.04;
    ctx.strokeText(f.text, cx, yy); ctx.fillStyle = f.color; ctx.fillText(f.text, cx, yy);
  }
}
export function drawInitiativeBar(ctx, state, time) {
  const { queueY, queueH } = LAYOUT;
  ctx.fillStyle = 'rgba(10,12,10,0.88)';
  roundRect(ctx, 16, queueY, LAYOUT.W - 32, queueH, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('⚑ EMBER BANNER', 28, queueY + 30);
  ctx.fillStyle = '#e7e5e4'; ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Round ' + state.round + ' · turn order →', 28, queueY + 56);
  const order = upcomingUnits(state, 14);
  order.forEach((u, i) => {
    const cx = 258 + i * 57, cy = queueY + queueH / 2;
    ctx.fillStyle = i === 0 ? '#ffd166' : u.side === 'hero' ? '#14532d' : '#450a0a';
    ctx.beginPath(); ctx.arc(cx, cy, i === 0 ? 31 : 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = i === 0 ? '#fff7ed' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = i === 0 ? 3 : 1.5; ctx.stroke();
    drawUnitArt(ctx, u, cx, cy + 4, i === 0 ? 52 : 44, time);
    if (i < order.length - 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('›', cx + 30, cy + 5);
    }
  });
  ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'right';
  const foes = state.units.filter(u => u.side === 'foe' && u.hp > 0).length;
  const heroes = state.units.filter(u => u.side === 'hero' && u.hp > 0).length;
  ctx.fillText('Heroes ' + heroes + '  ·  Raiders ' + foes, LAYOUT.W - 30, queueY + 30);
  ctx.fillStyle = '#e7e5e4'; ctx.font = '14px sans-serif';
  ctx.fillText(state.objectiveText, LAYOUT.W - 30, queueY + 54);
}
