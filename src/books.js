'use strict';

const BASE_URL = 'https://openlibrary.org/search.json';
const DEFAULT_QUERY = 'stone masonry';
const MAX_LIMIT = 20;
const DEFAULT_LIMIT = 10;

// Builds the Open Library search URL. Pure function, easy to test.
function buildSearchUrl(query, limit) {
  const q = typeof query === 'string' && query.trim() !== '' ? query.trim() : DEFAULT_QUERY;

  let n = Number.parseInt(limit, 10);
  if (!Number.isFinite(n)) n = DEFAULT_LIMIT;
  n = Math.min(Math.max(n, 1), MAX_LIMIT);

  const params = new URLSearchParams({
    q,
    limit: String(n),
    fields: 'title,author_name,first_publish_year',
  });
  return `${BASE_URL}?${params.toString()}`;
}

// Turns the raw Open Library answer into the small shape our page needs.
function normalizeBooks(raw) {
  const docs = raw && Array.isArray(raw.docs) ? raw.docs : [];
  return docs
    .filter((d) => d && typeof d.title === 'string' && d.title.trim() !== '')
    .map((d) => ({
      title: d.title.trim(),
      author:
        Array.isArray(d.author_name) && d.author_name.length > 0
          ? d.author_name[0]
          : 'Unknown author',
      year: Number.isInteger(d.first_publish_year) ? d.first_publish_year : null,
    }));
}

// Calls the public API. fetchImpl is injectable so tests never touch the network.
async function fetchBooks(query, limit, fetchImpl = fetch) {
  const url = buildSearchUrl(query, limit);
  const response = await fetchImpl(url, {
    headers: { 'User-Agent': 'stone-books-lab/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Open Library answered with status ${response.status}`);
  }
  return normalizeBooks(await response.json());
}

module.exports = { buildSearchUrl, normalizeBooks, fetchBooks, DEFAULT_QUERY, MAX_LIMIT };
