'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { estimateBuilding } = require('./lighting');

const MAX_BODY_BYTES = 64 * 1024;
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/records.js', ['records.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};

function send(response, status, value, extra = {}) {
  response.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8', ...extra });
  response.end(JSON.stringify(value));
}

function createServer(calculate = estimateBuilding) {
  return http.createServer((request, response) => {
    const pathname = request.url.split('?')[0];
    const allowed = pathname === '/api/estimate' ? 'POST' :
      (pathname === '/api/inventory' || files.has(pathname) ? 'GET' : null);
    if (!allowed) return send(response, 404, { error: 'Not found.' });
    if (request.method !== allowed) return send(response, 405, { error: `Only ${allowed} is supported.` }, { Allow: allowed });
    if (pathname === '/api/inventory') {
      return fs.readFile(path.join(__dirname, 'data', 'building.json'), (error, body) => {
        if (error) return send(response, 500, { error: 'Cannot load example inventory.' });
        try { send(response, 200, JSON.parse(body)); }
        catch { send(response, 500, { error: 'Cannot load example inventory.' }); }
      });
    }
    if (pathname === '/api/estimate') {
      const chunks = [];
      let size = 0;
      let tooLarge = false;
      request.on('data', chunk => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          if (!tooLarge) send(response, 413, { error: 'Request body is too large.' });
          tooLarge = true;
          chunks.length = 0;
        } else if (!tooLarge) chunks.push(chunk);
      });
      request.on('end', () => {
        if (tooLarge) return;
        try {
          const inventory = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          const result = calculate(inventory);
          const values = [...result.zones, result.total];
          if (values.some(item => Object.entries(item).some(([key, value]) => key !== 'name' && value !== null && !Number.isFinite(value)))) {
            throw new Error('Calculation exceeds the supported numeric range.');
          }
          send(response, 200, result);
        } catch (error) {
          send(response, 400, { error: error instanceof SyntaxError ? 'Invalid JSON body.' : error.message });
        }
      });
      return;
    }
    const [file, type] = files.get(pathname);
    fs.readFile(path.join(__dirname, 'public', file), (error, body) => {
      if (error) return send(response, 500, { error: 'Cannot load application asset.' });
      response.writeHead(200, { ...headers, 'Content-Type': type });
      response.end(body);
    });
  });
}

module.exports = { createServer, MAX_BODY_BYTES };

if (require.main === module) {
  const rawPort = process.env.PORT || '3000';
  if (!/^\d+$/.test(rawPort) || Number(rawPort) > 65535) {
    console.error('PORT must be an integer from 0 to 65535.');
    process.exitCode = 1;
  } else {
    const server = createServer();
    server.on('error', error => { console.error(`Cannot start estimator: ${error.message}`); process.exitCode = 1; });
    server.listen(Number(rawPort), '127.0.0.1', () => {
      console.log(`Lighting Energy Estimator: http://127.0.0.1:${server.address().port}`);
      console.log('After editing lighting.js, stop the server with Ctrl+C and run npm start again.');
    });
  }
}
