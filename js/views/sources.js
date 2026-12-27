// Sources & verification limits view

import { data } from '../state.js';
import { setView, openQuestion } from '../router.js';
import { esc } from '../utils.js';

export function renderSources(main) {
  main.className = '';
  const groups = {};
  for (const q of data.questions) {
    for (const r of q.sourceRefs || []) {
      (groups[r.source] ??= []).push({ q, r });
    }
  }
  const counts = data.meta.counts || {};

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Sources &amp; notes</h1>
        <p>${counts.portal} portal · ${counts.week2_pdf} Week 2 PDF · ${counts.week3_pdf} Week 3 PDF · ${counts.solved_pdf} solved-set PDF · ${counts.unique_prompt_groups} distinct prompt groups.</p>
      </div>
      <button class="sm" id="src-home">← Back home</button>
    </div>
    <div class="info-card" style="margin-bottom:1rem">
      <h3>Verification limits</h3>
      <ul style="margin:.4rem 0 0;padding-left:1.3rem;font-size:.86rem;color:var(--text-secondary)">
        ${(data.meta.limitations || []).map(x => `<li style="margin:.25rem 0">${esc(x)}</li>`).join('')}
      </ul>
    </div>
    ${Object.entries(groups).sort().map(([name, rows]) => `
      <details class="surface src-group">
        <summary>${esc(name)} <span class="muted small">· ${rows.length} questions</span></summary>
        <div class="src-links">
          ${rows.map(({ q, r }) => `<button class="xs soft" data-go="${esc(q.id)}">Q${esc(r.number)} · ${esc(q.id)}</button>`).join('')}
        </div>
      </details>`).join('')}
  `;

  document.getElementById('src-home').onclick = () => setView('home');
  main.querySelectorAll('[data-go]').forEach(b => {
    b.onclick = () => openQuestion(b.dataset.go, 'sources');
  });
}
