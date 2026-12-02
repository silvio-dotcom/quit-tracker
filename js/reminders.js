import { isNativePlatform } from './platform.js';
import { ensureAndroidNotificationPermission } from './native-notifications.js';
import { notificationIdForKey } from './milestone-schedule.js';
import { peakCravingHour } from './insights.js';
import { localDateKey } from './missions.js';

const CHANNEL_ID = 'quit-tracker-smart';

function plugin() {
  return window.Capacitor?.Plugins?.LocalNotifications ?? null;
}

export function defaultReminders() {
  return {
    dailyMission: { enabled: false, time: '09:00' },
    dailyCheckIn: { enabled: false, time: '20:00' },
    riskyTime: { enabled: false },
  };
}

export function normalizeReminders(parsed) {
  const d = defaultReminders();
  if (!parsed || typeof parsed !== 'object') return d;
  return {
    dailyMission: {
      enabled: Boolean(parsed.dailyMission?.enabled ?? parsed.dailyMissionEnabled),
      time: parsed.dailyMission?.time || parsed.dailyMissionTime || d.dailyMission.time,
    },
    dailyCheckIn: {
      enabled: Boolean(parsed.dailyCheckIn?.enabled ?? parsed.dailyCheckInEnabled),
      time: parsed.dailyCheckIn?.time || parsed.dailyCheckInTime || d.dailyCheckIn.time,
    },
    riskyTime: {
      enabled: Boolean(parsed.riskyTime?.enabled ?? parsed.riskyTimeEnabled),
    },
  };
}

function parseTimeOnDate(timeHm, baseDate) {
  const [hh, mm] = String(timeHm || '09:00').split(':').map((n) => Number(n) || 0);
  const d = new Date(baseDate);
  d.setHours(hh, mm, 0, 0);
  return d;
}

function nextDailyAt(timeHm, now = Date.now()) {
  const today = parseTimeOnDate(timeHm, now);
  if (today.getTime() > now) return today.getTime();
  const tomorrow = parseTimeOnDate(timeHm, now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.getTime();
}

export function riskyReminderAt(state, now = Date.now()) {
  const hour = peakCravingHour(state, 5);
  if (hour == null) return null;
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  d.setMinutes(d.getMinutes() - 10);
  return d.getTime();
}

export function buildSmartReminderNotifications(state, now = Date.now()) {
  const r = normalizeReminders(state.reminders);
  const out = [];
  if (r.dailyMission.enabled) {
    out.push({
      key: 'reminder:daily-mission',
      id: notificationIdForKey('reminder:daily-mission'),
      at: nextDailyAt(r.dailyMission.time, now),
      title: 'Daily mission',
      body: 'Your smoke-free mission is ready. Tap to mark it done.',
    });
  }
  if (r.dailyCheckIn.enabled) {
    const today = checkInDoneToday(state);
    if (!today) {
      out.push({
        key: 'reminder:daily-checkin',
        id: notificationIdForKey('reminder:daily-checkin'),
        at: nextDailyAt(r.dailyCheckIn.time, now),
        title: 'Daily check-in',
        body: 'How is your mood today? Quick pixel check-in.',
      });
    }
  }
  if (r.riskyTime.enabled) {
    const at = riskyReminderAt(state, now);
    if (at && at > now) {
      out.push({
        key: 'reminder:risky-time',
        id: notificationIdForKey('reminder:risky-time'),
        at,
        title: 'Heads up',
        body: 'Your usual craving window is coming — try SOS if you need it.',
      });
    }
  }
  return out;
}

function checkInDoneToday(state) {
  const key = localDateKey();
  return (state.dailyCheckIns || []).some((c) => c.date === key);
}

async function ensureChannel() {
  const LN = plugin();
  if (!LN) return;
  try {
    await LN.createChannel({
      id: CHANNEL_ID,
      name: 'Smart reminders',
      description: 'Daily missions, check-ins, and craving heads-ups',
      importance: 4,
      visibility: 1,
    });
  } catch {
    /* exists */
  }
}

export async function syncSmartReminders(state) {
  if (!isNativePlatform()) return 'skipped';
  const LN = plugin();
  if (!LN) return 'no-plugin';
  const keys = ['reminder:daily-mission', 'reminder:daily-checkin', 'reminder:risky-time'];
  try {
    const pending = await LN.getPending();
    const ids = (pending.notifications || [])
      .filter((n) => n.extra?.smart)
      .map((n) => n.id);
    if (ids.length) await LN.cancel({ notifications: ids.map((id) => ({ id })) });
  } catch {
    /* ignore */
  }

  const r = normalizeReminders(state.reminders);
  if (!r.dailyMission.enabled && !r.dailyCheckIn.enabled && !r.riskyTime.enabled) {
    return 'off';
  }

  const perm = await ensureAndroidNotificationPermission();
  if (perm !== 'granted') return perm;

  await ensureChannel();
  const upcoming = buildSmartReminderNotifications(state);
  if (!upcoming.length) return 'empty';

  try {
    await LN.schedule({
      notifications: upcoming.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        channelId: CHANNEL_ID,
        extra: { smart: true, key: item.key },
        schedule: { at: new Date(item.at), allowWhileIdle: false },
      })),
    });
  } catch {
    return 'error';
  }
  return 'scheduled';
}