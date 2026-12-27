// Shared constants & starter snippets

export const STORE_KEY = 'dbms-oppe-studio-v2';
export const LEGACY_KEY = 'dbms-oppe-progress-v1';
export const THEME_KEY = 'dbms-oppe-theme';

export const PLAYGROUND_URLS = {
  SQL: 'https://cs2001-dbms.github.io/sql_playground.html',
  Python: 'https://cs2001-dbms.github.io/pythonDB_playground.html',
};

export const JOIN_CHAINS = {
  FLIS: 'teams ↔ players / managers (team_id) · matches (host_team_id, guest_team_id → teams.team_id) · match_referees ↔ referees',
  LIS: 'departments (department_code) → students (roll_no) → members (member_no) → book_issue (accession_no) → book_copies (isbn_no) → book_catalogue / book_authors',
  University: 'department (dept_name) ↔ student / instructor / course · section ↔ teaches / takes (course_id, sec_id, semester, year) · advisor (s_id, i_id)',
  'E-Shop': 'users (user_id) → orders (product_id) → products (category_id) → categories · users (user_id) → payments',
};

export const PYTHON_TEMPLATE = `import psycopg2
import sys
import os

database = sys.argv[1]
conn = psycopg2.connect(
    database=database,
    user=os.environ.get('PGUSER'),
    password=os.environ.get('PGPASSWORD'),
    host=os.environ.get('PGHOST'),
    port=os.environ.get('PGPORT'),
)

try:
    cur = conn.cursor()
    cur.execute("""
        SELECT ...
    """)
    rows = cur.fetchall()
    for row in rows:
        print(row[0])
finally:
    conn.close()
`;

export const SQL_CHIPS = [
  'SELECT', 'FROM', 'JOIN', 'LEFT JOIN', 'ON', 'WHERE',
  'GROUP BY', 'HAVING', 'ORDER BY', 'DISTINCT', 'LIMIT',
  'EXISTS', 'NOT EXISTS', 'COUNT(*)', 'AVG(',
];

export const PY_CHIPS = [
  'Template', 'sys.argv[1]', 'cur.execute(', '%s',
  'fetchall()', 'fetchone()', 'print(', 'conn.close()',
];
