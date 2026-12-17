/* ============================================================
   CRABPHONY 5.0 — BREEDING SLOTS & VELVET CASINO ENGINE
   ============================================================ */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- STATE ---
let score = 0;
let goldenBarnacles = 0;
let abyssalPearls = 0;
let prestigeCount = 0;
let globalMultiplier = 1;
let vipChips = 3;
let vibeMeter = 0;
let happyHourRemaining = 0;
let activeBuffs = { blueLagoon: 0, oldFashioned: 0, champagne: 0, coralTonic: 0 };

let discoveredTiers = new Set(['#ff4d4d']);
let stats = { breeds: 0, mutations: 0, sharksRepelled: 0, pets: 0, spins: 0 };

let crabs = [];
let foods = [];
let particles = [];
let coins = [];
let floatingTexts = [];
let martiniStock = []; // crabs queued in Martini glass ready to ring bell!
let shark = null;

let parentAIdx = 0;
let parentBIdx = 1;
let slotSpinning = false;
let martiniPipeOn = false;
let flutePipeOn = false;
let martiniPipeTimer = 0;
let flutePipeTimer = 0;

let isPointerDown = false;
let pointerX = 0;
let pointerY = 0;
let grabbedCrab = null;
let dragMoved = false;
let dragStartX = 0;
let dragStartY = 0;

let shakeTimer = 0;
let shakeAmp = 0;
let currentOrder = null;
let clamCooldown = 6;   // opens quickly on first visit so players discover the Giant Pearl Clam!
let clamOpen = 0;       // 0..1 animation state
let pointerInTank = false;
let lastWakeMs = 0;
let petCombo = 0;
let petComboTimer = 0;
let codexFilter = 'all';
let ledgerSort = 'yield';
let roomZoom = 1;
let barnabySpeechTimer = null;

// Tasteful First-Run Coaching Tips (auto-advances & remembers dismissal)
const FIRST_RUN_STEPS = [
    { key: 'spin',     text: 'Pull the red lever (or press Space) to splice a new crab.' },
    { key: 'interact', text: 'Click water to drop bait, or click crabs for Jazz Combos.' },
    { key: 'parents',  text: 'Click or drag crabs into the 2 Portholes to steer mutations.' },
    { key: 'martini',  text: 'Flip 🍸 MARTINI (or drag a crab in), then ring the Bell (+35%)!' },
    { key: 'explore',  text: 'Crack the glowing Pearl Clam & visit Barnaby for Crab-Jack!' }
];
let tutorialStep = 0;
let tutorialDone = false;
let tutorialAutoHideTimer = null;

function renderFirstRunTip(animateAdvance = false) {
    const bar = document.getElementById('firstRunTip');
    if (!bar) return;
    if (tutorialDone || tutorialStep >= FIRST_RUN_STEPS.length) {
        bar.classList.remove('visible');
        return;
    }
    const step = FIRST_RUN_STEPS[tutorialStep];
    const badge = document.getElementById('tipStepBadge');
    const txt = document.getElementById('tipText');
    const dots = document.getElementById('tipDots');
    if (badge) badge.textContent = `TIP ${tutorialStep + 1}/${FIRST_RUN_STEPS.length}`;
    if (txt) txt.textContent = step.text;
    if (dots) {
        dots.innerHTML = FIRST_RUN_STEPS.map((_, i) =>
            `<span class="tip-dot ${i < tutorialStep ? 'done' : i === tutorialStep ? 'cur' : ''}"></span>`
        ).join('');
    }
    bar.classList.add('visible');
    if (animateAdvance) {
        bar.classList.remove('step-advance');
        void bar.offsetWidth;
        bar.classList.add('step-advance');
    }
    clearTimeout(tutorialAutoHideTimer);
    if (tutorialStep === FIRST_RUN_STEPS.length - 1) {
        tutorialAutoHideTimer = setTimeout(() => {
            tutorialDone = true;
            renderFirstRunTip();
            saveGame();
        }, 8500);
    }
}

function completeTipStep(key) {
    if (tutorialDone || tutorialStep >= FIRST_RUN_STEPS.length) return;
    if (FIRST_RUN_STEPS[tutorialStep].key !== key) return;
    tutorialStep++;
    if (tutorialStep >= FIRST_RUN_STEPS.length) tutorialDone = true;
    renderFirstRunTip(true);
    saveGame();
}

function barnabySay(text) {
    const el = document.getElementById('barnabySpeech');
    if (!el) return;
    el.textContent = text;
    el.classList.add('visible');
    clearTimeout(barnabySpeechTimer);
    barnabySpeechTimer = setTimeout(() => el.classList.remove('visible'), 3600);
}

let predatorTimerSec = 0;
let diseaseTimerSec = 0;
let autoFeederTimerSec = 0;
let kelpFarmTimerSec = 0;
let marketTickSec = 0;
let autosaveTimerSec = 0;
let uiRefreshSec = 0;

let loopId = null;
let lastFrameTime = performance.now();
let savedData = null;

const upgrades = {
    tankCapacity:    { level: 0, baseCost: 100,   factor: 1.5  },
    blueCrabsBought: { level: 0, baseCost: 50,    factor: 1.15 },
    autoFeeder:      { level: 0, baseCost: 200,   factor: 1.5  },
    mutationLab:     { level: 0, baseCost: 500,   factor: 1.8  },
    filtration:      { level: 0, baseCost: 400,   factor: 1.6  },
    heating:         { level: 0, baseCost: 1000,  factor: 2.0  },
    predatorGuard:   { level: 0, baseCost: 750,   factor: 2.0  },
    kelpFarm:        { level: 0, baseCost: 600,   factor: 1.8  },
    crabWhisperer:   { level: 0, baseCost: 3000,  factor: 2.0  },
    marketInsider:   { level: 0, baseCost: 2500,  factor: 2.2  },
    mutationBoost:   { level: 0, baseCost: 8000,  factor: 2.5  }
};

// ============================================================
//  HELPERS & RATES
// ============================================================
function fmtNum(v) {
    if (!isFinite(v)) return 'MAX';
    if (v >= 1e12) return (v / 1e12).toFixed(2) + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3)  return (v / 1e3).toFixed(2) + 'K';
    return v >= 100 ? Math.floor(v).toString() : v.toFixed(1);
}

function getTierIndex(color) {
    const idx = TIER_ORDER.indexOf(color);
    return idx === -1 ? 0 : idx;
}

function getTierDisplayColor(val) {
    return val === 'rainbow' ? '#f5cb5c' : val === 'cosmic' ? '#d4a5ff' : val;
}

function getHighestOwnedTier() {
    if (crabs.length === 0) return null;
    return crabs.reduce((best, c) => getTierIndex(c.color) > getTierIndex(best) ? c.color : best, crabs[0].color);
}

function isProtected(crab, cachedHighest) {
    if (IMMORTAL_TIERS.has(crab.color) || crab.color === 'rainbow') return true;
    const highest = cachedHighest !== undefined ? cachedHighest : getHighestOwnedTier();
    return crab.color === highest;
}

function getAchievementBonus() {
    return Object.values(ACHIEVEMENTS).reduce((s, a) => s + (a.unlocked ? a.bonus : 0), 0);
}

function recomputeGlobalMultiplier() {
    globalMultiplier = 1 + goldenBarnacles * 0.5 + abyssalPearls * 1.5;
}

function getCost(key) {
    const cap = UPGRADE_CAPS[key];
    if (cap !== undefined && upgrades[key].level >= cap) return Infinity;
    if (key === 'autoFeeder' && 10000 - upgrades.autoFeeder.level * 1000 <= 1500) return Infinity;
    return Math.floor(upgrades[key].baseCost * Math.pow(upgrades[key].factor, upgrades[key].level));
}

function getActiveIncomeMultiplier() {
    let mult = globalMultiplier * (1 + getAchievementBonus());
    if (happyHourRemaining > 0) mult *= 2.0;
    if (activeBuffs.oldFashioned > 0) mult *= 2.5;
    return mult;
}

function getActiveMutationMult() {
    let mult = (1 + upgrades.mutationLab.level * 0.1) * (1 + upgrades.mutationBoost.level * 0.5);
    if (happyHourRemaining > 0) mult *= 1.75;
    if (activeBuffs.blueLagoon > 0) mult *= 2.0;
    return mult;
}

function getTotalIncomePerSecond() {
    const activeMult = getActiveIncomeMultiplier();
    let total = 0;
    for (const c of crabs) {
        const marketVal = market.getPrice(c.color);
        const tierIdx = getTierIndex(c.color);
        const heatingBonus = tierIdx >= 4 ? (1 + upgrades.heating.level * 0.5) : 1;
        total += marketVal * c.getTraitMultiplier() * activeMult * heatingBonus;
    }
    return total;
}

function getSpinCost() {
    return Math.max(15, Math.floor(getTotalIncomePerSecond() * 8));
}

function getChipPurchasePrice() {
    return Math.max(200, Math.floor(getTotalIncomePerSecond() * 18));
}

// ============================================================
//  MARKET
// ============================================================
class CrabMarket {
    constructor() {
        this.prices = {};
        this.priceHistory = {};
        this.activeEvents = {};
        this.eventLog = [];
        for (const h of TIER_ORDER) {
            this.prices[h] = CRAB_TIERS[h].value;
            this.priceHistory[h] = [CRAB_TIERS[h].value];
        }
    }

    tick() {
        for (let idx = 0; idx < TIER_ORDER.length; idx++) {
            const h = TIER_ORDER[idx];
            const base = CRAB_TIERS[h].value;
            if (!this.activeEvents[h] && Math.random() < 0.0045) {
                const events = MARKET_EVENTS[h];
                const evt = events[Math.floor(Math.random() * events.length)];
                this.activeEvents[h] = { event: evt, ticksLeft: evt.duration };
                this.eventLog.unshift({ time: Date.now(), name: evt.name, desc: evt.desc, color: h });
                if (this.eventLog.length > 8) this.eventLog.pop();
                showBreakingNews(`${evt.name} — ${NEWS_EVENTS[Math.floor(Math.random() * NEWS_EVENTS.length)]}`, h);
            }
            const drift = (Math.random() - 0.48) * 0.06;
            const noise = (Math.random() - 0.5) * (0.04 + idx * 0.008);
            if (this.activeEvents[h]) {
                const ae = this.activeEvents[h];
                this.prices[h] += (base * ae.event.effect - this.prices[h]) * 0.09 + noise * base * 0.5;
                ae.ticksLeft--;
                if (ae.ticksLeft <= 0) delete this.activeEvents[h];
            } else {
                this.prices[h] += (base - this.prices[h]) * 0.015 + drift * base + noise * base;
            }
            this.prices[h] = Math.max(base * 0.05, Math.min(base * 10, this.prices[h]));
            this.priceHistory[h].push(this.prices[h]);
            if (this.priceHistory[h].length > 36) this.priceHistory[h].shift();
        }
        renderMarketUI();
    }

    getPrice(color) { return this.prices[color] || CRAB_TIERS[color]?.value || 1; }
    getPriceChange(color) {
        const hist = this.priceHistory[color];
        if (!hist || hist.length < 2) return 0;
        return ((hist[hist.length - 1] - hist[hist.length - 2]) / hist[hist.length - 2]) * 100;
    }
}

let market = new CrabMarket();

// ============================================================
//  PARTICLES, COINS, FOOD & ORDERS
// ============================================================
function spawnParticles(x, y, color, count, big = false) {
    for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (big ? 50 : 25) + Math.random() * (big ? 90 : 50);
        const c = color === 'rainbow' ? `hsl(${Math.random() * 360},100%,62%)`
                : color === 'cosmic' ? '#c084fc' : color;
        particles.push({
            x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 20,
            color: c, size: big ? 3.5 : 2, life: 0, maxLife: 0.55 + Math.random() * 0.35
        });
    }
}

function addFloatText(x, y, text, color = '#f5cb5c', big = false) {
    floatingTexts.push({ x, y, text, color, big, life: 0, maxLife: big ? 1.4 : 0.95 });
}

function spawnCoinBurst(x, y, count = 6, shake = 3) {
    shakeTimer = Math.max(shakeTimer, 0.2);
    shakeAmp = Math.max(shakeAmp, shake);
    for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const spd = 90 + Math.random() * 120;
        coins.push({
            x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 30,
            spin: Math.random() * Math.PI * 2, life: 0, maxLife: 0.9 + Math.random() * 0.3
        });
    }
}

