import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
const hash = createHash('sha256')
const assets = files
  .map((f) => {
    const path = (f.parentPath + '/' + f.name).replaceAll('\\', '/')
    hash.update(path).update(readFileSync(path))
    return './' + path.split('dist/').pop()
  })
  .sort()
const sw = readFileSync('scripts/service-worker.js', 'utf8')
const id = hash.update(sw).digest('hex').slice(0, 12)
writeFileSync(
  'dist/sw.js',
  sw.replace('VERSION_HASH', id).replace('/*ASSETS*/[]', JSON.stringify(assets)),
)
console.log('Offline cache', id, assets.length, 'files')
