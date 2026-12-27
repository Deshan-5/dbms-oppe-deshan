// Schemas & Personal Notes view

import { data, state, store } from '../state.js';
import { JOIN_CHAINS } from '../constants.js';
import { openQuestion, openPracticePreset, syncHash } from '../router.js';
import { esc, dbKey } from '../utils.js';

export function renderLearn(main) {
  main.className = '';
  const notes = Object.entries(store.progress).filter(([, v]) => v?.note?.trim());

  let body = '';
  if (state.learnTab === 'schemas') {
    body = `
      <div class="card-grid-2">
        ${['FLIS', 'LIS', 'University', 'E-Shop'].map(db => {
          const tables = data.parsedSchemas[db] || [];
          const img = data.schemaImages[dbKey(db)] || '';
          const count = data.questions.filter(q => q.database === db).length;
          return `
            <article class="info-card schema-card">
              <div class="row">
                <h3>${esc(db)}</h3>
                <button class="sm soft" data-db="${esc(db)}">Practice ${count} Qs →</button>
              </div>
              <p><strong>Join chain:</strong> <span class="mono" style="font-size:.78rem">${esc(JOIN_CHAINS[db] || '')}</span></p>
              ${img ? `<a href="${esc(img)}" target="_blank" rel="noopener" title="Open full schema image"><img src="${esc(img)}" alt="${esc(db)} schema diagram" loading="lazy"></a>` : ''}
              ${tables.length ? `
                <div class="col-chips" style="margin-top:.6rem">
                  ${tables.map(t => `<span class="col-chip" title="${esc(t.cols.join(', ') || 'See diagram above')}">${esc(t.name)}${t.cols.length ? ` <span class="muted">(${t.cols.length})</span>` : ''}</span>`).join('')}
                </div>` : ''}
            </article>`;
        }).join('')}
      </div>`;
  } else {
    body = notes.length
      ? `<div class="card-grid-2">${notes.map(([id, v]) => {
          const q = data.byId[id];
          if (!q) return '';
          return `
            <article class="info-card">
              <div class="row">
                <span class="pill ${q.difficulty}">${esc(q.difficulty)}</span>
                <button class="xs soft" data-go="${esc(id)}">Open →</button>
              </div>
              <h3 style="margin-top:.5rem;font-size:.9rem">${esc(q.prompt.slice(0, 95))}${q.prompt.length > 95 ? '…' : ''}</h3>
              <p style="margin-top:.5rem;color:var(--text)">${esc(v.note)}</p>
              <div class="small muted">${esc(q.topic)} · ${esc(q.database)}</div>
            </article>`;
        }).join('')}</div>`
      : `<div class="surface" style="padding:3rem 1.5rem;text-align:center">
          <h3 style="margin:0 0 .4rem">No personal notes yet</h3>
          <p class="muted" style="max-width:440px;margin:0 auto 1rem">While solving any question, jot down a one-line takeaway in "My takeaway" and it will automatically appear here as your own exam sheet.</p>
          <button class="primary" id="notes-start">Start practicing →</button>
        </div>`;
  }

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Schemas &amp; Notes</h1>
        <p>Explore four database schemas and review your notes.</p>
      </div>
      <div class="segmented" role="tablist">
        <button class="${state.learnTab === 'schemas' ? 'active' : ''}" data-ltab="schemas">Schemas</button>
        <button class="${state.learnTab === 'notes' ? 'active' : ''}" data-ltab="notes">My Notes${notes.length ? ` (${notes.length})` : ''}</button>
      </div>
    </div>
    ${body}
  `;

  main.querySelectorAll('[data-ltab]').forEach(b => {
    b.onclick = () => {
      state.learnTab = b.dataset.ltab;
      syncHash();
      renderLearn(main);
    };
  });
  main.querySelectorAll('[data-go]').forEach(b => {
    b.onclick = () => openQuestion(b.dataset.go, 'learn');
  });
  main.querySelectorAll('[data-db]').forEach(b => {
    b.onclick = () => openPracticePreset('SQL', 'all', 'all', b.dataset.db);
  });
  main.querySelector('#notes-start')?.addEventListener('click', () => openPracticePreset('SQL', 'easy'));
}
