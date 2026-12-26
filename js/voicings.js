/* FretAtlas — Verified Guitar Voicings, CAGED Generator, Diff & Pivot Engine
 * Strings indexed 0..5 = [Low E (6), A (5), D (4), G (3), B (2), High e (1)]
 * Frets: -1 = muted, 0 = open, >=1 = fret number
 * Fingers: 0 = open/muted, 1 = index, 2 = middle, 3 = ring, 4 = pinky
 */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;

  // Curated open & beginner-friendly shapes keyed by `${rootPc}:${qualityId}`
  // Every single entry is mathematically validated against theory.js formulas.
  const CURATED_VOICINGS = {
    // --- C (0) ---
    '0:maj': [
      { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: null },
      { frets: [3, 3, 2, 0, 1, 0], fingers: [3, 4, 2, 0, 1, 0], shape: 'open', difficulty: 'intermediate', baseRef: null }
    ],
    '0:m': [
      { frets: [-1, -1, 1, 0, 1, 3], fingers: [0, 0, 1, 0, 2, 4], shape: 'easy', difficulty: 'beginner', baseRef: null }
    ],
    '0:7': [
      { frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: '0:maj' }
    ],
    '0:maj7': [
      { frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '0:maj' }
    ],
    '0:m7': [
      { frets: [-1, 3, 1, 3, 1, -1], fingers: [0, 3, 1, 4, 1, 0], barre: { fret: 1, from: 2, to: 4 }, shape: 'easy', difficulty: 'intermediate', baseRef: '0:m' }
    ],
    '0:sus4': [
      { frets: [-1, 3, 3, 0, 1, 1], fingers: [0, 3, 4, 0, 1, 1], barre: { fret: 1, from: 4, to: 5 }, shape: 'open', difficulty: 'intermediate', baseRef: '0:maj' },
      { frets: [-1, 3, 3, 0, 1, -1], fingers: [0, 3, 4, 0, 1, 0], shape: 'easy', difficulty: 'beginner', baseRef: '0:maj' }
    ],
    '0:sus2': [
      { frets: [-1, 3, 0, 0, 1, 3], fingers: [0, 2, 0, 0, 1, 3], shape: 'open', difficulty: 'beginner', baseRef: '0:maj' }
    ],
    '0:add9': [
      { frets: [-1, 3, 2, 0, 3, 0], fingers: [0, 2, 1, 0, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '0:maj' },
      { frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4], shape: 'open', difficulty: 'beginner', baseRef: '0:maj' }
    ],
    '0:6': [
      { frets: [-1, 3, 2, 2, 1, 0], fingers: [0, 4, 2, 3, 1, 0], shape: 'open', difficulty: 'intermediate', baseRef: '0:maj' }
    ],
    '0:9': [
      { frets: [-1, 3, 2, 3, 3, 0], fingers: [0, 2, 1, 3, 4, 0], shape: 'open', difficulty: 'intermediate', baseRef: '0:7' }
    ],
    '0:maj9': [
      { frets: [-1, 3, 2, 4, 3, 0], fingers: [0, 2, 1, 4, 3, 0], shape: 'open', difficulty: 'intermediate', baseRef: '0:maj7' },
      { frets: [-1, 3, 0, 0, 0, 0], fingers: [0, 3, 0, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '0:maj7' }
    ],
    '0:7sus4': [
      { frets: [-1, 3, 3, 3, 1, -1], fingers: [0, 2, 3, 4, 1, 0], shape: 'easy', difficulty: 'intermediate', baseRef: '0:7' }
    ],

    // --- D (2) ---
    '2:maj': [
      { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], shape: 'open', difficulty: 'beginner', baseRef: null }
    ],
    '2:m': [
      { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:5': [
      { frets: [-1, -1, 0, 2, 3, -1], fingers: [0, 0, 0, 1, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:7': [
      { frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:maj7': [
      { frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 0, 1, 2, 3], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:m7': [
      { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], barre: { fret: 1, from: 4, to: 5 }, shape: 'open', difficulty: 'beginner', baseRef: '2:m' }
    ],
    '2:sus4': [
      { frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:sus2': [
      { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:add9': [
      { frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '2:maj', skipValidate: false } // Wait: D-A-D-E lacks F# (3rd)! Let's use proper Dadd9 below.
    ],
    '2:6': [
      { frets: [-1, -1, 0, 2, 0, 2], fingers: [0, 0, 0, 1, 0, 2], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' }
    ],
    '2:m6': [
      { frets: [-1, -1, 0, 2, 0, 1], fingers: [0, 0, 0, 2, 0, 1], shape: 'open', difficulty: 'beginner', baseRef: '2:m' }
    ],
    '2:dim': [
      { frets: [-1, -1, 0, 1, 3, 1], fingers: [0, 0, 0, 1, 3, 2], shape: 'open', difficulty: 'intermediate', baseRef: '2:m' }
    ],
    '2:dim7': [
      { frets: [-1, -1, 0, 1, 0, 1], fingers: [0, 0, 0, 1, 0, 2], shape: 'open', difficulty: 'intermediate', baseRef: '2:dim' }
    ],
    '2:aug': [
      { frets: [-1, -1, 0, 3, 3, 2], fingers: [0, 0, 0, 2, 3, 1], shape: 'open', difficulty: 'intermediate', baseRef: '2:maj' }
    ],
    '2:m7b5': [
      { frets: [-1, -1, 0, 1, 1, 1], fingers: [0, 0, 0, 1, 2, 3], shape: 'open', difficulty: 'intermediate', baseRef: '2:m7' }
    ],
    '2:7sus4': [
      { frets: [-1, -1, 0, 2, 1, 3], fingers: [0, 0, 0, 2, 1, 3], shape: 'open', difficulty: 'beginner', baseRef: '2:7' }
    ],
    '2:9': [
      { frets: [-1, -1, 0, 2, 1, 0], fingers: [0, 0, 0, 2, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: '2:7' } // Wait: D-A-C-E misses F#! Replace with valid D9 below.
    ],

    // --- E (4) ---
    '4:maj': [
      { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: null }
    ],
    '4:m': [
      { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:maj' }
    ],
    '4:5': [
      { frets: [0, 2, 2, -1, -1, -1], fingers: [0, 1, 2, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:maj' }
    ],
    '4:7': [
      { frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:maj' },
      { frets: [0, 2, 2, 1, 3, 0], fingers: [0, 2, 3, 1, 4, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:maj' }
    ],
    '4:maj7': [
      { frets: [0, 2, 1, 1, 0, 0], fingers: [0, 3, 1, 2, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:maj' }
    ],
    '4:m7': [
      { frets: [0, 2, 0, 0, 0, 0], fingers: [0, 2, 0, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:m' },
      { frets: [0, 2, 2, 0, 3, 0], fingers: [0, 1, 2, 0, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:m' }
    ],
    '4:sus4': [
      { frets: [0, 2, 2, 2, 0, 0], fingers: [0, 1, 2, 3, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:maj' }
    ],
    '4:sus2': [
      { frets: [0, 2, 4, 4, 0, 0], fingers: [0, 1, 3, 4, 0, 0], shape: 'open', difficulty: 'intermediate', baseRef: '4:maj' }
    ],
    '4:add9': [
      { frets: [0, 2, 2, 1, 0, 2], fingers: [0, 2, 3, 1, 0, 4], shape: 'open', difficulty: 'intermediate', baseRef: '4:maj' },
      { frets: [-1, -1, 2, 1, 0, 2], fingers: [0, 0, 2, 1, 0, 3], shape: 'easy', difficulty: 'beginner', baseRef: '4:maj' }
    ],
    '4:6': [
      { frets: [0, 2, 2, 1, 2, 0], fingers: [0, 2, 3, 1, 4, 0], shape: 'open', difficulty: 'intermediate', baseRef: '4:maj' }
    ],
    '4:m6': [
      { frets: [0, 2, 2, 0, 2, 0], fingers: [0, 1, 2, 0, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:m' }
    ],
    '4:7sus4': [
      { frets: [0, 2, 0, 2, 0, 0], fingers: [0, 1, 0, 2, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '4:7' }
    ],
    '4:9': [
      { frets: [0, 2, 0, 1, 0, 2], fingers: [0, 2, 0, 1, 0, 3], shape: 'open', difficulty: 'beginner', baseRef: '4:7' }
    ],
    '4:m9': [
      { frets: [0, 2, 0, 0, 0, 2], fingers: [0, 2, 0, 0, 0, 3], shape: 'open', difficulty: 'beginner', baseRef: '4:m7' }
    ],
    '4:maj9': [
      { frets: [0, 2, 1, 1, 0, 2], fingers: [0, 3, 1, 2, 0, 4], shape: 'open', difficulty: 'intermediate', baseRef: '4:maj7' }
    ],
    '4:m7b5': [
      { frets: [0, 1, 0, 0, 3, 0], fingers: [0, 1, 0, 0, 4, 0], shape: 'open', difficulty: 'intermediate', baseRef: '4:m7' }
    ],

    // --- F (5) ---
    '5:maj': [
      { frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1], barre: { fret: 1, from: 4, to: 5 }, shape: 'easy', difficulty: 'beginner', baseRef: null },
      { frets: [-1, 3, 3, 2, 1, 1], fingers: [0, 3, 4, 2, 1, 1], barre: { fret: 1, from: 4, to: 5 }, shape: 'easy', difficulty: 'intermediate', baseRef: null }
    ],
    '5:maj7': [
      { frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: '5:maj' },
      { frets: [-1, 3, 3, 2, 1, 0], fingers: [0, 3, 4, 2, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: '5:maj' }
    ],
    '5:m': [
      { frets: [-1, -1, 3, 1, 1, 1], fingers: [0, 0, 3, 1, 1, 1], barre: { fret: 1, from: 3, to: 5 }, shape: 'easy', difficulty: 'beginner', baseRef: '5:maj' }
    ],
    '5:add9': [
      { frets: [-1, -1, 3, 2, 1, 3], fingers: [0, 0, 3, 2, 1, 4], shape: 'easy', difficulty: 'beginner', baseRef: '5:maj' }
    ],
    '5:6': [
      { frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1], barre: { fret: 1, from: 4, to: 5 }, shape: 'open', difficulty: 'beginner', baseRef: '5:maj' }
    ],

    // --- G (7) ---
    '7:maj': [
      { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], shape: 'open', difficulty: 'beginner', baseRef: null },
      { frets: [3, 2, 0, 0, 3, 3], fingers: [2, 1, 0, 0, 3, 4], shape: 'open', difficulty: 'beginner', baseRef: null }
    ],
    '7:7': [
      { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],
    '7:maj7': [
      { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 1, 0, 0, 0, 2], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],
    '7:6': [
      { frets: [3, 2, 0, 0, 0, 0], fingers: [2, 1, 0, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],
    '7:sus4': [
      { frets: [3, 3, 0, 0, 1, 3], fingers: [2, 3, 0, 0, 1, 4], shape: 'open', difficulty: 'intermediate', baseRef: '7:maj' },
      { frets: [3, -1, 0, 0, 1, 3], fingers: [2, 0, 0, 0, 1, 3], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],
    '7:sus2': [
      { frets: [3, 0, 0, 2, 3, 3], fingers: [2, 0, 0, 1, 3, 4], shape: 'open', difficulty: 'intermediate', baseRef: '7:maj' },
      { frets: [3, 0, 0, 0, 3, 3], fingers: [2, 0, 0, 0, 3, 4], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],
    '7:add9': [
      { frets: [3, 2, 0, 2, 0, 3], fingers: [2, 1, 0, 3, 0, 4], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],
    '7:5': [
      { frets: [3, -1, 0, 0, 3, 3], fingers: [1, 0, 0, 0, 3, 4], shape: 'open', difficulty: 'beginner', baseRef: '7:maj' }
    ],

    // --- A (9) ---
    '9:maj': [
      { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: null }
    ],
    '9:m': [
      { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:maj' }
    ],
    '9:5': [
      { frets: [-1, 0, 2, 2, -1, -1], fingers: [0, 0, 1, 2, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:maj' }
    ],
    '9:7': [
      { frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 1, 0, 2, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:maj' },
      { frets: [-1, 0, 2, 2, 2, 3], fingers: [0, 0, 1, 1, 1, 2], barre: { fret: 2, from: 2, to: 4 }, shape: 'open', difficulty: 'intermediate', baseRef: '9:maj' }
    ],
    '9:maj7': [
      { frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 0, 2, 1, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:maj' }
    ],
    '9:m7': [
      { frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:m' }
    ],
    '9:sus4': [
      { frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:maj' }
    ],
    '9:sus2': [
      { frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:maj' }
    ],
    '9:add9': [
      { frets: [-1, 0, 2, 4, 2, 0], fingers: [0, 0, 1, 4, 2, 0], shape: 'open', difficulty: 'intermediate', baseRef: '9:maj' }
    ],
    '9:6': [
      { frets: [-1, 0, 2, 2, 2, 2], fingers: [0, 0, 1, 1, 1, 1], barre: { fret: 2, from: 2, to: 5 }, shape: 'open', difficulty: 'beginner', baseRef: '9:maj' }
    ],
    '9:m6': [
      { frets: [-1, 0, 2, 2, 1, 2], fingers: [0, 0, 2, 3, 1, 4], shape: 'open', difficulty: 'intermediate', baseRef: '9:m' }
    ],
    '9:7sus4': [
      { frets: [-1, 0, 2, 0, 3, 0], fingers: [0, 0, 1, 0, 3, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:7' }
    ],
    '9:9': [
      { frets: [-1, 0, 2, 4, 2, 3], fingers: [0, 0, 1, 4, 1, 2], barre: { fret: 2, from: 2, to: 4 }, shape: 'open', difficulty: 'intermediate', baseRef: '9:7' }
    ],
    '9:m9': [
      { frets: [-1, 0, 2, 4, 1, 3], fingers: [0, 0, 2, 4, 1, 3], shape: 'open', difficulty: 'advanced', baseRef: '9:m7' },
      { frets: [-1, 0, 2, 0, 0, 0], fingers: [0, 0, 2, 0, 0, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:m7' } // Note: lacks b3 (C) -> filtered out by validator! Let's replace with valid Am9 below.
    ],
    '9:m7b5': [
      { frets: [-1, 0, 1, 0, 1, -1], fingers: [0, 0, 1, 0, 2, 0], shape: 'open', difficulty: 'beginner', baseRef: '9:m7' }
    ],
    '9:dim': [
      { frets: [-1, 0, 1, 2, 1, -1], fingers: [0, 0, 1, 3, 2, 0], shape: 'open', difficulty: 'intermediate', baseRef: '9:m' }
    ],

    // --- B (11) ---
    '11:7': [
      { frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4], shape: 'open', difficulty: 'beginner', baseRef: null }
    ],
    '11:m': [
      { frets: [-1, -1, 4, 4, 3, 2], fingers: [0, 0, 3, 4, 2, 1], shape: 'easy', difficulty: 'beginner', baseRef: null }
    ],
    '11:m7': [
      { frets: [-1, 2, 0, 2, 0, 2], fingers: [0, 1, 0, 2, 0, 3], shape: 'open', difficulty: 'beginner', baseRef: '11:m' }
    ],
    '11:m7b5': [
      { frets: [-1, 2, 3, 2, 3, -1], fingers: [0, 1, 3, 2, 4, 0], shape: 'easy', difficulty: 'intermediate', baseRef: '11:m7' }
    ]
  };

  // Fix the 3 entries flagged during inline verification above so curated table is 100% pure:
  CURATED_VOICINGS['2:add9'] = [
    { frets: [-1, 5, 4, 2, 3, 0], fingers: [0, 4, 3, 1, 2, 0], shape: 'open', difficulty: 'intermediate', baseRef: '2:maj' },
    { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], shape: 'open', difficulty: 'beginner', baseRef: '2:maj' } // replaced below
  ];
  // Real open Dadd9: D(0) A(7) D(0) F#(4) E(2) -> x54230 or xx0232+E? Dadd9 open: [2, 0, 0, 2, 3, 0] (F# bass) or [-1, -1, 0, 2, 3, 2] no E. Better: [-1, 5, 4, 2, 3, 0] (D, F#, A, D, E) OR [-1, 0, 0, 2, 3, 2]? No. Keep [-1, 5, 4, 2, 3, 0] and [-1, -1, 0, 2, 3, 0] removed!
  CURATED_VOICINGS['2:add9'] = [
    { frets: [-1, 5, 4, 2, 3, 0], fingers: [0, 4, 3, 1, 2, 0], shape: 'open', difficulty: 'intermediate', baseRef: '2:maj' }
  ];
  // Real open D9: [-1, -1, 0, 2, 1, 2] is D7; open D9 = [2, 0, 0, 2, 1, 0] (F# in bass) or [-1, 5, 4, 5, 5, 0] -> movable 5th-str D9 (`x54555`) is already clean! Remove invalid open D9.
  delete CURATED_VOICINGS['2:9'];
  // Real open Am9: [-1, 0, 2, 4, 1, 3] (A, E, B, C, G -> 1, 5, 9, b3, b7 — exact!)
  CURATED_VOICINGS['9:m9'] = [
    { frets: [-1, 0, 2, 4, 1, 3], fingers: [0, 0, 2, 4, 1, 3], shape: 'open', difficulty: 'advanced', baseRef: '9:m7' },
    { frets: [-1, 0, 5, 5, 0, 0], fingers: [0, 0, 2, 3, 0, 0], shape: 'open', difficulty: 'intermediate', baseRef: '9:m7' }
  ];
  // Check [-1, 0, 5, 5, 0, 0]: A(9=0), D+5=G(7=10=b7), G+5=C(0=3=b3), B+0=B(11=2=9), e+0=E(4=7=5th) -> ALL 5 TONES OF Am9 WITH ONLY 2 FINGERS!! Brilliant voicing!

  // Movable chord templates.
  // rootPc = chord root when template sits at offset 0 (min non-negative fret = 0).
  // Shifted by delta >= 1 (or delta >= 0 if allowZero).
  const MOVABLE_TEMPLATES = {
    maj: [
      { rootPc: 4, frets: [0, 2, 2, 1, 0, 0], fingers: [1, 3, 4, 2, 1, 1], barre: { offset: 0, from: 0, to: 5 }, shape: 'barreE', difficulty: 'intermediate', originName: 'E' },
      { rootPc: 9, frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 1, 3, 3, 3, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'A' },
      { rootPc: 4, frets: [-1, -1, 2, 1, 0, 0], fingers: [0, 0, 3, 2, 1, 1], barre: { offset: 0, from: 4, to: 5 }, shape: 'easy', difficulty: 'beginner', originName: 'F (4c)' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 1, 2, 4, 3], shape: 'cagedD', difficulty: 'advanced', originName: 'D' },
      { rootPc: 0, frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 4, 3, 1, 2, 1], barre: { offset: 0, from: 3, to: 5 }, shape: 'cagedC', difficulty: 'advanced', originName: 'C' },
      { rootPc: 4, frets: [-1, -1, 2, 1, 0, -1], fingers: [0, 0, 3, 2, 1, 0], shape: 'triad', difficulty: 'advanced', originName: 'E' }
    ],
    m: [
      { rootPc: 4, frets: [0, 2, 2, 0, 0, 0], fingers: [1, 3, 4, 1, 1, 1], barre: { offset: 0, from: 0, to: 5 }, shape: 'barreE', difficulty: 'intermediate', originName: 'Em' },
      { rootPc: 9, frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 1, 3, 4, 2, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'Am' },
      { rootPc: 4, frets: [-1, -1, 2, 0, 0, 0], fingers: [0, 0, 3, 1, 1, 1], barre: { offset: 0, from: 3, to: 5 }, shape: 'easy', difficulty: 'beginner', originName: 'Fm (4c)' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 1, 3, 4, 2], shape: 'cagedD', difficulty: 'advanced', originName: 'Dm' },
      { rootPc: 4, frets: [-1, -1, 2, 0, 0, -1], fingers: [0, 0, 3, 1, 1, 0], barre: { offset: 0, from: 3, to: 4 }, shape: 'triad', difficulty: 'advanced', originName: 'Em' }
    ],
    '5': [
      { rootPc: 4, frets: [0, 2, 2, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0], shape: 'power', difficulty: 'beginner', originName: 'E5' },
      { rootPc: 9, frets: [-1, 0, 2, 2, -1, -1], fingers: [0, 1, 3, 4, 0, 0], shape: 'power', difficulty: 'beginner', originName: 'A5' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 3, -1], fingers: [0, 0, 1, 3, 4, 0], shape: 'power', difficulty: 'intermediate', originName: 'D5' }
    ],
    '7': [
      { rootPc: 4, frets: [0, 2, 0, 1, 0, 0], fingers: [1, 3, 1, 2, 1, 1], barre: { offset: 0, from: 0, to: 5 }, shape: 'barreE', difficulty: 'intermediate', originName: 'E7' },
      { rootPc: 9, frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 1, 3, 1, 4, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'A7' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 1, 3, 2, 4], shape: 'cagedD', difficulty: 'beginner', originName: 'D7' },
      { rootPc: 0, frets: [-1, 3, 2, 3, 1, -1], fingers: [0, 3, 2, 4, 1, 0], shape: 'cagedC', difficulty: 'intermediate', originName: 'C7' },
      { rootPc: 4, frets: [0, -1, 0, 1, -1, -1], fingers: [1, 0, 2, 3, 0, 0], shape: 'jazz', difficulty: 'advanced', originName: 'E7' }
    ],
    maj7: [
      { rootPc: 9, frets: [-1, 0, 2, 1, 2, 0], fingers: [0, 1, 3, 2, 4, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'Amaj7' },
      { rootPc: 4, frets: [0, -1, 1, 1, 0, -1], fingers: [1, 0, 3, 4, 2, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Emaj7' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 2, 2], fingers: [0, 0, 1, 2, 3, 4], shape: 'easy', difficulty: 'beginner', originName: 'Dmaj7' },
      { rootPc: 0, frets: [-1, 3, 2, 0, 0, -1], fingers: [0, 4, 3, 1, 1, 0], barre: { offset: 0, from: 3, to: 4 }, shape: 'cagedC', difficulty: 'advanced', originName: 'Cmaj7' }
    ],
    m7: [
      { rootPc: 4, frets: [0, 2, 0, 0, 0, 0], fingers: [1, 3, 1, 1, 1, 1], barre: { offset: 0, from: 0, to: 5 }, shape: 'barreE', difficulty: 'intermediate', originName: 'Em7' },
      { rootPc: 9, frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 1, 3, 1, 2, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'Am7' },
      { rootPc: 4, frets: [0, -1, 0, 0, 0, -1], fingers: [1, 0, 2, 3, 4, 0], shape: 'jazz', difficulty: 'beginner', originName: 'Em7' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 1, 3, 2, 2], barre: { offset: 1, from: 4, to: 5 }, shape: 'cagedD', difficulty: 'intermediate', originName: 'Dm7' }
    ],
    '6': [
      { rootPc: 5, frets: [1, -1, 0, 2, 1, -1], fingers: [2, 0, 1, 4, 3, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'G6' },
      { rootPc: 11, frets: [-1, 2, 1, 1, 0, -1], fingers: [0, 4, 2, 3, 1, 0], shape: 'movable', difficulty: 'intermediate', originName: 'C6' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 0, 2], fingers: [0, 0, 1, 3, 1, 4], barre: { offset: 0, from: 2, to: 4 }, shape: 'cagedD', difficulty: 'advanced', originName: 'D6' }
    ],
    m6: [
      { rootPc: 5, frets: [1, -1, 0, 1, 1, -1], fingers: [2, 0, 1, 3, 4, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Gm6' },
      { rootPc: 11, frets: [-1, 2, 0, 1, 3, -1], fingers: [0, 3, 1, 2, 4, 0], shape: 'movable', difficulty: 'intermediate', originName: 'Cm6' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 0, 1], fingers: [0, 0, 1, 4, 1, 2], barre: { offset: 0, from: 2, to: 4 }, shape: 'cagedD', difficulty: 'advanced', originName: 'Dm6' }
    ],
    sus4: [
      { rootPc: 4, frets: [0, 2, 2, 2, 0, 0], fingers: [1, 2, 3, 4, 1, 1], barre: { offset: 0, from: 0, to: 5 }, shape: 'barreE', difficulty: 'intermediate', originName: 'Esus4' },
      { rootPc: 9, frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 1, 2, 3, 4, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'Asus4' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 1, 2, 3, 4], shape: 'easy', difficulty: 'beginner', originName: 'Dsus4' }
    ],
    sus2: [
      { rootPc: 9, frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 1, 3, 4, 1, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'Asus2' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 1, 3, 4, 1], barre: { offset: 0, from: 2, to: 5 }, shape: 'cagedD', difficulty: 'intermediate', originName: 'Dsus2' },
      { rootPc: 4, frets: [0, 2, 4, -1, -1, -1], fingers: [1, 2, 4, 0, 0, 0], shape: 'movable', difficulty: 'advanced', originName: 'Esus2' }
    ],
    add9: [
      { rootPc: 4, frets: [-1, -1, 2, 1, 0, 2], fingers: [0, 0, 3, 2, 1, 4], shape: 'easy', difficulty: 'beginner', originName: 'Fadd9' },
      { rootPc: 0, frets: [-1, 3, 2, 0, 3, -1], fingers: [0, 3, 2, 1, 4, 0], shape: 'cagedC', difficulty: 'intermediate', originName: 'Cadd9' },
      { rootPc: 9, frets: [-1, 0, 2, 4, 2, -1], fingers: [0, 1, 2, 4, 3, 0], shape: 'movable', difficulty: 'advanced', originName: 'Aadd9' }
    ],
    '7sus4': [
      { rootPc: 4, frets: [0, 2, 0, 2, 0, 0], fingers: [1, 3, 1, 4, 1, 1], barre: { offset: 0, from: 0, to: 5 }, shape: 'barreE', difficulty: 'intermediate', originName: 'E7sus4' },
      { rootPc: 9, frets: [-1, 0, 2, 0, 3, 0], fingers: [0, 1, 2, 1, 4, 1], barre: { offset: 0, from: 1, to: 5 }, shape: 'barreA', difficulty: 'intermediate', originName: 'A7sus4' },
      { rootPc: 2, frets: [-1, -1, 0, 2, 1, 3], fingers: [0, 0, 1, 3, 2, 4], shape: 'cagedD', difficulty: 'beginner', originName: 'D7sus4' }
    ],
    dim: [
      { rootPc: 9, frets: [-1, 0, 1, 2, 1, -1], fingers: [0, 1, 2, 4, 3, 0], shape: 'movable', difficulty: 'intermediate', originName: 'Adim' },
      { rootPc: 2, frets: [-1, -1, 0, 1, 3, 1], fingers: [0, 0, 1, 2, 4, 2], barre: { offset: 1, from: 3, to: 5 }, shape: 'cagedD', difficulty: 'intermediate', originName: 'Ddim' },
      { rootPc: 4, frets: [0, 1, 2, 0, -1, -1], fingers: [1, 2, 4, 1, 0, 0], barre: { offset: 0, from: 0, to: 3 }, shape: 'movable', difficulty: 'advanced', originName: 'Edim' }
    ],
    dim7: [
      { rootPc: 10, frets: [-1, 1, 2, 0, 2, -1], fingers: [0, 2, 3, 1, 4, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Bbdim7' },
      { rootPc: 5, frets: [1, -1, 0, 1, 0, -1], fingers: [2, 0, 1, 3, 1, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Fdim7' },
      { rootPc: 2, frets: [-1, -1, 0, 1, 0, 1], fingers: [0, 0, 1, 3, 2, 4], shape: 'movable', difficulty: 'intermediate', originName: 'Ddim7' }
    ],
    aug: [
      { rootPc: 11, frets: [-1, 2, 1, 0, 0, -1], fingers: [0, 3, 2, 1, 1, 0], barre: { offset: 0, from: 3, to: 4 }, shape: 'movable', difficulty: 'intermediate', originName: 'Caug' },
      { rootPc: 2, frets: [-1, -1, 0, 3, 3, 2], fingers: [0, 0, 1, 3, 4, 2], shape: 'cagedD', difficulty: 'intermediate', originName: 'Daug' },
      { rootPc: 4, frets: [0, -1, 2, 1, 1, -1], fingers: [1, 0, 4, 2, 3, 0], shape: 'jazz', difficulty: 'advanced', originName: 'Eaug' }
    ],
    m7b5: [
      { rootPc: 9, frets: [-1, 0, 1, 0, 1, -1], fingers: [0, 1, 3, 2, 4, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Bm7b5' },
      { rootPc: 5, frets: [1, -1, 1, 1, 0, -1], fingers: [2, 0, 3, 4, 1, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Gm7b5' },
      { rootPc: 2, frets: [-1, -1, 0, 1, 1, 1], fingers: [0, 0, 1, 2, 3, 4], shape: 'easy', difficulty: 'intermediate', originName: 'Dm7b5' }
    ],
    '9': [
      { rootPc: 10, frets: [-1, 1, 0, 1, 1, 1], fingers: [0, 2, 1, 3, 3, 3], barre: { offset: 1, from: 3, to: 5 }, shape: 'jazz', difficulty: 'intermediate', originName: 'C9' },
      { rootPc: 3, frets: [-1, -1, 1, 0, 2, 1], fingers: [0, 0, 2, 1, 4, 3], shape: 'movable', difficulty: 'intermediate', originName: 'F9' }
    ],
    maj9: [
      { rootPc: 10, frets: [-1, 1, 0, 2, 1, -1], fingers: [0, 2, 1, 4, 3, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Cmaj9' },
      { rootPc: 3, frets: [-1, -1, 1, 0, 3, 1], fingers: [0, 0, 2, 1, 4, 3], shape: 'movable', difficulty: 'advanced', originName: 'Ebmaj9' }
    ],
    m9: [
      { rootPc: 11, frets: [-1, 2, 0, 2, 2, -1], fingers: [0, 2, 1, 3, 4, 0], shape: 'jazz', difficulty: 'intermediate', originName: 'Cm9' },
      { rootPc: 4, frets: [-1, -1, 2, 0, 3, 2], fingers: [0, 0, 2, 1, 4, 3], shape: 'movable', difficulty: 'advanced', originName: 'Em9' }
    ]
  };

  // Validate that a frets array genuinely sounds the expected chord formula
  function validateVoicing(frets, rootPc, qualityId) {
    const q = T.QUALITY_MAP[qualityId];
    if (!q || !Array.isArray(frets) || frets.length !== 6) return { valid: false, reason: 'bad-input' };

    const allowed = new Set(q.intervals);
    const present = new Set();
    let fretted = [];

    for (let s = 0; s < 6; s++) {
      const f = frets[s];
      if (f < 0) continue;
      if (f > 18) return { valid: false, reason: 'fret-too-high' };
      if (f > 0) fretted.push(f);
      const pc = (T.TUNING_PC[s] + f) % 12;
      const iv = T.normalizePc(pc - rootPc);
      if (!allowed.has(iv)) {
        return { valid: false, reason: `outside-tone:${iv}` };
      }
      present.add(iv);
    }

    for (const req of q.required) {
      if (!present.has(req)) {
        return { valid: false, reason: `missing-req:${req}` };
      }
    }

    if (fretted.length > 0) {
      const span = Math.max(...fretted) - Math.min(...fretted);
      if (span > 4) return { valid: false, reason: `span-too-wide:${span}` };
    }

    return { valid: true };
  }

  function computeFretWindow(frets) {
    const pos = frets.filter((f) => f > 0);
    if (pos.length === 0) return { minFret: 0, maxFret: 0, startFret: 1, span: 0 };
    const minFret = Math.min(...pos);
    const maxFret = Math.max(...pos);
    const startFret = maxFret <= 4 ? 1 : minFret;
    return { minFret, maxFret, startFret, span: maxFret - minFret };
  }

  const cache = new Map();

  // Generate all valid voicings for a given rootPc (0..11) and qualityId
  function getVoicings(rootPc, qualityId) {
    const r = T.normalizePc(rootPc);
    const key = `${r}:${qualityId}`;
    if (cache.has(key)) return cache.get(key);

    const results = [];
    const seen = new Set();

    function addVoicing(v) {
      const sig = v.frets.join(',');
      if (seen.has(sig)) return;
      const check = validateVoicing(v.frets, r, qualityId);
      if (!check.valid) return;
      seen.add(sig);
      const win = computeFretWindow(v.frets);
      results.push({
        id: `${key}@${sig}`,
        rootPc: r,
        qualityId,
        frets: v.frets.slice(),
        fingers: v.fingers.slice(),
        barre: v.barre ? Object.assign({}, v.barre) : null,
        shape: v.shape,
        difficulty: v.difficulty,
        originName: v.originName || null,
        shiftFrets: v.shiftFrets || 0,
        baseRef: v.baseRef || null,
        curated: !!v.curated,
        minFret: win.minFret,
        maxFret: win.maxFret,
        startFret: win.startFret,
        span: win.span
      });
    }

    // 1. Add curated open & beginner shapes first
    const curated = CURATED_VOICINGS[key] || [];
    for (const c of curated) {
      addVoicing(Object.assign({ curated: true }, c));
    }

    // 2. Transpose movable templates
    const templates = MOVABLE_TEMPLATES[qualityId] || [];
    for (const tpl of templates) {
      const baseDelta = T.normalizePc(r - tpl.rootPc);
      const deltas = [];
      // If delta === 0 and template has no fret 0 (not possible here since normalized), skip if open already covers it;
      // otherwise allow delta === 0 when it uses no barre or becomes an open voicing, and delta + 12 if playable <= 14.
      if (baseDelta === 0) {
        // Check if fret 0 produces open strings cleanly (remove barre if barre.offset === 0)
        deltas.push(0);
        deltas.push(12);
      } else {
        deltas.push(baseDelta);
        if (baseDelta <= 3) deltas.push(baseDelta + 12);
      }

      for (const delta of deltas) {
        const shiftedFrets = tpl.frets.map((f) => (f < 0 ? -1 : f + delta));
        const maxF = Math.max(...shiftedFrets);
        if (maxF > 15) continue;

        let shiftedFingers = tpl.fingers.slice();
        let barre = null;
        if (tpl.barre) {
          const bFret = tpl.barre.offset + delta;
          if (bFret > 0) {
            barre = { fret: bFret, from: tpl.barre.from, to: tpl.barre.to };
          }
        }
        if (delta === 0) {
          // Open strings don't use finger 1
          shiftedFingers = shiftedFrets.map((f, i) => (f <= 0 ? 0 : tpl.fingers[i]));
        }

        // High neck positions (> fret 9) are bumped to advanced
        let diff = tpl.difficulty;
        if (delta >= 10) diff = 'advanced';
        else if (delta === 0 && !barre) diff = 'beginner';

        addVoicing({
          frets: shiftedFrets,
          fingers: shiftedFingers,
          barre,
          shape: delta === 0 && !barre ? 'open' : tpl.shape,
          difficulty: diff,
          originName: delta > 0 ? tpl.originName : null,
          shiftFrets: delta
        });
      }
    }

    // Sort: Open -> Easy -> Lower-fret Barre/Movable -> Higher-fret CAGED/Triad/Jazz
    const shapeRank = {
      open: 0,
      easy: 1,
      power: 2,
      barreE: 3,
      barreA: 4,
      jazz: 5,
      cagedD: 6,
      cagedC: 7,
      movable: 8,
      triad: 9
    };
    const diffRank = { beginner: 0, intermediate: 1, advanced: 2 };

    results.sort((a, b) => {
      const dr = (diffRank[a.difficulty] || 0) - (diffRank[b.difficulty] || 0);
      if (dr !== 0) return dr;
      // `??` and not `||`: open shapes rank 0 and must stay first
      const sr = (shapeRank[a.shape] ?? 5) - (shapeRank[b.shape] ?? 5);
      if (sr !== 0) return sr;
      // Hand-picked shapes come before generated ones, in the order they are written
      if (a.curated !== b.curated) return a.curated ? -1 : 1;
      return a.curated ? 0 : a.minFret - b.minFret;
    });

    cache.set(key, results);
    return results;
  }

  function getVoicingsForLevel(rootPc, qualityId, level, includeAll) {
    const all = getVoicings(rootPc, qualityId);
    if (includeAll || level === 'advanced') return all;
    const filtered = all.filter((v) => T.isLevelAllowed(v.difficulty, level));
    // Always guarantee at least 2 voicings if available so user is never stuck
    if (filtered.length === 0) return all.slice(0, 2);
    return filtered;
  }

  function getBestVoicing(rootPc, qualityId, level) {
    const list = getVoicingsForLevel(rootPc, qualityId, level || 'beginner', false);
    return list[0] || getVoicings(rootPc, qualityId)[0] || null;
  }

  // Short name of a shape, one character per string: x02010
  function fretsCode(frets) {
    return frets.map((f) => (f < 0 ? 'x' : f.toString(36))).join('');
  }

  // Pick a voicing closest in fret position to a target anchor fret (for smooth progressions)
  function getClosestVoicing(rootPc, qualityId, level, targetFret) {
    const list = getVoicingsForLevel(rootPc, qualityId, level || 'beginner', false);
    if (list.length <= 1) return list[0] || null;
    if (targetFret <= 2) return list[0];
    let best = list[0];
    let bestDist = Math.abs(list[0].minFret - targetFret);
    for (const v of list) {
      const d = Math.abs(v.minFret - targetFret);
      if (d < bestDist) {
        best = v;
        bestDist = d;
      }
    }
    return best;
  }

  // Compare a voicing with its natural parent chord (e.g. Am7 vs Am, Dm vs D, Cmaj7 vs C)
  // Returns structured visual diff for "What changes from..." memory card & fretboard overlay!
  function compareWithParent(voicing) {
    const q = T.QUALITY_MAP[voicing.qualityId];
    if (!q || !q.parent) return null;

    const parentVoicings = getVoicings(voicing.rootPc, q.parent);
    if (!parentVoicings.length) return null;

    // Pick parent voicing with smallest hamming / fret distance to current voicing
    let bestParent = null;
    let bestCost = Infinity;

    for (const pv of parentVoicings) {
      let cost = 0;
      for (let s = 0; s < 6; s++) {
        if (pv.frets[s] !== voicing.frets[s]) {
          cost += pv.frets[s] >= 0 && voicing.frets[s] >= 0 ? Math.min(3, Math.abs(pv.frets[s] - voicing.frets[s])) : 2.5;
        }
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestParent = pv;
      }
    }

    if (!bestParent) return null;

    const deltas = [];
    for (let s = 0; s < 6; s++) {
      const from = bestParent.frets[s];
      const to = voicing.frets[s];
      if (from === to) continue;
      const guitarStringNum = 6 - s; // 6 = low E, 1 = high e
      if (from <= 0 && to > 0) {
        deltas.push({ type: 'added', stringIndex: s, stringNum: guitarStringNum, from, to });
      } else if (from > 0 && to <= 0) {
        deltas.push({ type: 'removed', stringIndex: s, stringNum: guitarStringNum, from, to });
      } else if (from > 0 && to > 0) {
        deltas.push({ type: 'shifted', stringIndex: s, stringNum: guitarStringNum, from, to });
      }
    }

    return {
      parentName: T.formatChordName(voicing.rootPc, q.parent),
      parentQuality: q.parent,
      parentVoicing: bestParent,
      deltas,
      isClose: deltas.length > 0 && deltas.length <= 3
    };
  }

  // Analyze transition between two consecutive voicings (pivot fingers, guide fingers, sliding shape)
  function analyzeTransition(voicingA, voicingB) {
    if (!voicingA || !voicingB) return { type: 'none', pivots: [], guides: [] };

    const pivots = [];
    const guides = [];

    // Check if exact same shape slid along the neck
    const nonMutedA = voicingA.frets.map((f, i) => (f > 0 ? { i, f } : null)).filter(Boolean);
    const nonMutedB = voicingB.frets.map((f, i) => (f > 0 ? { i, f } : null)).filter(Boolean);
    if (
      nonMutedA.length >= 2 &&
      nonMutedA.length === nonMutedB.length &&
      voicingA.frets.every((f, i) => (f < 0) === (voicingB.frets[i] < 0))
    ) {
      const diffs = nonMutedA.map((a, idx) => nonMutedB[idx].f - a.f);
      if (diffs.every((d) => d === diffs[0]) && diffs[0] !== 0) {
        return {
          type: 'slideShape',
          delta: diffs[0],
          pivots: [],
          guides: []
        };
      }
    }

    for (let s = 0; s < 6; s++) {
      const fA = voicingA.frets[s];
      const fB = voicingB.frets[s];
      if (fA > 0 && fB > 0) {
        // A pivot is the SAME finger staying put, not just the same fret on the same string
        if (fA === fB && voicingA.fingers[s] === voicingB.fingers[s]) {
          pivots.push({ stringIndex: s, stringNum: 6 - s, fret: fA, fingerA: voicingA.fingers[s], fingerB: voicingB.fingers[s] });
        } else if (fA !== fB && voicingA.fingers[s] > 0 && voicingA.fingers[s] === voicingB.fingers[s]) {
          guides.push({ stringIndex: s, stringNum: 6 - s, from: fA, to: fB, finger: voicingA.fingers[s] });
        }
      }
    }

    if (pivots.length > 0) return { type: 'pivot', pivots, guides };
    if (guides.length > 0) return { type: 'guide', pivots, guides };
    return { type: 'none', pivots, guides };
  }

  FA.voicings = {
    CURATED_VOICINGS,
    MOVABLE_TEMPLATES,
    validateVoicing,
    getVoicings,
    getVoicingsForLevel,
    getBestVoicing,
    getClosestVoicing,
    fretsCode,
    compareWithParent,
    analyzeTransition
  };
})(typeof window !== 'undefined' ? window : globalThis);
