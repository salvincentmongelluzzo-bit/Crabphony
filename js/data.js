/* ============================================================
   CRABPHONY v4.0 — GAME DATA & CONSTANTS
   Preserves all 15 original crab tiers, upgrades & save keys
   ============================================================ */

const CRAB_TIERS = {
    '#ff4d4d': { name: 'Red',     next: '#4da6ff', prev: null,      value: 0.2,           baseMutate: 1.00,  maxAge: 54000, noteIdx: 0 },
    '#4da6ff': { name: 'Blue',    next: '#4dff4d', prev: '#ff4d4d', value: 1.0,           baseMutate: 0.20,  maxAge: 48000, noteIdx: 1 },
    '#4dff4d': { name: 'Green',   next: '#ff66b3', prev: '#4da6ff', value: 5.0,           baseMutate: 0.15,  maxAge: 42000, noteIdx: 2 },
    '#ff66b3': { name: 'Pink',    next: '#ff9900', prev: '#4dff4d', value: 25.0,          baseMutate: 0.11,  maxAge: 36000, noteIdx: 3 },
    '#ff9900': { name: 'Orange',  next: '#9933ff', prev: '#ff66b3', value: 125.0,         baseMutate: 0.08,  maxAge: 30000, noteIdx: 4 },
    '#9933ff': { name: 'Purple',  next: '#ffff66', prev: '#ff9900', value: 625.0,         baseMutate: 0.055, maxAge: 25000, noteIdx: 5 },
    '#ffff66': { name: 'Yellow',  next: '#ffffff', prev: '#9933ff', value: 3125.0,        baseMutate: 0.038, maxAge: 21000, noteIdx: 6 },
    '#ffffff': { name: 'White',   next: '#00ffff', prev: '#ffff66', value: 15625.0,       baseMutate: 0.025, maxAge: 16000, noteIdx: 7 },
    '#00ffff': { name: 'Cyan',    next: 'rainbow', prev: '#ffffff', value: 78125.0,       baseMutate: 0.016, maxAge: 12000, noteIdx: 8 },
    'rainbow': { name: 'Rainbow', next: '#ffd700', prev: '#00ffff', value: 390625.0,      baseMutate: 0.011, maxAge: 8000,  noteIdx: 9 },
    '#ffd700': { name: 'Gilded',  next: '#00cc77', prev: 'rainbow', value: 2000000.0,     baseMutate: 0.007, maxAge: 6500,  noteIdx: 10 },
    '#00cc77': { name: 'Jade',    next: '#cc0033', prev: '#ffd700', value: 12000000.0,    baseMutate: 0.005, maxAge: Infinity, noteIdx: 11 },
    '#cc0033': { name: 'Crimson', next: '#6600ff', prev: '#00cc77', value: 75000000.0,    baseMutate: 0.003, maxAge: Infinity, noteIdx: 12 },
    '#6600ff': { name: 'Void',    next: 'cosmic',  prev: '#cc0033', value: 450000000.0,   baseMutate: 0.002, maxAge: Infinity, noteIdx: 13 },
    'cosmic':  { name: 'Cosmic',  next: null,      prev: '#6600ff', value: 2500000000.0,  baseMutate: 0.001, maxAge: Infinity, noteIdx: 14 }
};

const TIER_ORDER = Object.keys(CRAB_TIERS);
const IMMORTAL_TIERS = new Set(['#00cc77', '#cc0033', '#6600ff', 'cosmic']);

