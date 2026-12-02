#!/usr/bin/env node
import { defaultState } from '../js/constants.js';
import { normalizeState } from '../js/storage.js';
import { serializeBackup, validateBackupPayload } from '../js/backup.js';
import { addCravingLog, addSlip } from '../js/journal.js';
import { uid } from '../js/storage.js';

const state = { ...defaultState(), journalMigrationV32: true, v33Migration: true, v34Migration: true };
state.a11y = { reduceMotion: false, largerText: true };
state.buddyName = 'Alex';
state.dailyCheckIns = [{ id: '1', date: '2026-01-01', mood: 4, cravingsToday: 1 }];
state.missionLog = [{ id: 'm1', date: '2026-01-01', missionId: 'water' }];
state.reminders = { dailyMission: { enabled: true, time: '09:00' }, dailyCheckIn: { enabled: false, time: '20:00' }, riskyTime: { enabled: false } };
state.moneyGoal = { active: { id: 'g1', title: 'Trip', amount: 100, emoji: '✈️' }, history: [] };
state.profile.quitDate = new Date().toISOString();
state.reasons = [{ id: '1', text: 'For my kids' }];
addCravingLog(state, { intensity: 5, trigger: 'Stress', beaten: true }, uid);
addSlip(state, 1, uid);

const json = serializeBackup(state);
const parsed = JSON.parse(json);
const check = validateBackupPayload(parsed);
if (!check.ok) throw new Error(check.error);
const merged = normalizeState(parsed);
if (!merged.reasons?.length) throw new Error('reasons round trip');
if (!merged.cravings?.length) throw new Error('cravings round trip');
if (!merged.slips?.length) throw new Error('slips round trip');
if (merged.profile.quitDate !== state.profile.quitDate) throw new Error('profile round trip');
if (!merged.dailyCheckIns?.length) throw new Error('checkins round trip');
if (!merged.missionLog?.length) throw new Error('missions round trip');
if (!merged.moneyGoal?.active) throw new Error('goal round trip');
if (merged.buddyName !== 'Alex') throw new Error('buddy round trip');
if (!merged.a11y?.largerText) throw new Error('a11y round trip');

console.log('backup round trip OK');