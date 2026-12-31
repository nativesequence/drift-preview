import { HULLS } from './achievements.js'
import { createShip, disposeShip } from './ship.js'

// Width and height at the focal plane in metres. In portrait the long
// axis of each vessel runs diagonally across the available space.
const frames = {
    interceptor: { yaw: 2.05, width: 8.55, vertical: 5.35, height: 11.25 },
    glider: { yaw: 2.05, width: 9.85, vertical: 5.92, height: 12.9 },
    dart: { yaw: 2.26, width: 8.25, vertical: 6.54, height: 10.1 }
}

// This scene borrows the flight renderer. A preview has no pilot, passport,
// network presence or inventory, so inspecting an unearned hull is safe.
function studio(T) {
    const scene = new T.Scene()
    const key = new T.DirectionalLight(0xffedd3, 2.25)
    key.position.set(4, 6, -5)
    const rim = new T.DirectionalLight(0x96d1ff, 3.7)
    rim.position.set(-3, 1, 2)
    scene.add(key, rim, new T.HemisphereLight(0xe1ecff, 0xd3a366, 1.05))

    // A sparse sky behind the object, kept out of the reflection probe.
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    const ctx = canvas.getContext('2d')
    const sky = ctx.createRadialGradient(512, 442, 22, 512, 476, 660)
    sky.addColorStop(0, '#293847')
    sky.addColorStop(.62, '#101924')
    sky.addColorStop(1, '#07090d')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 1024, 1024)
    let seed = 308
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 1800; i++) {
        const r = .4 + random() ** 6 * 1.15
        ctx.fillStyle = i % 4 ? '#d8eaff' : '#e3ba91'
        ctx.globalAlpha = .07 + random() ** 3 * .63
        ctx.fillRect(random() * 1024, random() * 1024, r, r)
    }
    scene.background = new T.CanvasTexture(canvas)
    scene.background.colorSpace = T.SRGBColorSpace
    return scene
}