const MARKET_EVENTS = {
    '#ff4d4d': [
        { name: '🦀 Red Tide Rises', desc: 'Mass red crab migration detected in deep trenches!', effect: 2.8, duration: 30 },
        { name: '🔬 Lab Contaminant', desc: 'Red DNA corruption — base population declining.', effect: 0.3, duration: 20 },
        { name: '🌊 Pressure Surge', desc: 'Deep pressure spike boosts Red crab vitality.', effect: 1.8, duration: 25 }
    ],
    '#4da6ff': [
        { name: '💧 Blue Bloom Event', desc: 'Bioluminescent bloom amplifies Blue crab output!', effect: 3.2, duration: 28 },
        { name: '🧊 Cold Current', desc: 'Arctic flow stuns Blue crab productivity.', effect: 0.25, duration: 22 },
        { name: '⚡ Ion Storm', desc: 'Electrical disruption supercharges Blue mutations.', effect: 2.1, duration: 18 }
    ],
    '#4dff4d': [
        { name: '🌿 Algae Supercycle', desc: 'Massive algal bloom feeds Green crabs to excess!', effect: 3.5, duration: 26 },
        { name: '☠️ Toxin Leak', desc: 'Chemical runoff devastates Green crab colonies.', effect: 0.2, duration: 24 },
        { name: '🧬 Chlorophyll Surge', desc: 'Photosynthetic mutation multiplies Green output.', effect: 2.4, duration: 20 }
    ],
    '#ff66b3': [
        { name: '🌸 Pink Phenomenon', desc: 'Rare chromatic event elevates Pink crab rarity!', effect: 4.0, duration: 22 },
        { name: '💔 Chromatic Fade', desc: 'Pink pigment destabilization — values plummet.', effect: 0.35, duration: 18 },
        { name: '🫧 Bubble Lattice', desc: 'Structural foam traps Pink crabs — scarcity drives price.', effect: 2.9, duration: 15 }
    ],
    '#ff9900': [
        { name: '🔥 Thermal Vent Eruption', desc: 'Superheated vents unlock Orange crab hypergrowth!', effect: 3.8, duration: 20 },
        { name: '🌑 Ash Cloud', desc: 'Volcanic ash smothers Orange colonies.', effect: 0.28, duration: 25 },
        { name: '🌋 Magma Pulse', desc: 'Geothermal surge empowers Orange metabolism.', effect: 2.6, duration: 18 }
    ],
    '#9933ff': [
        { name: '🔮 Void Resonance', desc: 'Dimensional rift supercharges Purple crab energy!', effect: 4.5, duration: 18 },
        { name: '🌀 Psi Collapse', desc: 'Psychic field collapse weakens Purple production.', effect: 0.22, duration: 20 },
        { name: '💎 Crystal Formation', desc: 'Purple shells crystallize — extreme value spike.', effect: 3.2, duration: 14 }
    ],
    '#ffff66': [
        { name: '⚡ Solar Flare', desc: 'Solar energy concentrates in Yellow crab pigment!', effect: 4.2, duration: 16 },
        { name: '🌫️ Murk Cloud', desc: 'Sediment blocks light — Yellow crabs go dormant.', effect: 0.3, duration: 22 },
        { name: '🌟 Auroral Event', desc: 'Deep-sea aurora energizes Yellow mutations.', effect: 2.8, duration: 18 }
    ],
    '#ffffff': [
        { name: '🌌 Albedo Cascade', desc: 'White crabs reflect pure energy — massive value!', effect: 5.0, duration: 14 },
        { name: '🕳️ Null Field', desc: 'Entropy zone drains White crab biomass.', effect: 0.18, duration: 18 },
        { name: '✨ Crystalline Peak', desc: 'Perfect crystal lattice maximizes White output.', effect: 3.6, duration: 12 }
    ],
    '#00ffff': [
        { name: '🌊 Deep Signal', desc: 'Sonar pulse detected — Cyan crabs hyperactivated!', effect: 5.5, duration: 12 },
        { name: '❄️ Cryo-Stasis', desc: 'Cryogenic field freezes Cyan production.', effect: 0.15, duration: 20 },
        { name: '💡 Echo Location', desc: 'Acoustic resonance multiplies Cyan harvest.', effect: 4.0, duration: 10 }
    ],
    'rainbow': [
        { name: '🌈 Prismatic Singularity', desc: 'Reality fractures — Rainbow crabs ascend!', effect: 8.0, duration: 10 },
        { name: '🔄 Spectrum Collapse', desc: 'Chromatic instability halts Rainbow output.', effect: 0.12, duration: 15 },
        { name: '🎇 Quantum Bloom', desc: 'Quantum coherence achieved — Rainbow transcends.', effect: 6.0, duration: 8 }
    ],
    '#ffd700': [
        { name: '🪙 Gilded Rush', desc: 'High-rollers flood the lounge — Gilded crabs soar!', effect: 7.0, duration: 10 },
        { name: '📉 Gold Crash', desc: 'Gilded bubble pops — prices collapse overnight.', effect: 0.10, duration: 14 },
        { name: '⭐ Alchemy Event', desc: 'Ancient alchemy ritual transmutes shells to gold.', effect: 5.5, duration: 8 }
    ],
    '#00cc77': [
        { name: '🌿 Jade Surge', desc: 'Jade crabs emerge from emerald velvet currents!', effect: 7.5, duration: 9 },
        { name: '🍄 Blight', desc: 'Fungal blight silences Jade crab productivity.', effect: 0.09, duration: 12 },
        { name: '💎 Gemstone Vein', desc: 'Rare jade crystal seams discovered — prices explode.', effect: 6.0, duration: 7 }
    ],
    '#cc0033': [
        { name: '🩸 Blood Moon', desc: 'Crimson crabs awaken under the velvet moon!', effect: 9.0, duration: 8 },
        { name: '🪦 Cursed Waters', desc: 'Ancient curse halts Crimson crab output.', effect: 0.08, duration: 10 },
        { name: '⚔️ Crimson War', desc: 'Scarcity wars drive Crimson crab values sky-high.', effect: 7.0, duration: 6 }
    ],
    '#6600ff': [
        { name: '🌀 Void Storm', desc: 'A dimensional storm supercharges Void crabs!', effect: 10.0, duration: 7 },
        { name: '🌑 Event Horizon', desc: 'Void collapse — all output pulled into oblivion.', effect: 0.07, duration: 10 },
        { name: '⚫ Singularity', desc: 'Gravitational singularity concentrates Void energy.', effect: 8.0, duration: 5 }
    ],
    'cosmic': [
        { name: '🌌 Cosmic Awakening', desc: 'The cosmos aligns — Cosmic crabs transcend reality!', effect: 12.0, duration: 6 },
        { name: '🕳️ Heat Death', desc: 'Entropic collapse — Cosmic crabs go silent.', effect: 0.05, duration: 8 },
        { name: '🌠 Supernova', desc: 'Stellar explosion births infinite Cosmic crab energy.', effect: 10.0, duration: 4 }
    ]
};

