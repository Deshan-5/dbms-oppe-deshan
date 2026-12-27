// Header, Footer & storage warning banner

import { state, store, storage, setTheme, getStats, downloadBackup, importBackupObject } from '../state.js';
import { setView, rerender } from '../router.js';
import { toast, esc } from '../utils.js';

export function triggerImportFile() {
  const input = document.getElementById('progress-import-input');
  if (input) {
    input.value = '';
    input.click();
  }
}

export function wireImportInput() {
  const input = document.getElementById('progress-import-input');
  if (!input || input.dataset.wired) return;
  input.dataset.wired = '1';
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const stats = importBackupObject(parsed);
      rerender();
      toast(`Imported progress — ${stats.solved}/${stats.total} solved`);
    } catch (err) {
      toast(err?.message || 'Could not import backup file');
    }
  });
}

export function renderStorageBanner() {
  const banner = document.getElementById('storage-banner');
  if (!banner) return;
  if (storage.available) {
    banner.classList.add('hidden');
    banner.innerHTML = '';
    return;
  }
  banner.classList.remove('hidden');
  banner.innerHTML = `Browser storage is unavailable in this session${storage.lastError ? ` (${esc(storage.lastError)})` : ''}. Use <strong>Export backup</strong> on Home to save your solved count.`;
}

export function renderHeader() {
  const stats = getStats();
  const navItems = [
    ['home', 'Home'],
    ['topics', 'How to Solve'],
    ['practice', 'Practice'],
    ['exam', 'Exam'],
    ['learn', 'Schemas & Notes'],
  ];

  const header = document.getElementById('header');
  header.innerHTML = `
    <div class="topbar-inner">
      <button class="brand" data-nav="home" aria-label="Go home">
        <span class="brand-dot">{}</span>
        <span>DBMS OPPE</span>
      </button>
      <nav class="nav" aria-label="Primary">
        ${navItems.map(([id, label]) => `
          <button data-nav="${id}" class="${state.view === id ? 'active' : ''}" ${state.view === id ? 'aria-current="page"' : ''}>
            ${label}
          </button>`).join('')}
      </nav>
      <div class="topbar-right">
        <span class="status-chip ${stats.solved ? 'has-progress' : ''}" title="${stats.solved} solved · ${stats.revisit} revisit">
          ${stats.solved ? '✓ ' : ''}${stats.solved}/${stats.total}<span class="status-label"> solved</span>
        </span>
        <button class="ghost sm" id="theme-btn" title="Toggle theme" aria-label="Switch to ${store.theme === 'dark' ? 'light' : 'dark'} mode">
          ${store.theme === 'dark' ? '☀ Light' : '☾ Dark'}
        </button>
      </div>
    </div>`;

  header.querySelectorAll('[data-nav]').forEach(b => {
    b.onclick = () => setView(b.dataset.nav);
  });

  document.getElementById('theme-btn').onclick = () => {
    setTheme(store.theme === 'dark' ? 'light' : 'dark');
    state.pgDim = store.theme === 'dark';
    renderHeader();
  };

  renderStorageBanner();
}

export function renderFooter() {
  const footer = document.getElementById('footer');
  footer.innerHTML = `
    <div class="footer-inner">
      <span>Progress saved in this browser (${storage.available ? 'localStorage active' : 'storage unavailable'})</span>
      <div class="footer-links">
        <button id="foot-export">Export backup</button>
        <button id="foot-import">Import backup</button>
        <button id="foot-sources">Sources &amp; notes</button>
        <a href="https://cs2001-dbms.github.io/" target="_blank" rel="noopener noreferrer">Course notes ↗</a>
      </div>
    </div>`;

  document.getElementById('foot-export').onclick = () => {
    downloadBackup();
    toast('Downloaded progress backup');
  };
  document.getElementById('foot-import').onclick = triggerImportFile;
  document.getElementById('foot-sources').onclick = () => setView('sources');
}
