import { CRAVING_TRIGGERS, addCravingLog, cravingsBeatenCount } from './journal.js';
import { syncAchievementUnlocks } from './achievements.js';
import { BASE_SMOKE_FREE_CHIPS } from './constants.js';
import { renderPixelCoin } from './chip-art.js';
import { shouldReduceMotion } from './a11y.js';

const BREATH_PHASES = [
  { key: 'in', label: 'BREATHE IN', sec: 4 },
  { key: 'hold', label: 'HOLD', sec: 4 },
  { key: 'out', label: 'BREATHE OUT', sec: 4 },
  { key: 'hold2', label: 'HOLD', sec: 4 },
];
const BREATH_CYCLES = 3;
const GAME_SEC = 60;

let ctx = null;
let timers = [];
let gameLoop = null;
let gameTeardown = null;
let breathOnDone = null;
let gameOnDone = null;
let bossHpRaf = null;

const SOS_BOSS_DURATION_SEC = 180;
const COIN_TIER = BASE_SMOKE_FREE_CHIPS[2] || BASE_SMOKE_FREE_CHIPS[0];
const GEM_HTML = renderPixelCoin(COIN_TIER, { size: 36, mode: 'earned', idleSpin: false });

function $(sel, root = document) {
  return root.querySelector(sel);
}

function clearTimers() {
  timers.forEach((t) => clearTimeout(t));
  timers = [];
  if (gameLoop) cancelAnimationFrame(gameLoop);
  gameLoop = null;
  if (bossHpRaf) cancelAnimationFrame(bossHpRaf);
  bossHpRaf = null;
  gameTeardown?.();
  gameTeardown = null;
}

function startBossHpDrain() {
  const fill = $('#sos-boss-hp');
  if (!fill) return;
  fill.style.width = '100%';
  const started = performance.now();
  const tick = (now) => {
    const elapsed = (now - started) / 1000;
    const pct = Math.max(0, 100 - (elapsed / SOS_BOSS_DURATION_SEC) * 100);
    fill.style.width = `${pct}%`;
    if (elapsed < SOS_BOSS_DURATION_SEC) bossHpRaf = requestAnimationFrame(tick);
  };
  bossHpRaf = requestAnimationFrame(tick);
}

function updateStepper(step) {
  const map = { intro: null, breathing: 'breathe', game: 'game', reasons: 'game', checkin: 'checkin' };
  const active = map[step];
  document.querySelectorAll('.sos-stepper-item').forEach((el) => {
    el.classList.toggle('active', active && el.dataset.stepper === active);
    el.classList.toggle('done', active && el.dataset.stepper === 'breathe' && step !== 'breathing' && step !== 'intro');
  });
  if (step === 'checkin') {
    document.querySelector('[data-stepper="breathe"]')?.classList.add('done');
    document.querySelector('[data-stepper="game"]')?.classList.add('done');
  }
  const skip = $('#sos-skip');
  if (skip) skip.style.visibility = step === 'intro' || step === 'checkin' ? 'hidden' : 'visible';
}

