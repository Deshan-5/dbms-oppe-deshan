# DBMS OPPE Study Studio

A zero-build static web app for practicing DBMS OPPE SQL and Python questions with topic guides, schema diagrams, mock exams, and persistent progress tracking.

## Project Structure

```text
├── index.html            # Clean HTML shell
├── css/
│   ├── tokens.css        # Design tokens & light/dark theme variables
│   ├── base.css          # Reset, typography, buttons, header, footer, toast
│   ├── components.css    # Reusable pills, chips, cards, progress bars, callouts
│   └── views.css         # View layouts & responsive rules
├── js/
│   ├── main.js           # App bootstrap, data loader & keyboard shortcuts
│   ├── state.js          # Persisted progress store, stats, filters & backup import/export
│   ├── router.js         # View navigation & URL hash routing
│   ├── checker.js        # SQL & Python structural attempt checker
│   ├── constants.js      # Keyword chips, templates & join chains
│   ├── utils.js          # Escaping, schema parser, markdown, toast & clipboard helpers
│   └── views/
│       ├── layout.js     # Header (with live solved badge) & footer
│       ├── home.js       # Home hub + progress overview + backup controls
│       ├── topics.js     # How to Solve topic recipes
│       ├── learn.js      # Schema diagrams & personal notes
│       ├── practice.js   # Filterable question list with solved toggles
│       ├── solver.js     # Split-screen solver (shared by Practice & Exam)
│       ├── exam.js       # 7-question SQL mock exam generator
│       └── sources.js    # Source breakdown & verification limits
├── data/
│   └── bank.json         # Question bank, guides, metadata & schema definitions
└── assets/
    └── schemas/          # Extracted PNG schema diagrams (cached by the browser)
```

## Running Locally

Because the app uses ES modules and `fetch('./data/bank.json')`, serve it over HTTP rather than double-clicking `index.html`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

You can also deploy the repository directly with **GitHub Pages** (no build step required).

## How Progress Is Saved

- Solved status, `Revisit` flags, personal takeaway notes, and scratchpad drafts are saved automatically in **`localStorage`** under the current origin.
- Browser storage is isolated per origin (`http://localhost:8000` is separate from your GitHub Pages URL).
- Use **Export JSON** / **Import JSON** on the Home page (or footer) to back up or transfer your progress across browsers or devices.
- For automatic cloud sync across devices, the next step would be adding authentication and a backend database (e.g., Supabase or Firebase).
