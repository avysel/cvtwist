# Scaling — PRD SaaS & architecture cible

**Version** : 1.0  
**Date** : 10 juin 2026  
**Statut** : Draft

Ce document décrit l’évolution de CV Generator vers un produit SaaS, puis l’architecture technique visée : **backend robuste** et **refonte frontend en Vue.js**. Il remplace l’empilement actuel 100 % client statique pour les fonctionnalités payantes, tout en préservant un mode Free proche de l’existant.

---

## Partie 1 — PRD produit

### 1. Résumé exécutif

CV Generator est aujourd’hui un outil **100 % client** : JSON Resume → HTML → PDF, templates Handlebars embarqués, brouillon en `localStorage`. L’objectif est d’en faire un **produit SaaS** avec comptes, sauvegarde cloud, templates personnalisés et offre entreprise, tout en **conservant une version gratuite** proche de l’existant.

**Stack cible (produit)** :

- **Auth & données** : Supabase (magic link ; SSO pour entreprise)
- **Paiements** : Stripe (abonnements, webhooks de renouvellement)
- **Moteur de rendu** : inchangé dans l’esprit (`lib/resume/render.js`, `lib/resume/helpers.js`, format template actuel)
- **Application** : frontend Vue.js + backend API (voir Partie 2)

---

### 2. Contexte & contraintes actuelles

| Élément | État actuel |
|--------|-------------|
| Rendu | Handlebars + CSS injecté, helpers partagés Node/browser |
| Templates | `templates/{id}/` : `template.hbs`, `styles.css`, `manifest.json` optionnel |
| Persistance | `cv-generator-draft`, préférences locale/thème/mode éditeur |
| Déploiement | Statique via `dist/` (GitHub Pages) |
| Frontend | Vanilla JS (ES modules), pas de bundler |
| Confidentialité | Aucune donnée CV envoyée au serveur |

**Principe directeur** : le cœur métier (rendu, validation JSON Resume, format template) reste réutilisable ; on ajoute une couche compte + billing + stockage sans casser le mode gratuit.

---

### 3. Vision produit

Permettre à chacun de créer et maintenir ses CV professionnels, et aux entreprises d’imposer leur charte via des templates dédiés, avec un parcours gratuit sans friction et une montée en gamme par abonnement.

---

### 4. Personas

| Persona | Besoin | Offre |
|--------|--------|-------|
| **Visiteur** | Essayer sans compte | Free |
| **Pro** | Plusieurs CV, templates perso, sauvegarde durable | Abonnement individuel |
| **Admin entreprise** | Templates corporate, gestion des sièges | Abonnement entreprise |
| **Employé rattaché** | CV aux couleurs de l’employeur | Siège entreprise |

---

### 5. Modèles de compte

#### 5.1 Free (sans compte)

Comportement aligné sur l’app actuelle, avec deux changements :

1. **Templates** : catalogue public uniquement.
2. **Brouillon local** : `localStorage` conservé **72 h** depuis la dernière modification, puis purge automatique.

| Capacité | Free |
|----------|------|
| Compte | Non requis |
| CV sauvegardés | 0 (1 brouillon local éphémère) |
| Templates | Catalogue public |
| Templates perso / entreprise | Non |
| Export PDF | Oui |
| Durée brouillon | 72 h glissantes |

Implémentation suggérée : `cv-generator-draft` + `cv-generator-draft-expires-at`. À l’expiration → purge + notification i18n.

#### 5.2 Pro (compte individuel payant)

| Capacité | Pro (abonnement actif) |
|----------|------------------------|
| Auth | Magic link Supabase |
| CV | Création illimitée, sauvegarde cloud |
| Templates perso | Upload / gestion (format Handlebars actuel) |
| Templates catalogue | Oui |
| Templates entreprise | Non (sauf rattachement employé) |
| Lien de partage par CV | Oui (lecture + PDF pour les destinataires, stats visites/téléchargements) |

#### 5.3 Entreprise (compte organisation payant)