const ORDER_POOL = [
    { type: 'spin',  goal: 2, label: 'Spin Slots 2×' },
    { type: 'feed',  goal: 5, label: 'Drop 5 Bait' },
    { type: 'pet',   goal: 4, label: 'Pet 4 Crabs' },
    { type: 'breed', goal: 2, label: 'Breed 2 Crabs' }
];

function rollNewOrder() {
    const p = ORDER_POOL[Math.floor(Math.random() * ORDER_POOL.length)];
    currentOrder = { type: p.type, goal: p.goal, progress: 0, label: p.label };
}

function advanceOrder(type, amt = 1) {
    if (!currentOrder) rollNewOrder();
    if (currentOrder.type !== type) return;
    currentOrder.progress += amt;
    if (currentOrder.progress >= currentOrder.goal) {
        const pts = Math.max(45, getTotalIncomePerSecond() * 20);
        score += pts;
        vipChips += 2;
        AudioEngine.play('jackpot');
        spawnCoinBurst(canvas.width * 0.5, canvas.height * 0.35, 10, 4);
        addFloatText(canvas.width * 0.5, canvas.height * 0.32, `🍸 ORDER DONE! +${fmtNum(pts)} & +2 🎟️`, '#f5cb5c', true);
        rollNewOrder();
        saveGame();
    }
}

