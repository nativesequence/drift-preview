// Persistent Achievements, Museum Passport Stamps, Flow Personal Best, Vessel Hulls & Trims
// Shared seamlessly across Orbital Atlas (/orbit/) and DRIFT MONOLITH (/exhibitions/drift/).
const STORAGE_KEY = 'tu-drift-achievements-v2'
const SKIN_KEY = 'tu-drift-skin-v1'
const HULL_KEY = 'tu-drift-hull-v1'
const PASSPORT_KEY = 'tu-drift-passport-v1'
const FLOW_PB_KEY = 'tu-drift-flow-pb-v1'
const SPECIAL_KEY = 'tu-drift-specials-v1'

export const ACHIEVEMENTS = [
    { id: 'smash_name', title: 'Shatter the Monolith', desc: 'Ram or blast through the floating 3D DRIFT letters.' },
    { id: 'harp_play', title: 'Cosmic Harpist', desc: 'Pluck 3 luminous laser strings on the Chromatic Harp.' },
    { id: 'slingshot', title: 'Gravity Slingshot', desc: 'Skim the Singularity Lens along a curved orbit for a 340+ m/s slingshot overdrive.' },
    { id: 'prism_align', title: 'Constellation Aligned', desc: 'Activate all 3 mirror satellites at the Prism Observatory to trigger Resonance Overdrive.' },
    { id: 'forge_ignite', title: 'Signal Forger', desc: 'Compose and ignite a luminous sculpture at the Signal Forge Citadel.' },
    { id: 'first_boom', title: 'First Detonation', desc: 'Explode a Volatile Plasma Core.' },
    { id: 'chain_boom', title: 'Chain Reaction', desc: 'Trigger a multi-core plasma chain explosion.' },
    { id: 'missile_hit', title: 'Guided Strike', desc: 'Destroy a target with a homing missile.' },
    { id: 'wave_clear', title: 'Arena Cleared', desc: 'Clear a wave of Kinetic Drones in the Sentinel Arena.' },
    { id: 'deep_voyage', title: 'Deep Frontier', desc: 'Venture over 800m from Meridian Origin.' }
]

export const PASSPORT_STATIONS = [
    { id: 'mote', edition: '000', name: 'MOTE', trimId: 'mote-visor' },
    { id: 'from-within', edition: '001', name: 'FROM WITHIN', trimId: 'from-within-signal' },
    { id: 'meridian', edition: '002', name: 'DRIFT MONOLITH', trimId: null },
    { id: 'meniscus', edition: '003', name: 'MENISCUS', trimId: 'meniscus-acoustic' },
    { id: 'living-encyclopedia', edition: '004', name: 'THE LIVING ENCYCLOPEDIA', trimId: 'living-lattice' },
    { id: 'the-second-hand', edition: '005', name: 'THE SECOND HAND', trimId: 'second-hand-pigment' },
    { id: 'the-listening', edition: '006', name: 'THE LISTENING', trimId: 'radio-violet' }
]

export const HULLS = [
    {
        id: 'interceptor',
        index: 0,
        name: 'Meridian Interceptor',
        shortName: 'Interceptor',
        desc: 'Faceted obsidian-and-brass lifting-body delta',
        specialId: null,
        hint: 'Default'
    },
    {
        id: 'glider',
        index: 1,
        name: 'Porcelain Glider',
        shortName: 'Glider',
        desc: 'Crescent acoustic manta wings & twin ceramic stabilizers',
        specialId: 'porcelain_awaken',
        hint: 'Awaken Expanse'
    },
    {
        id: 'dart',
        index: 2,
        name: 'Calligrapher Dart',
        shortName: 'Dart',
        desc: 'Architectural needle fuselage & tilted gyroscopic brass ring',
        specialId: 'ink_awaken',
        hint: 'Awaken Ink Sea'
    }
]

export function hullByIndex(idx) {
    return HULLS[Number(idx)] || HULLS[0]
}

