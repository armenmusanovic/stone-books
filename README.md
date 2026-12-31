# Stone Books

![CI](https://github.com/armenmusanovic/stone-books/actions/workflows/ci.yml/badge.svg)

A small web app. The Node backend has an endpoint `GET /api/books` that calls the public
[Open Library](https://openlibrary.org/developers/api) search API, cleans the answer and returns JSON.
The page (`public/index.html`) calls our endpoint and shows the books. It does not show weather.

- **Live app:** https://stone-books-production.up.railway.app
- **Repository:** https://github.com/armenmusanovic/stone-books

## Endpoints

| Method and path | What it does |
|---|---|
| `GET /` | the page |
| `GET /api/books?q=granite&limit=5` | JSON: `{ "count": 5, "books": [{ "title", "author", "year" }] }` |
| `GET /health` | `{ "status": "ok" }` |

If Open Library is not reachable the endpoint answers `502` with a generic message.

## Run locally

```bash
node src/server.js        # or: npm start
# open http://localhost:3000
```

Requires Node 20 or newer. There are no dependencies to install.

## Tests

```bash
npm test
```

The tests use the built-in `node:test` runner. They cover the URL builder, the data cleaning,
the API call (with a fake `fetch`, so no network is used) and the endpoint itself.

## CI and deployment

- GitHub Actions (`.github/workflows/ci.yml`) runs `npm test` on every push to `main`.
- The hosting platform deploys only after CI passes (Railway: *Wait for CI*, Render: *After CI Checks Pass*).
- **A red run that was not deployed:** https://github.com/armenmusanovic/stone-books/actions/runs/52985286924

## Secrets

There are no secrets in this repository. Open Library needs no API key. If a key is ever needed,
it goes into the environment variables of the hosting platform, never into the code.


