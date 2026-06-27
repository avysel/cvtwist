# BON DE COMMANDE – SERVICES CVGen

---

**Prestataire**
[Ton nom / Raison sociale]
[Adresse]
SIRET : [XXXXXXXXXXXXXXX]
[Email] – [Téléphone]

**Client**
Raison sociale : ………………………………………
Adresse : ………………………………………
SIRET : ………………………………………
Signataire : ………………………………………

---

## Modèle choisi *(cocher une case)*

☐ **Modèle SaaS hébergé** — instance dédiée hébergée par le prestataire *(voir prestations 1 et 2)*

☐ **Modèle Licence self-hosted** — déploiement sur l'infrastructure du client *(voir prestations 3 et 4)*

---

## Prestations commandées

### Modèle SaaS hébergé

**1. Setup & Template (forfait one-shot)**
Déploiement d'une instance dédiée de l'application CVGen sur l'infrastructure du prestataire, configuration du sous-domaine client, restriction d'accès par plage IP fournie par le client, et création d'un template personnalisé aux couleurs et charte graphique du client (2 révisions incluses).

Pour démarrer la création du template, le client s'engage à fournir un cahier des charges aussi précis que possible : couleurs (codes hexadécimaux de préférence), typographies, disposition souhaitée des sections, logo en haute définition, et toute contrainte de charte graphique. La fourniture d'une maquette ou d'un exemple de rendu existant est fortement recommandée. À défaut de brief suffisant, le prestataire se réserve le droit de reporter le démarrage des travaux jusqu'à réception des éléments nécessaires. Les révisions demandées au-delà du brief initial validé pourront être facturées en option template additionnel (300 € HT).

**Montant : 800 € HT / 960 € TTC**
Paiement à la commande. Livraison sous 7 jours ouvrés à compter de la réception du brief complet et des plages IP du client.

---

**2. Abonnement mensuel**
Hébergement de l'instance dédiée, monitoring de disponibilité, support par email (réponse sous 48h ouvrées), mises à jour correctives et de sécurité.

**Montant : 150 € HT / 180 € TTC par mois**
Engagement minimum : 3 mois à compter de la date de livraison. La facturation est mensuelle dès le premier mois ; l'engagement minimum signifie qu'aucune résiliation ne peut intervenir avant l'échéance des 3 mois.
Résiliation par email avec accusé de réception, ou à défaut par courrier recommandé, avec un préavis de 30 jours.

---

### Modèle Licence self-hosted

**3. Template personnalisé (option)**
Création d'un template personnalisé aux couleurs et charte graphique du client (2 révisions incluses). Le déploiement est assuré par le client sur sa propre infrastructure. En l'absence de cette option, l'application est fournie avec le template standard par défaut de CVGen.

Pour démarrer la création du template, le client s'engage à fournir un cahier des charges aussi précis que possible : couleurs (codes hexadécimaux de préférence), typographies, disposition souhaitée des sections, logo en haute définition, et toute contrainte de charte graphique. La fourniture d'une maquette ou d'un exemple de rendu existant est fortement recommandée. À défaut de brief suffisant, le prestataire se réserve le droit de reporter le démarrage des travaux jusqu'à réception des éléments nécessaires. Les révisions demandées au-delà du brief initial validé pourront être facturées en option template additionnel (300 € HT).

**Montant : 300 € HT / 360 € TTC** *(one-shot, sur demande)*

---

**4. Licence annuelle**
Mise à disposition du build de l'application CVGen pour déploiement sur l'infrastructure du client. Inclut les mises à jour annuelles et le support par email (réponse sous 48h ouvrées) hors questions liées à l'infrastructure du client. Le client est seul responsable de l'hébergement, de la sécurité et de la disponibilité de son instance.

L'application étant une application front-end, le client reconnaît avoir accès au code source via son navigateur. Le client s'interdit formellement de décompiler, modifier, redistribuer, revendre ou utiliser le code de l'application pour d'autres entités que celle désignée au présent contrat. Toute violation de cette clause engage la responsabilité du client et entraîne la résiliation immédiate de la licence, sans remboursement.

**Montant : 1 200 € HT / 1 440 € TTC par an**
Paiement à la commande, renouvelable annuellement. En l'absence de résiliation 30 jours avant l'échéance, la licence est reconduite tacitement.

---

### Option commune aux deux modèles

**Template additionnel**
Création d'un template supplémentaire aux couleurs d'une entité ou business unit distincte (2 révisions incluses).

Pour démarrer la création du template, le client s'engage à fournir un cahier des charges aussi précis que possible : couleurs (codes hexadécimaux de préférence), typographies, disposition souhaitée des sections, logo en haute définition, et toute contrainte de charte graphique. La fourniture d'une maquette ou d'un exemple de rendu existant est fortement recommandée. À défaut de brief suffisant, le prestataire se réserve le droit de reporter le démarrage des travaux jusqu'à réception des éléments nécessaires.

**Montant : 300 € HT / 360 € TTC** *(par template, sur demande)*

---

## Conditions générales simplifiées

