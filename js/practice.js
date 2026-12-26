/* FretAtlas — Practice logic: spaced repetition, recognition quizzes, one-minute changes (pure, testable in Node) */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;

  // --- Spaced repetition: days before a chord comes back, by level ---
  const REVIEW_DAYS = [0, 1, 3, 7, 16, 35, 90];
  const MAX_LEVEL = REVIEW_DAYS.length - 1;
  const MASTERED_LEVEL = 3;

  // rating: 0 forgotten, 1 shaky, 2 good. A chord known at first sight skips the first step.
  function nextLevel(entry, rating) {
    if (rating === 0) return 0;
    if (!entry) return rating;
    return rating === 1 ? Math.max(1, entry.level) : Math.min(MAX_LEVEL, entry.level + 1);
  }

  // Reviews are due from midnight, not 24 hours later: practising a bit earlier than yesterday must work
  function rate(entry, rating, now) {
    const level = nextLevel(entry, rating);
    if (level === 0) return { level, nextDue: now };
    const due = new Date(now);
    due.setHours(0, 0, 0, 0);
    due.setDate(due.getDate() + REVIEW_DAYS[level]);
    return { level, nextDue: due.getTime() };
  }

  function reviewDays(entry, rating) {
    return REVIEW_DAYS[nextLevel(entry, rating)];
  }

  function deckStats(keys, mastery, now) {
    const seen = keys.filter((k) => mastery[k]);
    const waiting = seen.filter((k) => mastery[k].nextDue > now).map((k) => mastery[k].nextDue);
    return {
      total: keys.length,
      due: seen.length - waiting.length,
      fresh: keys.length - seen.length,
      mastered: seen.filter((k) => mastery[k].level >= MASTERED_LEVEL).length,
      nextDue: waiting.length ? Math.min(...waiting) : null
    };
  }

  function pickRandom(list, random) {
    return list[Math.floor((random || Math.random)() * list.length)];
  }

  // Next chord: reviews first, then new chords. null when the day's work is done, unless free is set
  function pickCard(keys, mastery, options) {
    const { now, exclude, free, random } = options;
    const others = keys.filter((k) => k !== exclude);
    const pool = others.length ? others : keys;
    const due = pool.filter((k) => mastery[k] && mastery[k].nextDue <= now);
    const fresh = pool.filter((k) => !mastery[k]);
    if (due.length) return pickRandom(due, random);
    if (fresh.length) return pickRandom(fresh, random);
    if (keys.includes(exclude) && mastery[exclude] && mastery[exclude].nextDue <= now) return exclude;
    return free && pool.length ? pickRandom(pool, random) : null;
  }

  // --- Recognition quizzes ---
  // By ear, the root is given: naming it would take perfect pitch. The question is the colour of the chord.
  const EAR_QUALITIES = {
    beginner: ['maj', 'm', '7'],
    intermediate: ['maj', 'm', '7', 'maj7', 'm7', 'sus4', 'dim'],
    advanced: ['7', 'maj7', 'm7', 'm6', '7sus4', 'dim7', 'm7b5', 'aug', '9', 'maj9', 'm9']
  };

  function shuffle(list, random) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor((random || Math.random)() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function sameNotes(a, b) {
    const pcs = (c) => T.QUALITY_MAP[c.qualityId].intervals.map((iv) => (c.rootPc + iv) % 12).sort((x, y) => x - y).join();
    return pcs(a) === pcs(b);
  }

  function earQuestion(level, options) {
    const random = (options && options.random) || Math.random;
    const last = options && options.last;
    const pool = EAR_QUALITIES[level] || EAR_QUALITIES.beginner;
    const sameAsLast = (c) => last && c.rootPc === last.rootPc && c.qualityId === last.qualityId;
    let answer;
    do {
      answer = { rootPc: Math.floor(random() * 12), qualityId: pickRandom(pool, random) };
    } while (sameAsLast(answer));
    const wrong = shuffle(pool.filter((q) => q !== answer.qualityId), random).slice(0, 3);
    // Always in the same order, so that the ear does the work and not the eye
    const choices = pool.filter((q) => q === answer.qualityId || wrong.includes(q)).map((q) => ({ rootPc: answer.rootPc, qualityId: q }));
    return { answer, choices };
  }

  // chords: the deck. Wrong answers come from the same root or the same type, never from another name of the same notes
  function diagramQuestion(chords, options) {
    const random = (options && options.random) || Math.random;
    const last = options && options.last;
    const same = (a, b) => a.rootPc === b.rootPc && a.qualityId === b.qualityId;
    const pool = chords.filter((c) => !last || !same(c, last));
    const answer = pickRandom(pool.length ? pool : chords, random);
    if (!answer) return null;
    const sameRoot = Array.from(new Set(chords.map((c) => c.qualityId).concat('maj', 'm', '7', 'm7')))
      .map((qualityId) => ({ rootPc: answer.rootPc, qualityId }));
    const sameType = [2, 5, 7, 9].map((d) => ({ rootPc: (answer.rootPc + d) % 12, qualityId: answer.qualityId }));
    const wrong = [];
    const usable = (c) => !sameNotes(c, answer) && !wrong.some((w) => same(w, c));
    shuffle(sameRoot, random).filter(usable).slice(0, 2).forEach((c) => wrong.push(c));
    shuffle(sameType, random).filter(usable).slice(0, 3 - wrong.length).forEach((c) => wrong.push(c));
    return { answer, choices: shuffle([answer, ...wrong], random) };
  }

  // --- One-minute changes ---
  const MINUTE_MAX = 200;
  const SUGGESTED_PAIRS = {
    beginner: ['4:m|9:m', '2:maj|9:maj', '0:maj|9:m', '0:maj|7:maj', '2:maj|7:maj'],
    intermediate: ['0:maj|5:maj', '5:maj|7:maj', '11:m|4:maj', '2:m7|7:7', '5:maj|9:m'],
    advanced: ['2:m9|7:9', '11:m7b5|4:7', '0:maj9|9:m9', '10:maj|5:maj', '0:m7|5:9']
  };

  // The same two chords share one record, whichever is A
  function pairKey(a, b) {
    return [a, b].sort().join('|');
  }

  function addMinuteRun(record, count, now) {
    const n = Math.max(0, Math.min(MINUTE_MAX, Math.round(Number(count)) || 0));
    const runs = ((record && record.runs) || []).concat({ n, at: now }).slice(-10);
    return { best: Math.max(n, (record && record.best) || 0), runs };
  }

  FA.practice = {
    REVIEW_DAYS,
    MAX_LEVEL,
    MASTERED_LEVEL,
    MINUTE_MAX,
    EAR_QUALITIES,
    SUGGESTED_PAIRS,
    rate,
    reviewDays,
    deckStats,
    pickCard,
    earQuestion,
    diagramQuestion,
    pairKey,
    addMinuteRun
  };
})(typeof window !== 'undefined' ? window : globalThis);
