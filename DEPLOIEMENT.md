# Guide de déploiement — GitHub & GitHub Pages

**FretAtlas** est une application web **100 % statique** (HTML / CSS / JavaScript pur, sans étape de build ni `node_modules`). Elle fonctionne directement sur **GitHub Pages** depuis la branche `main`.

---

## 1. Créer le dépôt sur GitHub

1. Connecte-toi sur [GitHub](https://github.com/new).
2. Remplis les champs :
   - **Repository name** : `FretAtlas`
   - **Description** : `Visual Guitar Chord, Voicing & Progression Atlas — static responsive web app`
   - **Visibility** : **Public** *(requis pour GitHub Pages sur un compte gratuit)*
   - **Ne coche pas** *Add a README*, *.gitignore* ou *License* (tout est déjà prêt localement).
3. Clique sur **Create repository**.

---

## 2. Pousser le projet depuis ton PC

Le dépôt Git local est déjà initialisé avec la branche `main` et un premier commit propre. Ouvre PowerShell dans `D:\3DNXStudio\FretAtlas` et exécute :

```powershell
cd D:\3DNXStudio\FretAtlas
git remote add origin https://github.com/3dnxstudio/FretAtlas.git
git push -u origin main
```

*(Remplace `3dnxstudio` si tu crées le dépôt sous un autre compte ou organisation.)*

Dès le push, le workflow GitHub Actions **Verify FretAtlas** (`.github/workflows/verify.yml`) se lance automatiquement et vérifie les 5 814 assertions (accords, voicings, DSP, suites et traductions).

---

## 3. Activer GitHub Pages (en 3 clics)

1. Sur la page GitHub de ton dépôt `FretAtlas`, ouvre l'onglet **Settings**.
2. Dans le menu de gauche, clique sur **Pages**.
3. Dans **Build and deployment** :
   - **Source** : `Deploy from a branch`
   - **Branch** : `main` et dossier `/ (root)`
4. Clique sur **Save**.

Après ~30 à 60 secondes, l'application est en ligne à l'adresse :

```text
https://3dnxstudio.github.io/FretAtlas/
```

---

## 4. Mettre à jour l'application plus tard

Après toute modification locale :

```powershell
cd D:\3DNXStudio\FretAtlas
node tests/verify.mjs
git add .
git commit -m "Description de l'amélioration"
git push
```

GitHub Pages redéploie automatiquement le site dans la minute.

**Et les appareils qui ont déjà l'appli ?** Ils ouvrent d'abord leur copie locale, comparent ensuite les fichiers avec ceux du site, puis proposent « Une nouvelle version est prête — Recharger ». Il n'y a ni numéro de version ni liste de fichiers à tenir à jour : `sw.js` lit la liste dans `index.html` et la feuille de style. Un nouveau script doit donc seulement être ajouté à `index.html`, et à la liste en tête de `tests/verify.mjs`.

*(GitHub garde les fichiers en cache jusqu'à 10 minutes : la nouvelle version peut mettre ce temps à être vue.)*

---

## 5. Installer sur téléphone ou tablette (PWA)

Une fois l'URL GitHub Pages ouverte sur mobile ou tablette :
- **iOS (Safari)** : icône *Partager* → **Sur l'écran d'accueil**.
- **Android (Chrome)** : menu `⋮` → **Installer l'application** / **Ajouter à l'écran d'accueil**.

L'application s'ouvre en plein écran (sans barre d'adresse) et sauvegarde automatiquement tes favoris, tes notes mnémotechniques et ta progression dans le stockage local de l'appareil. Après cette première ouverture, elle fonctionne aussi **sans connexion**.

Sur iPhone et iPad, Safari peut effacer les données d'un site non installé après 7 jours sans visite : mieux vaut installer l'appli, ou exporter le carnet de temps en temps.
