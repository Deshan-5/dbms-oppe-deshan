// Application bootstrap

import { initData, loadStore, store, state } from './state.js';
import { registerRenderer, applyHash, syncHash } from './router.js';
import { renderHeader, renderFooter, wireImportInput } from './views/layout.js';
import { renderHome } from './views/home.js';
import { renderTopics } from './views/topics.js';
import { renderLearn } from './views/learn.js';
import { renderPractice } from './views/practice.js';
import { renderExam } from './views/exam.js';
import { renderSources } from './views/sources.js';
import { renderSolverInPlace } from './views/solver.js';

function render() {
  renderHeader();
  renderFooter();
  const main = document.getElementById('main');
  if (state.view === 'home') renderHome(main);
  else if (state.view === 'topics') renderTopics(main);
  else if (state.view === 'learn') renderLearn(main);
  else if (state.view === 'practice') renderPractice(main);
  else if (state.view === 'exam') renderExam(main);
  else renderSources(main);
}

function showBootError(err) {
  const main = document.getElementById('main');
  const isFileProtocol = window.location.protocol === 'file:';
  main.innerHTML = `
    <div class="boot-state">
      <h1>Unable to load question bank</h1>
      ${isFileProtocol
        ? `<p>This app uses ES modules and <code>fetch('./data/bank.json')</code>, which browsers block on <code>file://</code> URLs.</p>
           <p>Start a local server in this folder and open <code>http://localhost:8000</code> (this also ensures your browser saves solved progress reliably!):</p>
           <pre>python3 -m http.server 8000</pre>`
        : `<p>Could not fetch <code>./data/bank.json</code> (${err?.message || 'unknown error'}).</p>
           <p>Make sure you are running a static server from the project root and reload the page.</p>`}
    </div>`;
}

function wireShortcuts() {
  document.addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const solving = (state.view === 'practice' && state.practiceMode === 'solve') || (state.view === 'exam' && state.exam.length);
    if (!solving) return;
    if (e.key === 'h' || e.key === 'H') { state.reveal = Math.min(2, state.reveal + 1); renderSolverInPlace(); }
    if (e.key === 's' || e.key === 'S') { state.showDiagram = !state.showDiagram; renderSolverInPlace(); }
    if (e.key === 'm' || e.key === 'M') document.getElementById('s-toggle-solved')?.click();
    if (e.key === 'ArrowRight' || e.key === 'j') document.getElementById('s-next')?.click();
    if (e.key === 'ArrowLeft' || e.key === 'k') document.getElementById('s-prev')?.click();
  });
}

async function boot() {
  loadStore();
  document.documentElement.setAttribute('data-theme', store.theme);
  state.pgDim = store.theme === 'dark';
  wireImportInput();
  registerRenderer(render);

  try {
    const res = await fetch('./data/bank.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bank = await res.json();
    initData(bank);
  } catch (err) {
    showBootError(err);
    return;
  }

  applyHash();
  syncHash({ replace: true });
  window.addEventListener('hashchange', () => {
    if (applyHash()) render();
  });

  wireShortcuts();
  render();
}

boot();
