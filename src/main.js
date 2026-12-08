import {
  clearErrorHistory,
  computeStats,
  escapeHtml,
  filterBooks,
  getErrorHistory,
  logSystemError,
  safeLoadBooks,
  safeSaveBooks,
  validateBookInput,
} from './libraryLogic.js';

let books = safeLoadBooks(window.localStorage);
let activeStatus = 'all';
let activeCategory = 'all';
let searchQuery = '';

const bookListEl = document.getElementById('book-list');
const emptyStateEl = document.getElementById('empty-state');
const statTotalEl = document.getElementById('stat-total');
const statAvailableEl = document.getElementById('stat-available');
const statBorrowedEl = document.getElementById('stat-borrowed');
const statOverdueEl = document.getElementById('stat-overdue');
const statusPillEl = document.getElementById('status-pill');
const addForm = document.getElementById('add-book-form');
const formErrorEl = document.getElementById('form-error');
const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const tabs = document.querySelectorAll('.tab');
const toggleLogBtn = document.getElementById('toggle-log-btn');
const errorLogPanel = document.getElementById('error-log-panel');
const errorLogList = document.getElementById('error-log-list');
const errorCountEl = document.getElementById('error-count');
const clearLogBtn = document.getElementById('clear-log-btn');

function renderErrorLog() {
  const entries = getErrorHistory();
  if (errorCountEl) errorCountEl.textContent = String(entries.length);
  if (!errorLogList) return;

  if (entries.length === 0) {
    errorLogList.innerHTML = '<li class="muted">No errors recorded.</li>';
    return;
  }

  errorLogList.innerHTML = entries
    .map(
      (entry) =>
        `<li>[${escapeHtml(entry.timestamp)}] <strong>${escapeHtml(entry.context)}</strong>: ${escapeHtml(entry.message)}</li>`,
    )
    .join('');
}

function render() {
  try {
    const stats = computeStats(books);
    if (statTotalEl) statTotalEl.textContent = String(stats.total);
    if (statAvailableEl) statAvailableEl.textContent = String(stats.available);
    if (statBorrowedEl) statBorrowedEl.textContent = String(stats.borrowed);
    if (statOverdueEl) statOverdueEl.textContent = String(stats.overdue);
    if (statusPillEl) statusPillEl.textContent = `${stats.borrowedPct}% Borrowed`;

    const filtered = filterBooks(books, {
      status: activeStatus,
      category: activeCategory,
      query: searchQuery,
    });

    if (filtered.length === 0) {
      bookListEl.innerHTML = '';
      emptyStateEl.classList.remove('hidden');
    } else {
      emptyStateEl.classList.add('hidden');
      bookListEl.innerHTML = filtered
        .map((book) => {
          const isAvailable = book.status === 'available';
          const actionLabel = isAvailable ? 'Borrow' : 'Return';
          return `
            <article class="book-row" data-book-id="${escapeHtml(book.id)}">
              <div>
                <p class="book-title">${escapeHtml(book.title)}</p>
                <p class="book-meta">${escapeHtml(book.author)} · ISBN ${escapeHtml(book.isbn)} · ${escapeHtml(book.category)}</p>
              </div>
              <div class="book-actions">
                <span class="badge badge-${escapeHtml(book.status)}">${escapeHtml(book.status)}</span>
                <button type="button" class="btn btn-outline btn-sm" data-action="toggle">${actionLabel}</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete">Delete</button>
              </div>
            </article>
          `;
        })
        .join('');
    }
  } catch (err) {
    logSystemError('render', err);
  }
  renderErrorLog();
}

addForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    formErrorEl.classList.add('hidden');
    const titleEl = document.getElementById('book-title');
    const authorEl = document.getElementById('book-author');
    const isbnEl = document.getElementById('book-isbn');
    const catEl = document.getElementById('book-category');

    const validated = validateBookInput({
      title: titleEl.value,
      author: authorEl.value,
      isbn: isbnEl.value,
      category: catEl.value,
    });

    books.unshift({
      id: `b_${Date.now()}`,
      ...validated,
      status: 'available',
    });

    addForm.reset();
    safeSaveBooks(window.localStorage, books);
    render();
  } catch (err) {
    const entry = logSystemError('addBook', err);
    formErrorEl.textContent = entry.message;
    formErrorEl.classList.remove('hidden');
    renderErrorLog();
  }
});

searchInput?.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  render();
});

categoryFilter?.addEventListener('change', (e) => {
  activeCategory = e.target.value;
  render();
});

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    activeStatus = tab.getAttribute('data-status') || 'all';
    tabs.forEach((btn) => {
      const active = btn === tab;
      btn.setAttribute('aria-selected', String(active));
      btn.classList.toggle('is-active', active);
    });
    render();
  });
});

bookListEl?.addEventListener('click', (e) => {
  try {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const row = btn.closest('[data-book-id]');
    if (!row) return;

    const id = row.getAttribute('data-book-id');
    const action = btn.getAttribute('data-action');

    if (action === 'toggle') {
      books = books.map((book) =>
        book.id === id
          ? { ...book, status: book.status === 'available' ? 'borrowed' : 'available' }
          : book,
      );
    } else if (action === 'delete') {
      books = books.filter((book) => book.id !== id);
    }

    safeSaveBooks(window.localStorage, books);
    render();
  } catch (err) {
    logSystemError('bookAction', err);
    renderErrorLog();
  }
});

toggleLogBtn?.addEventListener('click', () => {
  const isHidden = errorLogPanel.classList.toggle('hidden');
  toggleLogBtn.setAttribute('aria-expanded', String(!isHidden));
});

clearLogBtn?.addEventListener('click', () => {
  clearErrorHistory();
  renderErrorLog();
});

window.addEventListener('error', (event) => {
  logSystemError('window.error', event.error || event.message);
  renderErrorLog();
});

window.addEventListener('unhandledrejection', (event) => {
  logSystemError('unhandledrejection', event.reason);
  renderErrorLog();
});

render();