class Food {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 42;
        this.vy = 28 + Math.random() * 24;
        this.size = 5;
        this.age = 0;
        this.phase = Math.random() * 6.28;
    }
    update(dt) {
        this.age += dt;
        const sandY = canvas.height - 20 + Math.sin(this.x * 0.035) * 3;
        if (this.y < sandY) {
            // Gravity + water drag + gentle reef drift while sinking!
            this.vy = Math.min(48, this.vy + 72 * dt);
            this.vx *= Math.pow(0.24, dt);
            this.x = Math.max(14, Math.min(canvas.width - 14, this.x + (this.vx + Math.sin(this.age * 3.8 + this.phase) * 9) * dt));
            this.y = Math.min(sandY, this.y + this.vy * dt);
        }
    }
    draw(ctx) {
        const p = 1 + Math.sin(this.age * 6) * 0.16;
        ctx.save();
        ctx.fillStyle = '#fbe296';
        ctx.shadowBlur = 9;
        ctx.shadowColor = '#f5cb5c';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * p, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x - 1.5, this.y - 1.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ============================================================
//  CRAB CLASS
// ============================================================
class Crab {
    constructor(x, y, color, trait = 'classic', element = 'plain') {
        this.x = x;
        this.y = y;
        this.color = color;
        this.trait = CRAB_TRAITS[trait] ? trait : 'classic';
        this.element = CRAB_ELEMENTS[element] ? element : 'plain';
        this.size = 27;
        const spd = 36 + Math.random() * 24;
        const a = Math.random() * Math.PI * 2;
        this.vx = Math.cos(a) * spd;
        this.vy = Math.sin(a) * spd;
        this.chuteDrop = false;
        this.squash = 0;
        this.squashVel = 0;
        this.isFed = false;
        this.pointValue = CRAB_TIERS[this.color]?.value || 0.2;
        this.wobble = Math.random() * Math.PI * 2;
        this.age = 0;
        this.dead = false;
        this.infected = false;
        this.infectedAge = 0;
        this.happyTimer = 0;
        this.breedCooldown = 0;
        this.highlightTimer = 0;
        this.chipTimer = 2.5 + Math.random() * 4.5;
        this.maxAge = (CRAB_TIERS[this.color]?.maxAge || 18000) + upgrades.filtration.level * 2000;
    }

    getTraitMultiplier() {
        return (CRAB_TRAITS[this.trait]?.mult || 1) * (CRAB_ELEMENTS[this.element]?.mult || 1);
    }

    getFullName() {
        const el = this.element !== 'plain' ? `${CRAB_ELEMENTS[this.element].name} ` : '';
        const tr = this.trait !== 'classic' ? `${CRAB_TRAITS[this.trait].name} ` : '';
        return `${el}${tr}${CRAB_TIERS[this.color].name} Crab`;
    }

    update(dt, nowMs, highestTier) {
        const framesEq = dt * 60;
        const isImmortal = IMMORTAL_TIERS.has(this.color) || this.color === 'rainbow' || this.color === highestTier;

        this.age += framesEq;
        if (!isImmortal && this.age >= this.maxAge) { this.dead = true; return; }
        if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - dt);
        if (this.breedCooldown > 0) this.breedCooldown = Math.max(0, this.breedCooldown - dt);
        if (this.highlightTimer > 0) this.highlightTimer = Math.max(0, this.highlightTimer - dt);

        if (isImmortal && this.infected) { this.infected = false; this.infectedAge = 0; }
        if (this.infected) {
            this.infectedAge += framesEq;
            if (this.infectedAge >= 1800) { this.dead = true; return; }
        }

        const marketVal = market.getPrice(this.color);
        const tierIdx = getTierIndex(this.color);
        const heatingBonus = tierIdx >= 4 ? (1 + upgrades.heating.level * 0.5) : 1;
        const earnPerSec = marketVal * this.getTraitMultiplier() * getActiveIncomeMultiplier() * heatingBonus;
        score += earnPerSec * dt;

        // Continuously stream gleaming casino poker chips from crabs UP into CREDITS!
        this.chipTimer -= dt;
        if (this.chipTimer <= 0) {
            this.chipTimer = 1.9 + Math.random() * 2.4;
            const chipColors = ['#dc2626', '#2563eb', '#059669', '#d9a441', '#9333ea'];
            const cCol = chipColors[tierIdx % chipColors.length];
            if (typeof RoomPhysics !== 'undefined') {
                RoomPhysics.launchCrabChipToCredits(this.x, this.y - this.size * 0.3, cCol);
            }
            if (Math.random() < 0.72) {
                addFloatText(this.x, this.y - this.size * 0.65, `+$${fmtNum(Math.max(1, earnPerSec * 2.2))}`, '#86efac', false);
            }
        }

        if (grabbedCrab === this) {
            this.x += (pointerX - this.x) * Math.min(1, dt * 18);
            this.y += (pointerY - this.y) * Math.min(1, dt * 18);
            this.wobble += 8 * dt;
            return;
        }

        // Elastic squash-and-stretch spring recovery
        const sqAcc = -110 * this.squash - 9.5 * this.squashVel;
        this.squashVel += sqAcc * dt;
        this.squash += this.squashVel * dt;

        // Real gravity plunge + buoyancy deceleration when dropping from the slot chute!
        if (this.chuteDrop) {
            this.vy += 320 * dt;
            this.vy *= Math.pow(0.16, dt);
            this.y += this.vy * dt;
            this.x += this.vx * 0.4 * dt;
            if (this.y > 78 || this.vy < 42) {
                this.chuteDrop = false;
                this.squashVel = -3.4; // buoyant elastic rebound!
            }
            return;
        }

        let ax = 0, ay = 0;
        if (!this.isFed && foods.length > 0) {
            let nearest = null, bestDist = 260;
            for (const f of foods) {
                const d = Math.hypot(f.x - this.x, f.y - this.y);
                if (d < bestDist) { bestDist = d; nearest = f; }
            }
            if (nearest && bestDist > 1) {
                ax += ((nearest.x - this.x) / bestDist) * 150;
                ay += ((nearest.y - this.y) / bestDist) * 150;
            }
        } else if (this.isFed && this.breedCooldown <= 0) {
            let mate = null, bestDist = 220 * (1 + upgrades.crabWhisperer.level * 0.35);
            for (const other of crabs) {
                if (other !== this && other.isFed && other.breedCooldown <= 0) {
                    const d = Math.hypot(other.x - this.x, other.y - this.y);
                    if (d < bestDist) { bestDist = d; mate = other; }
                }
            }
            if (mate && bestDist > 1) {
                ax += ((mate.x - this.x) / bestDist) * 115;
                ay += ((mate.y - this.y) / bestDist) * 115;
            }
        }

        ax += (Math.random() - 0.5) * 32;
        ay += (Math.random() - 0.5) * 32;

        const spdMult = happyHourRemaining > 0 ? 1.35 : 1;
        this.vx += ax * dt;
        this.vy += ay * dt;
        const mag = Math.hypot(this.vx, this.vy) || 1;
        const maxSpd = 82 * spdMult, minSpd = 24;
        if (mag > maxSpd) { this.vx = (this.vx / mag) * maxSpd; this.vy = (this.vy / mag) * maxSpd; }
        else if (mag < minSpd) { this.vx = (this.vx / mag) * minSpd; this.vy = (this.vy / mag) * minSpd; }

        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.wobble += 3.6 * dt;

        const pad = this.size + 6;
        if (this.x < pad) { this.x = pad; this.vx = Math.abs(this.vx); }
        if (this.x > canvas.width - pad) { this.x = canvas.width - pad; this.vx = -Math.abs(this.vx); }
        if (this.y < 36) { this.y = 36; this.vy = Math.abs(this.vy); }
        if (this.y > canvas.height - 26) { this.y = canvas.height - 26; this.vy = -Math.abs(this.vy); }

        if (!this.isFed) {
            for (let i = foods.length - 1; i >= 0; i--) {
                if (Math.hypot(this.x - foods[i].x, this.y - foods[i].y) < this.size + 6) {
                    this.isFed = true;
                    foods.splice(i, 1);
                    addVibe(3.5);
                    break;
                }
            }
        }

        if (this.isFed && this.breedCooldown <= 0) {
            const breedR = this.size * 1.6 * (1 + upgrades.crabWhisperer.level * 0.4);
            for (const other of crabs) {
                if (other !== this && other !== grabbedCrab && other.isFed && other.breedCooldown <= 0 &&
                    Math.hypot(this.x - other.x, this.y - other.y) < breedR) {
                    this.tryPairBreed(other);
                    break;
                }
            }
        }
    }

    tryPairBreed(other) {
        this.isFed = false;
        other.isFed = false;
        this.breedCooldown = 2.0;
        other.breedCooldown = 2.0;
        const maxPop = 10 + upgrades.tankCapacity.level * 5;
        if (crabs.length < maxPop) {
            this.breed(other);
        } else {
            const bonus = Math.max(8, (market.getPrice(this.color) + market.getPrice(other.color)) * 2.5 * getActiveIncomeMultiplier());
            score += bonus;
            addFloatText(this.x, this.y - 20, `+${fmtNum(bonus)}`, '#00f5d4');
        }
    }

    breed(other) {
        const base = this.pointValue <= other.pointValue ? this.color : other.color;
        const data = CRAB_TIERS[base];
        let baby = '#ff4d4d', mutated = false;
        if (data && data.next) {
            const chance = Math.min(0.95, CRAB_TIERS[data.next].baseMutate * getActiveMutationMult());
            if (Math.random() < chance) { baby = data.next; mutated = true; }
            else baby = Math.random() < 0.65 ? base : (data.prev || '#ff4d4d');
        }

        let babyTrait = Math.random() < 0.5 ? this.trait : other.trait;
        let babyElem = Math.random() < 0.5 ? this.element : other.element;
        if (Math.random() < 0.14) { const tk = Object.keys(CRAB_TRAITS); babyTrait = tk[Math.floor(Math.random() * tk.length)]; }
        if (Math.random() < 0.12) { const ek = Object.keys(CRAB_ELEMENTS); babyElem = ek[Math.floor(Math.random() * ek.length)]; }

        stats.breeds++;
        const isNew = !discoveredTiers.has(baby);
        discoveredTiers.add(baby);

        if (mutated) {
            stats.mutations++;
            addVibe(9);
            if (Math.random() < 0.35 || isNew) vipChips++;
        } else addVibe(4);

        advanceOrder('breed', 1);
        spawnParticles(this.x, this.y, baby, mutated || isNew ? 16 : 8, mutated || isNew);
        if (isNew || mutated) {
            AudioEngine.play('rareBreed');
            spawnCoinBurst(this.x, this.y, isNew ? 8 : 4, 3);
            addFloatText(this.x, this.y - 18, isNew ? `★ ${CRAB_TIERS[baby].name.toUpperCase()}!` : `MUTATION!`, '#f5cb5c', true);
        } else {
            AudioEngine.playCrabNote(getTierIndex(baby));
        }

        crabs.push(new Crab(this.x, this.y, baby, babyTrait, babyElem));
    }

    draw(ctx, nowMs, highestTier) {
        const rainbowHue = this.color === 'rainbow' ? (nowMs / 6 + this.wobble * 20) % 360
                         : this.color === 'cosmic' ? (360 - (nowMs / 3.5 + this.wobble * 28) % 360) : undefined;
        const hopOffset = this.happyTimer > 0 ? -Math.abs(Math.sin(this.happyTimer * 18)) * 8 : (grabbedCrab === this ? -6 : 0);
        const tilt = grabbedCrab === this ? Math.sin(nowMs * 0.015) * 0.15 : (this.vx * 0.0014);

        if (this.highlightTimer > 0) {
            ctx.save();
            ctx.strokeStyle = '#f5cb5c';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size + 8 + Math.sin(nowMs * 0.02) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        const lookDx = pointerInTank ? (pointerX - this.x) / 140 : undefined;
        const lookDy = pointerInTank ? (pointerY - this.y) / 140 : undefined;
        const sq = Math.max(-0.26, Math.min(0.32, this.squash || 0));
        drawCrabOnCanvas(ctx, this.x, this.y + Math.sin(this.wobble) * 1.8, this.size, this.color, this.isFed, this.vx < 0, rainbowHue, this.wobble, {
            time: nowMs,
            trait: this.trait,
            element: this.element,
            hopOffset,
            tilt,
            squashX: 1 + sq,
            squashY: 1 - sq,
            lookDx: this.vx < 0 && lookDx !== undefined ? -lookDx : lookDx,
            lookDy,
            grabbed: grabbedCrab === this,
            happy: this.happyTimer > 0,
            isCrown: this.color === highestTier && getTierIndex(this.color) >= 4,
            happyHour: happyHourRemaining > 0
        });

        if (this.isFed) {
            ctx.save();
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ff66b3';
            ctx.fillText('♥', this.x, this.y - this.size - 4 + Math.sin(nowMs * 0.006 + this.wobble) * 2);
            ctx.restore();
        }
    }
}

// ============================================================
//  3-REEL BREEDING SLOT MACHINE + LEVER + CHUTE SPAWN
// ============================================================
function pickWeightedKey(obj) {
    const keys = Object.keys(obj);
    const total = keys.reduce((s, k) => s + obj[k].weight, 0);
    let r = Math.random() * total;
    for (const k of keys) { r -= obj[k].weight; if (r <= 0) return k; }
    return keys[0];
}

function renderReelCanvas(canvasId, color, trait, element) {
    const cv = document.getElementById(canvasId);
    if (!cv) return;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    drawCrabOnCanvas(g, cv.width * 0.5, cv.height * 0.58, 17, color, false, false, color === 'rainbow' ? (performance.now() * 0.12) % 360 : undefined, 0.4, {
        time: performance.now(),
        trait: trait || 'classic',
        element: element || 'plain'
    });
}

function renderDefaultReels() {
    renderReelCanvas('reelColorCanvas', '#ff4d4d', 'classic', 'plain');
    renderReelCanvas('reelTraitCanvas', '#e11d48', 'classic', 'plain');
    renderReelCanvas('reelElemCanvas', '#38bdf8', 'classic', 'plain');
}

function pullSlotLever(isVipSuperSpin = false) {
    AudioEngine.init();
    if (slotSpinning) return;
    const cost = getSpinCost();
    if (isVipSuperSpin) {
        if (vipChips < 1) {
            showThreat('Need 1 🎟️ VIP Chip for High-Roller INSERT Spin!', '#f5cb5c');
            return;
        }
        vipChips--;
    } else {
        if (score < cost) {
            showThreat(`Need ${fmtNum(cost)} credits to spin!`, '#f5cb5c');
            return;
        }
        score -= cost;
    }
    stats.spins++;
    advanceOrder('spin', 1);

    const leverEl = document.getElementById('slotLever');
    if (leverEl) {
        leverEl.classList.add('pulled');
        setTimeout(() => leverEl.classList.remove('pulled'), 340);
    }
    const cabEl = document.getElementById('slotCabinetEl');
    if (cabEl) {
        cabEl.classList.remove('cabinet-bump');
        void cabEl.offsetWidth;
        cabEl.classList.add('cabinet-bump');
    }
    if (typeof RoomPhysics !== 'undefined') RoomPhysics.joltRopes();

    slotSpinning = true;
    const rCol = document.getElementById('reelColor');
    const rTrt = document.getElementById('reelTrait');
    const rElm = document.getElementById('reelElem');
    [rCol, rTrt, rElm].forEach(el => {
        el?.classList.remove('reel-locked', 'reel-rare');
        el?.classList.add('spinning');
    });

    // Determine outcome biased by Parent Portholes A & B!
    const pA = crabs[parentAIdx] || crabs[0];
    const pB = crabs[parentBIdx] || crabs[1] || pA;
    const baseIdx = Math.max(0, Math.min(getTierIndex(pA?.color || '#ff4d4d'), getTierIndex(pB?.color || '#ff4d4d')));
    const nextIdx = Math.min(TIER_ORDER.length - 1, baseIdx + 1);
    const nextCol = TIER_ORDER[nextIdx];
    const mutChance = Math.min(0.95, CRAB_TIERS[nextCol].baseMutate * getActiveMutationMult() * (isVipSuperSpin ? 2.2 : 1));
    const chosenColor = (isVipSuperSpin || Math.random() < mutChance) ? nextCol : (Math.random() < 0.7 ? (pA?.color || '#ff4d4d') : TIER_ORDER[Math.floor(Math.random() * (nextIdx + 1))]);

    const rareTraits = Object.keys(CRAB_TRAITS).filter(k => k !== 'classic');
    const rareElems = Object.keys(CRAB_ELEMENTS).filter(k => k !== 'plain');
    const chosenTrait = isVipSuperSpin
        ? rareTraits[Math.floor(Math.random() * rareTraits.length)]
        : (Math.random() < 0.35 && pA ? (Math.random() < 0.5 ? pA.trait : pB.trait) : pickWeightedKey(CRAB_TRAITS));
    const chosenElem = isVipSuperSpin
        ? rareElems[Math.floor(Math.random() * rareElems.length)]
        : (Math.random() < 0.35 && pA ? (Math.random() < 0.5 ? pA.element : pB.element) : pickWeightedKey(CRAB_ELEMENTS));

    const traitKeys = Object.keys(CRAB_TRAITS);
    const elemKeys = Object.keys(CRAB_ELEMENTS);

    const ticker = setInterval(() => {
        AudioEngine.play('slotTick');
        if (rCol?.classList.contains('spinning')) {
            const c = TIER_ORDER[Math.floor(Math.random() * (nextIdx + 1))];
            document.getElementById('reelColorTxt').textContent = CRAB_TIERS[c].name;
            document.getElementById('reelColorTxt').style.color = getTierDisplayColor(c) === '#ffffff' ? '#1e293b' : getTierDisplayColor(c);
            renderReelCanvas('reelColorCanvas', c, 'classic', 'plain');
        }
        if (rTrt?.classList.contains('spinning')) {
            const t = traitKeys[Math.floor(Math.random() * traitKeys.length)];
            document.getElementById('reelTraitTxt').textContent = CRAB_TRAITS[t].name;
            renderReelCanvas('reelTraitCanvas', '#e11d48', t, 'plain');
        }
        if (rElm?.classList.contains('spinning')) {
            const e = elemKeys[Math.floor(Math.random() * elemKeys.length)];
            document.getElementById('reelElemTxt').textContent = CRAB_ELEMENTS[e].name;
            renderReelCanvas('reelElemCanvas', '#38bdf8', 'classic', e);
        }
    }, 85);

    setTimeout(() => {
        rCol?.classList.remove('spinning');
        rCol?.classList.add('reel-locked');
        document.getElementById('reelColorTxt').textContent = CRAB_TIERS[chosenColor].name;
        document.getElementById('reelColorTxt').style.color = getTierDisplayColor(chosenColor) === '#ffffff' ? '#1e293b' : getTierDisplayColor(chosenColor);
        renderReelCanvas('reelColorCanvas', chosenColor, 'classic', 'plain');
        AudioEngine.play('upgrade');
    }, 520);

    setTimeout(() => {
        rTrt?.classList.remove('spinning');
        rTrt?.classList.add('reel-locked');
        if (chosenTrait !== 'classic') rTrt?.classList.add('reel-rare');
        document.getElementById('reelTraitTxt').textContent = CRAB_TRAITS[chosenTrait].name;
        renderReelCanvas('reelTraitCanvas', chosenColor, chosenTrait, 'plain');
        AudioEngine.play('upgrade');
    }, 840);

    setTimeout(() => {
        clearInterval(ticker);
        rElm?.classList.remove('spinning');
        rElm?.classList.add('reel-locked');
        if (chosenElem !== 'plain') rElm?.classList.add('reel-rare');
        document.getElementById('reelElemTxt').textContent = CRAB_ELEMENTS[chosenElem].name;
        renderReelCanvas('reelElemCanvas', chosenColor, chosenTrait, chosenElem);
        slotSpinning = false;

        // Flash chute & marquee bulbs!
        const chute = document.getElementById('chuteBar');
        chute?.classList.add('chute-active');
        cabEl?.classList.add('jackpot-flash');
        setTimeout(() => { chute?.classList.remove('chute-active'); cabEl?.classList.remove('jackpot-flash'); }, 650);

        // Drop new crab down from chute into tank with gravity plunge & elastic splash!
        completeTipStep('spin');
        const maxPop = 10 + upgrades.tankCapacity.level * 5;
        if (crabs.length < maxPop) {
            const dropX = canvas.width * 0.5 + (Math.random() - 0.5) * 64;
            const nc = new Crab(dropX, 18, chosenColor, chosenTrait, chosenElem);
            nc.chuteDrop = true;
            nc.vy = 235;
            nc.squash = -0.22; // stretched vertically during fall, then squashes in water!
            crabs.push(nc);
            discoveredTiers.add(chosenColor);
            TankRenderer.addWaterSplash(dropX / Math.max(1, canvas.width), 1.35);
            spawnParticles(nc.x, 22, '#bae6fd', 12, false);
            spawnParticles(nc.x, 30, chosenColor, 18, true);
            spawnCoinBurst(nc.x, 42, 6, 3.5);
            AudioEngine.play('rareBreed');
            addFloatText(nc.x, 56, `▼ ${nc.getFullName()}!`, '#fbe296', true);
            if (chosenTrait !== 'classic' || chosenElem !== 'plain' || isVipSuperSpin) {
                barnabySay(`Ooh, ${nc.getFullName()}! House is sweating!`);
                const cabR = document.getElementById('slotCabinetEl')?.getBoundingClientRect();
                if (cabR && typeof RoomPhysics !== 'undefined') RoomPhysics.launchConfetti(cabR.left + cabR.width * 0.5, cabR.top + 80, 28);
            }
        } else {
            const jackpot = cost * 2.2;
            score += jackpot;
            vipChips++;
            spawnCoinBurst(canvas.width * 0.5, 45, 10, 4.5);
            AudioEngine.play('jackpot');
            addFloatText(canvas.width * 0.5, 55, `FULL TANK JACKPOT +${fmtNum(jackpot)} & +1 🎟️!`, '#fbe296', true);
            barnabySay('Full Tank Jackpot! High-roller style!');
            const cabR = document.getElementById('slotCabinetEl')?.getBoundingClientRect();
            if (cabR && typeof RoomPhysics !== 'undefined') RoomPhysics.launchConfetti(cabR.left + cabR.width * 0.5, cabR.top + 90, 34);
        }
        updateUI(true);
        saveGame();
    }, 1160);
}

// ============================================================
//  MARTINI SELL GLASS, VACUUM PIPES & CLIPBOARD LEDGER
// ============================================================
function getMartiniValue() {
    const insiderBonus = 1 + upgrades.marketInsider.level * 0.25;
    return martiniStock.reduce((sum, c) => sum + market.getPrice(c.color) * c.getTraitMultiplier() * 13.5 * getActiveIncomeMultiplier() * insiderBonus, 0);
}

function ringMartiniBell() {
    AudioEngine.init();
    const bellBtn = document.getElementById('btnRingSellBell');
    if (bellBtn) {
        bellBtn.classList.add('bell-rung');
        setTimeout(() => bellBtn.classList.remove('bell-rung'), 260);
    }
    const cartEl = document.getElementById('barCartEl');
    if (cartEl) {
        cartEl.classList.remove('cart-bounce');
        void cartEl.offsetWidth;
        cartEl.classList.add('cart-bounce');
    }
    if (martiniStock.length === 0) {
        AudioEngine.play('slotTick');
        addVibe(4);
        if (typeof RoomPhysics !== 'undefined') RoomPhysics.martiniSim.splash(0.55);
        barnabySay('Flip the Martini valve or drag a crab in first!');
        showThreat('Martini glass is empty! Drag crabs or flip 🍸 MARTINI valve.', '#f5cb5c');
        return;
    }
    const payout = getMartiniValue();
    const count = martiniStock.length;
    score += payout;
    if (count >= 2) vipChips++;
    martiniStock = [];
    AudioEngine.play('flashSell');
    completeTipStep('martini');
    barnabySay(`Shaken, not pinched! +${fmtNum(payout)} credits!`);
    if (typeof RoomPhysics !== 'undefined') {
        RoomPhysics.martiniSim.splash(1.35);
        RoomPhysics.joltRopes();
        const mzR = document.getElementById('martiniDropZone')?.getBoundingClientRect();
        if (mzR) RoomPhysics.launchConfetti(mzR.left + mzR.width * 0.5, mzR.top + 10, 22);
        RoomPhysics.launchPokerChips(
            document.getElementById('martiniDropZone'),
            document.getElementById('creditsCounterWrap'),
            Math.min(14, 6 + count * 2)
        );
    }
    const credWrap = document.getElementById('creditsCounterWrap');
    if (credWrap) {
        credWrap.classList.remove('credit-pop');
        void credWrap.offsetWidth;
        credWrap.classList.add('credit-pop');
    }
    spawnCoinBurst(canvas.width * 0.85, canvas.height * 0.4, 10, 4);
    addFloatText(canvas.width * 0.5, canvas.height * 0.45, `🔔 SOLD ${count} CRAB${count > 1 ? 'S' : ''} +${fmtNum(payout)}!`, '#fbe296', true);
    updateUI(true);
    saveGame();
}

function suckOneCrabToMartini() {
    if (crabs.length <= 2 || martiniStock.length >= 12) return;
    let lowest = null;
    for (const c of crabs) {
        if (!lowest || c.pointValue * c.getTraitMultiplier() < lowest.pointValue * lowest.getTraitMultiplier()) {
            lowest = c;
        }
    }
    if (!lowest) return;
    crabs = crabs.filter(c => c !== lowest);
    martiniStock.push(lowest);
    AudioEngine.play('foodDrop');
    spawnParticles(canvas.width * 0.86, 26, lowest.color, 12, false);
    if (typeof RoomPhysics !== 'undefined') {
        RoomPhysics.triggerMartiniPulse(getTierDisplayColor(lowest.color), lowest.trait, lowest.element);
    }
}

function renderLedger() {
    const rowsEl = document.getElementById('ledgerRows');
    const sumEl = document.getElementById('ledgerSummary');
    if (!rowsEl) return;

    const fCol = document.getElementById('filterColor')?.value || 'all';
    const fTrt = document.getElementById('filterTrait')?.value || 'all';
    const fElm = document.getElementById('filterElem')?.value || 'all';

    // Populate filter dropdowns once
    const fcSel = document.getElementById('filterColor');
    if (fcSel && fcSel.options.length <= 1) {
        for (const h of TIER_ORDER) {
            const o = document.createElement('option'); o.value = h; o.textContent = CRAB_TIERS[h].name; fcSel.appendChild(o);
        }
        const ftSel = document.getElementById('filterTrait');
        for (const k of Object.keys(CRAB_TRAITS)) {
            const o = document.createElement('option'); o.value = k; o.textContent = CRAB_TRAITS[k].name; ftSel.appendChild(o);
        }
        const feSel = document.getElementById('filterElem');
        for (const k of Object.keys(CRAB_ELEMENTS)) {
            const o = document.createElement('option'); o.value = k; o.textContent = CRAB_ELEMENTS[k].name; feSel.appendChild(o);
        }
    }

    const groups = new Map();
    let totalYield = 0;
    let totalSellWorth = 0;
    const insiderBonus = 1 + upgrades.marketInsider.level * 0.25;
    crabs.forEach((c, idx) => {
        const val = market.getPrice(c.color) * c.getTraitMultiplier() * getActiveIncomeMultiplier();
        totalYield += val;
        totalSellWorth += val * 13.5 * insiderBonus;
        if (fCol !== 'all' && c.color !== fCol) return;
        if (fTrt !== 'all' && c.trait !== fTrt) return;
        if (fElm !== 'all' && c.element !== fElm) return;
        const key = `${c.color}|${c.trait}|${c.element}`;
        if (!groups.has(key)) groups.set(key, { crab: c, count: 0, val, tierIdx: getTierIndex(c.color), firstIdx: idx });
        groups.get(key).count++;
    });

    const maxPop = 10 + upgrades.tankCapacity.level * 5;
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('ledgerPopStat', `${crabs.length}/${maxPop}`);
    setTxt('ledgerYieldStat', `+${fmtNum(totalYield)}/s`);
    setTxt('ledgerSpeciesStat', `${discoveredTiers.size}/15`);
    setTxt('ledgerNetWorth', fmtNum(totalSellWorth));
    if (sumEl) sumEl.textContent = `${crabs.length} crabs · +${fmtNum(totalYield)}/s · ${discoveredTiers.size}/15 tiers`;

    const sorted = Array.from(groups.values()).sort((a, b) => {
        if (ledgerSort === 'count') return b.count - a.count || b.val - a.val;
        if (ledgerSort === 'rarity') return b.tierIdx - a.tierIdx || b.val - a.val;
        return b.val - a.val;
    });

    rowsEl.innerHTML = '';
    for (const g of sorted) {
        const row = document.createElement('div');
        row.className = 'ledger-row';

        const mini = document.createElement('canvas');
        mini.className = 'ledger-mini-cv';
        mini.width = 30;
        mini.height = 24;
        drawCrabOnCanvas(mini.getContext('2d'), 15, 13, 9.5, g.crab.color, false, false, g.crab.color === 'rainbow' ? 40 : undefined, 0.3, {
            trait: g.crab.trait, element: g.crab.element
        });
        row.appendChild(mini);

        const info = document.createElement('div');
        info.className = 'ledger-row-info';
        info.innerHTML = `
            <span class="ledger-name">${g.crab.getFullName()}</span>
            <span class="ledger-meta-line">
                <span class="ledger-val">+${fmtNum(g.val)}/s</span>
                <span class="ledger-cnt">×${g.count}</span>
            </span>
        `;
        row.appendChild(info);

        const acts = document.createElement('div');
        acts.className = 'ledger-quick-acts';

        const btnA = document.createElement('button');
        btnA.className = 'lq-btn';
        btnA.type = 'button';
        btnA.title = 'Assign as Parent A';
        btnA.textContent = 'A';
        btnA.addEventListener('click', (ev) => {
            ev.stopPropagation();
            parentAIdx = g.firstIdx;
            if (crabs[g.firstIdx]) crabs[g.firstIdx].highlightTimer = 2.0;
            renderParentPortholes();
            AudioEngine.playCrabNote(g.tierIdx);
        });

        const btnB = document.createElement('button');
        btnB.className = 'lq-btn';
        btnB.type = 'button';
        btnB.title = 'Assign as Parent B';
        btnB.textContent = 'B';
        btnB.addEventListener('click', (ev) => {
            ev.stopPropagation();
            parentBIdx = g.firstIdx;
            if (crabs[g.firstIdx]) crabs[g.firstIdx].highlightTimer = 2.0;
            renderParentPortholes();
            AudioEngine.playCrabNote(Math.min(14, g.tierIdx + 2));
        });

        const btnM = document.createElement('button');
        btnM.className = 'lq-btn sell-q';
        btnM.type = 'button';
        btnM.title = 'Siphon 1 into Martini Glass';
        btnM.textContent = '🍸';
        btnM.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const target = crabs[g.firstIdx];
            if (target && crabs.length > 2 && martiniStock.length < 12) {
                crabs = crabs.filter(item => item !== target);
                martiniStock.push(target);
                AudioEngine.play('foodDrop');
                if (typeof RoomPhysics !== 'undefined') RoomPhysics.triggerMartiniPulse(getTierDisplayColor(target.color), target.trait, target.element);
                updateUI(true);
                saveGame();
            } else {
                showThreat('Keep at least 2 crabs in the tank!', '#f5cb5c');
            }
        });

        acts.appendChild(btnA);
        acts.appendChild(btnB);
        acts.appendChild(btnM);
        row.appendChild(acts);

        row.addEventListener('click', () => {
            const target = crabs[g.firstIdx];
            if (target) {
                target.highlightTimer = 2.4;
                AudioEngine.playCrabNote(g.tierIdx);
            }
        });
        rowsEl.appendChild(row);
    }
}

