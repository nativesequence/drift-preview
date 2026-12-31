import { CAMERA_MODES } from './camera.js'
import { SENSITIVITY_PRESETS } from './haptics.js'

// A plan view of the current realm. Only mounted in the open navigation dialog.
// Buttons and their list counterparts use the same selection and flight actions.
const el = (tag, cls, text) => {
    const node = document.createElement(tag)
    node.className = cls
    if (text) node.textContent = text
    return node
}

function button(cls, label, run) {
    const b = el('button', cls, label)
    b.type = 'button'
    b.onclick = run
    return b
}

export function chartPoints(locations, ship) {
    const bounds = axis => {
        const coords = locations.map(loc => loc.p[axis])
        const lo = Math.min(...coords), hi = Math.max(...coords)
        return { mid: (lo + hi) / 2, size: hi - lo }
    }
    const x = bounds('x'), z = bounds('z')
    // Keep destinations legible if a pilot has travelled far beyond the sector.
    const k = 81 / Math.max(1, x.size, z.size)
    function project(p) {
        const dx = (p.x - x.mid) * k, dy = (p.z - z.mid) * k
        const overflow = Math.max(1, Math.abs(dx) / 46, Math.abs(dy) / 46)
        return [50 + dx / overflow, 50 + dy / overflow]
    }
    const points = locations.map(loc => project(loc.p))
    return { points, origin: project(ship) }
}