const NEWS_EVENTS = [
    "Central Crab Bank slashes barnacle interest rates to historic lows",
    "Velvet Reef Casino reports record VIP Crab Chip circulation",
    "Deep Sea Reserve announces unlimited barnacle quantitative easing",
    "Crabphony Lounge bartender unveils glowing Blue Lagoon cocktail",
    "Crab hedge funds report record gains after Rainbow Crab short squeeze",
    "Scientists confirm Rainbow Crabs can predict market surges with 94% accuracy",
    "Crab Genome Project completes full sequencing — mutation labs buzz",
    "AI model trained on crab jazz achieves groove — demands cocktail hour",
    "New documentary 'Velvet Trench' premieres at Abyssal Film Festival",
    "Interdimensional crab portal spotted in Sector 7 — Cosmic sightings up",
    "Pink Crab jazz dance goes viral — 4.2 billion views in 48 hours",
    "Celebrity chef Gordon Ramsea endorses sustainable Blue Crab caviar",
    "Crab whisperer discovers acoustic harmony lures — breeders rejoice",
    "Crab Council votes 8-2 to extend Happy Hour in deep trenches",
    "Underwater thermal vent opens cozy new speakeasy lounge",
    "Mysterious bioluminescent event blankets entire Abyssal Zone"
];

const UPGRADE_CAPS = {
    filtration: 5,
    heating: 5,
    predatorGuard: 4,
    kelpFarm: 4,
    crabWhisperer: 3,
    marketInsider: 5,
    mutationBoost: 4
};

const ACHIEVEMENTS = {
    firstBlue:     { name: '🌊 Blue Blooded',    desc: 'Breed or import a Blue crab',     bonus: 0.02, unlocked: false },
    firstGreen:    { name: '🌿 Going Green',      desc: 'Breed your first Green crab',     bonus: 0.03, unlocked: false },
    firstPurple:   { name: '🔮 Purple Reign',     desc: 'Breed your first Purple crab',    bonus: 0.05, unlocked: false },
    firstRainbow:  { name: '🌈 Over the Rainbow', desc: 'Breed your first Rainbow crab',   bonus: 0.10, unlocked: false },
    firstCosmic:   { name: '🌌 Cosmic Royalty',   desc: 'Manifest a Cosmic crab',          bonus: 0.15, unlocked: false },
    pop20:         { name: '🏝️ Thriving Lounge',  desc: 'Have 20 crabs simultaneously',    bonus: 0.05, unlocked: false },
    score10k:      { name: '💎 Five Figures',     desc: 'Accumulate 10,000 points',        bonus: 0.05, unlocked: false },
    score1m:       { name: '🏆 Millionaire',      desc: 'Accumulate 1,000,000 points',     bonus: 0.10, unlocked: false },
    firstPrestige: { name: '⭐ Carcinized',       desc: 'Prestige for the first time',     bonus: 0.05, unlocked: false },
    prestige3:     { name: '🌟 Deep Cycler',      desc: 'Prestige 3 times',                bonus: 0.10, unlocked: false },
    survivor:      { name: '🛡️ Guarded',          desc: 'Repel or deflect a shark',        bonus: 0.04, unlocked: false },
    happyHour:     { name: '🥂 Life of the Bar',  desc: 'Activate Lounge Happy Hour',      bonus: 0.04, unlocked: false },
    highRoller:    { name: '🎰 Velvet High Roller', desc: 'Hit a 3-match in Shell Slots',  bonus: 0.06, unlocked: false },
    maestro:       { name: '🎵 Crab Maestro',     desc: 'Pet 25 crabs to play their tune', bonus: 0.04, unlocked: false }
};

