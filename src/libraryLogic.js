export const STORAGE_KEY = 'libraflow_books_v1';
export const ALLOWED_STATUSES = ['all', 'available', 'borrowed', 'overdue'];
export const ALLOWED_CATEGORIES = ['Computer Science', 'Fiction', 'History', 'Science'];

export const DEFAULT_BOOKS = [
  {
    id: 'b1',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '978-0132350884',
    category: 'Computer Science',
    status: 'available',
  },
  {
    id: 'b2',
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '978-1449373320',
    category: 'Computer Science',
    status: 'borrowed',
  },
  {
    id: 'b3',
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    isbn: '978-0062316097',
    category: 'History',
    status: 'overdue',
  },
  {
    id: 'b4',
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    isbn: '978-0593135204',
    category: 'Fiction',
    status: 'available',
  },
];

const errorHistory = [];

/**
 * Record an application error without crashing.
 * @param {string} context
 * @param {unknown} err
 */
export function logSystemError(context, err) {
  const message = err instanceof Error ? err.message : String(err);
  const entry = {
    context,
    message,
    timestamp: new Date().toISOString(),
  };
  errorHistory.unshift(entry);
  console.error(`[LibraFlow:${context}]`, message);
  return entry;
}

export function getErrorHistory() {
  return errorHistory.slice();
}

export function clearErrorHistory() {
  errorHistory.length = 0;
}

/**
 * Escape HTML special characters before rendering strings.
 * @param {unknown} str
 */
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validate new book input fields.
 * @param {{ title?: unknown, author?: unknown, isbn?: unknown, category?: unknown }} input
 */
export function validateBookInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Book input must be an object.');
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const author = typeof input.author === 'string' ? input.author.trim() : '';
  const isbn = typeof input.isbn === 'string' ? input.isbn.trim() : '';
  const category = typeof input.category === 'string' ? input.category.trim() : '';

  if (title.length < 2 || title.length > 120) {
    throw new RangeError('Book title must be between 2 and 120 characters.');
  }
  if (author.length < 2 || author.length > 80) {
    throw new RangeError('Author name must be between 2 and 80 characters.');
  }
  if (!/^[0-9Xx-]{10,17}$/.test(isbn)) {
    throw new RangeError('ISBN must be 10–17 characters (digits, X, or hyphens).');
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    throw new RangeError(`Unsupported category "${category}".`);
  }

  return { title, author, isbn, category };
}

/**
 * Filter books in real time by status, category, and search query.
 */
export function filterBooks(books, { status = 'all', category = 'all', query = '' } = {}) {
  if (!Array.isArray(books)) {
    throw new TypeError('Books collection must be an array.');
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new RangeError(`Invalid status filter "${status}".`);
  }

  const q = String(query).trim().toLowerCase();
  return books.filter((book) => {
    const matchesStatus = status === 'all' || book.status === status;
    const matchesCategory = category === 'all' || book.category === category;
    const matchesQuery =
      !q ||
      book.title.toLowerCase().includes(q) ||
      book.author.toLowerCase().includes(q) ||
      book.isbn.toLowerCase().includes(q);
    return matchesStatus && matchesCategory && matchesQuery;
  });
}

/** Compute live catalog statistics. */
export function computeStats(books) {
  if (!Array.isArray(books)) {
    throw new TypeError('Books collection must be an array.');
  }
  const total = books.length;
  const available = books.filter((b) => b.status === 'available').length;
  const borrowed = books.filter((b) => b.status === 'borrowed').length;
  const overdue = books.filter((b) => b.status === 'overdue').length;
  const borrowedPct = total === 0 ? 0 : Math.round(((borrowed + overdue) / total) * 100);
  return { total, available, borrowed, overdue, borrowedPct };
}

/** Safely load books from storage, logging and recovering from corrupted JSON. */
export function safeLoadBooks(storage) {
  try {
    if (!storage || typeof storage.getItem !== 'function') {
      return DEFAULT_BOOKS.slice();
    }
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BOOKS.slice();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Stored catalog data is not an array.');
    }
    return parsed;
  } catch (err) {
    logSystemError('safeLoadBooks', err);
    return DEFAULT_BOOKS.slice();
  }
}

/** Safely persist books to storage without crashing if storage is unavailable. */
export function safeSaveBooks(storage, books) {
  try {
    if (!storage || typeof storage.setItem !== 'function') return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(books));
    return true;
  } catch (err) {
    logSystemError('safeSaveBooks', err);
    return false;
  }
}
