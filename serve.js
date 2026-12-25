// Tiny local server: node serve.js, then open http://127.0.0.1:5173
const http = require('http');
const fs = require('fs');
const path = require('path');

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const name = url === '/' ? 'index.html' : url.slice(1);
  // Only serve the page, its styles and the game scripts.
  if (!/^(index\.html|phone\.html|style\.css|src\/[\w-]+\.js)$/.test(name)) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(__dirname, name), (err, data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(name)], 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'));