export const SKINS = [
    // Meridian Achievement Trims
    { id: 'brass', name: 'Champagne Brass', hex: 0xd9a166, plasma: 0x45bfff, trailL: 0xffb86b, trailR: 0x7beeff, css: '#d9a166', need: 0, passportId: null, specialId: null, hint: 'Default' },
    { id: 'cyan', name: 'Cryo Plasma', hex: 0x69e2ff, plasma: 0x69e2ff, trailL: 0x69e2ff, trailR: 0xd8fbff, css: '#69e2ff', need: 2, passportId: null, specialId: null, hint: '2★' },
    { id: 'crimson', name: 'Solar Crimson', hex: 0xff5a4f, plasma: 0xff7b4f, trailL: 0xff5a4f, trailR: 0xffd166, css: '#ff5a4f', need: 4, passportId: null, specialId: null, hint: '4★' },
    { id: 'violet', name: 'Void Violet', hex: 0xc29eff, plasma: 0xa77bff, trailL: 0xc29eff, trailR: 0x8be8ff, css: '#c29eff', need: 6, passportId: null, specialId: null, hint: '6★' },
    { id: 'gold', name: 'Sanctuary Gold', hex: 0xffd56b, plasma: 0xffe58f, trailL: 0xffd56b, trailR: 0xffffff, css: '#ffd56b', need: 8, passportId: null, specialId: null, hint: '8★' },
    // Museum Passport Exhibition Trims (unlocked by docking at stations in /orbit/)
    { id: 'mote-visor', name: 'Mote Visor', hex: 0xf1eee7, plasma: 0xffd878, trailL: 0xf1eee7, trailR: 0xe8b86d, css: '#f1eee7', need: 0, passportId: 'mote', specialId: null, hint: 'Dock 000' },
    { id: 'from-within-signal', name: 'From Within Signal', hex: 0xc7da58, plasma: 0xd8f065, trailL: 0xc7da58, trailR: 0x8be8ff, css: '#c7da58', need: 0, passportId: 'from-within', specialId: null, hint: 'Dock 001' },
    { id: 'meniscus-acoustic', name: 'Meniscus Acoustic', hex: 0x56d4e0, plasma: 0x8be8ff, trailL: 0x56d4e0, trailR: 0xf1eee7, css: '#56d4e0', need: 0, passportId: 'meniscus', specialId: null, hint: 'Dock 003' },
    { id: 'living-lattice', name: 'Living Lattice', hex: 0x7fe0b5, plasma: 0x5ef2b0, trailL: 0x7fe0b5, trailR: 0xc7da58, css: '#7fe0b5', need: 0, passportId: 'living-encyclopedia', specialId: null, hint: 'Dock 004' },
    { id: 'second-hand-pigment', name: 'Second Hand Pigment', hex: 0xd49a5a, plasma: 0x5c88ff, trailL: 0xd49a5a, trailR: 0x4e78d4, css: '#d49a5a', need: 0, passportId: 'the-second-hand', specialId: null, hint: 'Dock 005' },
    // Tier-2 Region Discovery Trims
    {
        id: 'porcelain-ceramic',
        name: 'Porcelain Ceramic',
        hex: 0xc7da58,
        hullHex: 0xf1eee7,
        hullRoughness: 0.34,
        hullMetalness: 0.14,
        detailHex: 0x11110f,
        plasma: 0xc7da58,
        trailL: 0xf1eee7,
        trailR: 0xe6c87a,
        css: 'linear-gradient(135deg,#f1eee7 55%,#c7da58 55%)',
        need: 0,
        passportId: null,
        specialId: 'porcelain_awaken',
        hint: 'Awaken Expanse'
    },
    {
        id: 'sumi-obsidian',
        name: 'Sumi Obsidian',
        hex: 0xe8e6de,
        hullHex: 0x11110f,
        hullRoughness: 0.16,
        hullMetalness: 0.36,
        detailHex: 0xd9d7cf,
        plasma: 0xc7da58,
        trailL: 0xf1eee7,
        trailR: 0xc7da58,
        css: 'linear-gradient(135deg,#11110f 52%,#e8e6de 52%,#e8e6de 78%,#c7da58 78%)',
        need: 0,
        passportId: null,
        specialId: 'ink_awaken',
        hint: 'Awaken Ink Sea'
    },
    // Append to keep earlier ghost trim indices stable.
    { id: 'radio-violet', name: 'Radio Violet', hex: 0xafa8ff, plasma: 0x9881ff, trailL: 0xb8b0ff, trailR: 0xffdcba, css: '#afa8ff', need: 0, passportId: 'the-listening', specialId: null, hint: 'Dock 006' }
]

