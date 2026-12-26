# Changelog

## 1.1.0 (2026-12-26)

### Added

- **Links** to a chord and its position, or to a whole progression: key, capo, tempo, rhythm, lengths, chosen positions
  and title. Opening one loses nothing: if your current progression was not saved, it goes to your notebook.
- **Offline**: after the first visit, the app opens without a connection. A new version is announced, with a button to
  reload.
- **Printing** (button or `Ctrl + P`): a progression with its chart and diagrams, a chord with its positions, or the
  whole notebook.
- **One-minute changes**: 60 seconds to switch between two chords, a record and the last ten runs for each pair, and
  suggested pairs for each level.
- **Flashcards**: a "Due" deck, an end to the day once everything is done, and two new exercises, reading a diagram and
  recognising a chord by ear.
- **Metronome**: count-in, and speed-up by 2 or 5 BPM every four rounds, up to 140.
- **Your own progressions**: any chord with its degree, reordering, a length for each chord (from one beat to four bars,
  waltz included), a title edited in place, starting from a progression of the library, and 16 chords instead of 8.
- Two real 12-bar blues, major and minor: 30 progressions in all.
- The search understands solfège and plain words: `Do`, `Sol7`, `Si bémol`, `La mineur 7`. When a chord is not in the
  atlas (`C13`), it says so and offers the closest one.
- **Undo** after deleting, clearing, replacing or importing. Importing a notebook asks first.
- On phones and tablets, a bar keeps **Play** and the chords of the progression at hand.
- The phone screen stays on while a loop plays, when the browser allows it.

### Changed

- On phones, the chord and **Strum** come before the settings.
- The browser's **Back** button returns to the previous screen, and reloading keeps the current tab.
- Fonts come with the app: it no longer calls Google Fonts.
- Real PNG icons for installing on iPhone and Android.
- Text is easier to read in both themes (contrast of at least 4.5).
- Flashcards come back after 1, 3, 7, 16, 35, then 90 days, instead of 3 days at most.
- Your own progression follows the key when you change it.
- Saved progressions keep their tempo, rhythm and positions, and the current one survives a reload.
- In stand mode, the page follows the chord being played.

### Fixed

- Open chords (`C`, `G`, `A`, `Am`, `Fmaj7`…) come first again, everywhere.
- The explorer fits on phones and tablets, and the header on laptops.
- Notes have their real name: `Bb` in `C7`, not `A#`.
- A pivot finger is only announced when the same finger stays in place.
- `CM7` finds `Cmaj7`, not `Cm7`.
- The metronome and the loops no longer drift, **Stop** is immediate, and changing the tempo no longer restarts the
  loop.
- In a loop, a chord stops when the next one starts.
- `Space` and `Enter` press the button reached with the keyboard, and the focus is kept after an action.
- Importing a damaged notebook no longer blocks the app.
- "No barre", which was wrong for shapes with a small barre, is now "Easy shape".

## 1.0.0 (2026-12-26)

First version: 228 chords and 924 positions on an interactive neck, the chords of every key, 28 progressions with a loop
player and a capo adviser, the reverse finder, flashcards, chord switches with a metronome, a notebook to export and
import, a synthesised guitar with three voices, three levels, four languages, two themes and left-handed mode.
