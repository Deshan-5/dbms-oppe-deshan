// How to Solve (topic recipes) view

import { data, getStats } from '../state.js';
import { openQuestion, openPracticePreset } from '../router.js';
import { esc } from '../utils.js';

export function renderTopics(main) {
  main.className = '';
  const stats = getStats();

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>How to solve each topic</h1>
        <p>Short recognition cues, step-by-step solving recipes, and common mistakes for all ${data.guides.length} SQL &amp; Python topics.</p>
      </div>
      <div class="flex">
        <button class="sm soft" id="t-go-sql">Practice SQL (${stats.sqlTotal}) →</button>
        <button class="sm soft" id="t-go-py">Practice Python (${stats.pyTotal}) →</button>
      </div>
    </div>

    <h3 style="margin:0 0 .65rem;font-size:1rem">Which subquery is this?</h3>
    <div class="card-grid-3" style="margin-bottom:1.5rem">
      <div class="info-card">
        <h3>Overall scalar</h3>
        <p>Inner query returns one value for the whole table (overall average, latest date). Independent of the outer row.</p>
        <div class="flex" style="margin-top:.6rem">
          <button class="xs soft" data-go="S91-Q63">S91-Q63 →</button>
          <button class="xs soft" data-go="S91-Q61">S91-Q61 →</button>
        </div>
      </div>
      <div class="info-card">
        <h3>Correlated: own group</h3>
        <p>Inner query references the outer row (e.g. <code>p.category_id</code>), giving each row its own group benchmark.</p>
        <div class="flex" style="margin-top:.6rem">
          <button class="xs soft" data-go="S91-Q64">S91-Q64 →</button>
          <button class="xs soft" data-go="S91-Q65">S91-Q65 →</button>
        </div>
      </div>
      <div class="info-card">
        <h3>Correlated: none / all</h3>
        <p><code>NOT EXISTS</code> looks for any counterexample tied to the outer row. If none exist, the row qualifies.</p>
        <div class="flex" style="margin-top:.6rem">
          <button class="xs soft" data-go="S91-Q67">S91-Q67 →</button>
          <button class="xs soft" data-go="P9-Q4">P9-Q4 →</button>
        </div>
      </div>
    </div>

    <h3 style="margin:0 0 .65rem;font-size:1rem">All ${data.guides.length} topic recipes</h3>
    <div class="card-grid-2">
      ${data.guides.map(g => `
        <article class="info-card">
          <div class="row"><h3>${esc(g.topic)}</h3><span class="pill">${g.questionIds.length} Qs</span></div>
          <p><strong>Spot it:</strong> ${esc(g.recognize)}</p>
          ${g.solveSteps?.length
            ? `<ol>${g.solveSteps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`
            : `<p><strong>Pattern:</strong> ${esc(g.pattern)}</p>`}
          <p class="small"><strong>Watch out:</strong> ${esc(g.mistakesAndEdges)}</p>
          <button class="sm soft" style="margin-top:.45rem" data-topic="${esc(g.topic)}">Practice ${g.questionIds.length} questions →</button>
        </article>`).join('')}
    </div>
  `;

  document.getElementById('t-go-sql').onclick = () => openPracticePreset('SQL', 'all');
  document.getElementById('t-go-py').onclick = () => openPracticePreset('Python', 'all');
  main.querySelectorAll('[data-go]').forEach(b => {
    b.onclick = () => openQuestion(b.dataset.go, 'topics');
  });
  main.querySelectorAll('[data-topic]').forEach(b => {
    b.onclick = () => openPracticePreset(
      b.dataset.topic === 'Python with psycopg2' ? 'Python' : 'SQL',
      'all',
      b.dataset.topic
    );
  });
}
