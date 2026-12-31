// Things Unimagined · Orbital Atlas celestial destinations & scenic slipstream lanes.
// Order matters: the Atlas starts on the first entry (DRIFT MONOLITH) and the menu lists them in this order.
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
        description: 'Descend into Meridian Frontier, a zero-gravity space sanctuary with six interactive landmarks, slipstream boost rings, gravity slingshots and Resonance Overdrive.',
        tags: ['EXHIBITION 002', 'ZERO-G SPACE', 'MERIDIAN FRONTIER']
    },
    {
        id: 'mote',
        edition: 'EXHIBITION 000',
        name: 'MOTE',
        subtitle: 'Living mascot & guide · Porcelain-and-gold visor',
        kind: 'exhibition',
        url: '/exhibitions/mote/',
        position: [-54, -2, -148],
        color: 0xf1eee7,
        accent: '#f1eee7',
        chord: [196.0, 246.94, 329.63], // G3, B3, E4
        description: 'Mote The Explorer, the living mascot and guide of Things Unimagined: an interactive porcelain-and-gold cosmic explorer with a 60 FPS GPU optical visor, 26-bone rig, spring physics and local harmonic chimes.',
        tags: ['EXHIBITION 000', 'LIVING MASCOT', 'OPTICAL VISOR']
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
        id: 'the-listening',
        edition: 'EXHIBITION 006',
        name: 'THE LISTENING',
        subtitle: 'Explore fifteen answers to the Fermi paradox.',
        kind: 'exhibition',
        url: '/exhibitions/the-listening/',
        position: [41, 8, -194],
        color: 0xafa8ff,
        accent: '#afa8ff',
        chord: [164.81, 246.94, 369.99],
        description: 'Visit fifteen rooms in a scale model of the Milky Way. The galaxy and nearby stars come from measurements. The other civilisations are imagined.',
        tags: ['EXHIBITION 006', 'MILKY WAY', 'FERMI PARADOX']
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

// Subtle scenic Slipstream Boost Rings connecting major Orbital Atlas transit corridors
export const ORBIT_SLIPSTREAM_RINGS = [
    { id: 'orb-ring-1', pos: [-28, -4, -139], lookAt: [-54, -2, -148], label: 'MOTE CORRIDOR' },
    { id: 'orb-ring-2', pos: [52, -26, -156], lookAt: [96, -48, -182], label: 'MENISCUS CORRIDOR' },
    { id: 'orb-ring-3', pos: [-75, 25, -200], lookAt: [-96, 52, -248], label: 'ENCYCLOPEDIA ARC' },
    { id: 'orb-ring-4', pos: [128, -2, -204], lookAt: [158, 44, -225], label: 'FROM WITHIN ARC' },
    { id: 'orb-ring-5', pos: [116, 58, -246], lookAt: [74, 72, -268], label: 'STUDIO CORRIDOR' }
]

