// Canvas-drawn unit silhouettes: every class has a distinct outline, weapon
// and colour so the board reads without reading a single label.
import { classOf } from './unit-classes.js';

function body(ctx, cx, cy, s, color, dark, wide) {
  const w = s * (wide ? 0.42 : 0.34);
  ctx.fillStyle = color;
  ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + s * 0.42);
  ctx.quadraticCurveTo(cx - w, cy - s * 0.05, cx - w * 0.55, cy - s * 0.18);
  ctx.lineTo(cx + w * 0.55, cy - s * 0.18);
  ctx.quadraticCurveTo(cx + w, cy - s * 0.05, cx + w, cy + s * 0.42);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.3, s * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
function line(ctx, x1, y1, x2, y2, color, w) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
export function drawUnitArt(ctx, unit, cx, cy, s, time) {
  const c = classOf(unit);
  const bob = Math.sin((time || 0) / 420 + unit.id * 1.7) * s * 0.02;
  cy += bob;
  // Ground shadow + side ring: gold heroes, red raiders.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.44, s * 0.36, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? '#ffd166' : '#ef4444';
  ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.44, s * 0.38, s * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
  const dir = unit.side === 'hero' ? 1 : -1;
  switch (c.shape) {
    case 'banner': {
      body(ctx, cx, cy, s, c.color, c.dark, true);
      line(ctx, cx - s * 0.34, cy + s * 0.42, cx - s * 0.34, cy - s * 0.62, '#5b3a1a', s * 0.06);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(cx - s * 0.34, cy - s * 0.62);
      ctx.quadraticCurveTo(cx + s * 0.05, cy - s * 0.55, cx + s * 0.3, cy - s * 0.62);
      ctx.lineTo(cx + s * 0.3, cy - s * 0.3);
      ctx.quadraticCurveTo(cx, cy - s * 0.38, cx - s * 0.34, cy - s * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.font = 'bold ' + s * 0.3 + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('⚑', cx, cy - s * 0.32);
      break; }
    case 'lance': {
      body(ctx, cx, cy, s, c.color, c.dark);
      line(ctx, cx - dir * s * 0.3, cy + s * 0.3, cx + dir * s * 0.55, cy - s * 0.5, '#e5e7eb', s * 0.07);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(cx + dir * s * 0.55, cy - s * 0.5);
      ctx.lineTo(cx + dir * s * 0.4, cy - s * 0.34); ctx.lineTo(cx + dir * s * 0.62, cy - s * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.dark; ctx.fillRect(cx - s * 0.2, cy - s * 0.52, s * 0.4, s * 0.12);
      break; }
    case 'mage': {
      body(ctx, cx, cy, s, c.color, c.dark);
      ctx.fillStyle = c.dark;
      ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.78); ctx.lineTo(cx - s * 0.3, cy - s * 0.36);
      ctx.lineTo(cx + s * 0.34, cy - s * 0.36); ctx.closePath(); ctx.fill();
      line(ctx, cx + s * 0.34, cy + s * 0.42, cx + s * 0.34, cy - s * 0.3, '#5b3a1a', s * 0.06);
      const glow = 0.75 + Math.sin((time || 0) / 180 + unit.id) * 0.25;
      ctx.fillStyle = 'rgba(255,140,66,' + glow + ')';
      ctx.beginPath(); ctx.arc(cx + s * 0.34, cy - s * 0.38, s * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.arc(cx + s * 0.34, cy - s * 0.38, s * 0.06, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'rain': {
      body(ctx, cx, cy, s, c.color, c.dark);
      ctx.fillStyle = c.dark;
      ctx.beginPath(); ctx.arc(cx, cy - s * 0.3, s * 0.24, Math.PI, 0); ctx.fill();
      line(ctx, cx - s * 0.34, cy + s * 0.42, cx - s * 0.34, cy - s * 0.34, '#5b3a1a', s * 0.06);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(cx - s * 0.34, cy - s * 0.52);
      ctx.quadraticCurveTo(cx - s * 0.18, cy - s * 0.3, cx - s * 0.34, cy - s * 0.24);
      ctx.quadraticCurveTo(cx - s * 0.5, cy - s * 0.3, cx - s * 0.34, cy - s * 0.52); ctx.fill();
      break; }
    case 'blades': {
      body(ctx, cx, cy, s, c.color, c.dark);
      line(ctx, cx - s * 0.3, cy + s * 0.05, cx - s * 0.55, cy - s * 0.35, '#e5e7eb', s * 0.06);
      line(ctx, cx + s * 0.3, cy + s * 0.05, cx + s * 0.55, cy - s * 0.35, '#e5e7eb', s * 0.06);
      ctx.fillStyle = c.dark; ctx.fillRect(cx - s * 0.22, cy - s * 0.44, s * 0.44, s * 0.1);
      break; }
    case 'crossbow': {
      body(ctx, cx, cy, s, c.color, c.dark);
      line(ctx, cx + dir * s * 0.05, cy - s * 0.02, cx + dir * s * 0.5, cy - s * 0.02, '#5b3a1a', s * 0.09);
      ctx.strokeStyle = '#374151'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.42, cy - s * 0.02, s * 0.3, -1.2, 1.2); ctx.stroke();
      line(ctx, cx + dir * s * 0.42, cy - s * 0.3, cx + dir * s * 0.42, cy + s * 0.26, '#f8fafc', s * 0.03);
      break; }
    case 'axe': {
      body(ctx, cx, cy, s, '#4b5563', c.dark, true);
      line(ctx, cx + dir * s * 0.32, cy + s * 0.35, cx + dir * s * 0.32, cy - s * 0.45, '#5b3a1a', s * 0.07);
      ctx.fillStyle = '#d1d5db';
      ctx.beginPath(); ctx.moveTo(cx + dir * s * 0.32, cy - s * 0.45);
      ctx.quadraticCurveTo(cx + dir * s * 0.62, cy - s * 0.3, cx + dir * s * 0.32, cy - s * 0.1);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111827'; ctx.fillRect(cx - s * 0.2, cy - s * 0.5, s * 0.4, s * 0.14);
      break; }
    case 'bow': {
      body(ctx, cx, cy, s, '#7f1d1d', c.dark);
      ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = s * 0.06;
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.3, cy - s * 0.05, s * 0.42, -1.25, 1.25); ctx.stroke();
      line(ctx, cx + dir * s * 0.48, cy - s * 0.44, cx + dir * s * 0.48, cy + s * 0.34, '#f8fafc', s * 0.025);
      break; }
    case 'brute': {
      body(ctx, cx, cy, s * 1.12, '#57534e', c.dark, true);
      ctx.fillStyle = '#292524';
      ctx.beginPath(); ctx.arc(cx - s * 0.42, cy - s * 0.12, s * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + s * 0.42, cy - s * 0.12, s * 0.2, 0, Math.PI * 2); ctx.fill();
      line(ctx, cx + dir * s * 0.45, cy + s * 0.1, cx + dir * s * 0.6, cy - s * 0.55, '#5b3a1a', s * 0.12);
      ctx.fillStyle = '#a8a29e'; ctx.fillRect(cx + dir * s * 0.45, cy - s * 0.68, s * 0.3, s * 0.22);
      break; }
    case 'cultist': {
      body(ctx, cx, cy, s, '#9a3412', c.dark);
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.7); ctx.lineTo(cx - s * 0.3, cy - s * 0.3);
      ctx.lineTo(cx + s * 0.3, cy - s * 0.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.36, cy - s * 0.18, s * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.36, cy - s * 0.18, s * 0.06, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'hound': {
      ctx.fillStyle = '#78716c'; ctx.strokeStyle = c.dark; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.12, s * 0.42, s * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.42, cy - s * 0.08, s * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#44403c';
      ctx.beginPath(); ctx.moveTo(cx + dir * s * 0.3, cy - s * 0.24); ctx.lineTo(cx + dir * s * 0.42, cy - s * 0.5);
      ctx.lineTo(cx + dir * s * 0.52, cy - s * 0.22); ctx.closePath(); ctx.fill();
      line(ctx, cx - dir * s * 0.42, cy, cx - dir * s * 0.62, cy - s * 0.3, '#44403c', s * 0.07);
      for (const dx of [-0.28, 0.28]) line(ctx, cx + dx * s, cy + s * 0.3, cx + dx * s, cy + s * 0.46, '#44403c', s * 0.08);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.48, cy - s * 0.12, s * 0.045, 0, Math.PI * 2); ctx.fill();
      break; }
    case 'tyrant': {
      body(ctx, cx, cy, s * 1.28, '#7f1d1d', c.dark, true);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3, cy - s * 0.52); ctx.lineTo(cx - s * 0.3, cy - s * 0.82);
      ctx.lineTo(cx - s * 0.1, cy - s * 0.6); ctx.lineTo(cx, cy - s * 0.92);
      ctx.lineTo(cx + s * 0.1, cy - s * 0.6); ctx.lineTo(cx + s * 0.3, cy - s * 0.82);
      ctx.lineTo(cx + s * 0.3, cy - s * 0.52); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#92400e'; ctx.stroke();
      line(ctx, cx + dir * s * 0.5, cy + s * 0.45, cx + dir * s * 0.5, cy - s * 0.55, '#450a0a', s * 0.09);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.5, cy - s * 0.64, s * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(cx + dir * s * 0.5, cy - s * 0.64, s * 0.07, 0, Math.PI * 2); ctx.fill();
      break; }
    default: { // villager
      body(ctx, cx, cy, s, c.color, c.dark);
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.42, s * 0.32, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - s * 0.16, cy - s * 0.58, s * 0.32, s * 0.16);
    }
  }
  // Class letter badge: readable even when the silhouette is small.
  ctx.fillStyle = unit.side === 'hero' ? '#14532d' : '#450a0a';
  ctx.beginPath(); ctx.arc(cx - s * 0.36, cy - s * 0.42, s * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.stroke();
  ctx.fillStyle = '#fff7ed'; ctx.font = 'bold ' + Math.max(10, s * 0.24) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.icon.toUpperCase(), cx - s * 0.36, cy - s * 0.41);
  ctx.textBaseline = 'alphabetic';
}
export function drawHpBar(ctx, unit, cx, topY, w) {
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(cx - w / 2 - 1, topY - 1, w + 2, 9);
  ctx.fillStyle = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(cx - w / 2, topY, w * frac, 7);
  if (unit.shield > 0) {
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(cx - w / 2, topY - 5, Math.min(w, unit.shield * 3), 4);
  }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '', cx, topY + 7);
}
