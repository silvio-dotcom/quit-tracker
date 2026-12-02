import { STORAGE_KEY, defaultState } from './constants.js';
import { normalizeState, saveState } from './storage.js';
import { normalizeReasons, normalizeCravings, normalizeSlips } from './journal.js';
import { isNativePlatform } from './platform.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function validateBackupPayload(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Not a JSON object' };
  }
  if (!parsed.profile || typeof parsed.profile !== 'object') {
    return { ok: false, error: 'Missing profile' };
  }
  return { ok: true };
}

export function backupFilename() {
  return `quit-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
}

export function serializeBackup(state) {
  const payload = {
    ...state,
    reasons: normalizeReasons(state.reasons),
    cravings: normalizeCravings(state.cravings),
    slips: normalizeSlips(state.slips),
    exportedAt: new Date().toISOString(),
    storageKey: STORAGE_KEY,
  };
  return JSON.stringify(payload, null, 2);
}

/** PWA download or native share sheet with JSON file/text. */
export async function exportBackup(state) {
  const json = serializeBackup(state);
  const name = backupFilename();

  if (isNativePlatform()) {
    const Share = window.Capacitor?.Plugins?.Share;
    if (Share?.share) {
      await Share.share({
        title: 'Quit Tracker backup',
        text: json,
        dialogTitle: 'Export backup',
      });
      return { mode: 'share-text' };
    }
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  return { mode: 'download' };
}

export async function importBackupFile(file, { confirmOverwrite }) {
  const text = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON');
  }
  const check = validateBackupPayload(parsed);
  if (!check.ok) throw new Error(check.error);
  if (!(await confirmOverwrite())) throw new Error('cancelled');
  const merged = normalizeState(parsed);
  saveState(merged);
  return merged;
}

export function touchBackupExported(state) {
  state.lastBackupAt = new Date().toISOString();
}

export function shouldShowWeeklyBackupReminder(state) {
  if (!state.weeklyBackupReminder) return false;
  const last = state.lastBackupReminderAt ? new Date(state.lastBackupReminderAt).getTime() : 0;
  const lastExport = state.lastBackupAt ? new Date(state.lastBackupAt).getTime() : 0;
  const now = Date.now();
  if (now - last < WEEK_MS) return false;
  if (lastExport && now - lastExport < WEEK_MS) return false;
  return true;
}

export function markWeeklyBackupReminderShown(state) {
  state.lastBackupReminderAt = new Date().toISOString();
}