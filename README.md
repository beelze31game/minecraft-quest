# Questforge — Minecraft Java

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
