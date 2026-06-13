# Contribuer

Merci de votre intérêt pour ce projet. Les contributions (corrections, templates, i18n, doc) sont les bienvenues.

## Avant de commencer

- Parcourez les [issues](https://github.com/avysel/cv-generator/issues) ou ouvrez-en une pour discuter d’un changement large.
- Restez dans le scope : **générateur 100 % client**, pas de backend ni envoi de données CV vers un serveur.
- Ne commitez **jamais** de JSON personnel (`data/resume-*.json`) ni de contenu dans `dist/` (dossier généré).

Setup local, scripts et déploiement : [DEVELOPERS.md](DEVELOPERS.md).

## Proposer une modification

1. Forkez le repo et créez une branche depuis `main`.
2. Développez et testez avec `npm run preview` (jamais `file://`).
3. Vérifiez que `npm run build` passe.
4. Ouvrez une **pull request** vers `main` avec une description claire (quoi / pourquoi / comment tester).

### Commits

[Conventional Commits](https://www.conventionalcommits.org/) en anglais, par ex. :

- `feat(templates): add Aurora layout`
- `fix(generator): form preview debounce`
- `docs: update create-template guide`

Une PR = un sujet cohérent. Privilégiez les diffs focalisés.

### Checklist PR

- [ ] `npm run build` OK
- [ ] Textes UI ajoutés ou modifiés → `i18n/fr.json` **et** `i18n/en.json`
- [ ] Pas de données perso, pas d’édition manuelle de `dist/`
- [ ] Nouveau template → miniature `.webp` incluse (voir ci-dessous)

## Ajouter un template

Guide complet : [docs/create-template.md](docs/create-template.md) · [EN](docs/create-template.en.md)

En bref :

1. Créez `templates/{id}/` (`id` court, minuscules, sans espaces).
2. Ajoutez `template.hbs` (HTML Handlebars complet) et `styles.css`.
3. Optionnel : `manifest.json` (`name`, `author`, `thumbnail`).
4. Partez de `templates/default/` ou d’un layout proche.
5. Réutilisez les helpers de [`lib/helpers.js`](lib/helpers.js) (`formatDateRange`, `companyMetaHtml`, `highlightHtml`, …) — ne pas dupliquer la logique.
6. Testez l’aperçu et **Impression / PDF** (plusieurs pages si mise en page en colonnes).
7. Lancez `npm run build` (ou `npm run thumbnails`) et **commitez** `thumbnail-{id}.webp`.

Le catalogue `templates/manifest.json` est régénéré au build ; ne l’éditez pas à la main.

## Conventions

- **Vanilla JS** (modules ES), Handlebars — pas de React/Vue/bundler sans accord préalable.
- Logique partagée client/Node → `lib/helpers.js`.
- Confirmations destructives → `public/confirm-dialog.js`.
- Scope minimal : suivez les patterns existants du fichier que vous touchez.

## Ce que nous n’acceptons généralement pas

- Dépendances lourdes non justifiées
- Collecte ou envoi de données CV vers un serveur
- Templates copiés sans licence claire ou contenu non original problématique
- Modifications de `localStorage` keys sans plan de migration

## Questions

Ouvrez une issue ou commentez une PR existante.
