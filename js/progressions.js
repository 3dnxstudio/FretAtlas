/* FretAtlas — Chord Progressions & Strumming Patterns Library
 * Each step specifies semitone offset from Key Root + quality + Roman numeral + role,
 * and its length in beats when it is not one bar of 4.
 * Transposes cleanly to all 12 keys and supports Capo shape shifting.
 */
(function (global) {
  'use strict';

  const FA = (global.FretAtlas = global.FretAtlas || {});
  const T = FA.theory;

  const PROGRESSIONS = [
    // === POP / ROCK ===
    {
      id: 'pop-axis',
      style: 'pop',
      mode: 'major',
      level: 'beginner',
      bpm: 108,
      pattern: 'pop',
      names: { fr: 'Les 4 accords magiques', en: 'The 4 Magic Chords', es: 'Los 4 acordes mágicos', de: 'Die 4 Magischen Akkorde' },
      vibe: {
        fr: 'Héroïque, universel, fonctionne sur des centaines de tubes Pop & Rock.',
        en: 'Anthemic and universal — powers hundreds of iconic Pop & Rock songs.',
        es: 'Universal y pegadizo, la base de cientos de éxitos Pop y Rock.',
        de: 'Hymnisch und universell – die Basis zahlloser Pop- & Rock-Hits.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 7, quality: 'maj', roman: 'V', role: 'dominant' },
        { semi: 9, quality: 'm', roman: 'vi', role: 'submediant' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' }
      ]
    },
    {
      id: 'pop-fifties',
      style: 'pop',
      mode: 'major',
      level: 'beginner',
      bpm: 98,
      pattern: 'folk',
      names: { fr: 'Ballade rétro (50s)', en: '50s Classic Ballad', es: 'Balada retro (años 50)', de: '50er-Jahre Ballade' },
      vibe: {
        fr: 'Nostalgique, doux et immédiatement chantable.',
        en: 'Nostalgic, sweet, and effortlessly singable.',
        es: 'Nostálgica, dulce e inmediatamente cantable.',
        de: 'Nostalgisch, warm und sofort mitsingbar.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 9, quality: 'm', roman: 'vi', role: 'submediant' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' },
        { semi: 7, quality: 'maj', roman: 'V', role: 'dominant' }
      ]
    },
    {
      id: 'rock-classic',
      style: 'pop',
      mode: 'major',
      level: 'beginner',
      bpm: 118,
      pattern: 'pop',
      names: { fr: 'Rock classique (3 accords)', en: 'Classic 3-Chord Rock', es: 'Rock clásico (3 acordes)', de: 'Klassischer 3-Akkord-Rock' },
      vibe: {
        fr: 'Direct, énergique, idéal pour prendre confiance sur les changements.',
        en: 'Direct and energetic — great for building confident rhythm.',
        es: 'Directo y enérgico, ideal para ganar soltura.',
        de: 'Direkt und kraftvoll – ideal für sichere Akkordwechsel.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' },
        { semi: 7, quality: 'maj', roman: 'V', role: 'dominant' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' }
      ]
    },
    {
      id: 'rock-mixolydian',
      style: 'pop',
      mode: 'major',
      level: 'intermediate',
      bpm: 116,
      pattern: 'pop',
      names: { fr: 'Rock britannique (bVII)', en: 'British Rock Anthem (bVII)', es: 'Rock británico (bVII)', de: 'Brit-Rock Hymne (bVII)' },
      vibe: {
        fr: 'L’accord emprunté bVII donne une couleur rock rebelle et solaire.',
        en: 'The borrowed bVII chord adds a bold, swaggering classic-rock lift.',
        es: 'El acorde prestado bVII aporta un toque rock rebelde y brillante.',
        de: 'Der geliehene bVII-Akkord bringt typischen Classic-Rock-Drive.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 10, quality: 'maj', roman: 'bVII', role: 'borrowed' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' },
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' }
      ]
    },
    {
      id: 'pop-minor-anthem',
      style: 'pop',
      mode: 'minor',
      level: 'beginner',
      bpm: 112,
      pattern: 'pop',
      names: { fr: 'Pop / Rock mineur moderne', en: 'Modern Minor Pop / Rock', es: 'Pop / Rock menor moderno', de: 'Moderner Moll-Pop / Rock' },
      vibe: {
        fr: 'Énergique et intense : le cousin mineur des 4 accords magiques.',
        en: 'Driving and dramatic — the minor-key twin of the 4 magic chords.',
        es: 'Intenso y pegadizo: el gemelo menor de los 4 acordes mágicos.',
        de: 'Treibend und modern – der Moll-Zwilling der 4 magischen Akkorde.'
      },
      steps: [
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' },
        { semi: 5, quality: 'm', roman: 'iv', role: 'subdominant' },
        { semi: 8, quality: 'maj', roman: 'VI', role: 'submediant' },
        { semi: 10, quality: 'maj', roman: 'VII', role: 'leading' }
      ]
    },

    // === FOLK / ACOUSTIC ===
    {
      id: 'folk-campfire',
      style: 'folk',
      mode: 'major',
      level: 'beginner',
      bpm: 96,
      pattern: 'folk',
      names: { fr: 'Feu de camp acoustique', en: 'Campfire Acoustic', es: 'Acústica de fogata', de: 'Lagerfeuer-Akustik' },
      vibe: {
        fr: 'Chaleureux et lumineux, parfait au médiator ou aux doigts.',
        en: 'Warm and bright — sounds rich strummed or fingerpicked.',
        es: 'Cálida y luminosa, ideal con púa o dedos.',
        de: 'Warm und offen – ideal für Plektrum oder Fingerpicking.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' },
        { semi: 9, quality: 'm', roman: 'vi', role: 'submediant' },
        { semi: 7, quality: 'maj', roman: 'V', role: 'dominant' }
      ]
    },
    {
      id: 'folk-shimmer',
      style: 'folk',
      mode: 'major',
      level: 'beginner',
      bpm: 90,
      pattern: 'arpeggio',
      names: { fr: 'Folk cristallin (add9 & sus)', en: 'Shimmering Indie Folk', es: 'Folk cristalino (add9)', de: 'Schimmernder Indie-Folk' },
      vibe: {
        fr: 'Des couleurs add9 et sus4 très faciles qui font sonner la guitare comme un disque.',
        en: 'Effortless add9 & sus4 colors that make an acoustic guitar bloom.',
        es: 'Colores add9 y sus4 que hacen brillar la guitarra acústica.',
        de: 'Luftige add9- & sus4-Farben für modernen Akustik-Sound.'
      },
      steps: [
        { semi: 0, quality: 'add9', roman: 'Iadd9', role: 'tonic' },
        { semi: 9, quality: 'm7', roman: 'vi7', role: 'submediant' },
        { semi: 5, quality: 'maj7', roman: 'IVmaj7', role: 'subdominant' },
        { semi: 7, quality: 'sus4', roman: 'Vsus4', role: 'dominant' }
      ]
    },
    {
      id: 'folk-minor-journey',
      style: 'folk',
      mode: 'minor',
      level: 'beginner',
      bpm: 94,
      pattern: 'folk',
      names: { fr: 'Ballade celtique / Folk mineur', en: 'Celtic / Minor Folk Ballad', es: 'Balada folk menor', de: 'Keltische Moll-Ballade' },
      vibe: {
        fr: 'Conteur, voyageur, naturel sur les accords ouverts mineurs.',
        en: 'Storytelling, wistful feel using natural minor shapes.',
        es: 'Narrativa y evocadora, muy natural en guitarra acústica.',
        de: 'Erzählerisch und sehnsuchtsvoll auf offenen Moll-Akkorden.'
      },
      steps: [
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' },
        { semi: 10, quality: 'maj', roman: 'VII', role: 'leading' },
        { semi: 8, quality: 'maj', roman: 'VI', role: 'submediant' },
        { semi: 10, quality: 'maj', roman: 'VII', role: 'leading' }
      ]
    },

    // === MELANCHOLIC / SAD ===
    {
      id: 'sad-sensitive',
      style: 'sad',
      mode: 'minor',
      level: 'beginner',
      bpm: 82,
      pattern: 'arpeggio',
      names: { fr: 'Mélancolie moderne', en: 'Modern Melancholy', es: 'Melancolía moderna', de: 'Moderne Melancholie' },
      vibe: {
        fr: 'Émouvant, cinématique et très simple à faire sonner en arpège.',
        en: 'Emotional and tender — shines when fingerpicked slowly.',
        es: 'Emotiva y tierna, brilla tocada en arpegio lento.',
        de: 'Emotional und sanft – glänzt bei ruhigem Arpeggio.'
      },
      steps: [
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' },
        { semi: 8, quality: 'maj', roman: 'VI', role: 'submediant' },
        { semi: 3, quality: 'maj', roman: 'III', role: 'mediant' },
        { semi: 10, quality: 'maj', roman: 'VII', role: 'leading' }
      ]
    },
    {
      id: 'sad-borrowed-iv',
      style: 'sad',
      mode: 'major',
      level: 'intermediate',
      bpm: 78,
      pattern: 'arpeggio',
      names: { fr: 'Nostalgie douce-amère (IV → iv)', en: 'Bittersweet Nostalgia (IV → iv)', es: 'Nostalgia agridulce (IV → iv)', de: 'Bittersüße Nostalgie (IV → iv)' },
      vibe: {
        fr: 'Le passage du IV majeur au iv mineur crée instantanément un frisson nostalgique.',
        en: 'Turning the major IV into a minor iv creates instant bittersweet emotion.',
        es: 'Pasar del IV mayor al iv menor crea una emoción nostálgica instantánea.',
        de: 'Der Wechsel von Dur-IV zu Moll-iv erzeugt sofort Gänsehaut.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' },
        { semi: 5, quality: 'm', roman: 'iv', role: 'borrowed' },
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' }
      ]
    },
    {
      id: 'sad-descending',
      style: 'sad',
      mode: 'minor',
      level: 'intermediate',
      bpm: 84,
      pattern: 'arpeggio',
      names: { fr: 'Cadence andalouse', en: 'Andalusian Descent', es: 'Cadencia andaluza', de: 'Andalusische Kadenz' },
      vibe: {
        fr: 'Descente dramatique et passionnée, du flamenco au rock classique.',
        en: 'Passionate descending bassline heard from flamenco to classic rock.',
        es: 'Descenso apasionado y dramático, del flamenco al rock.',
        de: 'Leidenschaftliche Abwärtsbewegung von Flamenco bis Rock.'
      },
      steps: [
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' },
        { semi: 10, quality: 'maj', roman: 'VII', role: 'leading' },
        { semi: 8, quality: 'maj', roman: 'VI', role: 'submediant' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' }
      ]
    },

    // === BLUES ===
    {
      id: 'blues-quick',
      style: 'blues',
      mode: 'major',
      level: 'beginner',
      bpm: 96,
      pattern: 'shuffle',
      names: { fr: 'Blues essentiel (I7 - IV7 - V7)', en: 'Essential Dominant Blues', es: 'Blues esencial (I7 - IV7 - V7)', de: 'Basis-Blues (I7 - IV7 - V7)' },
      vibe: {
        fr: 'Les trois piliers 7èmes du blues, groovy et plein de caractère.',
        en: 'The three dominant 7th pillars of blues — raw, warm, and groovy.',
        es: 'Los tres pilares de séptima del blues, con mucho groove.',
        de: 'Die drei Dominantsept-Säulen des Blues – erdig und groovig.'
      },
      steps: [
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic' },
        { semi: 5, quality: '7', roman: 'IV7', role: 'subdominant' },
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' }
      ]
    },
    {
      id: 'blues-12',
      style: 'blues',
      mode: 'major',
      level: 'beginner',
      bpm: 92,
      pattern: 'shuffle',
      names: { fr: 'Blues de 12 mesures', en: '12-Bar Blues', es: 'Blues de 12 compases', de: '12-Takt-Blues' },
      vibe: {
        fr: 'La grille complète, avec son retour sur le V7 à la dernière mesure : la base de toutes les jams.',
        en: 'The full form, with its V7 turnaround in the last bar — the common ground of every jam.',
        es: 'La rueda completa, con la vuelta al V7 en el último compás: la base de cualquier jam.',
        de: 'Die ganze Form mit dem V7-Turnaround im letzten Takt – die Grundlage jeder Jam.'
      },
      steps: [
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic', beats: 16 },
        { semi: 5, quality: '7', roman: 'IV7', role: 'subdominant', beats: 8 },
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic', beats: 8 },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' },
        { semi: 5, quality: '7', roman: 'IV7', role: 'subdominant' },
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' }
      ]
    },
    {
      id: 'blues-12-minor',
      style: 'blues',
      mode: 'minor',
      level: 'intermediate',
      bpm: 80,
      pattern: 'shuffle',
      names: { fr: 'Blues mineur de 12 mesures', en: '12-Bar Minor Blues', es: 'Blues menor de 12 compases', de: '12-Takt-Moll-Blues' },
      vibe: {
        fr: 'La grille en mineur : le VImaj7 glisse d’un demi-ton vers le V7, le moment le plus tendu.',
        en: 'The minor form: VImaj7 slides down a half step into V7, its tensest moment.',
        es: 'La rueda en menor: el VImaj7 baja un semitono hacia el V7, el momento más tenso.',
        de: 'Die Moll-Form: Der VImaj7 rutscht einen Halbton zum V7, der spannendste Moment.'
      },
      steps: [
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic', beats: 16 },
        { semi: 5, quality: 'm7', roman: 'iv7', role: 'subdominant', beats: 8 },
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic', beats: 8 },
        { semi: 8, quality: 'maj7', roman: 'VImaj7', role: 'submediant' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' },
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic', beats: 8 }
      ]
    },
    {
      id: 'blues-minor',
      style: 'blues',
      mode: 'minor',
      level: 'intermediate',
      bpm: 76,
      pattern: 'shuffle',
      names: { fr: 'Slow Blues mineur', en: 'Slow Minor Blues', es: 'Slow Blues menor', de: 'Slow Minor Blues' },
      vibe: {
        fr: 'Expressif, nocturne et profond avec tension sur le V7.',
        en: 'Expressive, late-night feel pulling strongly back via V7.',
        es: 'Expresivo y nocturno, con tensión intensa en el V7.',
        de: 'Ausdrucksstark und tiefgründig mit starker V7-Spannung.'
      },
      steps: [
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic' },
        { semi: 5, quality: 'm7', roman: 'iv7', role: 'subdominant' },
        { semi: 8, quality: 'maj7', roman: 'VImaj7', role: 'submediant' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' }
      ]
    },
    {
      id: 'blues-jazz9',
      style: 'blues',
      mode: 'major',
      level: 'advanced',
      bpm: 102,
      pattern: 'shuffle',
      names: { fr: 'Blues chic en 9èmes', en: 'Uptown 9th Blues', es: 'Blues elegante con 9ª', de: 'Eleganter 9er-Blues' },
      vibe: {
        fr: 'Les accords de 9ème donnent un son Chicago / Funk Blues irrésistible.',
        en: 'Dominant 9th shapes deliver an instant Chicago / soulful blues sheen.',
        es: 'Los acordes de 9ª dan un sonido Chicago blues irresistible.',
        de: '9er-Voicings sorgen sofort für edlen Chicago-Blues-Glanz.'
      },
      steps: [
        { semi: 0, quality: '9', roman: 'I9', role: 'tonic' },
        { semi: 5, quality: '9', roman: 'IV9', role: 'subdominant' },
        { semi: 2, quality: 'm7', roman: 'ii7', role: 'supertonic' },
        { semi: 7, quality: '9', roman: 'V9', role: 'dominant' }
      ]
    },

    // === LO-FI / NEO-SOUL ===
    {
      id: 'lofi-chill',
      style: 'lofi',
      mode: 'major',
      level: 'beginner',
      bpm: 78,
      pattern: 'arpeggio',
      names: { fr: 'Lo-Fi Chill (maj7 & m7)', en: 'Cozy Lo-Fi Beats', es: 'Lo-Fi relajado (maj7 & m7)', de: 'Gemütlicher Lo-Fi Groove' },
      vibe: {
        fr: 'Doux, rêveur, parfait pour des boucles détendues le soir.',
        en: 'Dreamy, cozy seventh chords built for late-night chill loops.',
        es: 'Soñador y cálido, perfecto para bucles tranquilos.',
        de: 'Verträumte Septakkorde für entspannte Abend-Loops.'
      },
      steps: [
        { semi: 5, quality: 'maj7', roman: 'IVmaj7', role: 'subdominant' },
        { semi: 4, quality: 'm7', roman: 'iii7', role: 'mediant' },
        { semi: 2, quality: 'm7', roman: 'ii7', role: 'supertonic' },
        { semi: 0, quality: 'maj7', roman: 'Imaj7', role: 'tonic' }
      ]
    },
    {
      id: 'lofi-neosoul',
      style: 'lofi',
      mode: 'major',
      level: 'advanced',
      bpm: 82,
      pattern: 'bossa',
      names: { fr: 'Neo-Soul velouté (9èmes)', en: 'Velvet Neo-Soul (9ths)', es: 'Neo-Soul aterciopelado', de: 'Samtiger Neo-Soul (9er)' },
      vibe: {
        fr: 'Couleurs riches maj9 et m9 très utilisées en R&B et Neo-Soul moderne.',
        en: 'Lush maj9 and m9 voicings straight out of modern R&B and Neo-Soul.',
        es: 'Ricos voicings maj9 y m9 del R&B y Neo-Soul moderno.',
        de: 'Edle maj9- und m9-Klänge aus modernem R&B und Neo-Soul.'
      },
      steps: [
        { semi: 2, quality: 'm9', roman: 'ii9', role: 'supertonic' },
        { semi: 7, quality: '9', roman: 'V9', role: 'dominant' },
        { semi: 0, quality: 'maj9', roman: 'Imaj9', role: 'tonic' },
        { semi: 9, quality: 'm9', roman: 'vi9', role: 'submediant' }
      ]
    },
    {
      id: 'lofi-minor-rain',
      style: 'lofi',
      mode: 'minor',
      level: 'beginner',
      bpm: 74,
      pattern: 'arpeggio',
      names: { fr: 'Lo-Fi nocturne (m7 & maj7)', en: 'Rainy Night Lo-Fi (Minor)', es: 'Lo-Fi nocturno menor', de: 'Nächtlicher Moll-Lo-Fi' },
      vibe: {
        fr: 'Ambiance pluie à la fenêtre : des 7èmes très doux en mineur.',
        en: 'Rainy-window vibes built on smooth minor 7th & major 7th colors.',
        es: 'Ambiente de noche lluviosa con suaves acordes de 7ª.',
        de: 'Regenfenster-Stimmung mit weichen Moll- und Dur-Septakkorden.'
      },
      steps: [
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic' },
        { semi: 5, quality: 'm7', roman: 'iv7', role: 'subdominant' },
        { semi: 8, quality: 'maj7', roman: 'VImaj7', role: 'submediant' },
        { semi: 3, quality: 'maj7', roman: 'IIImaj7', role: 'mediant' }
      ]
    },

    // === JAZZ ===
    {
      id: 'jazz-251-maj',
      style: 'jazz',
      mode: 'major',
      level: 'intermediate',
      bpm: 104,
      pattern: 'bossa',
      names: { fr: 'Le célèbre II - V - I majeur', en: 'Classic Major ii - V - I', es: 'El clásico II - V - I mayor', de: 'Klassische Dur ii - V - I' },
      vibe: {
        fr: 'La pierre angulaire du jazz : mouvement fluide et résolution brillante.',
        en: 'The cornerstone cadence of jazz — smooth voice leading and resolution.',
        es: 'La piedra angular del jazz: fluidez y resolución brillante.',
        de: 'Der Eckpfeiler des Jazz – geschmeidige Stimmführung und Auflösung.'
      },
      steps: [
        { semi: 2, quality: 'm7', roman: 'ii7', role: 'supertonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' },
        { semi: 0, quality: 'maj7', roman: 'Imaj7', role: 'tonic' },
        { semi: 9, quality: 'm7', roman: 'vi7', role: 'submediant' }
      ]
    },
    {
      id: 'jazz-251-min',
      style: 'jazz',
      mode: 'minor',
      level: 'advanced',
      bpm: 96,
      pattern: 'bossa',
      names: { fr: 'II - V - I mineur (m7b5)', en: 'Minor iiø - V7 - i', es: 'II - V - I menor (m7b5)', de: 'Moll iiø - V7 - i' },
      vibe: {
        fr: 'Atmosphère club de jazz nocturne, tension poignante du demi-diminué.',
        en: 'Smoky jazz-club tension led by the poignant half-diminished chord.',
        es: 'Atmósfera de club de jazz con la tensión del semidisminuido.',
        de: 'Rauchige Jazzclub-Stimmung dank halbvermindertem Akkord.'
      },
      steps: [
        { semi: 2, quality: 'm7b5', roman: 'iiø7', role: 'supertonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' },
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic' },
        { semi: 0, quality: 'm6', roman: 'i6', role: 'tonic' }
      ]
    },
    {
      id: 'jazz-autumn',
      style: 'jazz',
      mode: 'major',
      level: 'intermediate',
      bpm: 108,
      pattern: 'bossa',
      names: { fr: 'Feuilles d’automne (Cycle de quartes)', en: 'Autumn Cascade (Circle of 4ths)', es: 'Hojas de otoño (Ciclo de cuartas)', de: 'Herbstblätter (Quartenzirkel)' },
      vibe: {
        fr: 'Enchaînement irrésistible inspiré des grands standards jazz.',
        en: 'Irresistible falling-fifths flow inspired by timeless jazz standards.',
        es: 'Flujo irresistible inspirado en grandes estándares de jazz.',
        de: 'Unwiderstehlicher Fluss inspiriert von zeitlosen Jazz-Standards.'
      },
      steps: [
        { semi: 2, quality: 'm7', roman: 'ii7', role: 'supertonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' },
        { semi: 0, quality: 'maj7', roman: 'Imaj7', role: 'tonic' },
        { semi: 5, quality: 'maj7', roman: 'IVmaj7', role: 'subdominant' }
      ]
    },

    // === BOSSA / LATIN ===
    {
      id: 'latin-bossa',
      style: 'latin',
      mode: 'major',
      level: 'intermediate',
      bpm: 112,
      pattern: 'bossa',
      names: { fr: 'Bossa Nova ensoleillée', en: 'Sunny Bossa Nova', es: 'Bossa Nova soleada', de: 'Sonnige Bossa Nova' },
      vibe: {
        fr: 'Élégant, chaloupé, mêle 6èmes et 7èmes tout en douceur.',
        en: 'Breezy Rio elegance blending 6th and 7th chords smoothly.',
        es: 'Elegante y suave, mezclando acordes de 6ª y 7ª.',
        de: 'Leicht und elegant mit 6er- und 7er-Akkorden.'
      },
      steps: [
        { semi: 0, quality: 'maj7', roman: 'Imaj7', role: 'tonic' },
        { semi: 0, quality: '6', roman: 'I6', role: 'tonic' },
        { semi: 2, quality: 'm7', roman: 'ii7', role: 'supertonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' }
      ]
    },
    {
      id: 'latin-bolero',
      style: 'latin',
      mode: 'minor',
      level: 'beginner',
      bpm: 92,
      pattern: 'bossa',
      names: { fr: 'Boléro / Rumba douce', en: 'Soft Latin Bolero', es: 'Bolero / Rumba suave', de: 'Sanfter Latin-Bolero' },
      vibe: {
        fr: 'Romantique, expressif, facile à jouer en accords ouverts.',
        en: 'Romantic and warm with classic minor-to-dominant sway.',
        es: 'Romántico y cálido, fácil de tocar con acordes abiertos.',
        de: 'Romantisch und ausdrucksstark mit klassischem Schwung.'
      },
      steps: [
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' },
        { semi: 5, quality: 'm', roman: 'iv', role: 'subdominant' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' },
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' }
      ]
    },

    // === EPIC / CINEMATIC ===
    {
      id: 'epic-major-horizon',
      style: 'epic',
      mode: 'major',
      level: 'beginner',
      bpm: 92,
      pattern: 'whole',
      names: { fr: 'Horizon lumineux (Cinéma majeur)', en: 'Cinematic Horizon (Major)', es: 'Horizonte épico (Mayor)', de: 'Kinoreifer Horizont (Dur)' },
      vibe: {
        fr: 'Ample, inspirant et majestueux — l’effet « grand final » en majeur.',
        en: 'Soaring, uplifting, and wide-screen in major key.',
        es: 'Amplio, inspirador y majestuoso en tonalidad mayor.',
        de: 'Erhebend, weit und majestätisch in Dur.'
      },
      steps: [
        { semi: 0, quality: 'maj', roman: 'I', role: 'tonic' },
        { semi: 7, quality: 'maj', roman: 'V', role: 'dominant' },
        { semi: 9, quality: 'm', roman: 'vi', role: 'submediant' },
        { semi: 5, quality: 'maj', roman: 'IV', role: 'subdominant' }
      ]
    },
    {
      id: 'epic-trailer',
      style: 'epic',
      mode: 'minor',
      level: 'beginner',
      bpm: 90,
      pattern: 'whole',
      names: { fr: 'Épique / Bande originale', en: 'Epic Film Score', es: 'Épico / Banda sonora', de: 'Epische Filmmusik' },
      vibe: {
        fr: 'Grandiose, héroïque et ample — parfait en accords plaqués ou power chords.',
        en: 'Heroic, sweeping, and wide — dramatic with full strums or power chords.',
        es: 'Grandioso y heroico, ideal con rasgueos amplios o power chords.',
        de: 'Heroisch und groß – beeindruckend mit vollen Akkorden.'
      },
      steps: [
        { semi: 0, quality: 'm', roman: 'i', role: 'tonic' },
        { semi: 8, quality: 'maj', roman: 'VI', role: 'submediant' },
        { semi: 3, quality: 'maj', roman: 'III', role: 'mediant' },
        { semi: 7, quality: 'maj', roman: 'V', role: 'dominant' }
      ]
    },
    {
      id: 'epic-power-anthem',
      style: 'epic',
      mode: 'minor',
      level: 'beginner',
      bpm: 124,
      pattern: 'pop',
      names: { fr: 'Riff Power Chords', en: 'Power Chord Anthem', es: 'Himno Power Chords', de: 'Powerchord-Hymne' },
      vibe: {
        fr: 'Une seule forme à 2–3 doigts qui glisse sur le manche : imparable en Rock/Metal.',
        en: 'One movable 2–3 finger shape sliding cleanly along the neck.',
        es: 'Una sola forma móvil que se desliza por todo el mástil.',
        de: 'Eine einzige verschiebbare Form über das ganze Griffbrett.'
      },
      steps: [
        { semi: 0, quality: '5', roman: 'i5', role: 'tonic' },
        { semi: 8, quality: '5', roman: 'VI5', role: 'submediant' },
        { semi: 10, quality: '5', roman: 'VII5', role: 'leading' },
        { semi: 5, quality: '5', roman: 'iv5', role: 'subdominant' }
      ]
    },

    // === FUNK / GROOVE ===
    {
      id: 'funk-major-jb',
      style: 'funk',
      mode: 'major',
      level: 'intermediate',
      bpm: 108,
      pattern: 'pop',
      names: { fr: 'Groove Funk 7èmes (I7 → IV7)', en: 'Classic Funk Vamp (I7 → IV7)', es: 'Groove Funk clásico (I7 → IV7)', de: 'Klassischer Funk-Vamp (I7 → IV7)' },
      vibe: {
        fr: 'Sec, percussif et solaire — l’esprit Funk / Soul sur deux accords 7èmes.',
        en: 'Crisp, percussive two-chord funk groove built on dominant 7ths.',
        es: 'Rítmico y percussivo al estilo Funk / Soul con acordes 7ª.',
        de: 'Knackiger, perkussiver Funk-Groove auf Dominantseptakkorden.'
      },
      steps: [
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic' },
        { semi: 5, quality: '7', roman: 'IV7', role: 'subdominant' },
        { semi: 0, quality: '7', roman: 'I7', role: 'tonic' },
        { semi: 7, quality: '7', roman: 'V7', role: 'dominant' }
      ]
    },
    {
      id: 'funk-dorian',
      style: 'funk',
      mode: 'minor',
      level: 'intermediate',
      bpm: 106,
      pattern: 'pop',
      names: { fr: 'Groove Dorien (i7 → IV7)', en: 'Dorian Funk Vamp (i7 → IV7)', es: 'Groove Dórico (i7 → IV7)', de: 'Dorischer Funk-Vamp (i7 → IV7)' },
      vibe: {
        fr: 'Hypnotique et dansant : le IV majeur/7ème éclaire le mineur (esprit Santana / Funk).',
        en: 'Hypnotic two-chord groove where major IV7 brightens the minor vamp.',
        es: 'Hipnótico y bailable: el IV7 ilumina el tono menor.',
        de: 'Hypnotischer Groove – der Dur-IV7 erhellt den Moll-Vamp.'
      },
      steps: [
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic' },
        { semi: 5, quality: '7', roman: 'IV7', role: 'borrowed' },
        { semi: 0, quality: 'm7', roman: 'i7', role: 'tonic' },
        { semi: 5, quality: '7', roman: 'IV7', role: 'borrowed' }
      ]
    },
    {
      id: 'funk-soul-turn',
      style: 'funk',
      mode: 'minor',
      level: 'advanced',
      bpm: 100,
      pattern: 'pop',
      names: { fr: 'Funk 9èmes & 7sus4', en: 'Soul-Funk 9ths & 7sus4', es: 'Funk con 9ª y 7sus4', de: 'Soul-Funk 9er & 7sus4' },
      vibe: {
        fr: 'Moderne, chic et groovy — idéal pour travailler le jeu rythmique main droite.',
        en: 'Tight, glossy groove built around 9ths and soulful 7sus4 suspensions.',
        es: 'Moderno y con mucho groove usando 9ª y 7sus4.',
        de: 'Tight und modern mit 9er- und 7sus4-Voicings.'
      },
      steps: [
        { semi: 0, quality: 'm9', roman: 'i9', role: 'tonic' },
        { semi: 5, quality: '9', roman: 'IV9', role: 'borrowed' },
        { semi: 7, quality: '7sus4', roman: 'V7sus4', role: 'dominant' },
        { semi: 7, quality: '9', roman: 'V9', role: 'dominant' }
      ]
    }
  ];

  // Strumming / picking patterns per 4-beat bar
  // beat: position in beats (0..3.99), type: 'down' | 'up' | 'arp', vel: 0..1
  const STRUM_PATTERNS = {
    whole: [
      { beat: 0, type: 'down', vel: 0.95 }
    ],
    folk: [
      { beat: 0, type: 'down', vel: 0.95 },
      { beat: 1, type: 'down', vel: 0.8 },
      { beat: 1.5, type: 'up', vel: 0.65 },
      { beat: 2.5, type: 'up', vel: 0.65 },
      { beat: 3, type: 'down', vel: 0.8 },
      { beat: 3.5, type: 'up', vel: 0.6 }
    ],
    pop: [
      { beat: 0, type: 'down', vel: 0.95 },
      { beat: 1, type: 'down', vel: 0.78 },
      { beat: 1.5, type: 'up', vel: 0.6 },
      { beat: 2, type: 'down', vel: 0.88 },
      { beat: 3, type: 'down', vel: 0.75 },
      { beat: 3.5, type: 'up', vel: 0.62 }
    ],
    arpeggio: [
      { beat: 0, type: 'arp', vel: 0.9 }
    ],
    shuffle: [
      { beat: 0, type: 'down', vel: 0.95 },
      { beat: 0.67, type: 'up', vel: 0.55 },
      { beat: 1, type: 'down', vel: 0.8 },
      { beat: 1.67, type: 'up', vel: 0.55 },
      { beat: 2, type: 'down', vel: 0.9 },
      { beat: 2.67, type: 'up', vel: 0.55 },
      { beat: 3, type: 'down', vel: 0.78 },
      { beat: 3.67, type: 'up', vel: 0.58 }
    ],
    bossa: [
      { beat: 0, type: 'down', vel: 0.9 },
      { beat: 0.75, type: 'up', vel: 0.65 },
      { beat: 1.5, type: 'down', vel: 0.75 },
      { beat: 2.5, type: 'up', vel: 0.68 },
      { beat: 3.25, type: 'down', vel: 0.72 }
    ]
  };

  // Resolve a progression's steps for a chosen sounding Key + optional Capo
  // If capo > 0: shapeRootPc is shifted DOWN by capo frets so playing that shape with capo sounds at soundingRootPc!
  function resolveProgression(progression, keyRootPc, capo) {
    const c = capo || 0;
    const preferFlatSound = T.preferFlatForKey(keyRootPc, progression.mode);
    const shapeKeyPc = T.normalizePc(keyRootPc - c);
    const preferFlatShape = T.preferFlatForKey(shapeKeyPc, progression.mode);

    return progression.steps.map((step) => {
      const soundingRootPc = T.normalizePc(keyRootPc + step.semi);
      const shapeRootPc = T.normalizePc(soundingRootPc - c);
      return {
        semi: step.semi,
        qualityId: step.quality,
        roman: step.roman,
        role: step.role,
        beats: step.beats || 4,
        soundingRootPc,
        soundingName: T.formatChordName(soundingRootPc, step.quality, preferFlatSound),
        shapeRootPc,
        shapeName: T.formatChordName(shapeRootPc, step.quality, preferFlatShape)
      };
    });
  }

  function getProgressions({ mode, style, level, includeAll }) {
    return PROGRESSIONS.filter((p) => {
      if (mode && p.mode !== mode) return false;
      if (style && style !== 'all' && p.style !== style) return false;
      if (!includeAll && level && !T.isLevelAllowed(p.level, level)) return false;
      return true;
    });
  }

  /**
   * Bars of a printed chord chart: [[{ step, beats, held }]].
   * A chord longer than a bar runs into the next ones (held); short chords share a bar.
   */
  function layoutBars(steps, barLength) {
    const bars = [];
    let room = 0;
    steps.forEach((s, step) => {
      for (let left = s.beats || 4, held = false; left > 0; held = true) {
        if (room === 0) {
          bars.push([]);
          room = barLength;
        }
        const beats = Math.min(left, room);
        bars[bars.length - 1].push({ step, beats, held });
        left -= beats;
        room -= beats;
      }
    });
    return bars;
  }

  FA.progressions = {
    PROGRESSIONS,
    STRUM_PATTERNS,
    resolveProgression,
    getProgressions,
    layoutBars
  };
})(typeof window !== 'undefined' ? window : globalThis);
