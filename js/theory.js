/* FretAtlas — Music Theory Engine
 * Standard tuning: E2 A2 D3 G3 B3 E4 (MIDI 40, 45, 50, 55, 59, 64)
 * International note notation only (C, C#, D, Eb, E, F, F#, G, Ab, A, Bb, B).
 */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});

  // 12 pitch classes with preferred guitarist spelling
  const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOTES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

  // Guitar standard tuning: index 0 = low E (6th string), index 5 = high e (1st string)
  const TUNING_MIDI = [40, 45, 50, 55, 59, 64];
  const TUNING_PC = TUNING_MIDI.map((m) => m % 12);
  const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];

  // Keys preferring flats vs sharps for cleaner chord naming
  const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1]); // F, Bb, Eb, Ab, Db
  const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10]); // Dm, Gm, Cm, Fm, Bbm

  // Semitone to interval role category for color coding
  // Categories: 'root' (gold), 'third' (blue), 'fifth' (emerald), 'color' (violet)
  const INTERVAL_META = {
    0: { key: '1', category: 'root' },
    1: { key: 'b2', category: 'color' },
    2: { key: '2', category: 'color' },
    3: { key: 'b3', category: 'third' },
    4: { key: '3', category: 'third' },
    5: { key: '4', category: 'color' },
    6: { key: 'b5', category: 'fifth' },
    7: { key: '5', category: 'fifth' },
    8: { key: '#5', category: 'fifth' },
    9: { key: '6', category: 'color' },
    10: { key: 'b7', category: 'color' },
    11: { key: '7', category: 'color' }
  };

  // Chord Qualities Catalog
  // level: 'beginner' | 'intermediate' | 'advanced'
  // intervals: semitones from root (pitch classes mod 12)
  // required: intervals that MUST be present in a valid voicing (5th can often be omitted in 7th/9th voicings)
  // labels: interval display label matching each entry in intervals
  const QUALITIES = [
    { id: 'maj', symbol: '', group: 'core', level: 'beginner', parent: null, intervals: [0, 4, 7], required: [0, 4, 7], labels: ['1', '3', '5'] },
    { id: 'm', symbol: 'm', group: 'core', level: 'beginner', parent: 'maj', intervals: [0, 3, 7], required: [0, 3, 7], labels: ['1', 'b3', '5'] },
    { id: '5', symbol: '5', group: 'core', level: 'beginner', parent: 'maj', intervals: [0, 7], required: [0, 7], labels: ['1', '5'] },

    { id: '7', symbol: '7', group: 'seventh', level: 'beginner', parent: 'maj', intervals: [0, 4, 7, 10], required: [0, 4, 10], labels: ['1', '3', '5', 'b7'] },
    { id: 'maj7', symbol: 'maj7', group: 'seventh', level: 'beginner', parent: 'maj', intervals: [0, 4, 7, 11], required: [0, 4, 11], labels: ['1', '3', '5', '7'] },
    { id: 'm7', symbol: 'm7', group: 'seventh', level: 'beginner', parent: 'm', intervals: [0, 3, 7, 10], required: [0, 3, 10], labels: ['1', 'b3', '5', 'b7'] },
    { id: '6', symbol: '6', group: 'seventh', level: 'intermediate', parent: 'maj', intervals: [0, 4, 7, 9], required: [0, 4, 9], labels: ['1', '3', '5', '6'] },
    { id: 'm6', symbol: 'm6', group: 'seventh', level: 'intermediate', parent: 'm', intervals: [0, 3, 7, 9], required: [0, 3, 9], labels: ['1', 'b3', '5', '6'] },

    { id: 'sus4', symbol: 'sus4', group: 'suspended', level: 'beginner', parent: 'maj', intervals: [0, 5, 7], required: [0, 5, 7], labels: ['1', '4', '5'] },
    { id: 'sus2', symbol: 'sus2', group: 'suspended', level: 'intermediate', parent: 'maj', intervals: [0, 2, 7], required: [0, 2, 7], labels: ['1', '2', '5'] },
    { id: 'add9', symbol: 'add9', group: 'suspended', level: 'beginner', parent: 'maj', intervals: [0, 4, 7, 2], required: [0, 4, 2], labels: ['1', '3', '5', '9'] },
    { id: '7sus4', symbol: '7sus4', group: 'suspended', level: 'advanced', parent: '7', intervals: [0, 5, 7, 10], required: [0, 5, 10], labels: ['1', '4', '5', 'b7'] },

    { id: 'dim', symbol: 'dim', group: 'extended', level: 'intermediate', parent: 'm', intervals: [0, 3, 6], required: [0, 3, 6], labels: ['1', 'b3', 'b5'] },
    { id: 'aug', symbol: 'aug', group: 'extended', level: 'intermediate', parent: 'maj', intervals: [0, 4, 8], required: [0, 4, 8], labels: ['1', '3', '#5'] },
    { id: 'dim7', symbol: 'dim7', group: 'extended', level: 'advanced', parent: 'dim', intervals: [0, 3, 6, 9], required: [0, 3, 6, 9], labels: ['1', 'b3', 'b5', 'bb7'] },
    { id: 'm7b5', symbol: 'm7b5', group: 'extended', level: 'advanced', parent: 'm7', intervals: [0, 3, 6, 10], required: [0, 3, 6, 10], labels: ['1', 'b3', 'b5', 'b7'] },
    { id: '9', symbol: '9', group: 'extended', level: 'advanced', parent: '7', intervals: [0, 4, 7, 10, 2], required: [0, 4, 10, 2], labels: ['1', '3', '5', 'b7', '9'] },
    { id: 'maj9', symbol: 'maj9', group: 'extended', level: 'advanced', parent: 'maj7', intervals: [0, 4, 7, 11, 2], required: [0, 4, 11, 2], labels: ['1', '3', '5', '7', '9'] },
    { id: 'm9', symbol: 'm9', group: 'extended', level: 'advanced', parent: 'm7', intervals: [0, 3, 7, 10, 2], required: [0, 3, 10, 2], labels: ['1', 'b3', '5', 'b7', '9'] }
  ];

  const QUALITY_MAP = {};
  QUALITIES.forEach((q) => {
    QUALITY_MAP[q.id] = q;
  });

  const LEVEL_ORDER = { beginner: 0, intermediate: 1, advanced: 2 };

  function isLevelAllowed(itemLevel, userLevel) {
    return (LEVEL_ORDER[itemLevel] || 0) <= (LEVEL_ORDER[userLevel] || 0);
  }

  function normalizePc(n) {
    return ((n % 12) + 12) % 12;
  }

  function noteName(pc, preferFlat) {
    const idx = normalizePc(pc);
    if (preferFlat === true) return NOTES_FLAT[idx];
    if (preferFlat === false) return NOTES_SHARP[idx];
    return NOTES[idx];
  }

  function parseNoteName(str) {
    if (!str) return -1;
    const clean = str.trim();
    const m = clean.match(/^([A-Ga-g])([#b♯♭]?)$/);
    if (!m) return -1;
    const baseMap = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    let pc = baseMap[m[1].toUpperCase()];
    if (m[2] === '#' || m[2] === '♯') pc += 1;
    if (m[2] === 'b' || m[2] === '♭') pc -= 1;
    return normalizePc(pc);
  }

  function formatChordName(rootPc, qualityId, preferFlat) {
    const q = QUALITY_MAP[qualityId] || QUALITY_MAP.maj;
    return noteName(rootPc, preferFlat) + q.symbol;
  }

  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  // Name a chord tone from its degree: the b7 of C is Bb (not A#), the b3 of C is Eb (not D#).
  // Falls back to the plain guitarist name for E#, B#, Cb, Fb and double accidentals.
  function chordNoteName(rootPc, notePc, qualityId) {
    const pc = normalizePc(notePc);
    const q = QUALITY_MAP[qualityId];
    const idx = q ? q.intervals.indexOf(normalizePc(pc - rootPc)) : -1;
    if (idx === -1) return noteName(pc);
    const degree = parseInt(q.labels[idx].replace(/\D/g, ''), 10);
    const rootLetter = LETTERS.indexOf(noteName(rootPc)[0]);
    const letter = LETTERS[(rootLetter + degree - 1) % 7];
    const offset = normalizePc(pc - LETTER_PC[letter]);
    if (offset === 0) return letter;
    const name = offset === 1 ? `${letter}#` : offset === 11 ? `${letter}b` : '';
    return !name || ['E#', 'B#', 'Cb', 'Fb'].includes(name) ? noteName(pc) : name;
  }

  function getChordNotes(rootPc, qualityId, preferFlat) {
    const q = QUALITY_MAP[qualityId] || QUALITY_MAP.maj;
    return q.intervals.map((semitones, i) => {
      const pc = normalizePc(rootPc + semitones);
      return {
        pc,
        name: preferFlat !== undefined ? noteName(pc, preferFlat) : chordNoteName(rootPc, pc, q.id),
        semitones,
        label: q.labels[i],
        category: (INTERVAL_META[semitones] || { category: 'color' }).category
      };
    });
  }

  function getIntervalForNote(rootPc, notePc, qualityId) {
    const semitones = normalizePc(notePc - rootPc);
    const q = qualityId ? QUALITY_MAP[qualityId] : null;
    if (q) {
      const idx = q.intervals.indexOf(semitones);
      if (idx !== -1) {
        return {
          semitones,
          label: q.labels[idx],
          category: (INTERVAL_META[semitones] || { category: 'color' }).category
        };
      }
    }
    const meta = INTERVAL_META[semitones] || { key: '?', category: 'color' };
    return { semitones, label: meta.key === '1' ? 'R' : meta.key, category: meta.category };
  }

  // Free-text chord search: letters (F#m7, Bb, Hm) and solfège (Do, Sol7, La m, Si bémol)
  const SOLFEGE_PC = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
  const QUALITY_ALIASES = {
    '': 'maj', maj: 'maj', m: 'm', min: 'm', '-': 'm', 5: '5', power: '5',
    7: '7', dom7: '7', maj7: 'maj7', 'δ': 'maj7', 'δ7': 'maj7', m7: 'm7', min7: 'm7', '-7': 'm7',
    6: '6', maj6: '6', m6: 'm6', min6: 'm6',
    sus4: 'sus4', sus: 'sus4', sus2: 'sus2', add9: 'add9', add2: 'add9', '7sus4': '7sus4', '7sus': '7sus4',
    dim: 'dim', o: 'dim', '°': 'dim', dim7: 'dim7', o7: 'dim7', '°7': 'dim7', aug: 'aug', '+': 'aug',
    m7b5: 'm7b5', min7b5: 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5', 9: '9', maj9: 'maj9', m9: 'm9', min9: 'm9'
  };

  function normalizeQuery(text) {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/♯|\s*(?:diese|sharp|sostenido)/gi, '#')
      .replace(/♭|\s*(?:bemol|flat)/gi, 'b')
      .replace(/[\s()]+/g, '');
  }

  function normalizeSuffix(text) {
    // Capital M means major (CM7 = Cmaj7) and must be read before lowercasing turns it into minor
    return text
      .replace(/^M(?![aAiI])/, 'maj')
      .toLowerCase()
      .replace(/^(?:majeure?|major|mayor|dur)/, 'maj')
      .replace(/^(?:mineure?|minor|menor|moll)/, 'm');
  }

  function matchQuality(suffix) {
    if (Object.prototype.hasOwnProperty.call(QUALITY_ALIASES, suffix)) return { qualityId: QUALITY_ALIASES[suffix], exact: true };
    const q = QUALITIES.find((x) => x.id.toLowerCase().startsWith(suffix));
    if (q) return { qualityId: q.id, exact: false };
    const alias = Object.keys(QUALITY_ALIASES).find((k) => k.startsWith(suffix));
    return alias ? { qualityId: QUALITY_ALIASES[alias], exact: false } : null;
  }

  // Closest chord of the atlas for a suffix it does not know: C13 -> C9, C7#9 -> C7
  function nearestQuality(suffix) {
    const simpler = suffix.replace(/1[13]/, '9');
    for (let len = simpler.length; len > 0; len--) {
      const part = simpler.slice(0, len);
      if (Object.prototype.hasOwnProperty.call(QUALITY_ALIASES, part)) return QUALITY_ALIASES[part];
    }
    return null;
  }

  // Every reading of a query, best first. "Do7" is C7 (solfège) before D°7 (letter).
  // unknown: the atlas has no such chord, qualityId is the closest one. slashBass: bass note left aside.
  function parseChordCandidates(query) {
    if (!query || typeof query !== 'string') return [];
    let text = normalizeQuery(query);
    if (!text) return [];

    let slashBass = null;
    const slash = /^(.+)\/([A-Ha-h][#b]?|do[#b]?|re[#b]?|mi[#b]?|fa[#b]?|sol[#b]?|la[#b]?|si[#b]?)$/i.exec(text);
    if (slash) {
      text = slash[1];
      slashBass = noteName(readRoots(slash[2])[0].rootPc);
    }

    const readings = readRoots(text).map((r) => {
      const suffix = normalizeSuffix(r.rest);
      return Object.assign({ rootPc: r.rootPc, suffix }, matchQuality(suffix));
    });
    const known = readings.filter((r) => r.qualityId);
    const ordered = [...known.filter((r) => r.exact), ...known.filter((r) => !r.exact)];
    if (ordered.length) {
      return ordered.map((r) => {
        const out = { rootPc: r.rootPc, qualityId: r.qualityId, exact: r.exact };
        return slashBass ? Object.assign(out, { slashBass }) : out;
      });
    }
    return readings
      .map((r) => ({ rootPc: r.rootPc, qualityId: nearestQuality(r.suffix), exact: false, unknown: true }))
      .filter((r) => r.qualityId);
  }

  function readRoots(text) {
    const roots = [];
    const shift = { '#': 1, b: -1, '': 0 };
    const sol = /^(do|re|mi|fa|sol|la|si)([#b]?)(.*)$/i.exec(text);
    if (sol) roots.push({ rootPc: normalizePc(SOLFEGE_PC[sol[1].toLowerCase()] + shift[sol[2]]), rest: sol[3] });
    const letter = /^([A-Ha-h])([#b]?)(.*)$/.exec(text);
    if (letter) {
      const name = letter[1].toUpperCase();
      roots.push({ rootPc: normalizePc((name === 'H' ? 11 : LETTER_PC[name]) + shift[letter[2]]), rest: letter[3] });
    }
    return roots;
  }

  function parseChordQuery(query) {
    return parseChordCandidates(query)[0] || null;
  }

  // Diatonic chords for Major and Natural Minor keys
  const DIATONIC_TEMPLATES = {
    major: [
      { degree: 1, roman: 'I', roman7: 'Imaj7', semitones: 0, triad: 'maj', seventh: 'maj7', role: 'tonic' },
      { degree: 2, roman: 'ii', roman7: 'ii7', semitones: 2, triad: 'm', seventh: 'm7', role: 'supertonic' },
      { degree: 3, roman: 'iii', roman7: 'iii7', semitones: 4, triad: 'm', seventh: 'm7', role: 'mediant' },
      { degree: 4, roman: 'IV', roman7: 'IVmaj7', semitones: 5, triad: 'maj', seventh: 'maj7', role: 'subdominant' },
      { degree: 5, roman: 'V', roman7: 'V7', semitones: 7, triad: 'maj', seventh: '7', role: 'dominant' },
      { degree: 6, roman: 'vi', roman7: 'vi7', semitones: 9, triad: 'm', seventh: 'm7', role: 'submediant' },
      { degree: 7, roman: 'vii°', roman7: 'viiø7', semitones: 11, triad: 'dim', seventh: 'm7b5', role: 'leading' }
    ],
    minor: [
      { degree: 1, roman: 'i', roman7: 'i7', semitones: 0, triad: 'm', seventh: 'm7', role: 'tonic' },
      { degree: 2, roman: 'ii°', roman7: 'iiø7', semitones: 2, triad: 'dim', seventh: 'm7b5', role: 'supertonic' },
      { degree: 3, roman: 'III', roman7: 'IIImaj7', semitones: 3, triad: 'maj', seventh: 'maj7', role: 'mediant' },
      { degree: 4, roman: 'iv', roman7: 'iv7', semitones: 5, triad: 'm', seventh: 'm7', role: 'subdominant' },
      { degree: 5, roman: 'v', roman7: 'V7', semitones: 7, triad: 'm', seventh: '7', role: 'dominant' },
      { degree: 6, roman: 'VI', roman7: 'VImaj7', semitones: 8, triad: 'maj', seventh: 'maj7', role: 'submediant' },
      { degree: 7, roman: 'VII', roman7: 'VII7', semitones: 10, triad: 'maj', seventh: '7', role: 'leading' }
    ]
  };

  function preferFlatForKey(rootPc, mode) {
    const pc = normalizePc(rootPc);
    return mode === 'minor' ? FLAT_MINOR_KEYS.has(pc) : FLAT_MAJOR_KEYS.has(pc);
  }

  function getDiatonicChords(keyRootPc, mode, useSevenths) {
    const templates = DIATONIC_TEMPLATES[mode === 'minor' ? 'minor' : 'major'];
    const preferFlat = preferFlatForKey(keyRootPc, mode);
    return templates.map((t) => {
      const rootPc = normalizePc(keyRootPc + t.semitones);
      const qualityId = useSevenths ? t.seventh : t.triad;
      return {
        degree: t.degree,
        roman: useSevenths ? t.roman7 : t.roman,
        rootPc,
        qualityId,
        name: formatChordName(rootPc, qualityId, preferFlat),
        role: t.role,
        preferFlat
      };
    });
  }

  // Roman numeral and role of any chord in a key, including those outside the scale (bVII, IV7 in minor...)
  const DEGREE_NAMES = {
    major: ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'],
    minor: ['I', 'bII', 'II', 'III', '#III', 'IV', '#IV', 'V', 'VI', '#VI', 'VII', '#VII']
  };
  const ROMAN_SUFFIX = { maj: '', m: '', m7: '7', m6: '6', m9: '9', dim: '°', dim7: '°7', m7b5: 'ø7', aug: '+' };

  function describeDegree(rootPc, qualityId, keyRootPc, mode) {
    const scale = mode === 'minor' ? 'minor' : 'major';
    const semi = normalizePc(rootPc - keyRootPc);
    const quality = QUALITY_MAP[qualityId];
    const degree = DIATONIC_TEMPLATES[scale].find((d) => d.semitones === semi);
    const isMinorThird = (id) => QUALITY_MAP[id].intervals.includes(3);
    const hasThird = quality.intervals.includes(3) || quality.intervals.includes(4);
    const scaleIsMinor = !!degree && isMinorThird(degree.triad);

    // A power chord has no third: it follows the scale
    const lower = qualityId === '5' ? scaleIsMinor : isMinorThird(qualityId);
    const name = DEGREE_NAMES[scale][semi];
    const suffix = ROMAN_SUFFIX[qualityId] !== undefined ? ROMAN_SUFFIX[qualityId] : quality.symbol;
    const roman = (lower ? name.replace(/[IV]+/, (r) => r.toLowerCase()) : name) + suffix;

    let role = degree ? degree.role : 'borrowed';
    // Same degree but the other third: borrowed, except the major V of a minor key, its usual dominant
    const swapped = degree && hasThird && scaleIsMinor !== isMinorThird(qualityId);
    if (swapped && !(role === 'dominant' && scaleIsMinor)) role = 'borrowed';
    return { roman, role };
  }

  // Recommend an easy guitarist capo fret for tricky keys (e.g., Bb -> Capo 3 plays G; F# -> Capo 2 plays E; Eb -> Capo 3 plays C)
  const EASY_GUITAR_MAJOR = [7, 0, 2, 9, 4]; // G, C, D, A, E (ordered by beginner friendliness)
  const EASY_GUITAR_MINOR = [9, 4, 2]; // Am, Em, Dm

  function suggestCapo(keyRootPc, mode) {
    const pc = normalizePc(keyRootPc);
    const easyList = mode === 'minor' ? EASY_GUITAR_MINOR : EASY_GUITAR_MAJOR;
    if (easyList.includes(pc)) return null; // Already guitarist-friendly!

    let best = null;
    for (let capo = 1; capo <= 7; capo++) {
      const shapeRoot = normalizePc(pc - capo);
      const rank = easyList.indexOf(shapeRoot);
      if (rank !== -1) {
        const score = capo * 1.5 + rank;
        if (!best || score < best.score) {
          best = { capo, shapeRootPc: shapeRoot, score };
        }
      }
    }
    return best;
  }

  // Reverse Chord Identification from array of 6 frets (-1 muted, 0 open, 1..18 fret)
  function identifyChordsFromFrets(frets) {
    const sounding = [];
    for (let s = 0; s < 6; s++) {
      const f = frets[s];
      if (f !== null && f !== undefined && f >= 0) {
        const midi = TUNING_MIDI[s] + f;
        sounding.push({ string: s, fret: f, midi, pc: midi % 12 });
      }
    }
    if (sounding.length === 0) return { sounding: [], uniquePcs: [], bassPc: null, matches: [] };

    const bass = sounding.reduce((min, cur) => (cur.midi < min.midi ? cur : min), sounding[0]);
    const uniquePcs = Array.from(new Set(sounding.map((n) => n.pc)));

    if (uniquePcs.length < 2) {
      return { sounding, uniquePcs, bassPc: bass.pc, matches: [] };
    }

    const matches = [];
    for (let root = 0; root < 12; root++) {
      const intervalsPresent = uniquePcs.map((pc) => normalizePc(pc - root));
      const presentSet = new Set(intervalsPresent);

      for (const q of QUALITIES) {
        const allowedSet = new Set(q.intervals);
        let extra = 0;
        for (const iv of presentSet) {
          if (!allowedSet.has(iv)) extra++;
        }
        if (extra > 1) continue;

        let missingReq = 0;
        for (const req of q.required) {
          if (!presentSet.has(req)) missingReq++;
        }
        if (missingReq > 1) continue;

        let missingOpt = 0;
        for (const iv of q.intervals) {
          if (!presentSet.has(iv)) missingOpt++;
        }

        const isRootBass = bass.pc === root;
        const isExact = extra === 0 && missingReq === 0;

        // Score higher for exact, root-in-bass, fewer missing notes, simpler common qualities
        let score = 100;
        if (!isExact) score -= extra * 32 + missingReq * 26;
        score -= missingOpt * 5;
        if (isRootBass) score += 18;
        else if (presentSet.has(0)) score += 4;
        else score -= 12;

        // Slight preference for core triads/7ths over obscure enharmonics (e.g., C6 vs Am7)
        if (q.level === 'beginner') score += 6;
        else if (q.level === 'intermediate') score += 2;

        // Avoid reporting power chord when a 3rd is present
        if (q.id === '5' && uniquePcs.length > 2) continue;

        if (score >= 62) {
          const baseName = formatChordName(root, q.id);
          const displayName = isRootBass ? baseName : `${baseName}/${noteName(bass.pc)}`;
          matches.push({
            rootPc: root,
            qualityId: q.id,
            bassPc: bass.pc,
            name: displayName,
            baseName,
            isRootBass,
            matchType: isExact ? (isRootBass ? 'exact' : 'inversion') : 'close',
            score
          });
        }
      }
    }

    matches.sort((a, b) => b.score - a.score);
    // Deduplicate by displayName
    const seen = new Set();
    const deduped = [];
    for (const m of matches) {
      if (!seen.has(m.name)) {
        seen.add(m.name);
        deduped.push(m);
      }
      if (deduped.length >= 8) break;
    }

    return {
      sounding,
      uniquePcs,
      bassPc: bass.pc,
      matches: deduped
    };
  }

  FA.theory = {
    NOTES,
    NOTES_SHARP,
    NOTES_FLAT,
    TUNING_MIDI,
    TUNING_PC,
    STRING_NAMES,
    INTERVAL_META,
    QUALITIES,
    QUALITY_MAP,
    LEVEL_ORDER,
    isLevelAllowed,
    normalizePc,
    noteName,
    parseNoteName,
    formatChordName,
    chordNoteName,
    getChordNotes,
    getIntervalForNote,
    parseChordQuery,
    parseChordCandidates,
    getDiatonicChords,
    describeDegree,
    preferFlatForKey,
    suggestCapo,
    identifyChordsFromFrets
  };
})(typeof window !== 'undefined' ? window : globalThis);
