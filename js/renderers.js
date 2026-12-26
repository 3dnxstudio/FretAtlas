/* FretAtlas — Crisp Vector Icon Library & Artisanal SVG Fretboard / Chord Renderers (V2) */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;

  const INLAY_FRETS = new Set([3, 5, 7, 9, 15]);
  const DOUBLE_INLAY = 12;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Clean, consistent 1.8px-stroke vector icons (zero raw emoji inconsistency!)
  const ICON_PATHS = {
    explorer: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><line x1="8" y1="5" x2="8" y2="19"/><line x1="13" y1="5" x2="13" y2="19"/><line x1="18" y1="5" x2="18" y2="19"/><circle cx="10.5" cy="10" r="1.7" fill="currentColor" stroke="none"/><circle cx="15.5" cy="14" r="1.7" fill="currentColor" stroke="none"/>',
    progressions: '<path d="M4 17V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10"/><path d="M4 17h16"/><circle cx="8.5" cy="11.5" r="2"/><circle cx="15.5" cy="10" r="2"/><path d="M10.5 11.5V6.5l7-1.2V10"/>',
    reverse: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><circle cx="11" cy="11" r="2.2" fill="currentColor" stroke="none"/>',
    practice: '<path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.3 4.6 3.2 5.8L9 19h6l.8-3.2A7 7 0 0 0 12 3Z"/><line x1="9.5" y1="22" x2="14.5" y2="22"/>',
    notebook: '<path d="M12 3.2 14.7 8.7l6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2Z"/>',
    play: '<polygon points="6.5,4.5 19.5,12 6.5,19.5" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    arpeggio: '<path d="M4 18c2.5 0 2.5-6 5-6s2.5 6 5 6 2.5-12 6-12"/><circle cx="5" cy="17.5" r="1.5" fill="currentColor" stroke="none"/><circle cx="11.5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="6.5" r="1.5" fill="currentColor" stroke="none"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/>',
    volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><line x1="12" y1="2" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22"/><line x1="4.9" y1="4.9" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.1" y2="19.1"/><line x1="2" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22" y2="12"/><line x1="4.9" y1="19.1" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.1" y2="4.9"/>',
    moon: '<path d="M20.5 14.6A8.5 8.5 0 1 1 9.4 3.5a6.8 6.8 0 0 0 11.1 11.1Z"/>',
    lefty: '<path d="M8 7 3 12l5 5"/><path d="M16 7l5 5-5 5"/><line x1="12" y1="4" x2="12" y2="20" stroke-dasharray="2.2 2.2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><line x1="20" y1="20" x2="15.8" y2="15.8"/>',
    star: '<path d="M12 3.2 14.7 8.7l6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2Z"/>',
    starFill: '<path d="M12 3.2 14.7 8.7l6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2Z" fill="currentColor"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    stage: '<path d="M4 9V5h4"/><path d="M20 9V5h-4"/><path d="M4 15v4h4"/><path d="M20 15v4h-4"/>',
    swap: '<path d="M7 16V4m0 0-3 3m3-3 3 3"/><path d="M17 8v12m0 0 3-3m-3 3-3-3"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 19h16"/>',
    upload: '<path d="M12 15V3m0 0-4 4m4-4 4 4"/><path d="M4 19h16"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
    refresh: '<path d="M20 11a8 8 0 1 0 2 5.3"/><polyline points="20 4 20 11 13 11"/>',
    eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z"/>',
    check: '<polyline points="4 12.5 9.5 18 20 6.5"/>',
    x: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
    cards: '<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M9 9h6"/><path d="M9 13h4"/>',
    metronome: '<path d="M6 20h12L15 4H9L6 20Z"/><line x1="12" y1="15" x2="17" y2="7"/><circle cx="15.5" cy="9.4" r="1.5" fill="currentColor" stroke="none"/>',
    link: '<path d="M9.5 14.5l5-5"/><path d="M11 7l1.6-1.6a4.2 4.2 0 0 1 6 6L17 13"/><path d="M13 17l-1.6 1.6a4.2 4.2 0 0 1-6-6L7 11"/>',
    printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z" fill="var(--bg-card)"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.8"/><path d="M9.5 2.8h5"/>',
    chevronLeft: '<path d="M14.5 6l-6 6 6 6"/>',
    chevronRight: '<path d="M9.5 6l6 6-6 6"/>',
    capo: '<rect x="4" y="6" width="16" height="4.5" rx="2"/><path d="M7 10.5v7.5a2 2 0 0 0 2 2h1"/>',
    sliders: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.2" fill="var(--bg-card)"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.2" fill="var(--bg-card)"/>'
  };

  function icon(name, size) {
    const s = size || 16;
    const body = ICON_PATHS[name] || '';
    return `<svg class="ui-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function catClass(category) {
    if (category === 'root') return 'cat-root';
    if (category === 'third') return 'cat-third';
    if (category === 'fifth') return 'cat-fifth';
    return 'cat-color';
  }

  function getDotLabel(displayMode, finger, intervalLabel, noteText) {
    if (displayMode === 'notes') return noteText;
    if (displayMode === 'intervals') return intervalLabel === '1' ? 'R' : intervalLabel;
    return finger > 0 ? String(finger) : '';
  }

  /**
   * Artisanal horizontal interactive SVG fretboard (15 frets).
   * Features: wood grain sheen, cream neck binding, active fret spotlight band,
   * metallic string gauges (wound bass vs plain treble), string vibration hooks,
   * hover note telemetry (`data-note-info`), diff ghosts, and left-handed flip.
   */
  function renderFretboardSVG(opts) {
    const frets = opts.frets || [-1, -1, -1, -1, -1, -1];
    const fingers = opts.fingers || [0, 0, 0, 0, 0, 0];
    const barre = opts.barre || null;
    const rootPc = opts.rootPc !== undefined ? opts.rootPc : 0;
    const qualityId = opts.qualityId || 'maj';
    const displayMode = opts.displayMode || 'fingers';
    const showAllChordTones = !!opts.showAllChordTones;
    const diffData = opts.diffData || null;
    const leftHanded = !!opts.leftHanded;
    const interactive = !!opts.interactive;
    const capo = opts.capo || 0;
    const fretCount = opts.fretCount || 15;
    const highlightFinger = opts.highlightFinger || 0;

    const W = 980;
    const H = 264;
    const padTop = 30;
    const padBottom = 38;
    const boardH = H - padTop - padBottom;
    const stringStep = boardH / 5;

    const nutZone = 74;
    const endPad = 24;
    const neckWidth = W - nutZone - endPad;

    const fretWeights = [];
    let totalW = 0;
    for (let f = 1; f <= fretCount; f++) {
      const w = Math.pow(0.966, f - 1);
      fretWeights.push(w);
      totalW += w;
    }

    const wireX = [0];
    let acc = 0;
    for (let f = 1; f <= fretCount; f++) {
      acc += (fretWeights[f - 1] / totalW) * neckWidth;
      wireX.push(acc);
    }

    function fretWirePos(f) {
      return leftHanded ? W - nutZone - wireX[f] : nutZone + wireX[f];
    }

    function fretCenterPos(f) {
      if (f === 0) return leftHanded ? W - nutZone + 24 : nutZone - 24;
      return (fretWirePos(f - 1) + fretWirePos(f)) / 2;
    }

    function stringY(s) {
      return padTop + (5 - s) * stringStep;
    }

    const q = T.QUALITY_MAP[qualityId];
    const allowedIntervals = q ? new Set(q.intervals) : new Set();

    // Compute active fret spotlight zone
    const activeFretted = frets.filter((f) => f > 0 && f <= fretCount);
    const zoneMin = activeFretted.length ? Math.min(...activeFretted) : 0;
    const zoneMax = activeFretted.length ? Math.max(...activeFretted) : 0;

    const parts = [];
    parts.push(`<svg class="fretboard-svg ${interactive ? 'is-interactive' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Guitar Fretboard">`);
    parts.push(`
      <defs>
        <linearGradient id="fbWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--fb-wood-top)"/>
          <stop offset="48%" stop-color="var(--fb-wood-mid)"/>
          <stop offset="100%" stop-color="var(--fb-wood-bot)"/>
        </linearGradient>
        <linearGradient id="fbWireGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="rgba(255,255,255,0.12)"/>
          <stop offset="50%" stop-color="var(--fb-wire)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0.22)"/>
        </linearGradient>
        <linearGradient id="fbZoneGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(245,158,11,0.16)"/>
          <stop offset="50%" stop-color="rgba(245,158,11,0.08)"/>
          <stop offset="100%" stop-color="rgba(245,158,11,0.16)"/>
        </linearGradient>
        <filter id="dotGlow" x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="3.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
    `);

    const boardLeft = leftHanded ? endPad : nutZone;
    const boardTop = padTop - 14;
    const boardFullH = boardH + 28;

    // Rosewood neck body + subtle wood-grain lines + cream maple binding edge
    parts.push(`<rect class="fb-board" x="${boardLeft}" y="${boardTop}" width="${neckWidth}" height="${boardFullH}" rx="8" fill="url(#fbWood)"/>`);
    parts.push(`<rect class="fb-binding" x="${boardLeft}" y="${boardTop}" width="${neckWidth}" height="${boardFullH}" rx="8" fill="none"/>`);

    // Subtle horizontal wood grain streaks
    for (let g = 0; g < 4; g++) {
      const gy = boardTop + 18 + g * (boardFullH / 4.3);
      parts.push(`<line class="fb-grain" x1="${boardLeft + 6}" y1="${gy.toFixed(1)}" x2="${boardLeft + neckWidth - 6}" y2="${(gy + 1.5).toFixed(1)}"/>`);
    }

    // Active position spotlight band (helps eye lock onto the hand zone on the 15-fret neck!)
    if (!interactive && zoneMin > 0) {
      const xStart = Math.min(fretWirePos(zoneMin - 1), fretWirePos(zoneMax));
      const xEnd = Math.max(fretWirePos(zoneMin - 1), fretWirePos(zoneMax));
      parts.push(`<rect class="fb-active-zone" x="${xStart.toFixed(1)}" y="${boardTop + 2}" width="${(xEnd - xStart).toFixed(1)}" height="${boardFullH - 4}" rx="4" fill="url(#fbZoneGlow)"/>`);
    }

    // Mother-of-pearl fret inlays
    for (let f = 1; f <= fretCount; f++) {
      const cx = fretCenterPos(f);
      if (INLAY_FRETS.has(f)) {
        parts.push(`<circle class="fb-inlay" cx="${cx.toFixed(1)}" cy="${(padTop + boardH / 2).toFixed(1)}" r="6.5"/>`);
      } else if (f === DOUBLE_INLAY) {
        parts.push(`<circle class="fb-inlay" cx="${cx.toFixed(1)}" cy="${(padTop + stringStep * 1.5).toFixed(1)}" r="5.8"/>`);
        parts.push(`<circle class="fb-inlay" cx="${cx.toFixed(1)}" cy="${(padTop + stringStep * 3.5).toFixed(1)}" r="5.8"/>`);
      }
    }

    // Metallic fret wires & fret numbers
    for (let f = 1; f <= fretCount; f++) {
      const x = fretWirePos(f);
      parts.push(`<rect class="fb-wire-bar" x="${(x - 1.3).toFixed(1)}" y="${boardTop + 1}" width="2.6" height="${boardFullH - 2}" fill="url(#fbWireGrad)"/>`);
      const cx = fretCenterPos(f);
      const isMarker = INLAY_FRETS.has(f) || f === DOUBLE_INLAY;
      const isInZone = !interactive && zoneMin > 0 && f >= zoneMin && f <= zoneMax;
      parts.push(`<text class="fb-fret-num ${isMarker ? 'is-marker' : ''} ${isInZone ? 'is-in-zone' : ''}" x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle">${f}</text>`);
    }

    // Sculpted Bone Nut
    const nutX = fretWirePos(0);
    parts.push(`<rect class="fb-nut" x="${(nutX - 4).toFixed(1)}" y="${boardTop - 1}" width="8" height="${boardFullH + 2}" rx="2.5"/>`);

    // Capo bar if active
    if (capo > 0 && capo <= fretCount) {
      const cx = fretCenterPos(capo);
      parts.push(`<rect class="fb-capo" x="${(cx - 5).toFixed(1)}" y="${boardTop - 5}" width="10" height="${boardFullH + 10}" rx="5"/>`);
    }

    // Strings (bass 6..4 wound bronze/warm, treble 3..1 silver steel) + clear 6E..1e labels
    const labelX = leftHanded ? W - 20 : 20;
    for (let s = 0; s < 6; s++) {
      const y = stringY(s);
      const gauge = 2.9 - s * 0.35;
      const isMuted = frets[s] < 0;
      const isWound = s <= 2;
      const strNum = 6 - s;
      parts.push(`
        <line class="fb-string ${isWound ? 'is-wound' : 'is-plain'} ${isMuted && !interactive ? 'is-muted' : ''}"
              data-fb-string="${s}"
              x1="${boardLeft}" y1="${y.toFixed(1)}" x2="${boardLeft + neckWidth}" y2="${y.toFixed(1)}"
              stroke-width="${gauge.toFixed(2)}"/>
      `);
      parts.push(`<text class="fb-string-name" x="${labelX}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${strNum}${T.STRING_NAMES[s]}</text>`);
    }

    // 1. Optional Ghost Layer: All chord tones across 15 frets
    if (showAllChordTones && !interactive) {
      for (let s = 0; s < 6; s++) {
        for (let f = 0; f <= fretCount; f++) {
          if (frets[s] === f) continue;
          const pc = (T.TUNING_PC[s] + f) % 12;
          const iv = T.normalizePc(pc - rootPc);
          if (!allowedIntervals.has(iv)) continue;
          const ivInfo = T.getIntervalForNote(rootPc, pc, qualityId);
          const cx = fretCenterPos(f);
          const cy = stringY(s);
          const midi = T.TUNING_MIDI[s] + f + capo;
          const noteTxt = T.chordNoteName(rootPc, pc, qualityId);
          const octave = Math.floor(midi / 12) - 1;
          const txt = displayMode === 'notes' ? noteTxt : ivInfo.label === '1' ? 'R' : ivInfo.label;
          parts.push(`
            <g class="fb-ghost-dot ${catClass(ivInfo.category)}"
               data-midi="${midi}" data-string="${s}" data-fret="${f}"
               data-note="${esc(noteTxt + octave)}" data-interval="${esc(ivInfo.label)}" data-finger="0">
              <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="10.5"/>
              <text x="${cx.toFixed(1)}" y="${(cy + 3.5).toFixed(1)}" text-anchor="middle">${esc(txt)}</text>
            </g>
          `);
        }
      }
    }

    // 2. Diff Comparison Ghosts
    const changedStrings = new Set();
    if (diffData && diffData.deltas && !interactive) {
      for (const d of diffData.deltas) {
        changedStrings.add(d.stringIndex);
        if (d.from >= 0 && d.from <= fretCount) {
          const cx = fretCenterPos(d.from);
          const cy = stringY(d.stringIndex);
          parts.push(`
            <g class="fb-diff-ghost">
              <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="13"/>
              <text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle">${d.from === 0 ? '○' : '·'}</text>
            </g>
          `);
        }
      }
    }

    // 3. Interactive Reverse-Finder Click Cells
    if (interactive) {
      for (let s = 0; s < 6; s++) {
        const cy = stringY(s);
        const nx = fretCenterPos(0);
        parts.push(`
          <g class="fb-hit-cell" data-action="toggle-open" data-string="${s}" data-fret="0">
            <rect x="${(nx - 17).toFixed(1)}" y="${(cy - 15).toFixed(1)}" width="34" height="30" rx="6" fill="transparent"/>
          </g>
        `);
        for (let f = 1; f <= fretCount; f++) {
          const x0 = Math.min(fretWirePos(f - 1), fretWirePos(f));
          const w = Math.abs(fretWirePos(f) - fretWirePos(f - 1));
          parts.push(`
            <g class="fb-hit-cell" data-action="set-fret" data-string="${s}" data-fret="${f}">
              <rect x="${x0.toFixed(1)}" y="${(cy - 15).toFixed(1)}" width="${w.toFixed(1)}" height="30" fill="transparent"/>
              <circle class="fb-hit-preview" cx="${fretCenterPos(f).toFixed(1)}" cy="${cy.toFixed(1)}" r="10.5"/>
            </g>
          `);
        }
      }
    }

    // 4. Barre Pill
    if (barre && barre.fret > 0 && barre.fret <= fretCount && !interactive) {
      const bx = fretCenterPos(barre.fret);
      const yTop = stringY(barre.to);
      const yBot = stringY(barre.from);
      parts.push(`
        <rect class="fb-barre" x="${(bx - 12.5).toFixed(1)}" y="${(yTop - 12.5).toFixed(1)}"
              width="25" height="${(yBot - yTop + 25).toFixed(1)}" rx="12.5"/>
      `);
    }

    // 5. Active Voicing Markers
    for (let s = 0; s < 6; s++) {
      const f = frets[s];
      const cy = stringY(s);
      const isChanged = changedStrings.has(s);
      const fingerNum = fingers[s] || 0;
      const isDimmedByFinger = highlightFinger > 0 && fingerNum !== highlightFinger;

      if (f < 0) {
        const nx = fretCenterPos(0);
        parts.push(`
          <g class="fb-mute-mark ${interactive ? 'is-clickable' : ''}" data-action="toggle-open" data-string="${s}">
            <text x="${nx.toFixed(1)}" y="${(cy + 5).toFixed(1)}" text-anchor="middle">×</text>
          </g>
        `);
        continue;
      }

      const pc = (T.TUNING_PC[s] + f) % 12;
      const midi = T.TUNING_MIDI[s] + f + capo;
      const octave = Math.floor(midi / 12) - 1;
      const noteTxt = interactive ? T.noteName(pc) : T.chordNoteName(rootPc, pc, qualityId);
      const ivInfo = interactive
        ? { label: noteTxt, category: 'root' }
        : T.getIntervalForNote(rootPc, pc, qualityId);
      const cx = fretCenterPos(f);

      if (f === 0) {
        const lbl = interactive
          ? noteTxt
          : displayMode === 'fingers'
          ? '○'
          : displayMode === 'notes'
          ? noteTxt
          : ivInfo.label === '1'
          ? 'R'
          : ivInfo.label;
        parts.push(`
          <g class="fb-open-dot ${interactive ? 'cat-active' : catClass(ivInfo.category)} ${isChanged ? 'is-changed' : ''} ${isDimmedByFinger ? 'is-dimmed' : ''}"
             data-action="${interactive ? 'toggle-open' : 'pluck'}"
             data-midi="${midi}" data-string="${s}" data-fret="0"
             data-note="${esc(noteTxt + octave)}" data-interval="${esc(ivInfo.label)}" data-finger="0">
            ${isChanged ? `<circle class="fb-change-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="16.5"/>` : ''}
            <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12.5"/>
            <text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle">${esc(lbl)}</text>
          </g>
        `);
      } else if (f <= fretCount) {
        const lbl = interactive
          ? noteTxt
          : getDotLabel(displayMode, fingerNum, ivInfo.label, noteTxt);
        parts.push(`
          <g class="fb-note-dot ${interactive ? 'cat-active' : catClass(ivInfo.category)} ${isChanged ? 'is-changed' : ''} ${isDimmedByFinger ? 'is-dimmed' : ''}"
             data-action="${interactive ? 'set-fret' : 'pluck'}"
             data-midi="${midi}" data-string="${s}" data-fret="${f}"
             data-note="${esc(noteTxt + octave)}" data-interval="${esc(ivInfo.label)}" data-finger="${fingerNum}">
            ${isChanged ? `<circle class="fb-change-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="17.8"/>` : ''}
            <circle class="fb-dot-bg" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="13.8"/>
            <text x="${cx.toFixed(1)}" y="${(cy + 4.5).toFixed(1)}" text-anchor="middle">${esc(lbl)}</text>
          </g>
        `);
      }
    }

    parts.push('</svg>');
    return parts.join('');
  }

  /**
   * Classic vertical chord box SVG (Hero, Card, Mini) with optional finger focus & pivot rings.
   */
  function renderChordDiagramSVG(voicing, opts) {
    if (!voicing) return '';
    const options = opts || {};
    const size = options.size || 'card';
    const displayMode = options.displayMode || 'fingers';
    const leftHanded = !!options.leftHanded;
    const pivotStrings = options.pivotStrings || null;
    const changedStrings = options.changedStrings || null;
    const highlightFinger = options.highlightFinger || 0;

    const frets = voicing.frets;
    const fingers = voicing.fingers || [0, 0, 0, 0, 0, 0];
    const rootPc = voicing.rootPc;
    const qualityId = voicing.qualityId;

    const startFret = voicing.startFret || 1;
    const visibleFrets = Math.max(4, (voicing.maxFret || 4) - startFret + 1);
    const numRows = Math.min(5, Math.max(4, visibleFrets));

    const W = 180;
    const H = numRows === 5 ? 216 : 192;
    const padLeft = 34;
    const padRight = 22;
    const padTop = 34;
    const padBot = 18;
    const gridW = W - padLeft - padRight;
    const gridH = H - padTop - padBot;
    const colStep = gridW / 5;
    const rowStep = gridH / numRows;

    function strX(s) {
      const idx = leftHanded ? 5 - s : s;
      return padLeft + idx * colStep;
    }

    function fretMidY(relFret) {
      return padTop + (relFret - 0.5) * rowStep;
    }

    const parts = [];
    parts.push(`<svg class="chord-box-svg size-${size}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T.formatChordName(rootPc, qualityId))}">`);

    if (startFret === 1) {
      parts.push(`<rect class="cb-nut" x="${padLeft - 1.5}" y="${padTop - 4.5}" width="${gridW + 3}" height="5.8" rx="2"/>`);
    } else {
      parts.push(`<line class="cb-fret" x1="${padLeft}" y1="${padTop}" x2="${padLeft + gridW}" y2="${padTop}"/>`);
      const labelX = leftHanded ? padLeft + gridW + 14 : padLeft - 15;
      parts.push(`<text class="cb-start-fret" x="${labelX}" y="${padTop + 3}" text-anchor="middle">${startFret}fr</text>`);
    }

    for (let r = 1; r <= numRows; r++) {
      const y = padTop + r * rowStep;
      parts.push(`<line class="cb-fret" x1="${padLeft}" y1="${y.toFixed(1)}" x2="${padLeft + gridW}" y2="${y.toFixed(1)}"/>`);
    }

    for (let s = 0; s < 6; s++) {
      const x = strX(s);
      const sw = 1.95 - s * 0.21;
      parts.push(`<line class="cb-string" x1="${x.toFixed(1)}" y1="${padTop}" x2="${x.toFixed(1)}" y2="${(padTop + gridH).toFixed(1)}" stroke-width="${sw.toFixed(2)}"/>`);
    }

    if (voicing.barre && voicing.barre.fret >= startFret && voicing.barre.fret < startFret + numRows) {
      const rel = voicing.barre.fret - startFret + 1;
      const by = fretMidY(rel);
      const x1 = Math.min(strX(voicing.barre.from), strX(voicing.barre.to));
      const x2 = Math.max(strX(voicing.barre.from), strX(voicing.barre.to));
      const bh = size === 'mini' ? 16 : 20;
      parts.push(`<rect class="cb-barre" x="${(x1 - 9).toFixed(1)}" y="${(by - bh / 2).toFixed(1)}" width="${(x2 - x1 + 18).toFixed(1)}" height="${bh}" rx="${bh / 2}"/>`);
    }

    const dotR = size === 'mini' ? 8.5 : 10.6;

    for (let s = 0; s < 6; s++) {
      const f = frets[s];
      const cx = strX(s);
      const fingerNum = fingers[s] || 0;
      const isDimmed = highlightFinger > 0 && fingerNum !== highlightFinger;

      if (f < 0) {
        parts.push(`<text class="cb-mute" x="${cx.toFixed(1)}" y="${padTop - 12}" text-anchor="middle">×</text>`);
        continue;
      }

      const pc = (T.TUNING_PC[s] + f) % 12;
      const ivInfo = T.getIntervalForNote(rootPc, pc, qualityId);
      const noteTxt = T.chordNoteName(rootPc, pc, qualityId);

      if (f === 0) {
        parts.push(`<circle class="cb-open ${catClass(ivInfo.category)} ${isDimmed ? 'is-dimmed' : ''}" cx="${cx.toFixed(1)}" cy="${padTop - 16}" r="5.2"/>`);
        continue;
      }

      const rel = f - startFret + 1;
      if (rel < 1 || rel > numRows) continue;
      const cy = fretMidY(rel);
      const isPivot = pivotStrings && pivotStrings.has(s);
      const isChanged = changedStrings && changedStrings.has(s);
      const lbl = size === 'mini'
        ? (fingerNum > 0 ? String(fingerNum) : '')
        : getDotLabel(displayMode, fingerNum, ivInfo.label, noteTxt);

      parts.push(`
        <g class="cb-dot ${catClass(ivInfo.category)} ${isPivot ? 'is-pivot' : ''} ${isChanged ? 'is-changed' : ''} ${isDimmed ? 'is-dimmed' : ''}" data-cb-finger="${fingerNum}">
          ${isPivot ? `<circle class="cb-pivot-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR + 3.6}"/>` : ''}
          <circle class="cb-dot-bg" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR}"/>
          ${lbl ? `<text x="${cx.toFixed(1)}" y="${(cy + 3.6).toFixed(1)}" text-anchor="middle">${esc(lbl)}</text>` : ''}
        </g>
      `);
    }

    parts.push('</svg>');
    return parts.join('');
  }

  FA.renderers = {
    icon,
    renderFretboardSVG,
    renderChordDiagramSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
