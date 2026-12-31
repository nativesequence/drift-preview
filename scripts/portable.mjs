// Run after the standalone build. Usage: node scripts/portable.mjs [output.html]
// Keep the two worlds and Rapier as independent modules, even inside one file.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = path.resolve(process.argv[2] || path.join(root, 'dist/DRIFT.html'))
if (process.argv.length > 3 || !/\.html$/i.test(output)) {
    throw new Error('Usage: node scripts/portable.mjs [output.html]')
}
if (['index.html', 'surface.html', 'web/index.html', 'web/surface.html'].some(file => path.join(root, file) === output)) {
    throw new Error('Choose a different output file to preserve the standalone pages.')
}

const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const data = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`
const emblem = data('aperture.svg', 'image/svg+xml')
const css = read('orbit.css').replaceAll('./fonts/Pally-Medium.woff2', data('fonts/Pally-Medium.woff2', 'font/woff2'))
if (/url\((?!\s*['"]?data:)|@import|<\/style/i.test(css)) throw new Error('Unexpected asset in orbit.css')

function page(file, name) {
    const html = read(file).replaceAll('./aperture.svg', emblem)
        .replaceAll('href="./index.html"', 'href="?view=orbit"')
        .replaceAll('href="./surface.html"', 'href="?view=meridian"')
    const [head, tail] = html.split('<body>')
    const [body, end] = (tail || '').split(`<script type="module" src="./${name}.js"></script>`)
    const metadata = head.match(/<title>.*?<\/title>\s*<meta name="description"[^>]+>/s)?.[0]
    if (!end || !metadata || !head.includes('data-standalone="1"') ||
        !head.includes('<link rel="stylesheet" href="./orbit.css">') ||
        /(?:src|href)=["'](?!data:|\?)|<script/i.test(body)) throw new Error(`Unexpected standalone shell in ${file}`)
    return {
        head,
        template: `<template id="${name}-page">${body}</template>`,
        metadata
    }
}

function inert(id, source) {
    // HTML treats a closing script tag inside a JS string as markup. Fail closed
    // if a future bundle contains one, without changing minified JS semantics.
    if (/<\/script|<!--/i.test(source)) throw new Error(`Unsafe HTML delimiter in ${id}`)
    return `<script type="text/plain" id="${id}">${source}</script>`
}

const meridian = page('surface.html', 'meridian')
const orbit = page('index.html', 'orbit')
const head = meridian.head.replace('data-standalone="1"', 'data-standalone="1" data-portable="1"')
    .replace('<link rel="stylesheet" href="./orbit.css">', () => `<style>${css}</style>`)
const main = read('meridian.js')
if (!main.includes('drift-rapier')) throw new Error('Run npm run build to refresh the standalone bundles.')
const licenses = [
    'DRIFT · Things Unimagined', read('LICENSE.md'),
    'Pally Medium · Copyright 2017-2021 Indian Type Foundry. All rights reserved. https://fontshare.com/terms',
    ...['three', '@dimforge/rapier3d-compat'].flatMap(pkg => [
        `${pkg} ${JSON.parse(read(`node_modules/${pkg}/package.json`)).version}`,
        read(`node_modules/${pkg}/LICENSE`)
    ])
].join('\n\n')

const html = `${head}<body>
${meridian.template}
${orbit.template}
<template id="orbit-metadata">${orbit.metadata}</template>
${inert('drift-licenses', licenses)}
${inert('drift-rapier', read('rapier-physics.js'))}
${inert('meridian-module', main)}
${inert('orbit-module', read('orbit.js'))}
<script>
    const view = new URLSearchParams(location.search).get('view') === 'orbit' ? 'orbit' : 'meridian'
    if (view === 'orbit') {
        for (const selector of ['title', 'meta[name="description"]']) {
            document.head.querySelector(selector).replaceWith(
                document.getElementById('orbit-metadata').content.querySelector(selector))
        }
    }
    const script = document.createElement('script')
    script.type = 'module'
    script.textContent = document.getElementById(view + '-module').textContent
    const content = document.getElementById(view + '-page').content
    const licenses = document.getElementById('drift-licenses')
    if (view === 'meridian') content.append(document.getElementById('drift-rapier'))
    document.body.replaceChildren(content, licenses, script)
</script>
</body>
</html>
`
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, html)
console.log(`Built DRIFT MONOLITH and Orbital Atlas in ${output} (${Buffer.byteLength(html)} bytes)`)
