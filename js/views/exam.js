// Mock Exam picker & paper generator

import { data, state } from '../state.js';
import { rerender } from '../router.js';
import { renderSolver } from './solver.js';

export function makeExam() {
  const pool = data.questions.filter(
    q => q.kind === 'SQL' && ['SQL result rows', 'aggregated rows', 'single scalar'].includes(q.outputType)
  );
  const used = new Set();

  const pick = (diff, count) => {
    const cands = pool.filter(q => q.difficulty === diff);
    for (let i = cands.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cands[i], cands[j]] = [cands[j], cands[i]];
    }
    const out = [];
    for (const q of cands) {
      const key = (q.sourcePrompt || q.prompt).toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (used.has(key)) continue;
      used.add(key);
      out.push(q.id);
      if (out.length === count) break;
    }
    return out;
  };

  state.exam = state.examMode === 'medium'
    ? pick('medium', 7)
    : state.examMode === 'hard'
      ? pick('hard', 7)
      : [...pick('easy', 3), ...pick('medium', 3), ...pick('hard', 1)];
  state.examIndex = 0;
  state.reveal = 0;
  state.checkResult = null;
  state.openTable = null;
  state.showDiagram = false;
  rerender();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function renderExam(main) {
  if (state.exam.length && data.byId[state.exam[state.examIndex]]) {
    renderSolver(main, data.byId[state.exam[state.examIndex]], true, { onNewExam: makeExam });
    return;
  }

  main.className = '';
  const modes = [
    ['mixed', 'Balanced Exam Mix', '3 easy · 3 medium · 1 hard'],
    ['medium', 'All Medium', '7 medium SQL questions'],
    ['hard', 'All Hard', '7 hard SQL questions'],
  ];

  main.innerHTML = `
    <div class="exam-picker">
      <div class="page-head">
        <div>
          <h1>Mock Exam</h1>
          <p>Build a 7-question SQL practice paper. Find Python questions in Practice.</p>
        </div>
      </div>
      <div class="card-grid-3" style="margin-bottom:1.1rem">
        ${modes.map(([id, title, sub]) => `
          <button class="mode-card ${state.examMode === id ? 'active' : ''}" data-em="${id}">
            <strong>${title}</strong>
            <span>${sub}</span>
          </button>`).join('')}
      </div>
      <div class="row">
        <button class="primary" id="gen-exam">Generate SQL paper →</button>
      </div>
    </div>
  `;

  main.querySelectorAll('[data-em]').forEach(b => {
    b.onclick = () => { state.examMode = b.dataset.em; renderExam(main); };
  });
  document.getElementById('gen-exam').onclick = makeExam;
}