| Capacité | Enterprise (abonnement actif) |
|----------|-------------------------------|
| Auth admin | Magic link + **SSO** (SAML/OIDC via Supabase) |
| Templates entreprise | Upload, réservés à l’org |
| Employés | Invitation / rattachement compte |
| Templates visibles employé | **Uniquement** templates entreprise |
| Sièges | Palier Stripe : X employés inclus |
| Lien de partage par CV | Oui (même modèle que Pro pour chaque employé) |

#### 5.4 États d’abonnement

| État | Connexion | CV cloud | Templates perso / org | Liens de partage |
|------|-----------|----------|------------------------|------------------|
| **Actif** | Oui | Oui | Oui | Oui |
| **Expiré** | Oui | **Accès bloqué** (données conservées) | **Accès bloqué** | **Désactivés** (URL retourne page expirée) |
| **Jamais abonné** | Oui | Non | Non | Non |

Abonnement expiré : pas de perte de données, gel d’accès jusqu’au renouvellement. CTA vers Stripe Customer Portal. L’utilisateur peut repasser en mode Free.

---

### 6. Exigences fonctionnelles

#### 6.1 Authentification (Supabase)

| ID | Exigence | Priorité |
|----|----------|----------|
| AUTH-01 | Connexion / inscription par magic link uniquement | P0 |
| AUTH-02 | Session persistante | P0 |
| AUTH-03 | Déconnexion | P0 |
| AUTH-04 | À la 1ʳᵉ connexion : proposition d’importer le brouillon local | P1 |
| AUTH-05 | SSO entreprise (SAML 2.0 ou OIDC) pour domaines vérifiés | P1 |

Hors scope v1 : mot de passe, OAuth social.

#### 6.2 Gestion des CV

| ID | Exigence | Priorité |
|----|----------|----------|
| CV-01 | CRUD CV (titre, JSON Resume, template_id, locale) | P0 |
| CV-02 | Liste des CV de l’utilisateur | P0 |
| CV-03 | Duplication | P1 |
| CV-04 | Suppression avec confirmation | P0 |
| CV-05 | Free : 0 CV cloud ; Pro/Enterprise actif : illimité | P0 |
| CV-06 | Expiration : liste visible, édition bloquée | P0 |
| CV-07 | Chiffrement au repos + RLS | P0 |

#### 6.3 Templates personnalisés

Format inchangé :

```
{template_id}/
  template.hbs    # <style>{{{styles}}}</style> requis
  styles.css
  manifest.json   # optionnel : { "name", "author" }
```

| ID | Exigence | Priorité |
|----|----------|----------|
| TPL-01 | Upload zip ou 3 fichiers | P0 |
| TPL-02 | Validation : fichiers requis, compilation Handlebars test, helpers autorisés uniquement | P0 |
| TPL-03 | Sandbox : pas de `<script>` arbitraire | P0 |
| TPL-04 | Thumbnail généré serveur | P1 |
| TPL-05 | Templates Pro : scope `user_id` | P0 |
| TPL-06 | Templates Enterprise : scope `organization_id` | P0 |
| TPL-07 | Employé rattaché : galerie = templates org uniquement | P0 |
| TPL-08 | Admin org : CRUD + désactivation | P1 |

#### 6.4 Compte entreprise

| ID | Exigence | Priorité |
|----|----------|----------|
| ORG-01 | Création organisation (nom, slug, domaine email) | P0 |
| ORG-02 | Rôles owner / admin / member | P0 |
| ORG-03 | Invitation employé par email | P0 |
| ORG-04 | Compte Pro + membre org : en contexte org, templates org priment | P1 |
| ORG-05 | Révocation → retour selon abonnement individuel | P0 |
| ORG-06 | SSO : login `@company.com` → rattachement org | P1 |
| ORG-07 | Dashboard admin : membres / sièges consommés | P0 |

#### 6.5 Tarification & Stripe

| ID | Exigence | Priorité |
|----|----------|----------|
| BILL-01 | Abonnement mensuel Pro (1 utilisateur) | P0 |
| BILL-02 | Abonnement mensuel Enterprise par paliers (ex. 5 / 25 / 100 sièges) | P0 |
| BILL-03 | Stripe Checkout pour souscription initiale | P0 |
| BILL-04 | Stripe Customer Portal (carte, annulation, factures) | P0 |
| BILL-05 | Webhooks : `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed` | P0 |
| BILL-06 | Table `subscriptions` synchronisée via webhooks | P0 |
| BILL-07 | Grace period 3 jours après échec paiement | P1 |
| BILL-08 | Upgrade palier : prorata Stripe | P1 |
| BILL-09 | Sièges épuisés : blocage invitation ou upsell | P0 |

