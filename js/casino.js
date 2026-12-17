/* ============================================================
   CRABPHONY v4.1 — VELVET REEF CASINO & BAR
   Interactive Crab-Jack (21), Shell-Shock Slots, Pearl Roulette, Cocktails
   ============================================================ */

const CasinoSystem = (() => {
    let slotSpinning = false;
    let wheelSpinning = false;
    let wheelAngle = 0;
    let wheelVel = 0;
    let lastSliceTick = -1;
    let hooks = null;

    // Crab-Jack (21) state
    const bj = {
        active: false,
        deck: [],
        player: [],
        dealer: [],
        stakeMode: 'chip1',
        stakeAmount: 0, // chips or points
        stakeIsChips: true,
        streak: 0
    };
    let geneSpinning = false;

    const SUITS = [
        { s: '🦀', red: true },
        { s: '💎', red: true },
        { s: '🐚', red: false },
        { s: '🔱', red: false }
    ];
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

    function init(apiHooks) {
        hooks = apiHooks;
        drawWheel(wheelAngle);
        renderCocktails();
        renderBlackjackUI('Pick a wager & press DEAL to play Crab-Jack (21) against Barnaby!');

        document.getElementById('btnSpinSlots')?.addEventListener('click', spinSlots);
        document.getElementById('btnSpinGeneSlots')?.addEventListener('click', spinGeneSlots);
        document.getElementById('btnSpinWheel')?.addEventListener('click', spinWheel);
        document.getElementById('wheelCanvas')?.addEventListener('click', spinWheel);
        document.getElementById('btnBuyChip')?.addEventListener('click', () => hooks?.buyChip?.());

        document.getElementById('btnBjDeal')?.addEventListener('click', bjDeal);
        document.getElementById('btnBjHit')?.addEventListener('click', bjHit);
        document.getElementById('btnBjStand')?.addEventListener('click', bjStand);
        document.getElementById('btnBjDouble')?.addEventListener('click', bjDouble);

        // Casino inner subtabs
        document.querySelectorAll('[data-casino-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.casinoTab;
                document.querySelectorAll('[data-casino-tab]').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('[data-casino-pane]').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(target)?.classList.add('active');
            });
        });
    }

    // --------------------------------------------------------
    //  CRAB-JACK (21)
    // --------------------------------------------------------
    function makeDeck() {
        const d = [];
        for (const suit of SUITS) {
            for (const r of RANKS) d.push({ r, s: suit.s, red: suit.red });
        }
        for (let i = d.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [d[i], d[j]] = [d[j], d[i]];
        }
        return d;
    }

    function handValue(hand) {
        let total = 0;
        let aces = 0;
        for (const c of hand) {
            if (c.r === 'A') { total += 11; aces++; }
            else if (['J', 'Q', 'K'].includes(c.r)) total += 10;
            else total += parseInt(c.r, 10);
        }
        while (total > 21 && aces > 0) {
            total -= 10;
            aces--;
        }
        return total;
    }

    function bjDeal() {
        if (bj.active || !hooks) return;
        const mode = document.getElementById('bjBetSelect')?.value || 'chip1';
        const res = hooks.takeCasinoStake(mode);
        if (!res.ok) {
            renderBlackjackUI(res.msg, '#ff4d6d');
            return;
        }

        bj.active = true;
        bj.stakeMode = mode;
        bj.stakeAmount = res.amount;
        bj.stakeIsChips = res.isChips;
        bj.deck = makeDeck();
        bj.player = [bj.deck.pop(), bj.deck.pop()];
        bj.dealer = [bj.deck.pop(), bj.deck.pop()];

        AudioEngine.play('slotTick');
        const pVal = handValue(bj.player);
        const dVal = handValue(bj.dealer);
        if (pVal === 21 || dVal === 21) {
            bjResolve(pVal === 21 && dVal !== 21 ? 2.5 : 1);
            return;
        }
        renderBlackjackUI('Your move — Hit, Stand, or Double Down!');
    }

    function bjHit() {
        if (!bj.active) return;
        bj.player.push(bj.deck.pop());
        AudioEngine.play('slotTick');
        const pVal = handValue(bj.player);
        if (pVal > 21) {
            bjResolve(0, 'Bust! Barnaby sweeps the pot.');
        } else if (pVal === 21) {
            bjStand();
        } else {
            renderBlackjackUI(`You drew to ${pVal}. Hit or Stand?`);
        }
    }

    function bjDouble() {
        if (!bj.active || bj.player.length !== 2 || !hooks) return;
        const extra = hooks.takeCasinoStake(bj.stakeMode);
        if (!extra.ok) {
            renderBlackjackUI(extra.msg, '#ff4d6d');
            return;
        }
        bj.stakeAmount += extra.amount;
        bj.player.push(bj.deck.pop());
        AudioEngine.play('upgrade');
        if (handValue(bj.player) > 21) {
            bjResolve(0, 'Doubled & busted!');
        } else {
            bjStand();
        }
    }

    function bjStand() {
        if (!bj.active) return;
        while (handValue(bj.dealer) < 17) {
            bj.dealer.push(bj.deck.pop());
        }
        const pVal = handValue(bj.player);
        const dVal = handValue(bj.dealer);

        if (dVal > 21) bjResolve(2.0, `Barnaby busts (${dVal})! You win!`);
        else if (pVal > dVal) bjResolve(2.0, `You beat Barnaby (${pVal} vs ${dVal})!`);
        else if (pVal === dVal) bjResolve(1.0, `Push (${pVal}). Wager returned!`);
        else bjResolve(0, `Barnaby wins (${dVal} vs ${pVal}).`);
    }

    function bjResolve(mult, customMsg) {
        bj.active = false;
        const pVal = handValue(bj.player);
        if (mult > 1) {
            bj.streak++;
            const streakMult = mult + Math.min(1.5, (bj.streak - 1) * 0.25);
            const streakTag = bj.streak >= 2 ? ` (🔥 ${bj.streak} Streak!)` : '';
            hooks.awardBlackjackPayout(bj.stakeAmount, bj.stakeIsChips, streakMult, mult === 2.5);
            if (mult === 2.5) {
                renderBlackjackUI(`🌟 NATURAL CRAB-JACK 21! Paid ${streakMult.toFixed(2)}×!${streakTag}`, '#f5cb5c', true);
                AudioEngine.play('jackpot');
            } else {
                renderBlackjackUI(`${customMsg || `Winner at ${pVal}!`}${streakTag}`, '#06d6a0', true);
                AudioEngine.play('harvest');
            }
        } else if (mult === 1) {
            hooks.awardBlackjackPayout(bj.stakeAmount, bj.stakeIsChips, 1, false);
            renderBlackjackUI(customMsg || 'Push — stake returned.', '#f5cb5c', true);
            AudioEngine.play('slotTick');
        } else {
            bj.streak = 0;
            renderBlackjackUI(customMsg || 'House wins this hand.', '#ff4d6d', true);
            AudioEngine.play('marketBear');
        }
    }

    // --------------------------------------------------------
    //  GENETIC BREEDING SLOT MACHINE (COLOR × TRAIT × ELEMENT)
    // --------------------------------------------------------
    function pickWeightedKey(obj) {
        const keys = Object.keys(obj);
        const total = keys.reduce((s, k) => s + obj[k].weight, 0);
        let r = Math.random() * total;
        for (const k of keys) {
            r -= obj[k].weight;
            if (r <= 0) return k;
        }
        return keys[0];
    }

    function spinGeneSlots() {
        if (geneSpinning || !hooks || !hooks.spinBreedCrab) return;
        const res = hooks.takeGeneSpinCost();
        if (!res.ok) {
            hooks.notify(res.msg, '#ff4d6d');
            return;
        }

        geneSpinning = true;
        const btn = document.getElementById('btnSpinGeneSlots');
        const msg = document.getElementById('geneSlotMsg');
        if (btn) btn.disabled = true;
        if (msg) { msg.textContent = 'Splicing DNA reels...'; msg.style.color = '#9eb3bd'; }

        const rCol = document.getElementById('geneReelColor');
        const rTrt = document.getElementById('geneReelTrait');
        const rElm = document.getElementById('geneReelElem');
        [rCol, rTrt, rElm].forEach(r => r && r.classList.add('spinning'));

        const maxTierIdx = Math.min(TIER_ORDER.length - 1, (hooks.getMaxTierIdx ? hooks.getMaxTierIdx() : 0) + 1);
        const chosenColor = TIER_ORDER[Math.floor(Math.random() * (maxTierIdx + 1))];
        const chosenTrait = pickWeightedKey(CRAB_TRAITS);
        const chosenElem = pickWeightedKey(CRAB_ELEMENTS);

        const traitKeys = Object.keys(CRAB_TRAITS);
        const elemKeys = Object.keys(CRAB_ELEMENTS);

        const ticker = setInterval(() => {
            AudioEngine.play('slotTick');
            if (rCol?.classList.contains('spinning')) {
                const c = TIER_ORDER[Math.floor(Math.random() * (maxTierIdx + 1))];
                rCol.textContent = CRAB_TIERS[c].name;
            }
            if (rTrt?.classList.contains('spinning')) {
                const t = traitKeys[Math.floor(Math.random() * traitKeys.length)];
                rTrt.textContent = CRAB_TRAITS[t].name;
            }
            if (rElm?.classList.contains('spinning')) {
                const e = elemKeys[Math.floor(Math.random() * elemKeys.length)];
                rElm.textContent = CRAB_ELEMENTS[e].name;
            }
        }, 80);

        setTimeout(() => {
            if (rCol) { rCol.classList.remove('spinning'); rCol.textContent = CRAB_TIERS[chosenColor].name; }
            AudioEngine.play('slotTick');
        }, 550);
        setTimeout(() => {
            if (rTrt) { rTrt.classList.remove('spinning'); rTrt.textContent = CRAB_TRAITS[chosenTrait].name; }
            AudioEngine.play('slotTick');
        }, 850);
        setTimeout(() => {
            clearInterval(ticker);
            if (rElm) { rElm.classList.remove('spinning'); rElm.textContent = CRAB_ELEMENTS[chosenElem].name; }
            geneSpinning = false;
            if (btn) btn.disabled = false;
            const summary = hooks.spinBreedCrab(chosenColor, chosenTrait, chosenElem);
            if (msg) { msg.textContent = summary; msg.style.color = '#f5cb5c'; }
            const prev = document.getElementById('genePreviewCanvas');
            if (prev) {
                prev.style.display = 'block';
                const pCtx = prev.getContext('2d');
                pCtx.clearRect(0, 0, prev.width, prev.height);
                const hue = chosenColor === 'rainbow' ? 40 : chosenColor === 'cosmic' ? 280 : undefined;
                drawCrabOnCanvas(pCtx, 45, 40, 22, chosenColor, false, false, hue, 0.5, {
                    time: performance.now(),
                    tierKey: chosenColor,
                    trait: chosenTrait,
                    element: chosenElem
                });
            }
        }, 1150);
    }

    function renderCardHtml(c, hidden = false) {
        if (hidden) return `<div class="playing-card back">🦀</div>`;
        return `<div class="playing-card ${c.red ? 'red' : ''}">
            <span style="font-size:13px;">${c.r}</span>
            <span style="font-size:18px;">${c.s}</span>
        </div>`;
    }

    function renderBlackjackUI(msg, msgColor = '#fff2c8', revealDealer = false) {
        const dEl = document.getElementById('bjDealerCards');
        const pEl = document.getElementById('bjPlayerCards');
        const dScore = document.getElementById('bjDealerScore');
        const pScore = document.getElementById('bjPlayerScore');
        const msgEl = document.getElementById('bjMsg');

        const showAll = revealDealer || !bj.active;
        if (dEl) {
            dEl.innerHTML = bj.dealer.map((c, idx) => renderCardHtml(c, !showAll && idx === 1)).join('');
        }
        if (pEl) {
            pEl.innerHTML = bj.player.map(c => renderCardHtml(c, false)).join('');
        }
        if (dScore) {
            dScore.textContent = bj.dealer.length ? (showAll ? handValue(bj.dealer) : '?') : '—';
        }
        if (pScore) {
            pScore.textContent = bj.player.length ? handValue(bj.player) : '—';
        }
        if (msgEl) {
            msgEl.textContent = msg;
            msgEl.style.color = msgColor;
        }

        const btnDeal = document.getElementById('btnBjDeal');
        const btnHit = document.getElementById('btnBjHit');
        const btnStand = document.getElementById('btnBjStand');
        const btnDouble = document.getElementById('btnBjDouble');
        if (btnDeal) btnDeal.disabled = bj.active;
        if (btnHit) btnHit.disabled = !bj.active;
        if (btnStand) btnStand.disabled = !bj.active;
        if (btnDouble) btnDouble.disabled = !bj.active || bj.player.length !== 2;
    }

    // --------------------------------------------------------
    //  SHELL-SHOCK SLOTS
    // --------------------------------------------------------
    function pickWeightedSymbol() {
        const total = SLOT_SYMBOLS.reduce((s, sym) => s + sym.weight, 0);
        let r = Math.random() * total;
        for (const sym of SLOT_SYMBOLS) {
            r -= sym.weight;
            if (r <= 0) return sym;
        }
        return SLOT_SYMBOLS[0];
    }

    function spinSlots() {
        if (slotSpinning || !hooks) return;
        const betMode = document.getElementById('slotBetSelect')?.value || 'chip1';
        const stake = hooks.takeSlotStake(betMode);
        if (!stake.ok) {
            hooks.notify(stake.msg, '#ff4d6d');
            return;
        }

        slotSpinning = true;
        const btn = document.getElementById('btnSpinSlots');
        const statusEl = document.getElementById('slotResultMsg');
        if (btn) btn.disabled = true;
        if (statusEl) { statusEl.textContent = 'Reels spinning...'; statusEl.style.color = '#9eb3bd'; }

        const reels = [document.getElementById('reel0'), document.getElementById('reel1'), document.getElementById('reel2')];
        const results = [pickWeightedSymbol(), pickWeightedSymbol(), pickWeightedSymbol()];
        reels.forEach(r => r && r.classList.add('spinning'));

        const cycleTimer = setInterval(() => {
            AudioEngine.play('slotTick');
            reels.forEach(r => {
                if (r && r.classList.contains('spinning')) {
                    r.textContent = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)].icon;
                }
            });
        }, 85);

        [600, 900, 1200].forEach((stopMs, idx) => {
            setTimeout(() => {
                const r = reels[idx];
                if (r) { r.classList.remove('spinning'); r.textContent = results[idx].icon; }
                AudioEngine.play(idx === 2 ? 'upgrade' : 'slotTick');
                if (idx === 2) {
                    clearInterval(cycleTimer);
                    slotSpinning = false;
                    if (btn) btn.disabled = false;
                    resolveSlots(results, stake);
                }
            }, stopMs);
        });
    }

    function resolveSlots(results, stake) {
        const [a, b, c] = results;
        const statusEl = document.getElementById('slotResultMsg');
        if (a.icon === b.icon && b.icon === c.icon) {
            const payout = stake.basePoints * a.mult3;
            hooks.awardSlotWin(payout, true, a);
            if (statusEl) { statusEl.textContent = `TRIPLE ${a.icon}! +${hooks.fmt(payout)} pts!`; statusEl.style.color = '#f5cb5c'; }
            AudioEngine.play('jackpot');
        } else if (a.icon === b.icon || b.icon === c.icon || a.icon === c.icon) {
            const payout = stake.basePoints * 2.2;
            hooks.awardSlotWin(payout, false, null);
            if (statusEl) { statusEl.textContent = `Pair! +${hooks.fmt(payout)} pts & +1 🎟️`; statusEl.style.color = '#00f5d4'; }
            AudioEngine.play('harvest');
        } else {
            if (statusEl) { statusEl.textContent = 'No match — spin again!'; statusEl.style.color = '#9eb3bd'; }
        }
    }

    // --------------------------------------------------------
    //  PEARL ROULETTE WHEEL
    // --------------------------------------------------------
    function drawWheel(angle) {
        const canvas = document.getElementById('wheelCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(cx, cy) - 12;

        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.fillStyle = '#1d160b';
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const n = WHEEL_SLICES.length;
        const arc = (Math.PI * 2) / n;

        for (let i = 0; i < n; i++) {
            const start = angle + i * arc;
            const end = start + arc;
            const slice = WHEEL_SLICES[i];

            ctx.fillStyle = slice.color;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, start, end);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(217, 164, 65, 0.55)';
            ctx.lineWidth = 1.3;
            ctx.stroke();

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(start + arc / 2);
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = slice.textColor;
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.fillText(slice.label, r - 10, 0);
            ctx.restore();
        }

        ctx.fillStyle = '#09181d';
        ctx.strokeStyle = '#f5cb5c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f5cb5c';
        ctx.font = '13px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🦀', cx, cy + 1);

        ctx.fillStyle = '#ff4d6d';
        ctx.strokeStyle = '#fff2c8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 8, 2);
        ctx.lineTo(cx + 8, 2);
        ctx.lineTo(cx, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function spinWheel() {
        if (wheelSpinning || !hooks) return;
        if (!hooks.takeWheelCost()) {
            hooks.notify('Need 2 VIP Chips 🎟️ to spin Pearl Roulette!', '#f5cb5c');
            return;
        }

        wheelSpinning = true;
        wheelVel = 0.34 + Math.random() * 0.16;
        const btn = document.getElementById('btnSpinWheel');
        const msg = document.getElementById('wheelResultMsg');
        if (btn) btn.disabled = true;
        if (msg) { msg.textContent = 'Spinning...'; msg.style.color = '#9eb3bd'; }

        function step() {
            wheelAngle = (wheelAngle + wheelVel) % (Math.PI * 2);
            wheelVel *= 0.982;
            drawWheel(wheelAngle);

            const n = WHEEL_SLICES.length;
            const arc = (Math.PI * 2) / n;
            const pointerAngle = ((-Math.PI / 2 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const sliceIdx = Math.floor(pointerAngle / arc) % n;
            if (sliceIdx !== lastSliceTick) {
                lastSliceTick = sliceIdx;
                AudioEngine.play('slotTick');
            }

            if (wheelVel > 0.0022) {
                requestAnimationFrame(step);
            } else {
                wheelSpinning = false;
                if (btn) btn.disabled = false;
                const won = WHEEL_SLICES[sliceIdx];
                const outcomeText = hooks.resolveWheelReward(won);
                if (msg) { msg.textContent = `${won.label}: ${outcomeText}`; msg.style.color = '#f5cb5c'; }
            }
        }
        requestAnimationFrame(step);
    }

    // --------------------------------------------------------
    //  VELVET BAR COCKTAILS
    // --------------------------------------------------------
    function renderCocktails() {
        const list = document.getElementById('cocktailList');
        if (!list) return;
        list.innerHTML = '';

        COCKTAILS.forEach(c => {
            const btn = document.createElement('button');
            btn.className = 'cocktail-btn';
            btn.id = `cocktail-${c.id}`;
            btn.innerHTML = `
                <span class="cocktail-icon">${c.icon}</span>
                <div class="cocktail-info">
                    <div class="cocktail-name">${c.name}</div>
                    <div class="cocktail-sub">${c.desc}</div>
                </div>
                <span class="cocktail-cost">${c.chipCost} 🎟️</span>
            `;
            btn.addEventListener('click', () => hooks?.buyCocktail?.(c));
            list.appendChild(btn);
        });
    }

    function updateCasinoButtons(vipChips, chipPrice, currentScore = 0) {
        const chipEl = document.getElementById('casinoChipCount');
        if (chipEl) chipEl.textContent = vipChips;

        const buyChipCostEl = document.getElementById('buyChipCost');
        if (buyChipCostEl && hooks) buyChipCostEl.textContent = hooks.fmt(chipPrice);

        const btnBuyChip = document.getElementById('btnBuyChip');
        if (btnBuyChip) btnBuyChip.disabled = currentScore < chipPrice;

        const btnSpinWheel = document.getElementById('btnSpinWheel');
        if (btnSpinWheel && !wheelSpinning) btnSpinWheel.disabled = vipChips < 2;

        COCKTAILS.forEach(c => {
            const btn = document.getElementById(`cocktail-${c.id}`);
            if (btn) btn.disabled = vipChips < c.chipCost;
        });
    }

    return { init, updateCasinoButtons, drawWheel };
})();