export class AchievementStore {
    constructor({ onUnlock, onChange, onPassport, onSpecial } = {}) {
        this.onUnlock = onUnlock || (() => {})
        this.onChange = onChange || (() => {})
        this.onPassport = onPassport || (() => {})
        this.onSpecial = onSpecial || (() => {})
        this.unlocked = new Set()
        this.passport = new Set()
        this.specials = new Set()
        this.skinId = 'brass'
        this.hullId = 'interceptor'
        this.flowBest = { mult: 1, chainScore: 0 }
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
            for (const id of saved) this.unlocked.add(id)
            const savedPass = JSON.parse(localStorage.getItem(PASSPORT_KEY) || '[]')
            for (const id of savedPass) this.passport.add(id)
            const savedSpec = JSON.parse(localStorage.getItem(SPECIAL_KEY) || '[]')
            for (const id of savedSpec) this.specials.add(id)
            const savedSkin = localStorage.getItem(SKIN_KEY) || 'brass'
            this.skinId = savedSkin
            const savedHull = localStorage.getItem(HULL_KEY) || 'interceptor'
            if (HULLS.some(h => h.id === savedHull)) this.hullId = savedHull
            const savedFlow = JSON.parse(localStorage.getItem(FLOW_PB_KEY) || 'null')
            if (savedFlow && typeof savedFlow.mult === 'number') {
                this.flowBest = {
                    mult: Math.max(1, savedFlow.mult | 0),
                    chainScore: Math.max(0, savedFlow.chainScore | 0)
                }
            }
        } catch {}
    }

    unlock(id) {
        if (this.unlocked.has(id)) return false
        const def = ACHIEVEMENTS.find(a => a.id === id)
        if (!def) return false
        this.unlocked.add(id)
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.unlocked])) } catch {}
        this.onUnlock(def)
        this.onChange(this.unlocked.size, ACHIEVEMENTS.length)
        return true
    }

    unlockSpecial(specialId) {
        if (!specialId || this.specials.has(specialId)) return null
        this.specials.add(specialId)
        try { localStorage.setItem(SPECIAL_KEY, JSON.stringify([...this.specials])) } catch {}
        const skin = SKINS.find(s => s.specialId === specialId) || null
        const hull = HULLS.find(h => h.specialId === specialId) || null
        this.onSpecial(specialId, skin, hull)
        return { skin, hull }
    }

    hasSpecial(specialId) {
        return this.specials.has(specialId)
    }

    recordPassport(stationId) {
        const st = PASSPORT_STATIONS.find(p => p.id === stationId)
        if (!st || this.passport.has(stationId)) return null
        this.passport.add(stationId)
        try { localStorage.setItem(PASSPORT_KEY, JSON.stringify([...this.passport])) } catch {}
        const unlockedSkin = st.trimId ? SKINS.find(s => s.id === st.trimId) || null : null
        this.onPassport(st, unlockedSkin)
        return { station: st, skin: unlockedSkin }
    }

    hasPassport(stationId) {
        return this.passport.has(stationId)
    }

    isHullUnlocked(hull) {
        if (!hull) return false
        if (hull.specialId) return this.specials.has(hull.specialId)
        return true
    }

    setHull(id) {
        const h = HULLS.find(x => x.id === id)
        if (!h || !this.isHullUnlocked(h)) return null
        this.hullId = id
        try { localStorage.setItem(HULL_KEY, id) } catch {}
        return h
    }

    currentHull() {
        const h = HULLS.find(x => x.id === this.hullId)
        return h && this.isHullUnlocked(h) ? h : HULLS[0]
    }

    isSkinUnlocked(skin) {
        if (!skin) return false
        if (skin.specialId) return this.specials.has(skin.specialId)
        if (skin.passportId) return this.passport.has(skin.passportId)
        return this.unlocked.size >= (skin.need || 0)
    }

    setSkin(id) {
        const s = SKINS.find(x => x.id === id)
        if (!s || !this.isSkinUnlocked(s)) return null
        this.skinId = id
        try { localStorage.setItem(SKIN_KEY, id) } catch {}
        return s
    }

    currentSkin() {
        const s = SKINS.find(x => x.id === this.skinId)
        return s && this.isSkinUnlocked(s) ? s : SKINS[0]
    }

    recordFlowBest(mult, chainScore) {
        let improved = false
        if (mult > this.flowBest.mult) {
            this.flowBest.mult = mult
            improved = true
        }
        if (chainScore > this.flowBest.chainScore) {
            this.flowBest.chainScore = chainScore
            improved = true
        }
        if (improved) {
            try { localStorage.setItem(FLOW_PB_KEY, JSON.stringify(this.flowBest)) } catch {}
        }
        return improved
    }

    getFlowBest() {
        return this.flowBest
    }
}
