# Créer votre propre template

Un template, c'est une mise en page HTML + CSS qui transforme un [JSON Resume](https://jsonresume.org/schema) en CV imprimable. Ce guide explique comment en ajouter un au générateur.

> Version interactive : [create-template.html](../create-template.html) sur le site déployé, ou `npm run preview` puis `/create-template.html`.

## En deux mots

Chaque template est un dossier sous `templates/` :

| Fichier | Rôle |
|---------|------|
| `templates/mon-template/template.hbs` | Structure HTML (syntaxe [Handlebars](https://handlebarsjs.com/)) |
| `templates/mon-template/styles.css` | Styles injectés dans la page générée |
| `templates/mon-template/manifest.json` | Nom affiché et auteur *(optionnel)* |

Le générateur charge ces fichiers, fusionne vos données JSON avec le modèle, et affiche le résultat dans l'aperçu.

**Point de départ recommandé :** copiez `templates/default/` (sobre, une colonne) ou un template proche de votre cible, puis adaptez le HTML et le CSS.

## Étapes

### 1. Créer le dossier

Ajoutez `templates/{id}/` avec un identifiant court en minuscules (`mon-template`, pas d'espaces).

### 2. Ajouter `template.hbs`

Document HTML complet. Dans le `<head>`, injectez les styles :

```html
<style>{{{styles}}}</style>
```

Utilisez les helpers partagés (`{{formatDateRange}}`, `{{labels.experience}}`, etc.) : voir ci-dessous. Inspirez-vous des templates existants pour les sections `work`, `skills`, `education`.

### 3. Ajouter `styles.css`

Feuille de style embarquée dans la page. Pensez à une variante `@media print` : marges `@page`, `print-color-adjust: exact`, pagination fluide (évitez `break-after: avoid` sur les `h2` de section si cela force des sauts de page).

### 4. Nom d'affichage (optionnel)

Créez `manifest.json` dans le même dossier :

```json
{
  "name": "Mon template",
  "author": "Votre nom"
}
```

Sans ce fichier, le nom est dérivé de l'identifiant du dossier.

### 5. Tester

Lancez `npm run preview` (jamais `file://`), ouvrez le générateur, choisissez votre template dans la liste, vérifiez l'aperçu et **Impression / PDF**.

### 6. Publier

`npm run build` copie `templates/` dans `dist/` et régénère `templates/manifest.json`. Déployez `dist/` uniquement.

## Helpers Handlebars disponibles

Enregistrés dans [`lib/helpers.js`](../lib/helpers.js) : ne les recopiez pas dans le template.

| Helper | Rôle |
|--------|------|
| `{{labels.*}}` | Titres de sections (fr/en) |
| `{{formatDateRange start end}}` | Plage de dates localisée |
| `{{locationLine basics.location}}` | Ville, pays |
| `{{companyLine name summary}}` | Ligne entreprise · contexte |
| `{{educationTitle this}}` / `{{educationSchool this}}` | Formation |
| `{{{skillKeywords keywords}}}` | Liste de compétences (HTML) |
| `{{{skillPill this}}}` | Pastille compétence (`.pill`) |
| `{{{highlightHtml this}}}` | Puce avec liens cliquables |
| `{{isTechLine this}}` | Détecte une ligne « Tech : … » |
| `{{profileShortUrl url}}` | URL courte pour profils |
| `{{eq a b}}` | Comparaison (ex. réseau GitHub) |

## Impression et liens

- [`lib/print-utils.js`](../lib/print-utils.js) injecte automatiquement l'affichage des URLs `http(s)` à l'impression (lisibles sur papier).
- Pour un PDF sans en-tête navigateur (URL, numéros de page), décochez **En-têtes et pieds de page** dans la fenêtre d'impression.
- Les templates à colonne latérale (**Sidebar**, **Nova**) ont des règles print dédiées : testez toujours sur plusieurs pages.

## Conventions

- Un dossier = un template ; pas d'édition manuelle de `dist/`.
- Logique partagée → `lib/helpers.js`, pas de duplication client/Node.
- Pas d'envoi de données CV vers un serveur.

---

[← README](../README.md) · [FAQ](../faq.html)
