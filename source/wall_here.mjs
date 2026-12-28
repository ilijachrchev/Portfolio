// The website on this computer. The form only pretends here: it says thank you, and nothing is saved or mailed
import http from 'node:http'
import zlib from 'node:zlib' // packed on the way, like on the real server
// everything else comes from the builder behind it
export const serve = (port, behind) => http.createServer((req, res) => {
  if (req.url === '/wall/sew') { req.resume(); res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}') }
  const p = http.request({ host: '127.0.0.1', port: behind, path: req.url, method: req.method, headers: req.headers }, r => { const h = { ...r.headers }; if (r.statusCode === 200 && /text|javascript/.test(h['content-type'] || '') && !/event-stream/.test(h['content-type']) && /gzip/.test(req.headers['accept-encoding'] || '')) { delete h['content-length']; h['content-encoding'] = 'gzip'; res.writeHead(200, h); r.pipe(zlib.createGzip()).pipe(res) } else { res.writeHead(r.statusCode, h); r.pipe(res) } }); p.on('error', () => { res.writeHead(502); res.end() }); req.pipe(p)
}).listen(port)
