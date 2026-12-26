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
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const scripts = [
  'js/i18n.js',
  'js/theory.js',
  'js/voicings.js',
  'js/progressions.js',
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
    FA.app.state.practiceSubTab = 'flashcards';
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
