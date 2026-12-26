# Changelog

Toutes les évolutions notables de **FretAtlas** sont documentées dans ce fichier.

## [1.1.0] — 2026-12-26

### Ajouté
- La recherche comprend le solfège et les mots : `Do`, `Sol7`, `La m`, `Si bémol`, `Fa dièse m7`, `La mineur 7`. `Do7` propose `C7`, puis `Ddim7`.
- La recherche dit quand un accord n'est pas dans l'atlas (`C13`, `E7#9`) et propose le plus proche ; pour `C/G`, elle précise que la basse n'est pas montrée.
- **Annuler** après une suppression : favori, suite sauvegardée, accord d'une suite, suite ou manche effacés, suite en cours remplacée, carnet importé.
- L'import du carnet demande confirmation et compare ce qu'il contient avec le carnet actuel.
- Les suites sauvegardées gardent leur tempo et leur rythme ; la suite en cours et ses réglages survivent au rechargement.
- Sur téléphone et tablette, une barre fixe garde **Jouer** et les accords de la suite sous la main.
- **En une minute** : 60 secondes pour passer d'un accord à l'autre, puis on note le nombre de changements. Un record et les dix derniers essais par paire, des paires conseillées par niveau, et les records suivent dans l'export du carnet.
- **Flashcards** : paquet « À revoir », fin de journée quand tout est fait, et deux nouveaux exercices, lire un diagramme et reconnaître un accord à l'oreille.
- **Métronome** : décompte (enchaînements et suites) et accélération de 2 ou 5 BPM tous les 4 tours, jusqu'à 140.
- **Compositeur** : ajouter n'importe quel accord avec son degré, réordonner, régler la durée de chaque accord (de 1 temps à 4 mesures, valse comprise), partir d'une suite de la bibliothèque ; 16 accords au lieu de 8.
- Deux vrais blues de 12 mesures, majeur et mineur (30 suites en tout).
- L'écran du téléphone ne s'éteint plus pendant la lecture, si le navigateur le permet.
- **Liens** : partager un accord avec sa position, ou une suite entière (tonalité, capo, tempo, rythme, durées, positions choisies, titre). Une suite reçue ne fait rien perdre : celle en cours, si elle n'est pas enregistrée, part dans le carnet.
- **Hors ligne** : après la première visite, l'appli s'ouvre sans connexion. Une nouvelle version est signalée, avec un bouton pour recharger.
- **Impression** (bouton ou `Ctrl+P`) : fiche A4 d'une suite avec grille et diagrammes, fiche d'un accord avec ses positions, carnet complet.
- Le titre d'une suite sur mesure se modifie sur place, et les positions choisies sont gardées avec la suite enregistrée.

### Modifié
- Sur téléphone, l'accord et **Gratter** passent avant les réglages, et les types d'accords et positions défilent sur le côté.
- Sur ordinateur, « Façons de le jouer » remonte sous le manche.
- Le manche se cale sur la zone jouée quand la position change ; un nouvel onglet s'ouvre en haut de page.
- Couleurs de texte plus lisibles dans les deux thèmes (contraste d'au moins 4,5).
- Les flashcards reviennent après 1, 3, 7, 16, 35 puis 90 jours (3 jours au plus avant) ; un accord compte comme maîtrisé à partir de 7 jours.
- Une suite sur mesure suit la tonalité quand on en change, et la retrouve quand on y revient.
- En mode Pupitre, la page suit l'accord joué et **Stop** reste visible.
- Le bouton **Précédent** du navigateur revient à l'écran d'avant, et recharger la page garde l'onglet ouvert.
- Les polices viennent de l'appli elle-même : plus aucune requête vers Google.
- Vraies icônes PNG pour l'installation sur iPhone et Android.

### Corrigé
- Les accords ouverts (`C`, `G`, `A`, `Am`, `Fmaj7`…) s'affichent de nouveau en premier, dans l'explorateur comme dans les suites, les flashcards et le carnet.
- L'Explorateur tient dans l'écran sur téléphone et tablette : seul le manche défile sur le côté.
- Les notes d'un accord portent leur vrai nom (`C7` : `Bb` et non `A#` ; `Cm` : `Eb` et non `D#`).
- Un « doigt pivot » n'est annoncé que si c'est bien le même doigt qui reste en place.
- La recherche `CM7` donne `Cmaj7` et non `Cm7`.
- Changer le tempo ne relance plus la boucle depuis le premier accord.
- Le métronome et les boucles sont calés sur l'horloge audio : ils ne dérivent plus et **Stop** coupe le son tout de suite.
- Dans une boucle, un accord s'arrête quand le suivant commence, au lieu de sonner par-dessus.
- L'en-tête tient dans l'écran sur ordinateur portable : gaucher, thème et langue n'en sortent plus.
- `Espace` et `Entrée` activent le bouton atteint au clavier ; le focus et le défilement du manche sont conservés après une action.
- L'import du carnet ignore les données abîmées ou piégées au lieu de bloquer l'onglet.
- L'étiquette « Sans barré », fausse pour les formes avec petit barré, devient « Forme allégée ».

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
