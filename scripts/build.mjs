// Build script for Things Unimagined · Orbital Atlas and DRIFT MONOLITH.
// Bundles flight/main.js -> orbit.js and flight/meridian.js -> meridian.js.
//
//   node scripts/build.mjs --museum <things-unimagined/public>
//       The museum build (what thingsunimagined.com serves): writes orbit/{index.html,orbit.css,orbit.js}
//       and exhibitions/drift/{index.html,meridian.js} from web/museum/ into that folder.
//   node scripts/build.mjs [--dist]
//       The old standalone GitHub Pages layout (repo root, or dist/): web/* beside orbit.js and meridian.js.
//       DRIFT transits stay relative and other exhibition links on this
//       layout lead to the museum.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const museumArg = process.argv.indexOf('--museum')
const museum = museumArg >= 0 ? path.resolve(process.argv[museumArg + 1] || '') : null
if (museum && !fs.existsSync(path.join(museum, 'orbit')) ) {
    console.error(`--museum needs the things-unimagined public/ folder (no orbit/ in ${museum})`)
    process.exit(1)
}
const outDir = museum ? path.join(museum, 'orbit') : process.argv.includes('--dist') ? path.join(ROOT, 'dist') : ROOT
const meridianDir = museum ? path.join(museum, 'exhibitions/drift') : outDir
fs.mkdirSync(outDir, { recursive: true })
fs.mkdirSync(meridianDir, { recursive: true })

if (museum) {
    fs.copyFileSync(path.join(ROOT, 'web/museum/orbit/index.html'), path.join(outDir, 'index.html'))
    fs.copyFileSync(path.join(ROOT, 'web/museum/drift/index.html'), path.join(meridianDir, 'index.html'))
} else {
    // Copy static shell files from web/ -> outDir
    for (const name of ['index.html', 'surface.html', 'aperture.svg', 'LICENSE.md']) {
        const src = path.join(ROOT, 'web', name)
        if (fs.existsSync(src)) fs.copyFileSync(src, path.join(outDir, name))
    }
}

const styles = [museum ? 'museum/orbit/orbit.css' : 'orbit.css', 'flight.css']
fs.writeFileSync(path.join(outDir, 'orbit.css'), styles.map(file =>
    fs.readFileSync(path.join(ROOT, 'web', file), 'utf8')).join('\n'))
if (process.argv.includes('--dist') && !museum) {
    fs.cpSync(path.join(ROOT, 'fonts'), path.join(outDir, 'fonts'), { recursive: true })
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
execFileSync('node', [rolldown, path.join(ROOT, 'flight/meridian.js'), '--format', 'esm', '--file', path.join(meridianDir, 'meridian.js'), '--minify'], { stdio: 'inherit', cwd: ROOT })
execFileSync('node', [rolldown, path.join(ROOT, 'flight/physics-rapier.js'), '--format', 'esm', '--file', path.join(meridianDir, 'rapier-physics.js'), '--minify'], { stdio: 'inherit', cwd: ROOT })
console.log(museum ? `Built the Orbital Atlas -> ${outDir} and DRIFT MONOLITH (+ lazy rapier-physics.js) -> ${meridianDir}` : `Built DRIFT (orbit.js + meridian.js + rapier-physics.js) -> ${outDir}`)
