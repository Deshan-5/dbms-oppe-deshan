// Split-screen solver (shared by Practice & Mock Exam)

import {
  data, state, store,
  getProg, isSolved, setConfidence, toggleSolved, saveNote, saveDraft,
  getStats, getFiltered, findSimilar,
} from '../state.js';
import { PYTHON_TEMPLATE, SQL_CHIPS, PY_CHIPS, PLAYGROUND_URLS } from '../constants.js';
import { checkAttempt } from '../checker.js';
import { openQuestion, syncHash, rerender } from '../router.js';
import { esc, dbKey, inlineMD, copyText, toast } from '../utils.js';
import { renderHeader } from './layout.js';

function getCurrentQuestion() {
  const id = state.view === 'exam' ? state.exam[state.examIndex] : state.selected;
  return id ? data.byId[id] : null;
}

function syncLineNumbers() {
  const ta = document.getElementById('code-editor');
  const ln = document.getElementById('editor-lines');
  if (!ta || !ln) return;
  const count = Math.max(1, ta.value.split('\n').length);
  ln.innerHTML = Array.from({ length: count }, (_, i) => i + 1).join('<br>');
  ln.scrollTop = ta.scrollTop;
}

function insertIntoEditor(text) {
  if (state.editorTab === 'official' && state.selected !== 'W3-Q40') {
    copyText(
      text === 'Template' ? PYTHON_TEMPLATE : text,
      `Copied "${text === 'Template' ? 'Python template' : text}" — paste in editor`
    );
    return;
  }
  const ta = document.getElementById('code-editor');
  if (!ta) return;
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? ta.value.length;
  const val = text === 'Template' ? PYTHON_TEMPLATE : text;
  if (text === 'Template' && ta.value.trim()) {
    ta.value = val + '\n' + ta.value;
  } else {
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const spacer = text !== 'Template' && before && !/[\s.(,]$/.test(before) && !text.startsWith('(') ? ' ' : '';
    ta.value = before + spacer + val + after;
    const pos = before.length + spacer.length + val.length;
    ta.setSelectionRange(pos, pos);
  }
  const q = getCurrentQuestion();
  if (q) saveDraft(q.id, ta.value);
  syncLineNumbers();
  ta.focus();
}

function renderFeedbackHTML(q) {
  const res = state.checkResult;
  const refShown = state.reveal >= 3;
  const expShown = state.reveal >= 4;
  const draft = (store.drafts[q.id] || '').trim();
  if (!res && !refShown && !expShown) return '';

  let html = '';
  if (res) {
    html += `<div class="check-box">
      <div class="check-head">
        <strong style="font-size:.86rem;color:var(--${res.tone === 'ok' ? 'ok' : 'warn'})">${res.tone === 'ok' ? '✓ ' : '• '}${esc(res.label)}</strong>
        ${res.checks.length ? `<span class="pill ${res.tone === 'ok' ? 'easy' : 'medium'}">${res.score}% checklist</span>` : ''}
      </div>
      ${res.checks.length ? `<div class="check-list">${res.checks.map(c => `<span class="chk ${c.ok ? 'ok' : 'miss'}">${c.ok ? '✓' : '○'} ${esc(c.name)}</span>`).join('')}</div>` : ''}
      ${res.tips.length ? `<ul style="margin:.45rem 0 0;padding-left:1.2rem;font-size:.82rem;color:var(--text-secondary)">${res.tips.map(t => `<li style="margin:.2rem 0">${inlineMD(t)}</li>`).join('')}</ul>` : ''}
      ${res.score >= 85 && !isSolved(q.id) ? `<div class="small" style="margin-top:.5rem;color:var(--ok)">Looking good! Once verified, click <strong>Mark solved</strong> above to save it to your count.</div>` : ''}
      <div class="small muted" style="margin-top:.45rem">Checks structure only; run your query in the Online Editor to verify results.</div>
    </div>`;
  }

  if (refShown) {
    html += `<div class="check-box">
      ${draft
        ? `<div class="compare-grid">
            <div class="code-card">
              <div class="code-card-head"><span>Your attempt</span></div>
              <pre>${esc(draft)}</pre>
            </div>
            <div class="code-card">
              <div class="code-card-head"><span>Reference answer</span><button class="xs ghost" id="copy-ref-btn">Copy</button></div>
              <pre>${esc(q.answer)}</pre>
            </div>
          </div>`
        : `<div class="code-card">
            <div class="code-card-head"><span>Reference answer</span><button class="xs ghost" id="copy-ref-btn">Copy</button></div>
            <pre>${esc(q.answer)}</pre>
          </div>`}
      <div class="small muted" style="margin-top:.45rem">${esc(q.verificationStatus || '')}${q.verification ? ` · ${esc(q.verification)}` : ''}</div>
    </div>`;
  }

  if (expShown) {
    html += `<div class="check-box">
      <div class="callout info" style="margin-top:0">
        <strong>Why it works</strong>
        <div>${esc(q.explanation)}</div>
        ${q.reasoningSteps?.length ? `<ol style="margin:.55rem 0 0;padding-left:1.25rem">${q.reasoningSteps.map(s => `<li style="margin:.2rem 0">${esc(s)}</li>`).join('')}</ol>` : ''}
        ${q.edgeCases ? `<p style="margin:.55rem 0 0"><strong>Edge cases:</strong> ${esc(q.edgeCases)}</p>` : ''}
      </div>
      ${q.checkThis ? `<div class="callout warn"><strong>Check this</strong><div>${esc(q.checkThis)}</div></div>` : ''}
    </div>`;
  }
  return html;
}

function renderSolverFeedback() {
  const box = document.getElementById('solver-feedback');
  const q = getCurrentQuestion();
  if (!box || !q) return;
  box.innerHTML = renderFeedbackHTML(q);
  box.querySelector('#copy-ref-btn')?.addEventListener('click', () => copyText(q.answer, 'Reference answer copied'));
}

function runCheck() {
  const q = getCurrentQuestion();
  if (!q) return;
  const ta = document.getElementById('code-editor');
  const draft = ta ? ta.value : (store.drafts[q.id] || '');
  saveDraft(q.id, draft);
  state.checkResult = checkAttempt(q, draft);
  renderSolverFeedback();
}

export function renderSolverInPlace() {
  const main = document.getElementById('main');
  const q = getCurrentQuestion();
  if (!q || !main) return;
  const leftScroll = main.querySelector('.solver-left')?.scrollTop ?? 0;
  const editor = main.querySelector('#code-editor');
  const editorState = editor && {
    start: editor.selectionStart,
    end: editor.selectionEnd,
    scroll: editor.scrollTop,
    focused: document.activeElement === editor,
  };
  renderSolver(main, q, state.view === 'exam');
  const nextLeft = main.querySelector('.solver-left');
  if (nextLeft) nextLeft.scrollTop = leftScroll;
  const nextEditor = main.querySelector('#code-editor');
  if (editorState && nextEditor) {
    nextEditor.setSelectionRange(editorState.start, editorState.end);
    nextEditor.scrollTop = editorState.scroll;
    if (editorState.focused) nextEditor.focus({ preventScroll: true });
  }
}

export function handleConfidenceUpdate(id, conf) {
  const nextConf = setConfidence(id, conf);
  renderHeader();
  if (state.view === 'exam') rerender();
  else if (state.practiceMode === 'solve') renderSolverInPlace();
  else rerender();
  toast(
    nextConf === 'revisit' ? 'Added to your Revisit list'
      : nextConf === 'gotit' ? 'Marked as solved'
      : nextConf === 'easy' ? 'Marked Easy (solved)'
      : 'Cleared status'
  );
}

let cachedOnNewExam = null;

export function renderSolver(main, q, isExam, { onNewExam } = {}) {
  if (onNewExam) cachedOnNewExam = onNewExam;
  const newExamHandler = onNewExam || cachedOnNewExam;
  main.className = 'solver-main';
  const list = isExam ? state.exam.map(id => data.byId[id]) : getFiltered();
  const idx = list.findIndex(x => x?.id === q.id);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;

  const tables = data.parsedSchemas[q.database] || [];
  const activeTableObj = tables.find(t => t.name === state.openTable) || null;
  const img = data.schemaImages[dbKey(q.database)] || '';
  const prog = getProg(q.id);
  const solved = isSolved(q.id);
  const draft = store.drafts[q.id] ?? '';
  const chips = q.kind === 'Python' ? PY_CHIPS : SQL_CHIPS;
  const similar = isExam ? [] : findSimilar(q);
  const lineCount = Math.max(1, draft.split('\n').length);

  const stats = getStats();
  const examSolved = isExam ? state.exam.filter(id => isSolved(id)).length : 0;

  const pgUrl = q.kind === 'Python' ? PLAYGROUND_URLS.Python : PLAYGROUND_URLS.SQL;
  const isOfficial = state.editorTab === 'official' && q.id !== 'W3-Q40';

  const solverHTML = `
    <div class="solver-topbar">
      <div class="flex">
        <button class="sm ghost" id="s-back">${isExam ? '← Exam setup' : '← All questions'}</button>
        ${isExam
          ? `<div class="exam-pills">${state.exam.map((id, i) => `
              <button class="exam-pill d-${data.byId[id].difficulty} ${isSolved(id) ? 'is-solved' : ''} ${i === state.examIndex ? 'current' : ''}" data-exi="${i}" title="${isSolved(id) ? 'Solved' : 'Unsolved'}">
                ${isSolved(id) && i !== state.examIndex ? '✓' : i + 1}
              </button>`).join('')}
            </div>
            <span class="small muted">${examSolved}/${state.exam.length} solved</span>`
          : `<span class="small muted">${idx >= 0 ? `Question ${idx + 1} of ${list.length}` : q.id} · ${stats.solved}/${stats.total} solved</span>`
        }
      </div>
      <div class="flex">
        <button class="sm solved-btn ${solved ? 'is-solved' : ''}" id="s-toggle-solved" title="Shortcut: M">
          ${solved ? '✓ Solved' : 'Mark solved'}
        </button>
        ${isExam ? `<button class="sm" id="ex-new">New paper</button>` : ''}
        <button class="sm" id="s-prev" ${!prev ? 'disabled' : ''}>← Prev</button>
        <button class="sm" id="s-next" ${!next ? 'disabled' : ''}>Next →</button>
      </div>
    </div>

    <div class="solver-grid">
      <section class="solver-pane solver-left">
        <div class="pane-section">
          <div class="row">
            <div class="flex">
              <span class="pill ${q.difficulty}">${esc(q.difficulty)}</span>
              <span class="pill">${esc(q.database)}</span>
              <span class="pill">${esc(q.topic)}</span>
            </div>
            <span class="small muted mono">${esc(q.id)}</span>
          </div>
          <div class="prompt-text">${esc(q.prompt)}</div>
        </div>

        <div class="pane-section schema-bar">
          <div class="row">
            <span class="small" style="font-weight:650;color:var(--text-secondary)">${esc(q.database)} schema <span class="muted" style="font-weight:400">· ${isOfficial ? 'click column to copy' : 'click column to insert'}</span></span>
            ${img ? `<button class="xs ghost" id="s-diag-btn">${state.showDiagram ? 'Hide diagram' : 'View diagram'}</button>` : ''}
          </div>
          ${tables.length
            ? `<div class="schema-tables">${tables.map(t => `<button class="table-chip ${state.openTable === t.name ? 'open' : ''}" data-tbl="${esc(t.name)}">${esc(t.name)}</button>`).join('')}</div>`
            : `<div class="small muted" style="margin-top:.35rem">${esc(q.schema)}</div>`}
          ${activeTableObj ? `
            <div class="schema-cols-box">
              <div class="schema-cols-head">
                <span class="mono"><strong>${esc(activeTableObj.name)}</strong></span>
                <button class="xs soft" data-ins="${esc(activeTableObj.name)}">${isOfficial ? 'Copy table' : '+ Insert table'}</button>
              </div>
              ${activeTableObj.cols.length
                ? `<div class="col-chips">${activeTableObj.cols.map(c => `<button class="col-chip ${/_id$|^id$|^roll_no$|^isbn_no$|^accession_no$|^member_no$|^match_num$/.test(c) ? 'pk' : ''}" data-ins="${esc(c)}" title="${isOfficial ? 'Copy' : 'Insert'} ${esc(c)}">${esc(c)}</button>`).join('')}</div>`
                : `<div class="small muted">Column details are shown in the diagram button above.</div>`}
            </div>` : ''}
          ${state.showDiagram && img ? `<div class="schema-drawer"><a href="${esc(img)}" target="_blank" rel="noopener"><img src="${esc(img)}" alt="${esc(q.database)} schema diagram"></a></div>` : ''}
        </div>

        <div class="pane-section">
          <div class="flex">
            <button class="sm ${state.reveal >= 1 ? 'active' : ''}" id="h1-btn">Hint 1</button>
            <button class="sm ${state.reveal >= 2 ? 'active' : ''}" id="h2-btn">Hint 2</button>
            <button class="sm ${state.reveal >= 3 ? 'active' : ''}" id="ans-btn">${state.reveal >= 3 ? 'Hide' : 'Show'} answer</button>
            <button class="sm ${state.reveal >= 4 ? 'active' : ''}" id="exp-btn">Why it works</button>
          </div>
          ${state.reveal >= 1 && q.hints?.[0] ? `<div class="callout hint"><strong>Hint 1</strong>${esc(q.hints[0])}</div>` : ''}
          ${state.reveal >= 2 && q.hints?.[1] ? `<div class="callout hint"><strong>Hint 2</strong>${esc(q.hints[1])}</div>` : ''}
          ${isOfficial ? `<div id="solver-feedback">${renderFeedbackHTML(q)}</div>` : ''}
          ${q.sourceOutputAndNotes ? `<details style="margin-top:.7rem"><summary class="small" style="cursor:pointer;color:var(--accent-text);font-weight:600">PDF supplied output &amp; notes</summary><pre style="margin-top:.35rem;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;font-size:12px">${esc(q.sourceOutputAndNotes)}</pre></details>` : ''}
          ${q.sourceRefs?.length ? `<div class="small muted" style="margin-top:.75rem">${q.sourceRefs.map(r => `${esc(r.source)} · Q${esc(r.number)}${r.url ? ` · <a href="${esc(r.url)}" target="_blank" rel="noopener">Original ↗</a>` : ''}`).join(' &nbsp;|&nbsp; ')}</div>` : ''}
        </div>

        <div class="pane-section">
          <div class="confidence-bar">
            <span class="small" style="font-weight:600;color:var(--text-secondary)">How did it feel?</span>
            <div class="flex">
              <button class="xs conf-btn ${prog.conf === 'revisit' ? 'active' : ''}" data-c="revisit">Revisit</button>
              <button class="xs conf-btn ${prog.conf === 'gotit' ? 'active' : ''}" data-c="gotit">Got it</button>
              <button class="xs conf-btn ${prog.conf === 'easy' ? 'active' : ''}" data-c="easy">Easy</button>
            </div>
          </div>
          <input class="note-input" id="my-note" value="${esc(prog.note || '')}" placeholder="My takeaway (e.g. Use HAVING for COUNT filter) — saved to My Notes">
          ${similar.length ? `<div class="small muted" style="margin-top:.75rem">Practice similar:</div><div class="similar-row">${similar.map(s => `<button class="xs soft" data-sim="${esc(s.id)}">${esc(s.database)} · ${esc(s.difficulty)} · ${esc(s.prompt.slice(0, 32))}…</button>`).join('')}</div>` : ''}
        </div>
      </section>

      <section class="solver-pane solver-right">
        <div class="editor-head">
          <div class="segmented">
            ${q.id !== 'W3-Q40' ? `<button class="${isOfficial ? 'active' : ''}" id="tab-official">Online Editor</button>` : ''}
            <button class="${!isOfficial ? 'active' : ''}" id="tab-scratchpad">Scratchpad &amp; Check</button>
          </div>
          <div class="flex">
            ${isOfficial
              ? `<span class="pill accent">Dataset: ${esc(q.database)}</span>
                 <button class="xs ghost" id="pg-dim-inline">${state.pgDim ? 'Light editor' : 'Dim editor'}</button>
                 <a href="${pgUrl}" target="_blank" rel="noopener noreferrer" class="small">Full tab ↗</a>`
              : `<button class="xs ghost" id="ed-copy">Copy</button>
                 <button class="xs ghost" id="ed-clear">Clear</button>`}
          </div>
        </div>

        ${q.id === 'W3-Q40' ? `<div class="official-note">Toy has no matching portal dataset. Use Scratchpad &amp; Check.</div>` : ''}
        ${isOfficial
          ? `<div class="official-frame-wrap ${state.pgDim ? 'dim' : ''}" id="official-wrap">
               <iframe title="Course ${q.kind === 'Python' ? 'Python-DB' : 'SQL'} playground" src="${pgUrl}" referrerpolicy="no-referrer"></iframe>
             </div>
             <div class="official-note">
               <span>Online connection required</span>
               <span>${q.kind === 'Python' ? 'Portal Python may differ slightly from exam psycopg2.' : 'Select the dataset in the editor to run your query.'}</span>
             </div>`
          : `<div class="insert-strip" aria-label="Quick insert">
               ${chips.map(c => `<button data-ins="${esc(c)}">${esc(c)}</button>`).join('')}
             </div>
             <div class="editor-shell">
               <div class="editor-lines" id="editor-lines">${Array.from({ length: lineCount }, (_, i) => i + 1).join('<br>')}</div>
               <textarea class="editor-textarea" id="code-editor" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${q.kind === 'Python' ? '# Click Template above to start with psycopg2 boilerplate…\n' : '-- Write your SQL query here…\nSELECT '}">${esc(draft)}</textarea>
             </div>
             <div class="editor-actions">
               <span class="small muted">Draft saved here · <span class="kbd">⌘/Ctrl+Enter</span> to review</span>
               <button class="primary sm" id="check-btn">Review structure</button>
             </div>
             <div id="solver-feedback">${renderFeedbackHTML(q)}</div>`}
      </section>
    </div>
  `;

  // Keep course iframe mounted across questions of the same kind so its cookie dialog doesn't reappear
  const keepPortal = isOfficial && main.dataset.solverKind === q.kind && main.querySelector('#official-wrap');
  if (keepPortal) {
    const template = document.createElement('template');
    template.innerHTML = solverHTML;
    const fresh = template.content;
    main.querySelector('.solver-topbar').replaceWith(fresh.querySelector('.solver-topbar'));
    main.querySelector('.solver-left').replaceWith(fresh.querySelector('.solver-left'));
    const right = main.querySelector('.solver-right');
    right.querySelector('.editor-head').replaceWith(fresh.querySelector('.editor-head'));
    right.querySelector('.official-note').replaceWith(fresh.querySelector('.official-note'));
  } else {
    main.innerHTML = solverHTML;
  }
  main.dataset.solverKind = q.kind;

  // Wire events
  document.getElementById('s-back').onclick = () => {
    if (isExam) { state.exam = []; rerender(); }
    else { state.practiceMode = 'browse'; syncHash(); rerender(); }
  };
  document.getElementById('s-toggle-solved').onclick = () => {
    const nextConf = toggleSolved(q.id);
    renderHeader();
    renderSolverInPlace();
    toast(nextConf ? 'Marked as solved' : 'Marked as unsolved');
  };
  document.getElementById('s-prev').onclick = () => {
    if (!prev) return;
    if (isExam) { state.examIndex--; state.reveal = 0; state.checkResult = null; state.openTable = null; state.showDiagram = false; rerender(); }
    else openQuestion(prev.id);
  };
  document.getElementById('s-next').onclick = () => {
    if (!next) return;
    if (isExam) { state.examIndex++; state.reveal = 0; state.checkResult = null; state.openTable = null; state.showDiagram = false; rerender(); }
    else openQuestion(next.id);
  };
  if (newExamHandler) main.querySelector('#ex-new')?.addEventListener('click', newExamHandler);
  main.querySelectorAll('[data-exi]').forEach(b => {
    b.onclick = () => {
      state.examIndex = +b.dataset.exi;
      state.reveal = 0;
      state.checkResult = null;
      state.openTable = null;
      state.showDiagram = false;
      rerender();
    };
  });

  main.querySelectorAll('[data-tbl]').forEach(b => {
    b.onclick = () => {
      state.openTable = state.openTable === b.dataset.tbl ? null : b.dataset.tbl;
      renderSolverInPlace();
    };
  });
  main.querySelector('#s-diag-btn')?.addEventListener('click', () => {
    state.showDiagram = !state.showDiagram;
    renderSolverInPlace();
  });
  main.querySelectorAll('[data-ins]').forEach(b => {
    b.onclick = () => insertIntoEditor(b.dataset.ins);
  });

  document.getElementById('h1-btn').onclick = () => { state.reveal = Math.max(state.reveal, 1); renderSolverInPlace(); };
  document.getElementById('h2-btn').onclick = () => { state.reveal = Math.max(state.reveal, 2); renderSolverInPlace(); };
  document.getElementById('ans-btn').onclick = () => { state.reveal = state.reveal >= 3 ? 0 : 3; renderSolverInPlace(); };
  document.getElementById('exp-btn').onclick = () => { state.reveal = Math.max(state.reveal, 4); renderSolverInPlace(); };

  main.querySelectorAll('[data-c]').forEach(b => {
    b.onclick = () => handleConfidenceUpdate(q.id, b.dataset.c);
  });
  document.getElementById('my-note').oninput = e => saveNote(q.id, e.target.value);
  main.querySelectorAll('[data-sim]').forEach(b => {
    b.onclick = () => openQuestion(b.dataset.sim);
  });

  main.querySelector('#tab-official')?.addEventListener('click', () => {
    state.editorTab = 'official';
    renderSolverInPlace();
  });
  document.getElementById('tab-scratchpad').onclick = () => {
    state.editorTab = 'scratchpad';
    renderSolverInPlace();
  };
  main.querySelector('#pg-dim-inline')?.addEventListener('click', () => {
    state.pgDim = !state.pgDim;
    document.getElementById('official-wrap')?.classList.toggle('dim', state.pgDim);
    document.getElementById('pg-dim-inline').textContent = state.pgDim ? 'Light editor' : 'Dim editor';
  });

  const ta = document.getElementById('code-editor');
  if (ta) {
    ta.oninput = () => { saveDraft(q.id, ta.value); syncLineNumbers(); };
    ta.onscroll = () => { const ln = document.getElementById('editor-lines'); if (ln) ln.scrollTop = ta.scrollTop; };
    ta.onkeydown = e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); runCheck(); }
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = ta.selectionStart, end = ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(end);
        ta.setSelectionRange(s + 2, s + 2);
        saveDraft(q.id, ta.value);
        syncLineNumbers();
      }
    };
    document.getElementById('check-btn').onclick = runCheck;
    document.getElementById('ed-copy').onclick = () => copyText(ta.value, ta.value.trim() ? 'Attempt copied' : 'Editor is empty');
    document.getElementById('ed-clear').onclick = () => {
      ta.value = '';
      saveDraft(q.id, '');
      state.checkResult = null;
      syncLineNumbers();
      renderSolverFeedback();
      ta.focus();
    };
  }
  main.querySelector('#copy-ref-btn')?.addEventListener('click', () => copyText(q.answer, 'Reference answer copied'));
}
