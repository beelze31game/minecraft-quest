# Questforge — Minecraft Java · V2.2

Gestionnaire de quêtes personnel, interface en français. Catalogue Java **26.4.1** : 1 686 entrées du registre d’objets, avec noms français, noms anglais et taille des piles. Application statique sans serveur ni compilation.

## Installation sur GitHub Pages

1. Décompresser l'archive sur votre ordinateur.
2. Créer un dépôt GitHub pour le site. Un dépôt public est compatible avec GitHub Pages gratuit.
3. Déposer **les fichiers situés à la racine de l'archive** dans la branche `main` du dépôt (le fichier `index.html` doit être à la racine du dépôt).
4. Dans le dépôt, ouvrir **Settings → Pages**.
5. Sélectionner **Deploy from a branch**, puis `main` et `/ (root)`, et enregistrer.
6. GitHub indiquera l'adresse du site lorsque la publication sera terminée.

Documentation officielle : https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Pour une prévisualisation hors GitHub Pages, démarrer un serveur HTTP local depuis le dossier décompressé : `python -m http.server 8000`, puis ouvrir `http://localhost:8000`. L’ouverture directe du fichier HTML en `file://` peut empêcher le chargement du catalogue à cause des restrictions du navigateur.

## Utilisation

- **Quêtes actives** : aucun filtre ou tri automatique. Réorganiser librement avec ▲ / ▼ ou par glisser-déposer. Modifier les quantités avec les boutons ou le champ numérique. La quête rejoint l'historique lorsque tous ses objectifs sont atteints ou lorsqu'on clique sur Terminer.
- **Gestion des quêtes** : créer ou modifier une quête et sélectionner uniquement les objets favoris. Quantités cibles, priorité et notes facultatives.
- **Catalogue** : rechercher un objet, l'ajouter aux favoris ou le retirer. Le bouton Favoris affiche uniquement les favoris.
- **Historique** : consulter les quêtes terminées et leurs dates, les réactiver (compteurs remis à zéro après confirmation) ou les supprimer.
- **Paramètres** : exporter/importer une sauvegarde JSON, activer/désactiver le carillon original et les notifications, ajouter des exemples, ou réinitialiser les données.

La première utilisation contient les 28 favoris identifiés dans le coffre de référence. Les quêtes actives et l'historique sont vides ; on peut ajouter des quêtes d'exemple dans les paramètres.

## Données

Les favoris, quêtes, quantités, ordre et historique sont enregistrés via le stockage local du navigateur pour l'adresse du site. Ils restent sur l'appareil et le profil de navigateur utilisés ; pour changer de PC ou d'adresse, exportez puis importez votre sauvegarde JSON. GitHub n'enregistre pas les quêtes personnelles ni les favoris que vous modifierez dans le navigateur. Les paramètres et fonctions essentielles ne dépendent d'aucune API payante.

## Ressources et attribution

- Registre, traductions et taille des piles de l'édition Java 26.4.1 : https://github.com/misode/mcmeta
- Images d'objets référencées par URL depuis Minecraft Wiki (https://minecraft.wiki/), PrismarineJS (https://github.com/PrismarineJS/minecraft-assets) et les textures de la version 26.4.1. Elles nécessitent une connexion ; des variantes de nom donnent lieu à un mécanisme de repli. Les 28 icônes des favoris de départ ont été contrôlées comme accessibles lors de la préparation. Les 1 686 entrées n'ont pas toutes été vérifiées visuellement.
- Les polices web DM Sans et Space Grotesk utilisent Google Fonts si accessibles, sinon les polices système.
- Questforge est un outil de fan indépendant, non officiel et non associé à Mojang ou Microsoft. Minecraft appartient à ses détenteurs de droits. Il ne distribue pas les textures du jeu dans l'archive.

---

# Mise à jour V2.1 — Ore Finder et tutoriel

## Conserver ta sauvegarde V1

Avant la mise à jour, ouvre ton Questforge V1, puis **Paramètres → Exporter** et conserve le fichier JSON. Décompresse la V2.1 et remplace les fichiers du site dans **le même dépôt GitHub et la même adresse GitHub Pages**. Ajoute les fichiers `ore-finder.js`, `ore-worker.js` et `tutorial.js` s’ils ne sont pas déjà présents. Ne crée pas de nouveau site si tu souhaites garder automatiquement tes données existantes.

La V2.1 conserve exactement la clé `questforge-v1` et la structure de sauvegarde de la V1. Tes favoris, tâches, quantités, ordre et historique restent dans le stockage local du même profil de navigateur. Si tu changes de navigateur/domaine ou si les données locales ont été effacées, importe le JSON sauvegardé. Une même origine peut partager le stockage entre différents projets GitHub Pages : garde la même adresse pour éviter toute confusion et fais une sauvegarde avant de publier.

## Vue 5 : Ore Finder

