# Changelog

Toutes les évolutions notables de **FretAtlas** sont documentées dans ce fichier.

## [1.0.0] — 2026-12-26

### Ajouté
- **Explorateur visuel d'accords** :
  - Manche interactif SVG (15 cases) avec grain de bois, binding, repères de frettes, cordes graves filées/aiguës acier, zone de jeu active et mode gaucher.
  - Code couleur harmonique universel (**Fondamentale** dorée, **Tierce** bleue, **Quinte** verte, **7e / Couleurs** violette).
  - Affichage commutable (`Doigts`, `Intervalles`, `Notes`), calque *Notes sur tout le manche* et inspecteur temps réel au survol.
  - **Moteur d'aide à la mémoire** : comparateur visuel avec l'accord parent (anneaux fantômes + halo pulsant), transformation en 1 clic, guide interactif des doigts `1–4`, historique des accords récents et notes mnémotechniques personnelles sauvegardées localement.
  - **924 positions validées** couvrant **228 accords** (`12 fondamentales × 19 types`), incluant accords ouverts, versions simplifiées sans barré, barrés E/A, formes CAGED, triades aiguës et voicings Jazz.
- **Suites d'accords & Tonalités** :
  - Famille diatonique des 7 accords pour les 12 tonalités Majeures et 12 Mineures, avec rôles harmoniques simples et enrichissement 7èmes.
  - **28 progressions** classées par style & ambiance (*Pop/Rock, Folk, Mélancolique, Blues, Lo-Fi/Neo-Soul, Jazz, Bossa/Latin, Épique, Funk*).
  - **Conseiller Capo intelligent**, optimiseur **Positions proches**, connecteurs de **doigts pivots**, compositeur sur mesure, bandeau rythmique animé (6 patterns + BPM) et **Mode Pupitre** plein écran.
- **Manche inversé** : identification d'accords, basse et renversements à partir des cases cliquées.
- **Mémo & Entraînement** : Flashcards à répétition espacée (Leitner) + Coach d'enchaînements au métronome.
- **Mon Carnet** : gestion des favoris, repères personnels, suites sauvegardées et **Export / Import JSON**.
- **Moteur audio guitare Web Audio (DSP Karplus-Strong)** :
  - Filtre passe-tout fractionnaire Thiran (< 2 cents de précision d'accordage sur tout le manche).
  - 3 voix guitare (**Acoustique Acier**, **Nylon Classique**, **Électrique Clean** avec chorus stéréo), réverbe de pièce stéréo procédurale, contrôle du volume et animations de vibration des cordes synchronisées.
- **Expérience globale** :
  - Sélecteur global de niveau (**Débutant / Intermédiaire / Avancé**).
  - Interface **multilingue** (`FR / EN / ES / DE`) avec **notation internationale** (`C, Dm, G7, F#m7...`).
  - Thèmes **Sombre Studio** et **Clair Papier**, responsive **PC / Tablette / Mobile** et manifest **PWA**.
  - Suite de tests automatisés Node.js (`tests/verify.mjs` — 1 852 assertions) et CI GitHub Actions.
