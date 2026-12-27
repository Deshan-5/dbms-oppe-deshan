// Home hub view with always-visible progress tracker & backup controls

import { data, store, getStats, downloadBackup, resetProgress } from '../state.js';
import { setView, openQuestion, openPracticePreset, openLearnTab, rerender } from '../router.js';
import { toast } from '../utils.js';
import { triggerImportFile } from './layout.js';

export function renderHome(main) {
  main.className = 'home-main';
  const stats = getStats();
  const resumeQ = store.lastId ? data.byId[store.lastId] : null;

  main.innerHTML = `
    <div class="home-hero">
      <div class="home-eyebrow">IITM BS · DBMS practice</div>
      <h1>Prepare for <span style="white-space:nowrap">DBMS OPPE</span></h1>
      <p>Study the topics, practice SQL and Python, and track every question you solve.</p>
      ${resumeQ ? `
        <div class="home-resume">
          <span class="secondary">Last opened: <strong class="mono">${resumeQ.id}</strong></span>
          <button class="primary sm" id="home-resume-btn">Continue →</button>
        </div>` : ''}
    </div>

    <section class="progress-card" aria-label="Study progress">
      <div class="progress-card-top">
        <div class="progress-headline">
          <span class="progress-big">${stats.solved} / ${stats.total}</span>
          <span class="secondary">questions solved (${stats.pctLabel})</span>
        </div>
        ${stats.solvedToday ? `<span class="pill easy">✓ ${stats.solvedToday} solved today</span>` : `<span class="pill">${stats.total - stats.solved} remaining</span>`}
      </div>
      <div class="progress-track" role="progressbar" aria-label="Questions solved" aria-valuenow="${stats.solved}" aria-valuemin="0" aria-valuemax="${stats.total}">
        <span class="${stats.solved ? 'has-fill' : ''}" style="width:${stats.pctExact}%"></span>
      </div>
      <div class="progress-stats">
        <div class="stat-tile">
          <strong>${stats.sqlSolved} / ${stats.sqlTotal}</strong>
          <span>SQL solved (${stats.sqlPctLabel})</span>
          <div class="progress-track slim" style="margin-top:.35rem">
            <span class="${stats.sqlSolved ? 'has-fill' : ''}" style="width:${stats.sqlPctExact}%"></span>
          </div>
        </div>
        <div class="stat-tile">
          <strong>${stats.pySolved} / ${stats.pyTotal}</strong>
          <span>Python solved (${stats.pyPctLabel})</span>
          <div class="progress-track slim" style="margin-top:.35rem">
            <span class="${stats.pySolved ? 'has-fill' : ''}" style="width:${stats.pyPctExact}%"></span>
          </div>
        </div>
        <div class="stat-tile">
          <strong>${stats.revisit}</strong>
          <span>Marked revisit</span>
        </div>
        <div class="stat-tile">
          <strong>${stats.drafts}</strong>
          <span>Saved drafts</span>
        </div>
      </div>
      <div class="backup-row">
        <span class="small muted">Saved automatically in this browser. Export a backup to move across devices or browsers.</span>
        <div class="flex">
          <button class="xs" id="home-export">Export JSON</button>
          <button class="xs" id="home-import">Import JSON</button>
          ${(stats.solved || stats.revisit || stats.notes || stats.drafts)
            ? `<button class="xs danger-ghost" id="home-reset">Reset</button>`
            : ''}
        </div>
      </div>
    </section>

    <div class="hub-grid">
      <button class="hub-card" id="hub-topics">
        <div class="hub-icon">◈</div>
        <div class="hub-card-top"><h2>How to Solve</h2><span class="pill">Start here</span></div>
        <p>Topic guides, worked patterns, and common mistakes.</p>
        <div class="hub-meta">${data.guides.length} topic summaries · linked to questions</div>
      </button>

      <button class="hub-card" id="hub-practice">
        <div class="hub-icon">⌘</div>
        <div class="hub-card-top"><h2>Practice</h2><span class="pill accent">${stats.total} Qs</span></div>
        <p>Find questions by topic, difficulty, database, or solved status. Work in the course editor or scratchpad.</p>
        <div class="hub-meta">${stats.sqlTotal} SQL · ${stats.pyTotal} Python</div>
      </button>

      <button class="hub-card" id="hub-exam">
        <div class="hub-icon">◷</div>
        <div class="hub-card-top"><h2>Mock Exam</h2><span class="pill">7 Qs</span></div>
        <p>Build a 7-question SQL practice paper by difficulty.</p>
        <div class="hub-meta">Choose balanced, medium, or hard</div>
      </button>

      <button class="hub-card" id="hub-cheat">
        <div class="hub-icon">≡</div>
        <div class="hub-card-top"><h2>Schemas &amp; Notes</h2><span class="pill">Reference</span></div>
        <p>Four schema diagrams, join paths, and your notes.</p>
        <div class="hub-meta">${stats.notes ? `${stats.notes} personal note${stats.notes > 1 ? 's' : ''}` : 'Save notes as you solve'}</div>
      </button>
    </div>

    <div class="home-quick">
      <button class="chip" id="q-unsolved">Unsolved SQL (${stats.sqlTotal - stats.sqlSolved})</button>
      <button class="chip" id="q-py">Python (${stats.pyTotal})</button>
      <button class="chip" id="q-easy">Easy warmups</button>
      <button class="chip" id="q-schemas">4 DB schemas</button>
      <button class="chip" id="q-revisit">★ Revisit (${stats.revisit})</button>
    </div>

    <div class="start-strip">
      <div class="start-strip-head">Suggested study path</div>
      <div class="start-steps">
        <button class="start-step" id="step-1">
          <span class="step-num">1</span>
          <span><strong>Skim the 4 schemas</strong><small>FLIS, LIS, University, E-Shop</small></span>
        </button>
        <button class="start-step" id="step-2">
          <span class="step-num">2</span>
          <span><strong>Review topic guides</strong><small>Recognize common question types</small></span>
        </button>
        <button class="start-step" id="step-3">
          <span class="step-num">3</span>
          <span><strong>Practice and take a mock exam</strong><small>Use hints when you need them</small></span>
        </button>
      </div>
    </div>
  `;

  if (resumeQ) {
    document.getElementById('home-resume-btn').onclick = () => openQuestion(resumeQ.id, 'home');
  }
  document.getElementById('home-export').onclick = () => {
    downloadBackup();
    toast('Downloaded progress backup');
  };
  document.getElementById('home-import').onclick = triggerImportFile;
  document.getElementById('home-reset')?.addEventListener('click', () => {
    if (window.confirm('Clear all solved marks, notes, and saved drafts in this browser?')) {
      resetProgress();
      rerender();
      toast('Progress cleared');
    }
  });

  document.getElementById('hub-topics').onclick = () => setView('topics');
  document.getElementById('hub-practice').onclick = () => openPracticePreset('SQL', 'all');
  document.getElementById('hub-exam').onclick = () => setView('exam');
  document.getElementById('hub-cheat').onclick = () => openLearnTab('schemas');

  document.getElementById('q-unsolved').onclick = () => openPracticePreset('SQL', 'unsolved');
  document.getElementById('q-py').onclick = () => openPracticePreset('Python', 'all');
  document.getElementById('q-easy').onclick = () => openPracticePreset('SQL', 'easy');
  document.getElementById('q-schemas').onclick = () => openLearnTab('schemas');
  document.getElementById('q-revisit').onclick = () => openPracticePreset('SQL', stats.revisit ? 'revisit' : 'repeated');

  document.getElementById('step-1').onclick = () => openLearnTab('schemas');
  document.getElementById('step-2').onclick = () => setView('topics');
  document.getElementById('step-3').onclick = () => openPracticePreset('SQL', 'easy');
}