export function createInspection(T, { renderer, panel, prefs, showPanelModal }) {
    const body = panel.querySelector('#panelBody')
    const title = panel.querySelector('#panelTitle')
    const edition = panel.querySelector('#panelEyebrow')
    const { clamp, damp } = T.MathUtils
    const lens = new T.PerspectiveCamera(30, 1, .1, 64)
    const target = new T.Vector3()
    const pose = new T.Vector3()
    const goal = new T.Vector3()
    const pointers = new Map()
    const focus = ['Airframe', 'Cockpit', 'Engines']
    let scene, ship, model, view, clock = 0, roll = 0
    let linked = false
    const stage = document.createElement('div')
    stage.className = 'inspection'
    const controls = document.createElement('div')
    controls.className = 'inspection-tools'
    const guide = document.createElement('small')
    guide.textContent = 'Drag to rotate · Scroll or pinch to zoom'
    controls.append(guide)

    function switcher(label, items, onSelect) {
        const row = document.createElement('div')
        row.setAttribute('role', 'group')
        row.setAttribute('aria-label', label)
        const buttons = items.map((item, i) => {
            const b = document.createElement('button')
            b.type = 'button'
            b.textContent = item
            b.onclick = () => onSelect(i)
            row.append(b)
            return b
        })
        controls.append(row)
        return index => buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index))
    }
    const aim = switcher('View', focus, compose)
    const pick = switcher('Vessel', HULLS.map(h => h.shortName), i => select(HULLS[i]))

    function compose(index) {
        view = index
        aim(index)
        if (view === 1) {
            target.set(0, .46, [-.65, -1.02, -1.18][model.index])
            goal.set(1.23, .52, 1)
        } else if (view === 2) {
            target.set(0, 0, 1.61)
            goal.set(.37, .31, 1)
        } else {
            target.set(0, 0, [-.34, -.61, -1.17][model.index])
            goal.set(frames[model.id].yaw, .43, 1)
        }
        pose.copy(goal)
    }

    function select(hull) {
        if (ship && model !== hull) {
            scene.remove(ship)
            disposeShip(ship)
            ship = null
        }
        model = hull
        if (!ship) {
            ship = createShip(T, { hullId: hull.id })
            scene.add(ship)
        }
        title.textContent = hull.name
        edition.textContent = 'DRIFT · VESSEL 0' + (1 + hull.index) + ' / 03'
        pick(hull.index)
        compose(view)
        if (linked) updateLink(hull.id)
    }

    function updateLink(id) {
        const url = new URL(location.href)
        if (id) url.searchParams.set('vessel', id)
        else url.searchParams.delete('vessel')
        try { history.replaceState(history.state, '', url) } catch {}
    }

    function rotate(dx, dy) {
        const c = Math.cos(roll), s = Math.sin(roll)
        goal.x -= c * dx - s * dy
        goal.y = clamp(goal.y + s * dx + c * dy, -1.47, 1.47)
    }
    function zoom(factor) {
        goal.z = clamp(goal.z * factor, .52, 3.5)
    }
    stage.onwheel = e => {
        e.preventDefault()
        zoom(Math.exp(-clamp(e.deltaY, -240, 240) * .0018))
    }
    stage.onpointerdown = e => {
        stage.setPointerCapture(e.pointerId)
        pointers.set(e.pointerId, e)
    }
    stage.onlostpointercapture = e => pointers.delete(e.pointerId)
    stage.onpointermove = e => {
        const prev = pointers.get(e.pointerId)
        if (!prev) return
        if (pointers.size === 1) {
            const scale = 4 / Math.min(innerWidth, innerHeight)
            rotate((e.clientX - prev.clientX) * scale, (e.clientY - prev.clientY) * scale)
        } else if (pointers.size === 2) {
            const other = [...pointers.values()].find(p => p !== prev)
            const distance = p => Math.max(10, Math.hypot(other.clientX - p.clientX, other.clientY - p.clientY))
            zoom(distance(e) / distance(prev))
        }
        pointers.set(e.pointerId, e)
    }
    function key(e) {
        switch (e.key) {
            case 'ArrowLeft': rotate(-.18, 0); break
            case 'ArrowRight': rotate(.18, 0); break
            case 'ArrowUp': rotate(0, .14); break
            case 'ArrowDown': rotate(0, -.14); break
            case '+': case '=': zoom(1.18); break
            case '-': zoom(1 / 1.18); break
            case '0': compose(view); break
            default: return
        }
        e.preventDefault()
    }

    function close() {
        pointers.clear()
        panel.removeEventListener('keydown', key)
        panel.classList.remove('inspecting')
        document.body.classList.remove('inspecting')
        title.removeAttribute('aria-live')
        stage.remove()
        controls.remove()
        scene.remove(ship)
        disposeShip(ship)
        ship = null
        if (linked) updateLink(null)
        linked = false
    }
    function open(hull) {
        scene ??= studio(T)
        view = 0
        panel.classList.add('inspecting')
        document.body.classList.add('inspecting')
        title.setAttribute('aria-live', 'polite')
        panel.addEventListener('keydown', key)
        panel.addEventListener('close', close, { once: true })
        body.replaceChildren(stage, controls)
        select(hull)
        showPanelModal()
        panel.querySelector('#close').focus()
    }

    return {
        appendButton(hull) {
            const button = document.createElement('button')
            button.type = 'button'
            button.className = 'inspect-vessels'
            button.textContent = 'Inspect all three vessels'
            button.onclick = () => open(hull)
            body.append(button)
        },
        checkLink() {
            const id = new URLSearchParams(location.search).get('vessel')
            const hull = HULLS.find(h => h.id === id)
            if (hull && window === window.top && !panel.open) {
                linked = true
                open(hull)
            }
        },
        render(dt) {
            if (!ship || !panel.open) return false
            const reducedMotion = prefs.reducedMotion
            clock += dt
            if (reducedMotion) pose.copy(goal)
            else pose.lerp(goal, damp(0, 1, 17, dt))
            const { x: yaw, y: elevation, z: scale } = pose
            const r = view ? 7 : 13
            const frame = frames[model.id]
            const aspect = innerWidth / innerHeight
            const portrait = !view && aspect < .72
            roll = portrait ? 1.14 : 0
            const turn = Math.hypot(Math.sin(yaw - frame.yaw), elevation - .43)
            const drift = T.MathUtils.smoothstep(turn, 0, .78)
            const airframe = portrait ? T.MathUtils.lerp(frame.vertical, frame.width, drift) : frame.width
            const width = view === 1 ? 3.48 : view === 2 ? 4.42 : airframe
            const height = view === 1 ? 2.21 : view === 2 ? 3.12 : portrait ? frame.height : 6.98
            lens.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(height, width / aspect) / (2 * r * scale)))
            const offset = portrait && model.id !== 'dart' ? (1 - drift) * .067 : 0
            lens.setViewOffset(innerWidth, innerHeight, 0, innerHeight * offset, innerWidth, innerHeight)
            lens.position.setFromSphericalCoords(r, Math.PI / 2 - elevation, yaw).add(target)
            lens.lookAt(target)
            lens.rotateZ(-roll)
            ship.userData.thrust(view === 2 ? .42 : .12, clock, 0, { reducedMotion })
            renderer.render(scene, lens)
            return true
        }
    }
}
