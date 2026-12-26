import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

// Load browser modules into a shared sandbox matching index.html script load order
const sandbox = {
  window: {},
  globalThis: {},
  console,
  Math,
  Date,
  Set,
  Map,
  Array,
  Object,
  Float32Array,
  JSON,
  parseInt,
  parseFloat,
  isNaN,
  setTimeout,
  clearTimeout
};
sandbox.window = sandbox;
sandbox.scrollTo = () => {};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const scripts = [
  'js/i18n.js',
  'js/theory.js',
  'js/voicings.js',
  'js/progressions.js',
  'js/practice.js',
  'js/links.js',
  'js/audio.js',
  'js/renderers.js',
  'js/app.js'
];

for (const rel of scripts) {
  const full = path.join(ROOT, rel);
  const code = fs.readFileSync(full, 'utf8');
  vm.runInContext(code, sandbox, { filename: rel });
}

const FA = sandbox.FretAtlas;
const T = FA.theory;
const V = FA.voicings;
const P = FA.progressions;
const R = FA.renderers;
const I = FA.i18n;
const Pr = FA.practice;
const L = FA.links;

let checks = 0;

// 1. Validate EVERY curated voicing explicitly so nothing silent gets dropped
for (const [key, list] of Object.entries(V.CURATED_VOICINGS)) {
  const [rootStr, qId] = key.split(':');
  const rootPc = parseInt(rootStr, 10);
  for (const v of list) {
    const res = V.validateVoicing(v.frets, rootPc, qId);
    assert.equal(res.valid, true, `Invalid curated voicing for ${T.formatChordName(rootPc, qId)} (${v.frets.join(',')}): ${res.reason}`);
    checks++;
  }
}

// 2. Validate ALL 12 roots x ALL 19 chord qualities (228 chords)
let totalVoicings = 0;
for (let root = 0; root < 12; root++) {
  for (const q of T.QUALITIES) {
    const voicings = V.getVoicings(root, q.id);
    assert.ok(
      voicings.length >= 2,
      `Expected >= 2 voicings for ${T.formatChordName(root, q.id)}, got ${voicings.length}`
    );
    for (const v of voicings) {
      const res = V.validateVoicing(v.frets, root, q.id);
      assert.equal(res.valid, true, `Generated voicing failed validation for ${T.formatChordName(root, q.id)}: ${res.reason}`);
      assert.equal(v.fingers.length, 6);
      for (let s = 0; s < 6; s++) {
        if (v.frets[s] <= 0) assert.equal(v.fingers[s], 0, `Open/muted string ${s} had non-zero finger in ${v.id}`);
        else assert.ok(v.fingers[s] >= 1 && v.fingers[s] <= 4, `Fretted string ${s} had invalid finger ${v.fingers[s]} in ${v.id}`);
      }
      totalVoicings++;
      checks++;
    }

    // Ensure level filtering always returns at least 1 voicing
    for (const lv of ['beginner', 'intermediate', 'advanced']) {
      const lvList = V.getVoicingsForLevel(root, q.id, lv, false);
      assert.ok(lvList.length >= 1, `No voicing for ${T.formatChordName(root, q.id)} at level ${lv}`);
    }
  }
}

// 3. Validate all progressions across all 12 keys and Capo 0 & 3
for (const prog of P.PROGRESSIONS) {
  assert.ok(prog.names.fr && prog.names.en && prog.names.es && prog.names.de, `Missing localized name in ${prog.id}`);
  assert.ok(prog.vibe.fr && prog.vibe.en && prog.vibe.es && prog.vibe.de, `Missing localized vibe in ${prog.id}`);
  for (let root = 0; root < 12; root++) {
    for (const capo of [0, 3]) {
      const resolved = P.resolveProgression(prog, root, capo);
      assert.equal(resolved.length, prog.steps.length);
      const stepVoicings = resolved.map((st) => V.getBestVoicing(st.shapeRootPc, st.qualityId, 'beginner'));
      stepVoicings.forEach((sv, idx) => {
        assert.ok(sv, `Missing voicing for ${prog.id} step ${idx} in key ${root} capo ${capo}`);
      });
      for (let i = 0; i < stepVoicings.length - 1; i++) {
        const tr = V.analyzeTransition(stepVoicings[i], stepVoicings[i + 1]);
        assert.ok(['none', 'pivot', 'guide', 'slideShape'].includes(tr.type));
      }
      checks++;
    }
  }
}

// 4. Reverse Chord Identifier accuracy
const reverseCases = [
  { frets: [-1, 3, 2, 0, 1, 0], expect: 'C' },
  { frets: [-1, 0, 2, 2, 1, 0], expect: 'Am' },
  { frets: [3, 2, 0, 0, 0, 3], expect: 'G' },
  { frets: [-1, -1, 3, 2, 1, 0], expect: 'Fmaj7' },
  { frets: [2, -1, 0, 2, 3, 2], expect: 'D/F#' },
  { frets: [0, 2, 0, 0, 0, 2], expect: 'Em9' },
  { frets: [-1, 2, 1, 2, 0, 2], expect: 'B7' },
  { frets: [-1, 0, 2, 2, -1, -1], expect: 'A5' }
];
for (const tc of reverseCases) {
  const res = T.identifyChordsFromFrets(tc.frets);
  const topNames = res.matches.slice(0, 3).map((m) => m.name);
  assert.ok(
    topNames.includes(tc.expect),
    `Reverse finder expected "${tc.expect}" in top 3 for [${tc.frets}], got [${topNames.join(', ')}]`
  );
  checks++;
}

// 5. Chord query parser
const queryCases = [
  ['C', 0, 'maj'],
  ['Am7', 9, 'm7'],
  ['F#m', 6, 'm'],
  ['Bb7', 10, '7'],
  ['Dsus4', 2, 'sus4'],
  ['Gadd9', 7, 'add9'],
  ['Bm7b5', 11, 'm7b5']
];
for (const [q, r, qid] of queryCases) {
  const parsed = T.parseChordQuery(q);
  assert.equal(parsed.rootPc, r, `Query ${q} root mismatch`);
  assert.equal(parsed.qualityId, qid, `Query ${q} quality mismatch`);
  checks++;
}

