// Practice browse view with progress bar, Solved/Unsolved filters & quick check toggles

import { data, state, store, getProg, isSolved, toggleSolved, getStats, getFiltered } from '../state.js';
import { openQuestion } from '../router.js';
import { esc, toast } from '../utils.js';
import { renderHeader } from './layout.js';
import { renderSolver } from './solver.js';

function renderQuestionListHTML(items) {
  if (!items.length) {
    return `<div class="surface" style="padding:3rem;text-align:center"><p class="muted">No matching questions. Try resetting your filters.</p></div>`;
  }

  if (state.quickAnswers) {
    return `<div class="q-grid">${items.map(q => {
      const solved = isSolved(q.id);
      return `
        <details class="quick-answer-card">
          <summary>
            <div style="min-width:0;flex:1">
              <div class="q-row-title">${solved ? '✓ ' : ''}${esc(q.prompt.slice(0, 145))}${q.prompt.length > 145 ? '…' : ''}</div>
              <div class="q-row-meta"><span class="dot ${q.difficulty}"></span><span>${esc(q.topic)}</span><span>·</span><span>${esc(q.database)}</span><span>·</span><span class="mono">${esc(q.id)}</span></div>
            </div>
            <span class="small muted">Reveal ▾</span>
          </summary>
          <div class="quick-answer-body">
            <div class="code-box" style="margin:.6rem 0"><pre>${esc(q.answer)}</pre></div>
            <p class="small secondary" style="margin:.4rem 0">${esc(q.explanation)}</p>
            <div class="flex">
              <button class="sm soft" data-open="${esc(q.id)}">Open in solver →</button>
              <button class="sm solved-btn ${solved ? 'is-solved' : ''}" data-toggle="${esc(q.id)}">${solved ? '✓ Solved' : 'Mark solved'}</button>
            </div>
          </div>
        </details>`;
    }).join('')}</div>`;
  }

  return `<div class="q-grid">${items.map(q => {
    const c = getProg(q.id).conf;
    const solved = isSolved(q.id);
    const hasDraft = Boolean(store.drafts[q.id]?.trim());
    return `
      <div class="q-row ${solved ? 'is-solved' : ''}" data-row="${esc(q.id)}">
        <button class="q-check ${solved ? 'checked' : ''}" data-toggle="${esc(q.id)}" title="${solved ? 'Mark unsolved' : 'Mark solved'}" aria-label="${solved ? 'Mark unsolved' : 'Mark solved'}">
          ✓
        </button>
        <button class="q-row-main" data-open="${esc(q.id)}">
          <div class="q-row-title">${esc(q.prompt.slice(0, 150))}${q.prompt.length > 150 ? '…' : ''}</div>
          <div class="q-row-meta">
            <span class="dot ${q.difficulty}"></span>
            <span>${esc(q.topic)}</span>
            <span>·</span>
            <span>${esc(q.database)}</span>
            ${hasDraft ? '<span class="pill accent">Draft saved</span>' : ''}
            <span class="mono" style="margin-left:.15rem;opacity:.7">${esc(q.id)}</span>
          </div>
        </button>
        <div class="q-row-right">
          ${c === 'revisit' ? '<span class="pill medium">Revisit</span>' : c === 'gotit' ? '<span class="pill easy">Solved</span>' : c === 'easy' ? '<span class="pill accent">Easy</span>' : ''}
          <button class="xs ghost" data-open="${esc(q.id)}" aria-label="Open question">→</button>
        </div>
      </div>`;
  }).join('')}</div>`;
}

function wireListActions(container, onRefresh) {
  container.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => openQuestion(b.dataset.open, 'practice');
  });
  container.querySelectorAll('[data-toggle]').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      const next = toggleSolved(b.dataset.toggle);
      renderHeader();
      onRefresh();
      toast(next ? 'Marked as solved' : 'Marked as unsolved');
    };
  });
}

