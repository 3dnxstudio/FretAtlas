/* FretAtlas — Main Application Controller & Studio UI Views (V2) */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;
  const V = FA.voicings;
  const P = FA.progressions;
  const Pr = FA.practice;
  const L = FA.links;
  const A = FA.audio;
  const R = FA.renderers;
  const I = FA.i18n;
  const t = I.t;
  const ic = R.icon;

  const STORAGE_KEY = 'fretatlas_state_v1';
  const MAX_STEPS = 16;
  const TITLE_MAX = 80;
  const TRANS_BPM_MAX = 140;
  const TRANS_RAMPS = [0, 2, 5];
  // What the notebook exports and imports, and everything kept between visits
  const NOTEBOOK_KEYS = ['favorites', 'notes', 'mastery', 'savedProgressions', 'minuteRecords'];
  const PERSISTED_KEYS = [
    ...NOTEBOOK_KEYS,
    'level', 'theme', 'leftHanded', 'displayMode', 'showAllChordTones', 'compareBase', 'rootPc', 'qualityId', 'recentChords',
    'keyRootPc', 'keyMode', 'capo', 'useSevenths', 'bpm', 'pattern', 'progCountIn', 'selectedProgId', 'activeProgSource',
    'customSteps', 'customTitle', 'customKey',
    'practiceSubTab', 'deckMode', 'fcMode', 'quizScore',
    'transitionA', 'transitionB', 'transitionBpm', 'transitionBeats', 'transitionRamp', 'transitionCountIn'
  ];

  const state = {
    tab: 'explorer',
    level: 'beginner',
    theme: 'dark',
    leftHanded: false,
    displayMode: 'fingers',
    showAllChordTones: false,
    compareBase: true,
    showAllQualities: false,
    showAllVoicings: false,
    audioMenuOpen: false,

    // Explorer
    rootPc: 0,
    qualityId: 'maj',
    voicingIdx: 0,
    searchQuery: '',
    recentChords: ['0:maj', '7:maj', '9:m', '5:maj7'],
    highlightFinger: 0,

    // Progressions
    keyRootPc: 7,
    keyMode: 'major',
    capo: 0,
    useSevenths: false,
    styleFilter: 'all',
    selectedProgId: 'pop-axis',
    activeProgSource: 'preset',
    bpm: 104,
    pattern: 'folk',
    progCountIn: false,
    customTitle: '',
    customKey: null, // key the custom progression was written in
    progVoicingOverrides: {},
    customSteps: [],
    builderChord: { rootPc: 0, qualityId: 'maj' },
    stageMode: false,
    playingStepIdx: -1,
    playingBeatIdx: -1,
    playingStepProgress: 0,

    // Reverse Finder
    reverseFrets: [-1, 3, 2, 0, 1, 0],

    // Practice
    practiceSubTab: 'flashcards', // 'flashcards' | 'transitions' | 'minute'
    deckMode: 'level',
    fcMode: 'play', // 'play' | 'diagram' | 'ear'
    quiz: null,
    quizScore: { diagram: { streak: 0, best: 0 }, ear: { streak: 0, best: 0 } },
    flashcardFree: false, // keep going once the day's reviews are done
    flashcardCurrent: null,
    flashcardRevealed: false,
    flashcardHint: false,
    transitionA: { rootPc: 7, qualityId: 'maj', voicingIdx: 0 },
    transitionB: { rootPc: 0, qualityId: 'maj', voicingIdx: 0 },
    transitionBpm: 76,
    transitionBeats: 4,
    transitionRamp: 0,
    transitionCountIn: true,
    transitionLiveBpm: 0, // tempo reached by the running speed-up
    transitionBar: -1,
    transitionBeat: -1,
    minute: { phase: 'idle', count: 0 }, // 'idle' | 'count' | 'run' | 'enter'
    minuteRecords: {},

    // Notebook
    favorites: ['0:maj', '7:maj', '2:maj', '9:m', '4:m'],
    notes: {},
    mastery: {},
    savedProgressions: []
  };

  function esc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function chordKey(rootPc, qualityId) {
    return `${T.normalizePc(rootPc)}:${qualityId}`;
  }

  function parseChordKey(key) {
    const [r, q] = String(key).split(':');
    return { rootPc: parseInt(r, 10) || 0, qualityId: q || 'maj' };
  }

  // Notebook data comes from a user file or localStorage: keep only well-formed entries
  function isKnownQuality(qualityId) {
    return Object.prototype.hasOwnProperty.call(T.QUALITY_MAP, qualityId);
  }

  function isKnownPattern(key) {
    return Object.prototype.hasOwnProperty.call(P.STRUM_PATTERNS, key);
  }

  function cleanBpm(value) {
    const bpm = Math.round(Number(value));
    return bpm > 0 ? Math.max(56, Math.min(160, bpm)) : null;
  }

  function cleanChordKeys(list) {
    return Array.from(new Set(list)).filter((key) => {
      const m = /^(\d{1,2}):(\w+)$/.exec(key);
      return !!m && Number(m[1]) < 12 && isKnownQuality(m[2]);
    });
  }

  // Degree and role are not stored: they follow from the key (see T.describeDegree)
  function cleanSteps(list) {
    return (Array.isArray(list) ? list : [])
      .filter((s) => s && Number.isInteger(s.rootPc) && isKnownQuality(s.qualityId))
      .map((s) => {
        const step = {
          rootPc: T.normalizePc(s.rootPc),
          qualityId: s.qualityId,
          beats: Number.isInteger(s.beats) && s.beats >= 1 && s.beats <= 16 ? s.beats : 4
        };
        // Position chosen for a saved or shared step (V.fretsCode)
        if (/^[0-9a-ox]{6}$/.test(s.frets)) step.frets = s.frets;
        return step;
      })
      .slice(0, MAX_STEPS);
  }

  function cleanNotebook(data) {
    const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    const out = {};
    if (Array.isArray(data.favorites)) out.favorites = cleanChordKeys(data.favorites);
    if (isObj(data.notes)) {
      out.notes = {};
      cleanChordKeys(Object.keys(data.notes)).forEach((k) => {
        if (typeof data.notes[k] === 'string') out.notes[k] = data.notes[k];
      });
    }
    if (isObj(data.mastery)) {
      out.mastery = {};
      cleanChordKeys(Object.keys(data.mastery)).forEach((k) => {
        const m = data.mastery[k] || {};
        out.mastery[k] = {
          level: Math.max(0, Math.min(Pr.MAX_LEVEL, Math.round(Number(m.level)) || 0)),
          nextDue: Number(m.nextDue) || 0
        };
      });
    }
    if (isObj(data.minuteRecords)) {
      out.minuteRecords = {};
      Object.keys(data.minuteRecords).forEach((key) => {
        const pair = cleanChordKeys(key.split('|'));
        const rec = data.minuteRecords[key];
        if (pair.length !== 2 || !isObj(rec) || !Array.isArray(rec.runs)) return;
        const cleaned = rec.runs.filter(isObj).reduce((acc, r) => Pr.addMinuteRun(acc, r.n, Number(r.at) || 0), null);
        // The record itself may be older than the last runs kept
        if (cleaned) out.minuteRecords[Pr.pairKey(...pair)] = { best: Math.max(cleaned.best, Pr.addMinuteRun(null, rec.best, 0).best), runs: cleaned.runs };
      });
    }
    if (Array.isArray(data.savedProgressions)) {
      out.savedProgressions = data.savedProgressions
        .filter(isObj)
        .map((sp, i) => ({
          id: String(sp.id || `sp_import_${i}`),
          // Older saves glued the key to the title: "Campfire Acoustic (G Major)"
          title: String(sp.title || '').replace(/ \([A-G][#b]? [^()]+\)$/, '').slice(0, TITLE_MAX),
          keyRootPc: T.normalizePc(Math.round(Number(sp.keyRootPc)) || 0),
          keyMode: sp.keyMode === 'minor' ? 'minor' : 'major',
          capo: Math.max(0, Math.min(9, Math.round(Number(sp.capo)) || 0)),
          bpm: cleanBpm(sp.bpm),
          pattern: isKnownPattern(sp.pattern) ? sp.pattern : null,
          steps: cleanSteps(sp.steps)
        }))
        .filter((sp) => sp.steps.length > 0);
    }
    return out;
  }

  function recordRecentChord(rootPc, qualityId) {
    const k = chordKey(rootPc, qualityId);
    state.recentChords = [k, ...state.recentChords.filter((x) => x !== k)].slice(0, 6);
  }

  function loadPersistedState() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      PERSISTED_KEYS.forEach((k) => {
        if (saved[k] !== undefined) state[k] = saved[k];
      });
      Object.assign(state, cleanNotebook(state));
      state.customSteps = cleanSteps(state.customSteps);
      state.recentChords = cleanChordKeys(Array.isArray(state.recentChords) ? state.recentChords : []);
      state.bpm = cleanBpm(state.bpm) || 104;
      if (!isKnownPattern(state.pattern)) state.pattern = 'folk';
      if (state.activeProgSource !== 'custom' || !state.customSteps.length) state.activeProgSource = 'preset';
      state.customTitle = String(state.customTitle || '');
      if (!state.customKey || !Number.isInteger(state.customKey.rootPc)) state.customKey = null;
      cleanPracticeSettings();
    } catch (_) {}
  }

  function cleanPracticeSettings() {
    const oneOf = (key, allowed) => {
      if (!allowed.includes(state[key])) state[key] = allowed[0];
    };
    oneOf('practiceSubTab', ['flashcards', 'transitions', 'minute']);
    oneOf('deckMode', ['level', 'due', 'favorites', 'key']);
    oneOf('fcMode', ['play', 'diagram', 'ear']);
    oneOf('transitionBeats', [4, 2, 8]);
    oneOf('transitionRamp', TRANS_RAMPS);
    state.transitionBpm = Math.max(48, Math.min(TRANS_BPM_MAX, Math.round(Number(state.transitionBpm)) || 76));
    [['transitionA', 7], ['transitionB', 0]].forEach(([key, rootPc]) => {
      const [valid] = cleanSteps([state[key]]);
      state[key] = valid ? { rootPc: valid.rootPc, qualityId: valid.qualityId } : { rootPc, qualityId: 'maj' };
    });
    const count = (v) => Math.max(0, Math.round(Number(v)) || 0);
    const score = state.quizScore || {};
    state.quizScore = {};
    ['diagram', 'ear'].forEach((mode) => {
      const m = score[mode] || {};
      state.quizScore[mode] = { streak: count(m.streak), best: count(m.best) };
    });
  }

  function savePersistedState() {
    try {
      if (!global.localStorage) return;
      const payload = {};
      PERSISTED_KEYS.forEach((k) => {
        payload[k] = state[k];
      });
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
  }

  let toastTimer = null;
  let toastAction = null;
  // action: { label, run } adds a button to the message
  function showToast(msg, options) {
    const el = document.getElementById('toast');
    if (!el) return;
    const opts = options || {};
    toastAction = opts.action || null;
    el.innerHTML = `<span>${esc(msg)}</span>${toastAction ? `<button class="toast-btn" data-action="toast-action">${esc(toastAction.label)}</button>` : ''}`;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, toastAction ? 8000 : opts.long ? 5000 : 2500);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastAction = null;
    const el = document.getElementById('toast');
    if (el) el.classList.remove('is-visible');
  }

  // A message that can wait: never takes the place of an "Undo" still on screen
  function showNotice(msg, options) {
    if (toastAction) setTimeout(() => showNotice(msg, options), 1000);
    else showToast(msg, options);
  }

  // Run a destructive change on some state keys, and offer to put them back
  function withUndo(message, keys, change) {
    const before = JSON.stringify(keys.map((k) => state[k]));
    change();
    savePersistedState();
    render();
    const undo = () => {
      JSON.parse(before).forEach((value, i) => {
        state[keys[i]] = value;
      });
      savePersistedState();
      render();
    };
    showToast(message, { action: { label: t('common.undo'), run: undo } });
  }
  const PROGRESSION_KEYS = ['customSteps', 'activeProgSource', 'customTitle', 'customKey', 'progVoicingOverrides', 'keyRootPc', 'keyMode', 'capo', 'bpm', 'pattern', 'tab'];

  // Trigger synchronized visual vibration on a fretboard string & note dot!
  function animateFretboardString(stringIdx, fretNum) {
    const strEl = document.querySelector(`[data-fb-string="${stringIdx}"]`);
    if (strEl) {
      strEl.classList.remove('is-vibrating');
      void strEl.getBoundingClientRect();
      strEl.classList.add('is-vibrating');
      setTimeout(() => strEl.classList.remove('is-vibrating'), 480);
    }
    const dotEl = document.querySelector(`.fretboard-svg g[data-string="${stringIdx}"][data-fret="${fretNum}"]`);
    if (dotEl) {
      dotEl.classList.remove('is-plucked');
      void dotEl.getBoundingClientRect();
      dotEl.classList.add('is-plucked');
      setTimeout(() => dotEl.classList.remove('is-plucked'), 440);
    }
  }

  function playExplorerVoicing(mode) {
    const v = getActiveExplorerVoicings().active;
    if (!v) return;
    A.playChord(v.frets, {
      mode: mode || 'down',
      onStringPluck: (s, f) => animateFretboardString(s, f)
    });
  }

  function stopAudioAndResetIndicators() {
    A.stopAll();
    cancelMinute();
    if (state.transitionLiveBpm > state.transitionBpm) showToast(t('practice.reachedTempo', { bpm: state.transitionLiveBpm }), { long: true });
    state.playingStepIdx = -1;
    state.playingBeatIdx = -1;
    state.transitionBar = -1;
    state.transitionBeat = -1;
    state.transitionLiveBpm = 0;
    updatePlaybackHighlights();
  }

  // Both hands are on the guitar: the phone must not go to sleep while something plays
  let wakeLock = null;
  function keepScreenOn(on) {
    const nav = global.navigator;
    if (!nav || !nav.wakeLock) return;
    if (on && !wakeLock) {
      const asked = nav.wakeLock.request('screen').catch(() => null);
      wakeLock = asked;
      // The browser drops it when the page is hidden: ask again at the next beat
      asked.then((lock) => lock && lock.addEventListener('release', () => {
        if (wakeLock === asked) wakeLock = null;
      }));
    } else if (!on && wakeLock) {
      wakeLock.then((lock) => lock && lock.release());
      wakeLock = null;
    }
  }

  // Keep the chord being played visible: in a strip that scrolls sideways, or down the stage of a long progression
  function followInStrip(el) {
    const box = el.parentElement;
    if (el.classList.contains('stage-chord-card')) {
      const { top, bottom } = el.getBoundingClientRect();
      const header = document.querySelector('.stage-header').getBoundingClientRect();
      if (top < Math.max(0, header.bottom) || bottom > global.innerHeight - 80) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (!box || box.scrollWidth <= box.clientWidth + 1) return;
    const b = box.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    if (e.left < b.left || e.right > b.right) box.scrollBy({ left: e.left - b.left - 12, behavior: 'smooth' });
  }

  function updatePlaybackHighlights() {
    keepScreenOn(A.isPlaying() || state.minute.phase === 'count' || state.minute.phase === 'run');
    document.querySelectorAll('[data-prog-step]').forEach((card) => {
      const playing = parseInt(card.getAttribute('data-prog-step'), 10) === state.playingStepIdx;
      if (playing && !card.classList.contains('is-playing')) followInStrip(card);
      card.classList.toggle('is-playing', playing);
      card.style.setProperty('--progress', playing ? state.playingStepProgress : 0);
    });
    document.querySelectorAll('[data-prog-beat]').forEach((b) => {
      const idx = parseInt(b.getAttribute('data-prog-beat'), 10);
      b.classList.toggle('is-lit', idx === state.playingBeatIdx);
    });
    document.querySelectorAll('[data-prog-play]').forEach((playBtn) => {
      const active = A.isPlaying() && state.tab === 'progressions';
      playBtn.classList.toggle('is-active', active);
      playBtn.innerHTML = active
        ? `${ic('stop', 15)} ${esc(t('common.stop'))}`
        : `${ic('play', 15)} ${esc(t('common.play'))}`;
    });
    const metroBtn = document.getElementById('metroPlayBtn');
    if (metroBtn) {
      const active = A.isPlaying() && state.tab === 'practice';
      metroBtn.classList.toggle('is-active', active);
      metroBtn.innerHTML = active
        ? `${ic('stop', 15)} ${esc(t('practice.stopMetronome'))}`
        : `${ic('play', 15)} ${esc(t('practice.startMetronome'))}`;
    }
    const transBpm = document.querySelector('[data-action="set-trans-bpm"]');
    if (transBpm) {
      const bpm = state.transitionLiveBpm || state.transitionBpm;
      transBpm.value = bpm;
      transBpm.parentElement.querySelector('span').textContent = `${bpm} ${t('common.bpm')}`;
    }
    document.querySelectorAll('[data-trans-card]').forEach((el) => {
      const bar = parseInt(el.getAttribute('data-trans-card'), 10);
      el.classList.toggle('is-playing', bar === state.transitionBar);
    });
    document.querySelectorAll('[data-beat-dot]').forEach((dot) => {
      const b = parseInt(dot.getAttribute('data-beat-dot'), 10);
      dot.classList.toggle('is-lit', b === state.transitionBeat);
    });
  }

  // Smoothly apply finger spotlight across Fretboard & Hero Diagram without full re-render
  function applyFingerSpotlight(fingerNum) {
    state.highlightFinger = fingerNum;
    document.querySelectorAll('.finger-chip').forEach((ch) => {
      const f = parseInt(ch.getAttribute('data-finger-chip'), 10);
      ch.classList.toggle('is-active', fingerNum > 0 && f === fingerNum);
    });
    document.querySelectorAll('.fretboard-svg .fb-note-dot, .fretboard-svg .fb-open-dot').forEach((g) => {
      const f = parseInt(g.getAttribute('data-finger'), 10) || 0;
      g.classList.toggle('is-dimmed', fingerNum > 0 && f !== fingerNum);
    });
    document.querySelectorAll('.hero-diagram-wrap .cb-dot, .hero-diagram-wrap .cb-open').forEach((g) => {
      const f = parseInt(g.getAttribute('data-cb-finger'), 10) || 0;
      g.classList.toggle('is-dimmed', fingerNum > 0 && f !== fingerNum);
    });
  }

  // =========================================================
  // HEADER & AUDIO POPOVER
  // =========================================================
  function renderHeader() {
    const header = document.getElementById('appHeader');
    if (!header) return;
    const lang = I.getLang();
    const langs = I.getAvailableLanguages();
    const tone = A.getTone();
    const volPct = Math.round(A.getVolume() * 100);
    const muted = A.isMuted();

    const tabs = [
      { id: 'explorer', icon: 'explorer', label: t('nav.explorer') },
      { id: 'progressions', icon: 'progressions', label: t('nav.progressions') },
      { id: 'reverse', icon: 'reverse', label: t('nav.reverse') },
      { id: 'practice', icon: 'practice', label: t('nav.practice') },
      { id: 'notebook', icon: 'notebook', label: t('nav.notebook'), badge: state.favorites.length }
    ];

    header.innerHTML = `
      <div class="header-inner">
        <div class="brand" data-action="go-home" role="button" tabindex="0">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="32" height="32">
              <defs><linearGradient id="brandG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs>
              <rect x="2" y="2" width="32" height="32" rx="10" fill="url(#brandG)"/>
              <line x1="11" y1="8" x2="11" y2="28" stroke="#111216" stroke-width="2" stroke-linecap="round"/>
              <line x1="18" y1="8" x2="18" y2="28" stroke="#111216" stroke-width="2" stroke-linecap="round"/>
              <line x1="25" y1="8" x2="25" y2="28" stroke="#111216" stroke-width="2" stroke-linecap="round"/>
              <line x1="8" y1="14" x2="28" y2="14" stroke="#111216" stroke-width="1.5"/>
              <line x1="8" y1="22" x2="28" y2="22" stroke="#111216" stroke-width="1.5"/>
              <circle cx="11" cy="18" r="3" fill="#fff"/>
              <circle cx="25" cy="18" r="3" fill="#111216"/>
              <circle cx="18" cy="25" r="3" fill="#fff"/>
            </svg>
          </div>
          <span class="brand-name">${esc(t('app.title'))}</span>
        </div>

        <nav class="desktop-nav" aria-label="Main navigation">
          ${tabs
            .map(
              (tb) => `
            <button class="nav-btn ${state.tab === tb.id ? 'is-active' : ''}" data-action="switch-tab" data-tab="${tb.id}">
              ${ic(tb.icon, 15)}
              <span>${esc(tb.label)}</span>
              ${tb.badge ? `<span class="nav-badge">${tb.badge}</span>` : ''}
            </button>
          `
            )
            .join('')}
        </nav>

        <div class="header-controls">
          <div class="level-pill" role="group" aria-label="${esc(t('levels.label'))}">
            ${['beginner', 'intermediate', 'advanced']
              .map(
                (lv) => `
              <button class="level-opt ${state.level === lv ? 'is-active' : ''}"
                      data-action="set-level" data-level="${lv}"
                      title="${esc(t(`levels.${lv}Desc`))}">
                ${esc(t(`levels.${lv}`))}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="utility-group">
            <div class="audio-popover-wrap">
              <button class="audio-trigger-btn ${state.audioMenuOpen ? 'is-open' : ''} ${muted ? 'is-muted' : ''}"
                      data-action="toggle-audio-menu" title="${esc(t('common.audioSettings'))}">
                ${ic(muted ? 'volumeOff' : 'volume', 15)}
                <span class="audio-tone-label">${esc(t(`common.${tone}`))}</span>
              </button>
              ${
                state.audioMenuOpen
                  ? `<div class="audio-popover">
                      <div class="ap-section">
                        <span class="row-label">${esc(t('common.audioSettings'))}</span>
                        <div class="ap-tones">
                          ${A.VALID_TONES.map(
                            (tn) => `
                            <button class="ap-tone-btn ${tone === tn ? 'is-active' : ''}" data-action="set-tone" data-tone="${tn}">
                              ${esc(t(`common.${tn}`))}
                            </button>
                          `
                          ).join('')}
                        </div>
                      </div>
                      <div class="ap-section ap-vol-row">
                        <button class="icon-btn-sm ${muted ? 'is-on' : ''}" data-action="toggle-mute" title="Mute">
                          ${ic(muted ? 'volumeOff' : 'volume', 14)}
                        </button>
                        <input type="range" class="vol-slider" min="0" max="100" value="${muted ? 0 : volPct}" data-action="set-volume" aria-label="${esc(t('common.volume'))}"/>
                        <span class="vol-num">${muted ? 0 : volPct}%</span>
                      </div>
                    </div>`
                  : ''
              }
            </div>

            <button class="icon-btn ${state.leftHanded ? 'is-on' : ''}" data-action="toggle-lefty" title="${esc(t('common.leftHanded'))}">
              ${ic('lefty', 16)}
            </button>
            <button class="icon-btn" data-action="toggle-theme" title="${esc(t('common.theme'))}">
              ${ic(state.theme === 'dark' ? 'sun' : 'moon', 16)}
            </button>
            <select class="lang-select" id="langSelect" aria-label="Language">
              ${langs.map((l) => `<option value="${l.code}" ${l.code === lang ? 'selected' : ''}>${l.label}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="mobile-level-bar">
        <span class="mobile-level-label">${esc(t('levels.label'))}</span>
        <div class="level-pill">
          ${['beginner', 'intermediate', 'advanced']
            .map(
              (lv) => `
            <button class="level-opt ${state.level === lv ? 'is-active' : ''}" data-action="set-level" data-level="${lv}">
              ${esc(t(`levels.${lv}`))}
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    const mobileNav = document.getElementById('mobileNav');
    if (mobileNav) {
      mobileNav.innerHTML = tabs
        .map(
          (tb) => `
        <button class="mobile-nav-btn ${state.tab === tb.id ? 'is-active' : ''}" data-action="switch-tab" data-tab="${tb.id}">
          ${ic(tb.icon, 18)}
          <span class="nav-label">${esc(tb.label)}</span>
        </button>
      `
        )
        .join('');
    }
  }

  // =========================================================
  // TAB 1: CHORD EXPLORER (Streamlined Above-the-Fold Studio)
  // =========================================================
  function getActiveExplorerVoicings() {
    const list = V.getVoicingsForLevel(state.rootPc, state.qualityId, state.level, state.showAllVoicings);
    if (state.voicingIdx >= list.length) state.voicingIdx = 0;
    return {
      list,
      allCount: V.getVoicings(state.rootPc, state.qualityId).length,
      active: list[state.voicingIdx] || list[0]
    };
  }

  function renderExplorerView() {
    const chordName = T.formatChordName(state.rootPc, state.qualityId);
    const qMeta = T.QUALITY_MAP[state.qualityId];
    const chordNotes = T.getChordNotes(state.rootPc, state.qualityId);
    const { list: voicings, allCount, active: activeVoicing } = getActiveExplorerVoicings();
    const isFav = state.favorites.includes(chordKey(state.rootPc, state.qualityId));
    const personalNote = state.notes[chordKey(state.rootPc, state.qualityId)] || '';

    const diffData = activeVoicing && state.compareBase ? V.compareWithParent(activeVoicing) : null;
    const changedStrings = new Set(diffData && diffData.deltas ? diffData.deltas.map((d) => d.stringIndex) : []);

    const visibleQualities = T.QUALITIES.filter(
      (q) => state.showAllQualities || T.isLevelAllowed(q.level, state.level) || q.id === state.qualityId
    );
    const hasHiddenQualities = visibleQualities.length < T.QUALITIES.length;

    // Active fingers used in this voicing (for interactive finger spotlight guide!)
    const usedFingers = Array.from(new Set((activeVoicing.fingers || []).filter((f) => f >= 1 && f <= 4))).sort();

    // Quick 1-click morph pills
    const morphOptions = ['maj', 'm', '7', 'maj7', 'm7', 'sus4', 'sus2', 'add9'].filter(
      (id) => id !== state.qualityId && (state.showAllQualities || T.isLevelAllowed(T.QUALITY_MAP[id].level, state.level))
    );

    // Memory / transformation insight list
    const memoryItems = [];
    if (activeVoicing) {
      if (activeVoicing.originName && activeVoicing.shiftFrets > 0) {
        memoryItems.push({
          icon: 'swap',
          tone: 'accent',
          text: t('explorer.diffSameShape', { shape: activeVoicing.originName, frets: activeVoicing.shiftFrets })
        });
      }
      if (diffData && diffData.deltas.length > 0 && diffData.isClose) {
        memoryItems.push({
          icon: 'sparkle',
          tone: 'info',
          text: t('explorer.diffMove', { count: diffData.deltas.length, base: diffData.parentName })
        });
        diffData.deltas.forEach((d) => {
          if (d.type === 'added') {
            memoryItems.push({ sym: '+', tone: 'add', text: t('explorer.diffDeltaAdded', { string: d.stringNum, fret: d.to }) });
          } else if (d.type === 'removed') {
            const st = d.to === 0 ? t('explorer.diffStateOpen') : t('explorer.diffStateMuted');
            memoryItems.push({ sym: '−', tone: 'rem', text: t('explorer.diffDeltaRemoved', { string: d.stringNum, state: st }) });
          } else if (d.type === 'shifted') {
            memoryItems.push({ sym: '→', tone: 'shift', text: t('explorer.diffDeltaShifted', { string: d.stringNum, from: d.from, to: d.to }) });
          }
        });
      } else if (!diffData) {
        memoryItems.push({ icon: 'sparkle', tone: 'accent', text: t('explorer.diffNoBase') });
      }

      if (activeVoicing.shape === 'open') memoryItems.push({ icon: 'bulb', tone: 'tip', text: t('explorer.diffOpenTip') });
      else if (activeVoicing.shape === 'easy') memoryItems.push({ icon: 'bulb', tone: 'tip', text: t('explorer.diffEasyTip') });
      else if (activeVoicing.shape === 'triad') memoryItems.push({ icon: 'bulb', tone: 'tip', text: t('explorer.diffTriadTip') });
      else if (activeVoicing.shape === 'jazz') memoryItems.push({ icon: 'bulb', tone: 'tip', text: t('explorer.diffJazzTip') });
    }

    const diffLabel = t(`common.${activeVoicing.difficulty === 'beginner' ? 'easy' : activeVoicing.difficulty === 'intermediate' ? 'medium' : 'hard'}`);

    return `
      <section class="view-explorer">
        <!-- Compact Unified Chord Picker Ribbon -->
        <div class="panel picker-ribbon">
          <div class="picker-top">
            <div class="search-wrap">
              <span class="search-icon">${ic('search', 15)}</span>
              <input type="text" id="chordSearchInput" class="search-input"
                     value="${esc(state.searchQuery)}"
                     placeholder="${esc(t('common.searchPlaceholder'))}" aria-label="${esc(t('common.searchPlaceholder'))}" autocomplete="off"/>
              <div id="chordSearchDropdown" class="search-dropdown"></div>
            </div>

            <div class="recent-strip">
              <span class="recent-label">${esc(t('common.recent'))}</span>
              ${state.recentChords
                .map((rk) => {
                  const p = parseChordKey(rk);
                  const active = p.rootPc === state.rootPc && p.qualityId === state.qualityId;
                  return `<button class="recent-chip ${active ? 'is-active' : ''}" data-action="pick-search-chord" data-root="${p.rootPc}" data-quality="${p.qualityId}">${esc(T.formatChordName(p.rootPc, p.qualityId))}</button>`;
                })
                .join('')}
            </div>

            ${
              hasHiddenQualities || state.showAllQualities
                ? `<button class="text-link-btn" data-action="toggle-all-qualities">
                    ${esc(state.showAllQualities ? t('common.hideHarder') : t('common.showAll'))}
                   </button>`
                : ''
            }
          </div>

          <div class="picker-matrix">
            <div class="root-pills">
              ${T.NOTES.map(
                (n, pc) => `
                <button class="pill-btn root-pill ${pc === state.rootPc ? 'is-active' : ''} ${n.includes('#') || n.includes('b') ? 'is-accidental' : ''}"
                        data-action="select-root" data-root="${pc}">${n}</button>
              `
              ).join('')}
            </div>

            <div class="picker-divider" aria-hidden="true"></div>

            <div class="quality-strip">
              ${visibleQualities
                .map(
                  (q) => `
                <button class="pill-btn quality-pill qgrp-${q.group} ${q.id === state.qualityId ? 'is-active' : ''}"
                        data-action="select-quality" data-quality="${q.id}"
                        title="${esc(t(`qualities.${q.id}.name`))}">
                  ${esc(t(`qualities.${q.id}.short`))}
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        </div>

        <!-- Hero Stage: chord card + memory on the side, neck + voicings in the main column.
             On small screens the wrappers dissolve and CSS orders the panels (see styles.css) -->
        <div class="explorer-stage">
          <div class="stage-side">
          <div class="panel hero-chord-card">
            <div class="chord-title-row">
              <div>
                <div class="chord-big-name">${esc(chordName)}</div>
                <div class="chord-full-label">${esc(T.noteName(state.rootPc))} ${esc(t(`qualities.${state.qualityId}.name`))}</div>
              </div>
              <div class="chord-title-actions">
                <button class="star-btn" data-action="share-chord" title="${esc(t('common.share'))}" aria-label="${esc(t('common.share'))}">${ic('link', 17)}</button>
                <button class="star-btn ${isFav ? 'is-fav' : ''}" data-action="toggle-fav" title="${esc(t('common.favorite'))}" aria-label="${esc(t('common.favorite'))}">
                  ${ic(isFav ? 'starFill' : 'star', 18)}
                </button>
              </div>
            </div>

            <p class="chord-mood-line">${esc(t(`qualities.${state.qualityId}.mood`))}</p>

            <div class="hero-diagram-wrap">
              ${R.renderChordDiagramSVG(activeVoicing, {
                size: 'hero',
                displayMode: state.displayMode,
                leftHanded: state.leftHanded,
                changedStrings: state.compareBase ? changedStrings : null,
                highlightFinger: state.highlightFinger
              })}
            </div>

            ${
              usedFingers.length > 0
                ? `<div class="finger-guide-row">
                    ${usedFingers
                      .map(
                        (fn) => `
                      <button class="finger-chip ${state.highlightFinger === fn ? 'is-active' : ''}"
                              data-finger-chip="${fn}" data-action="toggle-finger-focus" data-finger="${fn}">
                        <strong>${fn}</strong> ${esc(t(`explorer.fingerNames.f${fn}`))}
                      </button>
                    `
                      )
                      .join('')}
                  </div>`
                : ''
            }

            <div class="voicing-meta-badges">
              <span class="badge badge-shape">${esc(t(`shapes.${activeVoicing.shape}`))}</span>
              <span class="badge badge-diff diff-${activeVoicing.difficulty}">${esc(diffLabel)}</span>
              ${activeVoicing.barre ? `<span class="badge badge-barre">${esc(t('common.barre'))} ${activeVoicing.barre.fret}</span>` : ''}
            </div>

            <div class="audio-action-row">
              <button class="btn btn-primary" data-action="strum-active">
                ${ic('play', 14)} ${esc(t('common.playStrum'))}
              </button>
              <button class="btn btn-secondary" data-action="arp-active">
                ${ic('arpeggio', 15)} ${esc(t('common.playArpeggio'))}
              </button>
            </div>

            <div class="chord-theory-box">
              <div class="theory-row">
                <span class="theory-k">${esc(t('explorer.formulaLabel'))}</span>
                <div class="theory-chips">
                  ${chordNotes
                    .map(
                      (n) => `<span class="iv-chip cat-${n.category}">${esc(n.label === '1' ? 'R' : n.label)}</span>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="theory-row">
                <span class="theory-k">${esc(t('explorer.notesLabel'))}</span>
                <div class="theory-chips">
                  ${chordNotes
                    .map(
                      (n) => `<span class="note-chip cat-${n.category}">${esc(n.name)}</span>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="panel memory-panel">
            <div class="panel-header">
              <h2 class="panel-title with-icon">${ic('practice', 18)} ${esc(t('explorer.memoryCardTitle'))}</h2>
              ${
                diffData
                  ? `<span class="badge badge-soft">${esc(t('explorer.diffTitle'))} ${esc(diffData.parentName)}</span>`
                  : ''
              }
            </div>

            <ul class="memory-list">
              ${memoryItems
                .map(
                  (it) => `
                <li class="memory-item tone-${it.tone}">
                  <span class="mem-icon">${it.icon ? ic(it.icon, 15) : esc(it.sym)}</span>
                  <span>${esc(it.text)}</span>
                </li>
              `
                )
                .join('')}
            </ul>

            <div class="personal-note-box">
              <label for="personalNoteInput" class="note-label">${esc(t('explorer.personalNoteLabel'))}</label>
              <input id="personalNoteInput" type="text" class="note-input"
                     value="${esc(personalNote)}"
                     placeholder="${esc(t('explorer.personalNotePlaceholder'))}"/>
            </div>
          </div>
          </div>

          <div class="stage-main">
          <div class="panel fretboard-panel">
            <div class="fretboard-toolbar">
              <div class="segmented-sm" role="group" aria-label="${esc(t('explorer.displayMode'))}">
                ${['fingers', 'intervals', 'notes']
                  .map(
                    (m) => `
                  <button class="seg-btn ${state.displayMode === m ? 'is-active' : ''}"
                          data-action="set-display-mode" data-mode="${m}">
                    ${esc(t(`common.${m}`))}
                  </button>
                `
                  )
                  .join('')}
              </div>

              <div class="fb-toggles">
                <label class="toggle-chip ${state.showAllChordTones ? 'is-on' : ''}">
                  <input type="checkbox" data-action="toggle-full-neck" ${state.showAllChordTones ? 'checked' : ''}/>
                  <span>${esc(t('explorer.fullNeckGhost'))}</span>
                </label>
                ${
                  qMeta.parent
                    ? `<label class="toggle-chip ${state.compareBase ? 'is-on' : ''}">
                        <input type="checkbox" data-action="toggle-compare-base" ${state.compareBase ? 'checked' : ''}/>
                        <span>${esc(t('explorer.compareBase'))} (${esc(T.formatChordName(state.rootPc, qMeta.parent))})</span>
                      </label>`
                    : ''
                }
              </div>
            </div>

            <div class="fretboard-scroll">
              ${R.renderFretboardSVG({
                frets: activeVoicing.frets,
                fingers: activeVoicing.fingers,
                barre: activeVoicing.barre,
                rootPc: state.rootPc,
                qualityId: state.qualityId,
                displayMode: state.displayMode,
                showAllChordTones: state.showAllChordTones,
                diffData: state.compareBase ? diffData : null,
                leftHanded: state.leftHanded,
                highlightFinger: state.highlightFinger
              })}
            </div>

            <div class="fretboard-footer">
              <div class="interval-legend">
                <span class="leg-item"><i class="leg-dot cat-root"></i>${esc(t('explorer.legendRoot'))}</span>
                <span class="leg-item"><i class="leg-dot cat-third"></i>${esc(t('explorer.legendThird'))}</span>
                <span class="leg-item"><i class="leg-dot cat-fifth"></i>${esc(t('explorer.legendFifth'))}</span>
                <span class="leg-item"><i class="leg-dot cat-color"></i>${esc(t('explorer.legendColor'))}</span>
              </div>
              <span id="fbHoverReadout" class="fb-readout">${esc(t('explorer.clickStringTip'))}</span>
            </div>

            <!-- 1-Click Morph Bar + Keyboard Hints -->
            <div class="morph-bar">
              <span class="morph-label">${esc(t('explorer.quickMorph'))}</span>
              <div class="morph-pills">
                ${morphOptions
                  .map(
                    (qid) => `
                  <button class="morph-btn" data-action="morph-quality" data-quality="${qid}">
                    ${esc(T.formatChordName(state.rootPc, qid))}
                  </button>
                `
                  )
                  .join('')}
              </div>
              <span class="kbd-hint">${esc(t('common.shortcuts'))}</span>
            </div>
          </div>

          <div class="panel voicings-panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">${esc(t('common.voicings'))}</h2>
                <p class="panel-sub">${esc(t('explorer.voicingCount', { count: voicings.length }))}</p>
              </div>
              ${
                allCount > voicings.length || state.showAllVoicings
                  ? `<button class="text-link-btn" data-action="toggle-all-voicings">
                      ${esc(state.showAllVoicings ? t('common.hideHarder') : `${t('explorer.showAllVoicings')} (${allCount})`)}
                     </button>`
                  : ''
              }
            </div>

            <div class="voicings-grid">
              ${voicings
                .map((v, idx) => {
                  const isSel = idx === state.voicingIdx;
                  const fretTag = v.minFret === 0 ? t('common.open') : `${t('common.fret')} ${v.minFret}`;
                  return `
                    <button class="voicing-card ${isSel ? 'is-selected' : ''}" data-action="select-voicing" data-idx="${idx}">
                      <div class="vc-top">
                        <span class="vc-shape">${esc(t(`shapes.${v.shape}`))}</span>
                        <span class="vc-diff diff-${v.difficulty}"></span>
                      </div>
                      <div class="vc-svg">
                        ${R.renderChordDiagramSVG(v, { size: 'mini', displayMode: 'fingers', leftHanded: state.leftHanded })}
                      </div>
                      <div class="vc-foot">${esc(fretTag)}</div>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================
  // TAB 2: KEYS & PROGRESSIONS
  // =========================================================
  function getActiveProgressionData() {
    const mode = state.keyMode;
    const capo = state.capo || 0;
    const preferFlatSound = T.preferFlatForKey(state.keyRootPc, mode);
    const shapeKeyPc = T.normalizePc(state.keyRootPc - capo);
    const preferFlatShape = T.preferFlatForKey(shapeKeyPc, mode);

    let steps = [];
    let title = '';
    let vibe = '';

    if (state.activeProgSource === 'custom' && state.customSteps.length > 0) {
      title = state.customTitle || t('progressions.builderTitle');
      steps = state.customSteps.map((st) => {
        const soundingRootPc = T.normalizePc(st.rootPc);
        const shapeRootPc = T.normalizePc(soundingRootPc - capo);
        const degree = T.describeDegree(soundingRootPc, st.qualityId, state.keyRootPc, mode);
        return {
          qualityId: st.qualityId,
          roman: degree.roman,
          role: degree.role,
          beats: st.beats || 4,
          soundingRootPc,
          soundingName: T.formatChordName(soundingRootPc, st.qualityId, preferFlatSound),
          shapeRootPc,
          shapeName: T.formatChordName(shapeRootPc, st.qualityId, preferFlatShape)
        };
      });
    } else {
      let prog = P.PROGRESSIONS.find((p) => p.id === state.selectedProgId);
      if (!prog || prog.mode !== mode) {
        const available = P.getProgressions({ mode, style: state.styleFilter, level: state.level, includeAll: true });
        prog = available[0] || P.PROGRESSIONS[0];
        state.selectedProgId = prog.id;
      }
      const lang = I.getLang();
      title = (prog.names && prog.names[lang]) || prog.names.en;
      vibe = (prog.vibe && prog.vibe[lang]) || prog.vibe.en;
      steps = P.resolveProgression(prog, state.keyRootPc, capo);
    }

    const resolvedSteps = steps.map((st, idx) => {
      const voicings = V.getVoicingsForLevel(st.shapeRootPc, st.qualityId, state.level, state.level === 'advanced');
      const ov = state.progVoicingOverrides[idx];
      const vIdx = ov !== undefined && ov < voicings.length ? ov : 0;
      return Object.assign({}, st, {
        voicing: voicings[vIdx] || voicings[0],
        voicingIdx: vIdx,
        voicingCount: voicings.length
      });
    });

    const { beats, barLength } = A.buildLoopTimeline(resolvedSteps, P.STRUM_PATTERNS.folk);
    return { title, vibe, steps: resolvedSteps, barLength, bars: beats.length / barLength };
  }

  function durationLabel(beats, barLength) {
    const isBars = beats % barLength === 0;
    const n = isBars ? beats / barLength : beats;
    if (n === 1) return t(isBars ? 'progressions.oneBar' : 'progressions.oneBeat');
    return t(isBars ? 'progressions.bars' : 'progressions.beats', { n });
  }

  // Short mark next to a chord name, only when it does not last one bar of 4
  function beatsMark(step) {
    const beats = step.beats || 4;
    if (beats === 4) return '';
    const mark = beats % 4 === 0 ? `×${beats / 4}` : `♩×${beats}`;
    return ` <small class="beats-mark" title="${esc(durationLabel(beats, 4))}">${mark}</small>`;
  }

  // --- Custom progression ---
  function useCustomProgression() {
    if (state.activeProgSource !== 'custom') state.progVoicingOverrides = {};
    state.activeProgSource = 'custom';
    state.customKey = { rootPc: state.keyRootPc, mode: state.keyMode };
  }

  // Edit the steps while each one keeps the position chosen for it
  function editCustomSteps(edit) {
    const rows = state.customSteps.map((step, i) => ({ step, voicing: state.progVoicingOverrides[i] }));
    edit(rows);
    state.customSteps = rows.map((r) => r.step);
    state.progVoicingOverrides = {};
    rows.forEach((r, i) => {
      if (r.voicing !== undefined) state.progVoicingOverrides[i] = r.voicing;
    });
  }

  function addCustomStep(rootPc, qualityId) {
    if (state.customSteps.length >= MAX_STEPS) {
      showToast(t('progressions.builderFull', { max: MAX_STEPS }));
      return;
    }
    const wasPlaying = A.isPlaying();
    useCustomProgression();
    const inThree = state.customSteps.length > 0 && getActiveProgressionData().barLength === 3;
    editCustomSteps((rows) => rows.push({ step: { rootPc, qualityId, beats: inThree ? 3 : 4 } }));
    savePersistedState();
    render();
    if (wasPlaying) startCurrentProgressionLoop(false);
    const cards = document.querySelectorAll('.prog-step-card');
    if (cards.length) followInStrip(cards[cards.length - 1]);
  }

  // True when replacing the custom progression would lose work that is not in the notebook
  function customIsUnsaved() {
    const stepsKey = (list) => JSON.stringify(withoutPositions(cleanSteps(list)));
    return state.customSteps.length > 0 && !state.savedProgressions.some((p) => stepsKey(p.steps) === stepsKey(state.customSteps));
  }

  function replaceCustomProgression(load) {
    if (customIsUnsaved()) {
      withUndo(t('notebook.replacedProgression'), PROGRESSION_KEYS, load);
      return;
    }
    load();
    savePersistedState();
    render();
  }

  // Steps as they are saved and shared: the position is written only when it was chosen
  function stepsOf(activeSteps) {
    return activeSteps.map((s) => {
      const step = { rootPc: s.soundingRootPc, qualityId: s.qualityId, beats: s.beats };
      if (s.voicingIdx > 0) step.frets = V.fretsCode(s.voicing.frets);
      return step;
    });
  }

  function withoutPositions(steps) {
    return steps.map((s) => ({ rootPc: s.rootPc, qualityId: s.qualityId, beats: s.beats }));
  }

  // The progression on screen, as it is saved, shared and printed
  function currentSuite() {
    const active = getActiveProgressionData();
    return {
      title: active.title,
      bpm: state.bpm,
      pattern: state.pattern,
      keyRootPc: state.keyRootPc,
      keyMode: state.keyMode,
      capo: state.capo,
      steps: stepsOf(active.steps)
    };
  }

  function loadSuite(suite) {
    state.keyRootPc = suite.keyRootPc;
    state.keyMode = suite.keyMode;
    state.capo = suite.capo || 0;
    if (suite.bpm) state.bpm = suite.bpm;
    if (suite.pattern) state.pattern = suite.pattern;
    state.customTitle = suite.title;
    state.customSteps = withoutPositions(suite.steps);
    useCustomProgression();
    // Positions this level does not show fall back to the usual one
    state.progVoicingOverrides = {};
    suite.steps.forEach((step, i) => {
      if (!step.frets) return;
      const shapes = V.getVoicingsForLevel(T.normalizePc(step.rootPc - state.capo), step.qualityId, state.level, state.level === 'advanced');
      const idx = shapes.findIndex((v) => V.fretsCode(v.frets) === step.frets);
      if (idx > 0) state.progVoicingOverrides[i] = idx;
    });
    state.tab = 'progressions';
    state.stageMode = false;
  }

  function saveToNotebook(suite) {
    state.savedProgressions.unshift(Object.assign({ id: `sp_${Date.now()}` }, suite));
  }

  // A link opened by mistake must not cost anything: unsaved work goes to the notebook first
  function openSharedSuite(raw) {
    const [suite] = cleanNotebook({ savedProgressions: [raw] }).savedProgressions;
    if (!suite || suite.steps.length !== raw.steps.length) return t('progressions.sharedBroken');
    if (!suite.title) suite.title = t('progressions.builderTitle');
    const sameSteps = JSON.stringify(withoutPositions(suite.steps)) === JSON.stringify(state.customSteps);
    const keep = customIsUnsaved() && !sameSteps;
    if (keep) {
      const key = state.customKey || { rootPc: state.keyRootPc, mode: state.keyMode };
      saveToNotebook(
        state.activeProgSource === 'custom'
          ? currentSuite()
          : { title: state.customTitle || t('progressions.builderTitle'), keyRootPc: key.rootPc, keyMode: key.mode, capo: 0, bpm: null, pattern: null, steps: state.customSteps }
      );
    }
    loadSuite(suite);
    savePersistedState();
    return keep ? t('progressions.sharedKept') : t('progressions.sharedOpened', { title: suite.title });
  }

  // --- Address bar: Back goes to the previous screen, and the address of a chord can be copied as is ---
  function currentHash() {
    if (state.tab === 'explorer') {
      const { active } = getActiveExplorerVoicings();
      return L.chordHash({ rootPc: state.rootPc, qualityId: state.qualityId, frets: state.voicingIdx > 0 && active ? V.fretsCode(active.frets) : '' });
    }
    return L.tabHash(state.tab === 'progressions' && state.stageMode ? 'stage' : state.tab);
  }

  let lastScreen = '';
  function syncAddress() {
    if (!global.history || !global.location) return;
    const screen = `${state.tab}:${state.stageMode}`;
    const isNewScreen = lastScreen && screen !== lastScreen;
    lastScreen = screen;
    const hash = currentHash();
    if (global.location.hash === hash) return;
    try {
      global.history[isNewScreen ? 'pushState' : 'replaceState'](null, '', hash);
    } catch (_) {} // some browsers refuse it for a page opened from a file
  }

  // Follow the address: at start, with Back and Forward, or when a link is pasted. Returns a message to show, if any
  function followAddress() {
    const route = global.location ? L.parseHash(global.location.hash) : null;
    if (!route) return '';
    state.tab = route.tab;
    state.stageMode = !!route.stage;
    state.audioMenuOpen = false;
    lastScreen = '';
    if (route.broken) return t(route.tab === 'explorer' ? 'explorer.sharedBroken' : 'progressions.sharedBroken');
    if (route.progression) return openSharedSuite(route.progression);
    if (route.chord) {
      if (!isKnownQuality(route.chord.qualityId)) return t('explorer.sharedBroken');
      state.rootPc = route.chord.rootPc;
      state.qualityId = route.chord.qualityId;
      state.highlightFinger = 0;
      const find = () => getActiveExplorerVoicings().list.findIndex((v) => V.fretsCode(v.frets) === route.chord.frets);
      state.voicingIdx = 0;
      if (route.chord.frets && find() < 0) {
        const before = state.showAllVoicings;
        state.showAllVoicings = true;
        if (find() < 0) state.showAllVoicings = before;
      }
      state.voicingIdx = route.chord.frets ? Math.max(0, find()) : 0;
      recordRecentChord(state.rootPc, state.qualityId);
      savePersistedState();
    }
    return '';
  }

  function openAddress() {
    const isSuite = !!global.location && global.location.hash.startsWith('#progression=');
    const message = followAddress();
    render();
    if (isSuite) revealActiveProgression();
    if (message) showToast(message, { long: true });
  }

  // The progression sits under the key and its chords: on phones, below the first screen
  function revealActiveProgression() {
    const panel = document.querySelector('.active-prog-panel');
    if (panel) panel.scrollIntoView({ block: 'start' });
  }

  function shareLink(hash, title) {
    const nav = global.navigator;
    const isFile = global.location.protocol === 'file:';
    const url = global.location.href.split(/[?#]/)[0] + hash;
    // On phones and tablets the system sheet offers messages, mail... On a computer, copying is quicker
    if (nav.share && !isFile && global.matchMedia('(pointer: coarse)').matches) {
      nav.share({ title, url }).catch(() => {});
      return;
    }
    const copied = nav.clipboard ? nav.clipboard.writeText(url) : Promise.reject();
    copied.then(
      () => showToast(t(isFile ? 'common.linkCopiedFile' : 'common.linkCopied'), { long: isFile }),
      () => showLinkDialog(url)
    );
  }

  // The browser did not allow copying: show the link, already selected
  function showLinkDialog(url) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog';
    dialog.setAttribute('aria-labelledby', 'linkDialogTitle');
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="linkDialogTitle" class="panel-title">${esc(t('common.linkManual'))}</h2>
        <input class="link-field" readonly value="${esc(url)}" aria-labelledby="linkDialogTitle"/>
        <div class="app-dialog-actions"><button class="btn btn-primary">${esc(t('common.close'))}</button></div>
      </form>`;
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => dialog.remove());
    dialog.showModal();
    dialog.querySelector('input').select();
  }

  function renderBuilderBar(activeProg) {
    if (state.activeProgSource !== 'custom') {
      return `
        <div class="builder-bar">
          <button class="btn btn-sm btn-secondary" data-action="customize-prog">${ic('sliders', 14)} ${esc(t('progressions.customize'))}</button>
          ${
            state.customSteps.length > 0
              ? `<button class="btn btn-sm btn-ghost" data-action="use-custom-prog">${esc(t('progressions.builderTitle'))} (${state.customSteps.length})</button>`
              : ''
          }
        </div>`;
    }
    const chord = state.builderChord;
    const degree = T.describeDegree(chord.rootPc, chord.qualityId, state.keyRootPc, state.keyMode);
    const label = esc(t('progressions.addChordLabel'));
    const qualities = T.QUALITIES.filter((q) => T.isLevelAllowed(q.level, state.level) || q.id === chord.qualityId);
    return `
      <div class="builder-bar">
        <span class="row-label">${label}</span>
        <select class="select-sm" data-action="set-builder-chord" data-field="rootPc" aria-label="${label}">
          ${T.NOTES.map((n, pc) => `<option value="${pc}" ${pc === chord.rootPc ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
        <select class="select-sm" data-action="set-builder-chord" data-field="qualityId" aria-label="${label}">
          ${qualities.map((q) => `<option value="${q.id}" ${q.id === chord.qualityId ? 'selected' : ''}>${esc(t(`qualities.${q.id}.short`))}</option>`).join('')}
        </select>
        <span class="builder-degree">
          <span class="roman-badge">${esc(degree.roman)}</span>
          <span class="psc-role role-${degree.role}">${esc(t(`progressions.roles.${degree.role}`))}</span>
        </span>
        <button class="btn btn-sm btn-primary" data-action="add-custom-step" data-root="${chord.rootPc}" data-quality="${chord.qualityId}">+ ${esc(t('common.add'))}</button>
        <span class="builder-count">${activeProg.steps.length} / ${MAX_STEPS}</span>
        <button class="btn btn-sm btn-ghost" data-action="clear-custom-prog">${esc(t('common.clear'))}</button>
      </div>`;
  }

  // Order and length of a step, only in the custom progression
  const STEP_BEATS = [1, 2, 3, 4, 6, 8, 12, 16];
  function renderStepEditor(st, idx, activeProg) {
    const options = STEP_BEATS.includes(st.beats) ? STEP_BEATS : STEP_BEATS.concat(st.beats).sort((x, y) => x - y);
    const moveBtn = (dir, icon, key, disabled) => `
      <button class="psc-move" data-action="move-custom-step" data-idx="${idx}" data-dir="${dir}" ${disabled ? 'disabled' : ''}
              title="${esc(t(key))}" aria-label="${esc(t(key))}">${ic(icon, 14)}</button>`;
    return `
      <div class="psc-edit">
        ${moveBtn(-1, 'chevronLeft', 'progressions.moveLeft', idx === 0)}
        <select class="select-sm" data-action="set-step-beats" data-idx="${idx}" aria-label="${esc(t('progressions.duration'))}">
          ${options.map((n) => `<option value="${n}" ${n === st.beats ? 'selected' : ''}>${esc(durationLabel(n, activeProg.barLength))}</option>`).join('')}
        </select>
        ${moveBtn(1, 'chevronRight', 'progressions.moveRight', idx === activeProg.steps.length - 1)}
      </div>`;
  }

  function optimizeProgressionVoicings() {
    const active = getActiveProgressionData();
    if (!active.steps.length) return;
    let anchor = active.steps[0].voicing ? active.steps[0].voicing.minFret : 0;
    const overrides = { 0: active.steps[0].voicingIdx };
    for (let i = 1; i < active.steps.length; i++) {
      const st = active.steps[i];
      const list = V.getVoicingsForLevel(st.shapeRootPc, st.qualityId, state.level, state.level === 'advanced');
      let bestIdx = 0;
      let bestCost = Infinity;
      list.forEach((v, idx) => {
        const fretDist = Math.abs(v.minFret - anchor);
        const tr = V.analyzeTransition(active.steps[i - 1].voicing, v);
        const pivotBonus = tr.type === 'pivot' ? -2.2 : tr.type === 'slideShape' ? -1.5 : 0;
        const cost = fretDist + pivotBonus;
        if (cost < bestCost) {
          bestCost = cost;
          bestIdx = idx;
        }
      });
      overrides[i] = bestIdx;
      anchor = list[bestIdx] ? list[bestIdx].minFret : anchor;
    }
    state.progVoicingOverrides = overrides;
    showToast(t('progressions.optimizedMsg'));
    render();
  }

  function formatPivotText(analysis) {
    if (!analysis || analysis.type === 'none') return t('progressions.pivotNone');
    if (analysis.type === 'slideShape') {
      const sign = analysis.delta > 0 ? `+${analysis.delta}` : String(analysis.delta);
      return t('progressions.pivotSameShape', { delta: sign });
    }
    if (analysis.type === 'pivot') {
      const p = analysis.pivots[0];
      return t('progressions.pivotShared', { string: p.stringNum, fret: p.fret });
    }
    const g = analysis.guides[0];
    return t('progressions.pivotGuide', { string: g.stringNum, from: g.from, to: g.to });
  }

  function renderPatternBeatStrip(patternKey, barLength) {
    const events = P.STRUM_PATTERNS[patternKey] || [];
    const beats = [0, 1, 2, 3].slice(0, barLength);
    return `
      <div class="rhythm-strip" aria-label="Strum rhythm">
        ${beats
          .map((b) => {
            const onBeat = events.find((ev) => Math.abs(ev.beat - b) < 0.15);
            const offBeat = events.find((ev) => ev.beat > b + 0.2 && ev.beat < b + 0.9);
            const sym1 = !onBeat ? '·' : onBeat.type === 'arp' ? '∿' : onBeat.type === 'up' ? '↑' : '↓';
            const sym2 = !offBeat ? '' : offBeat.type === 'up' ? '↑' : '↓';
            return `
              <div class="rhythm-cell ${state.playingBeatIdx === b ? 'is-lit' : ''}" data-prog-beat="${b}">
                <span class="rc-num">${b + 1}</span>
                <span class="rc-arrow">${sym1}${sym2 ? ` <small>${sym2}</small>` : ''}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // Small screens: the loop stays one tap away wherever the page is scrolled
  function renderPlaybar(activeProg) {
    return `
      <div class="prog-playbar">
        <div class="ppb-info">
          <span class="ppb-title">${esc(activeProg.title)}</span>
          <span class="ppb-chords">
            ${activeProg.steps
              .map((st, idx) => `<span class="ppb-chord ${state.playingStepIdx === idx ? 'is-playing' : ''}" data-prog-step="${idx}">${esc(state.capo > 0 ? st.shapeName : st.soundingName)}</span>`)
              .join('')}
          </span>
        </div>
        <button data-prog-play class="btn btn-primary ${A.isPlaying() ? 'is-active' : ''}" data-action="toggle-prog-play">
          ${ic(A.isPlaying() ? 'stop' : 'play', 15)} ${esc(t(A.isPlaying() ? 'common.stop' : 'common.play'))}
        </button>
      </div>
    `;
  }

  function renderProgressionsView() {
    const lang = I.getLang();
    const diatonic = T.getDiatonicChords(state.keyRootPc, state.keyMode, state.useSevenths && state.level !== 'beginner');
    const capoTip = state.capo === 0 ? T.suggestCapo(state.keyRootPc, state.keyMode) : null;
    const keyLabel = keyName(state.keyRootPc, state.keyMode);
    const shapeKeyLabel = keyName(T.normalizePc(state.keyRootPc - state.capo), state.keyMode);

    const styleKeys = ['all', 'pop', 'folk', 'sad', 'blues', 'lofi', 'jazz', 'latin', 'epic', 'funk'];
    const filteredProgs = P.getProgressions({
      mode: state.keyMode,
      style: state.styleFilter,
      level: state.level,
      includeAll: false
    });
    const displayProgs =
      filteredProgs.length > 0
        ? filteredProgs
        : P.getProgressions({ mode: state.keyMode, style: state.styleFilter, level: 'advanced', includeAll: true });

    const activeProg = getActiveProgressionData();
    const transitions = [];
    for (let i = 0; i < activeProg.steps.length - 1; i++) {
      transitions.push(V.analyzeTransition(activeProg.steps[i].voicing, activeProg.steps[i + 1].voicing));
    }

    const activePatternKeys = Object.keys(P.STRUM_PATTERNS);
    const hasLengths = activeProg.steps.some((st) => st.beats !== 4);

    if (state.stageMode) {
      return `
        <section class="stage-mode-overlay">
          <div class="stage-header">
            <div>
              <h2 class="stage-title">${esc(activeProg.title)} — ${esc(keyLabel)}</h2>
              ${
                state.capo > 0
                  ? `<span class="capo-badge">${esc(t('progressions.capoActiveBadge', { capo: state.capo, shapeKey: shapeKeyLabel, key: keyLabel }))}</span>`
                  : ''
              }
            </div>
            <div class="stage-controls">
              ${renderPatternBeatStrip(state.pattern, activeProg.barLength)}
              <label class="bpm-control">
                <span>${state.bpm} ${esc(t('common.bpm'))}</span>
                <input type="range" min="56" max="160" value="${state.bpm}" data-action="set-bpm"/>
              </label>
              <button data-prog-play class="btn btn-primary ${A.isPlaying() ? 'is-active' : ''}" data-action="toggle-prog-play">
                ${ic(A.isPlaying() ? 'stop' : 'play', 15)} ${esc(t(A.isPlaying() ? 'common.stop' : 'common.play'))}
              </button>
              <button class="btn btn-secondary" data-action="toggle-stage-mode">${esc(t('progressions.exitStage'))}</button>
            </div>
          </div>
          <div class="stage-cards-grid">
            ${activeProg.steps
              .map((st, idx) => {
                const nextT = transitions[idx];
                const prevT = transitions[idx - 1];
                const pivotSet = new Set();
                if (nextT && nextT.pivots) nextT.pivots.forEach((p) => pivotSet.add(p.stringIndex));
                if (prevT && prevT.pivots) prevT.pivots.forEach((p) => pivotSet.add(p.stringIndex));
                return `
                  <div class="stage-chord-card ${state.playingStepIdx === idx ? 'is-playing' : ''}" data-prog-step="${idx}" data-action="play-prog-step" data-idx="${idx}">
                    <div class="stage-card-top">
                      <span class="stage-chord-name">${esc(state.capo > 0 ? st.shapeName : st.soundingName)}</span>
                      <span class="roman-badge">${esc(st.roman)}</span>
                    </div>
                    ${hasLengths ? `<div class="stage-length">${esc(durationLabel(st.beats, activeProg.barLength))}</div>` : ''}
                    ${state.capo > 0 ? `<div class="stage-capo-sub">${esc(t('progressions.soundingAs'))} ${esc(st.soundingName)}</div>` : ''}
                    <div class="stage-diagram">
                      ${R.renderChordDiagramSVG(st.voicing, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded, pivotStrings: pivotSet })}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
          ${renderPlaybar(activeProg)}
        </section>
      `;
    }

    return `
      <section class="view-progressions">
        <div class="panel key-panel">
          <div class="key-top-bar">
            <div class="key-root-group">
              <span class="row-label">${esc(t('progressions.keyLabel'))}</span>
              <div class="root-pills compact">
                ${T.NOTES.map(
                  (n, pc) => `
                  <button class="pill-btn root-pill ${pc === state.keyRootPc ? 'is-active' : ''}"
                          data-action="select-key-root" data-root="${pc}">${n}</button>
                `
                ).join('')}
              </div>
            </div>

            <div class="key-mode-capo">
              <div class="segmented-sm">
                <button class="seg-btn ${state.keyMode === 'major' ? 'is-active' : ''}" data-action="select-key-mode" data-mode="major">${esc(t('progressions.majorScale'))}</button>
                <button class="seg-btn ${state.keyMode === 'minor' ? 'is-active' : ''}" data-action="select-key-mode" data-mode="minor">${esc(t('progressions.minorScale'))}</button>
              </div>

              <label class="capo-select-wrap">
                ${ic('capo', 15)}
                <select class="select-sm" data-action="set-capo" aria-label="${esc(t('common.capo'))}">
                  <option value="0" ${state.capo === 0 ? 'selected' : ''}>${esc(t('common.noCapo'))}</option>
                  ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
                    .map((c) => `<option value="${c}" ${state.capo === c ? 'selected' : ''}>${esc(t('common.capo'))} ${c}</option>`)
                    .join('')}
                </select>
              </label>

              ${
                state.level !== 'beginner'
                  ? `<label class="toggle-chip ${state.useSevenths ? 'is-on' : ''}">
                      <input type="checkbox" data-action="toggle-sevenths" ${state.useSevenths ? 'checked' : ''}/>
                      <span>${esc(t('progressions.useSevenths'))}</span>
                    </label>`
                  : ''
              }
            </div>
          </div>

          ${
            capoTip
              ? `<div class="capo-advisor-banner">
                  <div class="capo-adv-text">
                    ${ic('sparkle', 16)}
                    <span><strong>${esc(t('progressions.capoAdvisorTitle'))}:</strong>
                    ${esc(
                      t('progressions.capoAdvisorText', {
                        key: keyLabel,
                        capo: capoTip.capo,
                        shapeKey: `${T.noteName(capoTip.shapeRootPc)} ${t(state.keyMode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale')}`
                      })
                    )}</span>
                  </div>
                  <button class="btn btn-sm btn-accent" data-action="apply-capo" data-capo="${capoTip.capo}">
                    ${esc(t('common.apply'))} (${esc(t('common.capo'))} ${capoTip.capo})
                  </button>
                </div>`
              : ''
          }
          ${
            state.capo > 0
              ? `<div class="capo-active-bar">
                  <span class="with-icon">${ic('capo', 15)} ${esc(t('progressions.capoActiveBadge', { capo: state.capo, shapeKey: shapeKeyLabel, key: keyLabel }))}</span>
                  <button class="text-link-btn" data-action="apply-capo" data-capo="0">${esc(t('common.reset'))}</button>
                </div>`
              : ''
          }
        </div>

        <!-- Diatonic Family Strip -->
        <div class="panel family-panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">${esc(t('progressions.familyTitle'))} — ${esc(keyLabel)}</h2>
              <p class="panel-sub">${esc(t('progressions.familySubtitle'))}</p>
            </div>
          </div>

          <div class="diatonic-grid">
            ${diatonic
              .map((ch) => {
                const shapeRoot = T.normalizePc(ch.rootPc - state.capo);
                const shapeName = T.formatChordName(shapeRoot, ch.qualityId);
                const bestV = V.getBestVoicing(shapeRoot, ch.qualityId, state.level);
                return `
                  <div class="diatonic-card role-${ch.role}">
                    <div class="dc-top">
                      <span class="dc-roman">${esc(ch.roman)}</span>
                      <span class="dc-role">${esc(t(`progressions.roles.${ch.role}`))}</span>
                    </div>
                    <button class="dc-play-area" data-action="audition-diatonic" data-root="${shapeRoot}" data-quality="${ch.qualityId}">
                      <div class="dc-name">${esc(state.capo > 0 ? shapeName : ch.name)}</div>
                      ${state.capo > 0 ? `<div class="dc-sub">${esc(t('progressions.soundingAs'))} ${esc(ch.name)}</div>` : ''}
                      <div class="dc-mini">${R.renderChordDiagramSVG(bestV, { size: 'mini', leftHanded: state.leftHanded })}</div>
                    </button>
                    <div class="dc-actions">
                      <button class="dc-btn" data-action="add-custom-step" data-root="${ch.rootPc}" data-quality="${ch.qualityId}" title="${esc(t('common.add'))}">+ ${esc(t('common.add'))}</button>
                      <button class="dc-btn ghost" data-action="jump-explorer" data-root="${shapeRoot}" data-quality="${ch.qualityId}" title="${esc(t('common.openInExplorer'))}">${ic('arrowUpRight', 13)}</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Active Progression Stage & Loop Player -->
        <div class="panel active-prog-panel">
          <div class="prog-header-bar">
            <div>
              <div class="prog-title-wrap">
                ${
                  state.activeProgSource === 'custom'
                    ? `<input class="prog-title-input" data-action="set-custom-title" maxlength="${TITLE_MAX}" value="${esc(state.customTitle)}"
                              placeholder="${esc(t('progressions.builderTitle'))}" aria-label="${esc(t('progressions.titleLabel'))}"/>`
                    : `<h2 class="panel-title">${esc(activeProg.title)}</h2>`
                }
                <span class="badge badge-soft">${esc(keyLabel)}</span>
                ${Number.isInteger(activeProg.bars) ? `<span class="badge badge-soft">${esc(durationLabel(activeProg.bars * activeProg.barLength, activeProg.barLength))}</span>` : ''}
              </div>
              ${activeProg.vibe ? `<p class="panel-sub">${esc(activeProg.vibe)}</p>` : ''}
            </div>

            <div class="prog-playback-controls">
              <select class="select-sm" data-action="set-pattern" aria-label="${esc(t('progressions.patterns.label'))}">
                ${activePatternKeys
                  .map(
                    (pk) => `<option value="${pk}" ${state.pattern === pk ? 'selected' : ''}>${esc(t(`progressions.patterns.${pk}`))}</option>`
                  )
                  .join('')}
              </select>

              <label class="bpm-control">
                <span>${state.bpm} ${esc(t('common.bpm'))}</span>
                <input type="range" min="56" max="160" value="${state.bpm}" data-action="set-bpm"/>
              </label>

              <label class="toggle-chip ${state.progCountIn ? 'is-on' : ''}">
                <input type="checkbox" data-action="toggle-prog-countin" ${state.progCountIn ? 'checked' : ''}/>
                <span>${esc(t('common.countIn'))}</span>
              </label>

              <button data-prog-play class="btn btn-primary ${A.isPlaying() ? 'is-active' : ''}" data-action="toggle-prog-play">
                ${ic(A.isPlaying() ? 'stop' : 'play', 14)} ${esc(t(A.isPlaying() ? 'common.stop' : 'common.play'))}
              </button>

              <button class="btn btn-secondary" data-action="optimize-prog-voicings" title="${esc(t('progressions.optimizeVoicings'))}">
                ${ic('sparkle', 14)} ${esc(t('progressions.optimizeVoicings'))}
              </button>

              <button class="btn btn-secondary" data-action="toggle-stage-mode" title="${esc(t('progressions.stageMode'))}">
                ${ic('stage', 14)} ${esc(t('progressions.stageMode'))}
              </button>

              <div class="prog-file-actions">
                <button class="btn btn-ghost" data-action="save-active-progression" title="${esc(t('progressions.saveProgression'))}" aria-label="${esc(t('progressions.saveProgression'))}">
                  ${ic('star', 15)}
                </button>
                <button class="btn btn-ghost" data-action="share-progression" title="${esc(t('common.share'))}" aria-label="${esc(t('common.share'))}">
                  ${ic('link', 15)}
                </button>
                <button class="btn btn-ghost" data-action="print" title="${esc(t('common.print'))}" aria-label="${esc(t('common.print'))}">
                  ${ic('printer', 15)}
                </button>
              </div>
            </div>
          </div>

          ${renderPatternBeatStrip(state.pattern, activeProg.barLength)}

          <div class="prog-timeline">
            ${activeProg.steps
              .map((st, idx) => {
                const nextT = transitions[idx];
                const prevT = transitions[idx - 1];
                const pivotSet = new Set();
                if (nextT && nextT.pivots) nextT.pivots.forEach((p) => pivotSet.add(p.stringIndex));
                if (prevT && prevT.pivots) prevT.pivots.forEach((p) => pivotSet.add(p.stringIndex));

                const cardHtml = `
                  <div class="prog-step-card ${state.playingStepIdx === idx ? 'is-playing' : ''}" data-prog-step="${idx}">
                    <div class="psc-head">
                      <span class="roman-badge">${esc(st.roman || `#${idx + 1}`)}</span>
                      <span class="psc-role role-${st.role}">${esc(t(`progressions.roles.${st.role}`))}</span>
                      ${
                        state.activeProgSource === 'custom'
                          ? `<button class="psc-del" data-action="remove-custom-step" data-idx="${idx}" title="${esc(t('common.remove'))}">${ic('x', 13)}</button>`
                          : ''
                      }
                    </div>
                    <button class="psc-body" data-action="play-prog-step" data-idx="${idx}">
                      <div class="psc-chord">${esc(state.capo > 0 ? st.shapeName : st.soundingName)}</div>
                      ${
                        state.capo > 0
                          ? `<div class="psc-capo-line">${esc(t('progressions.soundingAs'))} ${esc(st.soundingName)}</div>`
                          : ''
                      }
                      <div class="psc-diagram">
                        ${R.renderChordDiagramSVG(st.voicing, {
                          size: 'card',
                          displayMode: state.displayMode,
                          leftHanded: state.leftHanded,
                          pivotStrings: pivotSet
                        })}
                      </div>
                    </button>
                    <div class="psc-foot">
                      ${
                        st.voicingCount > 1
                          ? `<button class="psc-cycle" data-action="cycle-prog-voicing" data-idx="${idx}">
                              ${ic('refresh', 12)} ${esc(t('progressions.changeVoicing'))} (${st.voicingIdx + 1}/${st.voicingCount})
                             </button>`
                          : `<span class="psc-shape-tag">${esc(t(`shapes.${st.voicing.shape}`))}</span>`
                      }
                      <button class="psc-jump" data-action="jump-explorer" data-root="${st.shapeRootPc}" data-quality="${st.qualityId}" title="${esc(t('common.openInExplorer'))}">${ic('arrowUpRight', 13)}</button>
                    </div>
                    ${
                      state.activeProgSource === 'custom'
                        ? renderStepEditor(st, idx, activeProg)
                        : hasLengths
                          ? `<div class="psc-length">${esc(durationLabel(st.beats, activeProg.barLength))}</div>`
                          : ''
                    }
                  </div>
                `;

                const connectorHtml =
                  idx < activeProg.steps.length - 1
                    ? `<div class="pivot-connector type-${nextT.type}" title="${esc(formatPivotText(nextT))}">
                        <span class="pivot-arrow">→</span>
                        <span class="pivot-tip">${esc(formatPivotText(nextT))}</span>
                      </div>`
                    : '';

                return cardHtml + connectorHtml;
              })
              .join('')}
          </div>

          ${renderBuilderBar(activeProg)}
        </div>

        <!-- Style & Mood Library -->
        <div class="panel library-panel">
          <div class="panel-header">
            <h2 class="panel-title">${esc(t('progressions.stylesTitle'))}</h2>
          </div>

          <div class="style-filter-pills">
            ${styleKeys
              .map(
                (sk) => `
              <button class="pill-btn ${state.styleFilter === sk ? 'is-active' : ''}" data-action="set-style-filter" data-style="${sk}">
                ${esc(t(`progressions.styles.${sk}`))}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="prog-library-grid">
            ${displayProgs
              .map((pr) => {
                const isSel = state.activeProgSource === 'preset' && state.selectedProgId === pr.id;
                const resolved = P.resolveProgression(pr, state.keyRootPc, state.capo);
                return `
                  <button class="prog-card ${isSel ? 'is-selected' : ''}" data-action="select-progression" data-id="${pr.id}">
                    <div class="pc-head">
                      <span class="badge badge-style">${esc(t(`progressions.styles.${pr.style}`))}</span>
                      <span class="badge badge-diff diff-${pr.level}">${esc(t(`levels.${pr.level}`))}</span>
                    </div>
                    <div class="pc-title">${esc(pr.names[lang] || pr.names.en)}</div>
                    <div class="pc-chords">
                      ${resolved
                        .map(
                          (s) => `<span class="pc-chord-pill">${esc(state.capo > 0 ? s.shapeName : s.soundingName)} <small>${esc(s.roman)}</small>${beatsMark(s)}</span>`
                        )
                        .join('')}
                    </div>
                    <p class="pc-vibe">${esc(pr.vibe[lang] || pr.vibe.en)}</p>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        ${renderPlaybar(activeProg)}
      </section>
    `;
  }

  // =========================================================
  // TAB 3: REVERSE FRETBOARD FINDER
  // =========================================================
  function renderReverseView() {
    const analysis = T.identifyChordsFromFrets(state.reverseFrets);
    const presets = [
      { label: 'C', frets: [-1, 3, 2, 0, 1, 0] },
      { label: 'Fmaj7', frets: [-1, -1, 3, 2, 1, 0] },
      { label: 'D/F#', frets: [2, -1, 0, 2, 3, 2] },
      { label: 'Em9', frets: [0, 2, 0, 0, 0, 2] },
      { label: 'Cadd9', frets: [-1, 3, 2, 0, 3, 3] }
    ];

    return `
      <section class="view-reverse">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title with-icon">${ic('reverse', 18)} ${esc(t('reverse.title'))}</h2>
              <p class="panel-sub">${esc(t('reverse.subtitle'))}</p>
            </div>
            <div class="reverse-actions">
              <button class="btn btn-primary" data-action="play-reverse">${ic('play', 14)} ${esc(t('common.playStrum'))}</button>
              <button class="btn btn-secondary" data-action="arp-reverse">${ic('arpeggio', 15)} ${esc(t('common.playArpeggio'))}</button>
              <button class="btn btn-ghost" data-action="clear-reverse">${esc(t('common.clear'))}</button>
            </div>
          </div>

          <p class="reverse-hint">${esc(t('reverse.instruction'))}</p>

          <div class="fretboard-scroll">
            ${R.renderFretboardSVG({
              frets: state.reverseFrets,
              interactive: true,
              leftHanded: state.leftHanded
            })}
          </div>

          <div class="reverse-presets">
            <span>${esc(t('reverse.presetHint'))}</span>
            ${presets
              .map(
                (pr, idx) => `<button class="morph-btn" data-action="load-reverse-preset" data-idx="${idx}">${esc(pr.label)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">${esc(t('reverse.matchesTitle'))}</h2>
            ${
              analysis.sounding.length > 0
                ? `<div class="reverse-notes-strip">
                    ${analysis.uniquePcs.map((pc) => `<span class="note-chip ${pc === analysis.bassPc ? 'cat-root' : 'cat-third'}">${esc(T.noteName(pc))}${pc === analysis.bassPc ? ` (${esc(t('reverse.bassNote'))})` : ''}</span>`).join('')}
                  </div>`
                : ''
            }
          </div>

          ${
            analysis.uniquePcs.length < 2
              ? `<p class="empty-msg">${esc(t('reverse.needMoreNotes'))}</p>`
              : analysis.matches.length === 0
              ? `<p class="empty-msg">${esc(t('reverse.noExactMatch'))}</p>`
              : `<div class="reverse-matches-grid">
                  ${analysis.matches
                    .map(
                      (m) => `
                    <div class="match-card match-${m.matchType}">
                      <div class="mc-top">
                        <span class="mc-name">${esc(m.name)}</span>
                        <span class="badge badge-match-${m.matchType}">${esc(t(`reverse.${m.matchType}Match`))}</span>
                      </div>
                      <div class="mc-desc">${esc(T.noteName(m.rootPc))} ${esc(t(`qualities.${m.qualityId}.name`))}</div>
                      <div class="mc-notes">
                        ${T.getChordNotes(m.rootPc, m.qualityId)
                          .map((n) => `<span class="iv-chip cat-${n.category}">${esc(n.name)} <small>${esc(n.label === '1' ? 'R' : n.label)}</small></span>`)
                          .join('')}
                      </div>
                      <button class="btn btn-sm btn-secondary" data-action="jump-explorer" data-root="${m.rootPc}" data-quality="${m.qualityId}">
                        ${esc(t('common.openInExplorer'))} ${ic('arrowUpRight', 13)}
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </section>
    `;
  }

  // =========================================================
  // TAB 4: PRACTICE & MEMORY TRAINER
  // =========================================================
  function getPracticeDeck() {
    if (state.deckMode === 'due' && state.fcMode === 'play') {
      return dueKeys().map(parseChordKey);
    }
    if (state.deckMode === 'favorites') {
      return state.favorites.map(parseChordKey);
    }
    if (state.deckMode === 'key') {
      return T.getDiatonicChords(state.keyRootPc, state.keyMode, state.level === 'advanced').map((c) => ({
        rootPc: c.rootPc,
        qualityId: c.qualityId
      }));
    }
    if (state.level === 'beginner') {
      return [
        { rootPc: 0, qualityId: 'maj' },
        { rootPc: 2, qualityId: 'maj' },
        { rootPc: 2, qualityId: 'm' },
        { rootPc: 4, qualityId: 'maj' },
        { rootPc: 4, qualityId: 'm' },
        { rootPc: 5, qualityId: 'maj' },
        { rootPc: 5, qualityId: 'maj7' },
        { rootPc: 7, qualityId: 'maj' },
        { rootPc: 9, qualityId: 'maj' },
        { rootPc: 9, qualityId: 'm' },
        { rootPc: 0, qualityId: 'add9' },
        { rootPc: 2, qualityId: '7' },
        { rootPc: 4, qualityId: '7' },
        { rootPc: 7, qualityId: '7' },
        { rootPc: 9, qualityId: '7' },
        { rootPc: 9, qualityId: 'm7' },
        { rootPc: 11, qualityId: '7' }
      ];
    }
    if (state.level === 'intermediate') {
      return [
        { rootPc: 5, qualityId: 'maj' },
        { rootPc: 11, qualityId: 'm' },
        { rootPc: 6, qualityId: 'm' },
        { rootPc: 1, qualityId: 'm' },
        { rootPc: 10, qualityId: 'maj' },
        { rootPc: 0, qualityId: 'maj7' },
        { rootPc: 2, qualityId: 'm7' },
        { rootPc: 4, qualityId: 'm7' },
        { rootPc: 7, qualityId: 'maj7' },
        { rootPc: 9, qualityId: 'maj7' },
        { rootPc: 2, qualityId: 'sus4' },
        { rootPc: 2, qualityId: 'sus2' },
        { rootPc: 9, qualityId: 'sus4' },
        { rootPc: 0, qualityId: '7' },
        { rootPc: 7, qualityId: '6' },
        { rootPc: 11, qualityId: 'm7' }
      ];
    }
    return [
      { rootPc: 0, qualityId: 'maj9' },
      { rootPc: 2, qualityId: 'm9' },
      { rootPc: 7, qualityId: '9' },
      { rootPc: 11, qualityId: 'm7b5' },
      { rootPc: 4, qualityId: 'm7b5' },
      { rootPc: 1, qualityId: 'dim7' },
      { rootPc: 8, qualityId: 'aug' },
      { rootPc: 5, qualityId: 'm6' },
      { rootPc: 9, qualityId: '7sus4' },
      { rootPc: 3, qualityId: 'maj7' },
      { rootPc: 10, qualityId: 'm7' },
      { rootPc: 6, qualityId: '7' }
    ];
  }

  // Reviews due today first, then new chords, then nothing (see FA.practice)
  function pickNextFlashcard(excludeKey) {
    const keys = getPracticeDeck().map((c) => chordKey(c.rootPc, c.qualityId));
    const next = Pr.pickCard(keys, state.mastery, { now: Date.now(), exclude: excludeKey, free: state.flashcardFree });
    state.flashcardCurrent = next ? parseChordKey(next) : null;
    state.flashcardRevealed = false;
    state.flashcardHint = false;
  }

  function resetExercise() {
    state.flashcardFree = false;
    state.flashcardCurrent = null;
    state.quiz = null;
  }

  function dueKeys() {
    const now = Date.now();
    return Object.keys(state.mastery).filter((k) => state.mastery[k].nextDue <= now);
  }

  function daysLabel(days) {
    if (days <= 0) return t('practice.inNow');
    return days === 1 ? t('practice.inOneDay') : t('practice.inDays', { n: days });
  }

  function daysUntil(time) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.max(1, Math.round((time - today.getTime()) / 86400000));
  }

  function newQuiz() {
    const last = state.quiz && state.quiz.answer;
    const question =
      state.fcMode === 'ear' ? Pr.earQuestion(state.level, { last }) : Pr.diagramQuestion(getPracticeDeck(), { last });
    state.quiz = question ? Object.assign(question, { mode: state.fcMode, picked: -1 }) : null;
  }

  function playQuizChord(chord, mode) {
    const v = V.getBestVoicing(chord.rootPc, chord.qualityId, state.level);
    A.stopAll();
    if (v) A.playChord(v.frets, { mode: mode || 'down' });
  }

  function nextQuiz() {
    newQuiz();
    render();
    if (state.quiz && state.quiz.mode === 'ear') playQuizChord(state.quiz.answer);
  }

  function answerQuiz(idx) {
    const quiz = state.quiz;
    if (!quiz || !quiz.choices[idx]) return;
    const chosen = quiz.choices[idx];
    if (quiz.picked < 0) {
      quiz.picked = idx;
      const score = state.quizScore[quiz.mode];
      score.streak = chosen.qualityId === quiz.answer.qualityId && chosen.rootPc === quiz.answer.rootPc ? score.streak + 1 : 0;
      score.best = Math.max(score.best, score.streak);
      savePersistedState();
      render();
      showWholeStage();
    }
    playQuizChord(chosen);
  }

  function rateFlashcard(rating) {
    if (!state.flashcardCurrent || !state.flashcardRevealed) return;
    const k = chordKey(state.flashcardCurrent.rootPc, state.flashcardCurrent.qualityId);
    const now = Date.now();
    const prev = state.mastery[k];
    // Practising ahead of time must not push a review further away
    const early = prev && prev.nextDue > now;
    if (!early || rating === 0) state.mastery[k] = Pr.rate(prev, rating, now);
    savePersistedState();
    pickNextFlashcard(k);
    render();
  }

  // On phones the buttons to press next are below the fold: bring the card up under the header
  function showWholeStage() {
    const last = document.querySelector('.fc-rating-row, .quiz-verdict');
    const nav = document.getElementById('mobileNav');
    const limit = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : global.innerHeight;
    if (last && last.getBoundingClientRect().bottom > limit) document.querySelector('.flashcard-stage').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function revealFlashcard() {
    if (!state.flashcardCurrent) return;
    state.flashcardRevealed = true;
    render();
    showWholeStage();
    playQuizChord(state.flashcardCurrent);
  }

  function renderDeckBar() {
    const isPlay = state.fcMode === 'play';
    const keyLabel = `${T.noteName(state.keyRootPc)} ${t(state.keyMode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale')}`;
    const decks = [
      ['level', t('practice.deckLevel', { level: t(`levels.${state.level}`) })],
      ['favorites', t('practice.deckFavorites', { count: state.favorites.length })],
      ['key', t('practice.deckKey', { key: keyLabel })]
    ];
    if (isPlay) decks.unshift(['due', t('practice.deckDue', { count: dueKeys().length })]);
    const activeDeck = !isPlay && state.deckMode === 'due' ? 'level' : state.deckMode;

    const keys =
      state.deckMode === 'due' ? Object.keys(state.mastery) : getPracticeDeck().map((c) => chordKey(c.rootPc, c.qualityId));
    const stats = Pr.deckStats(keys, state.mastery, Date.now());
    const score = isPlay ? null : state.quizScore[state.fcMode];
    const pct = (n) => (stats.total ? Math.round((n / stats.total) * 100) : 0);

    return `
      <div class="panel practice-deck-bar">
        <div class="deck-selector">
          <span class="row-label">${esc(t('practice.modeLabel'))}</span>
          <div class="segmented-sm">
            ${[['play', 'modePlay'], ['diagram', 'modeDiagram'], ['ear', 'modeEar']]
              .map(([id, label]) => `<button class="seg-btn ${state.fcMode === id ? 'is-active' : ''}" data-action="set-fc-mode" data-mode="${id}">${esc(t(`practice.${label}`))}</button>`)
              .join('')}
          </div>
        </div>
        ${
          state.fcMode === 'ear'
            ? ''
            : `<div class="deck-selector">
                <span class="row-label">${esc(t('practice.deckLabel'))}</span>
                <div class="segmented-sm deck-list">
                  ${decks
                    .map(([id, label]) => `<button class="seg-btn ${activeDeck === id ? 'is-active' : ''}" data-action="set-deck" data-deck="${id}">${esc(label)}</button>`)
                    .join('')}
                </div>
              </div>`
        }
        <div class="mastery-bar-wrap ${isPlay ? '' : 'is-score'}">
          ${
            isPlay
              ? `<span class="mastery-text">${esc(t('practice.masteryStats', stats))}</span>
                 <div class="progress-track">
                   <div class="progress-seen" style="width:${pct(stats.total - stats.fresh)}%"></div>
                   <div class="progress-fill" style="width:${pct(stats.mastered)}%"></div>
                 </div>`
              : `<span class="mastery-text">${esc(t('practice.quizScore', score))}</span>`
          }
        </div>
      </div>
    `;
  }

  function renderFlashcardStage() {
    if (!state.flashcardCurrent) pickNextFlashcard(null);
    const fc = state.flashcardCurrent;

    if (!fc) {
      if (state.deckMode !== 'due' && !getPracticeDeck().length) {
        return `<div class="panel flashcard-stage"><p class="empty-msg">${esc(t('practice.emptyDeck'))}</p></div>`;
      }
      const keys =
        state.deckMode === 'due' ? Object.keys(state.mastery) : getPracticeDeck().map((c) => chordKey(c.rootPc, c.qualityId));
      const next = Pr.deckStats(keys, state.mastery, Date.now()).nextDue;
      return `
        <div class="panel flashcard-stage">
          <div class="fc-done-icon">${ic('check', 34)}</div>
          <h2 class="panel-title">${esc(t(next ? 'practice.doneTitle' : 'practice.deckDue', { count: 0 }))}</h2>
          <p class="fc-done-text">${esc(next ? t('practice.doneNext', { when: daysLabel(daysUntil(next)) }) : t('practice.doneNothing'))}</p>
          <button class="btn btn-secondary" data-action="fc-practice-more">${esc(t(next ? 'practice.practiceMore' : 'practice.minuteStart'))}</button>
        </div>
      `;
    }

    const key = chordKey(fc.rootPc, fc.qualityId);
    const voicing = V.getBestVoicing(fc.rootPc, fc.qualityId, state.level);
    const note = state.notes[key] || '';
    const entry = state.mastery[key];
    const early = entry && entry.nextDue > Date.now();
    const rateBtn = (rating, cls, label) => `
      <button class="btn ${cls}" data-action="fc-rate" data-rating="${rating}">
        <span>${label}</span>
        ${early && rating > 0 ? '' : `<small>${esc(daysLabel(Pr.reviewDays(entry, rating)))}</small>`}
      </button>`;

    return `
      <div class="panel flashcard-stage">
        <div class="fc-prompt">${esc(t('practice.promptPlay'))}</div>
        <div class="fc-chord-hero">${esc(T.formatChordName(fc.rootPc, fc.qualityId))}</div>
        <div class="fc-sub">${esc(T.noteName(fc.rootPc))} ${esc(t(`qualities.${fc.qualityId}.name`))}</div>
        ${
          state.flashcardHint && !state.flashcardRevealed
            ? `<div class="fc-hint-box">
                <div class="with-icon">${ic('bulb', 15)} ${esc(t('practice.hintBase', { shape: t(`shapes.${voicing.shape}`), fret: voicing.minFret || 1 }))}</div>
                ${note ? `<div>${esc(t('practice.hintNote', { note }))}</div>` : ''}
              </div>`
            : ''
        }
        ${
          state.flashcardRevealed
            ? `<div class="fc-reveal-box">
                <div class="fc-diagram-wrap">
                  ${R.renderChordDiagramSVG(voicing, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded })}
                </div>
                <div class="fc-reveal-actions">
                  <button class="btn btn-secondary" data-action="fc-replay">${ic('play', 14)} ${esc(t('common.playStrum'))}</button>
                  <button class="btn btn-ghost" data-action="jump-explorer" data-root="${fc.rootPc}" data-quality="${fc.qualityId}">${esc(t('common.openInExplorer'))} ${ic('arrowUpRight', 13)}</button>
                </div>
                <div class="fc-rating-row">
                  ${rateBtn(0, 'rate-again', `${ic('x', 14)} ${esc(t('practice.rateAgain'))}`)}
                  ${rateBtn(1, 'rate-hard', `~ ${esc(t('practice.rateHard'))}`)}
                  ${rateBtn(2, 'rate-good', `${ic('check', 14)} ${esc(t('practice.rateGood'))}`)}
                </div>
              </div>`
            : `<div class="fc-cover-actions">
                <button class="btn btn-secondary" data-action="fc-hint">${ic('bulb', 15)} ${esc(t('practice.hintBtn'))}</button>
                <button class="btn btn-primary btn-lg" data-action="fc-reveal">${ic('eye', 16)} ${esc(t('practice.revealBtn'))}</button>
              </div>`
        }
      </div>
    `;
  }

  function renderQuizStage() {
    if (!state.quiz || state.quiz.mode !== state.fcMode) newQuiz();
    const quiz = state.quiz;
    if (!quiz) return `<div class="panel flashcard-stage"><p class="empty-msg">${esc(t('practice.emptyDeck'))}</p></div>`;

    const isEar = quiz.mode === 'ear';
    const answered = quiz.picked >= 0;
    const isAnswer = (c) => c.rootPc === quiz.answer.rootPc && c.qualityId === quiz.answer.qualityId;
    const right = answered && isAnswer(quiz.choices[quiz.picked]);
    const answerName = T.formatChordName(quiz.answer.rootPc, quiz.answer.qualityId);
    const diagram = `
      <div class="fc-diagram-wrap">
        ${R.renderChordDiagramSVG(V.getBestVoicing(quiz.answer.rootPc, quiz.answer.qualityId, state.level), { size: 'hero', displayMode: 'fingers', leftHanded: state.leftHanded })}
      </div>`;

    return `
      <div class="panel flashcard-stage">
        <div class="fc-prompt">${esc(t(isEar ? 'practice.promptEar' : 'practice.promptDiagram'))}</div>
        ${isEar ? `<div class="quiz-root">${esc(t('practice.earRoot', { root: T.noteName(quiz.answer.rootPc) }))}</div>` : ''}
        ${isEar ? '' : diagram}
        ${
          isEar || answered
            ? `<div class="fc-cover-actions">
                <button class="btn ${isEar && !answered ? 'btn-primary btn-lg' : 'btn-secondary'}" data-action="quiz-listen">${ic('play', 14)} ${esc(t('practice.listen'))}</button>
                <button class="btn btn-secondary" data-action="quiz-listen" data-mode="arp">${ic('arpeggio', 15)} ${esc(t('common.playArpeggio'))}</button>
              </div>`
            : ''
        }
        <div class="quiz-choices">
          ${quiz.choices
            .map((c, i) => {
              const cls = !answered ? '' : isAnswer(c) ? 'is-right' : i === quiz.picked ? 'is-wrong' : '';
              return `<button class="quiz-choice ${cls}" data-action="quiz-answer" data-idx="${i}">
                        <strong>${esc(T.formatChordName(c.rootPc, c.qualityId))}</strong>
                        <small>${esc(t(`qualities.${c.qualityId}.name`))}</small>
                      </button>`;
            })
            .join('')}
        </div>
        <div class="quiz-verdict" role="status">
          ${
            answered
              ? `<strong class="${right ? 'is-right' : 'is-wrong'}">${esc(right ? t('practice.quizRight') : t('practice.quizWrong', { chord: answerName }))}</strong>
                 <span>${esc(t('practice.quizCompare'))}</span>
                 <button class="btn btn-primary btn-lg" data-action="quiz-next">${esc(t('practice.quizNext'))}</button>`
              : ''
          }
        </div>
        ${isEar && answered ? diagram : ''}
      </div>
    `;
  }

  // The two chords being practised, shared by the metronome and the one-minute challenge
  function getTransitionPair() {
    const vA = V.getBestVoicing(state.transitionA.rootPc, state.transitionA.qualityId, state.level);
    const vB = V.getBestVoicing(state.transitionB.rootPc, state.transitionB.qualityId, state.level);
    return { vA, vB, analysis: V.analyzeTransition(vA, vB) };
  }

  function pairLabel(key) {
    return key
      .split('|')
      .map((k) => {
        const c = parseChordKey(k);
        return T.formatChordName(c.rootPc, c.qualityId);
      })
      .join(' ↔ ');
  }

  function currentPairKey() {
    const [a, b] = [state.transitionA, state.transitionB].map((c) => chordKey(c.rootPc, c.qualityId));
    return Pr.pairKey(a, b);
  }

  function renderTransitionPair(compact) {
    const { vA, vB, analysis } = getTransitionPair();
    const pivotSet = new Set((analysis.pivots || []).map((p) => p.stringIndex));

    const card = (slot, barIdx, voicing) => {
      const chord = slot === 'A' ? state.transitionA : state.transitionB;
      const qualities = T.QUALITIES.filter((q) => T.isLevelAllowed(q.level, state.level) || q.id === chord.qualityId);
      return `
        <div class="trans-card ${state.transitionBar === barIdx ? 'is-playing' : ''}" data-trans-card="${barIdx}">
          ${
            compact
              ? ''
              : `<div class="trans-selects">
                  <span class="row-label">${esc(t(`practice.chord${slot}`))}</span>
                  <select class="select-sm" data-action="set-trans-chord" data-slot="${slot}" data-field="rootPc" aria-label="${esc(t(`practice.chord${slot}`))}">
                    ${T.NOTES.map((n, pc) => `<option value="${pc}" ${pc === chord.rootPc ? 'selected' : ''}>${n}</option>`).join('')}
                  </select>
                  <select class="select-sm" data-action="set-trans-chord" data-slot="${slot}" data-field="qualityId" aria-label="${esc(t(`practice.chord${slot}`))}">
                    ${qualities.map((q) => `<option value="${q.id}" ${q.id === chord.qualityId ? 'selected' : ''}>${esc(t(`qualities.${q.id}.short`))}</option>`).join('')}
                  </select>
                </div>`
          }
          <div class="trans-chord-name">${esc(T.formatChordName(chord.rootPc, chord.qualityId))}</div>
          <div class="trans-diagram" data-action="audition-trans" data-slot="${slot}">
            ${R.renderChordDiagramSVG(voicing, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded, pivotStrings: pivotSet })}
          </div>
        </div>`;
    };

    return `
      <div class="transition-pair ${compact ? 'is-compact' : ''}">
        ${card('A', 0, vA)}
        ${
          compact
            ? ''
            : `<div class="trans-middle">
                <button class="btn btn-ghost" data-action="swap-trans" title="${esc(t('practice.swapChords'))}">${ic('swap', 16)}</button>
                <div class="trans-pivot-box type-${analysis.type}">
                  <div class="tpb-title">${esc(t('practice.pivotAnalysis'))}</div>
                  <p>${esc(formatPivotText(analysis))}</p>
                </div>
              </div>`
        }
        ${card('B', 1, vB)}
      </div>
    `;
  }

  function renderTransitionStage() {
    return `
      <div class="panel transition-stage">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">${esc(t('practice.transitionTitle'))}</h2>
            <p class="panel-sub">${esc(t('practice.transitionDesc'))}</p>
          </div>
          <div class="prog-playback-controls">
            <label class="bpm-control">
              <span>${state.transitionBpm} ${esc(t('common.bpm'))}</span>
              <input type="range" min="48" max="${TRANS_BPM_MAX}" value="${state.transitionBpm}" data-action="set-trans-bpm" aria-label="${esc(t('common.bpm'))}"/>
            </label>
            <select class="select-sm" data-action="set-trans-beats" aria-label="${esc(t('practice.beatsPerChord'))}">
              ${[2, 4, 8]
                .map((b) => `<option value="${b}" ${state.transitionBeats === b ? 'selected' : ''}>${b} ${esc(t('practice.beatsPerChord'))}</option>`)
                .join('')}
            </select>
            <select class="select-sm" data-action="set-trans-ramp" aria-label="${esc(t('practice.rampLabel'))}">
              ${TRANS_RAMPS.map((n) => `<option value="${n}" ${state.transitionRamp === n ? 'selected' : ''}>${esc(n ? t('practice.rampOn', { n }) : t('practice.rampOff'))}</option>`).join('')}
            </select>
            <label class="toggle-chip ${state.transitionCountIn ? 'is-on' : ''}">
              <input type="checkbox" data-action="toggle-trans-countin" ${state.transitionCountIn ? 'checked' : ''}/>
              <span>${esc(t('common.countIn'))}</span>
            </label>
            <button id="metroPlayBtn" class="btn btn-primary ${A.isPlaying() ? 'is-active' : ''}" data-action="toggle-metronome">
              ${ic(A.isPlaying() ? 'stop' : 'play', 14)} ${esc(t(A.isPlaying() ? 'practice.stopMetronome' : 'practice.startMetronome'))}
            </button>
          </div>
        </div>
        <div class="beat-dots-row">
          ${Array.from({ length: state.transitionBeats })
            .map((_, i) => `<span class="beat-dot ${i === 0 ? 'is-accent' : ''} ${state.transitionBeat === i ? 'is-lit' : ''}" data-beat-dot="${i}">${i + 1}</span>`)
            .join('')}
        </div>
        ${renderTransitionPair(false)}
      </div>
    `;
  }

  function renderMinuteStage() {
    const { phase, count } = state.minute;
    const running = phase === 'count' || phase === 'run';
    const pair = currentPairKey();
    const record = state.minuteRecords[pair];
    const same = pair.split('|')[0] === pair.split('|')[1];
    const bars = record
      ? `<div class="minute-history" aria-hidden="true">
          ${record.runs.map((r) => `<i class="${r.n === record.best ? 'is-best' : ''}" style="height:${Math.max(8, Math.round((r.n / Math.max(1, record.best)) * 100))}%"></i>`).join('')}
        </div>`
      : '';

    let controls = '';
    if (phase === 'enter') {
      controls = `
        <label class="minute-ask" for="minuteCount">${esc(t('practice.minuteAsk'))}</label>
        <div class="minute-stepper">
          <button class="btn btn-secondary" data-action="minute-step" data-delta="-1" aria-label="-1">−</button>
          <input id="minuteCount" type="number" inputmode="numeric" min="0" max="${Pr.MINUTE_MAX}" value="${count || ''}" placeholder="0"/>
          <button class="btn btn-secondary" data-action="minute-step" data-delta="1" aria-label="+1">+</button>
        </div>
        <div class="fc-cover-actions">
          <button class="btn btn-ghost" data-action="minute-discard">${esc(t('practice.minuteDiscard'))}</button>
          <button class="btn btn-primary" data-action="minute-save">${ic('check', 14)} ${esc(t('practice.minuteSave'))}</button>
        </div>`;
    } else if (running) {
      controls = `
        <button class="btn btn-secondary minute-tap" data-action="minute-tap" ${phase === 'count' ? 'disabled' : ''}>
          ${esc(t('practice.minuteTap'))} <strong data-minute-count>${count}</strong>
        </button>
        <p class="minute-note">${esc(t('practice.minuteTapHint'))}</p>
        <button class="btn btn-ghost" data-action="minute-stop">${ic('stop', 14)} ${esc(t('common.stop'))}</button>`;
    } else {
      controls = `
        <div class="minute-record">${esc(record ? t('practice.minuteRecord', { n: record.best }) : t('practice.minuteNoRecord'))}</div>
        ${bars}
        <button class="btn btn-primary btn-lg" data-action="minute-start" ${same ? 'disabled' : ''}>${ic('play', 15)} ${esc(t('practice.minuteStart'))}</button>
        <p class="minute-note">${esc(t(same ? 'practice.minuteSameChord' : 'practice.minuteGoal'))}</p>`;
    }

    const pairRow = (key) => {
      const rec = state.minuteRecords[key];
      return `
        <span class="pair-chip ${key === pair ? 'is-active' : ''}">
          <button data-action="pick-pair" data-pair="${esc(key)}">
            <strong>${esc(pairLabel(key))}</strong>${rec ? `<small>${rec.best}</small>` : ''}
          </button>
          ${rec ? `<button class="pair-del" data-action="remove-pair-record" data-pair="${esc(key)}" title="${esc(t('common.remove'))}" aria-label="${esc(t('common.remove'))} ${esc(pairLabel(key))}">${ic('x', 12)}</button>` : ''}
        </span>`;
    };
    const known = Object.keys(state.minuteRecords).sort((x, y) => state.minuteRecords[x].best - state.minuteRecords[y].best);
    const suggested = Pr.SUGGESTED_PAIRS[state.level].filter((k) => !state.minuteRecords[k]);

    return `
      <div class="panel minute-stage">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">${esc(t('practice.minuteTitle'))}</h2>
            <p class="panel-sub">${esc(t('practice.minuteDesc'))}</p>
          </div>
        </div>
        <div class="minute-layout ${running ? 'is-running' : ''}">
          <div class="minute-main">
            ${
              phase === 'enter'
                ? ''
                : `<div class="minute-clock" data-minute-clock>
                    <div>
                      <strong data-minute-time>${phase === 'idle' ? 60 : minuteSecondsLeft()}</strong>
                      <small data-minute-label>${esc(t(phase === 'count' ? 'practice.minuteReady' : 'practice.minuteSeconds'))}</small>
                    </div>
                  </div>`
            }
            ${controls}
          </div>
          ${renderTransitionPair(running || phase === 'enter')}
        </div>
      </div>
      ${
        running || phase === 'enter'
          ? ''
          : `<div class="panel">
              ${known.length ? `<h3 class="row-label">${esc(t('practice.minutePairs'))}</h3><div class="pair-list">${known.map(pairRow).join('')}</div>` : ''}
              ${suggested.length ? `<h3 class="row-label">${esc(t('practice.minuteSuggested'))}</h3><div class="pair-list">${suggested.map(pairRow).join('')}</div>` : ''}
            </div>`
      }
    `;
  }

  // One-minute challenge: 3 seconds to get ready, 60 to play, then the player types the count (both hands are busy)
  let minuteTimer = null;
  function minuteSecondsLeft() {
    const m = state.minute;
    const until = m.phase === 'count' ? m.startsAt : m.endsAt;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
  }

  function startMinute() {
    stopAudioAndResetIndicators();
    const startsAt = Date.now() + 3000;
    state.minute = { phase: 'count', count: 0, pair: currentPairKey(), startsAt, endsAt: startsAt + 60000 };
    A.scheduleClicks([
      { at: 0 }, { at: 1 }, { at: 2 }, { at: 3, accent: true },
      { at: 63, accent: true }, { at: 63.18, accent: true }, { at: 63.36, accent: true }
    ]);
    keepScreenOn(true);
    minuteTimer = setInterval(tickMinute, 100);
    render();
    const clock = document.querySelector('.minute-stage');
    if (clock) clock.scrollIntoView({ block: 'nearest' });
  }

  function tickMinute() {
    const m = state.minute;
    const now = Date.now();
    if (m.phase === 'count' && now >= m.startsAt) {
      m.phase = 'run';
      render();
    } else if (m.phase === 'run' && now >= m.endsAt) {
      m.phase = 'enter';
      clearInterval(minuteTimer);
      keepScreenOn(false);
      render();
    }
    const time = document.querySelector('[data-minute-time]');
    if (time && m.phase !== 'enter') time.textContent = minuteSecondsLeft();
    const clock = document.querySelector('[data-minute-clock]');
    if (clock) clock.style.setProperty('--left', m.phase === 'run' ? Math.max(0, (m.endsAt - now) / 60000) : 1);
  }

  function cancelMinute() {
    if (state.minute.phase !== 'count' && state.minute.phase !== 'run') return;
    clearInterval(minuteTimer);
    keepScreenOn(false);
    state.minute = { phase: 'idle', count: 0 };
  }

  function tapMinute() {
    if (state.minute.phase !== 'run') return;
    state.minute.count = Math.min(Pr.MINUTE_MAX, state.minute.count + 1);
    const el = document.querySelector('[data-minute-count]');
    if (el) el.textContent = state.minute.count;
  }

  function saveMinute() {
    const input = document.getElementById('minuteCount');
    const n = Math.max(0, Math.min(Pr.MINUTE_MAX, Math.round(Number(input && input.value)) || 0));
    const { pair } = state.minute;
    state.minute = { phase: 'idle', count: 0 };
    if (n > 0) {
      const before = state.minuteRecords[pair];
      state.minuteRecords[pair] = Pr.addMinuteRun(before, n, Date.now());
      savePersistedState();
      showToast(
        !before || n > before.best ? t('practice.minuteNewRecord', { n }) : t('practice.minuteSaved', { n, best: before.best }),
        { long: true }
      );
    }
    render();
  }

  function renderPracticeView() {
    const tabs = [
      ['flashcards', 'cards', 'practice.flashcardTab'],
      ['transitions', 'metronome', 'practice.transitionTab'],
      ['minute', 'timer', 'practice.minuteTab']
    ];
    const body =
      state.practiceSubTab === 'transitions'
        ? renderTransitionStage()
        : state.practiceSubTab === 'minute'
          ? renderMinuteStage()
          : renderDeckBarAndStage();
    return `
      <section class="view-practice">
        <div class="subtab-bar">
          ${tabs
            .map(
              ([id, icon, label]) => `
            <button class="subtab-btn ${state.practiceSubTab === id ? 'is-active' : ''}" data-action="set-practice-subtab" data-subtab="${id}">
              ${ic(icon, 16)} ${esc(t(label))}
            </button>`
            )
            .join('')}
        </div>
        ${body}
      </section>
    `;
  }

  function renderDeckBarAndStage() {
    // The stage picks the card or the question: build it first, the bar then shows up-to-date figures
    const stage = state.fcMode === 'play' ? renderFlashcardStage() : renderQuizStage();
    return renderDeckBar() + stage;
  }

  // =========================================================
  // TAB 5: PERSONAL NOTEBOOK
  // =========================================================
  function savedProgressionMeta(sp) {
    const parts = [
      keyName(sp.keyRootPc, sp.keyMode)
    ];
    if (sp.capo) parts.push(`${t('common.capo')} ${sp.capo}`);
    if (sp.bpm) parts.push(`${sp.bpm} ${t('common.bpm')}`);
    if (sp.pattern) parts.push(t(`progressions.patterns.${sp.pattern}`));
    return parts.join(' · ');
  }

  function renderNotebookView() {
    return `
      <section class="view-notebook">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title with-icon">${ic('notebook', 18)} ${esc(t('notebook.title'))}</h2>
              <p class="panel-sub">${esc(t('notebook.subtitle'))}</p>
            </div>
            <div class="notebook-io">
              ${state.favorites.length + state.savedProgressions.length > 0 ? `<button class="btn btn-secondary" data-action="print">${ic('printer', 15)} ${esc(t('common.print'))}</button>` : ''}
              <button class="btn btn-secondary" data-action="export-notebook">${ic('download', 15)} ${esc(t('notebook.exportBtn'))}</button>
              <label class="btn btn-secondary file-btn">
                ${ic('upload', 15)} ${esc(t('notebook.importBtn'))}
                <input type="file" id="importNotebookInput" accept="application/json" hidden/>
              </label>
            </div>
          </div>
        </div>

        <div class="panel">
          <h3 class="panel-title">${esc(t('notebook.favoritesTitle'))} (${state.favorites.length})</h3>
          ${
            state.favorites.length === 0
              ? `<p class="empty-msg">${esc(t('notebook.noFavorites'))}</p>`
              : `<div class="fav-cards-grid">
                  ${state.favorites
                    .map((key) => {
                      const { rootPc, qualityId } = parseChordKey(key);
                      const name = T.formatChordName(rootPc, qualityId);
                      const v = V.getBestVoicing(rootPc, qualityId, state.level);
                      const note = state.notes[key] || '';
                      const m = state.mastery[key];
                      const mastered = m && m.level >= Pr.MASTERED_LEVEL;
                      return `
                        <div class="fav-card">
                          <div class="fav-top">
                            <span class="fav-name">${esc(name)}</span>
                            <span class="badge ${mastered ? 'badge-mastered' : 'badge-soft'}">
                              ${esc(t(mastered ? 'notebook.masteredBadge' : 'notebook.learningBadge'))}
                            </span>
                            <button class="psc-del" data-action="remove-fav" data-key="${esc(key)}" title="${esc(t('common.remove'))}">${ic('x', 13)}</button>
                          </div>
                          <div class="fav-svg" data-action="audition-diatonic" data-root="${rootPc}" data-quality="${qualityId}">
                            ${R.renderChordDiagramSVG(v, { size: 'mini', leftHanded: state.leftHanded })}
                          </div>
                          ${note ? `<div class="fav-note">“${esc(note)}”</div>` : ''}
                          <button class="btn btn-sm btn-secondary" data-action="jump-explorer" data-root="${rootPc}" data-quality="${qualityId}">
                            ${esc(t('common.openInExplorer'))} ${ic('arrowUpRight', 13)}
                          </button>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <div class="panel">
          <h3 class="panel-title">${esc(t('notebook.progressionsTitle'))} (${state.savedProgressions.length})</h3>
          ${
            state.savedProgressions.length === 0
              ? `<p class="empty-msg">${esc(t('notebook.noProgressions'))}</p>`
              : `<div class="saved-progs-list">
                  ${state.savedProgressions
                    .map(
                      (sp) => `
                    <div class="saved-prog-row">
                      <div>
                        <div class="sp-title">${esc(sp.title || t('progressions.builderTitle'))}</div>
                        <div class="sp-meta">${esc(savedProgressionMeta(sp))}</div>
                        <div class="sp-chords">
                          ${sp.steps.map((s) => `<span class="pc-chord-pill">${esc(T.formatChordName(s.rootPc, s.qualityId))}${beatsMark(s)}</span>`).join('')}
                        </div>
                      </div>
                      <div class="sp-actions">
                        <button class="btn btn-sm btn-primary" data-action="load-saved-prog" data-id="${esc(sp.id)}">${esc(t('notebook.loadInProgressions'))}</button>
                        <button class="btn btn-sm btn-ghost" data-action="share-saved-prog" data-id="${esc(sp.id)}" title="${esc(t('common.share'))}" aria-label="${esc(t('common.share'))}">${ic('link', 14)}</button>
                        <button class="btn btn-sm btn-ghost" data-action="delete-saved-prog" data-id="${esc(sp.id)}" title="${esc(t('common.remove'))}" aria-label="${esc(t('common.remove'))}">${ic('x', 13)}</button>
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </section>
    `;
  }

  // =========================================================
  // PRINTING: a sheet made for paper, not a copy of the screen (print button, or Ctrl+P)
  // =========================================================
  function keyName(pc, mode) {
    return `${T.noteName(pc, T.preferFlatForKey(pc, mode))} ${t(mode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale')}`;
  }

  function printMeta(suite, barLength) {
    const { keyRootPc, keyMode, capo } = suite;
    const key = keyName(keyRootPc, keyMode);
    return [
      capo ? t('progressions.capoActiveBadge', { capo, shapeKey: keyName(T.normalizePc(keyRootPc - capo), keyMode), key }) : key,
      `${barLength}/4`,
      suite.bpm ? `${suite.bpm} ${t('common.bpm')}` : '',
      suite.pattern ? t(`progressions.patterns.${suite.pattern}`) : ''
    ]
      .filter(Boolean)
      .join(' · ');
  }

  // Four bars per line; "%" repeats the chord of the bar before
  function printChart(steps, barLength) {
    const emptyBeats = (bar) => barLength - bar.reduce((sum, part) => sum + part.beats, 0); // unfinished last bar
    return `
      <div class="ps-chart">
        ${P.layoutBars(steps, barLength)
          .map(
            (bar) => `
          <div class="ps-bar">
            ${bar
              .map(
                (part) => `
              <div class="ps-part is-beats-${part.beats}">
                ${part.held ? '<span class="ps-held">%</span>' : `<strong>${esc(steps[part.step].name)}</strong><small>${esc(steps[part.step].roman || '')}</small>`}
              </div>`
              )
              .join('')}
            ${emptyBeats(bar) ? `<div class="ps-part is-beats-${emptyBeats(bar)}"></div>` : ''}
          </div>`
          )
          .join('')}
      </div>`;
  }

  function printShapes(shapes) {
    return `
      <div class="ps-shapes">
        ${shapes
          .map(
            (s) => `
          <figure class="ps-shape">
            <figcaption><strong>${esc(s.name)}</strong>${s.label ? `<small>${esc(s.label)}</small>` : ''}</figcaption>
            ${R.renderChordDiagramSVG(s.voicing, { size: 'card', leftHanded: state.leftHanded })}
            ${s.note ? `<p>${esc(s.note)}</p>` : ''}
          </figure>`
          )
          .join('')}
      </div>
      <p class="ps-fingers">${[1, 2, 3, 4].map((f) => `<strong>${f}</strong> ${esc(t(`explorer.fingerNames.f${f}`))}`).join(' &nbsp; ')}</p>`;
  }

  function printTitle(title, meta) {
    return `
      <header class="ps-head">
        <h1>${esc(title)}</h1>
        <span class="ps-brand">FretAtlas</span>
      </header>
      ${meta ? `<p class="ps-meta">${esc(meta)}</p>` : ''}`;
  }

  // { title, html } for the current screen, or null when there is no sheet for it
  function getPrintSheet() {
    if (state.tab === 'explorer') {
      const { list } = getActiveExplorerVoicings();
      const title = T.formatChordName(state.rootPc, state.qualityId);
      const notes = T.getChordNotes(state.rootPc, state.qualityId).map((n) => `${n.name} (${n.label})`);
      const own = state.notes[chordKey(state.rootPc, state.qualityId)];
      const shapes = list.map((voicing) => ({
        name: voicing.minFret === 0 ? t('common.open') : `${t('common.fret')} ${voicing.minFret}`,
        label: t(`shapes.${voicing.shape}`),
        voicing
      }));
      return {
        title,
        html: `${printTitle(`${title} — ${T.noteName(state.rootPc)} ${t(`qualities.${state.qualityId}.name`)}`, notes.join(' · '))}
          ${own ? `<p class="ps-note">${esc(own)}</p>` : ''}
          ${printShapes(shapes)}`
      };
    }

    if (state.tab === 'progressions') {
      const active = getActiveProgressionData();
      const steps = active.steps.map((s) => ({ name: state.capo > 0 ? s.shapeName : s.soundingName, roman: s.roman, beats: s.beats, voicing: s.voicing }));
      const seen = new Set();
      const shapes = steps.filter((s) => {
        const id = `${s.name} ${V.fretsCode(s.voicing.frets)}`;
        return !seen.has(id) && seen.add(id);
      });
      return {
        title: active.title,
        html: `${printTitle(active.title, printMeta(state, active.barLength))}
          ${renderPatternBeatStrip(state.pattern, active.barLength)}
          ${printChart(steps, active.barLength)}
          ${printShapes(shapes)}`
      };
    }

    if (state.tab === 'notebook') {
      const favorites = state.favorites.map((key) => {
        const { rootPc, qualityId } = parseChordKey(key);
        return { name: T.formatChordName(rootPc, qualityId), voicing: V.getBestVoicing(rootPc, qualityId, state.level), note: state.notes[key] };
      });
      const suites = state.savedProgressions.map((sp) => {
        const capo = sp.capo || 0;
        const flat = T.preferFlatForKey(T.normalizePc(sp.keyRootPc - capo), sp.keyMode);
        const { barLength } = A.buildLoopTimeline(sp.steps, P.STRUM_PATTERNS.folk);
        const steps = sp.steps.map((s) => ({
          name: T.formatChordName(T.normalizePc(s.rootPc - capo), s.qualityId, flat),
          roman: T.describeDegree(s.rootPc, s.qualityId, sp.keyRootPc, sp.keyMode).roman,
          beats: s.beats
        }));
        return `
          <section class="ps-suite">
            <h2>${esc(sp.title || t('progressions.builderTitle'))}</h2>
            <p class="ps-meta">${esc(printMeta(sp, barLength))}</p>
            ${printChart(steps, barLength)}
          </section>`;
      });
      return {
        title: t('notebook.title'),
        html: `${printTitle(t('notebook.title'))}
          ${favorites.length ? `<h2>${esc(t('notebook.favoritesTitle'))}</h2>${printShapes(favorites)}` : ''}
          ${suites.join('')}`
      };
    }
    return null;
  }

  // The sheet is written just before the browser lays out the pages
  function setUpPrinting() {
    const screenTitle = document.title;
    global.addEventListener('beforeprint', () => {
      let el = document.getElementById('printSheet');
      if (!el) {
        el = document.createElement('div');
        el.id = 'printSheet';
        el.className = 'print-sheet';
        document.body.appendChild(el);
      }
      const sheet = getPrintSheet();
      el.innerHTML = sheet ? sheet.html : '';
      document.body.classList.toggle('has-print-sheet', !!sheet);
      // Also the name proposed for a PDF
      if (sheet) document.title = `${sheet.title} — FretAtlas`;
      document.documentElement.setAttribute('data-theme', 'light');
    });
    global.addEventListener('afterprint', () => {
      document.title = screenTitle;
      applyTheme();
    });
  }

  // =========================================================
  // MASTER RENDER
  // =========================================================
  // A full re-render replaces the DOM: carry over sideways scroll (neck, timeline) and keyboard focus
  let lastRenderedView = '';
  let keyboardNav = false; // true once Tab is used, false again at the next click or touch
  function captureUiPosition(view) {
    if (view !== lastRenderedView) return () => {};
    const scrollers = ['.fretboard-scroll', '.prog-timeline', '.quality-strip', '.voicings-grid']
      .map((sel) => ({ sel, el: document.querySelector(sel) }))
      .filter((x) => x.el)
      .map((x) => ({ sel: x.sel, left: x.el.scrollLeft }));
    const active = document.activeElement;
    // Only for keyboard users: after a mouse click, Space must keep playing the chord
    const keyboardFocus = keyboardNav && active && active.matches && active.matches('[data-action]');
    const focusData = keyboardFocus ? JSON.stringify(active.dataset) : null;
    return () => {
      scrollers.forEach(({ sel, left }) => {
        const el = document.querySelector(sel);
        if (el) el.scrollLeft = left;
      });
      if (focusData) {
        const same = Array.from(document.querySelectorAll('[data-action]')).find(
          (el) => el.getClientRects().length > 0 && JSON.stringify(el.dataset) === focusData
        );
        if (same) same.focus({ preventScroll: true });
      }
    };
  }

  // On phones the search sits under the chord: after a search, come back up to the chord it found
  function revealChordCard() {
    const card = document.querySelector('.hero-chord-card');
    const header = document.getElementById('appHeader');
    if (card && header && card.getBoundingClientRect().top < header.getBoundingClientRect().bottom) card.scrollIntoView({ block: 'start' });
  }

  // In strips that scroll sideways (phones), bring the active item into view
  let lastShownVoicing = '';
  function revealActiveItems() {
    if (state.tab !== 'explorer') return;
    const reveal = (boxSel, itemSel) => {
      const box = document.querySelector(boxSel);
      const item = box && box.scrollWidth > box.clientWidth + 1 ? box.querySelector(itemSel) : null;
      if (!item) return;
      const b = box.getBoundingClientRect();
      const i = item.getBoundingClientRect();
      if (i.left < b.left || i.right > b.right) box.scrollLeft += i.left + i.width / 2 - (b.left + b.width / 2);
    };
    reveal('.quality-strip', '.is-active');
    reveal('.voicings-grid', '.is-selected');
    // The neck follows the hand only when the shape changes, so a manual scroll is never undone
    const shown = `${state.rootPc}:${state.qualityId}:${state.voicingIdx}:${state.level}`;
    if (shown !== lastShownVoicing) reveal('.fretboard-scroll', '.fb-active-zone');
    lastShownVoicing = shown;
  }

  function render() {
    const view = `${state.tab}:${state.stageMode}:${state.practiceSubTab}`;
    const restoreUiPosition = captureUiPosition(view);
    applyTheme();
    renderHeader();

    const main = document.getElementById('appMain');
    if (!main) return;

    if (state.tab === 'explorer') main.innerHTML = renderExplorerView();
    else if (state.tab === 'progressions') main.innerHTML = renderProgressionsView();
    else if (state.tab === 'reverse') main.innerHTML = renderReverseView();
    else if (state.tab === 'practice') main.innerHTML = renderPracticeView();
    else if (state.tab === 'notebook') main.innerHTML = renderNotebookView();

    bindDynamicInputs();
    restoreUiPosition();
    revealActiveItems();
    // A new tab opens at its top, not at the scroll position of the previous one
    if (lastRenderedView && lastRenderedView.split(':')[0] !== state.tab) global.scrollTo(0, 0);
    lastRenderedView = view;
    syncAddress();
  }

  // What the atlas cannot show exactly as typed: unknown chord or slash bass
  function searchNote(parsed, query) {
    if (!parsed) return '';
    const chord = T.formatChordName(parsed.rootPc, parsed.qualityId);
    if (parsed.unknown) return t('common.searchUnknown', { query: query.trim(), chord });
    if (parsed.slashBass) return t('common.searchSlash', { chord, bass: parsed.slashBass });
    return '';
  }

  function updateSearchDropdown(query) {
    const dd = document.getElementById('chordSearchDropdown');
    if (!dd) return;
    const clean = (query || '').trim();
    if (!clean) {
      dd.innerHTML = '';
      dd.classList.remove('is-open');
      return;
    }

    const parsed = T.parseChordCandidates(clean);
    const candidates = parsed.map((p) => ({ rootPc: p.rootPc, qualityId: p.qualityId }));
    const best = parsed[0];
    if (best && !best.unknown) {
      T.QUALITIES.forEach((q) => {
        const seen = candidates.some((c) => c.rootPc === best.rootPc && c.qualityId === q.id);
        if (!seen && candidates.length < 6) candidates.push({ rootPc: best.rootPc, qualityId: q.id });
      });
    }

    if (!candidates.length) {
      dd.innerHTML = `<div class="sd-empty">${esc(t('common.noResults'))}</div>`;
      dd.classList.add('is-open');
      return;
    }

    const note = searchNote(best, clean);
    dd.innerHTML = (note ? `<div class="sd-note">${esc(note)}</div>` : '') + candidates
      .map(
        (c) => `
      <button class="sd-item" data-action="pick-search-chord" data-root="${c.rootPc}" data-quality="${c.qualityId}">
        <strong>${esc(T.formatChordName(c.rootPc, c.qualityId))}</strong>
        <span>${esc(T.noteName(c.rootPc))} ${esc(t(`qualities.${c.qualityId}.name`))}</span>
      </button>
    `
      )
      .join('');
    dd.classList.add('is-open');
  }

  // =========================================================
  // EVENTS & INTERACTIVITY
  // =========================================================
  // An import replaces the notebook: say what comes in and what goes away first
  function confirmImport(imported) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog';
    dialog.setAttribute('aria-labelledby', 'importDialogTitle');
    dialog.innerHTML = `
      <form method="dialog">
        <h2 id="importDialogTitle" class="panel-title">${esc(t('notebook.importConfirmTitle'))}</h2>
        <p>${esc(t('notebook.importConfirmText'))}</p>
        <dl class="import-counts">
          ${[
            ['favorites', 'importCountFavorites'],
            ['savedProgressions', 'importCountProgressions'],
            ['notes', 'importCountNotes'],
            ['minuteRecords', 'importCountRecords']
          ]
            .filter(([key]) => imported[key])
            .map(([key, label]) => `<dt>${esc(t(`notebook.${label}`))}</dt><dd>${Object.keys(state[key]).length} → ${Object.keys(imported[key]).length}</dd>`)
            .join('')}
        </dl>
        <div class="app-dialog-actions">
          <button class="btn btn-secondary" value="cancel">${esc(t('common.cancel'))}</button>
          <button class="btn btn-primary" value="replace">${esc(t('notebook.importReplaceBtn'))}</button>
        </div>
      </form>`;
    document.body.appendChild(dialog);
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => {
        dialog.remove();
        resolve(dialog.returnValue === 'replace');
      });
      dialog.showModal();
    });
  }

  function bindDynamicInputs() {
    const langSel = document.getElementById('langSelect');
    if (langSel) {
      langSel.onchange = () => {
        I.setLang(langSel.value);
        render();
      };
    }

    const searchInput = document.getElementById('chordSearchInput');
    if (searchInput) {
      searchInput.oninput = (e) => {
        state.searchQuery = e.target.value;
        updateSearchDropdown(state.searchQuery);
      };
      searchInput.onfocus = () => {
        // Leave room for the results above the on-screen keyboard
        if (global.matchMedia('(max-width: 720px)').matches) searchInput.closest('.picker-ribbon').scrollIntoView({ block: 'start' });
      };
      searchInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          const parsed = T.parseChordQuery(state.searchQuery);
          const note = searchNote(parsed, state.searchQuery);
          if (parsed) {
            state.rootPc = parsed.rootPc;
            state.qualityId = parsed.qualityId;
            state.voicingIdx = 0;
            state.highlightFinger = 0;
            state.searchQuery = '';
            recordRecentChord(state.rootPc, state.qualityId);
            savePersistedState();
            render();
            revealChordCard();
            playExplorerVoicing('down');
            if (note) showToast(note, { long: true });
          }
        }
      };
    }

    const noteInput = document.getElementById('personalNoteInput');
    if (noteInput) {
      noteInput.oninput = (e) => {
        const k = chordKey(state.rootPc, state.qualityId);
        const val = e.target.value;
        if (val.trim()) state.notes[k] = val;
        else delete state.notes[k];
        savePersistedState();
      };
    }

    const minuteInput = document.getElementById('minuteCount');
    if (minuteInput) {
      minuteInput.onkeydown = (e) => {
        if (e.key === 'Enter') saveMinute();
      };
    }

    const importInput = document.getElementById('importNotebookInput');
    if (importInput) {
      importInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const imported = cleanNotebook(JSON.parse(reader.result));
            if (!Object.keys(imported).length) throw new Error('not a FretAtlas notebook');
            confirmImport(imported).then((ok) => {
              if (!ok) return;
              withUndo(t('notebook.importSuccess'), NOTEBOOK_KEYS, () => Object.assign(state, imported));
            });
          } catch (_) {
            showToast(t('notebook.importError'));
          }
        };
        reader.readAsText(file);
      };
    }
  }

  function handleHover(e) {
    // Finger chip hover preview
    const fChip = e.target.closest && e.target.closest('.finger-chip');
    if (fChip && state.tab === 'explorer') {
      const f = parseInt(fChip.getAttribute('data-finger-chip'), 10);
      if (f && state.highlightFinger === 0) {
        document.querySelectorAll('.fretboard-svg .fb-note-dot, .fretboard-svg .fb-open-dot').forEach((g) => {
          const gf = parseInt(g.getAttribute('data-finger'), 10) || 0;
          g.classList.toggle('is-dimmed', gf !== f);
        });
        document.querySelectorAll('.hero-diagram-wrap .cb-dot, .hero-diagram-wrap .cb-open').forEach((g) => {
          const gf = parseInt(g.getAttribute('data-cb-finger'), 10) || 0;
          g.classList.toggle('is-dimmed', gf !== f);
        });
      }
      return;
    }

    // Fretboard dot hover live readout
    const dot = e.target.closest && e.target.closest('.fb-note-dot, .fb-open-dot, .fb-ghost-dot');
    const readout = document.getElementById('fbHoverReadout');
    if (dot && readout) {
      const s = parseInt(dot.getAttribute('data-string'), 10);
      const f = parseInt(dot.getAttribute('data-fret'), 10);
      const note = dot.getAttribute('data-note') || '';
      const ivKey = dot.getAttribute('data-interval') || '1';
      const ivName = t(`intervals.${ivKey}.name`);
      const fretLabel = f === 0 ? t('common.open') : `${t('common.fret')} ${f}`;
      readout.textContent = t('explorer.hoverDetail', {
        string: 6 - s,
        fretLabel,
        note,
        interval: ivName
      });
      readout.classList.add('is-live');
    }
  }

  function handleHoverOut(e) {
    const fChip = e.target.closest && e.target.closest('.finger-chip');
    if (fChip && state.highlightFinger === 0) {
      applyFingerSpotlight(0);
    }
    const dot = e.target.closest && e.target.closest('.fb-note-dot, .fb-open-dot, .fb-ghost-dot');
    const readout = document.getElementById('fbHoverReadout');
    if (dot && readout) {
      readout.textContent = t('explorer.clickStringTip');
      readout.classList.remove('is-live');
    }
  }

  function handleChange(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.getAttribute('data-action');

    if (act === 'set-volume') {
      const pct = parseInt(el.value, 10) || 0;
      A.setMuted(pct === 0);
      A.setVolume(pct / 100);
      const num = el.parentElement && el.parentElement.querySelector('.vol-num');
      if (num) num.textContent = `${pct}%`;
    } else if (act === 'toggle-full-neck') {
      state.showAllChordTones = !!el.checked;
      savePersistedState();
      render();
    } else if (act === 'toggle-compare-base') {
      state.compareBase = !!el.checked;
      savePersistedState();
      render();
    } else if (act === 'toggle-sevenths') {
      state.useSevenths = !!el.checked;
      savePersistedState();
      render();
    } else if (act === 'set-capo') {
      state.capo = parseInt(el.value, 10) || 0;
      state.progVoicingOverrides = {};
      stopAudioAndResetIndicators();
      savePersistedState();
      render();
    } else if (act === 'set-pattern') {
      state.pattern = el.value;
      savePersistedState();
      if (A.isPlaying() && state.tab === 'progressions') startCurrentProgressionLoop(false);
      render();
    } else if (act === 'set-custom-title') {
      // No render(): it would swallow the click that made the field lose focus
      state.customTitle = el.value.trim();
      el.value = state.customTitle;
      savePersistedState();
      const barTitle = document.querySelector('.ppb-title');
      if (barTitle) barTitle.textContent = state.customTitle || t('progressions.builderTitle');
    } else if (act === 'toggle-prog-countin') {
      state.progCountIn = !!el.checked;
      savePersistedState();
      render();
    } else if (act === 'set-builder-chord') {
      const field = el.getAttribute('data-field');
      state.builderChord[field] = field === 'rootPc' ? parseInt(el.value, 10) : el.value;
      const { rootPc, qualityId } = state.builderChord;
      const shape = V.getBestVoicing(T.normalizePc(rootPc - state.capo), qualityId, state.level);
      if (shape && !A.isPlaying()) A.playChord(shape.frets, { mode: 'down', capo: state.capo });
      render();
    } else if (act === 'set-step-beats') {
      const idx = parseInt(el.getAttribute('data-idx'), 10);
      const beats = parseInt(el.value, 10) || 4;
      const wasPlaying = A.isPlaying();
      editCustomSteps((rows) => {
        if (rows[idx]) rows[idx].step = Object.assign({}, rows[idx].step, { beats });
      });
      savePersistedState();
      if (wasPlaying) startCurrentProgressionLoop(false);
      render();
    } else if (act === 'set-bpm') {
      state.bpm = parseInt(el.value, 10) || 100;
      savePersistedState();
      const lbl = el.parentElement && el.parentElement.querySelector('span');
      if (lbl) lbl.textContent = `${state.bpm} ${t('common.bpm')}`;
      if (A.isPlaying() && state.tab === 'progressions') A.setLoopBpm(state.bpm);
    } else if (act === 'set-trans-bpm') {
      state.transitionBpm = parseInt(el.value, 10) || 76;
      const lbl = el.parentElement && el.parentElement.querySelector('span');
      if (lbl) lbl.textContent = `${state.transitionBpm} ${t('common.bpm')}`;
      if (A.isPlaying() && state.tab === 'practice') {
        A.setLoopBpm(state.transitionBpm);
        state.transitionLiveBpm = state.transitionBpm;
      }
      savePersistedState();
    } else if (act === 'set-trans-ramp') {
      state.transitionRamp = parseInt(el.value, 10) || 0;
      savePersistedState();
      if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
    } else if (act === 'toggle-trans-countin') {
      state.transitionCountIn = !!el.checked;
      savePersistedState();
      render();
    } else if (act === 'set-trans-beats') {
      state.transitionBeats = parseInt(el.value, 10) || 4;
      savePersistedState();
      if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
      render();
    } else if (act === 'set-trans-chord') {
      const slot = el.getAttribute('data-slot');
      const field = el.getAttribute('data-field');
      const target = slot === 'A' ? state.transitionA : state.transitionB;
      target[field] = field === 'rootPc' ? parseInt(el.value, 10) : el.value;
      savePersistedState();
      if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
      render();
    }
  }

  function startCurrentProgressionLoop(countIn) {
    const items = getActiveProgressionData().steps.map((st) => ({ frets: st.voicing.frets, capo: state.capo, beats: st.beats }));
    A.startProgressionLoop(items, {
      bpm: state.bpm,
      pattern: state.pattern,
      countIn,
      onBeat: (b) => {
        const counting = b.countIn !== undefined;
        state.playingStepIdx = counting ? -1 : b.step;
        state.playingBeatIdx = counting ? b.countIn : b.beatInBar;
        state.playingStepProgress = counting ? 0 : (b.beatInStep + 1) / b.beatsInStep;
        updatePlaybackHighlights();
      }
    });
    updatePlaybackHighlights();
  }

  function startCurrentTransitionMetronome() {
    const { vA, vB } = getTransitionPair();
    state.transitionLiveBpm = 0;
    A.startTransitionMetronome(
      { frets: vA.frets },
      { frets: vB.frets },
      {
        bpm: state.transitionBpm,
        beatsPerChord: state.transitionBeats,
        countIn: state.transitionCountIn ? 4 : 0,
        ramp: state.transitionRamp ? { step: state.transitionRamp, max: TRANS_BPM_MAX } : null,
        onBeat: ({ chord, beat, bpm }) => {
          state.transitionBar = chord;
          state.transitionBeat = beat;
          state.transitionLiveBpm = bpm;
          updatePlaybackHighlights();
        }
      }
    );
    updatePlaybackHighlights();
  }

  function handleClick(e) {
    if (!e.target.closest('.search-wrap')) {
      const dd = document.getElementById('chordSearchDropdown');
      if (dd) dd.classList.remove('is-open');
    }

    if (state.audioMenuOpen && !e.target.closest('.audio-popover-wrap')) {
      state.audioMenuOpen = false;
      renderHeader();
    }

    const ghostDot = e.target.closest('.fb-ghost-dot');
    if (ghostDot) {
      const midi = parseInt(ghostDot.getAttribute('data-midi'), 10);
      const s = parseInt(ghostDot.getAttribute('data-string'), 10);
      const f = parseInt(ghostDot.getAttribute('data-fret'), 10);
      if (!isNaN(midi)) {
        A.pluckNote(midi, 0.78, s);
        animateFretboardString(s, f);
      }
      return;
    }

    const target = e.target.closest('[data-action]');
    if (!target) return;
    const act = target.getAttribute('data-action');

    switch (act) {
      case 'toast-action': {
        const action = toastAction;
        hideToast();
        if (action) action.run();
        break;
      }

      case 'go-home':
        stopAudioAndResetIndicators();
        state.tab = 'explorer';
        state.stageMode = false;
        render();
        break;

      case 'switch-tab':
        stopAudioAndResetIndicators();
        state.tab = target.getAttribute('data-tab');
        state.stageMode = false;
        state.audioMenuOpen = false;
        render();
        break;

      case 'set-level':
        state.level = target.getAttribute('data-level');
        state.voicingIdx = 0;
        state.highlightFinger = 0;
        state.progVoicingOverrides = {};
        resetExercise();
        savePersistedState();
        render();
        break;

      case 'toggle-theme':
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        savePersistedState();
        render();
        break;

      case 'toggle-lefty':
        state.leftHanded = !state.leftHanded;
        savePersistedState();
        render();
        break;

      case 'toggle-audio-menu':
        state.audioMenuOpen = !state.audioMenuOpen;
        renderHeader();
        break;

      case 'set-tone': {
        const nextTone = target.getAttribute('data-tone');
        A.setTone(nextTone);
        A.setMuted(false);
        renderHeader();
        // Immediate musical preview of the newly selected guitar voice!
        const v = getActiveExplorerVoicings().active;
        if (v) A.playChord(v.frets, { mode: 'down' });
        break;
      }

      case 'toggle-mute':
        A.setMuted(!A.isMuted());
        renderHeader();
        break;

      // --- EXPLORER ---
      case 'select-root': {
        state.rootPc = parseInt(target.getAttribute('data-root'), 10);
        state.voicingIdx = 0;
        state.highlightFinger = 0;
        recordRecentChord(state.rootPc, state.qualityId);
        savePersistedState();
        render();
        playExplorerVoicing('down');
        break;
      }

      case 'select-quality':
      case 'morph-quality': {
        const prevVoicing = getActiveExplorerVoicings().active;
        state.qualityId = target.getAttribute('data-quality');
        state.highlightFinger = 0;
        const list = V.getVoicingsForLevel(state.rootPc, state.qualityId, state.level, state.showAllVoicings);
        if (act === 'morph-quality' && prevVoicing) {
          let bestIdx = 0;
          let bestDist = Infinity;
          list.forEach((v, i) => {
            const d = Math.abs(v.minFret - prevVoicing.minFret);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          });
          state.voicingIdx = bestIdx;
        } else {
          state.voicingIdx = 0;
        }
        recordRecentChord(state.rootPc, state.qualityId);
        savePersistedState();
        render();
        playExplorerVoicing('down');
        break;
      }

      case 'pick-search-chord': {
        state.rootPc = parseInt(target.getAttribute('data-root'), 10);
        state.qualityId = target.getAttribute('data-quality');
        state.voicingIdx = 0;
        state.highlightFinger = 0;
        state.searchQuery = '';
        recordRecentChord(state.rootPc, state.qualityId);
        savePersistedState();
        render();
        revealChordCard();
        playExplorerVoicing('down');
        break;
      }

      case 'select-voicing': {
        state.voicingIdx = parseInt(target.getAttribute('data-idx'), 10) || 0;
        state.highlightFinger = 0;
        render();
        playExplorerVoicing('down');
        break;
      }

      case 'toggle-finger-focus': {
        const f = parseInt(target.getAttribute('data-finger'), 10) || 0;
        applyFingerSpotlight(state.highlightFinger === f ? 0 : f);
        break;
      }

      case 'set-display-mode':
        state.displayMode = target.getAttribute('data-mode');
        savePersistedState();
        render();
        break;

      case 'toggle-all-qualities':
        state.showAllQualities = !state.showAllQualities;
        render();
        break;

      case 'toggle-all-voicings':
        state.showAllVoicings = !state.showAllVoicings;
        render();
        break;

      case 'strum-active':
        playExplorerVoicing('down');
        break;

      case 'arp-active':
        playExplorerVoicing('arp');
        break;

      case 'pluck': {
        const midi = parseInt(target.getAttribute('data-midi'), 10);
        const s = parseInt(target.getAttribute('data-string'), 10);
        const f = parseInt(target.getAttribute('data-fret'), 10);
        if (!isNaN(midi)) {
          A.pluckNote(midi, 0.92, s);
          animateFretboardString(s, f);
        }
        break;
      }

      case 'toggle-fav': {
        const k = chordKey(state.rootPc, state.qualityId);
        const idx = state.favorites.indexOf(k);
        if (idx === -1) state.favorites.unshift(k);
        else state.favorites.splice(idx, 1);
        savePersistedState();
        render();
        break;
      }

      // --- PROGRESSIONS ---
      case 'select-key-root': {
        const nextRoot = parseInt(target.getAttribute('data-root'), 10);
        // A custom progression follows the key, like the ones from the library
        if (state.activeProgSource === 'custom') {
          const shift = nextRoot - state.keyRootPc;
          state.customSteps = state.customSteps.map((s) => Object.assign({}, s, { rootPc: T.normalizePc(s.rootPc + shift) }));
          state.customKey = { rootPc: nextRoot, mode: state.keyMode };
        }
        state.keyRootPc = nextRoot;
        state.progVoicingOverrides = {};
        stopAudioAndResetIndicators();
        savePersistedState();
        render();
        break;
      }

      case 'select-key-mode':
        state.keyMode = target.getAttribute('data-mode');
        state.progVoicingOverrides = {};
        state.activeProgSource = 'preset';
        stopAudioAndResetIndicators();
        savePersistedState();
        render();
        break;

      case 'apply-capo':
        state.capo = parseInt(target.getAttribute('data-capo'), 10) || 0;
        state.progVoicingOverrides = {};
        stopAudioAndResetIndicators();
        savePersistedState();
        render();
        break;

      case 'set-style-filter':
        state.styleFilter = target.getAttribute('data-style');
        render();
        break;

      case 'select-progression': {
        const id = target.getAttribute('data-id');
        const found = P.PROGRESSIONS.find((p) => p.id === id);
        if (found) {
          state.selectedProgId = found.id;
          state.activeProgSource = 'preset';
          state.bpm = found.bpm;
          state.pattern = found.pattern;
          state.progVoicingOverrides = {};
          stopAudioAndResetIndicators();
          savePersistedState();
          render();
        }
        break;
      }

      case 'optimize-prog-voicings':
        optimizeProgressionVoicings();
        break;

      case 'audition-diatonic': {
        const r = parseInt(target.getAttribute('data-root'), 10);
        const q = target.getAttribute('data-quality');
        const v = V.getBestVoicing(r, q, state.level);
        if (v) A.playChord(v.frets, { mode: 'down', capo: state.tab === 'progressions' ? state.capo : 0 });
        break;
      }

      case 'add-custom-step':
        addCustomStep(parseInt(target.getAttribute('data-root'), 10), target.getAttribute('data-quality'));
        break;

      case 'customize-prog': {
        const active = getActiveProgressionData();
        const overrides = state.progVoicingOverrides;
        stopAudioAndResetIndicators();
        replaceCustomProgression(() => {
          state.customSteps = withoutPositions(stepsOf(active.steps));
          state.customTitle = active.title;
          useCustomProgression();
          state.progVoicingOverrides = overrides;
        });
        break;
      }

      case 'move-custom-step': {
        const from = parseInt(target.getAttribute('data-idx'), 10);
        const dir = parseInt(target.getAttribute('data-dir'), 10);
        const to = from + dir;
        if (!state.customSteps[from] || !state.customSteps[to]) break;
        const wasPlaying = A.isPlaying();
        editCustomSteps((rows) => rows.splice(to, 0, rows.splice(from, 1)[0]));
        savePersistedState();
        if (wasPlaying) startCurrentProgressionLoop(false);
        render();
        const card = document.querySelector(`.prog-step-card[data-prog-step="${to}"]`);
        if (card) {
          followInStrip(card);
          const again = card.querySelector(`.psc-move[data-dir="${dir}"]:not([disabled])`) || card.querySelector('.psc-move:not([disabled])');
          if (keyboardNav && again) again.focus({ preventScroll: true });
        }
        break;
      }

      case 'remove-custom-step': {
        const idx = parseInt(target.getAttribute('data-idx'), 10);
        const step = state.customSteps[idx];
        if (!step) break;
        stopAudioAndResetIndicators();
        withUndo(t('notebook.removedStep', { chord: T.formatChordName(step.rootPc, step.qualityId) }), PROGRESSION_KEYS, () => {
          editCustomSteps((rows) => rows.splice(idx, 1));
          if (state.customSteps.length === 0) {
            state.activeProgSource = 'preset';
            state.customTitle = '';
          }
        });
        break;
      }

      case 'use-custom-prog':
        // Back to the key it was written in
        if (state.customKey) {
          state.keyRootPc = T.normalizePc(state.customKey.rootPc);
          state.keyMode = state.customKey.mode === 'minor' ? 'minor' : 'major';
        }
        useCustomProgression();
        stopAudioAndResetIndicators();
        savePersistedState();
        render();
        break;

      case 'clear-custom-prog':
        stopAudioAndResetIndicators();
        withUndo(t('notebook.clearedProgression'), PROGRESSION_KEYS, () => {
          state.customSteps = [];
          state.activeProgSource = 'preset';
          state.customTitle = '';
          state.progVoicingOverrides = {};
        });
        break;

      case 'play-prog-step': {
        const idx = parseInt(target.getAttribute('data-idx'), 10);
        const active = getActiveProgressionData();
        const step = active.steps[idx];
        if (step && step.voicing) A.playChord(step.voicing.frets, { mode: 'down', capo: state.capo });
        break;
      }

      case 'cycle-prog-voicing': {
        const idx = parseInt(target.getAttribute('data-idx'), 10);
        const active = getActiveProgressionData();
        const step = active.steps[idx];
        if (step && step.voicingCount > 1) {
          state.progVoicingOverrides[idx] = (step.voicingIdx + 1) % step.voicingCount;
          render();
          const refreshed = getActiveProgressionData().steps[idx];
          if (refreshed && refreshed.voicing) A.playChord(refreshed.voicing.frets, { mode: 'down', capo: state.capo });
        }
        break;
      }

      case 'toggle-prog-play':
        if (A.isPlaying()) stopAudioAndResetIndicators();
        else startCurrentProgressionLoop(state.progCountIn);
        break;

      case 'toggle-stage-mode':
        state.stageMode = !state.stageMode;
        render();
        if (state.stageMode) global.scrollTo(0, 0);
        else {
          const panel = document.querySelector('.active-prog-panel');
          if (panel) panel.scrollIntoView({ block: 'start' });
        }
        break;

      case 'save-active-progression':
        saveToNotebook(currentSuite());
        savePersistedState();
        showToast(t('progressions.savedProgressionMsg'));
        renderHeader();
        break;

      case 'share-progression': {
        const suite = currentSuite();
        shareLink(L.progressionHash(suite), suite.title);
        break;
      }

      case 'share-saved-prog': {
        const sp = state.savedProgressions.find((p) => p.id === target.getAttribute('data-id'));
        if (sp) shareLink(L.progressionHash(sp), sp.title);
        break;
      }

      case 'print':
        stopAudioAndResetIndicators();
        global.print();
        break;

      case 'share-chord':
        shareLink(currentHash(), T.formatChordName(state.rootPc, state.qualityId));
        break;

      case 'jump-explorer': {
        stopAudioAndResetIndicators();
        state.rootPc = parseInt(target.getAttribute('data-root'), 10);
        state.qualityId = target.getAttribute('data-quality');
        state.voicingIdx = 0;
        state.highlightFinger = 0;
        state.tab = 'explorer';
        state.stageMode = false;
        recordRecentChord(state.rootPc, state.qualityId);
        savePersistedState();
        render();
        playExplorerVoicing('down');
        break;
      }

      // --- REVERSE FINDER ---
      case 'set-fret': {
        const s = parseInt(target.getAttribute('data-string'), 10);
        const f = parseInt(target.getAttribute('data-fret'), 10);
        state.reverseFrets[s] = state.reverseFrets[s] === f ? -1 : f;
        if (state.reverseFrets[s] >= 0) A.pluckNote(T.TUNING_MIDI[s] + state.reverseFrets[s], 0.88, s);
        render();
        break;
      }

      case 'toggle-open': {
        const s = parseInt(target.getAttribute('data-string'), 10);
        state.reverseFrets[s] = state.reverseFrets[s] === 0 ? -1 : 0;
        if (state.reverseFrets[s] === 0) A.pluckNote(T.TUNING_MIDI[s], 0.88, s);
        render();
        break;
      }

      case 'play-reverse':
        A.playChord(state.reverseFrets, { mode: 'down', onStringPluck: (s, f) => animateFretboardString(s, f) });
        break;

      case 'arp-reverse':
        A.playChord(state.reverseFrets, { mode: 'arp', onStringPluck: (s, f) => animateFretboardString(s, f) });
        break;

      case 'clear-reverse':
        withUndo(t('notebook.clearedNeck'), ['reverseFrets'], () => {
          state.reverseFrets = [-1, -1, -1, -1, -1, -1];
        });
        break;

      case 'load-reverse-preset': {
        const idx = parseInt(target.getAttribute('data-idx'), 10);
        const presets = [
          [-1, 3, 2, 0, 1, 0],
          [-1, -1, 3, 2, 1, 0],
          [2, -1, 0, 2, 3, 2],
          [0, 2, 0, 0, 0, 2],
          [-1, 3, 2, 0, 3, 3]
        ];
        if (presets[idx]) {
          state.reverseFrets = presets[idx].slice();
          render();
          A.playChord(state.reverseFrets, { mode: 'down', onStringPluck: (s, f) => animateFretboardString(s, f) });
        }
        break;
      }

      // --- PRACTICE ---
      case 'set-practice-subtab':
        stopAudioAndResetIndicators();
        state.practiceSubTab = target.getAttribute('data-subtab');
        savePersistedState();
        render();
        break;

      case 'set-deck':
        state.deckMode = target.getAttribute('data-deck');
        resetExercise();
        savePersistedState();
        render();
        break;

      case 'set-fc-mode':
        state.fcMode = target.getAttribute('data-mode');
        resetExercise();
        savePersistedState();
        render();
        if (state.fcMode === 'ear') playQuizChord(state.quiz.answer);
        break;

      case 'fc-hint':
        state.flashcardHint = true;
        render();
        break;

      case 'fc-reveal':
        revealFlashcard();
        break;

      case 'fc-replay':
        if (state.flashcardCurrent) playQuizChord(state.flashcardCurrent);
        break;

      case 'fc-rate':
        rateFlashcard(parseInt(target.getAttribute('data-rating'), 10));
        break;

      case 'fc-practice-more':
        if (state.deckMode === 'due') state.deckMode = 'level';
        state.flashcardFree = true;
        pickNextFlashcard(null);
        render();
        break;

      case 'quiz-listen':
        playQuizChord(state.quiz.answer, target.getAttribute('data-mode'));
        break;

      case 'quiz-answer':
        answerQuiz(parseInt(target.getAttribute('data-idx'), 10));
        break;

      case 'quiz-next':
        nextQuiz();
        break;

      case 'minute-start':
        startMinute();
        break;

      case 'minute-tap':
        tapMinute();
        break;

      case 'minute-stop':
        stopAudioAndResetIndicators();
        render();
        break;

      case 'minute-step': {
        const input = document.getElementById('minuteCount');
        if (input) input.value = Math.max(0, Math.min(Pr.MINUTE_MAX, (parseInt(input.value, 10) || 0) + parseInt(target.getAttribute('data-delta'), 10)));
        break;
      }

      case 'minute-save':
        saveMinute();
        break;

      case 'minute-discard':
        state.minute = { phase: 'idle', count: 0 };
        render();
        break;

      case 'pick-pair': {
        const [a, b] = target.getAttribute('data-pair').split('|').map(parseChordKey);
        state.transitionA = a;
        state.transitionB = b;
        savePersistedState();
        render();
        break;
      }

      case 'remove-pair-record': {
        const pair = target.getAttribute('data-pair');
        withUndo(t('practice.minuteRemoved', { pair: pairLabel(pair) }), ['minuteRecords'], () => {
          delete state.minuteRecords[pair];
        });
        break;
      }

      case 'audition-trans': {
        const slot = target.getAttribute('data-slot');
        const ch = slot === 'A' ? state.transitionA : state.transitionB;
        const v = V.getBestVoicing(ch.rootPc, ch.qualityId, state.level);
        if (v) A.playChord(v.frets, { mode: 'down' });
        break;
      }

      case 'swap-trans': {
        const tmp = Object.assign({}, state.transitionA);
        state.transitionA = Object.assign({}, state.transitionB);
        state.transitionB = tmp;
        savePersistedState();
        if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
        render();
        break;
      }

      case 'toggle-metronome':
        if (A.isPlaying()) stopAudioAndResetIndicators();
        else startCurrentTransitionMetronome();
        break;

      // --- NOTEBOOK ---
      case 'remove-fav': {
        const k = target.getAttribute('data-key');
        const fav = parseChordKey(k);
        withUndo(t('notebook.removedFavorite', { chord: T.formatChordName(fav.rootPc, fav.qualityId) }), ['favorites'], () => {
          state.favorites = state.favorites.filter((x) => x !== k);
        });
        break;
      }

      case 'load-saved-prog': {
        const id = target.getAttribute('data-id');
        const sp = state.savedProgressions.find((p) => p.id === id);
        if (sp) {
          replaceCustomProgression(() => loadSuite(sp));
          revealActiveProgression();
        }
        break;
      }

      case 'delete-saved-prog': {
        const id = target.getAttribute('data-id');
        withUndo(t('notebook.deletedProgression'), ['savedProgressions'], () => {
          state.savedProgressions = state.savedProgressions.filter((p) => p.id !== id);
        });
        break;
      }

      case 'export-notebook': {
        const payload = { app: 'FretAtlas', exportedAt: new Date().toISOString() };
        NOTEBOOK_KEYS.forEach((k) => {
          payload[k] = state[k];
        });
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'fretatlas-notebook.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        break;
      }
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Tab') keyboardNav = true;
    if (document.querySelector('dialog[open]')) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
      return;
    }
    // Space / Enter must activate the control reached with the keyboard, not trigger the shortcut
    const focused = keyboardNav && e.target && e.target.matches && e.target.matches('button, [role="button"]');
    if (focused && (e.code === 'Space' || e.key === 'Enter')) {
      if (e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        e.target.click();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (state.stageMode) {
        state.stageMode = false;
        render();
      } else if (state.audioMenuOpen) {
        state.audioMenuOpen = false;
        renderHeader();
      }
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (state.tab === 'explorer') playExplorerVoicing('down');
      else if (state.tab === 'progressions') {
        if (A.isPlaying()) stopAudioAndResetIndicators();
        else startCurrentProgressionLoop(state.progCountIn);
      } else if (state.tab === 'practice' && state.practiceSubTab === 'transitions') {
        if (A.isPlaying()) stopAudioAndResetIndicators();
        else startCurrentTransitionMetronome();
      } else if (state.tab === 'practice' && state.practiceSubTab === 'minute') {
        if (state.minute.phase === 'run') tapMinute();
        else if (state.minute.phase === 'idle' && document.querySelector('[data-action="minute-start"]:not([disabled])')) startMinute();
      } else if (state.tab === 'practice') {
        if (state.fcMode === 'play') {
          if (!state.flashcardRevealed) revealFlashcard();
        } else if (state.quiz && state.quiz.picked >= 0) nextQuiz();
        else if (state.quiz && state.quiz.mode === 'ear') playQuizChord(state.quiz.answer);
      } else if (state.tab === 'reverse') {
        A.playChord(state.reverseFrets, { mode: 'down', onStringPluck: (s, f) => animateFretboardString(s, f) });
      }
    } else if (/^[1-4]$/.test(e.key) && state.tab === 'practice' && state.practiceSubTab === 'flashcards') {
      if (state.fcMode !== 'play') answerQuiz(Number(e.key) - 1);
      else if (e.key !== '4') rateFlashcard(Number(e.key) - 1);
    } else if ((e.key === 'a' || e.key === 'A') && state.tab === 'explorer') {
      playExplorerVoicing('arp');
    } else if (state.tab === 'explorer' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const { list } = getActiveExplorerVoicings();
      if (list.length > 1) {
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        state.voicingIdx = (state.voicingIdx + delta + list.length) % list.length;
        state.highlightFinger = 0;
        render();
        playExplorerVoicing('down');
      }
    }
  }

  // Keep a copy of the app on the device (sw.js), and say when a newer one has arrived
  function setUpOffline() {
    const sw = global.navigator && global.navigator.serviceWorker;
    if (!sw || !global.location.protocol.startsWith('http')) return;

    // While developing, a reload must show the files being edited. Add ?offline to the address to try the offline copy
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(global.location.hostname) && !/[?&]offline\b/.test(global.location.search)) {
      sw.getRegistration().then((reg) => reg && reg.unregister());
      return;
    }

    let announced = false;
    const announceUpdate = () => {
      if (announced) return;
      announced = true;
      showNotice(t('common.updateReady'), { action: { label: t('common.reload'), run: () => global.location.reload() } });
    };
    const hadCopy = !!sw.controller;
    sw.addEventListener('message', (e) => e.data === 'updated' && announceUpdate());
    sw.addEventListener('controllerchange', () => hadCopy && announceUpdate()); // sw.js itself has changed
    sw.register('sw.js')
      .then((reg) => {
        if (hadCopy) sw.controller.postMessage('check');
        else if (reg.installing) {
          reg.installing.addEventListener('statechange', (e) => {
            if (e.target.state === 'activated') showNotice(t('common.offlineReady'), { long: true });
          });
        }
      })
      .catch(() => {}); // private browsing, storage full: the app still works online
  }

  function init() {
    loadPersistedState();
    applyTheme();
    document.documentElement.lang = I.getLang();
    document.addEventListener('click', handleClick);
    document.addEventListener('mouseover', handleHover);
    document.addEventListener('mouseout', handleHoverOut);
    document.addEventListener('input', (e) => {
      if (e.target && e.target.type === 'range') handleChange(e);
    });
    document.addEventListener('change', handleChange);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', () => {
      keyboardNav = false;
    });
    setUpPrinting();
    openAddress();
    if (document.readyState === 'complete') setUpOffline();
    else global.addEventListener('load', setUpOffline);
    global.addEventListener('hashchange', () => {
      if (global.location.hash === currentHash()) return;
      stopAudioAndResetIndicators();
      openAddress();
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  FA.app = { state, render, init, optimizeProgressionVoicings, cleanNotebook, getPrintSheet, currentSuite, openSharedSuite, currentHash };
})(typeof window !== 'undefined' ? window : globalThis);
