// Serves the packed worker locally for testing:  node tccn/site/serve.mjs [port]
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { default: w } = await import(pathToFileURL(path.join(HERE, '_worker.js')).href + '?t=' + Date.now());
const port = +process.argv[2] || 8788;
http.createServer(async (req, res) => {
  const r = await w.fetch(new Request('http://localhost:' + port + req.url, { method: req.method }));
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, () => console.log('http://localhost:' + port));
