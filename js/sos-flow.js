import { CRAVING_TRIGGERS, addCravingLog, cravingsBeatenCount } from './journal.js';
import { syncAchievementUnlocks } from './achievements.js';

const BREATH_PHASES = [
  { key: 'in', label: 'Breathe in', sec: 4 },
  { key: 'hold', label: 'Hold', sec: 4 },
  { key: 'out', label: 'Breathe out', sec: 4 },
  { key: 'hold2', label: 'Hold', sec: 4 },
];
const BREATH_CYCLES = 3;
const GAME_SEC = 60;

let ctx = null;
let timers = [];
let raf = null;

function $(sel, root = document) {
  return root.querySelector(sel);
}

function clearTimers() {
  timers.forEach((t) => clearTimeout(t));
  timers = [];
  if (raf) cancelAnimationFrame(raf);
  raf = null;
}

function showOverlay() {
  const el = $('#sos-overlay');
  if (el) {
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sos-open');
  }
}

function hideOverlay() {
  clearTimers();
  const el = $('#sos-overlay');
  if (el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('sos-open');
  }
}

function setStep(name) {
  $('#sos-overlay')?.setAttribute('data-step', name);
  if (typeof window.__QT_SOS_STEP__ === 'function') window.__QT_SOS_STEP__(name);
}

function renderReasons(state) {
  const host = $('#sos-reasons-list');
  if (!host) return;
  const reasons = (state.reasons || []).filter((r) => r.text?.trim());
  if (!reasons.length) {
    host.innerHTML =
      '<p class="muted small">Add your reasons under More → My reasons. They will show up here.</p>';
    return;
  }
  host.innerHTML = reasons
    .map((r) => `<div class="sos-reason-card"><span class="pixel-label">${escapeHtml(r.text)}</span></div>`)
    .join('');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function runBreathing(onDone) {
  setStep('breathing');
  const box = $('#sos-breath-box');
  const label = $('#sos-breath-label');
  const clock = $('#sos-breath-clock');
  let cycle = 0;
  let phaseIdx = 0;
  let left = BREATH_PHASES[0].sec;

  const tick = () => {
    const phase = BREATH_PHASES[phaseIdx];
    if (label) label.textContent = phase.label;
    if (clock) clock.textContent = `${left}s`;
    if (box) {
      box.className = `sos-breath-box phase-${phase.key}`;
      box.setAttribute('data-phase', phase.key);
    }
    left -= 1;
    if (left < 0) {
      phaseIdx += 1;
      if (phaseIdx >= BREATH_PHASES.length) {
        phaseIdx = 0;
        cycle += 1;
        if (cycle >= BREATH_CYCLES) {
          onDone();
          return;
        }
      }
      left = BREATH_PHASES[phaseIdx].sec;
    }
    const t = setTimeout(tick, 1000);
    timers.push(t);
  };
  tick();
}

function runCoinGame(onDone) {
  setStep('game');
  const arena = $('#sos-game-arena');
  const scoreEl = $('#sos-game-score');
  const timeEl = $('#sos-game-time');
  if (!arena) {
    onDone();
    return;
  }
  let score = 0;
  let left = GAME_SEC;
  if (scoreEl) scoreEl.textContent = '0';
  if (timeEl) timeEl.textContent = String(left);

  const spawn = () => {
    const coin = document.createElement('button');
    coin.type = 'button';
    coin.className = 'sos-coin';
    coin.setAttribute('aria-label', 'Catch coin');
    coin.textContent = '🪙';
    const pad = 12;
    const w = arena.clientWidth - pad * 2 - 40;
    const h = arena.clientHeight - pad * 2 - 40;
    coin.style.left = `${pad + Math.random() * Math.max(20, w)}px`;
    coin.style.top = `${pad + Math.random() * Math.max(20, h)}px`;
    coin.addEventListener('click', () => {
      score += 1;
      if (scoreEl) scoreEl.textContent = String(score);
      coin.remove();
    });
    arena.appendChild(coin);
    const t = setTimeout(() => coin.remove(), 1400);
    timers.push(t);
  };

  const spawnLoop = setInterval(spawn, 450);
  timers.push(spawnLoop);
  spawn();

  const countdown = setInterval(() => {
    left -= 1;
    if (timeEl) timeEl.textContent = String(Math.max(0, left));
    if (left <= 0) {
      clearInterval(spawnLoop);
      clearInterval(countdown);
      arena.querySelectorAll('.sos-coin').forEach((n) => n.remove());
      onDone();
    }
  }, 1000);
  timers.push(countdown);
}

function renderCheckin() {
  setStep('checkin');
  const trigHost = $('#sos-triggers');
  if (trigHost && !trigHost.dataset.bound) {
    trigHost.dataset.bound = '1';
    trigHost.innerHTML = CRAVING_TRIGGERS.map(
      (t) =>
        `<button type="button" class="sos-chip" data-trigger="${escapeHtml(t)}">${escapeHtml(t)}</button>`
    ).join('');
    trigHost.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-trigger]');
      if (!btn) return;
      trigHost.querySelectorAll('.sos-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      trigHost.dataset.value = btn.dataset.trigger;
    });
    trigHost.querySelector('[data-trigger="Stress"]')?.classList.add('active');
    trigHost.dataset.value = 'Stress';
  }
  const intensity = $('#sos-intensity');
  if (intensity && !intensity.dataset.bound) {
    intensity.dataset.bound = '1';
    intensity.addEventListener('input', () => {
      $('#sos-intensity-val').textContent = intensity.value;
    });
  }
}

function finishCheckin() {
  const state = ctx.getState();
  const intensity = Number($('#sos-intensity')?.value || 3);
  const trigger = $('#sos-triggers')?.dataset.value || 'Other';
  const beatenVal = document.querySelector('input[name="sos-beaten"]:checked')?.value;
  const beatenFinal = beatenVal === 'yes';

  addCravingLog(
    state,
    { intensity, trigger, beaten: beatenFinal },
    ctx.uid
  );
  syncAchievementUnlocks(state, Date.now());
  ctx.persist();

  const n = cravingsBeatenCount(state);
  if (beatenFinal) {
    ctx.toast(`Craving beaten! Total wins: ${n}. +6 XP`);
  } else {
    ctx.toast('Logged — tomorrow is a fresh pixel.');
  }
  hideOverlay();
  ctx.onComplete?.();
}

function goReasonsThenCheckin() {
  setStep('reasons');
  renderReasons(ctx.getState());
}

export function openSosFlow() {
  if (!ctx) return;
  const state = ctx.getState();
  renderReasons(state);
  renderCheckin();
  showOverlay();
  setStep('intro');
}

function onIntroContinue() {
  runBreathing(() => {
    runCoinGame(goReasonsThenCheckin);
  });
}

function onReasonsContinue() {
  renderCheckin();
  setStep('checkin');
}

/** Debug: jump to a step (screenshots / tests). */
export function sosJumpToStep(step) {
  showOverlay();
  setStep(step);
  if (step === 'reasons') renderReasons(ctx?.getState() || { reasons: [] });
  if (step === 'checkin') renderCheckin();
}

export function bindSosFlow(options) {
  ctx = options;
  $('#btn-sos')?.addEventListener('click', () => openSosFlow());
  $('#sos-close')?.addEventListener('click', () => hideOverlay());
  $('#sos-checkin-save')?.addEventListener('click', () => finishCheckin());
  $('#sos-intro-continue')?.addEventListener('click', onIntroContinue);
  $('#sos-reasons-continue')?.addEventListener('click', onReasonsContinue);
}

export function handleSosDeepLink() {
  openSosFlow();
}