export function showChart(body, {
    locations, selected, pilot, yaw, fly, actions, controls, region, transit, share, visited
}) {
    const root = el('div', 'star-chart')
    const tabs = el('div', 'chart-tabs')
    const map = el('div', 'course-map')
    const list = el('div', 'course-list')
    const details = el('section', 'course-details')
    const name = el('strong', 'course-name')
    const meta = el('small', 'course-meta')
    const hint = el('p', 'course-hint')
    const go = button('course-go', 'Fly here ↗', () => fly(current))
    const link = button('course-link', 'Share', () => share(current, link))
    const actionBar = el('div', 'course-actions')
    actionBar.append(go, link)
    details.append(meta, name, hint, actionBar)
    const course = el('section', 'course')
    course.append(map, list, details)
    const options = el('div', 'chart-options')
    const kit = el('div', 'chart-kit')
    for (const [title, sub, run] of actions) {
        const b = button('row', '', run)
        b.append(el('small', '', sub), el('span', 'row-title', title), el('span', 'row-badge', '↗'))
        kit.append(b)
    }
    const guide = el('p', 'panel-desc')
    guide.textContent = matchMedia('(pointer: coarse)').matches
        ? 'Drag to steer or leave autopilot. Hold Drift to slide, then release for a boost. Hold Warp to accelerate. In Photo Orbit, drag to look around and pinch to zoom.'
        : 'Drag or use WASD to steer. Hold Shift to warp. Hold C to slide, then release for a boost. Steer to cancel autopilot. V changes the view, J opens the archive and K opens the camera studio.'
            + (region === 'meridian' ? ' Space fires, E launches a missile and R rebuilds the Monolith.' : '')
    options.append(guide)
    controls(options)
    const panes = [course, kit, options]
    function switchPane(i) {
        panes.forEach((pane, j) => {
            pane.hidden = j !== i
            tabs.children[j].setAttribute('aria-pressed', String(j === i))
        })
    }
    ;['Map', 'Activities', 'Controls'].forEach((label, i) => {
        tabs.append(button('', label, () => switchPane(i)))
    })
    root.append(tabs)
    if (transit) {
        const realms = el('div', 'chart-realms')
        for (const [id, title] of [['meridian', 'Meridian'], ['porcelain', 'Porcelain'], ['ink', 'Ink Sea']]) {
            const b = button('', title, () => transit(id))
            b.disabled = region === id
            realms.append(b)
        }
        course.prepend(realms)
    }
    root.append(...panes)
    body.replaceChildren(root)
    switchPane(0)

    const { points, origin } = chartPoints(locations, pilot)
    const [sx, sy] = origin
    const plot = el('div', 'plot')
    map.append(plot)
    plot.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width=".25">
        <circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="34"/>
        <circle cx="50" cy="50" r="20"/><path d="M50 0V100M0 50H100"/>
      </g>
      <line x1="${sx}" y1="${sy}" stroke="#c7da58" stroke-width=".55" stroke-dasharray="1 1"/>
      <path transform="translate(${sx},${sy}) rotate(${-yaw * 180 / Math.PI})" fill="#f1eee7" d="M0 -3L2.1 2.5L0 1.5L-2.1 2.5Z"/>
    </svg>`
    const line = plot.querySelector('line')
    let current = selected
    const pairs = locations.map((loc, i) => {
        const [x, y] = points[i]
        const label = region === 'orbit' ? loc.edition.match(/\d{3}/)?.[0] || (loc.id === 'museum-gallery' ? 'TU' : 'SA') : String(i + 1).padStart(2, '0')
        const pin = button('chart-pin', label, () => select(i))
        pin.style.left = x + '%'
        pin.style.top = y + '%'
        pin.title = loc.name
        pin.setAttribute('aria-label', 'Select ' + loc.name)
        pin.tabIndex = -1
        plot.append(pin)
        const row = button('chart-destination', '', () => select(i))
        const status = visited(loc) ? '✓' : ''
        row.append(el('b', '', label), el('span', '', loc.name), el('i', '', status))
        list.append(row)
        return [row, pin]
    })
    function select(i) {
        current = i
        const loc = locations[i]
        pairs.forEach((pair, j) => pair.forEach(b => b.setAttribute('aria-pressed', String(i === j))))
        line.setAttribute('x2', points[i][0])
        line.setAttribute('y2', points[i][1])
        meta.textContent = loc.edition + ' · ' + Math.round(pilot.distanceTo(loc.p)) + ' m'
        name.textContent = loc.name
        hint.textContent = loc.subtitle
        link.textContent = 'Share'
    }
    select(selected)
    body.closest('dialog').scrollTop = 0
}

// A local path would disclose a file name and cannot be opened by another pilot.
export function shareBase(surface) {
    const orbit = surface === 'orbit'
    if (location.protocol === 'file:' || document.documentElement.dataset.portable === '1') {
        return new URL(orbit ? '/orbit/' : '/exhibitions/drift/', 'https://thingsunimagined.com')
    }
    if (document.documentElement.dataset.standalone === '1') {
        return new URL(orbit ? './index.html' : './surface.html', location.href)
    }
    return new URL(orbit ? '/orbit/' : '/exhibitions/drift/', location.origin)
}

// Keep shared links portable. Never forward custom relay addresses or debug flags.
export async function shareCourse(params, button) {
    const url = shareBase(params.station ? 'orbit' : 'drift')
    url.search = new URLSearchParams(params)
    const room = new URLSearchParams(location.search).get('room')
    if (room && /^[\w-]{1,24}$/.test(room)) url.searchParams.set('room', room)
    try {
        if (navigator.share) await navigator.share({ title: 'DRIFT · Things Unimagined', url: url.href })
        else {
            await navigator.clipboard.writeText(url.href)
            button.textContent = 'Copied'
        }
    } catch (e) {
        if (e.name !== 'AbortError') window.prompt('Copy flight link', url.href)
    }
}

export function appendControls(container, { camera, selectCamera, prefs, kinematics, audio, resolution }) {
    const box = el('div', 'settings-block')
    function choices(title, entries, current, apply) {
        const row = el('div', 'skin-grid')
        function update() {
            for (const b of row.children) {
                if (!b.value) continue
                const selected = b.value === current()
                b.classList.toggle('active', selected)
                b.setAttribute('aria-pressed', String(selected))
            }
        }
        for (const { id, label } of entries) {
            const b = button('skin-chip', label, () => { apply(id); update() })
            b.value = id
            row.append(b)
        }
        update()
        box.append(el('small', '', title), row)
        return row
    }
    choices('Camera view (V)', CAMERA_MODES, () => camera.mode, id => selectCamera(id, true))
    const steering = choices('Steering sensitivity', SENSITIVITY_PRESETS, () => prefs.sensitivityId,
        id => kinematics.setSensitivity(prefs.setSensitivity(id).mult))
    if (prefs.hapticsSupported) {
        const haptics = button('skin-chip', 'Haptics', () => {
            prefs.toggleHaptics()
            updateHaptics()
        })
        function updateHaptics() {
            haptics.classList.toggle('active', prefs.hapticsEnabled)
            haptics.setAttribute('aria-pressed', String(prefs.hapticsEnabled))
        }
        steering.append(haptics)
        updateHaptics()
    }
    choices('Camera motion & impact effects', [
        { id: 'system', label: 'System' }, { id: 'reduced', label: 'Reduced' }, { id: 'full', label: 'Full' }
    ], () => prefs.motionMode, id => prefs.setMotion(id))
    choices('Render resolution', [
        { id: 'auto', label: 'Adaptive' }, { id: 'economy', label: 'Economy' }, { id: 'full', label: 'Full' }
    ], () => resolution.mode, id => resolution.setMode(id))
    const level = el('label', 'flight-volume')
    const slider = el('input', '')
    slider.type = 'range'
    slider.min = 0
    slider.max = 100
    slider.value = Math.round(audio.volume * 100)
    const value = el('output', '', slider.value + '%')
    slider.oninput = () => {
        audio.setVolume(slider.valueAsNumber / 100)
        value.value = slider.value + '%'
    }
    level.append(el('small', '', 'Volume'), slider, value)
    box.append(level)
    container.append(box)
}
