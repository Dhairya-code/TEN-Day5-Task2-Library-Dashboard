# Day 5 — Task 2: LibraFlow Library Management Dashboard (Vanilla JS)

A zero-library Vanilla JavaScript interactive Library Management System dashboard featuring real-time search and status/category filtering, input validation, `localStorage` persistence, structured error logging without crashing, and automated tests.

## Project Structure

```text
Task 2/
├── index.html          # Semantic dashboard markup & error log drawer
├── styles.css          # Responsive Flexbox & Grid dashboard styles
├── package.json        # ES module manifest with npm test (node --test)
├── src/
│   ├── libraryLogic.js # Pure validation, filtering, stats, storage & error logging
│   └── main.js         # Zero-library DOM rendering & event delegation
├── tests/
│   └── library.test.js # Automated tests for validation, filtering, stats & error recovery
├── DESIGN_NOTES.md     # Architecture and resilience notes
└── README.md           # Project documentation
```

## Running & Testing

```powershell
npm test                 # Run automated tests (node --test)
python -m http.server 8000
```