#### 6.6 Mode Free enrichi

| ID | Exigence | Priorité |
|----|----------|----------|
| FREE-01 | Aucun compte requis | P0 |
| FREE-02 | Templates = manifest public uniquement | P0 |
| FREE-03 | Expiration brouillon 72 h | P0 |
| FREE-04 | Bandeau « Créer un compte pour sauvegarder » | P1 |
| FREE-05 | À l’expiration : dialog + proposition import si connexion | P1 |

#### 6.7 Liens de partage (Pro / Enterprise actif)

Un utilisateur avec **abonnement actif** peut générer, par CV sauvegardé, un **lien de partage public** à envoyer à qui il souhaite (recruteur, client, réseau). Les destinataires **n’ont pas besoin de compte** : ils consultent le CV rendu dans le navigateur et peuvent **télécharger un PDF**. Le propriétaire voit des **statistiques** (visites et téléchargements) dans son espace.

| ID | Exigence | Priorité |
|----|----------|----------|
| SHR-01 | Activer / désactiver le partage par CV | P0 |
| SHR-02 | URL publique opaque (token non devinable, ex. UUID v4) | P0 |
| SHR-03 | Page publique : aperçu HTML (même rendu que l’éditeur) | P0 |
| SHR-04 | Bouton « Télécharger PDF » côté destinataire (génération client ou serveur) | P0 |
| SHR-05 | Pas d’édition ni d’accès au JSON pour le destinataire | P0 |
| SHR-06 | Stats propriétaire : nombre de visites, nombre de téléchargements PDF, dernière activité | P1 |
| SHR-07 | Détail optionnel : historique des événements (date, type visite/PDF) | P2 |
| SHR-08 | Révoquer ou régénérer le lien (invalidation de l’ancien token) | P1 |
| SHR-09 | Abonnement expiré : liens inactifs, message neutre côté public | P0 |
| SHR-10 | Pas de référencement (noindex) sur les pages de partage | P1 |
| SHR-11 | Rate limiting sur les URLs publiques | P0 |

**Règles produit** :

- Réservé aux comptes **Pro** ou **Enterprise** avec abonnement **actif** (siège org inclus).
- Un CV = au plus un lien actif à la fois (régénération possible).
- Les stats sont visibles uniquement par le propriétaire du CV (et admins org si politique future — hors scope v1).
- Le destinataire ne voit que la **version figée** au moment du partage ou la **dernière version publiée** (choix produit : **snapshot à la publication** recommandé pour éviter les fuites involontaires lors d’éditions ultérieures — voir Q7).

---

### 7. Modèle de données & intégrations

#### 7.1 Schéma Postgres (Supabase)

```sql
profiles (id, email, display_name, created_at)

organizations (id, name, slug, domain, sso_provider_id, seat_limit, created_at)
organization_members (org_id, user_id, role, joined_at)

resumes (id, user_id, title, data jsonb, template_id, locale, updated_at)

templates (
  id, owner_type ('user'|'organization'), owner_id,
  slug, name, storage_path, is_active, created_at
)

subscriptions (
  id, stripe_customer_id, stripe_subscription_id,
  owner_type ('user'|'organization'), owner_id,
  plan, status, current_period_end
)

resume_shares (
  id, resume_id, token, is_active,
  snapshot_data jsonb,        -- copie JSON Resume au moment de l'activation
  snapshot_template_id, snapshot_locale,
  published_at, revoked_at
)

share_events (
  id, share_id, event_type ('view'|'pdf_download'),
  occurred_at, user_agent_hash, country_code  -- pas d'IP brute (RGPD)
)
```

**RLS** :