function renderParentPortholes() {
    const drawSlot = (canvasId, labelId, idx) => {
        const c = crabs[idx] || crabs[0];
        const cv = document.getElementById(canvasId);
        const lb = document.getElementById(labelId);
        if (!cv || !c) return;
        const g = cv.getContext('2d');
        g.clearRect(0, 0, cv.width, cv.height);
        drawCrabOnCanvas(g, 30, 32, 16, c.color, false, false, c.color === 'rainbow' ? 40 : undefined, 0.5, {
            time: performance.now(), trait: c.trait, element: c.element
        });
        if (lb) lb.textContent = c.getFullName();
    };
    drawSlot('parentCanvasA', 'parentLabelA', parentAIdx);
    drawSlot('parentCanvasB', 'parentLabelB', parentBIdx);
}

// ============================================================
//  DRAWER OVERLAYS, MARKET, CODEX & ACHIEVEMENTS
// ============================================================
function openDrawer(paneId) {
    document.getElementById('drawerOverlay')?.classList.add('open');
    switchDrawerTab(paneId);
    if (paneId === 'paneMarket') renderMarketUI();
    if (paneId === 'paneCodex') renderLegend();
    updateUI(true);
}

function closeDrawer() { document.getElementById('drawerOverlay')?.classList.remove('open'); }

function switchDrawerTab(paneId) {
    document.querySelectorAll('.dtab[data-drawer-target]').forEach(b => b.classList.toggle('active', b.dataset.drawerTarget === paneId));
    document.querySelectorAll('.drawer-pane').forEach(p => p.classList.toggle('active', p.id === paneId));
}

function renderWallTv() {
    const tv = document.getElementById('wallTvGrid');
    if (!tv) return;
    const featured = TIER_ORDER.slice(0, 6);
    tv.innerHTML = featured.map(h => {
        const chg = market.getPriceChange(h);
        const dc = getTierDisplayColor(h);
        const cls = chg >= 0 ? 'up' : 'dn';
        return `<div class="tv-row">
            <span class="tv-tier"><span class="tv-dot" style="background:${dc};"></span>${CRAB_TIERS[h].name}</span>
            <span class="tv-chg ${cls}">${chg >= 0 ? '▲' : '▼'}${Math.abs(chg).toFixed(1)}%</span>
        </div>`;
    }).join('');
}

function renderMarketUI() {
    renderWallTv();
    const grid = document.getElementById('marketGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const h of TIER_ORDER) {
        const chg = market.getPriceChange(h);
        const dc = getTierDisplayColor(h);
        const hist = market.priceHistory[h] || [market.getPrice(h)];
        const up = chg >= 0;

        const row = document.createElement('div');
        row.className = 'mkt-card';
        row.innerHTML = `
            <div class="mkt-card-top">
                <span style="color:${dc};font-weight:800;">${CRAB_TIERS[h].name}</span>
                <span style="font-family:var(--font-mono);font-size:11px;color:#fff5d6;">${fmtNum(market.getPrice(h))}</span>
                <span style="font-family:var(--font-mono);font-size:10px;font-weight:700;color:${up ? '#34d399' : '#fb7185'};">${up ? '▲' : '▼'}${Math.abs(chg).toFixed(1)}%</span>
            </div>
        `;
        const sp = document.createElement('canvas');
        sp.className = 'mkt-spark';
        sp.width = 160;
        sp.height = 24;
        const g = sp.getContext('2d');
        const minV = Math.min(...hist);
        const maxV = Math.max(...hist);
        const range = Math.max(0.0001, maxV - minV);
        g.strokeStyle = up ? '#34d399' : '#fb7185';
        g.lineWidth = 1.8;
        g.beginPath();
        hist.forEach((v, i) => {
            const x = hist.length > 1 ? (i / (hist.length - 1)) * 156 + 2 : 80;
            const y = 21 - ((v - minV) / range) * 18;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
        });
        g.stroke();
        row.appendChild(sp);
        grid.appendChild(row);
    }
}

