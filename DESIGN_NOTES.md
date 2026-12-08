# Design Notes — LibraFlow Library Dashboard

## Architecture & Zero-Library Vanilla JS
- **Pure Logic Separation (`src/libraryLogic.js`)**: Filtering, statistics, input validation, storage recovery, and error logging are isolated from DOM manipulation so they can be unit-tested directly with `node --test`.
- **Error Handling Without Crashing**:
  - `safeLoadBooks` / `safeSaveBooks` catch `localStorage` quota or corrupted JSON errors and fall back cleanly to `DEFAULT_BOOKS`.
  - Form validation errors and runtime `window.error` / `unhandledrejection` events are captured via `logSystemError()` and surfaced in the toggleable **System Error Log** panel.
- **Responsive Layout**: Mobile-first `stats-grid` (2 columns → 4 columns at `900px`) and `add-form` stacking cleanly into a 5-column desktop bar.