// 5b. Capital M is major, lowercase m is minor
for (const [q, qid] of [['CM7', 'maj7'], ['CM', 'maj'], ['CMaj7', 'maj7'], ['CMAJ7', 'maj7'], ['Cm7', 'm7'], ['CMin', 'm']]) {
  assert.equal(T.parseChordQuery(q).qualityId, qid, `Query ${q} quality mismatch`);
  checks++;
}

// 5b2. Solfège, accents and words; letters keep their meaning when both readings exist
for (const [q, name] of [
  ['Do', 'C'], ['do', 'C'], ['Ré', 'D'], ['Mim', 'Em'], ['La m', 'Am'], ['Sol7', 'G7'], ['Sib', 'Bb'], ['Lab', 'Ab'],
  ['Si bémol mineur', 'Bbm'], ['Fa dièse m7', 'F#m7'], ['Do majeur', 'C'], ['La mineur 7', 'Am7'], ['Dom7', 'Cm7'],
  ['Fadd9', 'Fadd9'], ['Faug', 'Faug'], ['Fa#dim', 'F#dim'], ['Ddim', 'Ddim'], ['Bb', 'Bb'], ['B♭7', 'Bb7'], ['Hm', 'Bm'],
  ['Re menor', 'Dm'], ['A minor', 'Am'], ['CΔ7', 'Cmaj7']
]) {
  const parsed = T.parseChordQuery(q);
  assert.ok(parsed && parsed.exact, `Query "${q}" should be understood`);
  assert.equal(T.formatChordName(parsed.rootPc, parsed.qualityId), name, `Query "${q}"`);
  checks++;
}
assert.deepEqual(Array.from(T.parseChordCandidates('Do7'), (c) => T.formatChordName(c.rootPc, c.qualityId)), ['C7', 'Ddim7']);
for (const [q, name] of [['C13', 'C9'], ['Cmaj13', 'Cmaj9'], ['E7#9', 'E7'], ['C6/9', 'C6']]) {
  const parsed = T.parseChordQuery(q);
  assert.equal(parsed.unknown, true, `"${q}" must be flagged as unknown`);
  assert.equal(T.formatChordName(parsed.rootPc, parsed.qualityId), name);
  checks++;
}
assert.equal(T.parseChordQuery('Ré/Fa#').slashBass, 'F#');
assert.equal(T.parseChordQuery('hello'), null);
checks += 3;

// 5c. The first voicing shown is the classic open shape, at every level
const openDefaults = {
  '0:maj': 'x32010', '2:maj': 'xx0232', '4:maj': '022100', '7:maj': '320003', '9:maj': 'x02220',
  '2:m': 'xx0231', '4:m': '022000', '9:m': 'x02210', '0:maj7': 'x32000', '5:maj7': 'xx3210',
  '7:maj7': '320002', '4:m7': '020000', '9:m7': 'x02010', '4:sus4': '022200', '9:sus4': 'x02230'
};
for (const [key, expected] of Object.entries(openDefaults)) {
  const [r, qid] = key.split(':');
  for (const lv of ['beginner', 'intermediate', 'advanced']) {
    const got = V.getBestVoicing(Number(r), qid, lv).frets.map((f) => (f < 0 ? 'x' : f)).join('');
    assert.equal(got, expected, `Default voicing of ${T.formatChordName(Number(r), qid)} (${lv})`);
    checks++;
  }
}

// 5d. Chord tones are spelled from their degree
for (const [r, qid, expected] of [
  [0, 'm', 'C Eb G'], [0, '7', 'C E G Bb'], [7, 'm', 'G Bb D'], [0, 'm7b5', 'C Eb Gb Bb'],
  [9, 'maj', 'A C# E'], [6, 'maj', 'F# A# C#'], [1, 'maj', 'C# F G#'], [0, 'dim7', 'C Eb Gb A'], [10, 'm', 'Bb Db F']
]) {
  assert.equal(T.getChordNotes(r, qid).map((n) => n.name).join(' '), expected);
  checks++;
}

// 5e. A pivot is the same finger on the same fret
const pivotG = { frets: [-1, -1, 5, 4, 3, 3], fingers: [0, 0, 3, 2, 1, 1] };
const pivotD = { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] };
assert.notEqual(V.analyzeTransition(pivotG, pivotD).type, 'pivot', 'Finger 1 then finger 3 is not a pivot');
const pivotG4 = { frets: [3, 2, 0, 0, 3, 3], fingers: [2, 1, 0, 0, 3, 4] };
assert.equal(V.analyzeTransition(pivotG4, pivotD).type, 'pivot', 'Ring finger stays on string 2 fret 3');
checks += 2;

// 5f. Imported notebooks are cleaned: no markup, no broken entries
const cleaned = FA.app.cleanNotebook({
  favorites: ['0:maj', '0:"><img src=x>', '14:maj', '0:constructor', 7],
  notes: { '0:maj': 'ok', '0:nope': 'x', '7:maj': 3 },
  mastery: { '0:maj': { level: 99, nextDue: 'x' }, '7:maj': null },
  savedProgressions: [{ id: 'a', title: 'no steps' }, null, { steps: [{ rootPc: 0, qualityId: 'maj', role: '"><b>' }] }]
});
assert.equal(JSON.stringify(cleaned.favorites), '["0:maj"]');
assert.equal(JSON.stringify(cleaned.notes), '{"0:maj":"ok"}');
assert.equal(JSON.stringify(cleaned.mastery['0:maj']), `{"level":${Pr.MAX_LEVEL},"nextDue":0}`);
assert.equal(cleaned.savedProgressions.length, 1);
assert.equal(JSON.stringify(cleaned.savedProgressions[0].steps[0]), '{"rootPc":0,"qualityId":"maj","beats":4}');
assert.equal(Object.keys(FA.app.cleanNotebook({ hello: 1 })).length, 0);
checks += 6;
const records = FA.app.cleanNotebook({
  minuteRecords: {
    '7:maj|0:maj': { best: 42, runs: [{ n: 30, at: 5 }, null, { n: '"><b>', at: 'x' }] },
    '0:maj': { best: 3, runs: [] },
    '0:maj|0:nope': { best: 3, runs: [{ n: 3, at: 1 }] },
    '0:maj|9:m': { best: 1e9, runs: [{ n: 12, at: 1 }] }
  }
}).minuteRecords;
assert.equal(Object.keys(records).join(), '0:maj|7:maj,0:maj|9:m', 'Pairs are normalized, broken ones dropped');
assert.equal(JSON.stringify(records['0:maj|7:maj']), '{"best":42,"runs":[{"n":30,"at":5},{"n":0,"at":0}]}');
assert.equal(records['0:maj|9:m'].best, Pr.MINUTE_MAX);
const oddSteps = FA.app.cleanNotebook({
  savedProgressions: [{ steps: Array.from({ length: 40 }, (_, i) => ({ rootPc: i, qualityId: 'maj', beats: [2, 99, '4', -1, 16][i % 5] })) }]
}).savedProgressions[0].steps;
assert.equal(oddSteps.length, 16);
assert.equal(oddSteps.slice(0, 5).map((s) => s.beats).join(), '2,4,4,4,16');
checks += 5;
for (const prog of P.PROGRESSIONS) {
  const steps = P.resolveProgression(prog, 0, 0).map((s) => ({ rootPc: s.soundingRootPc, qualityId: s.qualityId, beats: s.beats }));
  const [saved] = FA.app.cleanNotebook({ savedProgressions: [{ id: 'p', title: prog.id, keyRootPc: 0, keyMode: prog.mode, capo: 0, steps }] }).savedProgressions;
  assert.equal(JSON.stringify(saved.steps), JSON.stringify(steps), `Saved progression altered: ${prog.id}`);
  checks++;
}

