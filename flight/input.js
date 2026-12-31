// Shared input for the Atlas and all three realms. The canvas owns steering
// pointers only. Each action button can be held by a different finger.
const motionKeys = new Map([
    ['ArrowUp', 'up'], ['KeyW', 'up'], ['ArrowDown', 'down'], ['KeyS', 'down'],
    ['ArrowLeft', 'left'], ['KeyA', 'left'], ['ArrowRight', 'right'], ['KeyD', 'right'],
    ['ShiftLeft', 'boost'], ['ShiftRight', 'boost'],
    ['ControlLeft', 'drift'], ['ControlRight', 'drift'], ['KeyC', 'drift'], ['KeyQ', 'drift'],
    ['Space', 'fire'], ['KeyF', 'fire']
])

// A small radial dead zone rejects thumb jitter. Beyond the rim the base
// follows the thumb so a reversal never requires dragging back across the screen.
export class SteeringStick {
    constructor() {
        this.start(0, 0)
    }

    start(x, y) {
        this.originX = x
        this.originY = y
        this.x = this.y = 0
    }

    move(x, y, radius) {
        const dx = x - this.originX
        const dy = y - this.originY
        const distance = Math.hypot(dx, dy)
        const amount = Math.max(0, Math.min(1, (distance / radius - 0.08) / 0.92))
        const scale = amount / (distance || 1)
        this.x = dx * scale
        this.y = -dy * scale
        if (distance > radius) {
            this.originX = x - this.x * radius
            this.originY = y + this.y * radius
        }
    }
}

const clampAxis = n => Math.max(-1, Math.min(1, n))