- `resumes` : accès si `auth.uid() = user_id` et abonnement actif (ou siège org actif).
- `templates` : lecture si owner = user ou membre de l’org owner.
- `resume_shares` : CRUD par le propriétaire du `resume_id` ; lecture publique du rendu via token **sans** auth (Edge Function ou route dédiée avec vérif token + abonnement actif).
- `share_events` : insertion anonyme côté public ; lecture agrégée par le propriétaire du share.

#### 7.2 Stripe ↔ Supabase

1. Checkout avec `metadata: { owner_type, owner_id, plan }`
2. Webhooks → mise à jour `subscriptions` (idempotence par `event.id`)
3. `subscription.deleted` → statut expiré → blocage API
4. Customer Portal lié au `stripe_customer_id`

#### 7.3 SSO entreprise

Supabase Auth SAML 2.0 ou OIDC. Mapping domaine email → organisation. Premier login SSO avec invitation préalable ou auto-join si domaine vérifié (policy admin).

---

### 8. Parcours utilisateur clés

**Free → Pro** : travail en local → CTA sauvegarde → magic link → import brouillon optionnel → Stripe Checkout → dashboard.

**Admin entreprise** : création org + palier → Checkout → upload template → invitations → employés voient uniquement templates org.

**Expiration** : bandeau à la connexion → édition bloquée → CTA renouvellement → bascule mode Free possible.

**Partage d’un CV** : depuis le dashboard → activer le lien → copier l’URL → envoi (email, LinkedIn, etc.) → le destinataire ouvre `/s/{token}`, consulte le CV → télécharge le PDF si besoin → le propriétaire consulte visites / téléchargements dans la fiche du CV.

---

### 9. Exigences non fonctionnelles

| Domaine | Cible |
|---------|-------|
| RGPD | Hébergement UE, DPA, export/suppression compte |
| Sécurité | RLS strict, templates non exécutables, rate limiting upload, **tokens de partage opaques + révocation** |
| Perf | Preview < 2 s (rendu côté client) |
| i18n | fr + en pour toute UI SaaS |
| Rétrocompat | Route publique Free conservée (sous-domaine ou chemin dédié) |
| Outillage | Dernières versions stables à l’init dev (voir §9.1) |

#### 9.1 Politique de versions (initialisation Cloud)

Lors du **démarrage et de la réinitialisation** de l’environnement de développement Cloud (`apps/web`, `apps/api`, monorepo, CI), utiliser la **toute dernière version** des outils et dépendances du stack cible :

- **Runtime** : Node.js (aligné ou supérieur à la LTS active du repo)
- **Framework** : Vue 3, Vite, Vue Router, Pinia, vue-i18n (dernières stables)
- **Backend** : Supabase CLI / client, SDK Stripe, framework API retenu (Hono, Fastify, etc.)
- **Qualité** : Vitest, ESLint, TypeScript (si adopté), outils de build et déploiement (Docker, GitHub Actions)

**Règle par défaut** : préférer la version la plus récente publiée et documentée au moment de l’init, puis figer via `package-lock.json` / images Docker / matrices CI.

**Seule exception** : une lib est **incompatible** avec la version majeure du framework retenu (ex. plugin Vite, driver Supabase, adapter Vue), et la documentation officielle ou l’écosystème recommande explicitement de **rester sur la dernière version mineure/patch compatible** — dans ce cas, documenter le choix dans le README dev ou `DEVELOPERS.md` (paquet, version retenue, lien issue/CHANGELOG, date de revue).

Hors scope : chasse aux mises à jour en continu en production ; cette politique s’applique à l’**init** et aux **remontées majeures** planifiées du stack (ex. passage Node 24 → 26), pas à chaque `npm update` quotidien.

---

### 10. Coexistence avec l’open-source

Le dépôt peut continuer à publier le **générateur statique Free** (build `dist/` actuel). Les templates communautaires restent contribuables via PR GitHub ; les templates Pro/Enterprise sont **privés** (Supabase Storage). Le package `@cv-generator/core` (ex-`lib/`) devient la source de vérité partagée entre le site Free, l’app Vue et le backend.

---

### 11. Risques & questions ouvertes