// 5g. Saved progressions keep tempo and rhythm; the key once glued to old titles is removed, never part of a real name
const [sp] = FA.app.cleanNotebook({ savedProgressions: [{ title: 'Folk cristallin (add9 & sus) (G Majeur)', bpm: 400, pattern: 'bossa', steps: [{ rootPc: 0, qualityId: 'maj' }] }] }).savedProgressions;
assert.equal(sp.title, 'Folk cristallin (add9 & sus)');
assert.equal(sp.bpm, 160);
assert.equal(sp.pattern, 'bossa');
checks += 3;
for (const prog of P.PROGRESSIONS) {
  for (const name of Object.values(prog.names)) {
    const [kept] = FA.app.cleanNotebook({ savedProgressions: [{ title: name, steps: [{ rootPc: 0, qualityId: 'maj' }] }] }).savedProgressions;
    assert.equal(kept.title, name);
    checks++;
  }
}

// 6. SVG Renderer sanity checks
const sampleVoicing = V.getBestVoicing(0, 'maj7', 'beginner');
const diff = V.compareWithParent(sampleVoicing);
assert.ok(diff && diff.parentName === 'C' && diff.deltas.length === 1, 'Expected Cmaj7 vs C diff to have 1 delta');
for (const mode of ['fingers', 'intervals', 'notes']) {
  for (const lefty of [false, true]) {
    const fbSvg = R.renderFretboardSVG({
      frets: sampleVoicing.frets,
      fingers: sampleVoicing.fingers,
      barre: sampleVoicing.barre,
      rootPc: 0,
      qualityId: 'maj7',
      displayMode: mode,
      showAllChordTones: true,
      diffData: diff,
      leftHanded: lefty
    });
    assert.ok(fbSvg.startsWith('<svg') && fbSvg.endsWith('</svg>'));
    const boxSvg = R.renderChordDiagramSVG(sampleVoicing, { size: 'hero', displayMode: mode, leftHanded: lefty });
    assert.ok(boxSvg.startsWith('<svg') && boxSvg.endsWith('</svg>'));
    checks += 2;
  }
}

// 7. i18n full key parity across FR, EN, ES, DE
function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const pathKey = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, pathKey));
    } else {
      keys.push(pathKey);
    }
  }
  return keys.sort();
}

