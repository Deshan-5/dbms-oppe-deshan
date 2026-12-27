// Centralized data, persisted progress store & ephemeral UI state

import { STORE_KEY, LEGACY_KEY, THEME_KEY } from './constants.js';
import { parseSchema, srcText, isSameLocalDay } from './utils.js';

export const data = {
  meta: null,
  questions: [],
  byId: {},
  guides: [],
  pyqInsights: [],
  schemas: {},
  schemaImages: {},
  parsedSchemas: {},
  repeatedIds: new Set(),
};

export function initData(bank) {
  data.meta = bank.meta || { counts: {}, limitations: [] };
  data.questions = bank.questions || [];
  data.byId = Object.fromEntries(data.questions.map(q => [q.id, q]));
  data.guides = bank.guides || [];
  data.pyqInsights = bank.pyqInsights || [];
  data.schemas = bank.schemas || {};
  data.schemaImages = bank.schemaImages || {};
  data.parsedSchemas = Object.fromEntries(
    Object.keys(data.schemas).map(k => [k, parseSchema(data.schemas[k], k)])
  );
  data.repeatedIds = new Set(data.pyqInsights.flatMap(x => x.ids || []));
}

// ---- Storage health detection ----
function checkStorageAvailable() {
  try {
    const probe = '__dbms_oppe_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export const storage = {
  available: checkStorageAvailable(),
  lastError: null,
};

function detectDefaultTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// ---- Persisted user store ----
// progress[id] = { conf: 'revisit'|'gotit'|'easy'|null, note: string, updated: number, solvedAt?: number }
export const store = {
  theme: detectDefaultTheme(),
  progress: {},
  drafts: {},
  lastId: null,
};

export function loadStore() {
  if (!storage.available) return;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (saved.theme === 'dark' || saved.theme === 'light') store.theme = saved.theme;
      if (saved.progress && typeof saved.progress === 'object') store.progress = saved.progress;
      if (saved.drafts && typeof saved.drafts === 'object') store.drafts = saved.drafts;
      if (typeof saved.lastId === 'string' || saved.lastId === null) store.lastId = saved.lastId;
    }

    // Migrate flags from legacy v1 key if present
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
    if (legacy && typeof legacy === 'object') {
      let migrated = false;
      for (const [id, v] of Object.entries(legacy)) {
        if (!store.progress[id] && v) {
          if (v.revise) {
            store.progress[id] = { conf: 'revisit', note: '', updated: Date.now() };
            migrated = true;
          } else if (v.done) {
            const now = Date.now();
            store.progress[id] = { conf: 'gotit', note: '', updated: now, solvedAt: now };
            migrated = true;
          }
        }
      }
      if (migrated) persist();
    }
  } catch (err) {
    storage.lastError = err?.message || 'Failed to read saved progress';
  }
}

export function persist() {
  if (!storage.available) return false;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      version: 2,
      theme: store.theme,
      progress: store.progress,
      drafts: store.drafts,
      lastId: store.lastId,
      savedAt: Date.now(),
    }));
    storage.lastError = null;
    return true;
  } catch (err) {
    storage.available = false;
    storage.lastError = err?.message || 'Could not save progress to browser storage';
    return false;
  }
}

export function setTheme(nextTheme) {
  store.theme = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', store.theme);
  try { localStorage.setItem(THEME_KEY, store.theme); } catch {}
  persist();
}

