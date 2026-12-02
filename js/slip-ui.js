import { addSlip, formatStreakSinceSlipLine, msSinceStreakAnchor } from './journal.js';
import { formatDuration } from './stats.js';

export function bindSlipUi({ getState, persist, toast, uid, onAfter }) {
  const open = () => {
    const countEl = $('#slip-count');
    if (countEl) countEl.value = '1';
    openModal('modal-slip');
  };

  $('#btn-i-slipped')?.addEventListener('click', open);

  const bump = (delta) => {
    const el = $('#slip-count');
    if (!el) return;
    const n = Math.min(99, Math.max(1, (Number(el.value) || 1) + delta));
    el.value = String(n);
  };
  $('#slip-minus')?.addEventListener('click', () => bump(-1));
  $('#slip-plus')?.addEventListener('click', () => bump(1));

  $('#slip-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const state = getState();
    const count = Number($('#slip-count')?.value) || 1;
    addSlip(state, count, uid);
    persist();
    closeModal('modal-slip');
    const anchor = msSinceStreakAnchor(state);
    const dur = formatDuration(anchor);
    toast(
      `Slip logged (${count} cig${count === 1 ? '' : 's'}). Your overall quit time and medals still count from your original quit date. Streak since slip: ${dur.label}.`
    );
    onAfter?.();
  });
}

function $(sel) {
  return document.querySelector(sel);
}

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
  document.body.classList.add('modal-open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
  if (!document.querySelector('.modal.open')) document.body.classList.remove('modal-open');
}