1. Sauvegarde et ferme ton monde Minecraft.
2. Appuie sur **Windows + R** et ouvre `%appdata%\.minecraft\saves` (installation Java standard).
3. Ouvre le dossier de ton monde puis `dimensions/minecraft/overworld/region` (Java 26.1+, dont 26.4.1). Pour le Nether, utilise `dimensions/minecraft/the_nether/region` ; pour l'End, `dimensions/minecraft/the_end/region`. Analyse une dimension à la fois. Dans les anciens mondes non migrés, les dossiers étaient `region`, `DIM-1/region` ou `DIM1/region`.
4. Retourne sur Questforge V2, ouvre **Ore Finder**, clique sur **Choisir les fichiers** (plusieurs fichiers possibles) ou **Choisir le dossier** pour sélectionner le dossier `region` correspondant. Tu peux aussi glisser des fichiers de région dans la zone prévue. Ne sélectionne pas le dossier global du monde, ni les dossiers `entities` ou `poi`.
5. Entre ta position **XYZ** (F3 dans le jeu). La vue indique automatiquement le fichier de région qui contient ta position. Sélectionne aussi les fichiers voisins pour un rayon qui traverse les limites de région.
6. Choisis le rayon, l'intervalle d'altitude et les minerais. Par défaut : diamants, rayon horizontal de 256 blocs, Y -64 à 319.
7. Clique sur **Analyser les régions**. La lecture se déroule dans un Web Worker : tu peux naviguer dans les autres vues pendant la recherche.
8. Consulte la carte X/Z (zoom, déplacement, sélection) ou la liste triée par distance 3D. Copie les coordonnées XYZ d'un bloc ou exporte les résultats filtrés en CSV.

### Fonctionnement et limites

- Le fichier de sauvegarde est uniquement lu : il n'est pas modifié, envoyé vers un serveur ni enregistré par Questforge. Les références aux images et polices distantes de l'interface restent inchangées.
- Les coordonnées sont décodées depuis les sections NBT des chunks déjà enregistrés, pas estimées à partir de la seed. Les minerais de pierre et d'ardoise des profondeurs sont inclus. Les résultats représentent des blocs individuels, pas des filons regroupés. Les chunks non générés et les données non sauvegardées ne sont pas analysés.
- Le lecteur prend en charge les palettes modernes Java 1.18+ et les versions à palettes antérieures, les encodages de palettes rembourrés et contigus, les compressions zlib, gzip, non compressé et LZ4Block, ainsi que les chunks externes `.mcc` lorsqu'ils sont fournis avec leurs régions. Le format numérique ancien (antérieur à 1.13) et les compressions personnalisées ne sont pas pris en charge.
- Une analyse incomplète (fichiers absents ou endommagés, format non pris en charge, limite de deux millions de blocs) est signalée. Si trop de minerais sont sélectionnés, réduis le rayon ou le nombre de types. L'aperçu cartographique peut échantillonner les très grands résultats, mais la liste et le CSV conservent tous les blocs trouvés dans la recherche.
- Les tests automatisés utilisent des fichiers de région synthétiques contenant des minerais à des positions connues : positions positives/négatives, quatre compressions, encodages de palettes, régions externes, distances et avertissements. La sauvegarde réelle de l'utilisateur n'a pas encore été testée. Pour un navigateur récent (Chrome, Edge, Firefox avec DecompressionStream), via HTTPS GitHub Pages. L'ouverture de l'HTML en `file://` n'est pas recommandée.
- Les fichiers du monde et les résultats sont en mémoire pendant la session, pas dans la sauvegarde de quêtes. Ils disparaissent dès que tu fermes ou recharges la page. Pour conserver les données, exporte le CSV.

Références techniques (format des chunks et régions) :
- https://minecraft.wiki/w/Chunk_format
- https://minecraft.wiki/w/Java_Edition_1.18
- https://wikivg.booky.dev/Map_Format


## Vue 6 : Tutoriel (V2.1)

La nouvelle vue Tutoriel explique pas à pas comment obtenir les fichiers à analyser sur Windows, avec des exemples visuels, un bouton pour copier le chemin, une liste de progression et un calculateur facultatif des régions nécessaires. Elle présente la structure actuelle de Java 26.4.1 ainsi que l'ancienne structure pour les mondes non migrés.

Le calculateur permet de transmettre les coordonnées et le rayon à la vue Ore Finder, sans toucher à tes quêtes. Les étapes cochées sont sauvegardées séparément dans le navigateur. Les scripts et le CSS utilisent un paramètre de version pour limiter les problèmes de cache : après publication, actualise avec Ctrl + F5 sans effacer les données du site.

Références : https://help.minecraft.net/hc/en-us/articles/360053272471-Transfer-a-Minecraft-Java-Edition-World-to-a-New-Device-
https://feedback.minecraft.net/hc/en-us/articles/44551668333837-Minecraft-Java-Edition-26-1

## Correctif V2.2 — Minecraft Java 26.3 et versions suivantes

Le lecteur accepte désormais les identifiants de blocs sous forme de chaînes, les objets avec `id`, les listes NBT mixtes (valeurs enveloppées dans une balise de nom vide) et les anciennes palettes avec `Name`. Un format de palette inconnu produit un avertissement au lieu d’un faux résultat vide. L’analyse indique aussi combien de sections et d’entrées de palette ont été reconnues.

Référence technique : https://www.minecraft.net/en-us/article/minecraft-java-edition-26-3

Pour mettre à jour, sauvegarde tes quêtes en JSON depuis Paramètres, remplace les fichiers du même dépôt par ceux de la V2.2, puis recharge le site avec Ctrl + F5. Les données de quêtes conservent la clé `questforge-v1`. Aucun fichier du monde n’est modifié. Pour un premier essai, utilise tes coordonnées F3, un rayon de 128 ou 256 blocs et sélectionne uniquement Diamant.
