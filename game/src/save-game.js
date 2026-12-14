// Campaign save in localStorage: unlocked maps, medals, upgrades, difficulty.
const SAVE_KEY = 'ember-banner-save-v1';
export function freshSave() {
  return { unlocked: 1, medals: {}, upgrades: [], difficulty: 'veteran', victories: 0 };
}
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    return { ...freshSave(), ...parsed };
  } catch { return freshSave(); }
}
export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}
export function totalMedals(save) {
  return Object.values(save.medals).reduce((sum, m) => sum + (m || 0), 0);
}
export function recordVictory(save, mapIndex, medals) {
  const prev = save.medals[mapIndex] || 0;
  save.medals[mapIndex] = Math.max(prev, medals);
  save.unlocked = Math.max(save.unlocked, Math.min(8, mapIndex + 2));
  save.victories += 1;
  storeSave(save);
  return save.medals[mapIndex];
}
