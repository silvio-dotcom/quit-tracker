#!/usr/bin/env node
import { buildSmartReminderNotifications, riskyReminderAt, normalizeReminders } from '../js/reminders.js';

const now = Date.now();
const MS_H = 60 * 60 * 1000;
const state = {
  reminders: normalizeReminders({
    dailyMission: { enabled: true, time: '09:00' },
    dailyCheckIn: { enabled: true, time: '20:00' },
    riskyTime: { enabled: true },
  }),
  cravings: Array.from({ length: 6 }, (_, i) => ({
    at: new Date(now - i * MS_H * 8).toISOString(),
    intensity: 3,
    trigger: 'Stress',
    beaten: true,
  })),
};
const list = buildSmartReminderNotifications(state, now);
if (list.length < 2) throw new Error('expected reminders');
const risky = riskyReminderAt(state, now);
if (!risky || risky <= now) throw new Error('risky at future');
console.log('reminder times OK');