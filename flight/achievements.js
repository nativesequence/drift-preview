// Persistent Achievements & Vessel Trim Rewards for Things Unimagined · DRIFT
const STORAGE_KEY = 'tu-drift-achievements-v2'
const SKIN_KEY = 'tu-drift-skin-v1'

export const ACHIEVEMENTS = [
    { id: 'smash_name', title: 'Shatter the Monolith', desc: 'Ram or blast through the floating 3D DRIFT letters.' },
    { id: 'harp_play', title: 'Cosmic Harpist', desc: 'Pluck 3 luminous laser strings on the Chromatic Harp.' },
    { id: 'slingshot', title: 'Gravity Slingshot', desc: 'Skim the Singularity Lens to trigger a 260 m/s hyper-slingshot.' },
    { id: 'prism_align', title: 'Constellation Aligned', desc: 'Activate all 3 mirror satellites at the Prism Observatory.' },
    { id: 'forge_ignite', title: 'Signal Forger', desc: 'Interact with and ignite the Signal Forge Citadel.' },
    { id: 'first_boom', title: 'First Detonation', desc: 'Explode a Volatile Plasma Core.' },
    { id: 'chain_boom', title: 'Chain Reaction', desc: 'Trigger a multi-core plasma chain explosion.' },
    { id: 'missile_hit', title: 'Guided Strike', desc: 'Destroy a target with a homing missile.' },
    { id: 'wave_clear', title: 'Arena Cleared', desc: 'Clear a wave of Sentinel Drones in the Combat Arena.' },
    { id: 'deep_voyage', title: 'Deep Frontier', desc: 'Venture over 800m from Meridian Origin.' }
]

export const SKINS = [
    { id: 'brass', name: 'Champagne Brass', hex: 0xd9a166, css: '#d9a166', need: 0 },
    { id: 'cyan', name: 'Cryo Plasma', hex: 0x69e2ff, css: '#69e2ff', need: 2 },
    { id: 'crimson', name: 'Solar Crimson', hex: 0xff5a4f, css: '#ff5a4f', need: 4 },
    { id: 'violet', name: 'Void Violet', hex: 0xc29eff, css: '#c29eff', need: 6 },
    { id: 'gold', name: 'Sanctuary Gold', hex: 0xffd56b, css: '#ffd56b', need: 8 }
]

export class AchievementStore {
    constructor({ onUnlock, onChange } = {}) {
        this.onUnlock = onUnlock || (() => {})
        this.onChange = onChange || (() => {})
        this.unlocked = new Set()
        this.skinId = 'brass'
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
            for (const id of saved) this.unlocked.add(id)
            this.skinId = localStorage.getItem(SKIN_KEY) || 'brass'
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

    setSkin(id) {
        const s = SKINS.find(x => x.id === id)
        if (!s || this.unlocked.size < s.need) return null
        this.skinId = id
        try { localStorage.setItem(SKIN_KEY, id) } catch {}
        return s
    }

    currentSkin() {
        return SKINS.find(x => x.id === this.skinId) || SKINS[0]
    }
}