**Architecture & données**
L'application fonctionne entièrement côté navigateur (front-end vanilla JS) et repose sur le standard ouvert JSON Resume. Les données des consultants sont saisies et stockées au format JSON Resume, standard ouvert et portable. Le client est seul responsable de la sauvegarde et du stockage des fichiers JSON de ses consultants. Le prestataire fournit exclusivement une plateforme de rendu et de mise en forme (templating) et ne conserve aucune donnée sur ses serveurs. Toute perte de données JSON est de la responsabilité exclusive du client. Aucun outil de tracking ou de mesure d'audience n'est intégré à l'instance dédiée. Le prestataire n'intervient pas en qualité de sous-traitant au sens du RGPD, aucune donnée personnelle n'étant transmise ni stockée côté serveur.

**Accès et sécurité (modèle SaaS hébergé)**
En l'absence de backend, l'authentification native n'est pas disponible. L'accès à l'instance est restreint par plage IP : seules les adresses IP fournies par le client au moment du setup sont autorisées à accéder à l'instance. Toute modification de plage IP doit être communiquée au prestataire par email. Le client est responsable de la gestion et de la confidentialité de ses plages IP. Le prestataire ne peut être tenu responsable d'un accès non autorisé résultant d'une communication incorrecte des plages IP par le client.

**Accès et sécurité (modèle self-hosted)**
Le client est seul responsable de la sécurisation de son instance, de la gestion des accès et de la conformité de son infrastructure.

**Propriété du template**
Le template personnalisé créé pour le client est sa propriété exclusive dès règlement complet de la prestation correspondante. En cas de résiliation du contrat, le prestataire s'engage à livrer l'ensemble des fichiers sources du template au client dans un délai de 15 jours, sans frais supplémentaires.

**Propriété de l'application**
Le moteur applicatif CVGen, son code source et son architecture restent la propriété exclusive du prestataire. La licence self-hosted confère au client un droit d'usage de l'application sur sa propre infrastructure, sans transfert de propriété intellectuelle. L'architecture de l'application repose sur une séparation stricte entre les données (format JSON Resume, propriété du client), le template de rendu (propriété du client) et le moteur applicatif (propriété du prestataire).

**Disponibilité (modèle SaaS hébergé uniquement)**
Le prestataire s'engage à une disponibilité cible de 99 % mensuelle, mesurée via la page de statut de l'instance, accessible au client sur demande. En cas d'indisponibilité avérée dépassant ce seuil, le client peut demander un avoir prorata sur le mois concerné. Les maintenances planifiées, communiquées avec un préavis de 48h, sont exclues du calcul.

**Responsabilité**
Pour le modèle SaaS hébergé, la responsabilité du prestataire est limitée au montant total des sommes versées par le client au cours des 6 derniers mois précédant le sinistre. Pour le modèle self-hosted, la responsabilité du prestataire est limitée au montant de la dernière redevance annuelle de licence acquittée par le client.

**Fin de service (modèle SaaS hébergé)**
En cas de résiliation à l'initiative du client, le prestataire maintient l'instance active pendant 15 jours calendaires après la date effective de résiliation, afin de permettre au client de mettre à jour sa configuration DNS. Passé ce délai, l'instance est définitivement désactivée. Le prestataire livre les fichiers sources du template au client dans ce même délai de 15 jours, sans frais supplémentaires. Aucune donnée applicative n'est à restituer, aucune donnée n'étant stockée côté serveur.

En cas de cessation d'activité du prestataire, le client est informé par email avec un préavis minimum de 60 jours. Le prestataire livre les fichiers sources du template dans ce même délai et rembourse prorata temporis les jours d'abonnement non consommés.

**Fin de licence (modèle self-hosted)**
En cas de non-renouvellement ou de résiliation de la licence, le client s'engage à cesser tout usage de l'application et à supprimer le build de son infrastructure dans un délai de 15 jours. Les fichiers sources du template restent la propriété du client.

**Droit applicable**
Droit français. Tribunal compétent : [Ville du prestataire].

---

## Récapitulatif financier

### Modèle SaaS hébergé

| Poste | Montant HT | TVA (20 %) | Montant TTC | Échéance |
|---|---|---|---|---|
| Setup + Template | 800 € | 160 € | 960 € | À la commande |
| Abonnement mensuel | 150 € | 30 € | 180 € | Mensuel (min. 3 mois) |
| Option template additionnel | 300 € | 60 € | 360 € | Sur demande |

### Modèle Licence self-hosted

| Poste | Montant HT | TVA (20 %) | Montant TTC | Échéance |
|---|---|---|---|---|
| Template personnalisé (option) | 300 € | 60 € | 360 € | Sur demande |
| Licence annuelle | 1 200 € | 240 € | 1 440 € | À la commande, annuel |
| Option template additionnel | 300 € | 60 € | 360 € | Sur demande |

**Facturation**
Les prestations one-shot et la licence annuelle sont payables à la commande. L'abonnement mensuel (modèle SaaS) est facturé à réception de facture, payable par virement bancaire sous 30 jours à date de facture. Tout retard de paiement entraîne l'application de pénalités au taux légal en vigueur, ainsi qu'une indemnité forfaitaire de recouvrement de 40 € conformément à l'article L.441-10 du Code de commerce.

---

## Bon pour accord

Fait à ………………… le ………………………

**Le Client** *(signature + cachet)*

**Le Prestataire** *(signature)*
