/* FretAtlas — Addresses: every screen has one, a chord or a progression fits in a link (pure, testable in Node) */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});

  // Everything sits after the #, which browsers never send to the server.
  // Only letters, digits, "-", "." and "%": messaging apps cut or decorate links that contain anything else.
  const NOTE_CODES = ['C', 'Cs', 'D', 'Eb', 'E', 'F', 'Fs', 'G', 'Ab', 'A', 'Bb', 'B'];
  const TABS = ['explorer', 'progressions', 'reverse', 'practice', 'notebook'];

  // A-7-16-x02020: root, type, beats when it is not one bar of 4, frets when they were chosen
  function chordCode(chord) {
    return [NOTE_CODES[chord.rootPc], chord.qualityId, chord.beats && chord.beats !== 4 ? chord.beats : '', chord.frets || '']
      .filter((part) => part !== '')
      .join('-');
  }

  function parseChord(code) {
    const m = /^([A-G][sb]?)-(\w+?)(?:-(\d{1,2}))?(?:-([0-9a-ox]{6}))?$/.exec(code);
    if (!m || !NOTE_CODES.includes(m[1])) return null;
    const chord = { rootPc: NOTE_CODES.indexOf(m[1]), qualityId: m[2], beats: m[3] ? Number(m[3]) : 4 };
    if (m[4]) chord.frets = m[4];
    return chord;
  }

  function tabHash(tab) {
    return `#${tab}`;
  }

  function chordHash(chord) {
    return `#chord=${chordCode({ rootPc: chord.rootPc, qualityId: chord.qualityId, frets: chord.frets })}`;
  }

  // The title comes last: if an app cuts the end of the link, the music is still there
  function progressionHash(suite) {
    const title = encodeURIComponent(suite.title || '').replace(/[!'()*.~_]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    return `#progression=${suite.steps.map(chordCode).join('.')}`
      + `&key=${NOTE_CODES[suite.keyRootPc]}${suite.keyMode === 'minor' ? '-minor' : ''}`
      + (suite.capo ? `&capo=${suite.capo}` : '')
      + (suite.bpm ? `&bpm=${suite.bpm}` : '')
      + (suite.pattern ? `&rhythm=${suite.pattern}` : '')
      + (title ? `&title=${title}` : '');
  }

  function decode(text) {
    try {
      return decodeURIComponent(text);
    } catch (_) {
      return ''; // cut in the middle of an accented letter
    }
  }

  /**
   * Read an address: { tab }, { tab, stage }, { tab, chord } or { tab, progression }, which the app still has to validate.
   * broken: a chord or progression link that cannot be read. null: not one of our addresses.
   */
  function parseHash(hash) {
    const text = String(hash || '').replace(/^#/, '');
    if (TABS.includes(text)) return { tab: text };
    if (text === 'stage') return { tab: 'progressions', stage: true };

    const params = {};
    text.split('&').forEach((part) => {
      const eq = part.indexOf('=');
      if (eq > 0) params[part.slice(0, eq)] = part.slice(eq + 1);
    });
    if (params.chord !== undefined) {
      const chord = parseChord(params.chord);
      return chord ? { tab: 'explorer', chord } : { tab: 'explorer', broken: true };
    }
    if (params.progression !== undefined) {
      const steps = params.progression.split('.').map(parseChord);
      const [note, mode] = (params.key || '').split('-');
      // The key follows the chords: without it, the end of the list may be missing too
      if (steps.includes(null) || !NOTE_CODES.includes(note)) return { tab: 'progressions', broken: true };
      return {
        tab: 'progressions',
        progression: {
          title: decode(params.title || ''),
          keyRootPc: NOTE_CODES.indexOf(note),
          keyMode: mode === 'minor' ? 'minor' : 'major',
          capo: params.capo,
          bpm: params.bpm,
          pattern: params.rhythm,
          steps
        }
      };
    }
    return null;
  }

  FA.links = { tabHash, chordHash, progressionHash, parseHash };
})(typeof window !== 'undefined' ? window : globalThis);
