// Standalone build script for Things Unimagined · DRIFT.
// Bundles flight/main.js -> orbit.js and flight/meridian.js -> meridian.js,
// and copies web/ static files to the repo root (or dist/ when --dist is passed).
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const outDir = process.argv.includes('--dist') ? path.join(ROOT, 'dist') : ROOT
fs.mkdirSync(outDir, { recursive: true })

// Copy static shell files from web/ -> outDir
for (const name of ['index.html', 'surface.html', 'orbit.css', 'aperture.svg', 'LICENSE.md']) {
    const src = path.join(ROOT, 'web', name)
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(outDir, name))
}

// Resolve rolldown CLI from local node_modules or fallback to upstream/node_modules
const rolldownCandidates = [
    path.join(ROOT, 'node_modules/rolldown/bin/cli.mjs'),
    path.join(ROOT, 'upstream/node_modules/rolldown/bin/cli.mjs')
]
const rolldown = rolldownCandidates.find(p => fs.existsSync(p))
if (!rolldown) {
    console.error('rolldown not found. Run `npm install` first.')
    process.exit(1)
}

execFileSync('node', [rolldown, path.join(ROOT, 'flight/main.js'), '--format', 'esm', '--file', path.join(outDir, 'orbit.js'), '--minify'], { stdio: 'inherit', cwd: ROOT })
execFileSync('node', [rolldown, path.join(ROOT, 'flight/meridian.js'), '--format', 'esm', '--file', path.join(outDir, 'meridian.js'), '--minify'], { stdio: 'inherit', cwd: ROOT })
console.log(`Built DRIFT (orbit.js + meridian.js) -> ${outDir}`)