| # | Sujet | Recommandation |
|---|--------|----------------|
| Q1 | Employé membre org garde-t-il son Pro personnel ? | Oui ; contexte org = templates org seulement |
| Q2 | Export JSON autorisé à l’expiration ? | Oui |
| Q3 | Catalogue public visible pour employés org ? | Non par défaut |
| Q4 | Hébergement | Frontend Vue (CDN) + API (Supabase Edge Functions ou service Node) |
| Q5 | Limites taille | 500 Ko JSON, 2 Mo zip template |
| Q6 | Multi-org pour un employé | Hors scope v1 |
| Q7 | Lien de partage : snapshot ou live ? | **Snapshot** à l’activation ; bouton « Republier » pour mettre à jour |

---

### 12. Hors scope v1

Collaboration temps réel, ATS, API publique tierce, application mobile native, facturation annuelle, white-label complet.

---

## Partie 2 — Architecture cible : backend + Vue.js

L’ajout de comptes, billing, stockage cloud et SSO ne se fait pas proprement en étendant le monolithe statique actuel (`public/generator.js`, ~15 modules ES sans bundler). La refonte vise une **architecture en couches** : noyau partagé, API backend, SPA Vue.

### 13. Pourquoi changer d’architecture

| Limite actuelle | Impact SaaS |
|-----------------|-------------|
| Pas de backend | Impossible webhooks Stripe, validation upload, quotas |
| `localStorage` seul | Pas de sync multi-appareils, pas de politique 72 h centralisée |
| Vanilla JS sans bundler | Complexité UI (dashboard, auth, billing, org admin) difficile à maintenir |
| Handlebars CDN + `lib/` importé à la main | Duplication client/serveur fragile à mesure que les surfaces se multiplient |
| Déploiement `dist/` unique | Free et SaaS ont des besoins de build et de config différents |

**Objectif** : une base **testable**, **typée** (progressivement), **déployable** en plusieurs artefacts (Free statique, app SaaS, workers API).

---

### 14. Vue d’ensemble

```
┌─────────────────────────────────────────────────────────────────┐
│  apps/web (Vue 3 + Vite)                                        │
│  - Routes : /, /app, /app/cvs, /app/templates, /org, /billing, /s/:token │
│  - Pinia (état), vue-i18n, @supabase/supabase-js                │
│  - Rendu preview : @cv-generator/core (browser)                 │
└───────────────┬─────────────────────────────┬───────────────────┘
                │ REST / Supabase client       │
                ▼                              ▼
┌───────────────────────────┐    ┌────────────────────────────────┐
│  Supabase                 │    │  apps/api (backend)            │
│  - Auth (magic link, SSO) │    │  - Stripe webhooks             │
│  - Postgres + RLS         │    │  - Validation templates        │
│  - Storage (templates)    │    │  - Thumbnails (Puppeteer)      │
│  - Realtime (optionnel)   │    │  - Invitations org, quotas     │
└───────────────────────────┘    └────────────────────────────────┘
                │
                ▼
┌───────────────────────────┐
│  packages/core            │
│  - render.js, helpers.js  │
│  - validate.js, resume-form │
│  - print-utils.js         │
└───────────────────────────┘
```

**Rendu PDF / preview** : reste **dans le navigateur** (confidentialité, latence). Le backend ne reçoit le JSON CV que pour **persistance** et **export optionnel** — jamais pour le flux d’impression standard.

---

### 15. Monorepo proposé

```
cv-generator/
├── apps/
│   ├── web/              # Vue 3 SPA (produit SaaS + mode Free intégré)
│   └── api/              # Backend Node (Hono ou Fastify) ou Supabase Edge Functions
├── packages/
│   └── core/             # Extraction de lib/ (render, helpers, validate, resume-form)
├── templates/            # Catalogue public (inchangé, versionné)
├── i18n/                 # Labels CV + clés UI (partagées ou dupliquées vers vue-i18n)
├── docs/
│   └── scaling.md        # Ce document
└── legacy/               # Option : conserver build statique actuel le temps de la migration
```

Le build GitHub Pages actuel peut survivre temporairement comme **artefact Free** généré depuis `apps/web` (route `/` publique) ou comme branche `legacy` jusqu’à parité fonctionnelle.

---

### 16. Frontend Vue.js

#### 16.1 Stack

