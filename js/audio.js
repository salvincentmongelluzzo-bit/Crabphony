/* ============================================================
   CRABPHONY v4.0 — ABYSSAL LOUNGE AUDIO ENGINE
   Procedural chill jazz/bossa chords + pentatonic crab chimes
   + casino/bar foley (100% Web Audio API, zero external files)
   ============================================================ */

const AudioEngine = (() => {
    let ctx = null;
    let masterGain = null;
    let musicGain = null;
    let sfxGain = null;
    let delayNode = null;
    let musicFilter = null;

    let settings = {
        musicOn: true,
        sfxOn: true,
        volume: 0.55,
        track: 'jazz' // 'jazz' | 'bossa' | 'off'
    };

    let musicTimer = null;
    let stepIndex = 0;

    // C Major / Lydian lush pentatonic frequencies (15 tiers map harmoniously!)
    const CRAB_SCALE = [
        261.63, 293.66, 329.63, 392.00, 440.00,
        523.25, 587.33, 659.25, 783.99, 880.00,
        1046.50, 1174.66, 1318.51, 1567.98, 1760.00
    ];

    const TRACKS = {
        jazz: {
            stepMs: 395, // ~76 BPM eighth notes
            chords: [
                { bass: 130.81, notes: [261.63, 329.63, 392.00, 493.88, 587.33] }, // Cmaj9
                { bass: 110.00, notes: [220.00, 261.63, 329.63, 392.00, 493.88] }, // Am9
                { bass: 87.31,  notes: [174.61, 220.00, 261.63, 329.63, 392.00] }, // Fmaj9
                { bass: 98.00,  notes: [196.00, 293.66, 349.23, 440.00, 523.25] }  // G13sus4
            ]
        },
        bossa: {
            stepMs: 325, // ~92 BPM
            chords: [
                { bass: 146.83, notes: [261.63, 329.63, 349.23, 440.00] }, // Dm9
                { bass: 98.00,  notes: [246.94, 293.66, 349.23, 440.00] }, // G13
                { bass: 130.81, notes: [246.94, 293.66, 329.63, 392.00] }, // Cmaj9
                { bass: 110.00, notes: [220.00, 277.18, 349.23, 415.30] }  // A7#5
            ]
        }
    };

    function init() {
        if (ctx) {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            return;
        }
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            ctx = new AC();

            masterGain = ctx.createGain();
            masterGain.gain.value = settings.volume;
            masterGain.connect(ctx.destination);

            musicFilter = ctx.createBiquadFilter();
            musicFilter.type = 'lowpass';
            musicFilter.frequency.value = 1150;
            musicFilter.Q.value = 0.7;

            musicGain = ctx.createGain();
            musicGain.gain.value = settings.musicOn && settings.track !== 'off' ? 0.28 : 0;

            // Subtle lounge echo
            delayNode = ctx.createDelay(1.0);
            delayNode.delayTime.value = 0.28;
            const fbGain = ctx.createGain();
            fbGain.gain.value = 0.22;
            const wetGain = ctx.createGain();
            wetGain.gain.value = 0.2;

            musicFilter.connect(musicGain);
            musicGain.connect(masterGain);
            musicGain.connect(delayNode);
            delayNode.connect(fbGain);
            fbGain.connect(delayNode);
            delayNode.connect(wetGain);
            wetGain.connect(masterGain);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = settings.sfxOn ? 0.85 : 0;
            sfxGain.connect(masterGain);

            startMusicLoop();
        } catch (e) {}
    }

    function applySettings() {
        if (!ctx) return;
        const now = ctx.currentTime;
        if (masterGain) masterGain.gain.setTargetAtTime(settings.volume, now, 0.04);
        if (musicGain) musicGain.gain.setTargetAtTime(settings.musicOn && settings.track !== 'off' ? 0.28 : 0, now, 0.08);
        if (sfxGain) sfxGain.gain.setTargetAtTime(settings.sfxOn ? 0.85 : 0, now, 0.04);
    }

    function playRhodesNote(freq, dur, vol, delaySec = 0) {
        if (!ctx || !musicFilter) return;
        const t = ctx.currentTime + delaySec;
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const g = ctx.createGain();
        o1.type = 'sine';
        o2.type = 'triangle';
        o1.frequency.setValueAtTime(freq, t);
        o2.frequency.setValueAtTime(freq * 1.002, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        o1.connect(g);
        o2.connect(g);
        g.connect(musicFilter);
        o1.start(t);
        o2.start(t);
        o1.stop(t + dur + 0.06);
        o2.stop(t + dur + 0.06);
    }

    function playBass(freq, dur, vol) {
        if (!ctx || !musicFilter) return;
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        o.connect(g);
        g.connect(musicFilter);
        o.start(t);
        o.stop(t + dur + 0.05);
    }

    function playBrushTick(vol) {
        if (!ctx || !musicGain) return;
        const t = ctx.currentTime;
        const bufferSize = Math.floor(ctx.sampleRate * 0.035);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3200;
        const g = ctx.createGain();
        g.gain.value = vol;
        src.connect(hp);
        hp.connect(g);
        g.connect(musicGain);
        src.start(t);
    }

    function startMusicLoop() {
        if (musicTimer) clearInterval(musicTimer);
        const trackDef = TRACKS[settings.track] || TRACKS.jazz;
        musicTimer = setInterval(() => {
            if (!ctx || ctx.state !== 'running' || !settings.musicOn || settings.track === 'off') return;
            const tr = TRACKS[settings.track] || TRACKS.jazz;
            const bar = Math.floor(stepIndex / 8) % tr.chords.length;
            const step = stepIndex % 8;
            const chord = tr.chords[bar];
            const happyBoost = (window.__crabphonyHappyHour ? 1.15 : 1.0);

            if (step === 0) {
                playBass(chord.bass, 1.3, 0.24 * happyBoost);
                chord.notes.forEach((n, idx) => playRhodesNote(n, 1.6, 0.085, idx * 0.028));
            } else if (step === 3 && settings.track === 'bossa') {
                playBass(chord.bass * 1.5, 0.45, 0.16);
                playRhodesNote(chord.notes[2], 0.5, 0.06);
            } else if (step === 4) {
                playBass(chord.bass, 0.9, 0.18);
                if (Math.random() < 0.75) {
                    const n = chord.notes[Math.floor(Math.random() * chord.notes.length)];
                    playRhodesNote(n * 2, 0.75, 0.05 * happyBoost);
                }
            } else if (step === 6 && Math.random() < 0.65) {
                const n = chord.notes[Math.floor(Math.random() * chord.notes.length)];
                playRhodesNote(n, 0.65, 0.055);
            }

            if (step % 2 === 1 || (settings.track === 'bossa' && step % 2 === 0)) {
                playBrushTick(step % 4 === 2 ? 0.05 : 0.026);
            }

            stepIndex++;
        }, trackDef.stepMs);
    }

    function tone(freq, type, duration, vol, delay = 0, slideTo = null) {
        if (!ctx || !sfxGain || !settings.sfxOn) return;
        try {
            const t = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(vol, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0005, t + duration);
            osc.connect(gain);
            gain.connect(sfxGain);
            osc.start(t);
            osc.stop(t + duration + 0.05);
        } catch (e) {}
    }

    const sounds = {
        foodDrop:    () => { tone(360, 'sine', 0.09, 0.13, 0, 680); },
        breed:       () => { tone(523.25, 'triangle', 0.14, 0.13); tone(659.25, 'sine', 0.18, 0.11, 0.06); },
        rareBreed:   () => { [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, i) => tone(f, 'sine', 0.3, 0.14, i * 0.065)); },
        death:       () => { tone(240, 'triangle', 0.18, 0.11, 0, 140); },
        harvest:     () => { tone(783.99, 'triangle', 0.08, 0.14); tone(1046.5, 'sine', 0.11, 0.14, 0.05); tone(1318.5, 'sine', 0.14, 0.11, 0.1); },
        upgrade:     () => { tone(920, 'triangle', 0.05, 0.14); tone(1380, 'sine', 0.07, 0.12, 0.04); },
        slotTick:    () => { tone(420, 'triangle', 0.03, 0.08); },
        jackpot:     () => { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 'triangle', 0.36, 0.16, i * 0.06)); },
        cocktail:    () => { tone(1200, 'sine', 0.12, 0.1, 0, 1800); tone(1568, 'sine', 0.25, 0.12, 0.07); },
        happyHour:   () => { [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 'triangle', 0.45, 0.15, i * 0.05)); },
        prestige:    () => { [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5].forEach((f, i) => tone(f, 'sine', 0.42, 0.15, i * 0.085)); },
        achievement: () => { tone(783.99, 'triangle', 0.12, 0.14); tone(1046.5, 'sine', 0.22, 0.16, 0.09); },
        marketBull:  () => { tone(440, 'sine', 0.09, 0.09); tone(587.33, 'sine', 0.13, 0.09, 0.06); },
        marketBear:  () => { tone(392, 'triangle', 0.11, 0.09); tone(293.66, 'triangle', 0.15, 0.09, 0.07); },
        predator:    () => { tone(160, 'triangle', 0.22, 0.18, 0, 95); tone(220, 'sine', 0.18, 0.1, 0.08); },
        sharkHit:    () => { tone(520, 'sine', 0.08, 0.15, 0, 260); tone(880, 'triangle', 0.08, 0.1, 0.03); },
        flashSell:   () => { tone(880, 'sine', 0.06, 0.14); tone(1174.66, 'sine', 0.06, 0.14, 0.05); tone(1567.98, 'sine', 0.14, 0.14, 0.1); }
    };

    function play(type) {
        init();
        if (sounds[type]) sounds[type]();
    }

    function playCrabNote(tierIdx) {
        init();
        const freq = CRAB_SCALE[Math.max(0, Math.min(CRAB_SCALE.length - 1, tierIdx))];
        tone(freq, 'sine', 0.32, 0.16);
        tone(freq * 2, 'sine', 0.18, 0.05, 0.02);
    }

    function setSettings(partial) {
        settings = { ...settings, ...partial };
        applySettings();
        if (partial.track && ctx) startMusicLoop();
    }

    function getSettings() {
        return { ...settings };
    }

    return { init, play, playCrabNote, setSettings, getSettings };
})();
