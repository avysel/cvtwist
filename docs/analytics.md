# Analytics (GA4)

Mesure d’usage **côté client**. Aucune donnée de CV n’est envoyée : seulement l’id de template et la locale UI.

## Activation

`src/config/site.json` → `googleAnalyticsId` (`G-…`).

- Vide = gtag non injecté, aucun hit.
- **Aucun hit** (pageview ni événement) sur `localhost`, `127.0.0.1`, `[::1]`, `192.168.x.x`, `sslip.io` / `*.sslip.io`. Liste unique : `isLocalAnalyticsHost` dans `src/lib/analytics/analytics.js` (injection gtag + `trackEvent`).
- Injection : `<!-- cv-common-head -->`, pas de `gtag` en dur dans les HTML.

## Événements

Code : `src/lib/analytics/analytics.js`. Appels : `src/client/generator/generator.js`.

| Événement | Quand | Paramètres |
|-----------|--------|------------|
| `view_template` | Template réellement chargé (boot, ou après un choix) | `template_id`, `locale` |
| `select_template` | Choix utilisateur (galerie ou `<select>`) | `template_id`, `locale` |
| `print_cv` | Clic Imprimer / PDF | `template_id`, `locale` |
| `download_html` | Téléchargement HTML | `template_id`, `locale` |

`view_template` au boot couvre le défaut, `?template=` et `localStorage`. `select_template` sans export = exploration. Pour « quel template sert vraiment », croiser avec `print_cv` / `download_html`.

Si `gtag` est absent ou si l’hôte est local / LAN / sslip, les appels sont no-op.

## Lire ça dans GA4

1. **Rapports → Engagement → Événements**.
2. Enregistrer les dimensions (Admin → Définitions personnalisées), sinon elles n’apparaissent pas dans les rapports standard :

| Dimension | Paramètre d’événement | Portée |
|-----------|------------------------|--------|
| Template ID | `template_id` | Événement |
| Locale | `locale` | Événement |

3. Explorer `print_cv` (ou `download_html`) ventilé par Template ID.

Les hits peuvent mettre quelques minutes ; Realtime sert à valider un clic.

## Hors périmètre

Pas de JSON Resume, nom, e-mail, HTML du CV. Pas d’événement LaTeX / JSON (export indépendant du template HTML, ou donnée brute).

`page_title` n’est jamais lu sur `document.title` (qui contient le nom pendant l’impression) : le snippet gtag le fixe via `gtag('set')` au `<title>` statique de la page (sinon `site.json → title`), puis `applySeo` le met à jour avec le titre i18n (`setAnalyticsPageTitle`). Ne jamais lui passer de donnée de CV.

`?template=` passe par `history.replaceState` : ça ne crée **pas** de pageview GA tout seul.
