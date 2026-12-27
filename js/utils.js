// Pure helper functions & lightweight UI utilities

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[c]));

export const srcText = q => (q.sourceRefs || []).map(r => `${r.source} · Q${r.number}`).join(' · ');
export const dbKey = db => String(db || '').toLowerCase().replace(/[^a-z]/g, '');

export function parseSchema(raw, dbName) {
  const tables = [];
  const re = /([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]+)\)/g;
  let m;
  while ((m = re.exec(raw || ''))) {
    tables.push({ name: m[1], cols: m[2].split(',').map(c => c.trim()).filter(Boolean) });
  }
  if (!tables.length && dbName === 'E-Shop') {
    return ['users', 'orders', 'products', 'categories', 'payments'].map(name => ({ name, cols: [] }));
  }
  return tables;
}

export function cleanSql(s) {
  return String(s || '')
    .replace(/--.*$/gm, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sqlTokens(s) {
  return cleanSql(s).replace(/'(?:''|[^'])*'/g, "''").toLowerCase();
}

export function inlineMD(source) {
  const codes = [];
  let s = String(source).replace(/`([^`]+)`/g, (_, c) => {
    codes.push('<code>' + esc(c) + '</code>');
    return '\u0001' + (codes.length - 1) + '\u0001';
  });
  s = esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) =>
    /^(https?:\/\/|#)/i.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${label}</a>` : label
  );
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
       .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
  return s.replace(/\u0001(\d+)\u0001/g, (_, i) => codes[+i]);
}

export function isSameLocalDay(tsA, tsB) {
  if (!tsA || !tsB) return false;
  const a = new Date(tsA);
  const b = new Date(tsB);
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

let toastTimer = null;
export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

export async function copyText(text, label = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    toast(label);
  } catch {
    toast('Select text manually to copy');
  }
}
