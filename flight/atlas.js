// Things Unimagined · Orbital Atlas celestial destinations & exhibition metadata.
// Order matters: the Atlas starts on the first entry and the menu lists them in this order.
// Paths are the museum's (thingsunimagined.com): build with `npm run build:museum`.
// Each entry gets a station; give it a centre of its own in flight/main.js (section 3), or it gets the Aperture.
export const DESTINATIONS = [
    {
        id: 'meridian',
        edition: 'EXHIBITION 002',
        name: 'DRIFT MONOLITH',
        subtitle: 'Zero-G deep-space frontier · 6 landmarks',
        kind: 'surface',
        url: '/exhibitions/drift/?entry=descent',
        position: [0, -6, -130],
        color: 0xd9a166,
        accent: '#d9a166',
        chord: [130.81, 196.0, 293.66], // C3, G3, D4
        description: 'Descend into Meridian Frontier, a zero-gravity space sanctuary with six landmarks, harmonic resonance gates, gravity slingshots and persistent orbital beacons.',
        tags: ['EXHIBITION 002', 'ZERO-G SPACE', 'PERSISTENT WORLD']
    },
    {
        id: 'from-within',
        edition: 'EXHIBITION 001',
        name: 'FROM WITHIN',
        subtitle: 'Nineteen realms · Generative sound',
        kind: 'exhibition',
        url: '/exhibitions/from-within/',
        position: [158, 44, -225],
        color: 0xc7da58,
        accent: '#c7da58',
        chord: [146.83, 220.0, 329.63], // D3, A3, E4
        description: 'Nineteen nested realms from the Planck length to the observable universe, beginning with one human heartbeat and guided by generative sound.',
        tags: ['EXHIBITION 001', 'SCALE', 'SOUND']
    },
    {
        id: 'meniscus',
        edition: 'EXHIBITION 003',
        name: 'MENISCUS',
        subtitle: 'Sound, given a surface · Acoustic sea',
        kind: 'exhibition',
        url: '/exhibitions/meniscus/',
        position: [96, -48, -182],
        color: 0x8be8ff,
        accent: '#8be8ff',
        chord: [138.59, 207.65, 311.13], // C#3, G#3, D#4
        description: 'A GPU wave-equation sea shaped by sub-bass gravity, circle-of-fifths harmonic light, cymatics, sky strata and seabed memory. Drop any song or let it hear your voice.',
        tags: ['EXHIBITION 003', 'SOUND', 'WAVE FIELD']
    },
    {
        id: 'living-encyclopedia',
        edition: 'EXHIBITION 004',
        name: 'THE LIVING ENCYCLOPEDIA',
        subtitle: 'Live Wikipedia edits · Every language',
        kind: 'exhibition',
        url: '/exhibitions/living-encyclopedia/',
        position: [-96, 52, -248],
        color: 0x7fe0b5,
        accent: '#7fe0b5',
        chord: [123.47, 185.0, 277.18], // B2, F#3, C#4
        description: 'Live Wikipedia edits, in every language, become a living medium that grows only toward the articles people are editing now. Every edit traces back to its real diff; nothing is simulated. Not an official Wikimedia Foundation project.',
        tags: ['EXHIBITION 004', 'LIVE DATA', 'WIKIPEDIA']
    },
    {
        id: 'the-second-hand',
        edition: 'EXHIBITION 005',
        name: 'THE SECOND HAND',
        subtitle: 'Sunlit 3D artist studio · Shared imagination',
        kind: 'exhibition',
        url: '/exhibitions/the-second-hand/',
        position: [74, 72, -268],
        color: 0xd49a5a,
        accent: '#d49a5a',
        chord: [174.61, 220.0, 261.63], // F3, A3, C4
        description: 'Draw any rough sketch in a sunlit 3D artist\'s studio and watch another intelligence mix Kubelka-Munk pigments on a walnut palette and paint an interpretation brushstroke by brushstroke.',
        tags: ['EXHIBITION 005', 'MIND & INTELLIGENCE', 'WET PAINT']
    },
    {
        id: 'scientific-atlas',
        edition: 'KNOWLEDGE LAYER',
        name: 'Scientific Atlas',
        subtitle: '19 realms & 7 threads · Readable archive',
        kind: 'exhibition',
        url: '/atlas/',
        position: [-142, -38, -205],
        color: 0x8be8ff,
        accent: '#8be8ff',
        chord: [110.0, 164.81, 246.94], // A2, E3, B3
        description: 'The readable knowledge layer of Things Unimagined: 19 realms and 7 threads with their measurements, mathematics, classifications and references.',
        tags: ['SCIENTIFIC ATLAS', '19 REALMS', 'NO-JS ARCHIVE']
    },
    {
        id: 'museum-gallery',
        edition: 'EDITORIAL MODE',
        name: 'Things Unimagined',
        subtitle: 'Main homepage · Scroll & spiral catalogue',
        kind: 'exhibition',
        url: '/#catalogue',
        position: [16, 88, -310],
        color: 0xf1eee7,
        accent: '#f1eee7',
        chord: [164.81, 246.94, 369.99], // E3, B3, F#4
        description: 'Return to the editorial Things Unimagined homepage: the 52-stop scale act, spiral catalogue, seven collection vitrines and keyword guide.',
        tags: ['EDITORIAL PATH', 'CATALOGUE', '2026']
    }
]

// Curatorial "First Light" orbital beacons seeded into the shared sky
export const SEED_BEACONS = [
    { id: 'seed-1', label: 'FIRST LIGHT · 001', x: 46, y: 14, z: -88, color: '#8be8ff', ts: 1764700000000 },
    { id: 'seed-2', label: 'MERIDIAN APPROACH', x: -34, y: -8, z: -102, color: '#d9a166', ts: 1764700000001 },
    { id: 'seed-3', label: 'SILENT HORIZON', x: -78, y: -22, z: -158, color: '#e66a5c', ts: 1764700000002 },
    { id: 'seed-4', label: 'APERTURE RELAY', x: 84, y: 34, z: -172, color: '#d8c3ff', ts: 1764700000003 }
]
