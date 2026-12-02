#!/usr/bin/env node
import { setActiveGoal, goalProgress } from '../js/money-goal.js';
import { uid } from '../js/storage.js';

const MS_D = 24 * 60 * 60 * 1000;
const state = {
  profile: {
    quitDate: new Date(Date.now() - 10 * MS_D).toISOString(),
    cigsPerDay: 15,
    cigsPerPack: 20,
    packPrice: 12,
    currency: 'USD',
  },
  moneyGoal: { active: null, history: [] },
};
setActiveGoal(state, { title: 'Trip', amount: 200, emoji: '✈️' }, uid);
const prog = goalProgress(state);
if (!prog || !prog.eta) throw new Error('eta missing');
if (prog.pct <= 0 || prog.pct >= 100) throw new Error('pct range');
console.log('goal ETA OK');