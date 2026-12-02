import { STORAGE_KEY, defaultState } from './constants.js';
import { migrateSeenAchievementIds, migrateAchievementUnlocks } from './achievements.js';
import { syncWidgetSnapshot } from './widget-sync.js';
import { normalizeReasons, normalizeCravings, normalizeSlips } from './journal.js';
import { normalizeMissionLog, computeMissionStreak } from './missions.js';
import { normalizeCheckIns } from './daily-checkin.js';
import { normalizeReminders } from './reminders.js';
import { normalizeMoneyGoal } from './money-goal.js';
import { normalizeA11y } from './a11y.js';
import { normalizeBuddyName } from './share-buddy.js';

export function normalizeState(parsed) {
  const base = defaultState();
  if (!parsed || typeof parsed !== 'object') return base;
  const { personalBestStreak: _drop, ...legacy } = parsed;
  const out = {
    ...base,
    ...legacy,
    profile: { ...base.profile, ...(parsed.profile || {}) },
    seenAchievements: migrateSeenAchievementIds(parsed.seenAchievements),
    seenRanks: Array.isArray(parsed.seenRanks) ? parsed.seenRanks : [],
    achievementUnlocks: migrateAchievementUnlocks(parsed.achievementUnlocks, parsed.seenAchievements),
    badgeMigrationV9: Boolean(parsed.badgeMigrationV9),
    seenMilestoneCelebrations: Array.isArray(parsed.seenMilestoneCelebrations)
      ? parsed.seenMilestoneCelebrations
      : [],
    milestoneAlertsEnabled: Boolean(parsed.milestoneAlertsEnabled),
    celebrationMigrationV14: Boolean(parsed.celebrationMigrationV14),
    chipCelebrationMigrationV17: Boolean(parsed.chipCelebrationMigrationV17),
    journalMigrationV32: Boolean(parsed.journalMigrationV32),
    reasons: normalizeReasons(parsed.reasons),
    cravings: normalizeCravings(parsed.cravings),
    slips: normalizeSlips(parsed.slips),
    weeklyBackupReminder: Boolean(parsed.weeklyBackupReminder),
    lastBackupAt: parsed.lastBackupAt || null,
    lastBackupReminderAt: parsed.lastBackupReminderAt || null,
    dailyCheckIns: normalizeCheckIns(parsed.dailyCheckIns),
    missionLog: normalizeMissionLog(parsed.missionLog),
    missionStreak: 0,
    reminders: normalizeReminders(parsed.reminders),
    moneyGoal: normalizeMoneyGoal({ moneyGoal: parsed.moneyGoal }),
    v33Migration: Boolean(parsed.v33Migration),
    v34Migration: Boolean(parsed.v34Migration),
    a11y: normalizeA11y(parsed.a11y),
    buddyName: normalizeBuddyName(parsed.buddyName),
  };
  out.missionStreak = computeMissionStreak(out);
  return out;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const state = normalizeState(parsed);
    if (parsed && typeof parsed === 'object' && 'personalBestStreak' in parsed) {
      saveState(state);
    }
    return state;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  syncWidgetSnapshot(state).catch(() => {});
}

export function exportJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quit-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importJson(file) {
  return file.text().then((text) => {
    const merged = normalizeState(JSON.parse(text));
    saveState(merged);
    return merged;
  });
}

export function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
