// Things Unimagined · Orbital Atlas celestial destinations & exhibition metadata.
export const DESTINATIONS = [
    {
        id: 'meridian',
        edition: 'EXHIBITION 003 · SANCTUARY',
        name: 'Meridian Sanctuary',
        subtitle: 'Zero-G deep-space sector · Resonance gates',
        kind: 'surface',
        url: './surface.html?entry=descent',
        position: [0, -6, -130],
        color: 0xd9a166,
        accent: '#d9a166',
        chord: [130.81, 196.0, 293.66], // C3, G3, D4
        description: 'Enter the colossal Meridian Gimbal Rings suspended in deep space—pilot in zero gravity through twelve harmonic resonance gates around a TSL singularity core.',
        tags: ['ZERO-G SPACE', 'RESONANCE GATES', 'PERSISTENT WORLD']
    },
    {
        id: 'from-within',
        edition: 'EXHIBITION 001',
        name: 'FROM WITHIN',
        subtitle: 'Spatial exhibition · Crystalline chamber',
        kind: 'exhibition',
        url: 'https://staging.things-unimagined.pages.dev/exhibitions/from-within/',
        position: [158, 44, -225],
        color: 0x8be8ff,
        accent: '#8be8ff',
        chord: [146.83, 220.0, 329.63], // D3, A3, E4
        description: 'An inward-folding WebGPU exhibition uniting volumetric refraction, real-time particle architecture, and generative acoustic resonance.',
        tags: ['WEBGPU', 'SENSORY ARCHITECTURE', 'SOUND']
    },
    {
        id: 'dark-forest',
        edition: 'EXHIBITION 002',
        name: 'DARK FOREST',
        subtitle: 'Spatial exhibition · Veiled sector',
        kind: 'exhibition',
        url: 'https://nativesequence.github.io/things-unimagined-preview/work/dark-forest/',
        position: [-142, -38, -205],
        color: 0xe66a5c,
        accent: '#e66a5c',
        chord: [110.0, 164.81, 246.94], // A2, E3, B3
        description: 'A shadowed crimson-gold sanctuary and signal-horizon meditation—drifting between silence, observation, and emergent light.',
        tags: ['EXPLORATION', 'GENERATIVE ACOUSTICS', 'WEBGPU']
    },
    {
        id: 'museum-gallery',
        edition: '00 / MANIFESTO',
        name: 'Things Unimagined',
        subtitle: 'Orbital aperture · Main museum gallery',
        kind: 'exhibition',
        url: 'https://nativesequence.github.io/things-unimagined-preview/',
        position: [16, 88, -310],
        color: 0xd8c3ff,
        accent: '#d8c3ff',
        chord: [164.81, 246.94, 369.99], // E3, B3, F#4
        description: 'Return to the primary Things Unimagined digital museum—curated spatial exhibitions, manifesto, and guided discovery.',
        tags: ['DIGITAL MUSEUM', 'ARCHIVE', '2026']
    }
]

// Curatorial "First Light" orbital beacons seeded into the shared sky
export const SEED_BEACONS = [
    { id: 'seed-1', label: 'FIRST LIGHT · 001', x: 46, y: 14, z: -88, color: '#8be8ff', ts: 1764700000000 },
    { id: 'seed-2', label: 'MERIDIAN APPROACH', x: -34, y: -8, z: -102, color: '#d9a166', ts: 1764700000001 },
    { id: 'seed-3', label: 'SILENT HORIZON', x: -78, y: -22, z: -158, color: '#e66a5c', ts: 1764700000002 },
    { id: 'seed-4', label: 'APERTURE RELAY', x: 84, y: 34, z: -172, color: '#d8c3ff', ts: 1764700000003 }
]