function updatePracticeListOnly(main) {
  const items = getFiltered();
  const stats = getStats();
  const activeSolved = state.kind === 'Python' ? stats.pySolved : stats.sqlSolved;
  const activeTotal = state.kind === 'Python' ? stats.pyTotal : stats.sqlTotal;
  const activePctExact = state.kind === 'Python' ? stats.pyPctExact : stats.sqlPctExact;
  const activePctLabel = state.kind === 'Python' ? stats.pyPctLabel : stats.sqlPctLabel;

  const sub = document.getElementById('practice-count-sub');
  if (sub) sub.textContent = `${items.length} ${state.kind} question${items.length === 1 ? '' : 's'} shown · click circle to toggle solved or open a question.`;

  const barText = document.getElementById('practice-prog-text');
  if (barText) barText.innerHTML = `<strong>${activeSolved} / ${activeTotal}</strong> ${state.kind} solved (${activePctLabel})`;
  const barFill = document.getElementById('practice-prog-fill');
  if (barFill) {
    barFill.style.width = `${activePctExact}%`;
    barFill.classList.toggle('has-fill', activeSolved > 0);
  }

  const resetBtn = document.getElementById('filter-reset');
  const hasFilters = state.topic !== 'all' || state.difficulty !== 'all' || state.database !== 'all' || state.source !== 'all' || state.chip !== 'all' || state.query;
  if (resetBtn) resetBtn.classList.toggle('hidden', !hasFilters);

  const listWrap = document.getElementById('practice-list-wrap');
  if (listWrap) {
    listWrap.innerHTML = renderQuestionListHTML(items);
    wireListActions(listWrap, () => updatePracticeListOnly(main));
  }
}

