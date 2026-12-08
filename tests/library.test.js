import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearErrorHistory,
  computeStats,
  DEFAULT_BOOKS,
  escapeHtml,
  filterBooks,
  getErrorHistory,
  logSystemError,
  safeLoadBooks,
  safeSaveBooks,
  validateBookInput,
} from '../src/libraryLogic.js';

describe('Book Input Validation', () => {
  it('accepts and trims valid book entries', () => {
    const res = validateBookInput({
      title: '  The Pragmatic Programmer  ',
      author: '  Andrew Hunt  ',
      isbn: '978-0201616224',
      category: 'Computer Science',
    });

    assert.deepEqual(res, {
      title: 'The Pragmatic Programmer',
      author: 'Andrew Hunt',
      isbn: '978-0201616224',
      category: 'Computer Science',
    });
  });

  it('rejects invalid titles, authors, ISBNs, and categories', () => {
    assert.throws(() => validateBookInput(null), TypeError);
    assert.throws(
      () => validateBookInput({ title: 'A', author: 'Author', isbn: '978-0132350884', category: 'Fiction' }),
      RangeError,
    );
    assert.throws(
      () => validateBookInput({ title: 'Book', author: 'A', isbn: '978-0132350884', category: 'Fiction' }),
      RangeError,
    );
    assert.throws(
      () => validateBookInput({ title: 'Book', author: 'Author', isbn: 'bad-isbn', category: 'Fiction' }),
      RangeError,
    );
    assert.throws(
      () => validateBookInput({ title: 'Book', author: 'Author', isbn: '978-0132350884', category: 'Poetry' }),
      RangeError,
    );
  });
});

describe('Real-Time Filtering & Stats', () => {
  it('filters by status, category, and search query', () => {
    const res = filterBooks(DEFAULT_BOOKS, {
      status: 'available',
      category: 'Computer Science',
      query: 'clean',
    });
    assert.equal(res.length, 1);
    assert.equal(res[0].id, 'b1');
  });

  it('rejects invalid status filters and non-array collections', () => {
    assert.throws(() => filterBooks('invalid', {}), TypeError);
    assert.throws(() => filterBooks(DEFAULT_BOOKS, { status: 'archived' }), RangeError);
  });

  it('computes accurate catalog stats', () => {
    const stats = computeStats(DEFAULT_BOOKS);
    assert.deepEqual(stats, {
      total: 4,
      available: 2,
      borrowed: 1,
      overdue: 1,
      borrowedPct: 50,
    });
  });
});

describe('Resilient Error Handling & Logging', () => {
  beforeEach(() => {
    clearErrorHistory();
  });

  it('recovers from corrupted localStorage JSON without crashing and logs error', () => {
    const badStorage = {
      getItem: () => '{corrupted-json',
    };
    const loaded = safeLoadBooks(badStorage);
    assert.equal(loaded.length, DEFAULT_BOOKS.length);
    assert.equal(getErrorHistory().length, 1);
    assert.equal(getErrorHistory()[0].context, 'safeLoadBooks');
  });

  it('handles storage write errors gracefully and escapes HTML', () => {
    const throwingStorage = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    assert.equal(safeSaveBooks(throwingStorage, DEFAULT_BOOKS), false);
    assert.equal(getErrorHistory()[0].context, 'safeSaveBooks');
    logSystemError('manual', 'test');
    assert.equal(getErrorHistory().length, 2);
    assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
  });
});
