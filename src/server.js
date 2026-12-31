'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { fetchBooks } = require('./books');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

// fetchImpl is injectable so tests can run the whole server without the network.
function createServer(fetchImpl = fetch) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { status: 'ok' });
    }

    if (req.method === 'GET' && url.pathname === '/api/books') {
      try {
        const books = await fetchBooks(
          url.searchParams.get('q'),
          url.searchParams.get('limit'),
          fetchImpl
        );
        return sendJson(res, 200, { count: books.length, books });
      } catch (err) {
        // Generic message to the client, details only in the server log.
        console.error('Upstream error:', err.message);
        return sendJson(res, 502, { error: 'Could not load books right now.' });
      }
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      const file = path.join(PUBLIC_DIR, 'index.html');
      return fs.readFile(file, (err, data) => {
        if (err) return sendJson(res, 500, { error: 'Page not found.' });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(data);
      });
    }

    return sendJson(res, 404, { error: 'Not found' });
  });
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createServer().listen(port, () => console.log(`Listening on port ${port}`));
}

module.exports = { createServer };
