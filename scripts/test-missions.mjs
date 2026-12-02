#!/usr/bin/env node
import { missionForDate, completeMission, computeMissionStreak, localDateKey } from '../js/missions.js';
import { uid } from '../js/storage.js';

const key = '2026-12-01';
const a = missionForDate(key);
const b = missionForDate(key);
if (a.id !== b.id) throw new Error('mission should be deterministic');

const state = { missionLog: [] };
completeMission(state, '2026-11-30', uid);
completeMission(state, '2026-12-01', uid);
if (computeMissionStreak(state, new Date('2026-12-01')) < 2) throw new Error('streak');
if (completeMission(state, localDateKey(new Date('2026-12-01')), uid)) throw new Error('no double complete');

console.log('missions OK');