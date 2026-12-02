#!/usr/bin/env node
import { buildInsightsSummary, peakCravingHour } from '../js/insights.js';

const now = Date.now();
const MS_H = 60 * 60 * 1000;
const state = {
  cravings: [
    { at: new Date(now - 2 * MS_H).toISOString(), intensity: 4, trigger: 'Stress', beaten: true },
    { at: new Date(now - 26 * MS_H).toISOString(), intensity: 3, trigger: 'Coffee', beaten: false },
    { at: new Date(now - 30 * MS_H).toISOString(), intensity: 5, trigger: 'Stress', beaten: true },
    { at: new Date(now - 200 * MS_H).toISOString(), intensity: 2, trigger: 'Boredom', beaten: true },
    { at: new Date(now - 210 * MS_H).toISOString(), intensity: 4, trigger: 'Alcohol', beaten: true },
  ],
  slips: [{ at: new Date(now - 100 * MS_H).toISOString(), count: 1 }],
};

const s = buildInsightsSummary(state, now);
if (s.thisWeek.logged < 1) throw new Error('expected this week logs');
if (!s.triggers.length) throw new Error('triggers');
if (peakCravingHour(state, 5) == null) throw new Error('peak hour');
console.log('insights aggregation OK');