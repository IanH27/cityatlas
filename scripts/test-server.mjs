// Serve only built files, under a project subpath like GitHub Pages.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (!path.startsWith('/cityatlas/')) return res.writeHead(404).end()
  const file = path.slice(11) || 'index.html'
  try {
    const bytes = await readFile('dist/' + file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
    res.end(bytes)
  } catch {
    res.writeHead(404).end()
  }
}).listen(4197, '127.0.0.1')