const baseKeys = flattenKeys(I.LOCALES.fr);
for (const code of ['en', 'es', 'de']) {
  const otherKeys = flattenKeys(I.LOCALES[code]);
  const missing = baseKeys.filter((k) => !otherKeys.includes(k));
  const extra = otherKeys.filter((k) => !baseKeys.includes(k));
  assert.deepEqual(missing, [], `Locale "${code}" is missing keys: ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `Locale "${code}" has extra keys: ${extra.join(', ')}`);
  checks++;
}

// 8. Every (mode, style) combination has at least 1 progression
for (const mode of ['major', 'minor']) {
  for (const style of ['pop', 'folk', 'sad', 'blues', 'lofi', 'jazz', 'latin', 'epic', 'funk']) {
    const matches = P.getProgressions({ mode, style, level: 'advanced', includeAll: true });
    assert.ok(matches.length >= 1, `No progression for mode=${mode} style=${style}`);
    checks++;
  }
}

// 9. Smoke-test full UI rendering of every view across all 4 languages and 3 skill levels
const mockElements = {};
function makeEl(id) {
  return {
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    style: {},
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {},
    querySelectorAll() { return []; },
    querySelector() { return null; }
  };
}
['appHeader', 'appMain', 'mobileNav', 'toast'].forEach((id) => { mockElements[id] = makeEl(id); });
sandbox.document = {
  documentElement: { lang: 'fr', setAttribute() {} },
  readyState: 'complete',
  getElementById: (id) => mockElements[id] || null,
  querySelectorAll: () => [],
  querySelector: () => null,
  addEventListener() {}
};

for (const lang of ['fr', 'en', 'es', 'de']) {
  I.setLang(lang);
  for (const lv of ['beginner', 'intermediate', 'advanced']) {
    FA.app.state.level = lv;
    for (const tab of ['explorer', 'progressions', 'reverse', 'practice', 'notebook']) {
      FA.app.state.tab = tab;
      FA.app.state.stageMode = false;
      FA.app.render();
      assert.ok(mockElements.appHeader.innerHTML.length > 100, `Empty header for ${lang}/${lv}/${tab}`);
      assert.ok(mockElements.appMain.innerHTML.length > 200, `Empty main view for ${lang}/${lv}/${tab}`);
      assert.ok(!mockElements.appMain.innerHTML.includes('undefined'), `Found "undefined" text in ${lang}/${lv}/${tab}`);
      checks++;
    }
    // Also test stage mode & transitions subtab
    FA.app.state.tab = 'progressions';
    FA.app.state.stageMode = true;
    FA.app.render();
    assert.ok(mockElements.appMain.innerHTML.includes('stage-mode-overlay'));
    FA.app.state.stageMode = false;

    FA.app.state.tab = 'practice';
    FA.app.state.practiceSubTab = 'transitions';
    FA.app.render();
    assert.ok(mockElements.appMain.innerHTML.includes('transition-pair'));

    // Every practice screen and the custom progression: no missing value, no raw translation key
    const screen = (label, patch) => {
      Object.assign(FA.app.state, patch);
      FA.app.render();
      const html = mockElements.appMain.innerHTML;
      assert.ok(!/undefined|NaN|\b(common|practice|progressions|notebook)\.[a-z]+[A-Za-z]*\b|\{[a-z]+\}/.test(html), `Broken text in ${lang}/${lv}/${label}`);
      checks++;
      return html;
    };
    const minuteRecords = { '0:maj|7:maj': { best: 34, runs: [{ n: 20, at: 1 }, { n: 34, at: 2 }] } };
    for (const phase of ['idle', 'count', 'run', 'enter']) {
      screen(`minute ${phase}`, { practiceSubTab: 'minute', minuteRecords, minute: { phase, count: 3, startsAt: 0, endsAt: 0 } });
    }
    Object.assign(FA.app.state, { minute: { phase: 'idle', count: 0 }, minuteRecords: {}, practiceSubTab: 'flashcards' });
    for (const fcMode of ['play', 'diagram', 'ear']) {
      for (const deckMode of ['level', 'due', 'favorites', 'key']) {
        const fresh = { fcMode, deckMode, favorites: ['0:maj', '9:m', '2:7'], mastery: { '0:maj': { level: 2, nextDue: 0 } }, flashcardCurrent: null, quiz: null };
        screen(`${fcMode}/${deckMode}`, fresh);
        if (FA.app.state.quiz) screen(`${fcMode}/${deckMode} answered`, { quiz: Object.assign(FA.app.state.quiz, { picked: 0 }) });
        else screen(`${fcMode}/${deckMode} revealed`, { flashcardRevealed: true });
      }
    }
    const later = Date.now() + 3 * 86400000;
    const done = screen('nothing due', { fcMode: 'play', deckMode: 'favorites', mastery: { '0:maj': { level: 2, nextDue: later }, '9:m': { level: 4, nextDue: later }, '2:7': { level: 3, nextDue: later } }, flashcardCurrent: null });
    assert.ok(done.includes('fc-practice-more'), 'The day has an end');
    const custom = screen('custom progression', {
      tab: 'progressions', activeProgSource: 'custom', keyRootPc: 0, keyMode: 'major', capo: 0,
      customSteps: [{ rootPc: 0, qualityId: 'maj', beats: 3 }, { rootPc: 10, qualityId: '7', beats: 6 }, { rootPc: 5, qualityId: 'm', beats: 3 }]
    });
    assert.equal((custom.match(/data-prog-beat/g) || []).length, 3, 'A waltz shows three beats');
    assert.ok(custom.includes('bVII7') && custom.includes('role-borrowed'));
    checks += 3;

    // Printed sheets: same rules, and each screen that has one prints it
    const suite = { id: 'a', title: '<b>', keyRootPc: 9, keyMode: 'minor', capo: 2, bpm: null, pattern: null, steps: FA.app.state.customSteps };
    for (const [label, patch] of [
      ['custom', {}],
      ['preset', { activeProgSource: 'preset', capo: 3 }],
      ['chord', { tab: 'explorer', rootPc: 6, qualityId: 'm7b5', notes: { '6:m7b5': '<b>' } }],
      ['notebook', { tab: 'notebook', favorites: ['6:m7b5', '0:maj'], savedProgressions: [suite] }],
      ['empty notebook', { favorites: [], savedProgressions: [] }]
    ]) {
      Object.assign(FA.app.state, patch);
      const { title, html } = FA.app.getPrintSheet();
      assert.ok(title && !/undefined|NaN|<b>|\b(common|explorer|shapes|qualities|progressions|notebook)\.[a-z]+[A-Za-z0-9]*\b|\{[a-z]+\}/i.test(html), `Broken sheet in ${lang}/${lv}/${label}`);
      checks++;
    }
    FA.app.state.tab = 'practice';
    assert.equal(FA.app.getPrintSheet(), null);
    Object.assign(FA.app.state, { capo: 0, notes: {}, rootPc: 0, qualityId: 'maj' });
    Object.assign(FA.app.state, { activeProgSource: 'preset', customSteps: [], mastery: {}, favorites: [], deckMode: 'level', fcMode: 'play', flashcardCurrent: null });
    checks += 2;
  }
}

// 10. DSP Guitar Synth verification: zero NaNs, clean headroom, & sub-5-cent pitch accuracy across neck!
const A = FA.audio;
const SR = 48000;

function estimateFreqAutocorr(samples, sr, expectedFreq) {
  // Analyze steady sustained body starting after 50ms transient
  const start = Math.floor(sr * 0.05);
  const winLen = Math.floor(sr * 0.06);
  const expectedLag = sr / expectedFreq;
  const minLag = Math.max(10, Math.floor(expectedLag * 0.92));
  const maxLag = Math.ceil(expectedLag * 1.08);
  const corr = new Map();
  let bestLag = minLag;
  let bestVal = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < winLen; i++) {
      sum += samples[start + i] * samples[start + i + lag];
    }
    corr.set(lag, sum);
    if (sum > bestVal) {
      bestVal = sum;
      bestLag = lag;
    }
  }
  // Parabolic interpolation around bestLag for sub-sample precision
  const y0 = corr.get(bestLag - 1) ?? bestVal;
  const y1 = bestVal;
  const y2 = corr.get(bestLag + 1) ?? bestVal;
  const denom = y0 - 2 * y1 + y2;
  const shift = denom !== 0 ? 0.5 * (y0 - y2) / denom : 0;
  return sr / (bestLag + shift);
}

for (const voice of A.VALID_TONES) {
  for (const midi of [40, 52, 64, 71, 76]) {
    const samples = A.synthesizeStringSamples(midi, SR, voice);
    assert.ok(samples.length > SR * 2, `Short buffer for ${voice}:${midi}`);
    let maxAbs = 0;
    for (let i = 0; i < samples.length; i++) {
      const v = samples[i];
      assert.ok(Number.isFinite(v), `Non-finite DSP sample in ${voice}:${midi}`);
      const a = Math.abs(v);
      if (a > maxAbs) maxAbs = a;
    }
    assert.ok(maxAbs > 0.04 && maxAbs <= 1.0, `Unexpected peak amplitude ${maxAbs} in ${voice}:${midi}`);

    const targetHz = A.midiToFreq(midi);
    const measuredHz = estimateFreqAutocorr(samples, SR, targetHz);
    const centsErr = Math.abs(1200 * Math.log2(measuredHz / targetHz));
    assert.ok(
      centsErr < 2.0,
      `Tuning error too high for ${voice} MIDI ${midi}: expected ${targetHz.toFixed(2)}Hz, got ${measuredHz.toFixed(2)}Hz (${centsErr.toFixed(2)} cents)`
    );
    checks += 2;
  }
}

// 10b. Roman numerals: the general rule agrees with the scale tables and with every progression of the library
for (const mode of ['major', 'minor']) {
  for (const sevenths of [false, true]) {
    for (const ch of T.getDiatonicChords(2, mode, sevenths)) {
      assert.deepEqual({ ...T.describeDegree(ch.rootPc, ch.qualityId, 2, mode) }, { roman: ch.roman, role: ch.role });
      checks++;
    }
  }
}
for (const prog of P.PROGRESSIONS) {
  for (const s of prog.steps) {
    assert.deepEqual({ ...T.describeDegree(s.semi, s.quality, 0, prog.mode) }, { roman: s.roman, role: s.role }, prog.id);
    checks++;
  }
}
assert.equal(T.describeDegree(10, '7', 0, 'major').roman, 'bVII7');
assert.equal(T.describeDegree(2, '7', 0, 'major').role, 'borrowed');
checks += 2;

// 10c. Chord lengths: 12-bar blues, shared bars, waltz
const barsOf = (id) => P.resolveProgression(P.PROGRESSIONS.find((p) => p.id === id), 0, 0).reduce((n, s) => n + s.beats, 0) / 4;
assert.equal(barsOf('blues-12'), 12);
assert.equal(barsOf('blues-12-minor'), 12);
const folk = P.STRUM_PATTERNS.folk;
const shared = A.buildLoopTimeline([{ beats: 2 }, { beats: 2 }, { beats: 4 }], folk);
assert.equal(shared.barLength, 4);
assert.equal(shared.beats.map((b) => b.beatInBar).join(''), '01230123');
assert.equal(shared.beats[2].events[0].offset, 0, 'A chord change is struck even where the pattern rests');
assert.equal(shared.beats[2].events[0].type, 'down');
assert.equal(shared.beats[6].events.length, 1, 'The pattern keeps its rest inside a chord');
const waltz = A.buildLoopTimeline([{ beats: 3 }, { beats: 6 }], folk);
assert.equal(waltz.barLength, 3);
assert.equal(waltz.beats.map((b) => b.beatInBar).join(''), '012012012');
checks += 9;

// 10d. The metronome stays exactly in time when timers fire late (busy page), with a virtual clock
{
  let nowMs = 0;
  let queue = [];
  let nextId = 1;
  const started = [];
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({
    gain: param(), frequency: param(), Q: param(), pan: param(), delayTime: param(), threshold: param(), knee: param(),
    ratio: param(), attack: param(), release: param(), connect() {}, stop() { this.stopped = true; },
    start(at) { started.push({ at, now: nowMs / 1000, click: !this.buffer, node: this }); }
  });
  sandbox.AudioContext = class {
    constructor() {
      this.sampleRate = 8000;
      this.state = 'running';
      this.destination = {};
      for (const k of ['Gain', 'Convolver', 'BiquadFilter', 'Delay', 'Oscillator', 'DynamicsCompressor', 'StereoPanner', 'BufferSource']) this[`create${k}`] = node;
    }
    get currentTime() { return nowMs / 1000; }
    createBuffer(ch, len) { const data = Array.from({ length: ch }, () => new Float32Array(len)); return { getChannelData: (c) => data[c] }; }
  };
  const real = [sandbox.setTimeout, sandbox.clearTimeout];
  let seed = 7;
  const lateness = () => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000 * 110; // up to 110 ms late
  sandbox.setTimeout = (fn, ms) => { queue.push({ id: nextId, at: nowMs + ms + lateness(), fn }); return nextId++; };
  sandbox.clearTimeout = (id) => { queue = queue.filter((q) => q.id !== id); };
  const run = (ms) => {
    const end = nowMs + ms;
    for (;;) {
      queue.sort((x, y) => x.at - y.at);
      if (!queue.length || queue[0].at > end) break;
      const q = queue.shift();
      nowMs = q.at;
      q.fn();
    }
    nowMs = end;
  };

  const C = V.getBestVoicing(0, 'maj', 'beginner');
  const G = V.getBestVoicing(7, 'maj', 'beginner');
  const seen = [];
  A.playClick(true, 0); // builds the audio graph, whose chorus also starts an oscillator
  started.length = 0;
  A.startTransitionMetronome(C, G, { bpm: 100, beatsPerChord: 4, countIn: 4, onBeat: (b) => seen.push(b) });
  run(60000);
  const clicks = started.filter((s) => s.click).map((s) => s.at);
  assert.ok(clicks.length >= 99, `Expected about 100 clicks in a minute, got ${clicks.length}`);
  clicks.forEach((at, i) => assert.ok(Math.abs(at - clicks[0] - i * 0.6) < 1e-6, `Click ${i} drifted`));
  assert.ok(started.every((s) => s.at >= s.now), 'A sound was planned in the past');
  assert.equal(seen.slice(0, 13).map((b) => b.chord).join(), '-1,-1,-1,-1,0,0,0,0,1,1,1,1,0');
  // The strum is humanized by up to 2 ms
  assert.ok(Math.abs(started.filter((s) => !s.click)[0].at - clicks[4]) <= 0.002, 'The first chord falls right after the count-in');
  const pending = started.filter((s) => s.at > nowMs / 1000);
  A.stopAll();
  assert.ok(pending.length > 0 && pending.every((s) => s.node.stopped), 'Stop must cancel what is already planned');
  assert.equal(queue.length, 0, 'Stop must clear every timer');
  checks += 6 + clicks.length;

  // Speed trainer: +5 BPM every 4 round trips, up to its limit
  started.length = 0;
  let bpm = 0;
  A.startTransitionMetronome(C, G, { bpm: 120, beatsPerChord: 2, ramp: { step: 5, max: 130 }, onBeat: (b) => { bpm = b.bpm; } });
  run(60000);
  A.stopAll();
  const times = started.filter((s) => s.click).map((s) => s.at);
  const gap = (i) => Math.round(60 / (times[i + 1] - times[i]));
  assert.deepEqual([gap(0), gap(15), gap(16), gap(31), gap(32), gap(80)], [120, 120, 125, 125, 130, 130]);
  assert.equal(bpm, 130);
  checks += 2;

  // Progression loop: count-in, chord lengths, tempo change without restart
  const steps = [];
  started.length = 0;
  A.startProgressionLoop([{ frets: C.frets, beats: 2 }, { frets: G.frets, beats: 6 }], { bpm: 120, pattern: 'pop', countIn: true, onBeat: (b) => steps.push(b) });
  run(5900);
  assert.equal(steps.slice(0, 12).map((b) => (b.countIn !== undefined ? 'c' : b.step)).join(''), 'cccc00111111');
  A.setLoopBpm(60);
  const before = steps.length;
  run(4000);
  assert.ok(steps.length - before >= 3 && steps.length - before <= 6, 'The new tempo applies to the running loop');
  A.stopAll();
  assert.equal(A.isPlaying(), false);
  checks += 3;
  [sandbox.setTimeout, sandbox.clearTimeout] = real;
  delete sandbox.AudioContext;
}

// 10e. Spaced repetition: reviews are due from midnight, further apart each time, and the day has an end
{
  const evening = new Date(2026, 0, 10, 22, 30).getTime();
  const DAY = 24 * 3600 * 1000;
  let e = Pr.rate(undefined, 1, evening);
  assert.equal(e.level, 1);
  assert.equal(new Date(e.nextDue).getTime(), new Date(2026, 0, 11).getTime());
  assert.equal(Pr.rate(undefined, 2, evening).level, 2);
  assert.equal(Pr.rate(undefined, 0, evening).nextDue, evening);
  const gaps = [];
  for (let i = 0; i < 7; i++) {
    const next = Pr.rate(e, 2, e.nextDue);
    gaps.push(Math.round((next.nextDue - e.nextDue) / DAY));
    e = next;
  }
  assert.deepEqual(gaps, [3, 7, 16, 35, 90, 90, 90]);
  assert.equal(Pr.rate(e, 1, evening).level, e.level, 'Shaky keeps the level');
  assert.equal(Pr.rate(e, 0, evening).level, 0);
  const keys = ['a', 'b', 'c'];
  const mastery = { a: { level: 2, nextDue: evening - 1 }, b: { level: 3, nextDue: evening + DAY } };
  assert.deepEqual({ ...Pr.deckStats(keys, mastery, evening) }, { total: 3, due: 1, fresh: 1, mastered: 1, nextDue: evening + DAY });
  assert.equal(Pr.pickCard(keys, mastery, { now: evening }), 'a', 'Reviews come before new chords');
  assert.equal(Pr.pickCard(keys, mastery, { now: evening, exclude: 'a' }), 'c');
  mastery.c = { level: 1, nextDue: evening + DAY };
  assert.equal(Pr.pickCard(keys, mastery, { now: evening, exclude: 'a' }), 'a', 'A forgotten chord comes back even when it is the only one left');
  mastery.a.nextDue = evening + DAY;
  assert.equal(Pr.pickCard(keys, mastery, { now: evening }), null);
  assert.ok(keys.includes(Pr.pickCard(keys, mastery, { now: evening, free: true })));
  checks += 13;
}

// 10f. Quizzes always have one right answer
{
  const pcs = (c) => T.QUALITY_MAP[c.qualityId].intervals.map((iv) => (c.rootPc + iv) % 12).sort((a, b) => a - b).join();
  const deck = [{ rootPc: 0, qualityId: '6' }, { rootPc: 9, qualityId: 'm7' }, { rootPc: 0, qualityId: 'dim7' }, { rootPc: 2, qualityId: 'sus4' }, { rootPc: 4, qualityId: 'aug' }];
  for (let i = 0; i < 400; i++) {
    const level = ['beginner', 'intermediate', 'advanced'][i % 3];
    for (const [question, size] of [[Pr.earQuestion(level), level === 'beginner' ? 3 : 4], [Pr.diagramQuestion(deck), 4]]) {
      assert.equal(question.choices.length, size);
      assert.equal(question.choices.filter((c) => pcs(c) === pcs(question.answer)).length, 1);
    }
  }
  assert.equal(Pr.diagramQuestion([]), null);
  checks += 801;
}

// 10g. One-minute changes: one record per pair, whichever chord comes first
assert.equal(Pr.pairKey('7:maj', '0:maj'), Pr.pairKey('0:maj', '7:maj'));
let rec = null;
for (const n of [20, 34, 28, 9999, -4]) rec = Pr.addMinuteRun(rec, n, 1);
assert.equal(rec.best, Pr.MINUTE_MAX);
assert.equal(rec.runs.map((r) => r.n).join(), `20,34,28,${Pr.MINUTE_MAX},0`);
for (const list of Object.values(Pr.SUGGESTED_PAIRS)) {
  for (const pair of list) {
    const [a, b] = pair.split('|');
    assert.equal(Pr.pairKey(a, b), pair, `Suggested pair is not normalized: ${pair}`);
    for (const k of [a, b]) assert.ok(T.QUALITY_MAP[k.split(':')[1]]);
    checks++;
  }
}
checks += 3;

// 10g-bis. Printed chord charts: every beat has its place, long chords are held
{
  const chart = (lengths, barLength) => P.layoutBars(lengths.map((beats) => ({ beats })), barLength).map((bar) => bar.map((p) => (p.held ? '%' : p.step) + ':' + p.beats).join(' ')).join(' | ');
  assert.equal(chart([4, 2, 2, 8, 3, 1], 4), '0:4 | 1:2 2:2 | 3:4 | %:4 | 4:3 5:1');
  assert.equal(chart([2, 6], 4), '0:2 1:2 | %:4');
  assert.equal(chart([3, 6], 3), '0:3 | 1:3 | %:3');
  assert.equal(chart([2], 4), '0:2');
  for (const prog of P.PROGRESSIONS) {
    const beats = P.layoutBars(prog.steps, 4).flat().reduce((sum, part) => sum + part.beats, 0);
    assert.equal(beats, prog.steps.reduce((sum, st) => sum + (st.beats || 4), 0));
    checks++;
  }
  const blues = P.PROGRESSIONS.find((prog) => prog.id === 'blues-12');
  assert.equal(P.layoutBars(blues.steps, 4).length, 12);
  checks += 5;
}

// 10h. Links: every chord, and every progression in every key, survives the round trip
{
  const plain = (v) => JSON.parse(JSON.stringify(v)); // objects built inside the sandbox have other prototypes
  const safe = /^#[A-Za-z0-9=&%.-]+$/;
  for (let rootPc = 0; rootPc < 12; rootPc++) {
    for (const q of T.QUALITIES) {
      for (const v of V.getVoicings(rootPc, q.id)) {
        const frets = V.fretsCode(v.frets);
        const hash = L.chordHash({ rootPc, qualityId: q.id, frets });
        assert.match(hash, safe);
        assert.deepEqual(plain(L.parseHash(hash)), { tab: 'explorer', chord: { rootPc, qualityId: q.id, beats: 4, frets } });
        checks++;
      }
      assert.equal(L.parseHash(L.chordHash({ rootPc, qualityId: q.id })).chord.frets, undefined);
      checks++;
    }
  }

  const titles = ['', 'Été à la plage (n°2) — « C & G » 100 % #1', "L'été ~ don't *stop*! _x_", '夏 🎸', '<img src=x onerror=alert(1)>'];
  for (const prog of P.PROGRESSIONS) {
    for (let key = 0; key < 12; key++) {
      const suite = {
        title: titles[key % titles.length], keyRootPc: key, keyMode: prog.mode, capo: key % 5, bpm: 60 + key, pattern: prog.pattern,
        steps: P.resolveProgression(prog, key, 0).map((st, i) => ({ rootPc: st.soundingRootPc, qualityId: st.qualityId, beats: st.beats || 4, ...(i === 1 ? { frets: 'x02x1a' } : {}) }))
      };
      const hash = L.progressionHash(suite);
      assert.match(hash, safe);
      const read = L.parseHash(hash).progression;
      const back = plain(FA.app.cleanNotebook({ savedProgressions: [read] }).savedProgressions[0]);
      delete back.id;
      assert.deepEqual(back, plain(suite));
      checks += 2;
    }
  }

  // Cut anywhere, a link opens the right chords or is refused: never another progression
  const suite = { title: 'Été', keyRootPc: 9, keyMode: 'minor', capo: 2, bpm: 84, pattern: 'folk', steps: [{ rootPc: 9, qualityId: 'm7', beats: 2 }, { rootPc: 2, qualityId: '7', beats: 16 }, { rootPc: 4, qualityId: 'maj', beats: 4, frets: '022100' }] };
  const whole = L.progressionHash(suite);
  for (let cut = 1; cut < whole.length; cut++) {
    const route = L.parseHash(whole.slice(0, cut));
    if (route && route.progression) {
      assert.deepEqual(plain(route.progression.steps), suite.steps.map((st) => ({ ...st })), `Cut at ${cut}: ${whole.slice(0, cut)}`);
      assert.ok(cut >= whole.indexOf('&key=A') + 6);
    } else assert.ok(route === null || route.broken);
    checks++;
  }
  for (const bad of ['', '#', '#x', '#appMain', '#progression', '#explorer=1']) assert.equal(L.parseHash(bad), null);
  for (const bad of ['#chord=', '#chord=H-maj', '#chord=Fb-maj', '#progression=C-maj.&key=C', '#progression=C-maj&key=X', '#progression=&key=C']) assert.equal(L.parseHash(bad).broken, true, bad);
  for (const tab of ['explorer', 'progressions', 'reverse', 'practice', 'notebook']) assert.deepEqual(plain(L.parseHash(L.tabHash(tab))), { tab });
  checks += 17;

  // Opening one: unsaved work goes to the notebook, the same link twice does not, hostile values are bounded
  const st = FA.app.state;
  Object.assign(st, { activeProgSource: 'custom', customTitle: 'Brouillon', customSteps: [{ rootPc: 0, qualityId: 'maj', beats: 4 }], savedProgressions: [], keyRootPc: 0, keyMode: 'major', capo: 0, progVoicingOverrides: {}, level: 'advanced' });
  const open = (hash) => FA.app.openSharedSuite(L.parseHash(hash).progression);
  open(whole);
  assert.equal(st.savedProgressions.length, 1);
  assert.equal(st.savedProgressions[0].title, 'Brouillon');
  assert.equal(st.customTitle, 'Été');
  assert.equal(st.customSteps.length, 3);
  assert.equal(st.capo, 2);
  open(whole);
  assert.equal(st.savedProgressions.length, 1, 'The same link opened again must not fill the notebook');
  open('#progression=C-maj-99&key=C&capo=99&bpm=9999&rhythm=nope&title=%3Cb%3E');
  assert.equal(st.capo, 9);
  assert.equal(st.bpm, 160);
  assert.equal(st.customSteps[0].beats, 4);
  FA.app.render();
  assert.ok(!mockElements.appMain.innerHTML.includes('<b>'), 'A shared title is text, not HTML');
  const before = JSON.stringify(st.customSteps);
  for (const bad of ['#progression=C-nope&key=C', `#progression=${Array(17).fill('C-maj').join('.')}&key=C`]) open(bad);
  assert.equal(JSON.stringify(st.customSteps), before, 'A link with an unknown chord or too many steps changes nothing');

  // The position chosen for a step travels with it, capo included
  Object.assign(st, { savedProgressions: [], capo: 3, keyRootPc: 7, customSteps: [{ rootPc: 7, qualityId: 'maj', beats: 4 }, { rootPc: 0, qualityId: 'maj', beats: 4 }], progVoicingOverrides: { 1: 2 } });
  const sent = plain(FA.app.currentSuite());
  assert.equal(sent.steps[0].frets, undefined);
  assert.ok(sent.steps[1].frets);
  st.progVoicingOverrides = {};
  open(L.progressionHash(sent));
  assert.deepEqual(plain(st.progVoicingOverrides), { 1: 2 });
  assert.deepEqual(plain(FA.app.currentSuite()), sent);
  Object.assign(st, { activeProgSource: 'preset', customSteps: [], customTitle: '', customKey: null, savedProgressions: [], progVoicingOverrides: {}, capo: 0, keyRootPc: 0, keyMode: 'major', level: 'beginner', tab: 'explorer' });
  checks += 15;
}

// 10i. Offline copy: the real sw.js, with a fake network and a fake storage
{
  const HOME = 'https://example.test/FretAtlas/';
  const site = new Map(); // address -> bytes, as deployed
  const deploy = (rel, bytes) => site.set(HOME + rel, bytes);
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel));
  const html = read('index.html').toString();
  deploy('', html);
  const linked = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), (m) => m[1]);
  const fonts = Array.from(read('css/styles.css').toString().matchAll(/url\('\.\.\/([^']+)'\)/g), (m) => m[1]);
  assert.equal(fonts.length, 2);
  for (const rel of [...linked, ...fonts]) {
    assert.ok(!/^[a-z]+:/i.test(rel), `index.html depends on another site: ${rel}`);
    deploy(rel, read(rel));
  }
  for (const rel of scripts) assert.ok(linked.includes(rel), `Tested but not loaded by index.html: ${rel}`);
  for (const icon of JSON.parse(read('manifest.json')).icons) assert.ok(read(icon.src).length > 0);

  let online = true;
  let failOn = '';
  const asked = [];
  const fetch = async (request) => {
    const url = typeof request === 'string' ? request : request.url;
    asked.push(url);
    if (!online) throw new TypeError('Failed to fetch');
    const body = site.get(url.split(/[?#]/)[0]);
    return url === failOn || body === undefined ? new Response('no', { status: 404 }) : new Response(body, { headers: { 'Cache-Control': 'max-age=600' } }); // as GitHub Pages does
  };
  const store = new Map();
  let quota = Infinity;
  const caches = {
    keys: async () => [...store.keys()],
    delete: async (name) => store.delete(name),
    open: async (name) => {
      if (!store.has(name)) store.set(name, new Map());
      const kept = store.get(name);
      return {
        keys: async () => [...kept.keys()],
        match: async (url) => (kept.has(url) ? new Response(kept.get(url)) : undefined),
        put: async (url, res) => {
          if (quota-- <= 0) throw new Error('QuotaExceededError');
          assert.equal(res.headers.get('Cache-Control'), 'no-cache', 'The browser would mix old and new scripts after an update');
          kept.set(url, Buffer.from(await res.arrayBuffer()));
        }
      };
    }
  };
  let clock = 1000;
  const on = {};
  const worker = { registration: { scope: HOME }, addEventListener: (type, fn) => { on[type] = fn; }, skipWaiting: async () => {} };
  vm.runInNewContext(read('sw.js').toString(), { self: worker, caches, fetch, URL, Headers, Response, Map, Array, Promise, Error, Date: { now: () => ++clock } }, { filename: 'sw.js' });
  const fire = async (type, event) => {
    let result;
    on[type]({ waitUntil: (p) => { result = p; }, respondWith: (p) => { result = p; }, ...event });
    return result;
  };
  const load = async (rel, method = 'GET') => {
    const res = await fire('fetch', { request: { url: HOME + rel, method } });
    return res && Buffer.from(await res.arrayBuffer()).toString();
  };
  const check = async () => {
    const said = [];
    await fire('message', { data: 'check', source: { postMessage: (m) => said.push(m) } });
    return said.join();
  };
  store.set('autre-projet', new Map([['x', Buffer.from('x')]]));

  await fire('install');
  asked.length = 0;
  online = false;
  for (const rel of [...linked, ...fonts]) assert.equal(await load(rel), read(rel).toString(), `Missing offline: ${rel}`);
  for (const rel of ['', 'index.html', '?offline#chord=C-maj', 'js/app.js?v=2']) assert.ok(await load(rel));
  assert.equal(asked.length, 0, 'The offline copy must not need the network');
  assert.equal(await load('', 'POST'), undefined);
  assert.equal(await check(), '', 'Offline, the copy stays as it is');
  assert.equal(await load(''), html);

  online = true;
  assert.equal(await check(), '', 'Nothing new to announce');
  assert.equal([...store.keys()].length, 2);
  deploy('js/theory.js', '// new');
  failOn = `${HOME}js/app.js`;
  assert.equal(await check(), '');
  assert.notEqual(await load('js/theory.js'), '// new', 'Half a deployment must not be kept');
  failOn = '';
  quota = 3;
  assert.equal(await check(), '');
  assert.notEqual(await load('js/theory.js'), '// new', 'Storage full: the complete copy keeps being served');
  quota = Infinity;
  assert.equal(await check(), 'updated');
  online = false;
  assert.equal(await load('js/theory.js'), '// new');
  online = true;
  deploy('', '<html>Hotel Wi-Fi: please sign in</html>');
  assert.equal(await check(), '');
  assert.equal(await load(''), html, 'A sign-in page must not replace the app');
  assert.equal([...store.keys()].length, 2, 'Older copies are removed, other projects are left alone');
  assert.ok(store.has('autre-projet'));
  checks += 20 + linked.length * 2 + fonts.length * 2 + scripts.length;
}

// 11. Verify audio popover, finger spotlight & progression optimizer render cleanly
FA.app.state.audioMenuOpen = true;
FA.app.state.tab = 'explorer';
FA.app.state.highlightFinger = 1;
FA.app.render();
assert.ok(mockElements.appHeader.innerHTML.includes('audio-popover'));
assert.ok(mockElements.appMain.innerHTML.includes('finger-guide-row'));
FA.app.state.audioMenuOpen = false;
FA.app.state.highlightFinger = 0;

FA.app.state.tab = 'progressions';
FA.app.optimizeProgressionVoicings();
assert.ok(mockElements.appMain.innerHTML.includes('rhythm-strip'));
checks += 3;

console.log(`ALL TESTS PASSED! (${checks} assertions, ${totalVoicings} validated voicings across ${12 * T.QUALITIES.length} chords, ${P.PROGRESSIONS.length} progressions, 3 DSP voices verified, 4 locales)`);
