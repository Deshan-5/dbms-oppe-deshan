// Zero-dependency structural attempt checker for SQL and Python (psycopg2)

import { data } from './state.js';
import { sqlTokens } from './utils.js';

export function checkAttempt(q, rawDraft) {
  const draft = (rawDraft || '').trim();
  if (!draft) {
    return {
      score: 0,
      label: 'Write an attempt first',
      tone: 'miss',
      checks: [],
      tips: ['Try typing even a rough outline — you can use the table & keyword chips above.'],
    };
  }

  const checks = [];
  const tips = [];
  const refRaw = q.answer || '';

  if (q.kind === 'Python') {
    const ref = refRaw.toLowerCase();
    const usr = draft.toLowerCase();
    const test = (name, ok, tip) => { checks.push({ name, ok }); if (!ok && tip) tips.push(tip); };

    test('psycopg2 import', /psycopg2/.test(usr), 'Import `psycopg2` to connect to PostgreSQL.');
    if (/sys\.argv/.test(ref)) test('sys.argv DB arg', /sys\.argv/.test(usr), 'Read the database name from `sys.argv[1]`.');
    if (/environ|getenv/.test(ref)) test('Env credentials', /environ|getenv/.test(usr), 'Use `os.environ.get(...)` for PGUSER / PGPASSWORD / PGHOST / PGPORT.');
    if (/open\s*\(/.test(ref)) test('File input', /open\s*\(/.test(usr), 'The prompt reads input from a file — use `open(...)` and `.strip()`.');
    if (/%s/.test(ref)) {
      const hasParam = /%s/.test(usr) || /,\s*\(/.test(draft) || /,\s*\[/.test(draft);
      test('Parameterized %s', hasParam, 'Pass dynamic values with `%s` placeholder instead of string formatting / f-strings.');
    }
    if (/f["']select/i.test(draft)) tips.push('Avoid f-strings inside SQL queries — use `%s` with a parameter tuple.');
    test('SQL execute()', /\.execute\s*\(/.test(usr), 'Call `cur.execute(...)` to run your SQL query.');
    if (/fetchall|fetchone/.test(ref)) test('Fetch results', /fetch(all|one|many)/.test(usr), 'Call `cur.fetchall()` or `cur.fetchone()` to retrieve rows.');
    test('print() output', /\bprint\s*\(/.test(usr), 'Print the exact requested output format.');
    test('Closes connection', /\.close\s*\(|with\s+psycopg2/.test(usr), 'Close the cursor/connection (or use a `with` / `finally:` block).');
    if (/group\s+by/.test(ref)) test('SQL GROUP BY', /group\s+by/.test(usr), 'Your inner SQL query likely needs `GROUP BY`.');
    if (/join/.test(ref)) test('SQL JOIN', /\bjoin\b/.test(usr), 'Check whether your inner SQL query needs a `JOIN`.');

    const okCount = checks.filter(c => c.ok).length;
    const pct = checks.length ? Math.round((okCount / checks.length) * 100) : 100;
    return {
      score: pct,
      label: pct >= 85 ? 'Looks solid!' : pct >= 55 ? 'Good progress — a few items left' : 'Keep going — check the hints below',
      tone: pct >= 85 ? 'ok' : 'miss',
      checks,
      tips: tips.slice(0, 4),
    };
  }

  // SQL Checker
  const ref = sqlTokens(refRaw);
  const usr = sqlTokens(draft);
  const test = (name, ok, tip) => { checks.push({ name, ok }); if (!ok && tip) tips.push(tip); };

  const stmtMatch = ref.match(/^\s*(select|with|insert|update|delete|create|alter|drop)\b/);
  const expectedStmt = stmtMatch ? stmtMatch[1] : 'select';
  test(expectedStmt.toUpperCase() + ' statement', new RegExp(`\\b${expectedStmt}\\b`).test(usr), `Expected a \`${expectedStmt.toUpperCase()}\` query.`);

  const tables = (data.parsedSchemas[q.database] || []).map(t => t.name.toLowerCase());
  if (tables.length) {
    const refTables = tables.filter(t => new RegExp(`\\b${t}\\b`).test(ref));
    const usrTables = tables.filter(t => new RegExp(`\\b${t}\\b`).test(usr));
    if (refTables.length) {
      const missing = refTables.filter(t => !usrTables.includes(t));
      test(
        missing.length ? `Tables (${refTables.length - missing.length}/${refTables.length})` : `All ${refTables.length} table${refTables.length > 1 ? 's' : ''}`,
        missing.length === 0,
        missing.length ? `Consider table(s): ${missing.map(t => `\`${t}\``).join(', ')}.` : ''
      );
    }
  }

  const clauses = [
    ['JOIN', /\bjoin\b/, 'This question combines multiple tables — check your `JOIN` chain.'],
    ['LEFT/OUTER JOIN', /\b(left|right|full)\s+(outer\s+)?join\b/, 'Think about unmatched rows (e.g. "0", "none", or "including those without") — try `LEFT JOIN`.'],
    ['WHERE filter', /\bwhere\b/, 'Double-check row filtering conditions in `WHERE`.'],
    ['GROUP BY', /\bgroup\s+by\b/, 'Per-group totals or counts need `GROUP BY`.'],
    ['HAVING', /\bhaving\b/, 'Filter aggregated results (like `COUNT(*) > 1`) with `HAVING`, not `WHERE`.'],
    ['DISTINCT', /\bdistinct\b/, 'Check whether duplicate rows need `DISTINCT`.'],
    ['ORDER BY', /\border\s+by\b/, 'Check whether the prompt asks for sorted output or top/bottom rows (`ORDER BY`).'],
    ['LIMIT', /\blimit\b/, 'If only the top N row(s) are needed, check `LIMIT` (and watch for ties!).'],
    ['Subquery', /\(\s*select\b/, 'This pattern usually uses a subquery `(SELECT ...)`.'],
    ['EXISTS / NOT EXISTS', /\b(not\s+)?exists\b/, 'For "all / none / never" logic, `EXISTS` or `NOT EXISTS` is often cleanest.'],
    ['Set op (UNION/EXCEPT/INTERSECT)', /\b(union|except|intersect)\b/, 'Consider combining two result sets with `UNION`, `INTERSECT`, or `EXCEPT`.'],
    ['CTE (WITH)', /^\s*with\b|\bwith\s+[a-z_]+\s+as\b/, 'A `WITH` CTE can make this multi-step query much clearer.'],
  ];
  for (const [label, re, tip] of clauses) {
    if (re.test(ref)) test(label, re.test(usr), tip);
  }

  const aggs = ['count', 'sum', 'avg', 'min', 'max'];
  const refAggs = aggs.filter(a => new RegExp(`\\b${a}\\s*\\(`).test(ref));
  if (refAggs.length) {
    const missingAgg = refAggs.filter(a => !new RegExp(`\\b${a}\\s*\\(`).test(usr));
    test(
      missingAgg.length ? `Aggregates (${refAggs.map(a => a.toUpperCase()).join(', ')})` : 'Aggregates ✓',
      missingAgg.length === 0,
      missingAgg.length ? `Check aggregate function(s): ${missingAgg.map(a => `\`${a.toUpperCase()}()\``).join(', ')}.` : ''
    );
  }

  if (/\bwhere\b[^;]*\b(count|sum|avg|min|max)\s*\((?![^)]*select\b)/.test(usr) && !/\bwhere\b[^;]*\(\s*select\b/.test(usr)) {
    tips.push('Watch out: you cannot put an aggregate like `COUNT()` directly inside `WHERE` — use `HAVING` or a subquery.');
  }
  if (/\bnot\s+in\s*\(\s*select\b/.test(usr)) {
    tips.push('Caution with `NOT IN (SELECT ...)`: if the subquery returns any `NULL`, `NOT IN` returns no rows. `NOT EXISTS` is safer.');
  }
  if (/\border\s+by\b/.test(usr) && /\bdesc\b/.test(ref) && !/\bdesc\b/.test(usr)) {
    tips.push('Check sort direction — should `ORDER BY` be `DESC`?');
  }
  if (/\blimit\s+1\b/.test(usr) && /\b(all|ties|highest|lowest)\b/i.test(q.prompt) && !/\blimit\s+1\b/.test(ref)) {
    tips.push('Be careful with `LIMIT 1` — if multiple rows can tie, use a subquery with `= (SELECT MAX/MIN(...))`.');
  }

  const okCount = checks.filter(c => c.ok).length;
  const pct = checks.length ? Math.round((okCount / checks.length) * 100) : 100;
  return {
    score: pct,
    label: pct >= 85 ? 'Strong match on structure!' : pct >= 55 ? 'Close — review the missing pieces' : 'Good start — compare the checklist below',
    tone: pct >= 85 ? 'ok' : 'miss',
    checks,
    tips: [...new Set(tips)].slice(0, 4),
  };
}
