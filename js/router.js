// Navigation actions & lightweight URL hash synchronization

import { data, state, store, persist } from './state.js';

let renderFn = () => {};
let suppressingHash = false;

export function registerRenderer(fn) {
  renderFn = fn;
}

export function rerender() {
  renderFn();
}

export function buildHash() {
  if (state.view === 'practice' && state.practiceMode === 'solve' && state.selected) {
    return `#practice/${encodeURIComponent(state.selected)}`;
  }
  if (state.view === 'learn') {
    return `#learn/${state.learnTab}`;
  }
  return `#${state.view}`;
}

export function syncHash({ replace = false } = {}) {
  const next = buildHash();
  if (window.location.hash === next) return;
  suppressingHash = true;
  if (replace) {
    window.history.replaceState(null, '', next);
  } else {
    window.history.pushState(null, '', next);
  }
  suppressingHash = false;
}

export function applyHash() {
  if (suppressingHash) return false;
  const raw = (window.location.hash || '').replace(/^#/, '').trim();
  if (!raw) return false;

  const [seg, arg] = raw.split('/');
  if (seg === 'practice' && arg) {
    const id = decodeURIComponent(arg);
    const q = data.byId[id];
    if (q) {
      state.view = 'practice';
      state.kind = q.kind === 'Python' ? 'Python' : 'SQL';
      state.practiceMode = 'solve';
      state.selected = id;
      state.reveal = 0;
      state.checkResult = null;
      state.openTable = null;
      state.showDiagram = false;
      store.lastId = id;
      return true;
    }
  }
  if (seg === 'learn') {
    state.view = 'learn';
    state.learnTab = arg === 'notes' ? 'notes' : 'schemas';
    return true;
  }
  if (['home', 'topics', 'practice', 'exam', 'sources'].includes(seg)) {
    state.view = seg;
    if (seg === 'practice') state.practiceMode = 'browse';
    return true;
  }
  return false;
}

export function setView(v, opts = {}) {
  state.view = v;
  if (v === 'practice') state.practiceMode = 'browse';
  syncHash(opts);
  renderFn();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function openQuestion(id, returnTo = null) {
  const q = data.byId[id];
  if (!q) return;
  if (returnTo) state.returnTo = returnTo;
  state.view = 'practice';
  state.kind = q.kind === 'Python' ? 'Python' : 'SQL';
  state.practiceMode = 'solve';
  state.selected = id;
  state.reveal = 0;
  state.checkResult = null;
  state.openTable = null;
  state.showDiagram = false;
  store.lastId = id;
  persist();
  syncHash();
  renderFn();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function openPracticePreset(kind, chip, topic = 'all', database = 'all') {
  state.kind = kind;
  state.chip = chip;
  state.topic = topic;
  state.difficulty = 'all';
  state.database = database;
  state.source = 'all';
  state.query = '';
  state.quickAnswers = false;
  state.practiceMode = 'browse';
  state.view = 'practice';
  syncHash();
  renderFn();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function openLearnTab(tab) {
  state.learnTab = tab === 'notes' ? 'notes' : 'schemas';
  state.view = 'learn';
  syncHash();
  renderFn();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