function renderLegend() {
    const container = document.getElementById('crabKey');
    if (!container) return;
    container.innerHTML = '';
    for (const h of TIER_ORDER) {
        const n = crabs.filter(c => c.color === h).length;
        if (n > 0) discoveredTiers.add(h);
        const disc = discoveredTiers.has(h);
        if (codexFilter === 'discovered' && !disc) continue;
        if (codexFilter === 'owned' && n === 0) continue;
        const item = document.createElement('div');
        item.className = 'codex-card' + (disc ? '' : ' undiscovered');

        const cv = document.createElement('canvas');
        cv.width = 56; cv.height = 42;
        cv.style.display = 'block';
        cv.style.margin = '0 auto';
        item.appendChild(cv);
        drawCrabOnCanvas(cv.getContext('2d'), 28, 24, 14, h, false, false, h === 'rainbow' ? 40 : undefined, 0.5, {});

        const nm = document.createElement('div');
        nm.className = 'codex-name';
        nm.style.color = getTierDisplayColor(h);
        nm.textContent = disc ? CRAB_TIERS[h].name : '???';
        item.appendChild(nm);

        const vl = document.createElement('div');
        vl.className = 'codex-val';
        vl.textContent = `${fmtNum(market.getPrice(h))}/s · ×${n}`;
        item.appendChild(vl);
        container.appendChild(item);
    }
}

function renderAchievementsModal() {
    const grid = document.getElementById('achModalGrid');
    const badge = document.getElementById('achCountBadge');
    const keys = Object.keys(ACHIEVEMENTS);
    const unlocked = keys.filter(k => ACHIEVEMENTS[k].unlocked).length;
    if (badge) badge.textContent = `${unlocked}/${keys.length}`;
    if (!grid) return;
    grid.innerHTML = keys.map(k => {
        const a = ACHIEVEMENTS[k];
        return `<div class="ach-card ${a.unlocked ? 'unlocked' : ''}">
            <div style="font-size:12px;font-weight:700;color:${a.unlocked ? '#f5cb5c' : '#cbbbc2'};">${a.name}</div>
            <div style="font-size:10.5px;color:#cbbbc2;">${a.desc} (+${(a.bonus * 100).toFixed(0)}%)</div>
        </div>`;
    }).join('');
}

function unlockAchievement(key) {
    if (!ACHIEVEMENTS[key] || ACHIEVEMENTS[key].unlocked) return;
    ACHIEVEMENTS[key].unlocked = true;
    const el = document.getElementById('achievementNotif');
    if (el) {
        el.innerHTML = `🏅 <b>${ACHIEVEMENTS[key].name}</b> (+${(ACHIEVEMENTS[key].bonus * 100).toFixed(0)}%)`;
        el.classList.add('show');
        setTimeout(() => { el.classList.remove('show'); }, 3800);
    }
    AudioEngine.play('achievement');
    renderAchievementsModal();
    saveGame();
}

function checkAchievements() {
    if (!ACHIEVEMENTS.firstBlue.unlocked && crabs.some(c => c.color === '#4da6ff')) unlockAchievement('firstBlue');
    if (!ACHIEVEMENTS.firstGreen.unlocked && crabs.some(c => c.color === '#4dff4d')) unlockAchievement('firstGreen');
    if (!ACHIEVEMENTS.firstPurple.unlocked && crabs.some(c => c.color === '#9933ff')) unlockAchievement('firstPurple');
    if (!ACHIEVEMENTS.firstRainbow.unlocked && crabs.some(c => c.color === 'rainbow')) unlockAchievement('firstRainbow');
    if (!ACHIEVEMENTS.firstCosmic.unlocked && crabs.some(c => c.color === 'cosmic')) unlockAchievement('firstCosmic');
    if (!ACHIEVEMENTS.pop20.unlocked && crabs.length >= 20) unlockAchievement('pop20');
    if (!ACHIEVEMENTS.score10k.unlocked && score >= 10000) unlockAchievement('score10k');
    if (!ACHIEVEMENTS.score1m.unlocked && score >= 1000000) unlockAchievement('score1m');
    if (!ACHIEVEMENTS.firstPrestige.unlocked && prestigeCount >= 1) unlockAchievement('firstPrestige');
    if (!ACHIEVEMENTS.prestige3.unlocked && prestigeCount >= 3) unlockAchievement('prestige3');
    if (!ACHIEVEMENTS.maestro.unlocked && stats.pets >= 25) unlockAchievement('maestro');
}

function showThreat(msg, color = '#ff4d6d') {
    const el = document.getElementById('threatNotif');
    if (!el) return;
    el.textContent = msg;
    el.style.borderColor = color;
    el.classList.add('show');
    setTimeout(() => { el.classList.remove('show'); }, 3000);
}

function showBreakingNews(headline) {
    const el = document.getElementById('breakingNews');
    const hl = document.getElementById('bnHeadline');
    const tvTick = document.getElementById('wallTvTicker');
    if (tvTick) tvTick.textContent = `CRAB-TV BREAKING · ${headline.toUpperCase()}`;
    if (!el || !hl) return;
    hl.textContent = headline;
    el.classList.add('visible');
    setTimeout(() => el.classList.remove('visible'), 5200);
}

// ============================================================
//  UI UPDATES
// ============================================================
function updateUI(forceLists = false) {
    const maxPop = 10 + upgrades.tankCapacity.level * 5;
    const ips = getTotalIncomePerSecond();
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

    setTxt('scoreDisplay', fmtNum(score));
    setTxt('ipsDisplay', `(+${fmtNum(ips)}/s)`);
    setTxt('spinCostLabel', fmtNum(getSpinCost()));
    setTxt('popDisplay', `${crabs.length}/${maxPop}`);
    setTxt('barnacleDisplay', goldenBarnacles);
    setTxt('topChipCount', vipChips);
    setTxt('dockChipPill', vipChips);
    setTxt('martiniValueLabel', fmtNum(getMartiniValue()));
    document.getElementById('martiniSellBanner')?.classList.toggle('has-stock', martiniStock.length > 0);
    const mBadge = document.getElementById('martiniCountBadge');
    if (mBadge) {
        mBadge.textContent = martiniStock.length > 0 ? `🦀 ${martiniStock.length}` : '';
        mBadge.classList.toggle('visible', martiniStock.length > 0);
    }
    setTxt('codexProgressLabel', `${discoveredTiers.size} / ${TIER_ORDER.length} Discovered`);

    const pearlWrap = document.getElementById('abyssalWrap');
    if (pearlWrap) pearlWrap.style.display = abyssalPearls > 0 ? 'flex' : 'none';
    setTxt('abyssalDisplay', abyssalPearls);

    const orderEl = document.getElementById('orderPill');
    if (orderEl) {
        if (!currentOrder) rollNewOrder();
        orderEl.innerHTML = `${currentOrder.label}<br>${currentOrder.progress}/${currentOrder.goal} → +2 🎟️`;
    }

    const btnHappy = document.getElementById('btnHappyHour');
    if (btnHappy) {
        if (happyHourRemaining > 0) { btnHappy.textContent = `🥂 ${Math.ceil(happyHourRemaining)}s`; btnHappy.disabled = true; }
        else if (vibeMeter >= 100) { btnHappy.textContent = '🥂 HAPPY HR!'; btnHappy.disabled = false; }
        else { btnHappy.textContent = `🔥 ${Math.floor(vibeMeter)}%`; btnHappy.disabled = true; }
    }

    const upgMap = [
        { btn: 'btnBuyCapacity', key: 'tankCapacity', lvl: 'lvlCapacity', cost: 'costCapacity' },
        { btn: 'btnBuyBlueCrab', key: 'blueCrabsBought', lvl: 'lvlBlueCrab', cost: 'costBlueCrab', extraDisable: crabs.length >= maxPop },
        { btn: 'btnBuyAutoFeeder', key: 'autoFeeder', lvl: 'lvlFeeder', cost: 'costFeeder' },
        { btn: 'btnBuyMutation', key: 'mutationLab', lvl: 'lvlMutation', cost: 'costMutation' },
        { btn: 'btnBuyFiltration', key: 'filtration', lvl: 'lvlFiltration', cost: 'costFiltration' },
        { btn: 'btnBuyHeating', key: 'heating', lvl: 'lvlHeating', cost: 'costHeating' },
        { btn: 'btnBuyKelpFarm', key: 'kelpFarm', lvl: 'lvlKelpFarm', cost: 'costKelpFarm' },
        { btn: 'btnBuyCrabWhisperer', key: 'crabWhisperer', lvl: 'lvlCrabWhisperer', cost: 'costCrabWhisperer' },
        { btn: 'btnBuyMutationBoost', key: 'mutationBoost', lvl: 'lvlMutationBoost', cost: 'costMutationBoost' },
        { btn: 'btnBuyPredatorGuard', key: 'predatorGuard', lvl: 'lvlPredatorGuard', cost: 'costPredatorGuard' },
        { btn: 'btnBuyMarketInsider', key: 'marketInsider', lvl: 'lvlMarketInsider', cost: 'costMarketInsider' }
    ];
    let affordableCount = 0;
    for (const u of upgMap) {
        const cost = getCost(u.key);
        const isMax = cost === Infinity;
        const aff = !isMax && score >= cost && !u.extraDisable;
        if (aff) affordableCount++;
        const lvl = upgrades[u.key].level;
        setTxt(u.lvl, `Lv ${lvl}`);
        setTxt(u.cost, isMax ? 'MAX' : fmtNum(cost));
        const b = document.getElementById(u.btn);
        if (b) {
            b.disabled = isMax || !aff;
            b.classList.toggle('affordable', aff);
            const pipWrap = b.querySelector('.upg-pips');
            if (pipWrap) {
                const cap = Math.min(10, UPGRADE_CAPS[u.key] || 8);
                const filled = Math.min(cap, lvl);
                if (pipWrap.dataset.last !== `${filled}/${cap}`) {
                    pipWrap.dataset.last = `${filled}/${cap}`;
                    let html = '';
                    for (let i = 0; i < cap; i++) html += `<span class="upg-pip${i < filled ? ' filled' : ''}"></span>`;
                    pipWrap.innerHTML = html;
                }
            }
        }
    }

    const upgStamp = document.getElementById('upgradeReadyStamp');
    if (upgStamp) {
        upgStamp.textContent = affordableCount > 0 ? `${affordableCount} READY!` : '';
        upgStamp.classList.toggle('show', affordableCount > 0);
    }
    const dockUpg = document.getElementById('dockUpgPill');
    if (dockUpg) {
        dockUpg.textContent = affordableCount;
        dockUpg.style.display = affordableCount > 0 ? 'inline-flex' : 'none';
    }
    const target = prestigeCount >= 3 ? 10000000 : 100000;
    const pPct = Math.min(100, Math.floor((score / target) * 100));
    const pStamp = document.getElementById('prestigePctStamp');
    if (pStamp) pStamp.textContent = pPct >= 100 ? '★ READY!' : `${pPct}% → ★`;

    const btnP1 = document.getElementById('btnPrestige');
    if (btnP1) {
        btnP1.disabled = score < 100000;
        setTxt('prestige1Gain', score >= 100000 ? `Gain +${Math.floor(score / 100000)} Barnacles` : 'Requires 100K');
    }
    const pf = document.getElementById('prestigeBarFill');
    if (pf) pf.style.width = Math.min(100, (score / target) * 100).toFixed(1) + '%';
    setTxt('prestigeBarLabel', `${fmtNum(score)} / ${fmtNum(target)}`);
    setTxt('prestigeCountDisplay', prestigeCount);

    CasinoSystem.updateCasinoButtons(vipChips, getChipPurchasePrice(), score);
    if (forceLists) {
        renderLedger();
        renderParentPortholes();
    }
}

// ============================================================
//  UPGRADE, PRESTIGE, SAVE & INTERACTION
// ============================================================
function buyUpgrade(key) {
    const cost = getCost(key);
    if (score >= cost && cost !== Infinity) {
        score -= cost;
        upgrades[key].level++;
        AudioEngine.play('upgrade');
        updateUI(true);
        saveGame();
    }
}