// ---- Ephemeral UI state ----
export const state = {
  view: 'home',            // 'home' | 'topics' | 'practice' | 'exam' | 'learn' | 'sources'
  learnTab: 'schemas',     // 'schemas' | 'notes'
  practiceMode: 'browse',  // 'browse' | 'solve'
  quickAnswers: false,
  kind: 'SQL',
  chip: 'all',             // 'all' | 'unsolved' | 'solved' | 'easy' | 'medium' | 'hard' | 'repeated' | 'joins' | 'subqueries' | 'revisit'
  topic: 'all',
  difficulty: 'all',
  database: 'all',
  source: 'all',
  query: '',
  editorTab: 'official',   // 'official' | 'scratchpad'
  selected: null,
  reveal: 0,               // 0..4 (1=hint1, 2=hint2, 3=answer, 4=explain)
  checkResult: null,
  openTable: null,
  showDiagram: false,
  examMode: 'mixed',
  exam: [],
  examIndex: 0,
  pgDim: store.theme === 'dark',
  returnTo: 'practice',
};

// ---- Progress selectors & mutations ----
export const getProg = id => store.progress[id] || {};
export const isSolved = id => ['gotit', 'easy'].includes(getProg(id).conf);
export const isRevisit = id => getProg(id).conf === 'revisit';

export function setConfidence(id, conf) {
  const cur = getProg(id);
  const wasSolved = isSolved(id);
  const nextConf = cur.conf === conf ? null : conf;
  const now = Date.now();
  const nextEntry = { ...cur, conf: nextConf, updated: now };

  if (['gotit', 'easy'].includes(nextConf)) {
    nextEntry.solvedAt = wasSolved && cur.solvedAt ? cur.solvedAt : now;
  } else {
    delete nextEntry.solvedAt;
  }

  store.progress[id] = nextEntry;
  persist();
  return nextConf;
}

export function toggleSolved(id) {
  return setConfidence(id, isSolved(id) ? getProg(id).conf : 'gotit');
}

export function saveNote(id, note) {
  const cur = getProg(id);
  store.progress[id] = { ...cur, note, updated: Date.now() };
  persist();
}

export function saveDraft(id, draft) {
  if (!id) return;
  store.drafts[id] = draft;
  persist();
}

export function getStats() {
  const now = Date.now();
  let total = 0;
  let solved = 0;
  let sqlTotal = 0;
  let sqlSolved = 0;
  let pyTotal = 0;
  let pySolved = 0;
  let revisit = 0;
  let solvedToday = 0;

  for (const q of data.questions) {
    total++;
    const prog = getProg(q.id);
    const done = ['gotit', 'easy'].includes(prog.conf);
    if (q.kind === 'Python') {
      pyTotal++;
      if (done) pySolved++;
    } else {
      sqlTotal++;
      if (done) sqlSolved++;
    }
    if (done) {
      solved++;
      if (isSameLocalDay(prog.solvedAt, now)) solvedToday++;
    } else if (prog.conf === 'revisit') {
      revisit++;
    }
  }

  const notes = Object.values(store.progress).filter(p => p?.note?.trim()).length;
  const drafts = Object.values(store.drafts).filter(d => typeof d === 'string' && d.trim()).length;
  const formatPct = (done, all) => {
    if (!all || !done) return '0%';
    const raw = (done / all) * 100;
    return raw < 1 ? '<1%' : `${Math.round(raw)}%`;
  };
  const pct = total ? Math.round((solved / total) * 100) : 0;
  const pctExact = total ? (solved / total) * 100 : 0;
  const sqlPct = sqlTotal ? Math.round((sqlSolved / sqlTotal) * 100) : 0;
  const sqlPctExact = sqlTotal ? (sqlSolved / sqlTotal) * 100 : 0;
  const pyPct = pyTotal ? Math.round((pySolved / pyTotal) * 100) : 0;
  const pyPctExact = pyTotal ? (pySolved / pyTotal) * 100 : 0;

  return {
    total, solved, sqlTotal, sqlSolved, pyTotal, pySolved, revisit, solvedToday, notes, drafts,
    pct, pctExact, pctLabel: formatPct(solved, total),
    sqlPct, sqlPctExact, sqlPctLabel: formatPct(sqlSolved, sqlTotal),
    pyPct, pyPctExact, pyPctLabel: formatPct(pySolved, pyTotal),
  };
}

