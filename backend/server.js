const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const DIST_DIR = path.join(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
};

// In-memory donation log
const donations = [];

function serveStatic(req, res) {
  let filePath = path.join(DIST_DIR, req.url === '/' ? 'index.html' : req.url);

  // Remove query strings
  filePath = filePath.split('?')[0];

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback → index.html
      fs.readFile(path.join(DIST_DIR, 'index.html'), (err2, html) => {
        if (err2) {
          res.writeHead(500);
          res.end('Server Error');
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(html);
        }
      });
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); } catch { resolve({}); }
    });
  });
}

function sendJSON(res, status, data) {
  const json = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(json);
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const method = req.method;

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  // API Routes
  if (url.startsWith('/api/')) {
    // POST /api/donate
    if (url === '/api/donate' && method === 'POST') {
      const body = await parseBody(req);
      const donation = {
        id: Date.now(),
        amount: body.amount || 0,
        name: body.name || 'אנונימי',
        message: body.message || '',
        timestamp: new Date().toISOString(),
      };
      donations.push(donation);
      console.log(`💰 תרומה חדשה: ₪${donation.amount} מ-${donation.name}`);
      return sendJSON(res, 200, { success: true, message: 'תודה על תרומתך!', donation });
    }

    // GET /api/donations
    if (url === '/api/donations' && method === 'GET') {
      return sendJSON(res, 200, { donations: donations.slice(-20) });
    }

    // GET /api/stats
    if (url === '/api/stats' && method === 'GET') {
      const total = donations.reduce((sum, d) => sum + (d.amount || 0), 0);
      return sendJSON(res, 200, {
        totalDonations: donations.length,
        totalAmount: total,
        dogs: { guideDogs: 47, ptsdDogs: 23, therapyDogs: 31 },
      });
    }

    return sendJSON(res, 404, { error: 'Not found' });
  }

  // Static files
  serveStatic(req, res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🐕 מרכז ישראלי לכלבי נחייה - שרת פעיל על http://0.0.0.0:${PORT}`);
});
