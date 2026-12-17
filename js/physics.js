/* ============================================================
   CRABPHONY 6.0 — VERLET GRAVITY TUBES, STREAMING CASINO CHIPS
   & INTERACTIVE SLOSHING CRYSTAL DRINK PHYSICS
   ============================================================ */

const RoomPhysics = (() => {
    let fxCanvas = null;
    let fxCtx = null;

    // ----------------------------------------------------------
    //  VERLET GRAVITY ROPE + EXPANDABLE WIDE PNEUMATIC TUBE
    // ----------------------------------------------------------
    class VerletTube {
        constructor(segments, options = {}) {
            this.segments = segments;
            this.nodes = [];
            for (let i = 0; i <= segments; i++) {
                this.nodes.push({ x: 0, y: 0, ox: 0, oy: 0 });
            }
            this.initialized = false;
            this.slack = options.slack || 1.03;
            this.gravity = options.gravity || 1600;
            this.damping = options.damping || 0.982;
            this.idleColor = options.idleColor || '#1e3a5f';
            this.ribColor = options.ribColor || '#38bdf8';
            this.glowColor = options.glowColor || '#38bdf8';
            this.tubeFillTop = options.tubeFillTop || 'rgba(14, 74, 118, 0.88)';
            this.tubeFillBot = options.tubeFillBot || 'rgba(30, 124, 186, 0.82)';
            this.baseWidth = options.baseWidth || 8;
            this.expandedWidth = options.expandedWidth || 44;
            this.currentWidth = this.baseWidth;
            this.active = false;
            this.expandT = 0; // smooth 0..1 pneumatic inflation animation!
            this.pulses = []; // { t: 0..1, dir: 1|-1, color, trait, element }
            this.anchorStart = { x: 0, y: 0 };
            this.anchorEnd = { x: 0, y: 0 };
        }

        setAnchors(sx, sy, ex, ey) {
            this.anchorStart.x = sx;
            this.anchorStart.y = sy;
            this.anchorEnd.x = ex;
            this.anchorEnd.y = ey;
            if (!this.initialized && (sx !== 0 || ex !== 0)) {
                for (let i = 0; i <= this.segments; i++) {
                    const t = i / this.segments;
                    const x = sx + (ex - sx) * t;
                    const y = sy + (ey - sy) * t;
                    this.nodes[i].x = x;
                    this.nodes[i].y = y;
                    this.nodes[i].ox = x;
                    this.nodes[i].oy = y;
                }
                this.initialized = true;
            }
        }

        impulse(fx, fy, tCenter = 0.55) {
            if (!this.initialized) return;
            for (let i = 1; i < this.segments; i++) {
                const t = i / this.segments;
                const weight = Math.exp(-Math.pow((t - tCenter) * 3.0, 2));
                this.nodes[i].ox -= fx * weight;
                this.nodes[i].oy -= fy * weight;
            }
        }

        spawnPulse(color, dir = 1, trait = 'classic', element = 'plain') {
            this.pulses.push({
                t: dir > 0 ? 0 : 1,
                dir,
                color: color || this.glowColor,
                trait,
                element
            });
            this.impulse((Math.random() - 0.5) * 16, 10, 0.5);
        }

        update(dt, nowSec) {
            if (!this.initialized) return;
            const cDt = Math.min(0.032, dt);

            // Smooth spring-like pneumatic inflation when valve is active!
            const targetExp = this.active ? 1 : 0;
            this.expandT += (targetExp - this.expandT) * Math.min(1, cDt * 7.5);
            this.currentWidth = this.baseWidth + (this.expandedWidth - this.baseWidth) * this.expandT;

            const gStep = this.gravity * cDt * cDt;
            const dist = Math.hypot(this.anchorEnd.x - this.anchorStart.x, this.anchorEnd.y - this.anchorStart.y);
            const dynSlack = this.active ? 1.01 : this.slack;
            const segLen = Math.max(8, (dist * dynSlack) / this.segments);

            const breeze = Math.sin(nowSec * 1.5 + this.anchorStart.x * 0.01) * (this.active ? 0.08 : 0.16);
            const tremor = this.active ? Math.sin(nowSec * 30) * 0.28 : 0;

            for (let i = 1; i < this.segments; i++) {
                const n = this.nodes[i];
                const vx = (n.x - n.ox) * this.damping;
                const vy = (n.y - n.oy) * this.damping;
                n.ox = n.x;
                n.oy = n.y;
                n.x += vx + breeze + tremor * ((i % 2 === 0) ? 1 : -1);
                n.y += vy + gStep;
            }

            for (let iter = 0; iter < 12; iter++) {
                this.nodes[0].x = this.anchorStart.x;
                this.nodes[0].y = this.anchorStart.y;
                const last = this.nodes[this.segments];
                last.x = this.anchorEnd.x;
                last.y = this.anchorEnd.y;
                for (let i = 0; i < this.segments; i++) {
                    const a = this.nodes[i];
                    const b = this.nodes[i + 1];
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const d = Math.hypot(dx, dy) || 0.0001;
                    const diff = (d - segLen) / d;
                    if (i === 0) {
                        b.x -= dx * diff;
                        b.y -= dy * diff;
                    } else if (i + 1 === this.segments) {
                        a.x += dx * diff;
                        a.y += dy * diff;
                    } else {
                        a.x += dx * diff * 0.5;
                        a.y += dy * diff * 0.5;
                        b.x -= dx * diff * 0.5;
                        b.y -= dy * diff * 0.5;
                    }
                }
            }

            this.pulses = this.pulses.filter(p => {
                p.t += p.dir * dt * 1.55;
                if (p.t >= 0 && p.t <= 1) {
                    const idx = Math.max(1, Math.min(this.segments - 1, Math.round(p.t * this.segments)));
                    this.nodes[idx].x += Math.sin(nowSec * 38) * 1.1;
                }
                return p.t >= -0.05 && p.t <= 1.05;
            });
        }

        samplePoint(t) {
            const clamped = Math.max(0, Math.min(1, t));
            const f = clamped * this.segments;
            const i0 = Math.min(this.segments - 1, Math.floor(f));
            const frac = f - i0;
            const a = this.nodes[i0];
            const b = this.nodes[i0 + 1];
            return {
                x: a.x + (b.x - a.x) * frac,
                y: a.y + (b.y - a.y) * frac
            };
        }

        draw(ctx, nowSec, nowMs) {
            if (!this.initialized) return;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            const trace = () => {
                ctx.beginPath();
                ctx.moveTo(this.nodes[0].x, this.nodes[0].y);
                for (let i = 1; i < this.nodes.length - 1; i++) {
                    const xc = (this.nodes[i].x + this.nodes[i + 1].x) * 0.5;
                    const yc = (this.nodes[i].y + this.nodes[i + 1].y) * 0.5;
                    ctx.quadraticCurveTo(this.nodes[i].x, this.nodes[i].y, xc, yc);
                }
                const last = this.nodes[this.nodes.length - 1];
                ctx.lineTo(last.x, last.y);
            };

            const w = this.currentWidth;

            // 1. Soft Ambient Shadow
            ctx.save();
            ctx.translate(6, 5);
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.lineWidth = w + 4;
            trace();
            ctx.stroke();
            ctx.restore();

            // 2. Dark Outer Rim Casing
            ctx.strokeStyle = '#0d060b';
            ctx.lineWidth = w + 4;
            trace();
            ctx.stroke();

            // 3. Cylindrical Tube Body
            const topN = this.nodes[0];
            const botN = this.nodes[this.segments];
            const bodyGrad = ctx.createLinearGradient(topN.x - w * 0.5, 0, topN.x + w * 0.5, 0);
            if (this.expandT > 0.15) {
                bodyGrad.addColorStop(0, '#0c1f33');
                bodyGrad.addColorStop(0.28, this.tubeFillTop);
                bodyGrad.addColorStop(0.55, this.tubeFillBot);
                bodyGrad.addColorStop(0.85, this.tubeFillTop);
                bodyGrad.addColorStop(1, '#091522');
            } else {
                bodyGrad.addColorStop(0, '#0f172a');
                bodyGrad.addColorStop(0.5, this.idleColor);
                bodyGrad.addColorStop(1, '#0f172a');
            }
            ctx.strokeStyle = bodyGrad;
            ctx.lineWidth = w;
            trace();
            ctx.stroke();

            // 4. Segmented Pneumatic Ribs (Crisp Animated Flowing Rings!)
            ctx.save();
            ctx.lineCap = 'butt';
            ctx.strokeStyle = this.expandT > 0.15 ? 'rgba(6, 16, 26, 0.68)' : this.ribColor;
            ctx.lineWidth = w - 2;
            const dashGap = this.expandT > 0.15 ? 9 : 6;
            ctx.setLineDash([3, dashGap]);
            ctx.lineDashOffset = this.active ? -(nowSec * 44) : 0;
            trace();
            ctx.stroke();
            if (this.expandT > 0.15) {
                ctx.strokeStyle = 'rgba(255, 252, 235, 0.22)';
                ctx.lineWidth = w - 6;
                ctx.setLineDash([1.5, dashGap + 1.5]);
                ctx.lineDashOffset = this.active ? -(nowSec * 44) - 2 : -2;
                trace();
                ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.restore();

            // 5. Glassy Specular Cylinder Highlight along Tube
            ctx.strokeStyle = `rgba(255, 250, 235, ${0.18 + this.expandT * 0.18})`;
            ctx.lineWidth = Math.max(2, w * 0.18);
            ctx.save();
            ctx.translate(-w * 0.16, 0);
            trace();
            ctx.stroke();
            ctx.restore();

            // 6. Ceiling Brass Mounting Flange
            const flangeW = Math.max(24, w + 16);
            const fg = ctx.createLinearGradient(topN.x - flangeW * 0.5, 0, topN.x + flangeW * 0.5, 0);
            fg.addColorStop(0, '#784e09');
            fg.addColorStop(0.45, '#fbe296');
            fg.addColorStop(1, '#5c3a0a');
            ctx.fillStyle = fg;
            ctx.strokeStyle = '#241304';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(topN.x - flangeW * 0.5, Math.max(0, topN.y - 2), flangeW, 11, 3);
            ctx.fill();
            ctx.stroke();

            // 7. Glowing Intake Halo Ring Hovering Over Glass Rim!
            if (this.expandT > 0.08) {
                const haloR = (w * 0.65) + 12 * this.expandT;
                ctx.save();
                ctx.strokeStyle = this.glowColor;
                ctx.lineWidth = 3.5;
                ctx.shadowBlur = 18;
                ctx.shadowColor = this.glowColor;
                ctx.globalAlpha = 0.88 * this.expandT;
                ctx.beginPath();
                ctx.ellipse(botN.x, botN.y, haloR, haloR * 0.28, 0, 0, Math.PI * 2);
                ctx.stroke();

                // Secondary inner shimmer ring
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = '#fff9e6';
                ctx.beginPath();
                ctx.ellipse(botN.x, botN.y, haloR * 0.84, haloR * 0.22, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Brass Suction Nozzle Ball at the Rim
            ctx.fillStyle = this.active ? this.glowColor : '#d9a441';
            ctx.strokeStyle = '#180c10';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(botN.x, botN.y, this.active ? 8.5 : 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath();
            ctx.arc(botN.x - 2.2, botN.y - 2.2, 2.3, 0, Math.PI * 2);
            ctx.fill();

            // 8. Traveling Crabs / Glowing Pneumatic Capsules Inside the Tube!
            for (const p of this.pulses) {
                const pt = this.samplePoint(p.t);
                ctx.save();
                ctx.shadowBlur = 16;
                ctx.shadowColor = this.glowColor;
                if (typeof drawCrabOnCanvas === 'function' && p.dir > 0) {
                    drawCrabOnCanvas(ctx, pt.x, pt.y, 11, p.color, false, false, p.color === 'rainbow' ? (nowMs * 0.15) % 360 : undefined, p.t * 8, {
                        time: nowMs,
                        trait: p.trait,
                        element: p.element
                    });
                } else {
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#fff9e6';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                ctx.restore();
            }

            ctx.restore();
        }
    }

    // ----------------------------------------------------------
    //  INTERACTIVE SLOSHING DRINK GLASS SIMULATION
    // ----------------------------------------------------------
    class DrinkGlassSim {
        constructor(type) {
            this.type = type;
            this.offsetX = 0;
            this.offsetY = 0;
            this.vx = 0;
            this.vy = 0;
            this.dragging = false;
            this.dragStartClientX = 0;
            this.dragStartClientY = 0;

            this.sloshAngle = 0;
            this.sloshVel = 0;
            this.glassTilt = 0;
            this.wavePhase = 0;
            this.waveAmp = 1.4;
            this.drops = [];
            this.bubbles = [];
            const bCount = type === 'flute' ? 20 : 8;
            for (let i = 0; i < bCount; i++) {
                this.bubbles.push({
                    u: (Math.random() - 0.5) * 0.72,
                    v: Math.random(),
                    r: 1.2 + Math.random() * 2.1,
                    spd: (type === 'flute' ? 0.44 : 0.16) + Math.random() * 0.25,
                    p: Math.random() * 6.28
                });
            }
        }

        splash(intensity = 1, color = null) {
            this.sloshVel += (Math.random() < 0.5 ? -1 : 1) * 5.6 * intensity;
            this.waveAmp = Math.min(8.5, this.waveAmp + 3.8 * intensity);
            const dropColor = color || (this.type === 'flute' ? '#fde68a' : '#d9f99d');
            const count = Math.round(8 * intensity);
            for (let i = 0; i < count; i++) {
                this.drops.push({
                    x: (Math.random() - 0.5) * 28,
                    y: 0,
                    vx: (Math.random() - 0.5) * 98 * intensity,
                    vy: -65 - Math.random() * 88 * intensity,
                    r: 1.8 + Math.random() * 2.4,
                    life: 0,
                    maxLife: 0.45 + Math.random() * 0.3,
                    color: dropColor
                });
            }
        }

        beginDrag(clientX, clientY) {
            this.dragging = true;
            this.dragStartClientX = clientX - this.offsetX;
            this.dragStartClientY = clientY - this.offsetY;
        }

        moveDrag(clientX, clientY) {
            if (!this.dragging) return;
            const targetX = Math.max(-84, Math.min(84, clientX - this.dragStartClientX));
            const targetY = Math.max(-72, Math.min(28, clientY - this.dragStartClientY));
            const dx = targetX - this.offsetX;
            const dy = targetY - this.offsetY;
            this.vx = dx * 28;
            this.vy = dy * 28;
            this.offsetX = targetX;
            this.offsetY = targetY;
            this.sloshVel += -dx * 0.26;
            this.waveAmp = Math.min(8, this.waveAmp + Math.abs(dx) * 0.17 + Math.abs(dy) * 0.08);
            if (Math.abs(dx) > 9 && Math.random() < 0.42) {
                this.drops.push({
                    x: dx > 0 ? -18 : 18,
                    y: -2,
                    vx: -dx * 3.5 + (Math.random() - 0.5) * 24,
                    vy: -42 - Math.random() * 45,
                    r: 1.8 + Math.random() * 1.9,
                    life: 0,
                    maxLife: 0.42,
                    color: this.type === 'flute' ? '#fef08a' : '#bef264'
                });
            }
        }

        endDrag() {
            if (!this.dragging) return;
            this.dragging = false;
            this.sloshVel += -this.vx * 0.016;
        }

        update(dt) {
            const cDt = Math.min(0.032, dt);
            if (!this.dragging) {
                const k = 155;
                const damp = 11.2;
                const ax = -k * this.offsetX - damp * this.vx;
                const ay = -k * this.offsetY - damp * this.vy;
                this.vx += ax * cDt;
                this.vy += ay * cDt;
                this.offsetX += this.vx * cDt;
                this.offsetY += this.vy * cDt;
                this.sloshVel += (-ax * 0.0022) * cDt * 60;
            }

            const targetGlassTilt = Math.max(-0.28, Math.min(0.28, this.vx * 0.00056));
            this.glassTilt += (targetGlassTilt - this.glassTilt) * Math.min(1, cDt * 14);

            const targetSlosh = -this.glassTilt * 0.96;
            const sloshAcc = -38 * (this.sloshAngle - targetSlosh) - 3.1 * this.sloshVel;
            this.sloshVel += sloshAcc * cDt;
            this.sloshAngle += this.sloshVel * cDt;
            this.sloshAngle = Math.max(-0.64, Math.min(0.64, this.sloshAngle));

            this.wavePhase += cDt * (6.6 + Math.abs(this.sloshVel) * 1.25);
            this.waveAmp = Math.max(0.9, this.waveAmp * Math.pow(0.28, cDt));

            this.drops = this.drops.filter(d => {
                d.life += cDt;
                d.x += d.vx * cDt;
                d.y += d.vy * cDt;
                d.vy += 320 * cDt;
                return d.life < d.maxLife;
            });

            for (const b of this.bubbles) {
                b.v -= b.spd * cDt;
                if (b.v < 0) {
                    b.v = 1;
                    b.u = (Math.random() - 0.5) * 0.72;
                }
            }
        }
    }

    // ----------------------------------------------------------
    //  STREAMING CASINO POKER CHIPS (TANK -> UP INTO CREDITS!)
    // ----------------------------------------------------------
    let streamingChips = [];
    let impactSparks = [];
    let confetti = [];
    const dustMotes = [];
    for (let i = 0; i < 28; i++) {
        dustMotes.push({
            nx: Math.random(),
            ny: Math.random(),
            r: 1 + Math.random() * 1.8,
            spd: 0.008 + Math.random() * 0.012,
            p: Math.random() * 6.28
        });
    }

    function launchConfetti(x, y, count = 26) {
        const cols = ['#f5cb5c', '#fb7185', '#38bdf8', '#34d399', '#fef08a', '#c084fc'];
        for (let i = 0; i < count; i++) {
            const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
            const spd = 140 + Math.random() * 240;
            confetti.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 60,
                rot: Math.random() * 6.28,
                rotSpd: (Math.random() - 0.5) * 14,
                w: 5 + Math.random() * 4,
                h: 3 + Math.random() * 2.5,
                color: cols[i % cols.length],
                life: 0,
                maxLife: 1.4 + Math.random() * 0.8
            });
        }
    }

    function drawCasinoChip(ctx, x, y, radius, color, spinPhase, alpha = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;
        const sx = Math.max(0.32, Math.abs(Math.cos(spinPhase)));
        ctx.scale(sx, 1);

        // Outer shadow glow
        ctx.shadowBlur = 6;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';

        // White rim base
        ctx.fillStyle = '#fffdf7';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Colored casino chip body
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
        ctx.fill();

        // Classic 6 edge stripe notches around perimeter
        ctx.strokeStyle = '#fffdf7';
        ctx.lineWidth = Math.max(1.8, radius * 0.25);
        ctx.setLineDash([radius * 0.46, radius * 0.58]);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center inner ring & dot
        ctx.fillStyle = '#fffdf7';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function launchCrabChipToCredits(tankLocalX, tankLocalY, chipColor = '#dc2626', onArrive = null) {
        const tankEl = document.getElementById('gameCanvas');
        const credEl = document.getElementById('creditsCounterWrap');
        if (!tankEl || !credEl || streamingChips.length > 90) return;

        const tr = tankEl.getBoundingClientRect();
        const cr = credEl.getBoundingClientRect();
        const sx = tr.left + tankLocalX;
        const sy = tr.top + tankLocalY;
        const tx = cr.left + Math.min(cr.width * 0.48, 72) + (Math.random() - 0.5) * 16;
        const ty = cr.top + cr.height * 0.5 + (Math.random() - 0.5) * 6;

        // Graceful sweeping upward curve right across the slot reels into CREDITS!
        const ctrlX = sx + (tx - sx) * 0.42 + (Math.random() - 0.5) * 115;
        const ctrlY = (sy + ty) * 0.52 + (Math.random() - 0.5) * 50;

        streamingChips.push({
            sx, sy, tx, ty, ctrlX, ctrlY,
            t: 0,
            dur: 0.92 + Math.random() * 0.35,
            spin: Math.random() * 6.28,
            spinSpd: 9 + Math.random() * 6,
            r: 8.5,
            color: chipColor,
            onArrive
        });
    }

    function launchPokerChips(fromEl, toEl, count = 10) {
        if (!fromEl || !toEl) return;
        const fr = fromEl.getBoundingClientRect();
        const tr = toEl.getBoundingClientRect();
        const sx = fr.left + fr.width * 0.5;
        const sy = fr.top + fr.height * 0.4;
        const tx = tr.left + tr.width * 0.42;
        const ty = tr.top + tr.height * 0.5;
        const colors = ['#dc2626', '#2563eb', '#d9a441', '#059669'];
        for (let i = 0; i < count; i++) {
            const delay = i * 0.04;
            streamingChips.push({
                sx: sx + (Math.random() - 0.5) * 32,
                sy: sy + (Math.random() - 0.5) * 18,
                tx: tx + (Math.random() - 0.5) * 16,
                ty: ty + (Math.random() - 0.5) * 8,
                ctrlX: (sx + tx) * 0.5 + (Math.random() - 0.5) * 135,
                ctrlY: Math.min(sy, ty) - 85 - Math.random() * 90,
                t: -delay,
                dur: 0.65 + Math.random() * 0.22,
                spin: Math.random() * 6.28,
                spinSpd: 14,
                r: 9,
                color: colors[i % colors.length],
                onArrive: i === count - 1 ? () => pulseCreditsHit() : null
            });
        }
    }

    let lastCreditPulseMs = 0;
    function pulseCreditsHit(tx, ty, color = '#fbe296') {
        const now = performance.now();
        if (now - lastCreditPulseMs > 120) {
            lastCreditPulseMs = now;
            const cw = document.getElementById('creditsCounterWrap');
            if (cw) {
                cw.classList.remove('credit-pop');
                void cw.offsetWidth;
                cw.classList.add('credit-pop');
            }
        }
        if (tx !== undefined && ty !== undefined && impactSparks.length < 40) {
            for (let i = 0; i < 4; i++) {
                const a = Math.random() * Math.PI * 2;
                impactSparks.push({
                    x: tx, y: ty,
                    vx: Math.cos(a) * (35 + Math.random() * 45),
                    vy: Math.sin(a) * (35 + Math.random() * 45),
                    life: 0, maxLife: 0.34,
                    color
                });
            }
        }
    }

    // ----------------------------------------------------------
    //  HANGING PAPER SLIP GRAVITY PENDULUMS (BAR CART FORMS)
    // ----------------------------------------------------------
    class PaperPendulum {
        constructor(elId, restDeg = 0) {
            this.elId = elId;
            this.restAngle = restDeg * Math.PI / 180;
            this.angle = this.restAngle;
            this.vel = 0;
            this.hoverLift = 0;
        }
        kick(impulse) {
            this.vel += impulse;
        }
        update(dt, nowSec) {
            const cDt = Math.min(0.032, dt);
            const gOverL = 34;
            const damping = 3.6;
            const breeze = Math.sin(nowSec * 1.4 + this.restAngle * 10) * 0.14;
            const acc = -gOverL * Math.sin(this.angle - this.restAngle) - damping * this.vel + breeze;
            this.vel += acc * cDt;
            this.angle += this.vel * cDt;
            this.angle = Math.max(-0.34, Math.min(0.34, this.angle));
            const el = document.getElementById(this.elId);
            if (el) {
                const deg = (this.angle * 57.3).toFixed(2);
                const lift = this.hoverLift > 0 ? ` translateY(-3px) scale(1.03)` : '';
                el.style.transform = `rotate(${deg}deg)${lift}`;
            }
        }
    }

    const slipUpgrades = new PaperPendulum('btnOpenUpgrades', -2.0);
    const slipPrestige = new PaperPendulum('btnOpenPrestige', 1.8);

    // ----------------------------------------------------------
    //  INSTANCES & WIRING
    // ----------------------------------------------------------
    const martiniRope = new VerletTube(16, {
        slack: 1.02,
        idleColor: '#1b3b5c',
        ribColor: '#60a5fa',
        glowColor: '#38bdf8',
        tubeFillTop: 'rgba(22, 102, 165, 0.92)',
        tubeFillBot: 'rgba(56, 174, 240, 0.86)',
        baseWidth: 9,
        expandedWidth: 42
    });

    const fluteRope = new VerletTube(16, {
        slack: 1.02,
        idleColor: '#5c4014',
        ribColor: '#f5cb5c',
        glowColor: '#fde047',
        tubeFillTop: 'rgba(146, 98, 22, 0.92)',
        tubeFillBot: 'rgba(228, 178, 62, 0.88)',
        baseWidth: 9,
        expandedWidth: 30
    });

    const martiniSim = new DrinkGlassSim('martini');
    const fluteSim = new DrinkGlassSim('flute');

    function resizeFxCanvas() {
        if (!fxCanvas) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        fxCanvas.width = Math.floor(window.innerWidth * dpr);
        fxCanvas.height = Math.floor(window.innerHeight * dpr);
        fxCanvas.style.width = window.innerWidth + 'px';
        fxCanvas.style.height = window.innerHeight + 'px';
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function init() {
        fxCanvas = document.getElementById('roomFxCanvas');
        if (!fxCanvas) return;
        fxCtx = fxCanvas.getContext('2d');
        resizeFxCanvas();
        window.addEventListener('resize', resizeFxCanvas);

        const wireGlassDrag = (elId, sim, rope) => {
            const el = document.getElementById(elId);
            if (!el) return;
            el.addEventListener('mousedown', (e) => {
                if (window.__crabphonyDraggingCrab) return;
                e.preventDefault();
                sim.beginDrag(e.clientX, e.clientY);
                el.classList.add('glass-grabbed');
            });
            window.addEventListener('mousemove', (e) => {
                if (!sim.dragging) return;
                sim.moveDrag(e.clientX, e.clientY);
                rope.impulse(sim.vx * 0.008, sim.vy * 0.004, 0.8);
            });
            window.addEventListener('mouseup', () => {
                if (!sim.dragging) return;
                sim.endDrag();
                el.classList.remove('glass-grabbed');
            });
        };

        wireGlassDrag('martiniDropZone', martiniSim, martiniRope);
        wireGlassDrag('fluteZone', fluteSim, fluteRope);

        const wireSlip = (slip) => {
            const el = document.getElementById(slip.elId);
            if (!el) return;
            el.addEventListener('mouseenter', (e) => {
                slip.hoverLift = 1;
                const r = el.getBoundingClientRect();
                const side = e.clientX < r.left + r.width * 0.5 ? 1 : -1;
                slip.kick(side * 1.65);
            });
            el.addEventListener('mouseleave', () => { slip.hoverLift = 0; });
        };
        wireSlip(slipUpgrades);
        wireSlip(slipPrestige);
    }

    function updateAndDraw(dt, nowSec, opts = {}) {
        const nowMs = nowSec * 1000;
        martiniSim.update(dt);
        fluteSim.update(dt);
        slipUpgrades.update(dt, nowSec);
        slipPrestige.update(dt, nowSec);

        const mz = document.getElementById('martiniDropZone');
        if (mz) {
            mz.style.transform = `translate(${martiniSim.offsetX.toFixed(1)}px, ${martiniSim.offsetY.toFixed(1)}px) rotate(${(martiniSim.glassTilt * 57.3).toFixed(1)}deg)`;
        }
        const fz = document.getElementById('fluteZone');
        if (fz) {
            fz.style.transform = `translate(${fluteSim.offsetX.toFixed(1)}px, ${fluteSim.offsetY.toFixed(1)}px) rotate(${(fluteSim.glassTilt * 57.3).toFixed(1)}deg)`;
        }

        if (!fxCanvas || !fxCtx) return;
        fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        const gameVisible = document.getElementById('gameLayer')?.style.display !== 'none';
        if (!gameVisible) return;

        // Floating warm golden casino dust motes drifting across the lounge!
        fxCtx.save();
        for (const dm of dustMotes) {
            dm.ny -= dm.spd * dt;
            if (dm.ny < -0.02) { dm.ny = 1.02; dm.nx = Math.random(); }
            const dx = dm.nx * window.innerWidth + Math.sin(nowSec * 0.8 + dm.p) * 16;
            const dy = dm.ny * window.innerHeight;
            fxCtx.fillStyle = `rgba(255, 224, 150, ${0.14 + Math.sin(nowSec * 2 + dm.p) * 0.08})`;
            fxCtx.beginPath();
            fxCtx.arc(dx, dy, dm.r, 0, Math.PI * 2);
            fxCtx.fill();
        }
        fxCtx.restore();

        // Overhead Ceiling-to-Glass Wide Pneumatic Tubes!
        const mr = mz?.getBoundingClientRect();
        const fr = fz?.getBoundingClientRect();

        martiniRope.active = !!opts.martiniPipeOn;
        fluteRope.active = !!opts.flutePipeOn;

        if (mr && mr.width > 0) {
            const topX = mr.left + mr.width * 0.5 - 20 - martiniSim.offsetX * 0.92;
            martiniRope.setAnchors(topX, 0, mr.left + mr.width * 0.5, mr.top + 20);
            martiniRope.update(dt, nowSec);
            martiniRope.draw(fxCtx, nowSec, nowMs);
        }

        if (fr && fr.width > 0) {
            const topX = fr.left + fr.width * 0.5 + 18 - fluteSim.offsetX * 0.92;
            fluteRope.setAnchors(topX, 0, fr.left + fr.width * 0.5, fr.top + 14);
            fluteRope.update(dt, nowSec);
            fluteRope.draw(fxCtx, nowSec, nowMs);

            // Sparkling golden champagne pour stream when Flute valve is ON!
            if (opts.flutePipeOn) {
                const px = fr.left + fr.width * 0.5;
                const pyTop = fr.top + 14;
                const pyBot = fr.top + 38;
                fxCtx.save();
                fxCtx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
                fxCtx.lineWidth = 3;
                fxCtx.shadowBlur = 10;
                fxCtx.shadowColor = '#fde047';
                fxCtx.beginPath();
                fxCtx.moveTo(px, pyTop);
                fxCtx.lineTo(px + Math.sin(nowSec * 16) * 1.4, pyBot);
                fxCtx.stroke();
                fxCtx.restore();
            }
        }

        // Draw Streaming Casino Poker Chips rising from Crabs -> CREDITS!
        streamingChips = streamingChips.filter(c => {
            c.t += dt;
            if (c.t < 0) return true;
            const rawU = Math.min(1, c.t / c.dur);
            // Smooth ease-in-out curve so chips accelerate cleanly into the CREDITS strip
            const u = rawU < 0.5 ? 2 * rawU * rawU : 1 - Math.pow(-2 * rawU + 2, 2) / 2;
            const inv = 1 - u;
            const x = inv * inv * c.sx + 2 * inv * u * c.ctrlX + u * u * c.tx;
            const y = inv * inv * c.sy + 2 * inv * u * c.ctrlY + u * u * c.ty;
            c.spin += dt * c.spinSpd;

            const scaleFade = rawU > 0.85 ? 1 - (rawU - 0.85) * 2.4 : 1;
            drawCasinoChip(fxCtx, x, y, c.r * Math.max(0.55, scaleFade), c.color, c.spin, Math.min(1, rawU * 6));

            if (rawU >= 1) {
                pulseCreditsHit(c.tx, c.ty, '#fbe296');
                if (typeof c.onArrive === 'function') c.onArrive();
                return false;
            }
            return true;
        });

        // Casino Confetti Ribbons!
        confetti = confetti.filter(cf => {
            cf.life += dt;
            cf.x += cf.vx * dt;
            cf.y += cf.vy * dt;
            cf.vx *= Math.pow(0.28, dt);
            cf.vy += 320 * dt;
            cf.rot += cf.rotSpd * dt;
            fxCtx.save();
            fxCtx.translate(cf.x, cf.y);
            fxCtx.rotate(cf.rot);
            fxCtx.globalAlpha = Math.max(0, 1 - cf.life / cf.maxLife);
            fxCtx.fillStyle = cf.color;
            fxCtx.fillRect(-cf.w * 0.5, -cf.h * 0.5, cf.w, cf.h);
            fxCtx.restore();
            return cf.life < cf.maxLife;
        });

        // Credit-hit golden sparkles
        impactSparks = impactSparks.filter(sp => {
            sp.life += dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            fxCtx.save();
            fxCtx.globalAlpha = Math.max(0, 1 - sp.life / sp.maxLife);
            fxCtx.fillStyle = sp.color;
            fxCtx.beginPath();
            fxCtx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
            fxCtx.fill();
            fxCtx.restore();
            return sp.life < sp.maxLife;
        });
    }

    return {
        init,
        updateAndDraw,
        martiniSim,
        fluteSim,
        martiniRope,
        fluteRope,
        launchCrabChipToCredits,
        launchPokerChips,
        launchConfetti,
        drawCasinoChip,
        triggerMartiniPulse(color, trait, element) {
            martiniRope.spawnPulse(color || '#38bdf8', 1, trait, element);
            setTimeout(() => martiniSim.splash(1.2, color), 420);
        },
        triggerFlutePulse() {
            fluteRope.spawnPulse('#fde047', -1);
            fluteSim.splash(0.85, '#fef08a');
        },
        joltRopes() {
            martiniRope.impulse((Math.random() - 0.5) * 22, 12, 0.55);
            fluteRope.impulse((Math.random() - 0.5) * 22, 12, 0.55);
            slipUpgrades.kick((Math.random() < 0.5 ? -1 : 1) * 2.4);
            slipPrestige.kick((Math.random() < 0.5 ? -1 : 1) * 2.4);
        }
    };
})();