| Choix | Justification |
|-------|---------------|
| **Vue 3** | Composition API, écosystème mature, courbe d’apprentissage raisonnable |
| **Vite** | Build rapide, code splitting, compatible ESM |
| **Pinia** | État global : session, CV courant, abonnement, org active |
| **Vue Router** | Routes publiques vs `/app/*` protégées |
| **@supabase/supabase-js** | Auth magic link, requêtes RLS, storage |
| **vue-i18n** | fr / en (reprise des clés `tool.*` existantes) |

Pas de Nuxt en v1 : pas de besoin SEO fort sur l’éditeur (pages marketing/FAQ peuvent rester SSG ou routes Vue légères).

#### 16.2 Découpage applicatif

| Zone | Composants / vues |
|------|-------------------|
| **Public** | Landing, FAQ, guide template, générateur Free |
| **Auth** | Login magic link, callback, onboarding import brouillon |
| **App** | Dashboard CV, éditeur JSON/form, galerie templates, preview, print, **partage & stats** |
| **Public share** | Page `/s/:token` : aperçu CV + téléchargement PDF (sans compte) |
| **Templates** | Upload, liste, preview, suppression |
| **Billing** | Plans, redirection Checkout, retour, portail Stripe |
| **Org** | Création org, invitations, membres, templates entreprise, SSO config |

#### 16.3 Migration depuis le code actuel

| Module actuel | Destination Vue |
|---------------|-----------------|
| `public/generator.js` | `views/EditorView.vue` + composables `useResume`, `usePreview` |
| `public/form-editor.js` | `components/editor/FormEditor.vue` |
| `public/template-gallery.js` | `components/templates/TemplateGallery.vue` |
| `public/shell.js` | `layouts/AppLayout.vue`, `layouts/PublicLayout.vue` |
| `public/landing.js` | `views/LandingView.vue` |
| `public/confirm-dialog.js` | `components/ui/ConfirmDialog.vue` |
| `public/theme.js` | composable `useTheme` + Pinia |
| `lib/resume/render.js`, `lib/resume/helpers.js` | `packages/core` (import direct, pas de réécriture Handlebars) |

**Éditeur JSON** : conserver CodeMirror ou équivalent via wrapper Vue (`@codemirror/view`).

**Handlebars** : toujours chargé côté client pour la preview ; `packages/core` exporte `renderResume` identique au `lib/resume/render.js` actuel.

#### 16.4 Mode Free dans la SPA

Une seule app Vue avec **feature flags** par route :

- `/` : pas d’auth requise, templates catalogue, draft local 72 h (`localStorage` + `draftExpiresAt`)
- `/app/*` : auth requise, API cloud, templates perso/org selon abonnement

Évite de maintenir deux codebases frontend.

---

### 17. Backend API

#### 17.1 Responsabilités (hors Supabase direct)

Opérations qui **ne doivent pas** être confiées au seul client :

| Endpoint / worker | Rôle |
|-------------------|------|
| `POST /webhooks/stripe` | Vérification signature, idempotence, sync `subscriptions` |
| `POST /templates/validate` | Compile HBS test, scan sécurité, limite taille |
| `POST /templates/:id/thumbnail` | Génération WebP (Puppeteer headless) |
| `POST /organizations/invite` | Email invitation, vérification sièges disponibles |
| `GET /me/entitlements` | Agrégation statut abonnement + org + quotas (cache court) |
| `POST /shares` | Créer / activer un lien (snapshot JSON + template) |
| `DELETE /shares/:id` | Révoquer un lien |
| `GET /shares/:id/stats` | Agrégats visites / PDF pour le propriétaire |
| `GET /public/shares/:token` | Rendu HTML + vérif token (ou route Vue SSR légère) |
| `POST /public/shares/:token/events` | Enregistrer visite ou téléchargement PDF |

Les CRUD CV/templates **peuvent** passer par Supabase client + RLS si les policies sont complètes ; l’API backend intervient pour la logique métier transverse et les secrets.

#### 17.2 Option d’implémentation

| Option | Avantages | Inconvénients |
|--------|-----------|---------------|
| **Supabase Edge Functions** (Deno) | Colocalisé auth/DB, déploiement simple | Puppeteer thumbnails plus difficile |
| **Service Node** (Fly.io / Railway) | Puppeteer natif, long-running OK | Infra supplémentaire à opérer |
| **Hybride** | Edge pour webhooks Stripe + CRUD léger ; Node pour thumbnails | Deux runtimes |

