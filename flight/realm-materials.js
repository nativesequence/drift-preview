// A seamless, mipmapped mineral wash for both realms. One seed and one tile
// keep the coast, brushed metal and cloud layers stable as the camera moves.
import { abs, exp, length, texture, uniform } from 'three/tsl'

let washTile
export function mineralWash(T) {
    if (!washTile) {
        const size = 128
        const data = new Uint8Array(size * size)
        let seed = 8351
        const fade = x => x * x * (3 - 2 * x)
        for (let cells = 4; cells <= size; cells *= 2) {
            const field = Float32Array.from({ length: cells * cells }, () => {
                seed = (seed * 16807) % 2147483647
                return seed / 2147483647
            })
            const gain = 98 * Math.pow(4 / cells, 0.65)
            for (let j = 0; j < size; j++) {
                const v = j * cells / size
                const y = Math.floor(v), b = fade(v - y)
                const top = y * cells, bottom = ((y + 1) % cells) * cells
                for (let i = 0; i < size; i++) {
                    const u = i * cells / size
                    const x = Math.floor(u), next = (x + 1) % cells
                    const a = fade(u - x)
                    const p = field[top + x] * (1 - a) + field[top + next] * a
                    const q = field[bottom + x] * (1 - a) + field[bottom + next] * a
                    data[j * size + i] += ((1 - b) * p + b * q) * gain
                }
            }
        }
        washTile = new T.DataTexture(data, size, size, T.RedFormat)
        washTile.wrapS = washTile.wrapT = T.RepeatWrapping
        washTile.minFilter = T.LinearMipmapLinearFilter
        washTile.magFilter = T.LinearFilter
        washTile.generateMipmaps = true
        washTile.needsUpdate = true
    }
    return uv => texture(washTile, uv).r
}

// The same wave front crosses the material of every object hit by a note.
// One traveling impulse per realm, no objects created when gates fire.
export function resonanceWave(T) {
    const origin = uniform(new T.Vector3())
    const radius = uniform(-1)
    const energy = uniform(0)
    return {
        emit(pos) {
            origin.value.copy(pos)
            radius.value = 0
            energy.value = 1
        },
        advance(dt) {
            if (energy.value <= 0) return
            radius.value += dt * 205
            energy.value = Math.max(0, 1 - radius.value / 540)
        },
        sample(p) {
            const offset = length(p.sub(origin)).sub(radius)
            const leading = exp(abs(offset).mul(-0.092))
            const echo = exp(abs(offset.add(24)).mul(-0.33))
            return leading.add(echo.mul(0.6)).mul(energy)
        }
    }
}
