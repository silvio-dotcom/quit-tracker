import { MAX_REASONS, setReasons, normalizeReasons } from './journal.js';

export function renderReasonsEditor(state) {
  const host = $('#reasons-editor');
  if (!host) return;
  const reasons = state.reasons || [];
  const PLACEHOLDERS = ['For my kids', 'Save money', 'Breathe better', 'Feel stronger', 'For my future'];
  const rows = [];
  for (let i = 0; i < MAX_REASONS; i += 1) {
    const val = reasons[i]?.text || '';
    rows.push(
      `<label class="reason-row">Reason ${i + 1}<input type="text" class="reason-input pixel-text-input" data-idx="${i}" maxlength="160" placeholder="${escapeAttr(PLACEHOLDERS[i] || 'Optional')}" value="${escapeAttr(val)}" /></label>`
    );
  }
  host.innerHTML = rows.join('');
}

export function readReasonsFromDom() {
  const inputs = [...document.querySelectorAll('.reason-input')];
  const reasons = inputs
    .map((inp, i) => ({
      id: `reason-${i}`,
      text: inp.value.trim(),
    }))
    .filter((r) => r.text);
  return normalizeReasons(reasons);
}

export function bindReasonsUi({ getState, persist, toast }) {
  $('#btn-save-reasons')?.addEventListener('click', () => {
    const state = getState();
    setReasons(state, readReasonsFromDom());
    persist();
    toast('Reasons saved');
  });
}

function $(sel) {
  return document.querySelector(sel);
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}