# Contributing

Issues and pull requests are welcome, in English or French. A wrong fingering or a clumsy translation counts as a bug,
even for a single chord or a single word.

## Run and test

Open `index.html` in a browser: there is no build and no package to install. Before you send a change, with
[Node.js](https://nodejs.org) 18 or later:

```
node tests/verify.mjs
```

This checks the notes of every position, every progression in every key, the tuning of the synthesiser, the timing of
the metronome, the shared links, the offline copy, the printed sheets, and every screen in the four languages. GitHub
runs it again on each push and pull request.

The offline copy only works over HTTP, and it is off on `localhost`, so that a reload always shows the file you are
editing. To try it, serve the folder (`npx serve .`) and add `?offline` to the address.

## Where things are

| File | |
|---|---|
| `js/theory.js` | notes, intervals, keys, capo, chord names, reverse finder |
| `js/voicings.js` | positions: the hand-written ones, the generated ones, and how two of them compare |
| `js/progressions.js` | the progressions and the rhythms |
| `js/practice.js` | spaced repetition, quizzes, one-minute changes |
| `js/links.js` | shared links and screen addresses |
| `js/audio.js` | the guitar (Karplus-Strong synthesis) and the timing of loops |
| `js/renderers.js` | the neck, the chord boxes and the icons, as SVG |
| `js/i18n.js` | every text, in four languages |
| `js/app.js` | state, screens, actions, printing |
| `sw.js` | the offline copy and the detection of a new version |

## Common changes

- **A text or a translation**: `js/i18n.js`. A key must exist in all four languages, and a test checks it. The Spanish
  and German texts were written with the help of AI and have not been reviewed by native speakers yet, so corrections
  are very welcome.
- **A position**: `CURATED_VOICINGS` in `js/voicings.js`, strings from low E to high E, `-1` for a muted one. A test
  refuses a position whose notes do not belong to the chord.
- **A progression**: `PROGRESSIONS` in `js/progressions.js`. `semi` is the distance from the key note in semitones,
  and `beats` the length when it is not one bar of four.
- **A new script**: add it to `index.html`, and to the list at the top of `tests/verify.mjs`. The offline copy reads
  its own list from `index.html`.

The app uses no library and calls no other site, and should stay that way.

## Host your own copy

The site is the repository itself. On GitHub: *Settings > Pages > Deploy from a branch*, then `main` and `/ (root)`.
Any other static host works too, in a subfolder or not.

Devices that already have the app open their local copy first, then compare it with the site and offer to reload when
something has changed. There is no version number to update for that. GitHub lets browsers keep a file for ten
minutes, so a new version can take that long to show up.

## Release

1. Add a section to `CHANGELOG.md`, and run the tests.
2. Push to `main`: GitHub Pages publishes it within a minute or so.
3. Tag that commit `v` + the version, `v1.2.0` for example, and push the tag.
