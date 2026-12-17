/* ============================================================
   CRABPHONY 5.5 — ILLUSTRATED MULTI-PART CRAB ART, LIVING REEF
   TANK ECOSYSTEM & SLOSHING CRYSTAL DRINK GLASS RENDERERS
   ============================================================ */

function shadedColor(hex, amount) {
    if (!hex || !hex.startsWith('#')) {
        if (hex && hex.startsWith('hsl')) {
            const m = hex.match(/hsl\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\)/);
            if (m) return `hsl(${m[1]}, ${m[2]}%, ${Math.max(4, Math.min(96, parseFloat(m[3]) + amount * 0.45))}%)`;
        }
        return '#888888';
    }
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return '#888888';
    r = Math.max(0, Math.min(255, Math.round(r + amount)));
    g = Math.max(0, Math.min(255, Math.round(g + amount)));
    b = Math.max(0, Math.min(255, Math.round(b + amount)));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function drawCrabOnCanvas(ctx, cx, cy, size, color, isFed, facingLeft, rainbowHue, wobble, opts = {}) {
    const s = size;
    const tSec = (opts.time || 0) * 0.001;
    let resolvedColor = color || '#ef4444';
    const isCosmic = resolvedColor === 'cosmic';
    const isRainbow = resolvedColor === 'rainbow';

    if (isCosmic) {
        resolvedColor = `hsl(${Math.round((tSec * 42 + 268) % 360)}, 82%, 52%)`;
    } else if (isRainbow) {
        resolvedColor = rainbowHue !== undefined
            ? `hsl(${Math.round(rainbowHue / 6) * 6}, 94%, 56%)`
            : `hsl(${Math.round((tSec * 95) % 360)}, 94%, 56%)`;
    }
    const baseCol = (rainbowHue !== undefined && !isCosmic)
        ? `hsl(${Math.round(rainbowHue / 6) * 6}, 94%, 56%)`
        : resolvedColor;

    const dark = shadedColor(baseCol, -68);
    const midDark = shadedColor(baseCol, -34);
    const light = shadedColor(baseCol, 56);
    const cream = shadedColor(baseCol, 105);
    const w = wobble || 0;

    ctx.save();
    ctx.translate(cx, cy);
    if (opts.hopOffset) ctx.translate(0, opts.hopOffset);
    if (opts.tilt) ctx.rotate(opts.tilt);
    if (opts.squashX || opts.squashY) ctx.scale(opts.squashX || 1, opts.squashY || 1);
    if (facingLeft) ctx.scale(-1, 1);

    // 1. Elemental Aura (back layer)
    if (opts.element && opts.element !== 'plain') {
        ctx.save();
        if (opts.element === 'spark') {
            ctx.strokeStyle = '#38bdf8';
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#38bdf8';
            ctx.lineWidth = Math.max(1.3, s * 0.075);
            for (let i = 0; i < 3; i++) {
                const a = tSec * 6.5 + i * (Math.PI * 2 / 3);
                const x1 = Math.cos(a) * s * 0.72, y1 = Math.sin(a) * s * 0.48;
                const xm = Math.cos(a + 0.18) * s * 0.96, ym = Math.sin(a + 0.18) * s * 0.56;
                const x2 = Math.cos(a + 0.42) * s * 1.12, y2 = Math.sin(a + 0.42) * s * 0.68;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(xm, ym);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
        } else if (opts.element === 'ember') {
            const aura = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s * 1.15);
            aura.addColorStop(0, 'rgba(251, 146, 60, 0.32)');
            aura.addColorStop(1, 'rgba(251, 86, 7, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(0, 0, s * 1.15, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 5; i++) {
                const a = tSec * 3.2 + i * 1.25;
                const ey = -((tSec * 28 + i * 9) % (s * 1.05));
                ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
                ctx.beginPath();
                ctx.arc(Math.sin(a) * s * 0.62, ey, Math.max(1.5, s * 0.1), 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (opts.element === 'abyssal') {
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#a855f7';
            ctx.lineWidth = Math.max(1.4, s * 0.07);
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.ellipse(0, 0, s * 1.14, s * 0.64, Math.sin(tSec * 1.8) * 0.3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        } else if (opts.element === 'prismatic') {
            const hue = (tSec * 150) % 360;
            ctx.strokeStyle = `hsla(${hue}, 100%, 68%, 0.9)`;
            ctx.shadowBlur = 12;
            ctx.shadowColor = `hsl(${hue}, 100%, 68%)`;
            ctx.lineWidth = Math.max(1.8, s * 0.085);
            ctx.beginPath();
            ctx.ellipse(0, 0, s * 1.12, s * 0.66, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Bioluminescent trailing tendrils
    if (opts.trait === 'biolum') {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 245, 212, 0.62)';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#00f5d4';
        ctx.lineWidth = Math.max(1.2, s * 0.06);
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(i * s * 0.24, s * 0.26);
            ctx.quadraticCurveTo(
                i * s * 0.35 + Math.sin(tSec * 5 + i) * s * 0.18,
                s * 0.58,
                i * s * 0.22 - Math.sin(tSec * 5 + i) * s * 0.16,
                s * 0.86
            );
            ctx.stroke();
        }
        ctx.restore();
    }

    // 2. Ground / ambient shadow
    ctx.save();
    ctx.globalAlpha = opts.grabbed ? 0.14 : 0.28;
    ctx.fillStyle = '#03111c';
    ctx.beginPath();
    ctx.ellipse(0, opts.grabbed ? s * 1.05 : s * 0.56, s * 0.86, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Eight 2-Segment Articulated Scuttling Legs (merus + dactylus)
    const legSpd = opts.grabbed ? 14 : 4.2;
    const legAmp = opts.grabbed ? 0.18 : 0.095;
    const legDefs = [
        // [hipX, hipY, kneeX, kneeY, tipX, tipY]
        [0.46, -0.06, 0.84, -0.22, 1.02, 0.06],
        [0.52,  0.08, 0.94,  0.00, 1.06, 0.30],
        [0.48,  0.20, 0.88,  0.18, 0.94, 0.46],
        [0.36,  0.28, 0.72,  0.32, 0.72, 0.54]
    ];
    for (let i = 0; i < legDefs.length; i++) {
        const [hx, hy, kx, ky, tx, ty] = legDefs[i];
        const phase = w * legSpd + i * 1.55;
        const swing = Math.sin(phase) * s * legAmp;
        const lift = Math.max(0, Math.cos(phase)) * s * (legAmp * 0.55);

        for (const side of [-1, 1]) {
            const p0x = side * hx * s, p0y = hy * s;
            const p1x = side * (kx * s + swing * 0.45), p1y = ky * s - lift;
            const p2x = side * (tx * s + swing * 0.75), p2y = ty * s - lift * 0.7;

            // Dark outline stroke
            ctx.strokeStyle = dark;
            ctx.lineWidth = Math.max(2.4, s * 0.13);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(p0x, p0y);
            ctx.lineTo(p1x, p1y);
            ctx.lineTo(p2x, p2y);
            ctx.stroke();

            // Inner colored leg highlight
            ctx.strokeStyle = midDark;
            ctx.lineWidth = Math.max(1.2, s * 0.065);
            ctx.beginPath();
            ctx.moveTo(p0x, p0y);
            ctx.lineTo(p1x, p1y);
            ctx.lineTo(p2x, p2y);
            ctx.stroke();

            // Knee joint dot
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.arc(p1x, p1y, Math.max(1, s * 0.045), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 4. Sculpted Multi-Layer Carapace
    ctx.save();
    const shellGrad = ctx.createRadialGradient(-s * 0.18, -s * 0.2, s * 0.06, 0, s * 0.08, s * 0.72);
    shellGrad.addColorStop(0, cream);
    shellGrad.addColorStop(0.24, light);
    shellGrad.addColorStop(0.68, baseCol);
    shellGrad.addColorStop(1, dark);

    ctx.fillStyle = shellGrad;
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(1.4, s * 0.06);

    ctx.beginPath();
    ctx.moveTo(-s * 0.34, -s * 0.28);
    ctx.bezierCurveTo(-s * 0.7, -s * 0.24, -s * 0.74, s * 0.1, -s * 0.56, s * 0.28);
    ctx.bezierCurveTo(-s * 0.38, s * 0.44, s * 0.38, s * 0.44, s * 0.56, s * 0.28);
    ctx.bezierCurveTo(s * 0.74, s * 0.1, s * 0.7, -s * 0.24, s * 0.34, -s * 0.28);
    ctx.quadraticCurveTo(0, -s * 0.39, -s * 0.34, -s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm underbelly rim bounce-light
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.32)';
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.beginPath();
    ctx.arc(0, s * 0.24, s * 0.54, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Subtle anatomical carapace ridge (classic crab heart-ridge)
    ctx.strokeStyle = 'rgba(20, 5, 10, 0.18)';
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.04);
    ctx.quadraticCurveTo(0, s * 0.12, s * 0.22, -s * 0.04);
    ctx.stroke();

    // Cosmic starry nebula shimmer inside shell!
    if (isCosmic) {
        for (let i = 0; i < 6; i++) {
            const sx = Math.sin(i * 2.3 + tSec) * s * 0.34;
            const sy = Math.cos(i * 1.7 + tSec * 0.8) * s * 0.18;
            ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#e879f9';
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(1, s * 0.055), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Specular pearl shell gloss
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.18, -s * 0.14, s * 0.24, s * 0.095, -0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(s * 0.18, -s * 0.16, s * 0.08, s * 0.045, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rosy cheeks + cute smile
    ctx.fillStyle = 'rgba(255, 115, 148, 0.36)';
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * s * 0.3, s * 0.02, s * 0.09, s * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(1.1, s * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, s * 0.05, s * 0.12, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Spiny Trait — ivory/gold dorsal spikes
    if (opts.trait === 'spiny') {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = dark;
        ctx.lineWidth = Math.max(1, s * 0.045);
        for (const [ang, dist] of [[-2.5, 0.62], [-2.05, 0.66], [-1.1, 0.66], [-0.65, 0.62]]) {
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang - 0.15) * s * 0.48, Math.sin(ang - 0.15) * s * 0.32);
            ctx.lineTo(Math.cos(ang) * s * (dist + 0.24), Math.sin(ang) * s * (dist * 0.8));
            ctx.lineTo(Math.cos(ang + 0.15) * s * 0.48, Math.sin(ang + 0.15) * s * 0.32);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
    }

    // Bioluminescent spots
    if (opts.trait === 'biolum') {
        ctx.save();
        ctx.fillStyle = '#00f5d4';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f5d4';
        for (const [sx, sy] of [[-0.22, 0.06], [0.22, 0.06], [0, 0.18]]) {
            ctx.beginPath();
            ctx.arc(s * sx, s * sy, s * 0.06, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    ctx.restore();

    // 5. Heavy Expressive Chelipeds (Articulated Pincers)
    const snap = Math.max(0, Math.sin(tSec * 4.6 + w)) * 0.34 + (opts.happy ? 0.26 : 0);
    for (const side of [-1, 1]) {
        const isTwinBig = opts.trait === 'twin' && side === -1;
        const cs = isTwinBig ? s * 1.38 : s * 1.05;
        const armWave = (opts.happy || isFed) ? Math.sin(tSec * 9 + side) * 0.18 - 0.28 : Math.sin(tSec * 2.2 + w + side) * 0.08;
        const cxPos = side * s * 0.68;
        const cyPos = (side === -1 && isFed) ? -s * 0.26 : -s * 0.04;

        ctx.save();
        ctx.translate(cxPos, cyPos);
        ctx.rotate(side * armWave);

        // Forearm joint
        ctx.strokeStyle = dark;
        ctx.lineWidth = Math.max(2.6, cs * 0.15);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-side * s * 0.26, s * 0.06);
        ctx.quadraticCurveTo(-side * s * 0.1, -s * 0.04, 0, 0);
        ctx.stroke();
        ctx.strokeStyle = baseCol;
        ctx.lineWidth = Math.max(1.4, cs * 0.08);
        ctx.stroke();

        // Upper movable finger + lower palm claw
        for (const half of [-1, 1]) {
            ctx.save();
            ctx.rotate(half * side * snap * 0.65);
            const clawGrad = ctx.createRadialGradient(side * cs * 0.12, half * cs * 0.05, cs * 0.02, side * cs * 0.14, half * cs * 0.06, cs * 0.24);
            clawGrad.addColorStop(0, isTwinBig ? '#fef08a' : light);
            clawGrad.addColorStop(0.6, isTwinBig ? '#eab308' : baseCol);
            clawGrad.addColorStop(1, dark);
            ctx.fillStyle = clawGrad;
            ctx.strokeStyle = dark;
            ctx.lineWidth = Math.max(1.2, cs * 0.05);
            ctx.beginPath();
            ctx.ellipse(side * cs * 0.16, half * cs * 0.07, cs * 0.22, cs * 0.105, half * side * 0.26, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Specular glint on pincer
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.beginPath();
            ctx.ellipse(side * cs * 0.14, half * cs * 0.04, cs * 0.08, cs * 0.032, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Golden Pearl when Fed!
        if (side === -1 && isFed) {
            ctx.save();
            ctx.fillStyle = '#fef08a';
            ctx.shadowBlur = 12;
            ctx.shadowColor = '#f5cb5c';
            ctx.beginPath();
            ctx.arc(side * cs * 0.28, 0, cs * 0.13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(side * cs * 0.25, -cs * 0.04, cs * 0.04, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    // 6. Expressive Stalked Eyes (blinking & cursor-tracking!)
    const blinking = Math.sin(tSec * 2.1 + w) > 0.965;
    const glanceX = opts.lookDx !== undefined
        ? Math.max(-1, Math.min(1, opts.lookDx)) * s * 0.042
        : Math.sin(tSec * 1.4 + w) * s * 0.025;
    const glanceY = opts.lookDy !== undefined
        ? Math.max(-1, Math.min(1, opts.lookDy)) * s * 0.032
        : -s * 0.008;
    for (const side of [-1, 1]) {
        const ex = side * s * 0.26;
        const ey = -s * 0.36;

        // Eye stalk
        ctx.strokeStyle = dark;
        ctx.lineWidth = Math.max(2.2, s * 0.095);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * s * 0.16, -s * 0.24);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = baseCol;
        ctx.lineWidth = Math.max(1.1, s * 0.05);
        ctx.stroke();

        if (blinking) {
            ctx.strokeStyle = '#09151c';
            ctx.lineWidth = Math.max(1.6, s * 0.07);
            ctx.beginPath();
            ctx.arc(ex, ey + s * 0.02, s * 0.085, Math.PI + 0.3, -0.3);
            ctx.stroke();
        } else {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = dark;
            ctx.lineWidth = Math.max(1.2, s * 0.05);
            ctx.beginPath();
            ctx.arc(ex, ey, s * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Pupil
            ctx.fillStyle = '#0a1219';
            ctx.beginPath();
            ctx.arc(ex + glanceX + side * s * 0.01, ey + glanceY, s * 0.064, 0, Math.PI * 2);
            ctx.fill();

            // Dual catchlights
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex - s * 0.025, ey - s * 0.042, s * 0.03, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + s * 0.032, ey + s * 0.028, s * 0.015, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 7. Velvet Royal Crown / Happy Hour Shades
    if (opts.isCrown || opts.trait === 'crowned') {
        ctx.save();
        ctx.translate(0, -s * 0.38);
        const cg = ctx.createLinearGradient(0, -s * 0.28, 0, 0);
        cg.addColorStop(0, '#fef08a');
        cg.addColorStop(0.55, '#f5cb5c');
        cg.addColorStop(1, '#b45309');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#5c3306';
        ctx.lineWidth = Math.max(1.2, s * 0.05);
        ctx.beginPath();
        ctx.moveTo(-s * 0.24, 0);
        ctx.lineTo(-s * 0.29, -s * 0.24);
        ctx.lineTo(-s * 0.09, -s * 0.11);
        ctx.lineTo(0, -s * 0.31);
        ctx.lineTo(s * 0.09, -s * 0.11);
        ctx.lineTo(s * 0.29, -s * 0.24);
        ctx.lineTo(s * 0.24, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Center crimson ruby jewel
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -s * 0.09, s * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else if (opts.happyHour) {
        ctx.save();
        ctx.fillStyle = '#0c1921';
        ctx.strokeStyle = '#f5cb5c';
        ctx.lineWidth = 1.4;
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.roundRect(side * s * 0.26 - s * 0.13, -s * 0.44, s * 0.26, s * 0.14, 3);
            ctx.fill();
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-s * 0.13, -s * 0.37);
        ctx.lineTo(s * 0.13, -s * 0.37);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
}

// ============================================================
//  LIVING AQUARIUM ECOSYSTEM & SLOSHING DRINK RENDERER
// ============================================================
const TankRenderer = (() => {
    const bubbles = [];
    for (let i = 0; i < 34; i++) {
        bubbles.push({
            nx: Math.random(),
            ny: Math.random(),
            r: 1.4 + Math.random() * 3.8,
            spd: 0.045 + Math.random() * 0.085,
            p: Math.random() * 6.28
        });
    }

    // Crawling spiral sea snails along the seabed
    const snails = [
        { nx: 0.12, dir: 1, spd: 0.006, col: '#b45309' },
        { nx: 0.27, dir: -1, spd: 0.005, col: '#92400e' },
        { nx: 0.43, dir: 1, spd: 0.007, col: '#a16207' },
        { nx: 0.58, dir: -1, spd: 0.0055, col: '#b45309' },
        { nx: 0.72, dir: 1, spd: 0.0065, col: '#854d0e' }
    ];

    // Deep background parallax school of tiny reef minnows!
    const bgFish = [];
    for (let i = 0; i < 7; i++) {
        bgFish.push({
            nx: Math.random(),
            ny: 0.22 + Math.random() * 0.42,
            spd: 0.032 + Math.random() * 0.018,
            size: 4 + Math.random() * 2.5,
            phase: Math.random() * 6.28
        });
    }

    // Drifting sunlit plankton motes
    const motes = [];
    for (let i = 0; i < 22; i++) {
        motes.push({ nx: Math.random(), ny: 0.1 + Math.random() * 0.78, r: 0.9 + Math.random() * 1.6, p: Math.random() * 6.28 });
    }

    // Interactive cursor wake ripples & bubbles
    let wakeRipples = [];
    function addCursorWake(x, y) {
        if (wakeRipples.length < 18) {
            wakeRipples.push({ x, y, r: 4, maxR: 26, age: 0, maxAge: 0.55 });
        }
    }

    // Interactive water surface ripples (from chute crab drops & bait splashes)
    let surfaceRipples = [];

    function addWaterSplash(nx, amp = 1) {
        surfaceRipples.push({ nx, age: 0, maxAge: 1.15, amp });
    }

    function drawTankBackdrop(ctx, w, h, dt, nowSec, state) {
        // 1. Deep Luminous Reef Gradient
        const g = ctx.createLinearGradient(0, 0, 0, h);
        if (state.happyHour) {
            g.addColorStop(0, '#1e6087');
            g.addColorStop(0.55, '#133d59');
            g.addColorStop(1, '#091f30');
        } else if (state.sharkActive) {
            g.addColorStop(0, '#4a1529');
            g.addColorStop(0.6, '#260b18');
            g.addColorStop(1, '#12060d');
        } else {
            g.addColorStop(0, '#1f6f9e');
            g.addColorStop(0.42, '#134d73');
            g.addColorStop(0.82, '#0b324e');
            g.addColorStop(1, '#072033');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // 2. Animated Water Surface Meniscus & Caustic Shimmer at Top
        ctx.save();
        const topY = 12;
        const surfGrad = ctx.createLinearGradient(0, 0, 0, 24);
        surfGrad.addColorStop(0, 'rgba(186, 238, 255, 0.36)');
        surfGrad.addColorStop(1, 'rgba(31, 111, 158, 0)');
        ctx.fillStyle = surfGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, topY);
        for (let x = w; x >= 0; x -= 16) {
            let dy = Math.sin(x * 0.035 + nowSec * 2.4) * 2.5 + Math.cos(x * 0.07 - nowSec * 1.6) * 1.2;
            for (const rp of surfaceRipples) {
                const dist = Math.abs(x / w - rp.nx);
                const wave = Math.sin((dist * 24 - rp.age * 14)) * Math.exp(-dist * 10) * (1 - rp.age / rp.maxAge) * 7 * rp.amp;
                dy += wave;
            }
            ctx.lineTo(x, topY + dy);
        }
        ctx.closePath();
        ctx.fill();

        // Bright specular water line
        ctx.strokeStyle = 'rgba(224, 249, 255, 0.48)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
            let dy = Math.sin(x * 0.035 + nowSec * 2.4) * 2.5 + Math.cos(x * 0.07 - nowSec * 1.6) * 1.2;
            for (const rp of surfaceRipples) {
                const dist = Math.abs(x / w - rp.nx);
                dy += Math.sin((dist * 24 - rp.age * 14)) * Math.exp(-dist * 10) * (1 - rp.age / rp.maxAge) * 7 * rp.amp;
            }
            if (x === 0) ctx.moveTo(x, topY + dy);
            else ctx.lineTo(x, topY + dy);
        }
        ctx.stroke();
        ctx.restore();

        surfaceRipples = surfaceRipples.filter(rp => { rp.age += dt; return rp.age < rp.maxAge; });

        // 3. Volumetric Underwater Sunbeams
        ctx.save();
        for (let i = 0; i < 4; i++) {
            const bx = w * (0.14 + i * 0.24) + Math.sin(nowSec * 0.55 + i * 1.3) * 22;
            const bg = ctx.createLinearGradient(bx, 0, bx + 50, h * 0.88);
            bg.addColorStop(0, 'rgba(195, 245, 255, 0.14)');
            bg.addColorStop(0.6, 'rgba(130, 220, 255, 0.04)');
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.moveTo(bx - 16, 0);
            ctx.lineTo(bx + 26, 0);
            ctx.lineTo(bx + 92, h * 0.9);
            ctx.lineTo(bx + 6, h * 0.9);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // 4. Distant Silhouetted Coral Reef Rocks + Sunken Brass Anchor + Deep Parallax Minnow School
        ctx.save();
        ctx.fillStyle = 'rgba(7, 34, 54, 0.58)';
        ctx.beginPath();
        ctx.moveTo(0, h - 20);
        ctx.quadraticCurveTo(w * 0.15, h - 82, w * 0.34, h - 32);
        ctx.quadraticCurveTo(w * 0.55, h - 94, w * 0.78, h - 38);
        ctx.quadraticCurveTo(w * 0.92, h - 72, w, h - 28);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Sunken Antique Brass Anchor Silhouette (center-right mid-ground)
        ctx.save();
        ctx.translate(w * 0.68, h - 46);
        ctx.rotate(-0.28);
        ctx.strokeStyle = 'rgba(180, 145, 78, 0.26)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -24, 5, 0, Math.PI * 2);
        ctx.moveTo(0, -19); ctx.lineTo(0, 16);
        ctx.moveTo(-12, -10); ctx.lineTo(12, -10);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 4, 17, 0.25 * Math.PI, 0.75 * Math.PI);
        ctx.stroke();
        ctx.restore();

        // Deep Background Parallax School of Tiny Neon Minnows
        for (const f of bgFish) {
            f.nx += f.spd * dt;
            if (f.nx > 1.08) { f.nx = -0.08; f.ny = 0.2 + Math.random() * 0.45; }
            const fx = f.nx * w;
            const fy = f.ny * h + Math.sin(nowSec * 3.2 + f.phase) * 5;
            ctx.fillStyle = 'rgba(125, 225, 255, 0.22)';
            ctx.beginPath();
            ctx.ellipse(fx, fy, f.size * 1.4, f.size * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(fx - f.size * 1.2, fy);
            ctx.lineTo(fx - f.size * 2.1, fy - f.size * 0.6);
            ctx.lineTo(fx - f.size * 2.1, fy + f.size * 0.6);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // 4b. Soft Glowing Swaying Sea Anemones on Left & Right Reef Ledges
        ctx.save();
        for (const [axRatio, hue, count] of [[0.09, 335, 7], [0.92, 176, 7]]) {
            const ax = w * axRatio, ay = h - 24;
            for (let t = 0; t < count; t++) {
                const spread = (t - (count - 1) * 0.5) * 4.5;
                const sway = Math.sin(nowSec * 2.6 + t * 0.8 + axRatio * 10) * 6;
                const tipX = ax + spread * 1.6 + sway;
                const tipY = ay - 22 - Math.abs(Math.cos(t)) * 10;
                ctx.strokeStyle = `hsla(${hue}, 88%, 62%, 0.68)`;
                ctx.lineWidth = 3.2;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(ax + spread * 0.5, ay);
                ctx.quadraticCurveTo(ax + spread + sway * 0.5, ay - 12, tipX, tipY);
                ctx.stroke();
                ctx.fillStyle = `hsla(${hue}, 100%, 82%, 0.92)`;
                ctx.beginPath();
                ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();

        // 5. Lush Multi-Frond Swaying Sea Kelp
        const kelpTotal = 6 + (state.kelpLevel || 0) * 2;
        ctx.save();
        for (let i = 0; i < kelpTotal; i++) {
            const kx = ((i + 0.45) / kelpTotal) * w + Math.sin(i * 4.1) * 14;
            const kh = 62 + (i % 3) * 32;
            const sw = Math.sin(nowSec * 1.9 + i * 1.1) * 14;
            const colMain = i % 2 === 0 ? '#1b8a52' : '#126b40';
            const colLeaf = i % 2 === 0 ? '#22a663' : '#198750';

            // Main curved stem
            ctx.strokeStyle = colMain;
            ctx.lineWidth = 4.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(kx, h - 18);
            ctx.quadraticCurveTo(kx + sw, h - kh * 0.55, kx - sw * 0.65, h - kh);
            ctx.stroke();

            // Individual swaying kelp fronds along the stem
            for (let f = 1; f <= 4; f++) {
                const t = f / 5;
                const fx = (1 - t) * (1 - t) * kx + 2 * (1 - t) * t * (kx + sw) + t * t * (kx - sw * 0.65);
                const fy = (1 - t) * (1 - t) * (h - 18) + 2 * (1 - t) * t * (h - kh * 0.55) + t * t * (h - kh);
                const side = f % 2 === 0 ? 1 : -1;
                const leafAng = side * 0.55 + Math.sin(nowSec * 2.4 + i + f) * 0.22;
                ctx.save();
                ctx.translate(fx, fy);
                ctx.rotate(leafAng);
                ctx.fillStyle = colLeaf;
                ctx.beginPath();
                ctx.ellipse(side * 9, 0, 10, 3.6, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.restore();

        // 6. Sculpted Golden Sand Seabed + Pebbles + Brass Drain Grate
        const sg = ctx.createLinearGradient(0, h - 32, 0, h);
        sg.addColorStop(0, '#e3b56e');
        sg.addColorStop(0.45, '#c89246');
        sg.addColorStop(1, '#8c5e27');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(0, h - 24);
        for (let x = 0; x <= w; x += 28) {
            ctx.lineTo(x, h - 24 + Math.sin(x * 0.035) * 4 + Math.cos(x * 0.08) * 1.5);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Sand highlight ridge + shimmering underwater caustics
        ctx.strokeStyle = 'rgba(255, 236, 185, 0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 28) {
            const sy = h - 24 + Math.sin(x * 0.035) * 4 + Math.cos(x * 0.08) * 1.5;
            if (x === 0) ctx.moveTo(x, sy);
            else ctx.lineTo(x, sy);
        }
        ctx.stroke();

        // Shimmering dancing caustic patches on sand
        ctx.save();
        for (let i = 0; i < 6; i++) {
            const cx = ((i + 0.5) / 6) * w + Math.sin(nowSec * 1.7 + i * 1.8) * 18;
            const cy = h - 12 + Math.cos(nowSec * 2.1 + i) * 2;
            ctx.fillStyle = `rgba(255, 248, 210, ${0.14 + Math.sin(nowSec * 3 + i) * 0.06})`;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 22 + Math.sin(nowSec * 2.5 + i) * 6, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Interactive Giant Pearl Clam on the Sand! (Click when glowing gold for Bonus Pearl + Chips!)
        const clamX = w * 0.2, clamY = h - 22;
        const clamOpen = state.clamOpen || 0; // 0 = closed, 1 = wide open with golden pearl!
        ctx.save();
        ctx.translate(clamX, clamY);
        if (clamOpen > 0.35) {
            const glow = ctx.createRadialGradient(0, -10, 2, 0, -10, 34);
            glow.addColorStop(0, `rgba(254, 240, 138, ${0.72 * clamOpen})`);
            glow.addColorStop(0.5, `rgba(245, 203, 92, ${0.28 * clamOpen})`);
            glow.addColorStop(1, 'rgba(245, 203, 92, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, -10, 34, 0, Math.PI * 2);
            ctx.fill();
        }
        // Bottom shell valve
        ctx.fillStyle = '#6d4c7d';
        ctx.strokeStyle = '#2e1a38';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 2, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing Golden Oyster Pearl inside!
        if (clamOpen > 0.15) {
            const pr = 6.5 * Math.min(1, clamOpen * 1.2);
            const pg = ctx.createRadialGradient(-2, -6, 1, 0, -4, pr);
            pg.addColorStop(0, '#ffffff');
            pg.addColorStop(0.45, '#fef08a');
            pg.addColorStop(1, '#d97706');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(0, -4 - clamOpen * 2, pr, 0, Math.PI * 2);
            ctx.fill();
        }

        // Upper hinged scalloped shell lid
        ctx.save();
        ctx.translate(-14, 0);
        ctx.rotate(-0.14 - clamOpen * 0.68);
        ctx.fillStyle = '#8b63a0';
        ctx.strokeStyle = '#2e1a38';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(14, -4, 19, 8.5, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Scallop ridge lines
        ctx.strokeStyle = 'rgba(255, 235, 255, 0.25)';
        ctx.lineWidth = 1;
        for (let r = 6; r <= 22; r += 4) {
            ctx.beginPath();
            ctx.moveTo(14, -4);
            ctx.lineTo(r, -11);
            ctx.stroke();
        }
        ctx.restore();
        ctx.restore();

        // Brass Tank Drain Grate (bottom-right)
        const gx = w * 0.84, gy = h - 11;
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(gx, gy, 18, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        for (let s = -10; s <= 10; s += 5) {
            ctx.beginPath();
            ctx.moveTo(gx + s, gy - 4);
            ctx.lineTo(gx + s, gy + 4);
            ctx.stroke();
        }
        ctx.restore();

        // Crawling Tiny Sea Snails on the Sand!
        for (const sn of snails) {
            sn.nx += sn.dir * sn.spd * dt;
            if (sn.nx > 0.76) sn.dir = -1;
            if (sn.nx < 0.08) sn.dir = 1;
            const sx = sn.nx * w;
            const sy = h - 16 + Math.sin(sx * 0.035) * 3;
            ctx.save();
            ctx.translate(sx, sy);
            if (sn.dir < 0) ctx.scale(-1, 1);
            // Foot
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.ellipse(0, 3, 7, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
            // Spiral shell
            ctx.fillStyle = sn.col;
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(-1, -1, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#f5cb5c';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(-1, -1, 2.8, 0, Math.PI * 1.4);
            ctx.stroke();
            ctx.restore();
        }

        // 7. Martini Vacuum Pipe Suction Vortex inside Tank!
        if (state.martiniPipeOn) {
            const px = w * 0.86;
            ctx.save();
            const vac = ctx.createLinearGradient(px, 0, px, h * 0.72);
            vac.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
            vac.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
            vac.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = vac;
            ctx.beginPath();
            ctx.moveTo(px - 12, 16);
            ctx.lineTo(px + 12, 16);
            ctx.lineTo(px + 48, h * 0.72);
            ctx.lineTo(px - 48, h * 0.72);
            ctx.closePath();
            ctx.fill();

            // Swirling suction rings rising toward nozzle
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.6)';
            ctx.lineWidth = 1.5;
            for (let r = 0; r < 4; r++) {
                const prog = 1 - ((nowSec * 1.4 + r * 0.25) % 1);
                const ry = 20 + prog * h * 0.55;
                const rw = 10 + prog * 30;
                ctx.globalAlpha = (1 - prog) * 0.75;
                ctx.beginPath();
                ctx.ellipse(px, ry, rw, 4.5, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;

            // Brass suction intake cuff
            const cg = ctx.createLinearGradient(px - 14, 0, px + 14, 0);
            cg.addColorStop(0, '#475569');
            cg.addColorStop(0.5, '#cbd5e1');
            cg.addColorStop(1, '#334155');
            ctx.fillStyle = cg;
            ctx.fillRect(px - 13, 0, 26, 20);
            ctx.fillStyle = '#d9a441';
            ctx.fillRect(px - 15, 16, 30, 5);
            ctx.restore();
        }

        // 8. Drifting Sunlit Plankton Motes, Cursor Wake Ripples & Oxygen Bubbles
        ctx.save();
        for (const m of motes) {
            const mx = ((m.nx + nowSec * 0.008) % 1) * w;
            const my = m.ny * h + Math.sin(nowSec * 1.2 + m.p) * 6;
            ctx.fillStyle = `rgba(255, 246, 200, ${0.16 + Math.sin(nowSec * 2.4 + m.p) * 0.1})`;
            ctx.beginPath();
            ctx.arc(mx, my, m.r, 0, Math.PI * 2);
            ctx.fill();
        }
        wakeRipples = wakeRipples.filter(rp => {
            rp.age += dt;
            const u = rp.age / rp.maxAge;
            ctx.strokeStyle = `rgba(186, 240, 255, ${(1 - u) * 0.36})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r + u * rp.maxR, 0, Math.PI * 2);
            ctx.stroke();
            return u < 1;
        });
        for (const b of bubbles) {
            b.ny -= b.spd * dt;
            if (b.ny < 0.04) {
                b.ny = 0.94;
                b.nx = Math.random() < 0.22 ? 0.84 + (Math.random() - 0.5) * 0.06 : Math.random();
            }
            const bx = b.nx * w + Math.sin(nowSec * 2.2 + b.p) * 5;
            const by = b.ny * h;
            ctx.strokeStyle = state.happyHour ? 'rgba(254, 240, 138, 0.58)' : 'rgba(220, 250, 255, 0.48)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(bx, by, b.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath();
            ctx.arc(bx - b.r * 0.35, by - b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // ----------------------------------------------------------
    //  SLOSHING CRYSTAL MARTINI GLASS (REAL GRAVITY LIQUID!)
    // ----------------------------------------------------------
    function drawMartiniGlass(canvas, stockedCrabs, nowMs, sim) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const rimY = 20;
        const bowlBotY = 60;
        const leftRim = 12;
        const rightRim = w - 12;

        const slosh = sim ? sim.sloshAngle : 0;
        const waveAmp = sim ? sim.waveAmp : 1.2;
        const wavePh = sim ? sim.wavePhase : nowMs * 0.005;

        // 1. Stem & Weighted Crystal Base
        ctx.save();
        const stemGrad = ctx.createLinearGradient(cx - 4, 0, cx + 4, 0);
        stemGrad.addColorStop(0, '#94a3b8');
        stemGrad.addColorStop(0.5, '#f8fafc');
        stemGrad.addColorStop(1, '#64748b');
        ctx.strokeStyle = stemGrad;
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, bowlBotY - 1);
        ctx.lineTo(cx, h - 10);
        ctx.stroke();

        // Foot oval
        ctx.fillStyle = 'rgba(226, 232, 240, 0.32)';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, h - 9, 22, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 2. Clipped Sloshing Vermouth + Stocked Crabs Inside Cone
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(leftRim + 2, rimY + 1);
        ctx.lineTo(rightRim - 2, rimY + 1);
        ctx.lineTo(cx, bowlBotY - 1);
        ctx.closePath();
        ctx.clip();

        // Liquid level rises slightly as more crabs are stocked!
        const fillLevelY = 30 - Math.min(6, stockedCrabs.length * 1.1);
        const tiltDy = Math.tan(slosh) * (w * 0.45);

        const liqGrad = ctx.createLinearGradient(0, rimY, 0, bowlBotY);
        if (stockedCrabs.length > 0) {
            liqGrad.addColorStop(0, 'rgba(245, 212, 102, 0.78)');
            liqGrad.addColorStop(1, 'rgba(180, 130, 35, 0.85)');
        } else {
            liqGrad.addColorStop(0, 'rgba(190, 225, 175, 0.42)');
            liqGrad.addColorStop(1, 'rgba(115, 160, 120, 0.52)');
        }

        ctx.fillStyle = liqGrad;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) {
            const nx = (x - cx) / (w * 0.45);
            const wave = Math.sin(nx * 4.5 + wavePh) * waveAmp;
            const y = fillLevelY + nx * tiltDy + wave;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Bright sloshing meniscus rim line
        ctx.strokeStyle = 'rgba(255, 252, 225, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
            const nx = (x - cx) / (w * 0.45);
            const y = fillLevelY + nx * tiltDy + Math.sin(nx * 4.5 + wavePh) * waveAmp;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Translucent Ice Cubes bobbing & tilting with liquid gravity!
        for (const [ixOff, iyOff, rotBase] of [[-12, 4, 0.28], [2, 8, -0.35]]) {
            const iceX = cx + ixOff + Math.sin(slosh) * 11;
            const nx = (iceX - cx) / (w * 0.45);
            const iceY = fillLevelY + iyOff + nx * tiltDy + Math.sin(nowMs * 0.0045 + ixOff) * 1.4;
            ctx.save();
            ctx.translate(iceX, iceY);
            ctx.rotate(rotBase + slosh * 0.75);
            ctx.fillStyle = 'rgba(235, 248, 255, 0.28)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(-5, -5, 10, 10, 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Cocktail Skewer & Green Olive (sways gently with liquid!)
        ctx.save();
        ctx.translate(cx + 10, fillLevelY + 6);
        ctx.rotate(0.45 + slosh * 0.35);
        ctx.strokeStyle = '#f5cb5c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(0, 14);
        ctx.stroke();
        ctx.fillStyle = '#65a30d';
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 2, 6, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(3, 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Stocked Crabs floating & sliding with gravity inside the liquid!
        const show = stockedCrabs.slice(0, 6);
        show.forEach((c, idx) => {
            const spread = (idx - (show.length - 1) * 0.5) * 10;
            const slide = Math.sin(slosh) * 14;
            const ox = cx + spread + slide;
            const nx = (ox - cx) / (w * 0.45);
            const oy = fillLevelY + 6 + nx * tiltDy + Math.sin(nowMs * 0.006 + idx * 1.4) * 2;
            drawCrabOnCanvas(ctx, ox, oy, 8.5, c.color, false, false, c.color === 'rainbow' ? (nowMs * 0.1) % 360 : undefined, idx, {
                time: nowMs,
                trait: c.trait,
                element: c.element,
                tilt: slosh * 0.65
            });
        });
        ctx.restore();

        // 3. Splash Droplets Flying Out When Shaken/Dropped!
        if (sim && sim.drops.length > 0) {
            ctx.save();
            for (const d of sim.drops) {
                ctx.globalAlpha = Math.max(0, 1 - d.life / d.maxLife);
                ctx.fillStyle = d.color;
                ctx.beginPath();
                ctx.arc(cx + d.x, rimY + 6 + d.y, d.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 4. Crystal Martini Bowl Outline + Specular Glass Glints
        ctx.save();
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(leftRim, rimY);
        ctx.lineTo(cx, bowlBotY);
        ctx.lineTo(rightRim, rimY);
        ctx.stroke();

        // Rim ellipse
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, rimY, (rightRim - leftRim) * 0.5, 4.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glass sheen streak
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(leftRim + 9, rimY + 5);
        ctx.lineTo(cx - 6, bowlBotY - 8);
        ctx.stroke();
        ctx.restore();
    }

    // ----------------------------------------------------------
    //  SLOSHING CHAMPAGNE FLUTE (CARBONATION + LIQUID GRAVITY!)
    // ----------------------------------------------------------
    function drawFluteGlass(canvas, nowMs, sim, active) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const rimY = 12;
        const bowlBotY = 66;
        const halfW = 14;

        const slosh = sim ? sim.sloshAngle : 0;
        const waveAmp = sim ? sim.waveAmp : 1.0;
        const wavePh = sim ? sim.wavePhase : nowMs * 0.006;

        // Stem & Foot
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, bowlBotY);
        ctx.lineTo(cx, h - 10);
        ctx.stroke();

        ctx.fillStyle = 'rgba(226, 232, 240, 0.3)';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, h - 9, 15, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Clipped Golden Champagne Liquid
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - halfW, rimY);
        ctx.lineTo(cx + halfW, rimY);
        ctx.lineTo(cx + halfW - 2, bowlBotY - 10);
        ctx.quadraticCurveTo(cx, bowlBotY + 3, cx - halfW + 2, bowlBotY - 10);
        ctx.closePath();
        ctx.clip();

        const fillY = 24;
        const tiltDy = Math.tan(slosh) * halfW;
        const cg = ctx.createLinearGradient(0, fillY, 0, bowlBotY);
        cg.addColorStop(0, active ? 'rgba(254, 240, 138, 0.88)' : 'rgba(245, 203, 92, 0.65)');
        cg.addColorStop(1, active ? 'rgba(217, 119, 6, 0.9)' : 'rgba(180, 120, 32, 0.72)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = cx - halfW - 2; x <= cx + halfW + 2; x += 4) {
            const nx = (x - cx) / halfW;
            const y = fillY + nx * tiltDy + Math.sin(nx * 3.5 + wavePh) * waveAmp * 0.8;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Fizzy Foam Head
        ctx.strokeStyle = 'rgba(255, 253, 235, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = cx - halfW; x <= cx + halfW; x += 4) {
            const nx = (x - cx) / halfW;
            const y = fillY + nx * tiltDy + Math.sin(nx * 3.5 + wavePh) * waveAmp * 0.8;
            if (x === cx - halfW) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Rising Champagne Bubbles
        if (sim) {
            ctx.fillStyle = 'rgba(255, 255, 235, 0.82)';
            for (const b of sim.bubbles) {
                const bx = cx + b.u * (halfW * 1.4) + Math.sin(nowMs * 0.005 + b.p) * 1.8 - Math.sin(slosh) * (1 - b.v) * 6;
                const by = fillY + 3 + b.v * (bowlBotY - fillY - 8);
                ctx.beginPath();
                ctx.arc(bx, by, b.r * 0.85, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();

        // Splash droplets
        if (sim && sim.drops.length > 0) {
            ctx.save();
            for (const d of sim.drops) {
                ctx.globalAlpha = Math.max(0, 1 - d.life / d.maxLife);
                ctx.fillStyle = d.color;
                ctx.beginPath();
                ctx.arc(cx + d.x * 0.5, rimY + 6 + d.y, d.r * 0.85, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Flute Crystal Rim & Highlights
        ctx.save();
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - halfW, rimY);
        ctx.lineTo(cx - halfW + 2, bowlBotY - 10);
        ctx.quadraticCurveTo(cx, bowlBotY + 3, cx + halfW - 2, bowlBotY - 10);
        ctx.lineTo(cx + halfW, rimY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, rimY, halfW, 3.2, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - halfW + 4, rimY + 4);
        ctx.lineTo(cx - halfW + 5, bowlBotY - 14);
        ctx.stroke();
        ctx.restore();
    }

    function drawTankGlassOverlay(ctx, w, h) {
        ctx.save();
        // Subtle diagonal acrylic glass specular reflections
        const rg = ctx.createLinearGradient(0, 0, w * 0.45, h * 0.55);
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
        rg.addColorStop(0.25, 'rgba(255, 255, 255, 0.02)');
        rg.addColorStop(0.28, 'rgba(255, 255, 255, 0)');
        rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);

        // Crisp thin glass highlight streak top-left
        ctx.strokeStyle = 'rgba(220, 248, 255, 0.14)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(14, 42);
        ctx.lineTo(42, 14);
        ctx.stroke();

        // Deep subtle inner vignette for aquarium depth
        const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
        vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vg.addColorStop(1, 'rgba(2, 12, 22, 0.32)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    }

    function drawSeabedShadows(ctx, w, h, crabList) {
        if (!crabList || crabList.length === 0) return;
        ctx.save();
        for (const c of crabList) {
            const sandY = h - 18 + Math.sin(c.x * 0.035) * 3;
            const heightAbove = Math.max(0, sandY - c.y);
            const closeness = Math.max(0, 1 - heightAbove / (h * 0.78));
            if (closeness <= 0.04) continue;
            const rx = c.size * (0.55 + (1 - closeness) * 0.65);
            const ry = Math.max(2.5, c.size * 0.16 * (0.65 + closeness * 0.45));
            ctx.fillStyle = `rgba(38, 22, 8, ${(0.08 + closeness * 0.28).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(c.x, sandY, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    return {
        drawTankBackdrop,
        drawSeabedShadows,
        drawTankGlassOverlay,
        drawMartiniGlass,
        drawFluteGlass,
        addWaterSplash,
        addCursorWake
    };
})();
