'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSearchUrl, normalizeBooks, fetchBooks, DEFAULT_QUERY, MAX_LIMIT } = require('../src/books');
const { createServer } = require('../src/server');

test('buildSearchUrl encodes the query and sets the limit', () => {
  const url = new URL(buildSearchUrl('dry stone walls', 5));
  assert.equal(url.hostname, 'openlibrary.org');
  assert.equal(url.searchParams.get('q'), 'dry stone walls');
  assert.equal(url.searchParams.get('limit'), '5');
});

test('buildSearchUrl falls back to the default query and clamps the limit', () => {
  const blank = new URL(buildSearchUrl('   ', 1000));
  assert.equal(blank.searchParams.get('q'), DEFAULT_QUERY);
  assert.equal(blank.searchParams.get('limit'), String(MAX_LIMIT));

  const tooSmall = new URL(buildSearchUrl('x', -3));
  assert.equal(tooSmall.searchParams.get('limit'), '1');
});

test('normalizeBooks keeps title, first author and year, and fills gaps', () => {
  const books = normalizeBooks({
    docs: [
      { title: 'The Stonemason', author_name: ['A. Mason', 'B. Other'], first_publish_year: 1999 },
      { title: 'No Author Book' },
      { title: '   ' },
      null,
    ],
  });
  assert.deepEqual(books, [
    { title: 'The Stonemason', author: 'A. Mason', year: 1999 },
    { title: 'No Author Book', author: 'Unknown author', year: null },
  ]);
  assert.deepEqual(normalizeBooks(undefined), []);
});

test('fetchBooks returns normalized data and throws when the API fails', async () => {
  const ok = async () => ({ ok: true, json: async () => ({ docs: [{ title: 'Granite', author_name: ['C. Cutter'] }] }) });
  assert.deepEqual(await fetchBooks('granite', 3, ok), [{ title: 'Granite', author: 'C. Cutter', year: null }]);

  const bad = async () => ({ ok: false, status: 503, json: async () => ({}) });
  await assert.rejects(() => fetchBooks('granite', 3, bad), /503/);
});

test('GET /api/books returns JSON from our backend, and 502 when upstream fails', async () => {
  const goodFetch = async () => ({ ok: true, json: async () => ({ docs: [{ title: 'Marble', author_name: ['D. Sculptor'], first_publish_year: 2001 }] }) });
  const server = createServer(goodFetch);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/books?q=marble`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\/json/);
    const body = await res.json();
    assert.equal(body.count, 1);
    assert.equal(body.books[0].title, 'Marble');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  const failingServer = createServer(async () => { throw new Error('network down'); });
  await new Promise((resolve) => failingServer.listen(0, resolve));
  const failPort = failingServer.address().port;
  const originalError = console.error;
  console.error = () => {};
  try {
    const res = await fetch(`http://127.0.0.1:${failPort}/api/books`);
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: 'Could not load books right now.' });
  } finally {
    console.error = originalError;
    await new Promise((resolve) => failingServer.close(resolve));
  }
});

