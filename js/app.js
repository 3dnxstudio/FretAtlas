/* FretAtlas — Main Application Controller & Studio UI Views (V2) */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;
  const V = FA.voicings;
  const P = FA.progressions;
  const A = FA.audio;
  const R = FA.renderers;
  const I = FA.i18n;
  const t = I.t;
  const ic = R.icon;

  const STORAGE_KEY = 'fretatlas_state_v1';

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
    progVoicingOverrides: {},
    customSteps: [],
    stageMode: false,
    playingStepIdx: -1,
    playingBeatIdx: -1,

    // Reverse Finder
    reverseFrets: [-1, 3, 2, 0, 1, 0],

    // Practice
    practiceSubTab: 'flashcards',
    deckMode: 'level',
    flashcardCurrent: null,
    flashcardRevealed: false,
    flashcardHint: false,
    transitionA: { rootPc: 7, qualityId: 'maj', voicingIdx: 0 },
    transitionB: { rootPc: 0, qualityId: 'maj', voicingIdx: 0 },
    transitionBpm: 76,
    transitionBeats: 4,
    transitionBar: -1,
    transitionBeat: -1,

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

  function recordRecentChord(rootPc, qualityId) {
    const k = chordKey(rootPc, qualityId);
    state.recentChords = [k, ...state.recentChords.filter((x) => x !== k)].slice(0, 6);
  }

  function loadPersistedState() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const pick = [
        'level', 'theme', 'leftHanded', 'displayMode', 'showAllChordTones',
        'compareBase', 'rootPc', 'qualityId', 'keyRootPc', 'keyMode', 'capo',
        'favorites', 'notes', 'mastery', 'savedProgressions', 'customSteps', 'recentChords'
      ];
      pick.forEach((k) => {
        if (saved[k] !== undefined) state[k] = saved[k];
      });
    } catch (_) {}
  }

  function savePersistedState() {
    try {
      if (!global.localStorage) return;
      const payload = {
        level: state.level,
        theme: state.theme,
        leftHanded: state.leftHanded,
        displayMode: state.displayMode,
        showAllChordTones: state.showAllChordTones,
        compareBase: state.compareBase,
        rootPc: state.rootPc,
        qualityId: state.qualityId,
        keyRootPc: state.keyRootPc,
        keyMode: state.keyMode,
        capo: state.capo,
        favorites: state.favorites,
        notes: state.notes,
        mastery: state.mastery,
        savedProgressions: state.savedProgressions,
        customSteps: state.customSteps,
        recentChords: state.recentChords
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2500);
  }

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
    state.playingStepIdx = -1;
    state.playingBeatIdx = -1;
    state.transitionBar = -1;
    state.transitionBeat = -1;
    updatePlaybackHighlights();
  }

  function updatePlaybackHighlights() {
    document.querySelectorAll('[data-prog-step]').forEach((card) => {
      const idx = parseInt(card.getAttribute('data-prog-step'), 10);
      card.classList.toggle('is-playing', idx === state.playingStepIdx);
    });
    document.querySelectorAll('[data-prog-beat]').forEach((b) => {
      const idx = parseInt(b.getAttribute('data-prog-beat'), 10);
      b.classList.toggle('is-lit', idx === state.playingBeatIdx);
    });
    const playBtn = document.getElementById('progPlayBtn');
    if (playBtn) {
      const active = A.isPlaying() && state.tab === 'progressions';
      playBtn.classList.toggle('is-active', active);
      playBtn.innerHTML = active
        ? `${ic('stop', 15)} ${esc(t('common.stop'))}`
        : `${ic('play', 15)} ${esc(t('common.play'))}`;
    }
    const metroBtn = document.getElementById('metroPlayBtn');
    if (metroBtn) {
      const active = A.isPlaying() && state.tab === 'practice';
      metroBtn.classList.toggle('is-active', active);
      metroBtn.innerHTML = active
        ? `${ic('stop', 15)} ${esc(t('practice.stopMetronome'))}`
        : `${ic('play', 15)} ${esc(t('practice.startMetronome'))}`;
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
                     placeholder="${esc(t('common.searchPlaceholder'))}" autocomplete="off"/>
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

        <!-- Hero Stage: Chord Card + Full 15-Fret Interactive Neck -->
        <div class="explorer-stage">
          <div class="panel hero-chord-card">
            <div class="chord-title-row">
              <div>
                <div class="chord-big-name">${esc(chordName)}</div>
                <div class="chord-full-label">${esc(T.noteName(state.rootPc))} ${esc(t(`qualities.${state.qualityId}.name`))}</div>
              </div>
              <button class="star-btn ${isFav ? 'is-fav' : ''}" data-action="toggle-fav" title="${esc(t('common.favorite'))}">
                ${ic(isFav ? 'starFill' : 'star', 18)}
              </button>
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
        </div>

        <!-- Bottom Grid: Voicings Carousel + Memory Card -->
        <div class="explorer-lower-grid">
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
      title = t('progressions.builderTitle');
      steps = state.customSteps.map((st) => {
        const soundingRootPc = T.normalizePc(st.rootPc);
        const shapeRootPc = T.normalizePc(soundingRootPc - capo);
        return {
          qualityId: st.qualityId,
          roman: st.roman || '',
          role: st.role || 'tonic',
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

    return { title, vibe, steps: resolvedSteps };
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

  function renderPatternBeatStrip(patternKey) {
    const events = P.STRUM_PATTERNS[patternKey] || [];
    const beats = [0, 1, 2, 3];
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

  function renderProgressionsView() {
    const lang = I.getLang();
    const diatonic = T.getDiatonicChords(state.keyRootPc, state.keyMode, state.useSevenths);
    const capoTip = state.capo === 0 ? T.suggestCapo(state.keyRootPc, state.keyMode) : null;
    const keyLabel = `${T.noteName(state.keyRootPc, T.preferFlatForKey(state.keyRootPc, state.keyMode))} ${t(
      state.keyMode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale'
    )}`;
    const shapeKeyPc = T.normalizePc(state.keyRootPc - state.capo);
    const shapeKeyLabel = `${T.noteName(shapeKeyPc)} ${t(
      state.keyMode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale'
    )}`;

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
              ${renderPatternBeatStrip(state.pattern)}
              <label class="bpm-control">
                <span>${state.bpm} ${esc(t('common.bpm'))}</span>
                <input type="range" min="56" max="160" value="${state.bpm}" data-action="set-bpm"/>
              </label>
              <button id="progPlayBtn" class="btn btn-primary ${A.isPlaying() ? 'is-active' : ''}" data-action="toggle-prog-play">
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
                    ${state.capo > 0 ? `<div class="stage-capo-sub">${esc(t('progressions.soundingAs'))} ${esc(st.soundingName)}</div>` : ''}
                    <div class="stage-diagram">
                      ${R.renderChordDiagramSVG(st.voicing, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded, pivotStrings: pivotSet })}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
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
                      <button class="dc-btn" data-action="add-custom-step" data-root="${ch.rootPc}" data-quality="${ch.qualityId}" data-roman="${esc(ch.roman)}" data-role="${ch.role}" title="${esc(t('common.add'))}">+ ${esc(t('common.add'))}</button>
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
                <h2 class="panel-title">${esc(activeProg.title)}</h2>
                <span class="badge badge-soft">${esc(keyLabel)}</span>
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

              <button id="progPlayBtn" class="btn btn-primary ${A.isPlaying() ? 'is-active' : ''}" data-action="toggle-prog-play">
                ${ic(A.isPlaying() ? 'stop' : 'play', 14)} ${esc(t(A.isPlaying() ? 'common.stop' : 'common.play'))}
              </button>

              <button class="btn btn-secondary" data-action="optimize-prog-voicings" title="${esc(t('progressions.optimizeVoicings'))}">
                ${ic('sparkle', 14)} ${esc(t('progressions.optimizeVoicings'))}
              </button>

              <button class="btn btn-secondary" data-action="toggle-stage-mode" title="${esc(t('progressions.stageMode'))}">
                ${ic('stage', 14)} ${esc(t('progressions.stageMode'))}
              </button>

              <button class="btn btn-ghost" data-action="save-active-progression" title="${esc(t('progressions.saveProgression'))}">
                ${ic('star', 15)}
              </button>
            </div>
          </div>

          ${renderPatternBeatStrip(state.pattern)}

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

          ${
            state.customSteps.length > 0
              ? `<div class="custom-switcher-bar">
                  <span>${esc(t('progressions.builderTitle'))} (${state.customSteps.length})</span>
                  <div class="sp-actions">
                    <button class="btn btn-sm ${state.activeProgSource === 'custom' ? 'btn-primary' : 'btn-secondary'}" data-action="use-custom-prog">${esc(t('progressions.builderTitle'))}</button>
                    <button class="btn btn-sm btn-ghost" data-action="clear-custom-prog">${esc(t('common.clear'))}</button>
                  </div>
                </div>`
              : ''
          }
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
                          (s) => `<span class="pc-chord-pill">${esc(state.capo > 0 ? s.shapeName : s.soundingName)} <small>${esc(s.roman)}</small></span>`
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

  function pickNextFlashcard(excludeKey) {
    const deck = getPracticeDeck();
    if (!deck.length) {
      state.flashcardCurrent = null;
      return;
    }
    const now = Date.now();
    const weighted = [];
    deck.forEach((item) => {
      const k = chordKey(item.rootPc, item.qualityId);
      if (deck.length > 1 && k === excludeKey) return;
      const m = state.mastery[k] || { level: 0, nextDue: 0 };
      const dueBonus = m.nextDue <= now ? 3 : 1;
      const weight = Math.max(1, (4 - (m.level || 0)) * dueBonus);
      for (let i = 0; i < weight; i++) weighted.push(item);
    });
    const pool = weighted.length ? weighted : deck;
    state.flashcardCurrent = pool[Math.floor(Math.random() * pool.length)];
    state.flashcardRevealed = false;
    state.flashcardHint = false;
  }

  function renderPracticeView() {
    const deck = getPracticeDeck();
    if (!state.flashcardCurrent && deck.length > 0) pickNextFlashcard(null);

    const masteredCount = deck.filter((item) => {
      const m = state.mastery[chordKey(item.rootPc, item.qualityId)];
      return m && m.level >= 2;
    }).length;
    const keyLabel = `${T.noteName(state.keyRootPc)} ${t(state.keyMode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale')}`;

    const fc = state.flashcardCurrent;
    const fcVoicing = fc ? V.getBestVoicing(fc.rootPc, fc.qualityId, state.level) : null;
    const fcName = fc ? T.formatChordName(fc.rootPc, fc.qualityId) : '';
    const fcNote = fc ? state.notes[chordKey(fc.rootPc, fc.qualityId)] : '';

    const vA = V.getBestVoicing(state.transitionA.rootPc, state.transitionA.qualityId, state.level);
    const vB = V.getBestVoicing(state.transitionB.rootPc, state.transitionB.qualityId, state.level);
    const transAnalysis = V.analyzeTransition(vA, vB);
    const pivotSet = new Set((transAnalysis.pivots || []).map((p) => p.stringIndex));
    const allowedQualsA = T.QUALITIES.filter((q) => T.isLevelAllowed(q.level, state.level) || q.id === state.transitionA.qualityId);
    const allowedQualsB = T.QUALITIES.filter((q) => T.isLevelAllowed(q.level, state.level) || q.id === state.transitionB.qualityId);

    return `
      <section class="view-practice">
        <div class="subtab-bar">
          <button class="subtab-btn ${state.practiceSubTab === 'flashcards' ? 'is-active' : ''}" data-action="set-practice-subtab" data-subtab="flashcards">
            ${ic('cards', 16)} ${esc(t('practice.flashcardTab'))}
          </button>
          <button class="subtab-btn ${state.practiceSubTab === 'transitions' ? 'is-active' : ''}" data-action="set-practice-subtab" data-subtab="transitions">
            ${ic('metronome', 16)} ${esc(t('practice.transitionTab'))}
          </button>
        </div>

        ${
          state.practiceSubTab === 'flashcards'
            ? `
            <div class="panel practice-deck-bar">
              <div class="deck-selector">
                <span class="row-label">${esc(t('practice.deckLabel'))}</span>
                <div class="segmented-sm">
                  <button class="seg-btn ${state.deckMode === 'level' ? 'is-active' : ''}" data-action="set-deck" data-deck="level">
                    ${esc(t('practice.deckLevel', { level: t(`levels.${state.level}`) }))}
                  </button>
                  <button class="seg-btn ${state.deckMode === 'favorites' ? 'is-active' : ''}" data-action="set-deck" data-deck="favorites">
                    ${esc(t('practice.deckFavorites', { count: state.favorites.length }))}
                  </button>
                  <button class="seg-btn ${state.deckMode === 'key' ? 'is-active' : ''}" data-action="set-deck" data-deck="key">
                    ${esc(t('practice.deckKey', { key: keyLabel }))}
                  </button>
                </div>
              </div>
              <div class="mastery-bar-wrap">
                <span class="mastery-text">${esc(t('practice.masteryStats', { mastered: masteredCount, total: deck.length }))}</span>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${deck.length ? Math.round((masteredCount / deck.length) * 100) : 0}%"></div>
                </div>
              </div>
            </div>

            <div class="panel flashcard-stage">
              ${
                !fc || !fcVoicing
                  ? `<p class="empty-msg">${esc(t('practice.emptyDeck'))}</p>`
                  : `
                  <div class="fc-prompt">${esc(t('practice.promptPlay'))}</div>
                  <div class="fc-chord-hero">${esc(fcName)}</div>
                  <div class="fc-sub">${esc(T.noteName(fc.rootPc))} ${esc(t(`qualities.${fc.qualityId}.name`))}</div>

                  ${
                    state.flashcardHint && !state.flashcardRevealed
                      ? `<div class="fc-hint-box">
                          <div class="with-icon">${ic('bulb', 15)} ${esc(t('practice.hintBase', { shape: t(`shapes.${fcVoicing.shape}`), fret: fcVoicing.minFret || 1 }))}</div>
                          ${fcNote ? `<div>${esc(t('practice.hintNote', { note: fcNote }))}</div>` : ''}
                        </div>`
                      : ''
                  }

                  ${
                    state.flashcardRevealed
                      ? `
                      <div class="fc-reveal-box">
                        <div class="fc-diagram-wrap">
                          ${R.renderChordDiagramSVG(fcVoicing, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded })}
                        </div>
                        <div class="fc-reveal-actions">
                          <button class="btn btn-secondary" data-action="fc-replay">${ic('play', 14)} ${esc(t('common.playStrum'))}</button>
                          <button class="btn btn-ghost" data-action="jump-explorer" data-root="${fc.rootPc}" data-quality="${fc.qualityId}">${esc(t('common.openInExplorer'))} ${ic('arrowUpRight', 13)}</button>
                        </div>
                        <div class="fc-rating-row">
                          <button class="btn rate-again" data-action="fc-rate" data-rating="0">${ic('x', 14)} ${esc(t('practice.rateAgain'))}</button>
                          <button class="btn rate-hard" data-action="fc-rate" data-rating="1">~ ${esc(t('practice.rateHard'))}</button>
                          <button class="btn rate-good" data-action="fc-rate" data-rating="2">${ic('check', 14)} ${esc(t('practice.rateGood'))}</button>
                        </div>
                      </div>
                      `
                      : `
                      <div class="fc-cover-actions">
                        <button class="btn btn-secondary" data-action="fc-hint">${ic('bulb', 15)} ${esc(t('practice.hintBtn'))}</button>
                        <button class="btn btn-primary btn-lg" data-action="fc-reveal">${ic('eye', 16)} ${esc(t('practice.revealBtn'))}</button>
                      </div>
                      `
                  }
                `
              }
            </div>
            `
            : `
            <div class="panel transition-stage">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">${esc(t('practice.transitionTitle'))}</h2>
                  <p class="panel-sub">${esc(t('practice.transitionDesc'))}</p>
                </div>
                <div class="prog-playback-controls">
                  <label class="bpm-control">
                    <span>${state.transitionBpm} ${esc(t('common.bpm'))}</span>
                    <input type="range" min="48" max="140" value="${state.transitionBpm}" data-action="set-trans-bpm"/>
                  </label>
                  <select class="select-sm" data-action="set-trans-beats" aria-label="${esc(t('practice.beatsPerChord'))}">
                    ${[2, 4, 8]
                      .map((b) => `<option value="${b}" ${state.transitionBeats === b ? 'selected' : ''}>${b} ${esc(t('practice.beatsPerChord'))}</option>`)
                      .join('')}
                  </select>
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

              <div class="transition-pair">
                <div class="trans-card ${state.transitionBar === 0 ? 'is-playing' : ''}" data-trans-card="0">
                  <div class="trans-selects">
                    <span class="row-label">${esc(t('practice.chordA'))}</span>
                    <select class="select-sm" data-action="set-trans-chord" data-slot="A" data-field="rootPc">
                      ${T.NOTES.map((n, pc) => `<option value="${pc}" ${pc === state.transitionA.rootPc ? 'selected' : ''}>${n}</option>`).join('')}
                    </select>
                    <select class="select-sm" data-action="set-trans-chord" data-slot="A" data-field="qualityId">
                      ${allowedQualsA.map((q) => `<option value="${q.id}" ${q.id === state.transitionA.qualityId ? 'selected' : ''}>${esc(t(`qualities.${q.id}.short`))}</option>`).join('')}
                    </select>
                  </div>
                  <div class="trans-chord-name">${esc(T.formatChordName(state.transitionA.rootPc, state.transitionA.qualityId))}</div>
                  <div class="trans-diagram" data-action="audition-trans" data-slot="A">
                    ${R.renderChordDiagramSVG(vA, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded, pivotStrings: pivotSet })}
                  </div>
                </div>

                <div class="trans-middle">
                  <button class="btn btn-ghost" data-action="swap-trans" title="${esc(t('practice.swapChords'))}">${ic('swap', 16)}</button>
                  <div class="trans-pivot-box type-${transAnalysis.type}">
                    <div class="tpb-title">${esc(t('practice.pivotAnalysis'))}</div>
                    <p>${esc(formatPivotText(transAnalysis))}</p>
                  </div>
                </div>

                <div class="trans-card ${state.transitionBar === 1 ? 'is-playing' : ''}" data-trans-card="1">
                  <div class="trans-selects">
                    <span class="row-label">${esc(t('practice.chordB'))}</span>
                    <select class="select-sm" data-action="set-trans-chord" data-slot="B" data-field="rootPc">
                      ${T.NOTES.map((n, pc) => `<option value="${pc}" ${pc === state.transitionB.rootPc ? 'selected' : ''}>${n}</option>`).join('')}
                    </select>
                    <select class="select-sm" data-action="set-trans-chord" data-slot="B" data-field="qualityId">
                      ${allowedQualsB.map((q) => `<option value="${q.id}" ${q.id === state.transitionB.qualityId ? 'selected' : ''}>${esc(t(`qualities.${q.id}.short`))}</option>`).join('')}
                    </select>
                  </div>
                  <div class="trans-chord-name">${esc(T.formatChordName(state.transitionB.rootPc, state.transitionB.qualityId))}</div>
                  <div class="trans-diagram" data-action="audition-trans" data-slot="B">
                    ${R.renderChordDiagramSVG(vB, { size: 'hero', displayMode: state.displayMode, leftHanded: state.leftHanded, pivotStrings: pivotSet })}
                  </div>
                </div>
              </div>
            </div>
            `
        }
      </section>
    `;
  }

  // =========================================================
  // TAB 5: PERSONAL NOTEBOOK
  // =========================================================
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
                      const mastered = m && m.level >= 2;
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
                        <div class="sp-title">${esc(sp.title)}</div>
                        <div class="sp-chords">
                          ${sp.steps.map((s) => `<span class="pc-chord-pill">${esc(T.formatChordName(s.rootPc, s.qualityId))}</span>`).join('')}
                        </div>
                      </div>
                      <div class="sp-actions">
                        <button class="btn btn-sm btn-primary" data-action="load-saved-prog" data-id="${esc(sp.id)}">${esc(t('notebook.loadInProgressions'))}</button>
                        <button class="btn btn-sm btn-ghost" data-action="delete-saved-prog" data-id="${esc(sp.id)}">${ic('x', 13)}</button>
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
  // MASTER RENDER
  // =========================================================
  function render() {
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

    const parsed = T.parseChordQuery(clean);
    const candidates = [];
    if (parsed) {
      candidates.push({ rootPc: parsed.rootPc, qualityId: parsed.qualityId });
      T.QUALITIES.forEach((q) => {
        if (q.id !== parsed.qualityId && candidates.length < 7) {
          const sym = T.formatChordName(parsed.rootPc, q.id).toLowerCase();
          if (sym.startsWith(clean.toLowerCase()) || candidates.length < 5) {
            candidates.push({ rootPc: parsed.rootPc, qualityId: q.id });
          }
        }
      });
    }

    if (!candidates.length) {
      dd.innerHTML = `<div class="sd-empty">${esc(t('common.noResults'))}</div>`;
      dd.classList.add('is-open');
      return;
    }

    dd.innerHTML = candidates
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
      searchInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          const parsed = T.parseChordQuery(state.searchQuery);
          if (parsed) {
            state.rootPc = parsed.rootPc;
            state.qualityId = parsed.qualityId;
            state.voicingIdx = 0;
            state.highlightFinger = 0;
            state.searchQuery = '';
            recordRecentChord(state.rootPc, state.qualityId);
            savePersistedState();
            render();
            playExplorerVoicing('down');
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

    const importInput = document.getElementById('importNotebookInput');
    if (importInput) {
      importInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(reader.result);
            if (Array.isArray(data.favorites)) state.favorites = data.favorites;
            if (data.notes && typeof data.notes === 'object') state.notes = data.notes;
            if (data.mastery && typeof data.mastery === 'object') state.mastery = data.mastery;
            if (Array.isArray(data.savedProgressions)) state.savedProgressions = data.savedProgressions;
            savePersistedState();
            showToast(t('notebook.importSuccess'));
            render();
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
      render();
    } else if (act === 'set-capo') {
      state.capo = parseInt(el.value, 10) || 0;
      state.progVoicingOverrides = {};
      stopAudioAndResetIndicators();
      savePersistedState();
      render();
    } else if (act === 'set-pattern') {
      state.pattern = el.value;
      if (A.isPlaying() && state.tab === 'progressions') startCurrentProgressionLoop();
      render();
    } else if (act === 'set-bpm') {
      state.bpm = parseInt(el.value, 10) || 100;
      const lbl = el.parentElement && el.parentElement.querySelector('span');
      if (lbl) lbl.textContent = `${state.bpm} ${t('common.bpm')}`;
      if (A.isPlaying() && state.tab === 'progressions') startCurrentProgressionLoop();
    } else if (act === 'set-trans-bpm') {
      state.transitionBpm = parseInt(el.value, 10) || 76;
      const lbl = el.parentElement && el.parentElement.querySelector('span');
      if (lbl) lbl.textContent = `${state.transitionBpm} ${t('common.bpm')}`;
      if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
    } else if (act === 'set-trans-beats') {
      state.transitionBeats = parseInt(el.value, 10) || 4;
      if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
      render();
    } else if (act === 'set-trans-chord') {
      const slot = el.getAttribute('data-slot');
      const field = el.getAttribute('data-field');
      const target = slot === 'A' ? state.transitionA : state.transitionB;
      target[field] = field === 'rootPc' ? parseInt(el.value, 10) : el.value;
      if (A.isPlaying() && state.tab === 'practice') startCurrentTransitionMetronome();
      render();
    }
  }

  function startCurrentProgressionLoop() {
    const active = getActiveProgressionData();
    const items = active.steps.map((st) => ({
      frets: st.voicing.frets,
      capo: state.capo
    }));
    A.startProgressionLoop(items, {
      bpm: state.bpm,
      pattern: state.pattern,
      onStep: (idx) => {
        state.playingStepIdx = idx;
        updatePlaybackHighlights();
      },
      onSubBeat: (_, beatIdx) => {
        state.playingBeatIdx = beatIdx;
        updatePlaybackHighlights();
      }
    });
    updatePlaybackHighlights();
  }

  function startCurrentTransitionMetronome() {
    const vA = V.getBestVoicing(state.transitionA.rootPc, state.transitionA.qualityId, state.level);
    const vB = V.getBestVoicing(state.transitionB.rootPc, state.transitionB.qualityId, state.level);
    A.startTransitionMetronome(
      { frets: vA.frets },
      { frets: vB.frets },
      {
        bpm: state.transitionBpm,
        beatsPerChord: state.transitionBeats,
        onBeat: (barIdx, beatIdx) => {
          state.transitionBar = barIdx;
          state.transitionBeat = beatIdx;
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
        state.flashcardCurrent = null;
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
      case 'select-key-root':
        state.keyRootPc = parseInt(target.getAttribute('data-root'), 10);
        state.progVoicingOverrides = {};
        stopAudioAndResetIndicators();
        savePersistedState();
        render();
        break;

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

      case 'add-custom-step': {
        if (state.customSteps.length >= 8) return;
        state.customSteps.push({
          rootPc: parseInt(target.getAttribute('data-root'), 10),
          qualityId: target.getAttribute('data-quality'),
          roman: target.getAttribute('data-roman'),
          role: target.getAttribute('data-role')
        });
        state.activeProgSource = 'custom';
        state.progVoicingOverrides = {};
        savePersistedState();
        render();
        break;
      }

      case 'remove-custom-step': {
        const idx = parseInt(target.getAttribute('data-idx'), 10);
        state.customSteps.splice(idx, 1);
        if (state.customSteps.length === 0) state.activeProgSource = 'preset';
        state.progVoicingOverrides = {};
        savePersistedState();
        render();
        break;
      }

      case 'use-custom-prog':
        state.activeProgSource = 'custom';
        state.progVoicingOverrides = {};
        stopAudioAndResetIndicators();
        render();
        break;

      case 'clear-custom-prog':
        state.customSteps = [];
        state.activeProgSource = 'preset';
        state.progVoicingOverrides = {};
        stopAudioAndResetIndicators();
        savePersistedState();
        render();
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
        else startCurrentProgressionLoop();
        break;

      case 'toggle-stage-mode':
        state.stageMode = !state.stageMode;
        render();
        break;

      case 'save-active-progression': {
        const active = getActiveProgressionData();
        const keyTxt = `${T.noteName(state.keyRootPc)} ${t(state.keyMode === 'minor' ? 'progressions.minorScale' : 'progressions.majorScale')}`;
        state.savedProgressions.unshift({
          id: `sp_${Date.now()}`,
          title: `${active.title} (${keyTxt})`,
          keyRootPc: state.keyRootPc,
          keyMode: state.keyMode,
          capo: state.capo,
          steps: active.steps.map((s) => ({
            rootPc: s.soundingRootPc,
            qualityId: s.qualityId,
            roman: s.roman,
            role: s.role
          }))
        });
        savePersistedState();
        showToast(t('progressions.savedProgressionMsg'));
        renderHeader();
        break;
      }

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
        state.reverseFrets = [-1, -1, -1, -1, -1, -1];
        render();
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
        render();
        break;

      case 'set-deck':
        state.deckMode = target.getAttribute('data-deck');
        pickNextFlashcard(null);
        render();
        break;

      case 'fc-hint':
        state.flashcardHint = true;
        render();
        break;

      case 'fc-reveal': {
        state.flashcardRevealed = true;
        render();
        if (state.flashcardCurrent) {
          const v = V.getBestVoicing(state.flashcardCurrent.rootPc, state.flashcardCurrent.qualityId, state.level);
          if (v) A.playChord(v.frets, { mode: 'down' });
        }
        break;
      }

      case 'fc-replay': {
        if (state.flashcardCurrent) {
          const v = V.getBestVoicing(state.flashcardCurrent.rootPc, state.flashcardCurrent.qualityId, state.level);
          if (v) A.playChord(v.frets, { mode: 'down' });
        }
        break;
      }

      case 'fc-rate': {
        if (!state.flashcardCurrent) break;
        const rating = parseInt(target.getAttribute('data-rating'), 10);
        const k = chordKey(state.flashcardCurrent.rootPc, state.flashcardCurrent.qualityId);
        const prev = state.mastery[k] || { level: 0, nextDue: 0 };
        const nextLevel = rating === 0 ? 0 : rating === 1 ? Math.max(1, prev.level) : Math.min(3, prev.level + 1);
        const intervalsMs = [0, 60 * 1000, 12 * 3600 * 1000, 72 * 3600 * 1000];
        state.mastery[k] = { level: nextLevel, nextDue: Date.now() + intervalsMs[nextLevel] };
        savePersistedState();
        pickNextFlashcard(k);
        render();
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
        state.favorites = state.favorites.filter((x) => x !== k);
        savePersistedState();
        render();
        break;
      }

      case 'load-saved-prog': {
        const id = target.getAttribute('data-id');
        const sp = state.savedProgressions.find((p) => p.id === id);
        if (sp) {
          state.keyRootPc = sp.keyRootPc;
          state.keyMode = sp.keyMode;
          state.capo = sp.capo || 0;
          state.customSteps = sp.steps.slice();
          state.activeProgSource = 'custom';
          state.progVoicingOverrides = {};
          state.tab = 'progressions';
          render();
        }
        break;
      }

      case 'delete-saved-prog': {
        const id = target.getAttribute('data-id');
        state.savedProgressions = state.savedProgressions.filter((p) => p.id !== id);
        savePersistedState();
        render();
        break;
      }

      case 'export-notebook': {
        const payload = {
          app: 'FretAtlas',
          exportedAt: new Date().toISOString(),
          favorites: state.favorites,
          notes: state.notes,
          mastery: state.mastery,
          savedProgressions: state.savedProgressions
        };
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
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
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
        else startCurrentProgressionLoop();
      } else if (state.tab === 'practice' && state.practiceSubTab === 'transitions') {
        if (A.isPlaying()) stopAudioAndResetIndicators();
        else startCurrentTransitionMetronome();
      } else if (state.tab === 'reverse') {
        A.playChord(state.reverseFrets, { mode: 'down', onStringPluck: (s, f) => animateFretboardString(s, f) });
      }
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
    render();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  FA.app = { state, render, init, optimizeProgressionVoicings };
})(typeof window !== 'undefined' ? window : globalThis);
