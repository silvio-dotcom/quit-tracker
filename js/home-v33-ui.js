import { CURRENCIES } from './constants.js';
import { formatMoney } from './stats.js';
import {
  missionForDate,
  missionCompletedOn,
  completeMission,
  computeMissionStreak,
  localDateKey,
} from './missions.js';
import { checkInForDate, saveDailyCheckIn } from './daily-checkin.js';
import { goalProgress, setActiveGoal, markGoalReached, normalizeMoneyGoal } from './money-goal.js';
import { GOAL_EMOJIS } from './missions-catalog.js';
import { syncAchievementUnlocks } from './achievements.js';

const MOOD_FACES = ['😫', '😕', '😐', '🙂', '😄'];

function $(sel) {
  return document.querySelector(sel);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderDailyMissionCard(state, now = Date.now()) {
  const card = $('#daily-mission-card');
  if (!card) return;
  const dateKey = localDateKey(new Date(now));
  const mission = missionForDate(dateKey);
  const done = missionCompletedOn(state, dateKey);
  const streak = computeMissionStreak(state, new Date(now));
  card.innerHTML = `
    <div class="plat-mission-inner${done ? ' done' : ''}">
      <div class="plat-mission-q arcade-mission-sigil" aria-hidden="true">${done ? '✓' : '✦'}</div>
      <div class="plat-mission-body">
        <p class="plat-mission-k">DAILY MISSION</p>
        <p class="plat-mission-text">${escapeHtml(mission.text)}</p>
        <p class="plat-mission-meta muted small">Streak: ${streak} day${streak === 1 ? '' : 's'} · +${mission.xp} XP</p>
      </div>
      <button type="button" class="btn ${done ? 'ghost' : ''} full" id="btn-mission-done" ${done ? 'disabled' : ''}>
        ${done ? 'Done today' : 'Mark done'}
      </button>
    </div>`;
}

export function renderMoneyGoalCard(state, now = Date.now()) {
  const card = $('#money-goal-card');
  if (!card) return;
  const fmt = (n) => formatMoney(n, state.profile.currency, CURRENCIES);
  const prog = goalProgress(state, now, fmt);
  if (!prog) {
    card.innerHTML = `
      <div class="plat-goal-inner empty">
        <p class="pixel-label">Reward goal</p>
        <p class="muted small">Turn savings into something to celebrate.</p>
        <button type="button" class="btn ghost full" id="btn-goal-setup">Set a money goal</button>
      </div>`;
    return;
  }
  const eta = prog.eta
    ? prog.reached
      ? 'Reached!'
      : `ETA ${prog.eta.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
    : 'Keep saving';
  card.innerHTML = `
    <div class="plat-goal-inner">
      <p class="plat-goal-title">${escapeHtml(prog.emoji)} ${escapeHtml(prog.title)}</p>
      <p class="plat-goal-nums">${Math.round(prog.pct)}% · ${escapeHtml(prog.savedLabel)} / ${escapeHtml(prog.targetLabel)}</p>
      <div class="progress-track lg"><div class="progress-fill goal" style="width:${prog.pct}%"></div></div>
      <p class="muted small">${escapeHtml(eta)}</p>
      <button type="button" class="btn ghost full" id="btn-goal-edit">Edit goal</button>
      ${prog.reached ? '<button type="button" class="btn full" id="btn-goal-celebrate">Celebrate &amp; next goal</button>' : ''}
    </div>`;
}

export function bindHomeV33Ui({ getState, persist, toast, uid, openModal, onDashboard, showInsights }) {
  $('#daily-mission-card')?.addEventListener('click', (e) => {
    if (e.target.closest('#btn-mission-done')) {
      e.preventDefault();
      const state = getState();
      const m = completeMission(state, localDateKey(), uid);
      if (!m) {
        toast('Already done today');
        return;
      }
      syncAchievementUnlocks(state, Date.now());
      persist();
      toast(`Mission done! +${m.xp} XP`);
      onDashboard?.();
    }
  });

  $('#money-goal-card')?.addEventListener('click', (e) => {
    if (e.target.closest('#btn-goal-setup') || e.target.closest('#btn-goal-edit')) {
      openSetupGoalModal(getState());
      openModal('modal-goal-setup');
    }
    if (e.target.closest('#btn-goal-celebrate')) {
      const state = getState();
      markGoalReached(state);
      persist();
      toast('Goal reached — nice!');
      openSetupGoalModal(state);
      openModal('modal-goal-setup');
      onDashboard?.();
    }
  });

  $('#btn-daily-checkin')?.addEventListener('click', () => {
    populateCheckInModal(getState());
    openModal('modal-daily-checkin');
  });

  $('#btn-save-checkin')?.addEventListener('click', () => {
    const state = getState();
    const mood = Number($('#checkin-mood-pick')?.dataset.value || 3);
    const cravings = Number($('#checkin-craving-pick')?.dataset.value || 0);
    saveDailyCheckIn(state, { mood, cravingsToday: cravings }, uid);
    persist();
    closeCheckIn();
    toast('Check-in saved');
    onDashboard?.();
  });

  $('#goal-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const state = getState();
    const title = $('#goal-title')?.value?.trim() || 'My reward';
    const amount = Number($('#goal-amount')?.value) || 0;
    const emoji = $('#goal-emoji')?.value || '🎁';
    if (amount < 1) {
      toast('Enter a goal amount');
      return;
    }
    setActiveGoal(state, { title, amount, emoji }, uid);
    persist();
    $('#modal-goal-setup')?.classList.remove('open');
    document.body.classList.remove('modal-open');
    toast('Goal saved');
    onDashboard?.();
  });

  $('#btn-insights-wins')?.addEventListener('click', () => showInsights?.());
  $('#btn-open-insights')?.addEventListener('click', () => showInsights?.());
}

function closeCheckIn() {
  $('#modal-daily-checkin')?.classList.remove('open');
  if (!document.querySelector('.modal.open')) document.body.classList.remove('modal-open');
}

export function populateCheckInModal(state) {
  const existing = checkInForDate(state);
  const moodHost = $('#checkin-mood-pick');
  const cravHost = $('#checkin-craving-pick');
  if (moodHost && !moodHost.dataset.bound) {
    moodHost.dataset.bound = '1';
    moodHost.innerHTML = MOOD_FACES.map(
      (f, i) =>
        `<button type="button" class="checkin-face${i === 2 ? ' active' : ''}" data-mood="${i + 1}">${f}</button>`
    ).join('');
    moodHost.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-mood]');
      if (!b) return;
      moodHost.querySelectorAll('.checkin-face').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      moodHost.dataset.value = b.dataset.mood;
    });
    moodHost.dataset.value = '3';
  }
  if (cravHost && !cravHost.dataset.bound) {
    cravHost.dataset.bound = '1';
    cravHost.innerHTML = [0, 1, 2, 3, 4, 5].map((n) => {
      const label = n >= 5 ? '5+' : String(n);
      return `<button type="button" class="checkin-num${n === 0 ? ' active' : ''}" data-cravings="${n}">${label}</button>`;
    }).join('');
    cravHost.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cravings]');
      if (!b) return;
      cravHost.querySelectorAll('.checkin-num').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      cravHost.dataset.value = b.dataset.cravings;
    });
    cravHost.dataset.value = '0';
  }
  if (existing) {
    moodHost?.querySelector(`[data-mood="${existing.mood}"]`)?.click();
    const c = existing.cravingsToday >= 5 ? 5 : existing.cravingsToday;
    cravHost?.querySelector(`[data-cravings="${c}"]`)?.click();
  }
}

export function openSetupGoalModal(state) {
  const g = normalizeMoneyGoal(state).active;
  const emojiSel = $('#goal-emoji');
  if (emojiSel && !emojiSel.options.length) {
    emojiSel.innerHTML = GOAL_EMOJIS.map((e) => `<option value="${e}">${e}</option>`).join('');
  }
  $('#goal-title').value = g?.title || '';
  $('#goal-amount').value = g?.amount || '';
  if (g?.emoji) emojiSel.value = g.emoji;
}