export function renderPractice(main) {
  if (state.practiceMode === 'solve' && data.byId[state.selected]) {
    renderSolver(main, data.byId[state.selected], false);
    return;
  }

  main.className = '';
  const items = getFiltered();
  const stats = getStats();
  const kindQs = data.questions.filter(q => q.kind === state.kind);
  const topics = ['all', ...new Set(kindQs.flatMap(q => q.topics || [q.topic]))].sort();
  const dbs = ['all', ...new Set(kindQs.map(q => q.database).filter(Boolean))].sort();
  const sources = ['all', ...new Set(kindQs.flatMap(q => (q.sourceRefs || []).map(r => r.source)))].sort();

  const activeSolved = state.kind === 'Python' ? stats.pySolved : stats.sqlSolved;
  const activeTotal = state.kind === 'Python' ? stats.pyTotal : stats.sqlTotal;
  const activePctExact = state.kind === 'Python' ? stats.pyPctExact : stats.sqlPctExact;
  const activePctLabel = state.kind === 'Python' ? stats.pyPctLabel : stats.sqlPctLabel;
  const hasFilters = state.topic !== 'all' || state.difficulty !== 'all' || state.database !== 'all' || state.source !== 'all' || state.chip !== 'all' || state.query;

  const chips = state.kind === 'Python'
    ? [
        ['all', `All Python (${stats.pyTotal})`],
        ['unsolved', 'Unsolved'],
        ['solved', '✓ Solved'],
        ['medium', `Medium (${kindQs.filter(q => q.difficulty === 'medium').length})`],
        ['hard', `Hard (${kindQs.filter(q => q.difficulty === 'hard').length})`],
        ['revisit', '★ Revisit'],
      ]
    : [
        ['all', 'All SQL'],
        ['unsolved', 'Unsolved'],
        ['solved', '✓ Solved'],
        ['easy', 'Easy warmup'],
        ['repeated', 'Repeated patterns'],
        ['joins', 'Joins'],
        ['subqueries', 'Subqueries'],
        ['revisit', '★ Revisit'],
      ];

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Practice</h1>
        <p id="practice-count-sub">${items.length} ${state.kind} question${items.length === 1 ? '' : 's'} shown · click circle to toggle solved or open a question.</p>
      </div>
      <div class="flex">
        <div class="segmented">
          <button class="${state.kind === 'SQL' ? 'active' : ''}" data-kind="SQL">SQL (${stats.sqlSolved}/${stats.sqlTotal})</button>
          <button class="${state.kind === 'Python' ? 'active' : ''}" data-kind="Python">Python (${stats.pySolved}/${stats.pyTotal})</button>
        </div>
        <button class="sm ${state.quickAnswers ? 'active' : ''}" id="qa-toggle">${state.quickAnswers ? 'List view' : 'Quick answers'}</button>
      </div>
    </div>

    <div class="practice-progress-bar">
      <span class="small" id="practice-prog-text"><strong>${activeSolved} / ${activeTotal}</strong> ${state.kind} solved (${activePctLabel})</span>
      <div class="progress-track slim" role="progressbar" aria-label="${state.kind} solved" aria-valuenow="${activeSolved}" aria-valuemin="0" aria-valuemax="${activeTotal}">
        <span id="practice-prog-fill" class="${activeSolved ? 'has-fill' : ''}" style="width:${activePctExact}%"></span>
      </div>
    </div>

    <div class="practice-toolbar">
      <div class="toolbar-row">
        <input id="p-search" class="search-input" value="${esc(state.query)}" placeholder="Search wording, topic, table, or ID…" aria-label="Search questions">
        <div class="chips">
          ${chips.map(([id, label]) => `<button class="chip ${state.chip === id ? 'active' : ''}" data-chip="${id}">${label}</button>`).join('')}
        </div>
        <button class="ghost sm ${hasFilters ? '' : 'hidden'}" id="filter-reset">Reset</button>
      </div>
      <div class="extra-filters">
        <div class="field"><label for="f-topic">Topic</label><select id="f-topic">${topics.map(x => `<option value="${esc(x)}" ${x === state.topic ? 'selected' : ''}>${esc(x === 'all' ? 'All topics' : x)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-diff">Difficulty</label><select id="f-diff">${['all', 'easy', 'medium', 'hard'].map(x => `<option value="${x}" ${x === state.difficulty ? 'selected' : ''}>${x === 'all' ? 'All levels' : x}</option>`).join('')}</select></div>
        <div class="field"><label for="f-db">Database</label><select id="f-db">${dbs.map(x => `<option value="${esc(x)}" ${x === state.database ? 'selected' : ''}>${esc(x === 'all' ? 'All databases' : x)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-src">Source</label><select id="f-src">${sources.map(x => `<option value="${esc(x)}" ${x === state.source ? 'selected' : ''}>${esc(x === 'all' ? 'All sources' : x)}</option>`).join('')}</select></div>
      </div>
    </div>

    <div id="practice-list-wrap">${renderQuestionListHTML(items)}</div>
  `;

  // Wire events — keep search input mounted so typing never loses focus
  document.getElementById('p-search').oninput = e => {
    state.query = e.target.value;
    updatePracticeListOnly(main);
  };
  main.querySelectorAll('[data-kind]').forEach(b => {
    b.onclick = () => {
      state.kind = b.dataset.kind;
      state.topic = 'all';
      state.chip = 'all';
      state.database = 'all';
      state.source = 'all';
      renderPractice(main);
    };
  });
  main.querySelectorAll('[data-chip]').forEach(b => {
    b.onclick = () => {
      state.chip = b.dataset.chip;
      renderPractice(main);
    };
  });
  document.getElementById('qa-toggle').onclick = () => {
    state.quickAnswers = !state.quickAnswers;
    renderPractice(main);
  };
  document.getElementById('filter-reset').onclick = () => {
    state.chip = 'all';
    state.topic = 'all';
    state.difficulty = 'all';
    state.database = 'all';
    state.source = 'all';
    state.query = '';
    renderPractice(main);
  };

  const bindSel = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.onchange = e => { state[key] = e.target.value; updatePracticeListOnly(main); };
  };
  bindSel('f-topic', 'topic');
  bindSel('f-diff', 'difficulty');
  bindSel('f-db', 'database');
  bindSel('f-src', 'source');

  wireListActions(document.getElementById('practice-list-wrap'), () => updatePracticeListOnly(main));
}