export function bindFlightInput({
    canvas, camera, prefs, blocked, start, exitPhoto, cancelDrift, toast,
    fire, canFire = () => false
}) {
    const buttons = {
        boost: document.getElementById('boost'),
        drift: document.getElementById('driftBtn'),
        fire: document.getElementById('fireBtn')
    }
    const stick = new SteeringStick()
    const guide = document.createElement('div')
    guide.id = 'flightStick'
    guide.hidden = true
    guide.setAttribute('aria-hidden', 'true')
    const thumb = guide.appendChild(document.createElement('i'))
    document.body.append(guide)
    const held = new Map()
    const down = action => {
        for (const value of held.values()) if (value === action) return true
        return false
    }

    let first = null, second = null, radius = 0
    let tiltX = 0, tiltY = 0, reference = null

    function clearSteering() {
        first = second = null
        stick.start(0, 0)
        guide.hidden = true
    }

    function reset() {
        clearSteering()
        reference = null
        tiltX = tiltY = 0
        held.clear()
        for (const button of Object.values(buttons)) button?.classList.remove('on')
        cancelDrift()
    }

    window.addEventListener('blur', reset)
    window.addEventListener('pagehide', reset)
    document.addEventListener('visibilitychange', reset)
    window.screen.orientation?.addEventListener?.('change', reset)

    function drawStick() {
        guide.style.transform = `translate3d(${stick.originX}px,${stick.originY}px,0)`
        thumb.style.transform = `translate3d(${stick.x * radius}px,${-stick.y * radius}px,0)`
    }

    canvas.addEventListener('pointerdown', e => {
        if (blocked() || e.button !== 0 || second) return
        const photo = camera.isPhotoMode()
        if (first && !photo) return
        const point = { id: e.pointerId, x: e.clientX, y: e.clientY }
        canvas.setPointerCapture(e.pointerId)
        if (first) {
            second = point
            return
        }
        first = point
        start()
        if (photo) return
        radius = Math.max(48, Math.min(72, Math.min(innerWidth, innerHeight) * 0.15))
        stick.start(point.x, point.y)
        guide.style.setProperty('--radius', radius + 'px')
        drawStick()
        guide.hidden = false
    })

    canvas.addEventListener('pointermove', e => {
        if (!first || blocked()) return
        const point = e.pointerId === first.id ? first : e.pointerId === second?.id ? second : null
        if (!point) return
        const x = e.clientX, y = e.clientY
        if (camera.isPhotoMode()) {
            if (second) {
                const other = point === first ? second : first
                const before = Math.max(8, Math.hypot(point.x - other.x, point.y - other.y))
                const after = Math.max(8, Math.hypot(x - other.x, y - other.y))
                camera.zoomBy(12 * Math.log(before / after))
            } else {
                camera.orbitBy((x - point.x) * 0.0065, (y - point.y) * 0.0055)
            }
            point.x = x
            point.y = y
        } else {
            stick.move(x, y, radius)
            drawStick()
        }
    })

    function endPointer(e) {
        if (e.pointerId === second?.id) second = null
        if (e.pointerId !== first?.id) return
        if (!second) return clearSteering()
        first = second
        second = null
    }

    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        canvas.addEventListener(name, endPointer)
    }
    canvas.addEventListener('wheel', e => {
        if (!camera.isPhotoMode() || blocked() || e.ctrlKey) return
        e.preventDefault()
        const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
        camera.zoomBy(e.deltaY * scale * 0.012)
    }, { passive: false })

    function press(id, action) {
        if (action === 'fire') fire()
        else {
            if ((action === 'boost' || action === 'drift') && camera.isPhotoMode()) exitPhoto()
            start()
        }
        held.set(id, action)
        buttons[action]?.classList.add('on')
    }

    function lift(id, interrupted = false) {
        const action = held.get(id)
        if (!action) return
        held.delete(id)
        if (down(action)) return
        buttons[action]?.classList.remove('on')
        if (action === 'drift' && interrupted) cancelDrift()
    }

    for (const [action, button] of Object.entries(buttons)) {
        if (!button) continue
        button.addEventListener('pointerdown', e => {
            if (blocked() || e.button !== 0 || (action === 'fire' && !canFire())) return
            button.setPointerCapture(e.pointerId)
            press(e.pointerId, action)
            if (e.pointerType === 'touch') prefs.pulse(8)
        })
        button.addEventListener('pointerup', e => lift(e.pointerId))
        button.addEventListener('pointercancel', e => lift(e.pointerId, true))
        button.addEventListener('lostpointercapture', e => lift(e.pointerId, true))
    }

    window.addEventListener('keydown', e => {
        if (blocked() || e.defaultPrevented || e.metaKey || e.altKey || e.isComposing) return
        const code = e.code
        const activate = code === 'Enter' || code === 'Space'
        let action = motionKeys.get(code)
        // Shift is part of '+' on many keyboards. Keep photo framing active.
        if (camera.isPhotoMode() && (action === 'boost' || action === 'drift')) return
        if (activate && e.target?.closest?.('button, a')) {
            action = Object.keys(buttons).find(key => buttons[key] === e.target)
            if (!action) return
        }
        if (camera.isPhotoMode() && ['Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'].includes(code) && !e.ctrlKey) {
            e.preventDefault()
            camera.zoomBy(code === 'Equal' || code === 'NumpadAdd' ? -1 : 1)
            return
        }
        if (!action || (action === 'fire' && !canFire())) return
        e.preventDefault()
        if (!e.repeat) press(code, action)
    })
    window.addEventListener('keyup', e => lift(e.code))

    // Tilt is relative to the grip at activation. Recalibrate when screen
    // orientation changes or when returning from the menu or another tab.
    const gyro = document.getElementById('gyroBtn')
    function orient(e) {
        if (blocked() || document.hidden || !Number.isFinite(e.gamma) || !Number.isFinite(e.beta)) return
        if (!reference) reference = { gamma: e.gamma, beta: e.beta }
        const angle = (window.screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180
        const dx = e.gamma - reference.gamma
        const dy = reference.beta - e.beta
        tiltX = clampAxis((dx * Math.cos(angle) - dy * Math.sin(angle)) / 28)
        tiltY = clampAxis((dy * Math.cos(angle) + dx * Math.sin(angle)) / 26)
    }
    gyro.setAttribute('aria-pressed', 'false')
    gyro.onclick = async () => {
        if (gyro.classList.contains('on')) {
            window.removeEventListener('deviceorientation', orient)
            tiltX = tiltY = 0
            reference = null
            gyro.classList.remove('on')
            gyro.setAttribute('aria-pressed', 'false')
            toast('GYROSCOPE OFF')
            return
        }
        try {
            if (!window.DeviceOrientationEvent) return toast('GYROSCOPE UNAVAILABLE')
            if (typeof DeviceOrientationEvent.requestPermission === 'function') {
                if (await DeviceOrientationEvent.requestPermission() !== 'granted') return toast('GYROSCOPE PERMISSION DENIED')
            }
            window.addEventListener('deviceorientation', orient)
            gyro.classList.add('on')
            gyro.setAttribute('aria-pressed', 'true')
            start()
            toast('GYROSCOPE ACTIVE · TILT TO STEER')
        } catch {
            toast('GYROSCOPE UNAVAILABLE')
        }
    }

    return {
        reset,
        get x() { return clampAxis(stick.x + tiltX + Number(down('right')) - Number(down('left'))) },
        get y() { return clampAxis(stick.y + tiltY + Number(down('up')) - Number(down('down'))) },
        get boost() { return down('boost') },
        get drift() { return down('drift') },
        get fire() { return down('fire') }
    }
}
