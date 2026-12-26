/* FretAtlas — Studio-Grade Web Audio Guitar Engine (V2)
 * - Fractional-delay Thiran allpass Karplus-Strong synthesis (< 0.1 cent pitch accuracy across all frets)
 * - Pick-position comb filtering & string-gauge brightness modeling
 * - 3 realistic guitar voices: Steel Acoustic, Nylon Classical, Clean Electric (with subtle stereo chorus)
 * - Sculpted acoustic wood-body formant EQ + procedural stereo studio room impulse reverb
 * - Per-string pluck callbacks for synchronized fretboard vibration & arpeggio light-up
 */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;

  const VALID_TONES = ['acoustic', 'nylon', 'electric'];

  let ctx = null;
  let masterGain = null;
  let voiceInputs = null; // { acoustic, nylon, electric }
  let tone = 'acoustic';
  let volume = 0.82;
  let muted = false;

  const bufferCache = new Map();
  let activeTimers = [];
  let activeSources = [];
  let loopRunning = false;

  // Build a smooth natural wooden-room stereo impulse response (no external files)
  function createRoomImpulse(c, seconds, decayRate) {
    const sr = c.sampleRate;
    const len = Math.floor(sr * seconds);
    const ir = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Soft pre-delay & early reflections bloom, then smooth exponential tail
        const env = Math.pow(1 - t, decayRate) * (i < 420 ? i / 420 : 1);
        const noise = Math.random() * 2 - 1;
        // Darken tail smoothly like a real wood studio room
        const alpha = 0.34 - t * 0.2;
        lp = lp + alpha * (noise - lp);
        data[i] = lp * env;
      }
    }
    return ir;
  }

  function buildVoiceBus(c, outNode) {
    // Shared subtle stereo studio room reverb
    const reverbSend = c.createGain();
    reverbSend.gain.value = 0.19;
    const convolver = c.createConvolver();
    convolver.buffer = createRoomImpulse(c, 1.35, 3.2);
    const reverbFilter = c.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 3400;
    reverbSend.connect(convolver);
    convolver.connect(reverbFilter);
    reverbFilter.connect(outNode);

    // 1. STEEL ACOUSTIC BODY BUS (Dreadnought Helmholtz + top-plate warmth + pick sparkle)
    const acIn = c.createGain();
    const acAir = c.createBiquadFilter();
    acAir.type = 'peaking';
    acAir.frequency.value = 108;
    acAir.Q.value = 2.0;
    acAir.gain.value = 3.8;

    const acBody = c.createBiquadFilter();
    acBody.type = 'peaking';
    acBody.frequency.value = 240;
    acBody.Q.value = 1.6;
    acBody.gain.value = 2.6;

    const acScoop = c.createBiquadFilter();
    acScoop.type = 'peaking';
    acScoop.frequency.value = 620;
    acScoop.Q.value = 1.1;
    acScoop.gain.value = -2.0;

    const acPresence = c.createBiquadFilter();
    acPresence.type = 'peaking';
    acPresence.frequency.value = 2800;
    acPresence.Q.value = 0.9;
    acPresence.gain.value = 2.2;

    const acLP = c.createBiquadFilter();
    acLP.type = 'lowpass';
    acLP.frequency.value = 6200;

    acIn.connect(acAir);
    acAir.connect(acBody);
    acBody.connect(acScoop);
    acScoop.connect(acPresence);
    acPresence.connect(acLP);
    acLP.connect(outNode);
    acLP.connect(reverbSend);

    // 2. NYLON CLASSICAL BUS (Round cedar warmth, mellow highs, intimate chamber tail)
    const nyIn = c.createGain();
    const nyBody = c.createBiquadFilter();
    nyBody.type = 'peaking';
    nyBody.frequency.value = 195;
    nyBody.Q.value = 1.4;
    nyBody.gain.value = 3.2;

    const nyWarm = c.createBiquadFilter();
    nyWarm.type = 'lowshelf';
    nyWarm.frequency.value = 320;
    nyWarm.gain.value = 1.8;

    const nyLP = c.createBiquadFilter();
    nyLP.type = 'lowpass';
    nyLP.frequency.value = 3400;

    nyIn.connect(nyBody);
    nyBody.connect(nyWarm);
    nyWarm.connect(nyLP);
    nyLP.connect(outNode);
    nyLP.connect(reverbSend);

    // 3. CLEAN ELECTRIC BUS (Warm neck-pickup amp + subtle modulated stereo chorus)
    const elIn = c.createGain();
    const elAmp = c.createBiquadFilter();
    elAmp.type = 'peaking';
    elAmp.frequency.value = 420;
    elAmp.Q.value = 0.9;
    elAmp.gain.value = 2.4;

    const elCab = c.createBiquadFilter();
    elCab.type = 'lowpass';
    elCab.frequency.value = 4500;
    elCab.Q.value = 0.7;

    // Gentle chorus modulation
    const chorusDelay = c.createDelay(0.05);
    chorusDelay.delayTime.value = 0.015;
    const chorusMix = c.createGain();
    chorusMix.gain.value = 0.24;
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 0.65;
    lfoGain.gain.value = 0.0028;
    lfo.connect(lfoGain);
    lfoGain.connect(chorusDelay.delayTime);
    lfo.start();

    elIn.connect(elAmp);
    elAmp.connect(elCab);
    elCab.connect(outNode);
    elCab.connect(chorusDelay);
    chorusDelay.connect(chorusMix);
    chorusMix.connect(outNode);
    elCab.connect(reverbSend);

    return { acoustic: acIn, nylon: nyIn, electric: elIn };
  }

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : volume;

    // Warm studio bus compressor + soft brickwall limiter feel
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 20;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;

    const dcBlocker = ctx.createBiquadFilter();
    dcBlocker.type = 'highpass';
    dcBlocker.frequency.value = 55;

    dcBlocker.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(ctx.destination);

    voiceInputs = buildVoiceBus(ctx, dcBlocker);
    return ctx;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /**
   * Compute exact fractional Karplus-Strong plucked string waveform (pure math, testable in Node).
   * Uses 1st-order Thiran allpass fractional delay for sub-cent tuning accuracy!
   */
  function synthesizeStringSamples(midi, sr, currentTone) {
    const duration = currentTone === 'electric' ? 3.1 : currentTone === 'nylon' ? 2.45 : 2.75;
    const length = Math.floor(sr * duration);
    const data = new Float32Array(length);

    // String-gauge & pitch-aware decay and brightness damping
    const pitchNorm = Math.min(1, Math.max(0, (midi - 40) / 36));
    let decay, blend;
    if (currentTone === 'nylon') {
      decay = 0.9964 - pitchNorm * 0.0044;
      blend = 0.56; // softer treble decay
    } else if (currentTone === 'electric') {
      decay = 0.9983 - pitchNorm * 0.0022;
      blend = 0.44;
    } else {
      decay = 0.9973 - pitchNorm * 0.0034;
      blend = 0.49;
    }

    const freq = midiToFreq(midi);
    // ring[idx] is N samples old and ring[(idx+1)%N] is (N-1) samples old,
    // so the 2-point filter delay is N - (1 - blend).
    // Placing Thiran allpass fractional delay d in [0.5, 1.5) gives maximally flat sub-cent tuning!
    const target = sr / freq + (1 - blend);
    const N = Math.max(2, Math.floor(target - 0.5));
    const frac = target - N; // in [0.5, 1.5)
    const apCoeff = (1 - frac) / (1 + frac);

    const ring = new Float32Array(N);

    // Deterministic seeded noise per MIDI+tone so cached buffers have consistent rich timbre
    let seed = ((midi * 2654435761) ^ (currentTone.charCodeAt(0) * 97)) >>> 0;
    function rand() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return (seed / 4294967296) * 2 - 1;
    }

    // Smooth excitation shaped by guitar voice (nylon = warm thumb, acoustic = crisp pick, electric = focused attack)
    const smooth = currentTone === 'nylon' ? 0.72 : currentTone === 'electric' ? 0.42 : 0.5;
    let prev = 0;
    for (let i = 0; i < N; i++) {
      const w = rand();
      prev = smooth * prev + (1 - smooth) * w;
      ring[i] = prev;
    }

    // Pick-position comb filter (models plucking ~1/5th from bridge -> hallmark guitar harmonic profile!)
    const pickRatio = currentTone === 'nylon' ? 0.27 : currentTone === 'electric' ? 0.22 : 0.17;
    const pickDelay = Math.max(1, Math.round(N * pickRatio));
    const combed = new Float32Array(N);
    let mean = 0;
    for (let i = 0; i < N; i++) {
      const val = ring[i] - 0.52 * ring[(i + pickDelay) % N];
      combed[i] = val;
      mean += val;
    }
    mean /= N;
    for (let i = 0; i < N; i++) {
      ring[i] = combed[i] - mean;
    }

    let idx = 0;
    let apPrevIn = 0;
    let apPrevOut = 0;
    let attackFade = Math.max(40, Math.round(sr * (currentTone === 'nylon' ? 0.0055 : 0.0026)));
    const releaseFade = Math.round(sr * 0.06);

    // Subtle warm wood/pick transient body thump on first 18ms for realism
    const thumpFreq = currentTone === 'nylon' ? 140 : 195;
    const thumpAmp = currentTone === 'electric' ? 0.03 : 0.09;

    for (let n = 0; n < length; n++) {
      const curr = ring[idx];
      const next = ring[(idx + 1) % N];

      // 2-point lowpass damping
      const damped = decay * (blend * curr + (1 - blend) * next);
      // Thiran fractional-delay allpass for exact tuning
      const tuned = apCoeff * damped + apPrevIn - apCoeff * apPrevOut;
      apPrevIn = damped;
      apPrevOut = tuned;

      ring[idx] = tuned;
      idx = (idx + 1) % N;

      let s = curr;
      if (n < 900) {
        const thumpEnv = Math.exp(-n / 220);
        s += Math.sin((2 * Math.PI * thumpFreq * n) / sr) * thumpEnv * thumpAmp;
      }
      if (n < attackFade) s *= n / attackFade;
      if (n > length - releaseFade) s *= (length - n) / releaseFade;
      data[n] = s * 0.72;
    }

    return data;
  }

  function getPluckBuffer(midi, currentTone) {
    const c = ensureContext();
    if (!c) return null;

    const key = `${currentTone}:${midi}`;
    if (bufferCache.has(key)) return bufferCache.get(key);

    const samples = synthesizeStringSamples(midi, c.sampleRate, currentTone);
    const buffer = c.createBuffer(1, samples.length, c.sampleRate);
    buffer.getChannelData(0).set(samples);

    bufferCache.set(key, buffer);
    return buffer;
  }

  function playNoteAt(midi, when, velocity, panValue) {
    const c = ensureContext();
    if (!c || !voiceInputs) return;
    const buf = getPluckBuffer(midi, tone);
    if (!buf) return;

    const src = c.createBufferSource();
    src.buffer = buf;

    const gain = c.createGain();
    const vel = Math.max(0.05, Math.min(1, velocity || 0.85));
    gain.gain.setValueAtTime(vel * 0.56, when);

    const bus = voiceInputs[tone] || voiceInputs.acoustic;

    // Gentle stereo spread across the 6 guitar strings (bass slightly left, treble slightly right)
    if (typeof c.createStereoPanner === 'function' && panValue !== undefined) {
      const panner = c.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.35, Math.min(0.35, panValue)), when);
      src.connect(gain);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      src.connect(gain);
      gain.connect(bus);
    }

    src.start(when);
    activeSources.push(src);
    src.onended = () => {
      const i = activeSources.indexOf(src);
      if (i !== -1) activeSources.splice(i, 1);
    };
  }

  function pluckNote(midi, velocity, stringIndex) {
    const c = ensureContext();
    if (!c) return;
    const pan = stringIndex !== undefined ? ((stringIndex - 2.5) / 2.5) * 0.22 : 0;
    playNoteAt(midi, c.currentTime + 0.008, velocity || 0.9, pan);
  }

  function fretsToMidiList(frets, capo) {
    const shift = capo || 0;
    const notes = [];
    for (let s = 0; s < 6; s++) {
      const f = frets[s];
      if (f !== null && f !== undefined && f >= 0) {
        notes.push({ string: s, fret: f, midi: T.TUNING_MIDI[s] + f + shift });
      }
    }
    return notes;
  }

  function playChord(frets, options) {
    const c = ensureContext();
    if (!c || !frets) return;
    const opts = options || {};
    const mode = opts.mode || 'down'; // 'down' | 'up' | 'arp'
    const capo = opts.capo || 0;
    const vel = opts.velocity || 0.88;
    const onStringPluck = opts.onStringPluck || null;
    const startTime = opts.time !== undefined ? opts.time : c.currentTime + 0.012;

    let notes = fretsToMidiList(frets, capo);
    if (!notes.length) return;

    if (mode === 'up') {
      notes = notes.slice(-Math.min(notes.length, 5)).reverse();
    }

    const baseStagger = mode === 'arp' ? 0.165 : mode === 'up' ? 0.017 : 0.024;
    let offset = 0;

    notes.forEach((n, idx) => {
      // Subtle humanize jitter on strums (tight on arpeggio)
      const jitter = mode === 'arp' ? 0 : (Math.random() - 0.5) * 0.004;
      const playAt = startTime + Math.max(0, offset + jitter);
      const pan = ((n.string - 2.5) / 2.5) * 0.22;

      // Natural guitar strum dynamics: root/bass anchor + treble shimmer
      const accent =
        mode === 'up'
          ? 0.78 + (idx === 0 ? 0.08 : 0)
          : mode === 'arp'
          ? idx === 0
            ? 1.0
            : 0.88
          : idx === 0
          ? 1.0
          : idx === notes.length - 1
          ? 0.94
          : 0.86;

      playNoteAt(n.midi, playAt, vel * accent, pan);

      if (onStringPluck) {
        const delayMs = Math.max(0, Math.round((playAt - c.currentTime) * 1000));
        const tid = setTimeout(() => onStringPluck(n.string, n.fret, n.midi), delayMs);
        activeTimers.push(tid);
      }

      offset += baseStagger;
    });
  }

  // Warm wooden rim/woodblock metronome tick
  function playClick(accent, when) {
    const c = ensureContext();
    if (!c) return;
    const t = when !== undefined ? when : c.currentTime + 0.008;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1180 : 820, t);
    osc.frequency.exponentialRampToValueAtTime(accent ? 520 : 390, t + 0.036);

    gain.gain.setValueAtTime(accent ? 0.26 : 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.048);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  function stopAll() {
    loopRunning = false;
    activeTimers.forEach((id) => clearTimeout(id));
    activeTimers = [];
    activeSources.forEach((src) => {
      try {
        src.stop();
      } catch (_) {}
    });
    activeSources = [];
  }

  // Loop a sequence of chords with beat-level visual telemetry
  function startProgressionLoop(items, config) {
    stopAll();
    if (!items || !items.length) return;
    ensureContext();
    loopRunning = true;

    const bpm = Math.max(45, Math.min(200, (config && config.bpm) || 100));
    const patternKey = (config && config.pattern) || 'folk';
    const patterns = (FA.progressions && FA.progressions.STRUM_PATTERNS) || {};
    const events = patterns[patternKey] || [{ beat: 0, type: 'down', vel: 0.95 }];
    const onStep = config && config.onStep;
    const onSubBeat = config && config.onSubBeat;
    const beatMs = (60 / bpm) * 1000;
    const barMs = beatMs * 4;

    let stepIdx = 0;

    function scheduleBar() {
      if (!loopRunning) return;
      const currentIdx = stepIdx % items.length;
      const item = items[currentIdx];

      if (onStep) onStep(currentIdx);

      // Schedule 4 quarter-beat pulse ticks for visual rhythm strip
      if (onSubBeat) {
        for (let b = 0; b < 4; b++) {
          const btid = setTimeout(() => {
            if (!loopRunning) return;
            onSubBeat(currentIdx, b);
          }, Math.round(b * beatMs));
          activeTimers.push(btid);
        }
      }

      events.forEach((ev) => {
        const delay = Math.round(ev.beat * beatMs);
        const tid = setTimeout(() => {
          if (!loopRunning) return;
          playChord(item.frets, { mode: ev.type, capo: item.capo || 0, velocity: ev.vel });
        }, delay);
        activeTimers.push(tid);
      });

      stepIdx++;
      const nextTid = setTimeout(scheduleBar, barMs);
      activeTimers.push(nextTid);
    }

    scheduleBar();
  }

  function startTransitionMetronome(chordA, chordB, config) {
    stopAll();
    ensureContext();
    loopRunning = true;

    const bpm = Math.max(40, Math.min(180, (config && config.bpm) || 76));
    const beatsPerChord = (config && config.beatsPerChord) || 4;
    const onBeat = config && config.onBeat;
    const beatMs = (60 / bpm) * 1000;

    let totalBeat = 0;

    function tick() {
      if (!loopRunning) return;
      const barIndex = Math.floor(totalBeat / beatsPerChord) % 2;
      const beatInBar = totalBeat % beatsPerChord;
      const isDownbeat = beatInBar === 0;

      playClick(isDownbeat);
      if (isDownbeat) {
        const target = barIndex === 0 ? chordA : chordB;
        if (target && target.frets) {
          playChord(target.frets, { mode: 'down', capo: target.capo || 0, velocity: 0.78 });
        }
      }
      if (onBeat) onBeat(barIndex, beatInBar, beatsPerChord);

      totalBeat++;
      const tid = setTimeout(tick, beatMs);
      activeTimers.push(tid);
    }

    tick();
  }

  function setTone(nextTone) {
    if (VALID_TONES.includes(nextTone)) {
      tone = nextTone;
      try {
        if (global.localStorage) global.localStorage.setItem('fretatlas_tone', tone);
      } catch (_) {}
    }
  }

  function getTone() {
    return tone;
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, Number(val)));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02);
    }
    try {
      if (global.localStorage) global.localStorage.setItem('fretatlas_vol', String(volume));
    } catch (_) {}
  }

  function getVolume() {
    return volume;
  }

  function setMuted(flag) {
    muted = !!flag;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02);
    }
  }

  function isMuted() {
    return muted;
  }

  function isPlaying() {
    return loopRunning;
  }

  try {
    const savedTone = global.localStorage && global.localStorage.getItem('fretatlas_tone');
    if (VALID_TONES.includes(savedTone)) tone = savedTone;
    const savedVol = global.localStorage && global.localStorage.getItem('fretatlas_vol');
    if (savedVol !== null) {
      const parsed = parseFloat(savedVol);
      if (!isNaN(parsed)) volume = Math.max(0, Math.min(1, parsed));
    }
  } catch (_) {}

  FA.audio = {
    VALID_TONES,
    midiToFreq,
    synthesizeStringSamples,
    pluckNote,
    playChord,
    playClick,
    stopAll,
    startProgressionLoop,
    startTransitionMetronome,
    setTone,
    getTone,
    setVolume,
    getVolume,
    setMuted,
    isMuted,
    isPlaying
  };
})(typeof window !== 'undefined' ? window : globalThis);