**Recommandation** : hybride — Edge Functions pour Stripe et invitations ; worker Node minimal pour thumbnails et validation lourde.

#### 17.3 Authentification API

- Requêtes browser : JWT Supabase (`Authorization: Bearer <access_token>`)
- Webhooks Stripe : secret partagé, pas de JWT
- RLS Postgres : première ligne de défense ; l’API vérifie `entitlements` pour opérations sensibles (upload template org, invitation)

---

### 18. Package `@cv-generator/core`

Extraction de `lib/` sans changement de comportement :

```
packages/core/
├── src/
│   ├── render.js
│   ├── helpers.js
│   ├── validate.js
│   ├── resume-form.js
│   └── print-utils.js
├── package.json        # "type": "module", exports
└── tests/              # Vitest : helpers, validate, render snapshot
```

Consommé par :

- `apps/web` (bundlé par Vite)
- `apps/api` (validation template, thumbnails)
- Script CLI thumbnails (remplace `lib/templates/generate-thumbnails.mjs` progressivement)

Les **templates publics** restent dans `templates/` ; les templates uploadés en Storage Supabase avec la même structure de fichiers.

---

### 19. Déploiement

| Artefact | Cible | Notes |
|----------|-------|-------|
| `apps/web` build | Cloudflare Pages / Vercel | SPA, rewrite vers `index.html` |
| `apps/api` | Fly.io / Supabase Functions | Variables : Stripe, Supabase service role |
| Supabase | Projet EU | Auth, DB, Storage, SSO |
| Templates publics | CDN ou inclus dans build web | Manifest généré au build |
| Site Free legacy (temporaire) | GitHub Pages `dist/` | Jusqu’à parité Vue |

Variables d’environnement distinctes : `VITE_SUPABASE_URL`, `VITE_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, etc.

---

### 20. Stratégie de migration

Migration **incrémentale**, pas big-bang :

0. **Init stack Cloud** : vérifier et installer les **dernières versions** des outils (§9.1) ; documenter toute exception de compatibilité.
1. **Extraire `packages/core`** depuis `lib/` ; tests Vitest sur helpers/render.
2. **Scaffold `apps/web`** Vue + Vite ; porter landing + générateur Free (parité avec `generator.js`).
3. **Intégrer Supabase Auth** ; dashboard CV minimal.
4. **Stripe** : Checkout + webhooks + garde-fous UI (éditeur verrouillé si expiré).
5. **Upload templates** + validation API.
6. **Liens de partage** : activation, page publique, stats, révocation.
7. **Module org** : invitations, templates entreprise, restriction galerie.
8. **SSO** entreprise.
9. **Retirer** le build statique legacy quand la route Free Vue est stable.

À chaque étape, le site en production reste utilisable (feature flags, sous-domaine `beta.` si besoin).

---

### 21. Ce qui ne change pas

- Format **JSON Resume** et schéma de validation
- Format **template** Handlebars (`template.hbs`, `styles.css`, `manifest.json`)
- Catalogue **helpers** Handlebars (`lib/resume/helpers.js` → core)
- Flux **impression PDF** côté client (`print-utils`)
- Contribution **templates open-source** via PR sur `templates/`
- Locales **fr** et **en**

---

### 22. Anti-patterns à éviter

- Réécrire le moteur Handlebars ou les helpers en Vue (garder `packages/core`)
- Envoyer le JSON CV au backend pour chaque frappe clavier (debounce save cloud uniquement)
- Mélanger logique Stripe dans le frontend au-delà de Checkout/Portal
- Casser le mode Free en imposant un compte par défaut
- Dupliquer les labels i18n sans source unique (script de sync `i18n/*.json` → `vue-i18n`)

---

## Références

- [DEVELOPERS.md](../DEVELOPERS.md) — architecture actuelle
- [CREATE-TEMPLATE.md](../CREATE-TEMPLATE.md) — format template
- [AGENTS.md](../AGENTS.md) — conventions repo