function showOverlay() {
  const el = $('#sos-overlay');
  if (el) {
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sos-open');
    startBossHpDrain();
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

export function closeSosIfOpen() {
  const el = $('#sos-overlay');
  if (!el?.classList.contains('open')) return false;
  hideOverlay();
  return true;
}

function setStep(name) {
  $('#sos-overlay')?.setAttribute('data-step', name);
  updateStepper(name);
  if (typeof window.__QT_SOS_STEP__ === 'function') window.__QT_SOS_STEP__(name);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderReasonsInto(host, state, { compact = false } = {}) {
  if (!host) return;
  const reasons = (state.reasons || []).filter((r) => r.text?.trim());
  if (!reasons.length) {
    host.innerHTML = compact
      ? '<p class="sos-reasons-empty">No reasons yet — add them under <b>More → My reasons</b>.</p>'
      : '<p class="sos-reasons-empty">Add your reasons under More → My reasons. They will show up here.</p>';
    return;
  }
  host.innerHTML = reasons
    .map((r) => `<div class="sos-reason-card"><span class="sos-reason-text">${escapeHtml(r.text)}</span></div>`)
    .join('');
}

function renderReasons(state) {
  renderReasonsInto($('#sos-reasons-list'), state);
  renderReasonsInto($('#sos-reasons-snippet'), state, { compact: true });
}

function setBreathVisual(phaseKey, secLeft, phaseSec) {
  const square = $('#sos-breath-square');
  const dot = $('#sos-breath-dot');
  if (square) {
    square.className = `sos-breath-square phase-${phaseKey}`;
  }
  if (dot && square) {
    const t = 1 - Math.max(0, secLeft) / phaseSec;
    const edge = phaseKey === 'in' ? 0 : phaseKey === 'hold' ? 1 : phaseKey === 'out' ? 2 : 3;
    const frac = edge + t;
    const side = Math.floor(frac) % 4;
    const along = frac - Math.floor(frac);
    const positions = [
      { left: `${8 + along * 84}%`, top: '6%' },
      { left: '92%', top: `${6 + along * 84}%` },
      { left: `${92 - along * 84}%`, top: '94%' },
      { left: '8%', top: `${94 - along * 84}%` },
    ];
    const p = positions[side] || positions[0];
    dot.style.left = p.left;
    dot.style.top = p.top;
  }
}

function runBreathing(onDone) {
  breathOnDone = onDone;
  setStep('breathing');
  renderReasons(ctx.getState());
  const phaseEl = $('#sos-breath-phase');
  const cycleEl = $('#sos-breath-cycle');
  const clock = $('#sos-breath-clock');
  const reduce = shouldReduceMotion(ctx.getState());
  const totalSec = BREATH_CYCLES * BREATH_PHASES.reduce((s, p) => s + p.sec, 0);

  if (reduce) {
    if (phaseEl) phaseEl.textContent = 'COUNTDOWN';
    if (cycleEl) cycleEl.textContent = 'Reduced motion';
    let left = totalSec;
    if (clock) clock.textContent = `${left}s`;
    const tick = () => {
      left -= 1;
      if (clock) clock.textContent = `${left}s`;
      if (left <= 0) {
        onDone();
        return;
      }
      const t = setTimeout(tick, 1000);
      timers.push(t);
    };
    tick();
    return;
  }

  let cycle = 0;
  let phaseIdx = 0;
  let left = BREATH_PHASES[0].sec;

  const tick = () => {
    const phase = BREATH_PHASES[phaseIdx];
    if (phaseEl) phaseEl.textContent = phase.label;
    if (cycleEl) cycleEl.textContent = `${cycle + 1}/${BREATH_CYCLES}`;
    if (clock) clock.textContent = `${left}s`;
    setBreathVisual(phase.key, left, phase.sec);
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

function runCoinGame(onDone, { demo = false } = {}) {
  gameOnDone = onDone;
  setStep('game');
  const arena = $('#sos-game-arena');
  const paddle = $('#sos-paddle');
  const scoreEl = $('#sos-game-score');
  const timeEl = $('#sos-game-time');
  if (!arena || !paddle) {
    onDone();
    return;
  }

  const coins = [];
  const reduce = shouldReduceMotion(ctx.getState());
  let score = 0;
  let left = reduce ? 0 : demo ? 45 : GAME_SEC;
  let paddleX = arena.clientWidth / 2 - 28;
  if (scoreEl) scoreEl.textContent = '0';
  if (timeEl) timeEl.textContent = reduce ? 'Tap' : String(left);

  const setPaddle = (x) => {
    const w = arena.clientWidth;
    paddleX = Math.max(12, Math.min(w - 56, x));
    paddle.style.left = `${paddleX}px`;
  };

  const onPointer = (e) => {
    const rect = arena.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    setPaddle(clientX - rect.left - 24);
  };
  arena.addEventListener('pointermove', onPointer);
  arena.addEventListener('touchmove', onPointer, { passive: true });
  arena.addEventListener('click', (e) => {
    const rect = arena.getBoundingClientRect();
    setPaddle(e.clientX - rect.left - 24);
  });

  const spawnCoin = (y = -40, x) => {
    const el = document.createElement('span');
    el.className = 'sos-falling-gem';
    el.innerHTML = GEM_HTML;
    const w = arena.clientWidth;
    const posX = x ?? 24 + Math.random() * Math.max(40, w - 60);
    el.style.left = `${posX}px`;
    el.style.top = `${y}px`;
    arena.insertBefore(el, paddle);
    coins.push({ el, x: posX, y, vy: 2.2 + Math.random() * 1.2 });
  };

  if (reduce && !demo) {
    const onTap = () => {
      score += 1;
      if (scoreEl) scoreEl.textContent = String(score);
      spawnCoin(-20);
      if (score >= 5) {
        gameTeardown?.();
        onDone();
      }
    };
    arena.addEventListener('click', onTap);
    gameTeardown = () => {
      arena.removeEventListener('click', onTap);
      arena.removeEventListener('pointermove', onPointer);
      arena.removeEventListener('touchmove', onPointer);
      coins.forEach((c) => c.el.remove());
      coins.length = 0;
    };
    return;
  }

  const spawnInterval = setInterval(() => spawnCoin(), demo ? 900 : 550);
  if (!demo) timers.push(spawnInterval);

  if (demo) {
    spawnCoin(60, 40);
    spawnCoin(120, 120);
    spawnCoin(180, 200);
    spawnCoin(90, 280);
    spawnCoin(140, 160);
    setPaddle(140);
  }

  let last = performance.now();
  let secAcc = 0;

  const loop = (now) => {
    const dt = Math.min(32, now - last);
    last = now;
    const floorY = arena.clientHeight - 52;
    const paddleTop = floorY - 8;

    for (let i = coins.length - 1; i >= 0; i -= 1) {
      const c = coins[i];
      c.y += c.vy * (dt / 16);
      c.el.style.top = `${c.y}px`;
      const caught =
        c.y + 32 >= paddleTop &&
        c.y < paddleTop + 20 &&
        c.x + 16 >= paddleX &&
        c.x <= paddleX + 48;
      if (caught) {
        score += 1;
        if (scoreEl) scoreEl.textContent = String(score);
        c.el.remove();
        coins.splice(i, 1);
      } else if (c.y > arena.clientHeight) {
        c.el.remove();
        coins.splice(i, 1);
      }
    }

    if (!demo) {
      secAcc += dt;
      if (secAcc >= 1000) {
        secAcc = 0;
        left -= 1;
        if (timeEl) timeEl.textContent = String(Math.max(0, left));
        if (left <= 0) {
          clearInterval(spawnInterval);
          arena.removeEventListener('pointermove', onPointer);
          arena.removeEventListener('touchmove', onPointer);
          coins.forEach((c) => c.el.remove());
          onDone();
          return;
        }
      }
    }

    gameLoop = requestAnimationFrame(loop);
  };
  gameLoop = requestAnimationFrame(loop);

  gameTeardown = () => {
    clearInterval(spawnInterval);
    arena.removeEventListener('pointermove', onPointer);
    arena.removeEventListener('touchmove', onPointer);
    coins.forEach((c) => c.el.remove());
    coins.length = 0;
  };
}

function bindStrengthPick() {
  const host = $('#sos-strength-pick');
  if (!host || host.dataset.bound) return;
  host.dataset.bound = '1';
  host.innerHTML = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<button type="button" class="sos-strength-block${n === 3 ? ' active' : ''}" data-strength="${n}">${n}</button>`
    )
    .join('');
  host.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-strength]');
    if (!btn) return;
    host.querySelectorAll('.sos-strength-block').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    host.dataset.value = btn.dataset.strength;
  });
}

function bindBeatenPick() {
  const host = $('#sos-beaten-pick');
  if (!host || host.dataset.bound) return;
  host.dataset.bound = '1';
  host.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-beaten]');
    if (!btn) return;
    host.querySelectorAll('.sos-pixel-choice').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    host.dataset.value = btn.dataset.beaten;
  });
}

function renderCheckin() {
  bindStrengthPick();
  bindBeatenPick();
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
}

function finishCheckin() {
  const state = ctx.getState();
  const intensity = Number($('#sos-strength-pick')?.dataset.value || 3);
  const trigger = $('#sos-triggers')?.dataset.value || 'Other';
  const beatenFinal = $('#sos-beaten-pick')?.dataset.value === 'yes';

  addCravingLog(state, { intensity, trigger, beaten: beatenFinal }, ctx.uid);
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

function skipCurrentStep() {
  const step = $('#sos-overlay')?.getAttribute('data-step');
  clearTimers();
  if (step === 'breathing') {
    breathOnDone?.();
  } else if (step === 'game') {
    gameTeardown?.();
    gameOnDone?.();
  } else if (step === 'reasons') {
    onReasonsContinue();
  }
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
  renderCheckin();
  if (step === 'breathing') {
    setStep('breathing');
    renderReasons(ctx?.getState() || { reasons: [{ text: 'Breathe easier' }] });
    $('#sos-breath-phase').textContent = 'HOLD';
    $('#sos-breath-cycle').textContent = '2/3';
    $('#sos-breath-clock').textContent = '2s';
    setBreathVisual('hold', 2, 4);
    updateStepper('breathing');
    return;
  }
  if (step === 'game') {
    runCoinGame(() => {}, { demo: true });
    return;
  }
  setStep(step);
  if (step === 'reasons') renderReasons(ctx?.getState() || { reasons: [{ text: 'For my kids' }] });
  if (step === 'checkin') renderCheckin();
}

export function bindSosFlow(options) {
  ctx = options;
  $('#btn-sos')?.addEventListener('click', () => openSosFlow());
  $('#sos-close')?.addEventListener('click', () => hideOverlay());
  $('#sos-checkin-save')?.addEventListener('click', () => finishCheckin());
  $('#sos-intro-continue')?.addEventListener('click', onIntroContinue);
  $('#sos-reasons-continue')?.addEventListener('click', onReasonsContinue);
  $('#sos-skip')?.addEventListener('click', () => skipCurrentStep());
}

export function handleSosDeepLink() {
  openSosFlow();
}