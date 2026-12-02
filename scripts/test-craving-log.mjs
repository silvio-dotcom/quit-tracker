#!/usr/bin/env node
import { addCravingLog, cravingsBeatenCount, normalizeCravings } from '../js/journal.js';
import { uid } from '../js/storage.js';
import { syncAchievementUnlocks, unlockedAchievements } from '../js/achievements.js';
import { totalXp } from '../js/xp.js';

const state = {
  profile: { quitDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), cigsPerDay: 15, cigsPerPack: 20, packPrice: 12, currency: 'USD' },
  cravings: [],
  achievementUnlocks: {},
  seenAchievements: [],
};
const now = Date.now();

addCravingLog(state, { intensity: 4, trigger: 'Stress', beaten: true }, uid);
if (cravingsBeatenCount(state) !== 1) throw new Error('beaten count');
syncAchievementUnlocks(state, now);
const unlocked = unlockedAchievements(state, now).map((a) => a.id);
if (!unlocked.includes('craving-first')) throw new Error('expected craving-first badge');

const xp1 = totalXp(state, now);
addCravingLog(state, { intensity: 2, trigger: 'Coffee', beaten: false }, uid);
const xp2 = totalXp(state, now);
if (xp2 !== xp1) throw new Error('non-beaten craving should not add XP');

const round = JSON.parse(JSON.stringify(state));
round.cravings = normalizeCravings(round.cravings);
if (round.cravings.length !== 2) throw new Error('normalize cravings');

console.log('craving log OK');