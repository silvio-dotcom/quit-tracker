#!/usr/bin/env node
import { addSlip, streakDaysSinceSlip, msSinceStreakAnchor, lastSlipAtMs } from '../js/journal.js';
import { msSinceQuit, currentStreakDays } from '../js/stats.js';
import { uid } from '../js/storage.js';

const MS_D = 24 * 60 * 60 * 1000;
const quit = new Date(Date.now() - 30 * MS_D).toISOString();
const state = {
  profile: { quitDate: quit, cigsPerDay: 15, cigsPerPack: 20, packPrice: 12, currency: 'USD' },
  slips: [],
  cravings: [],
  reasons: [],
};
const now = Date.now();

if (currentStreakDays(state, now) < 29) throw new Error('total streak should be ~30 days');
if (streakDaysSinceSlip(state, now) !== currentStreakDays(state, now)) {
  throw new Error('without slips, streak since slip should match total days');
}

addSlip(state, 2, uid);
const slipMs = lastSlipAtMs(state);
if (slipMs == null || slipMs > now + 5000) throw new Error('slip timestamp missing');
if (msSinceQuit(state.profile, now) < 29 * MS_D) throw new Error('quit ms should be unchanged after slip');
if (msSinceStreakAnchor(state, now) > 60000) throw new Error('anchor should be recent slip');

console.log('slip math OK');