// ---- Filtering & Similar Questions ----
export function getFiltered() {
  const qLower = state.query.trim().toLowerCase();
  return data.questions
    .filter(q => q.kind === state.kind)
    .filter(q => {
      if (state.chip === 'unsolved') return !isSolved(q.id);
      if (state.chip === 'solved') return isSolved(q.id);
      if (state.chip === 'easy') return q.difficulty === 'easy';
      if (state.chip === 'medium') return q.difficulty === 'medium';
      if (state.chip === 'hard') return q.difficulty === 'hard';
      if (state.chip === 'repeated') return data.repeatedIds.has(q.id);
      if (state.chip === 'joins') return (q.topics || [q.topic]).some(t => /join/i.test(t));
      if (state.chip === 'subqueries') return (q.topics || [q.topic]).some(t => /subquer|exists|cte|some|all/i.test(t));
      if (state.chip === 'revisit') return isRevisit(q.id);
      return true;
    })
    .filter(q => state.topic === 'all' || (q.topics || [q.topic]).includes(state.topic))
    .filter(q => state.difficulty === 'all' || q.difficulty === state.difficulty)
    .filter(q => state.database === 'all' || q.database === state.database)
    .filter(q => state.source === 'all' || (q.sourceRefs || []).some(r => r.source === state.source))
    .filter(q => !qLower || [
      q.id, q.prompt, q.sourcePrompt || '', q.answer, q.database, q.topic, srcText(q),
    ].join(' ').toLowerCase().includes(qLower));
}

export function findSimilar(q) {
  return data.questions
    .filter(x => x.id !== q.id && x.kind === q.kind && (x.topic === q.topic || x.database === q.database))
    .sort((a, b) => {
      const score = x => (x.topic === q.topic ? 2 : 0)
        + (x.database === q.database ? 1 : 0)
        + (x.difficulty === q.difficulty ? 1 : 0)
        - (isSolved(x.id) ? 3 : 0);
      return score(b) - score(a);
    })
    .slice(0, 3);
}

// ---- Backup: Export / Import / Reset ----
export function buildBackupPayload() {
  return JSON.stringify({
    app: 'dbms-oppe-studio',
    version: 2,
    exportedAt: new Date().toISOString(),
    theme: store.theme,
    lastId: store.lastId,
    progress: store.progress,
    drafts: store.drafts,
  }, null, 2);
}

export function downloadBackup() {
  const blob = new Blob([buildBackupPayload()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `dbms-oppe-progress-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function importBackupObject(payload) {
  if (!payload || typeof payload !== 'object' || typeof payload.progress !== 'object' || Array.isArray(payload.progress)) {
    throw new Error('Invalid backup file format.');
  }

  const nextProgress = {};
  for (const [id, entry] of Object.entries(payload.progress)) {
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const conf = ['revisit', 'gotit', 'easy'].includes(entry.conf) ? entry.conf : null;
      nextProgress[id] = {
        conf,
        note: typeof entry.note === 'string' ? entry.note : '',
        updated: typeof entry.updated === 'number' ? entry.updated : Date.now(),
        ...(typeof entry.solvedAt === 'number' ? { solvedAt: entry.solvedAt } : {}),
      };
    }
  }

  const nextDrafts = {};
  if (payload.drafts && typeof payload.drafts === 'object' && !Array.isArray(payload.drafts)) {
    for (const [id, txt] of Object.entries(payload.drafts)) {
      if (typeof txt === 'string') nextDrafts[id] = txt;
    }
  }

  store.progress = { ...store.progress, ...nextProgress };
  store.drafts = { ...store.drafts, ...nextDrafts };
  if (typeof payload.lastId === 'string' && data.byId[payload.lastId]) {
    store.lastId = payload.lastId;
  }
  persist();
  return getStats();
}

export function resetProgress() {
  store.progress = {};
  store.drafts = {};
  store.lastId = null;
  persist();
}