function resetForPrestige(type) {
    if (type === 'carcinize') { goldenBarnacles += Math.floor(score / 100000); prestigeCount++; }
    else { abyssalPearls++; goldenBarnacles = 0; prestigeCount = 0; }
    recomputeGlobalMultiplier();
    score = 0; crabs = []; foods = []; martiniStock = []; particles = []; coins = [];
    Object.keys(upgrades).forEach(k => upgrades[k].level = 0);
    crabs = [new Crab(canvas.width * 0.35, canvas.height * 0.6, '#ff4d4d'), new Crab(canvas.width * 0.65, canvas.height * 0.6, '#ff4d4d')];
    AudioEngine.play('prestige');
    updateUI(true);
    saveGame();
}

function saveGame() {
    const achState = {};
    Object.keys(ACHIEVEMENTS).forEach(k => { achState[k] = ACHIEVEMENTS[k].unlocked; });
    localStorage.setItem('crabphonySave', JSON.stringify({
        score, goldenBarnacles, globalMultiplier, abyssalPearls, prestigeCount,
        vipChips, vibeMeter, upgrades, stats, tutorialDone,
        discoveredTiers: Array.from(discoveredTiers),
        achievements: achState,
        audioSettings: AudioEngine.getSettings(),
        lastSavedAt: Date.now(),
        crabs: crabs.map(c => ({ x: c.x, y: c.y, color: c.color, trait: c.trait, element: c.element, isFed: c.isFed, age: c.age || 0, infected: c.infected || false }))
    }));
}

function loadSavedDataFromStorage() {
    let s = localStorage.getItem('crabphonySave') || localStorage.getItem('crabfinySave');
    try { return s ? JSON.parse(s) : null; } catch (e) { return null; }
}

function addVibe(amt) {
    if (happyHourRemaining <= 0) vibeMeter = Math.min(100, vibeMeter + amt);
}

function activateHappyHour() {
    if (happyHourRemaining > 0) return;
    vibeMeter = 0;
    happyHourRemaining = 45;
    window.__crabphonyHappyHour = true;
    AudioEngine.play('happyHour');
    unlockAchievement('happyHour');
    spawnCoinBurst(canvas.width * 0.5, canvas.height * 0.4, 10, 5);
}

function handleCanvasPointerDown(clientX, clientY) {
    AudioEngine.init();
    const r = canvas.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    pointerX = x; pointerY = y;
    isPointerDown = true; dragStartX = x; dragStartY = y; dragMoved = false;

    // Check if clicking the open Giant Pearl Clam on the sandy seabed!
    const clamX = canvas.width * 0.2, clamY = canvas.height - 22;
    if (clamOpen > 0.35 && Math.hypot(x - clamX, y - clamY) <= 30) {
        clamOpen = 0;
        clamCooldown = 16 + Math.random() * 8;
        const pearlBonus = Math.max(45, getTotalIncomePerSecond() * 14);
        score += pearlBonus;
        vipChips++;
        addVibe(14);
        AudioEngine.play('jackpot');
        barnabySay(`Golden Pearl! +${fmtNum(pearlBonus)} & a VIP Chip!`);
        spawnParticles(clamX, clamY - 8, '#fef08a', 22, true);
        addFloatText(clamX + 26, clamY - 26, `🦪 PEARL +${fmtNum(pearlBonus)} & +1 🎟️!`, '#fbe296', true);
        if (typeof RoomPhysics !== 'undefined') {
            const tr = canvas.getBoundingClientRect();
            RoomPhysics.launchConfetti(tr.left + clamX, tr.top + clamY - 12, 26);
            for (let k = 0; k < 8; k++) {
                setTimeout(() => RoomPhysics.launchCrabChipToCredits(clamX + (Math.random() - 0.5) * 24, clamY - 12, k % 2 === 0 ? '#d9a441' : '#dc2626'), k * 45);
            }
        }
        updateUI(true);
        saveGame();
        return;
    }

    for (let i = crabs.length - 1; i >= 0; i--) {
        if (Math.hypot(x - crabs[i].x, y - crabs[i].y) <= crabs[i].size + 8) {
            grabbedCrab = crabs[i];
            window.__crabphonyDraggingCrab = true;
            return;
        }
    }

    foods.push(new Food(x, y));
    TankRenderer.addWaterSplash(x / Math.max(1, canvas.width), 0.7);
    addVibe(2.5);
    advanceOrder('feed', 1);
    completeTipStep('interact');
    AudioEngine.play('foodDrop');
}

function handleCanvasPointerUp(clientX, clientY) {
    isPointerDown = false;
    window.__crabphonyDraggingCrab = false;
    document.getElementById('martiniDropZone')?.classList.remove('drop-hot');
    document.getElementById('parentSlotA')?.classList.remove('drop-hot');
    document.getElementById('parentSlotB')?.classList.remove('drop-hot');
    if (!grabbedCrab) return;

    const c = grabbedCrab;
    grabbedCrab = null;

    // Check if dropped onto Parent Porthole A or B to assign breeder!
    const pAEl = document.getElementById('parentSlotA')?.getBoundingClientRect();
    const pBEl = document.getElementById('parentSlotB')?.getBoundingClientRect();
    if (dragMoved && pAEl && clientX >= pAEl.left - 14 && clientX <= pAEl.right + 14 && clientY >= pAEl.top - 14 && clientY <= pAEl.bottom + 14) {
        const idx = crabs.indexOf(c);
        if (idx !== -1) {
            parentAIdx = idx;
            c.x = canvas.width * 0.35; c.y = canvas.height * 0.35;
            AudioEngine.playCrabNote(getTierIndex(c.color));
            completeTipStep('parents');
            addFloatText(canvas.width * 0.32, 42, `🧬 PARENT A: ${c.getFullName()}`, '#7dd3fc', true);
            renderParentPortholes();
        }
        return;
    }
    if (dragMoved && pBEl && clientX >= pBEl.left - 14 && clientX <= pBEl.right + 14 && clientY >= pBEl.top - 14 && clientY <= pBEl.bottom + 14) {
        const idx = crabs.indexOf(c);
        if (idx !== -1) {
            parentBIdx = idx;
            c.x = canvas.width * 0.65; c.y = canvas.height * 0.35;
            AudioEngine.playCrabNote(getTierIndex(c.color));
            completeTipStep('parents');
            addFloatText(canvas.width * 0.68, 42, `🧬 PARENT B: ${c.getFullName()}`, '#7dd3fc', true);
            renderParentPortholes();
        }
        return;
    }

    // Check if dropped onto Martini Glass on Bar Cart!
    const mz = document.getElementById('martiniDropZone')?.getBoundingClientRect();
    if (dragMoved && mz && clientX >= mz.left - 18 && clientX <= mz.right + 18 && clientY >= mz.top - 18 && clientY <= mz.bottom + 18) {
        if (crabs.length > 1) {
            crabs = crabs.filter(item => item !== c);
            martiniStock.push(c);
            AudioEngine.play('foodDrop');
            if (typeof RoomPhysics !== 'undefined') RoomPhysics.martiniSim.splash(1.3, getTierDisplayColor(c.color));
            updateUI(true);
            saveGame();
        }
        return;
    }

    if (!dragMoved) {
        c.happyTimer = 0.75;
        c.squash = 0.24;
        stats.pets++;
        petCombo = Math.min(8, petCombo + 1);
        petComboTimer = 2.4;
        addVibe(6 + petCombo);
        advanceOrder('pet', 1);
        completeTipStep('interact');
        AudioEngine.playCrabNote(Math.min(14, getTierIndex(c.color) + petCombo - 1));
        const comboMult = 1 + (petCombo - 1) * 0.25;
        const tip = Math.max(2, market.getPrice(c.color) * getActiveIncomeMultiplier() * 3 * comboMult);
        score += tip;
        const noteSym = petCombo >= 3 ? `🎷 ×${petCombo}` : '🎵';
        addFloatText(c.x, c.y - 18, `${noteSym} +${fmtNum(tip)}`, petCombo >= 3 ? '#fbe296' : '#fff3cc', petCombo >= 3);
        spawnParticles(c.x, c.y - 10, '#f5cb5c', 6, false);
    } else if (c.isFed) {
        for (const other of crabs) {
            if (other !== c && other.isFed && Math.hypot(c.x - other.x, c.y - other.y) < c.size * 2.2) {
                c.tryPairBreed(other);
                break;
            }
        }
    }
}

// ============================================================
//  MAIN LOOP
// ============================================================
function resizeCanvas() {
    const bz = document.getElementById('tankBezel');
    if (!bz) return;
    canvas.width = Math.max(280, Math.floor(bz.clientWidth - 8));
    canvas.height = Math.max(180, Math.floor(bz.clientHeight - 8));
}

