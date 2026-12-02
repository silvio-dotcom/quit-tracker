import { buildInsightsSummary } from './insights.js';

function $(sel) {
  return document.querySelector(sel);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function barRow(label, count, pct) {
  return `<div class="insight-bar-row">
    <span class="insight-bar-label">${escapeHtml(label)}</span>
    <div class="insight-bar-track"><div class="insight-bar-fill" style="width:${pct}%"></div></div>
    <span class="insight-bar-val">${count}</span>
  </div>`;
}

export function renderInsightsScreen(state, now = Date.now()) {
  const root = $('#insights-root');
  if (!root) return;
  const s = buildInsightsSummary(state, now);

  if (!s.hasCravings && !s.slips.length) {
    root.innerHTML = `
      <div class="insights-empty card">
        <p class="pixel-label">No cravings logged yet</p>
        <p class="muted">Use SOS when an urge hits, or log slips under Home. Your patterns will show up here — all on-device.</p>
        <button type="button" class="btn full" id="insights-goto-sos">Open Craving SOS</button>
      </div>`;
    $('#insights-goto-sos')?.addEventListener('click', () => $('#btn-sos')?.click());
    return;
  }

  const rate =
    s.beatRate == null ? '—' : `${s.beatRate}% this week`;
  const weekLine = `${s.thisWeek.logged} logged · ${s.thisWeek.beaten} beaten (${rate})`;
  const lastLine = `Last week: ${s.lastWeek.logged} logged · ${s.lastWeek.beaten} beaten`;

  const buckets = s.timeBuckets.map((b) => barRow(b.label, b.count, b.pct)).join('');
  const triggers = s.triggers.length
    ? s.triggers.map((t) => barRow(t.trigger, t.count, t.pct)).join('')
    : '<p class="muted small">No triggers yet.</p>';

  const trend = s.strengthTrend
    .map((w) => {
      const pct = w.hasData ? (w.avg / 5) * 100 : 0;
      return `<div class="insight-strength-row">
        <span>${escapeHtml(w.label)}</span>
        <div class="insight-bar-track sm"><div class="insight-bar-fill strength" style="width:${pct}%"></div></div>
        <span>${w.hasData ? w.avg.toFixed(1) : '—'}</span>
      </div>`;
    })
    .join('');

  const slips = s.slips.length
    ? `<ul class="insight-slip-list">${s.slips
        .map(
          (sl) =>
            `<li>${escapeHtml(new Date(sl.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))} · ${sl.count} cig${sl.count === 1 ? '' : 's'}</li>`
        )
        .join('')}</ul>`
    : '<p class="muted small">No slips logged.</p>';

  root.innerHTML = `
    <div class="card insights-card">
      <h3 class="insights-kicker">THIS WEEK</h3>
      <p class="insights-big">${weekLine}</p>
      <p class="muted small">${lastLine}</p>
      <p class="muted small">All-time beaten: <strong>${s.totalBeat}</strong></p>
    </div>
    <div class="card insights-card">
      <h3 class="insights-kicker">TIME OF DAY</h3>
      ${buckets}
    </div>
    <div class="card insights-card">
      <h3 class="insights-kicker">TOP TRIGGERS</h3>
      ${triggers}
    </div>
    <div class="card insights-card">
      <h3 class="insights-kicker">AVG STRENGTH</h3>
      ${trend}
    </div>
    <div class="card insights-card">
      <h3 class="insights-kicker">SLIPS</h3>
      ${slips}
    </div>`;
}