const COCKTAILS = [
    {
        id: 'blueLagoon',
        icon: '🍸',
        name: 'Blue Lagoon Martini',
        desc: '+100% Mutation Odds for 60s',
        chipCost: 3,
        durationMs: 60000,
        color: '#00f5d4'
    },
    {
        id: 'oldFashioned',
        icon: '🥃',
        name: 'Barnacle Old Fashioned',
        desc: '2.5× Passive Income for 60s',
        chipCost: 4,
        durationMs: 60000,
        color: '#f5cb5c'
    },
    {
        id: 'champagne',
        icon: '🥂',
        name: 'Abyssal Champagne',
        desc: '2× Breed Speed & Auto-Swirl for 45s',
        chipCost: 4,
        durationMs: 45000,
        color: '#ffe399'
    },
    {
        id: 'coralTonic',
        icon: '🍹',
        name: 'Coral Cleanse Tonic',
        desc: 'Cures all crabs + 120s Tank Shield',
        chipCost: 2,
        durationMs: 120000,
        color: '#06d6a0'
    }
];

const SLOT_SYMBOLS = [
    { icon: '🦀', label: 'Red',     weight: 28, mult3: 4 },
    { icon: '🍸', label: 'Cocktail',weight: 22, mult3: 6 },
    { icon: '💎', label: 'Pearl',   weight: 18, mult3: 9 },
    { icon: '🪙', label: 'Barnacle',weight: 14, mult3: 14 },
    { icon: '🌈', label: 'Rainbow', weight: 10, mult3: 22 },
    { icon: '🌌', label: 'Cosmic',  weight: 8,  mult3: 40 }
];

const WHEEL_SLICES = [
    { label: '2× Pts',      color: '#134e4a', textColor: '#f5cb5c', reward: 'pts2' },
    { label: '+3 Chips',    color: '#2b1f12', textColor: '#ffd97d', reward: 'chips3' },
    { label: 'Happy Hr!',   color: '#4a1525', textColor: '#fff0c2', reward: 'happyHour' },
    { label: 'Free Crab',   color: '#0d3b46', textColor: '#00f5d4', reward: 'freeCrab' },
    { label: 'Mutate 2×',   color: '#2c1945', textColor: '#e0aaff', reward: 'mutateBuff' },
    { label: 'Bull Surge',  color: '#113a26', textColor: '#06d6a0', reward: 'bullMarket' },
    { label: '4× Pts',      color: '#3f2e0e', textColor: '#ffe399', reward: 'pts4' },
    { label: 'MEGA 8×',     color: '#6b1229', textColor: '#ffd97d', reward: 'jackpot' }
];

const CRAB_TRAITS = {
    classic: { name: 'Classic',      mult: 1.0, weight: 42, badge: '' },
    spiny:   { name: 'Spiny',        mult: 1.3, weight: 24, badge: '🦔' },
    twin:    { name: 'King Claw',    mult: 1.5, weight: 16, badge: '💪' },
    crowned: { name: 'Royal',        mult: 1.8, weight: 11, badge: '👑' },
    biolum:  { name: 'Bioluminescent', mult: 2.2, weight: 7, badge: '✨' }
};

const CRAB_ELEMENTS = {
    plain:     { name: 'Plain',     mult: 1.0, weight: 45, color: null },
    spark:     { name: 'Electric',  mult: 1.4, weight: 22, color: '#00f5d4' },
    ember:     { name: 'Ember',     mult: 1.7, weight: 16, color: '#ff9f1c' },
    abyssal:   { name: 'Abyssal',   mult: 2.1, weight: 11, color: '#a855f7' },
    prismatic: { name: 'Prismatic', mult: 2.8, weight: 6,  color: '#f5cb5c' }
};
