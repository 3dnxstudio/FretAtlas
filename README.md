# FretAtlas

**Atlas visuel d'accords, voicings et suites guitare — Visual Guitar Chord & Progression Atlas**

[![Verify FretAtlas](https://github.com/3dnxstudio/FretAtlas/actions/workflows/verify.yml/badge.svg)](https://github.com/3dnxstudio/FretAtlas/actions/workflows/verify.yml)
![Static Web App](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JS-f59e0b)
![Zero Dependencies](https://img.shields.io/badge/dependencies-0-10b981)
![Languages](https://img.shields.io/badge/i18n-FR%20%7C%20EN%20%7C%20ES%20%7C%20DE-38bdf8)
![License: MIT](https://img.shields.io/badge/license-MIT-a78bfa)

**FretAtlas** est une application web statique conçue pour **comprendre, visualiser et mémoriser** durablement les accords de guitare, leurs variantes, leurs positions sur le manche et les suites d'accords par tonalité et par style.

> **100 % statique** · **Zéro build** · **Responsive PC / Tablette / Mobile** · **Notation internationale** (`C, Dm, G7, F#m7…`) · **Multilingue** (`FR / EN / ES / DE`) · **Audio guitare temps réel intégré** · **Fonctionne hors ligne**

---

## Fonctionnalités principales

### 1. Explorateur visuel d'accords
- **Manche interactif SVG (15 cases) + diagramme classique** synchronisés, avec mode **Gaucher** et **code couleur harmonique** :
  - **Or** : Fondamentale (`R`)
  - **Bleu** : Tierce (`3` / `b3`)
  - **Vert** : Quinte (`5` / `b5` / `#5`)
  - **Violet** : 7e et couleurs (`b7, 7, 6, 9, sus2, sus4`)
- **3 modes d'affichage** (`Doigts`, `Intervalles`, `Notes`), calque **Notes sur tout le manche** et **inspecteur au survol** (`Corde · Case · Note + octave · Intervalle`).
- **Aide active à la mémorisation** :
  - **Comparateur visuel** par rapport à l'accord de base (ex. `Am7` vs `Am`, `Bm` vs `Am` décalé) avec anneaux fantômes et explication corde par corde.
  - **Transformation en 1 clic** (`Maj ↔ m`, `7`, `maj7`, `m7`, `sus4`, `sus2`, `add9`) en restant dans la même zone du manche.
  - **Guide interactif des doigts (`1–4`)** : survole ou clique un doigt pour l'isoler visuellement sur le diagramme et le manche.
  - **924 positions validées** sur **228 accords** (`12 fondamentales × 19 types`) : ouverts, sans barré faciles, barrés E/A, CAGED, triades aiguës et voicings Jazz.
  - **Historique récent** et **repères mnémotechniques personnels** sauvegardés localement.

### 2. Suites d'accords & Tonalités
- **Boîte à outils diatonique** : les 7 accords compatibles de chacune des 12 tonalités Majeures et 12 Mineures avec leur rôle musical (*Maison, Mouvement, Élan, Tension, Émotion*).
- **30 progressions par style & ambiance**, dont deux blues de 12 mesures : *Pop / Rock, Folk, Mélancolique, Blues, Lo-Fi / Neo-Soul, Jazz, Bossa / Latin, Épique, Funk*.
- **Conseiller Capo intelligent** : détecte les tonalités difficiles (ex. `Bb`, `Eb`, `F#`) et propose un capo pour jouer des formes ouvertes faciles tout en affichant l'accord qui sonne.
- **Doigts pivots & optimiseur « Positions proches »** : met en évidence les doigts qui restent fixes d'un accord à l'autre et minimise les déplacements de main.
- **Lecteur en boucle** : 6 rythmiques visuelles animées (`↓ ↓ ↑ ↑ ↓ ↑`), BPM réglable, décompte et **Mode Pupitre** plein écran (idéal sur tablette).
- **Compositeur** : jusqu'à 16 accords, dans la tonalité ou non, avec leur degré, leur ordre et leur durée ; on peut partir d'une suite de la bibliothèque.

### 3. Manche inversé, Mémo & Carnet
- **Manche inversé** : clique les cases que tes doigts connaissent pour identifier instantanément l'accord, sa basse et ses renversements.
- **Flashcards** à répétition espacée (1, 3, 7, 16, 35 puis 90 jours) : jouer l'accord, lire un diagramme ou reconnaître un accord à l'oreille.
- **Enchaînements** au métronome : décompte, accélération progressive et analyse des doigts pivots.
- **En une minute** : combien de changements entre deux accords en 60 secondes, avec un record par paire.
- **Mon Carnet** : accords favoris, repères perso, suites sauvegardées (avec tempo et rythme), records + **Export / Import JSON**.

### 4. Partage, impression & hors ligne
- **Liens** vers un accord (`#chord=F-maj-133211`) ou une suite entière (`#progression=A-m.F-maj7-2.G-maj-2&key=A-minor&capo=2&bpm=77&rhythm=pop&title=…`). Tout est dans l'adresse, après le `#` : rien n'est envoyé au serveur, et aucun compte n'est nécessaire.
- **Impression** sur papier blanc, quel que soit le thème : grille et diagrammes d'une suite, positions d'un accord, carnet.
- **Hors ligne** dès la deuxième ouverture. L'appli ne dépend d'aucun autre site, polices comprises.

### 5. Sélecteur de niveau & Audio guitare DSP
- **3 niveaux** (*Débutant / Intermédiaire / Avancé*) qui filtrent automatiquement accords, voicings et suites pour éviter la surcharge.
- **Synthétiseur guitare Web Audio** (Karplus-Strong avec filtre passe-tout fractionnaire Thiran accordé à < 2 cents + réverbe de pièce stéréo procédurale, sans fichier MP3) :
  - **Acoustique Acier** · **Nylon Classique** · **Électrique Clean**
  - Cordes et pastilles animées en synchronisation avec le gratté et l'arpège.

---

## Raccourcis clavier

| Touche | Action |
| :--- | :--- |
| `Espace` | Gratter l'accord courant / Lancer ou stopper la boucle / Révéler la flashcard / Compter un changement |
| `1` à `4` | Noter la flashcard ou répondre au quiz |
| `A` | Jouer l'accord en arpège (avec suivi visuel corde par corde) |
| `←` / `→` | Parcourir les différentes positions (voicings) de l'accord |
| `Échap` | Quitter le Mode Pupitre ou fermer le menu audio |

---

## Structure du projet

```text
FretAtlas/
├── index.html                  # Point d'entrée HTML5 + métadonnées PWA
├── manifest.json               # Manifeste installable (mobile / tablette)
├── sw.js                       # Copie hors ligne et détection des nouvelles versions
├── icon.svg                    # Icône vectorielle
├── icons/                      # Icônes PNG d'installation (iOS, Android)
├── fonts/                      # Inter et JetBrains Mono, avec leur licence (OFL)
├── .nojekyll                   # Publication statique directe sur GitHub Pages
├── css/
│   └── styles.css              # Design system responsive (Sombre Studio & Clair Papier)
├── js/
│   ├── i18n.js                 # Traductions FR / EN / ES / DE
│   ├── theory.js               # Théorie musicale, gammes, capo, identification inversée
│   ├── voicings.js             # Positions curatées + générateur CAGED/Jazz + diff/pivots
│   ├── progressions.js         # 30 progressions par style + 6 patterns rythmiques
│   ├── practice.js             # Répétition espacée, quiz et changements en une minute
│   ├── links.js                # Adresses et liens de partage
│   ├── audio.js                # Moteur guitare DSP Karplus-Strong (3 voix + réverbe)
│   ├── renderers.js            # Icônes SVG, manche interactif et diagrammes d'accords
│   └── app.js                  # Contrôleur d'état, vues et persistance localStorage
├── tests/
│   └── verify.mjs              # Suite de tests automatisés (5 814 assertions)
├── .github/workflows/
│   └── verify.yml              # Intégration continue GitHub Actions
├── CHANGELOG.md                # Historique des versions
├── DEPLOIEMENT.md              # Guide pas-à-pas GitHub & GitHub Pages
└── LICENSE                     # Licence MIT
```

---

## Utilisation locale & tests

- **Lancer l'app** : ouvre directement `index.html` dans ton navigateur (ou via un serveur local : `npx serve .`).
- **Hors ligne en local** : sur `localhost`, la copie hors ligne est désactivée pour que recharger montre toujours les fichiers en cours d'édition. Ajoute `?offline` à l'adresse pour l'essayer (`http://localhost:3000/?offline`).
- **Lancer les tests de vérification** (Node.js 18+) :

```bash
node tests/verify.mjs
```

La suite vérifie la justesse mathématique de tous les voicings (`924` positions sur `228` accords), les `30` progressions dans toutes les tonalités et capos, le calage du métronome, la répétition espacée, les liens de partage, la copie hors ligne, les fiches imprimées, l'identification inversée, la précision d'accordage du synthétiseur DSP (`< 2 cents`), la parité complète des 4 langues et le rendu de toutes les vues.

---

## Déploiement sur GitHub Pages

Voir le guide détaillé pas à pas dans [DEPLOIEMENT.md](DEPLOIEMENT.md).

---

## Licence

Distribué sous licence **MIT** — voir [LICENSE](LICENSE).