function loop(nowMs) {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameTime) / 1000));
    lastFrameTime = nowMs;
    const nowSec = nowMs / 1000;

    if (happyHourRemaining > 0) {
        happyHourRemaining = Math.max(0, happyHourRemaining - dt);
        if (happyHourRemaining === 0) window.__crabphonyHappyHour = false;
    }
    document.body.classList.toggle('happy-hour-active', happyHourRemaining > 0);

    // Interactive Giant Pearl Clam cycle
    if (clamCooldown > 0) {
        clamCooldown = Math.max(0, clamCooldown - dt);
        clamOpen = Math.max(0, clamOpen - dt * 2.2);
    } else {
        clamOpen = Math.min(1, clamOpen + dt * 0.9);
    }

    for (const k of Object.keys(activeBuffs)) if (activeBuffs[k] > 0) activeBuffs[k] = Math.max(0, activeBuffs[k] - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (petComboTimer > 0) {
        petComboTimer = Math.max(0, petComboTimer - dt);
        if (petComboTimer === 0) petCombo = 0;
    }

    // Vacuum Pipes
    if (martiniPipeOn) {
        martiniPipeTimer += dt;
        if (martiniPipeTimer >= 2.2) { martiniPipeTimer = 0; suckOneCrabToMartini(); }
    }
    if (flutePipeOn) {
        flutePipeTimer += dt;
        if (flutePipeTimer >= 3.0) {
            flutePipeTimer = 0;
            const fx = 30 + Math.random() * (canvas.width - 60);
            if (foods.length < 30) {
                foods.push(new Food(fx, 24));
                TankRenderer.addWaterSplash(fx / Math.max(1, canvas.width), 0.75);
            }
            if (typeof RoomPhysics !== 'undefined') RoomPhysics.triggerFlutePulse();
            addVibe(2.5);
        }
    }
    if (upgrades.autoFeeder.level > 0) {
        autoFeederTimerSec += dt;
        if (autoFeederTimerSec >= Math.max(1.5, 10 - upgrades.autoFeeder.level)) {
            autoFeederTimerSec = 0;
            if (foods.length < 30) foods.push(new Food(30 + Math.random() * (canvas.width - 60), 30));
        }
    }

    marketTickSec += dt;
    if (marketTickSec >= 3.0) { marketTickSec = 0; market.tick(); }
    autosaveTimerSec += dt;
    if (autosaveTimerSec >= 5.0) { autosaveTimerSec = 0; saveGame(); }

    ctx.save();
    if (shakeTimer > 0) {
        const s = shakeAmp * (shakeTimer / 0.2);
        ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
    }

    TankRenderer.drawTankBackdrop(ctx, canvas.width, canvas.height, dt, nowSec, {
        happyHour: happyHourRemaining > 0,
        sharkActive: !!shark,
        kelpLevel: upgrades.kelpFarm.level,
        martiniPipeOn,
        clamOpen
    });

    for (const f of foods) { f.update(dt); f.draw(ctx); }
    TankRenderer.drawSeabedShadows(ctx, canvas.width, canvas.height, crabs);
    const highest = getHighestOwnedTier();
    for (const c of crabs) { c.update(dt, nowMs, highest); c.draw(ctx, nowMs, highest); }

    coins = coins.filter(cn => {
        cn.life += dt;
        cn.x += cn.vx * dt;
        cn.y += cn.vy * dt;
        cn.vy += 320 * dt;
        cn.spin += 11 * dt;
        // Real gravity bounce off the contoured sandy seabed!
        const floorY = canvas.height - 22 + Math.sin(cn.x * 0.035) * 3;
        if (cn.y > floorY && cn.vy > 0) {
            cn.y = floorY;
            cn.vy = -cn.vy * 0.52;
            cn.vx *= 0.78;
            if (Math.abs(cn.vy) > 45 && particles.length < 90) {
                spawnParticles(cn.x, floorY + 2, '#e3b56e', 2, false);
            }
        }
        ctx.save();
        ctx.translate(cn.x, cn.y);
        ctx.globalAlpha = Math.max(0, 1 - cn.life / cn.maxLife);
        ctx.scale(Math.max(0.24, Math.abs(Math.cos(cn.spin))), 1);
        ctx.fillStyle = cn.color || '#d9a441';
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff9e6';
        ctx.lineWidth = 2;
        ctx.setLineDash([3.5, 2.5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return cn.life < cn.maxLife;
    });

    particles = particles.filter(p => {
        p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return p.life < p.maxLife;
    });

    floatingTexts = floatingTexts.filter(ft => {
        ft.life += dt;
        const p = ft.life / ft.maxLife;
        const popScale = ft.life < 0.12 ? 0.72 + (ft.life / 0.12) * 0.38 : 1;
        const fy = ft.y - ft.life * 32;
        ctx.save();
        ctx.translate(ft.x, fy);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(p, 1.8));
        ctx.font = ft.big ? '800 13.5px "Outfit", sans-serif' : '800 11.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = ft.big ? 3.8 : 3;
        ctx.strokeStyle = 'rgba(7, 18, 28, 0.88)';
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
        return ft.life < ft.maxLife;
    });

    // Subtle illuminated museum-glass reflections & depth vignette over tank!
    TankRenderer.drawTankGlassOverlay(ctx, canvas.width, canvas.height);

    ctx.restore();

    // Live 60 FPS animated parent portholes!
    renderParentPortholes();

    // Update Verlet Hoses, Arcing Chips & Sloshing Crystal Glasses!
    if (typeof RoomPhysics !== 'undefined') {
        RoomPhysics.updateAndDraw(dt, nowSec, { martiniPipeOn, flutePipeOn });
        TankRenderer.drawMartiniGlass(document.getElementById('martiniGlassCanvas'), martiniStock, nowMs, RoomPhysics.martiniSim);
        TankRenderer.drawFluteGlass(document.getElementById('fluteGlassCanvas'), nowMs, RoomPhysics.fluteSim, flutePipeOn);
    } else {
        TankRenderer.drawMartiniGlass(document.getElementById('martiniGlassCanvas'), martiniStock, nowMs);
    }

    uiRefreshSec += dt;
    if (uiRefreshSec >= 0.25) {
        uiRefreshSec = 0;
        checkAchievements();
        updateUI(true);
    }

    loopId = requestAnimationFrame(loop);
}

// ============================================================
//  LAUNCH & WIRING
// ============================================================
function launchEngine(isNewGame) {
    if (loopId !== null) cancelAnimationFrame(loopId);
    document.getElementById('mainMenu').style.display = 'none';
    document.getElementById('gameLayer').style.display = 'flex';
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    if (isNewGame || !savedData) {
        score = 85; goldenBarnacles = 0; abyssalPearls = 0; prestigeCount = 0;
        globalMultiplier = 1; vipChips = 3; vibeMeter = 0; happyHourRemaining = 0;
        tutorialStep = 0; tutorialDone = false;
        discoveredTiers = new Set(['#ff4d4d', '#4da6ff', '#4dff4d']);
        Object.keys(upgrades).forEach(k => upgrades[k].level = 0);
        Object.keys(ACHIEVEMENTS).forEach(k => ACHIEVEMENTS[k].unlocked = false);
        crabs = [
            new Crab(canvas.width * 0.22, canvas.height * 0.56, '#ff4d4d', 'classic', 'plain'),
            new Crab(canvas.width * 0.44, canvas.height * 0.68, '#ff4d4d', 'spiny', 'ember'),
            new Crab(canvas.width * 0.68, canvas.height * 0.52, '#4da6ff', 'classic', 'spark'),
            new Crab(canvas.width * 0.34, canvas.height * 0.38, '#4da6ff', 'crowned', 'plain'),
            new Crab(canvas.width * 0.58, canvas.height * 0.36, '#4dff4d', 'biolum', 'plain'),
            new Crab(canvas.width * 0.78, canvas.height * 0.66, '#ff4d4d', 'twin', 'plain')
        ];
    } else {
        score = Number(savedData.score) || 0;
        goldenBarnacles = Number(savedData.goldenBarnacles) || 0;
        abyssalPearls = Number(savedData.abyssalPearls) || 0;
        prestigeCount = Number(savedData.prestigeCount) || 0;
        vipChips = savedData.vipChips !== undefined ? Number(savedData.vipChips) : 3;
        tutorialDone = savedData.tutorialDone !== undefined ? !!savedData.tutorialDone : true;
        tutorialStep = tutorialDone ? FIRST_RUN_STEPS.length : 0;
        recomputeGlobalMultiplier();
        Object.keys(upgrades).forEach(k => { upgrades[k].level = (savedData.upgrades?.[k]?.level) || 0; });
        if (savedData.achievements) Object.keys(savedData.achievements).forEach(k => { if (ACHIEVEMENTS[k]) ACHIEVEMENTS[k].unlocked = !!savedData.achievements[k]; });
        if (Array.isArray(savedData.discoveredTiers)) discoveredTiers = new Set(savedData.discoveredTiers);
        crabs = (savedData.crabs || []).map(c => new Crab(c.x || canvas.width * 0.5, c.y || canvas.height * 0.6, CRAB_TIERS[c.color] ? c.color : '#ff4d4d', c.trait || 'classic', c.element || 'plain'));
        if (crabs.length < 2) crabs = [new Crab(canvas.width * 0.35, canvas.height * 0.6, '#ff4d4d'), new Crab(canvas.width * 0.65, canvas.height * 0.6, '#ff4d4d')];
    }

    renderAchievementsModal();
    renderDefaultReels();
    renderWallTv();
    renderFirstRunTip();
    updateUI(true);
    setTimeout(() => barnabySay('Pull the lever or spin with Space, boss!'), 700);
    lastFrameTime = performance.now();
    loopId = requestAnimationFrame(loop);
}

function wireUIEvents() {
    if (typeof RoomPhysics !== 'undefined') RoomPhysics.init();

    // Physical Click OR Drag-Down Slot Lever!
    const leverEl = document.getElementById('slotLever');
    const leverArm = document.getElementById('leverArm');
    let leverDragging = false, leverStartY = 0, leverTriggered = false;
    if (leverEl && leverArm) {
        leverEl.addEventListener('mousedown', (e) => {
            e.preventDefault();
            leverDragging = true;
            leverTriggered = false;
            leverStartY = e.clientY;
            leverEl.classList.add('dragging');
        });
        window.addEventListener('mousemove', (e) => {
            if (!leverDragging) return;
            const dy = Math.max(0, Math.min(125, e.clientY - leverStartY));
            const deg = 15 + (dy / 125) * 123;
            leverArm.style.transform = `rotate(${deg}deg)`;
            if (dy > 75 && !leverTriggered) {
                leverTriggered = true;
                pullSlotLever();
            }
        });
        window.addEventListener('mouseup', () => {
            if (!leverDragging) return;
            leverDragging = false;
            leverEl.classList.remove('dragging');
            leverArm.style.transform = '';
            if (!leverTriggered) pullSlotLever();
        });
    }

    document.getElementById('btnPullStrip')?.addEventListener('click', () => pullSlotLever(false));
    document.getElementById('btnInsertLeft')?.addEventListener('click', () => pullSlotLever(true));
    document.getElementById('btnInsertRight')?.addEventListener('click', () => pullSlotLever(true));
    document.getElementById('btnRingSellBell')?.addEventListener('click', ringMartiniBell);
    document.getElementById('martiniSellBanner')?.addEventListener('click', ringMartiniBell);
    document.getElementById('wallMarketTv')?.addEventListener('click', () => openDrawer('paneMarket'));
    document.getElementById('orderTerminal')?.addEventListener('click', () => openDrawer('paneCasino'));

    document.getElementById('btnToggleTv')?.addEventListener('click', () => {
        const d = document.getElementById('tvDrawer');
        const b = document.getElementById('btnToggleTv');
        d?.classList.toggle('collapsed');
        if (b) b.textContent = d?.classList.contains('collapsed') ? '◀' : '▶';
    });

    document.getElementById('btnPipeMartini')?.addEventListener('click', (e) => {
        martiniPipeOn = !martiniPipeOn;
        e.currentTarget.classList.toggle('active', martiniPipeOn);
        document.getElementById('martiniFlowPill')?.classList.toggle('visible', martiniPipeOn);
        AudioEngine.play('slotTick');
        if (typeof RoomPhysics !== 'undefined') {
            RoomPhysics.martiniRope.impulse(martiniPipeOn ? 24 : -18, 12, 0.45);
            if (martiniPipeOn) RoomPhysics.martiniSim.splash(0.65);
        }
    });
    document.getElementById('btnPipeFlute')?.addEventListener('click', (e) => {
        flutePipeOn = !flutePipeOn;
        e.currentTarget.classList.toggle('active', flutePipeOn);
        document.getElementById('fluteFlowPill')?.classList.toggle('visible', flutePipeOn);
        AudioEngine.play('slotTick');
        if (typeof RoomPhysics !== 'undefined') {
            RoomPhysics.fluteRope.impulse(flutePipeOn ? -24 : 18, 12, 0.45);
            if (flutePipeOn) RoomPhysics.fluteSim.splash(0.8);
        }
    });

    document.getElementById('barnabyCameo')?.addEventListener('click', () => {
        barnabySay('Welcome to the Velvet Table, boss!');
        openDrawer('paneCasino');
    });

    document.querySelectorAll('#codexFilterBar .cf-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            codexFilter = btn.dataset.codexFilter || 'all';
            document.querySelectorAll('#codexFilterBar .cf-btn').forEach(b => b.classList.toggle('active', b === btn));
            renderLegend();
        });
    });

    // Smooth Scroll-to-Zoom on Casino Stage + Press 0 to Reset!
    window.addEventListener('wheel', (e) => {
        if (document.getElementById('gameLayer')?.style.display === 'none') return;
        if (document.getElementById('drawerOverlay')?.classList.contains('open')) return;
        if (e.target?.closest('#ledgerDrawer') || e.target?.closest('#tvDrawer')) return;
        roomZoom = Math.max(0.86, Math.min(1.28, roomZoom + (e.deltaY < 0 ? 0.05 : -0.05)));
        const stage = document.querySelector('.cabinet-stage');
        if (stage) stage.style.transform = `scale(${roomZoom.toFixed(2)})`;
    }, { passive: true });

    document.getElementById('parentSlotA')?.addEventListener('click', () => {
        if (crabs.length > 0) { parentAIdx = (parentAIdx + 1) % crabs.length; renderParentPortholes(); completeTipStep('parents'); }
    });
    document.getElementById('parentSlotB')?.addEventListener('click', () => {
        if (crabs.length > 0) { parentBIdx = (parentBIdx + 1) % crabs.length; renderParentPortholes(); completeTipStep('parents'); }
    });

    document.getElementById('btnToggleLedger')?.addEventListener('click', () => {
        const d = document.getElementById('ledgerDrawer');
        const b = document.getElementById('btnToggleLedger');
        d.classList.toggle('collapsed');
        b.textContent = d.classList.contains('collapsed') ? '▶' : '◀';
        if (!d.classList.contains('collapsed')) completeTipStep('parents');
    });

    document.getElementById('btnDismissTips')?.addEventListener('click', () => {
        tutorialDone = true;
        renderFirstRunTip();
        saveGame();
    });
    document.getElementById('btnQuickGuide')?.addEventListener('click', () => {
        saveGame();
        window.location.href = 'howtoplay.html';
    });
    ['filterColor', 'filterTrait', 'filterElem'].forEach(id => document.getElementById(id)?.addEventListener('change', renderLedger));

    document.querySelectorAll('#ledgerSortBar .lsort-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            ledgerSort = btn.dataset.ledgerSort || 'yield';
            document.querySelectorAll('#ledgerSortBar .lsort-btn').forEach(b => b.classList.toggle('active', b === btn));
            renderLedger();
        });
    });

    document.getElementById('btnSpotRichest')?.addEventListener('click', () => {
        if (crabs.length === 0) return;
        let bestIdx = 0, bestVal = -1;
        crabs.forEach((c, idx) => {
            const v = market.getPrice(c.color) * c.getTraitMultiplier();
            if (v > bestVal) { bestVal = v; bestIdx = idx; }
        });
        crabs[bestIdx].highlightTimer = 3.0;
        parentAIdx = bestIdx;
        renderParentPortholes();
        AudioEngine.playCrabNote(getTierIndex(crabs[bestIdx].color));
        barnabySay(`Spotlight on your top earner: ${crabs[bestIdx].getFullName()}!`);
    });

    document.querySelectorAll('[data-open-drawer]').forEach(b => b.addEventListener('click', () => openDrawer(b.dataset.openDrawer)));
    document.getElementById('btnOpenUpgrades')?.addEventListener('click', () => openDrawer('paneLab'));
    document.getElementById('btnOpenPrestige')?.addEventListener('click', () => openDrawer('paneLab'));
    document.querySelectorAll('.dtab[data-drawer-target]').forEach(b => b.addEventListener('click', () => switchDrawerTab(b.dataset.drawerTarget)));
    document.getElementById('btnCloseDrawer')?.addEventListener('click', closeDrawer);
    document.getElementById('drawerOverlay')?.addEventListener('click', (e) => { if (e.target?.id === 'drawerOverlay') closeDrawer(); });

    // Upgrades
    document.getElementById('btnBuyCapacity')?.addEventListener('click', () => buyUpgrade('tankCapacity'));
    document.getElementById('btnBuyMutation')?.addEventListener('click', () => buyUpgrade('mutationLab'));
    document.getElementById('btnBuyFiltration')?.addEventListener('click', () => buyUpgrade('filtration'));
    document.getElementById('btnBuyHeating')?.addEventListener('click', () => buyUpgrade('heating'));
    document.getElementById('btnBuyKelpFarm')?.addEventListener('click', () => buyUpgrade('kelpFarm'));
    document.getElementById('btnBuyCrabWhisperer')?.addEventListener('click', () => buyUpgrade('crabWhisperer'));
    document.getElementById('btnBuyMutationBoost')?.addEventListener('click', () => buyUpgrade('mutationBoost'));
    document.getElementById('btnBuyPredatorGuard')?.addEventListener('click', () => buyUpgrade('predatorGuard'));
    document.getElementById('btnBuyMarketInsider')?.addEventListener('click', () => buyUpgrade('marketInsider'));
    document.getElementById('btnBuyAutoFeeder')?.addEventListener('click', () => buyUpgrade('autoFeeder'));
    document.getElementById('btnBuyBlueCrab')?.addEventListener('click', () => {
        const cost = getCost('blueCrabsBought');
        if (score >= cost && crabs.length < 10 + upgrades.tankCapacity.level * 5) {
            score -= cost; upgrades.blueCrabsBought.level++;
            crabs.push(new Crab(canvas.width * 0.5, canvas.height * 0.5, '#4da6ff'));
            discoveredTiers.add('#4da6ff'); AudioEngine.play('breed'); updateUI(true); saveGame();
        }
    });

    document.getElementById('btnPrestige')?.addEventListener('click', () => { if (score >= 100000) resetForPrestige('carcinize'); });
    document.getElementById('btnPrestige2')?.addEventListener('click', () => { if (prestigeCount >= 3 && score >= 10000000) resetForPrestige('abyssal'); });
    document.getElementById('btnHappyHour')?.addEventListener('click', () => { if (vibeMeter >= 100) activateHappyHour(); });

    canvas.addEventListener('mousedown', (e) => handleCanvasPointerDown(e.clientX, e.clientY));
    canvas.addEventListener('mouseleave', () => {
        pointerInTank = false;
        const tt = document.getElementById('gameTooltip');
        if (tt) tt.style.display = 'none';
    });
    window.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointerX = e.clientX - r.left; pointerY = e.clientY - r.top;
        pointerInTank = pointerX >= 0 && pointerX <= r.width && pointerY >= 0 && pointerY <= r.height;

        if (pointerInTank && !grabbedCrab) {
            const now = performance.now();
            if (now - lastWakeMs > 110) {
                lastWakeMs = now;
                TankRenderer.addCursorWake(pointerX, pointerY);
            }
            // Hover inspector tooltip on crabs!
            const tt = document.getElementById('gameTooltip');
            let hit = null;
            for (let i = crabs.length - 1; i >= 0; i--) {
                if (Math.hypot(pointerX - crabs[i].x, pointerY - crabs[i].y) <= crabs[i].size + 4) {
                    hit = crabs[i];
                    break;
                }
            }
            if (tt) {
                if (hit) {
                    const earn = market.getPrice(hit.color) * hit.getTraitMultiplier() * getActiveIncomeMultiplier();
                    const sell = earn * 13.5 * (1 + upgrades.marketInsider.level * 0.25);
                    tt.innerHTML = `<div style="font-weight:800;color:${getTierDisplayColor(hit.color)};margin-bottom:2px;">${hit.getFullName()}</div>
                        <div style="font-family:var(--font-mono);font-size:10px;color:#86efac;">+${fmtNum(earn)}/s · ×${hit.getTraitMultiplier().toFixed(2)}</div>
                        <div style="font-family:var(--font-mono);font-size:9.5px;color:#fde68a;">Martini Sell: ${fmtNum(sell)} pts</div>`;
                    tt.style.left = Math.min(window.innerWidth - 190, e.clientX + 14) + 'px';
                    tt.style.top = Math.max(12, e.clientY - 56) + 'px';
                    tt.style.display = 'block';
                } else {
                    tt.style.display = 'none';
                }
            }
        }

        if (grabbedCrab && Math.hypot(pointerX - dragStartX, pointerY - dragStartY) > 6) {
            dragMoved = true;
            const tt = document.getElementById('gameTooltip');
            if (tt) tt.style.display = 'none';
            const mz = document.getElementById('martiniDropZone')?.getBoundingClientRect();
            const overM = mz && e.clientX >= mz.left - 18 && e.clientX <= mz.right + 18 && e.clientY >= mz.top - 18 && e.clientY <= mz.bottom + 18;
            document.getElementById('martiniDropZone')?.classList.toggle('drop-hot', !!overM);

            const pAEl = document.getElementById('parentSlotA')?.getBoundingClientRect();
            const overA = pAEl && e.clientX >= pAEl.left - 14 && e.clientX <= pAEl.right + 14 && e.clientY >= pAEl.top - 14 && e.clientY <= pAEl.bottom + 14;
            document.getElementById('parentSlotA')?.classList.toggle('drop-hot', !!overA);

            const pBEl = document.getElementById('parentSlotB')?.getBoundingClientRect();
            const overB = pBEl && e.clientX >= pBEl.left - 14 && e.clientX <= pBEl.right + 14 && e.clientY >= pBEl.top - 14 && e.clientY <= pBEl.bottom + 14;
            document.getElementById('parentSlotB')?.classList.toggle('drop-hot', !!overB);
        }
    });
    window.addEventListener('mouseup', (e) => handleCanvasPointerUp(e.clientX, e.clientY));

    // Click Champagne Flute (without drag) to pop fizz + vibe boost!
    document.getElementById('fluteZone')?.addEventListener('click', () => {
        if (typeof RoomPhysics !== 'undefined' && Math.abs(RoomPhysics.fluteSim.offsetX) < 5) {
            AudioEngine.init();
            RoomPhysics.fluteSim.splash(1.05, '#fef08a');
            addVibe(3);
            AudioEngine.play('cocktail');
        }
    });

    // Spacebar shortcut to pull lever + 0 to reset camera zoom!
    window.addEventListener('keydown', (e) => {
        if (document.getElementById('gameLayer')?.style.display === 'none') return;
        if (document.getElementById('drawerOverlay')?.classList.contains('open')) return;
        if (e.code === 'Space') {
            e.preventDefault();
            pullSlotLever(false);
        } else if (e.key === '0') {
            roomZoom = 1;
            const stage = document.querySelector('.cabinet-stage');
            if (stage) stage.style.transform = '';
        }
    });

    document.getElementById('btnToggleMusic')?.addEventListener('click', () => {
        AudioEngine.init();
        const s = AudioEngine.getSettings();
        AudioEngine.setSettings({ musicOn: !s.musicOn });
        document.getElementById('btnToggleMusic').classList.toggle('active', !s.musicOn);
        document.getElementById('btnToggleMusic').textContent = !s.musicOn ? '🎷' : '🔇';
    });
    document.getElementById('btnToggleSfx')?.addEventListener('click', () => {
        AudioEngine.init();
        const s = AudioEngine.getSettings();
        AudioEngine.setSettings({ sfxOn: !s.sfxOn });
        document.getElementById('btnToggleSfx').classList.toggle('active', !s.sfxOn);
    });

    document.getElementById('btnOpenAch')?.addEventListener('click', () => { renderAchievementsModal(); document.getElementById('achModal')?.classList.add('open'); });
    document.getElementById('btnCloseAch')?.addEventListener('click', () => document.getElementById('achModal')?.classList.remove('open'));
    document.getElementById('btnHardReset')?.addEventListener('click', () => document.getElementById('hardResetModal')?.classList.add('open'));
    document.getElementById('btnHardResetCancel')?.addEventListener('click', () => document.getElementById('hardResetModal')?.classList.remove('open'));
    document.getElementById('btnHardResetConfirm')?.addEventListener('click', () => { localStorage.removeItem('crabphonySave'); location.reload(); });
    document.getElementById('btnNewGame')?.addEventListener('click', () => { if (savedData) document.getElementById('newGameModal')?.classList.add('open'); else launchEngine(true); });
    document.getElementById('btnNewGameConfirm')?.addEventListener('click', () => { document.getElementById('newGameModal')?.classList.remove('open'); localStorage.removeItem('crabphonySave'); savedData = null; launchEngine(true); });
    document.getElementById('btnNewGameCancel')?.addEventListener('click', () => document.getElementById('newGameModal')?.classList.remove('open'));
    document.getElementById('btnContinueGame')?.addEventListener('click', () => launchEngine(false));
    document.getElementById('btnBackToMenu')?.addEventListener('click', () => { saveGame(); document.getElementById('gameLayer').style.display = 'none'; document.getElementById('mainMenu').style.display = 'flex'; });
    document.getElementById('btnHowToPlay')?.addEventListener('click', () => { window.location.href = 'howtoplay.html'; });
    document.getElementById('btnAboutUs')?.addEventListener('click', () => { window.location.href = 'about.html'; });

    CasinoSystem.init({
        fmt: fmtNum,
        notify: (m, c) => showThreat(m, c),
        buyChip: () => {
            const c = getChipPurchasePrice();
            if (score >= c) { score -= c; vipChips++; AudioEngine.play('upgrade'); updateUI(false); saveGame(); }
        },
        takeCasinoStake: (mode) => {
            if (mode === 'chip1') { if (vipChips < 1) return { ok: false, msg: 'Need 1 🎟️!' }; vipChips--; updateUI(false); return { ok: true, isChips: true, amount: 1 }; }
            if (mode === 'chip3') { if (vipChips < 3) return { ok: false, msg: 'Need 3 🎟️!' }; vipChips -= 3; updateUI(false); return { ok: true, isChips: true, amount: 3 }; }
            const pt = Math.max(25, Math.floor(score * 0.05));
            if (score < pt) return { ok: false, msg: 'Not enough credits!' };
            score -= pt; updateUI(false); return { ok: true, isChips: false, amount: pt };
        },
        awardBlackjackPayout: (amt, isChips, mult, nat) => {
            if (isChips) { vipChips += Math.round(amt * mult); if (mult > 1) score += Math.max(50, getTotalIncomePerSecond() * 14 * amt * (mult - 1)); }
            else { score += amt * mult; if (mult >= 2) vipChips++; }
            if (nat) unlockAchievement('highRoller');
            updateUI(false); saveGame();
        },
        buyCocktail: (c) => {
            if (vipChips < c.chipCost) return;
            vipChips -= c.chipCost; activeBuffs[c.id] = c.durationMs / 1000;
            AudioEngine.play('cocktail'); updateUI(false); saveGame();
        }
    });
}

window.addEventListener('DOMContentLoaded', () => {
    savedData = loadSavedDataFromStorage();
    wireUIEvents();
    if (!savedData) document.getElementById('btnContinueGame').disabled = true;
    setTimeout(() => {
        document.getElementById('loadingScreen').style.display = 'none';
        document.getElementById('mainMenu').style.display = 'flex';
    }, 800);
});
