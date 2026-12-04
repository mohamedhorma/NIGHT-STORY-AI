# NIGHT STORY AI 🌙

> **Every challenge has a story. Let AI tell yours.**
> Plateforme de *making-of* automatisé pour le défi **CAPCOD – Nuit de l'Info**.

Pendant le hackathon, l'équipe journalise ce qui se passe (idées, bugs, corrections, victoires, moments drôles, photos, vidéos). NIGHT STORY AI en fait une histoire : récits, posts Instagram / TikTok / LinkedIn / X, vidéos récapitulatives 9:16 · 1:1 · 16:9, une chronologie en direct et une page publique que la communauté peut suivre.

**Règle de fidélité :** l'IA ne raconte que des faits enregistrés. Chaque sortie doit citer les identifiants des événements utilisés ; une sortie qui cite un événement inexistant est rejetée. Rien n'est publié sans validation humaine.

**Livrables du défi :** [DEMARCHE.md](DEMARCHE.md) (travail effectué, ajustements, itérations) · [PUBLICATIONS.md](PUBLICATIONS.md) (posts et script de reel prêts à publier).

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Stack](#stack)
3. [Installation locale](#installation-locale)
4. [Configuration Supabase](#configuration-supabase)
5. [Données de démonstration](#données-de-démonstration)
6. [Déploiement Vercel](#déploiement-vercel)
7. [Rendu vidéo MP4 côté serveur](#rendu-vidéo-mp4-côté-serveur)
8. [Architecture](#architecture)
9. [Sécurité](#sécurité)
10. [Tests](#tests)
11. [Limites connues](#limites-connues)

---

## Fonctionnalités

| Module | Où | Ce que ça fait |
|---|---|---|
| A · Landing | `/` | Hero, animation « événement → IA → post » (marquée *Illustration*), statistiques **réelles** (données démo exclues), galerie des dernières photos attachées à des événements publics (chargées depuis la base, chacune renvoie vers son événement), CTA *Start your story* / *Explore the live story*. |
| B · Équipe | `/dashboard/team` | Créer ou rejoindre une équipe (code d'invitation), logo, description, projet, objectifs, progression, membres, rôles (owner/admin/member), responsabilités. |
| C · Live Activity | `/dashboard/activity`, `/dashboard/activity/quick` | 11 catégories d'événements, titre, description, auteur, date/heure, importance (1–4), photos/vidéos/captures (upload direct vers Supabase Storage), visibilité publique/privée. Page mobile avec appareil photo et manifeste PWA. Toutes les images d'un événement s'affichent en vignettes ; sans image, l'icône de la catégorie sert de substitut. |
| D · AI Storyteller | `/dashboard/storyteller` | 7 types de récit × 6 styles (professionnel, cinématographique, humoristique, inspirant, technologique, documentaire). Brouillon → édition → approbation → publication sur la page publique. Export `.md`. |
| E · Content Studio | `/dashboard/content` | Instagram (post/story/reel), TikTok (script), LinkedIn (post/progression/réalisations), X (post/thread). Titre, description, texte, hashtags, CTA, visuel. Modèles graphiques personnalisables (dégradé, emoji, titre, photo) exportés en PNG via Canvas aux bonnes dimensions. |
| F · Video Studio | `/dashboard/video` | Sélection d'événements, scénario IA (ou déterministe sans IA), timeline éditable (titres, sous-titres, durée, ordre), aperçu **Remotion Player**, musique libre de droits, voix off (si TTS configuré), sous-titres `.vtt`, export navigateur (Canvas + MediaRecorder) et rendu MP4 serveur (Remotion + FFmpeg). |
| G · Timeline | `/dashboard/timeline`, `/dashboard/timeline/[id]` | Chronologie animée groupée par jour, mise à jour en temps réel (Supabase Realtime), page par événement avec médias, contenus liés, réactions, commentaires, navigation précédent/suivant. Bouton *Add photos or videos* pour joindre des médias à un événement existant. |
| H · Communauté | `/explore`, `/dashboard/community`, `/teams/[slug]` | Moments clés de la nuit (événements publics d'importance « Critical », avec leurs photos), publications approuvées, découverte des équipes publiques, réactions, commentaires, partage, page publique par équipe. Seules les interactions réellement enregistrées sont affichées. |
| I · Analytics | `/dashboard/analytics` | Événements, tâches, features, bugs trouvés/corrigés, publications, récits, vidéos, temps écoulé, activité par heure / catégorie / membre, progression. |
| J · Automation Center | `/dashboard/settings` | Brouillons automatiques sur événements surveillés (catégories + importance minimale), résumé périodique, style par défaut, formats, notifications, état de chaque intégration. |
| Interface | partout | Mode clair / sombre (bouton soleil-lune, choix mémorisé, suit le système à la première visite). Icônes au trait (Lucide) pour les catégories, réactions et écrans vides. |

### Le pipeline événementiel (spec §7)

```
Enregistrer l'événement ─► revalider la timeline ─► (after()) règles d'automatisation
   ─► récit IA de l'événement ─► brouillon de post au format préféré
   ─► statut "draft" (validation humaine obligatoire) ─► notification équipe
   ─► statistiques recalculées à la lecture
```

* **Limitation des appels IA** : fenêtre glissante par équipe (`AI_RATE_LIMIT_PER_HOUR`, table `ai_requests`).
* **Anti-doublons** : hash SHA-256 des entrées (type, style, contenu des événements). Même demande ⇒ réutilisation du résultat existant ; une même génération en cours est bloquée par un index unique partiel.
* **Erreurs** : messages clairs (clé invalide, quota du fournisseur, sortie non conforme, sortie non fidèle) ; l'automatisation ne fait jamais échouer l'enregistrement d'un événement.

## Stack

* **Frontend** : Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, composants style shadcn/ui (`src/components/ui`), Framer Motion, Lucide.
* **Backend** : Server Actions + Route Handler, Supabase (PostgreSQL, Auth, Storage, Realtime), RLS.
* **IA** : interface `AIProvider` (`src/lib/ai/provider.ts`), implémentation OpenAI (texte JSON + TTS). Ajouter un fournisseur = une classe + un `case`.
* **Multimédia** : Remotion (composition `src/remotion`, Player pour l'aperçu, renderer + FFmpeg embarqué pour le MP4), Canvas (visuels PNG et export vidéo navigateur), Web Audio (mixage musique + voix).
* **Tests** : Vitest.

## Installation locale

Prérequis : Node ≥ 20, un projet Supabase (gratuit), une clé OpenAI (optionnelle).

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                  # http://localhost:3000
```

Sans `.env.local`, l'application démarre quand même : chaque fonction qui dépend d'un service externe affiche un état **« Configuration required »** au lieu de simuler une intégration.

| Variable | Obligatoire | Rôle |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | oui | Base, auth, stockage, temps réel |
| `OPENAI_API_KEY` | pour l'IA | Récits, posts, scripts vidéo |
| `OPENAI_MODEL` | non (`gpt-4o-mini`) | Modèle de texte |
| `OPENAI_TTS_VOICE` | non | Active la voix off (ex. `alloy`) |
| `AI_RATE_LIMIT_PER_HOUR` | non (30) | Générations IA max par équipe et par heure |
| `SUPABASE_SERVICE_ROLE_KEY` | non | Uniquement pour `npm run render:video` (machine locale) |
| `NEXT_PUBLIC_SITE_URL` | non | URL publique (liens de confirmation e-mail, métadonnées) |

## Configuration Supabase

1. Créer un projet sur [supabase.com](https://supabase.com).
2. **SQL Editor** → coller et exécuter `supabase/migrations/0001_schema.sql`. Il crée les tables, index, enums, fonctions RPC, triggers de notification, politiques RLS, le bucket privé `media` et ses politiques, la publication Realtime et les modèles graphiques globaux.
   Puis exécuter `supabase/migrations/0002_grants.sql` : il donne aux rôles `anon` / `authenticated` l'accès aux tables via l'API (les projets Supabase récents ne le font plus automatiquement ; RLS continue de filtrer les lignes). Vérifier avec `npm run check:db`.
3. **Authentication → URL Configuration** : *Site URL* = votre URL, ajouter `https://votre-domaine/auth/callback` aux *Redirect URLs*. Pour une démo rapide, vous pouvez désactiver *Confirm email*.
4. Copier l'URL et la clé `anon` dans `.env.local`.

Une image n'est jamais codée en dur : le fichier est dans le bucket privé `media`, et une ligne de `activity_media` le relie à son événement (`activity_id`). Les pages demandent des URLs signées (1 h) selon les droits du visiteur.

Tables : `users`, `teams`, `team_members`, `projects`, `activities`, `activity_media`, `ai_stories`, `generated_posts`, `generated_videos`, `templates`, `comments`, `reactions`, `automation_settings`, `notifications`, `ai_requests`.

## Données de démonstration

`supabase/seed.sql` crée **une** équipe clairement identifiée : `[DEMO] Team Nocturne` (`is_demo = true`), avec 3 membres « (demo) » et 10 événements. Elle porte un badge **DEMO** partout dans l'interface et est **exclue des statistiques** de la page d'accueil. Suppression : `delete from public.teams where is_demo;`

### Journal de nuit fictif (développement)

Pour montrer l'outil avec une nuit complète, deux imports **fictifs** existent. Ils écrivent dans une équipe réelle, sans badge DEMO : à n'utiliser que pour une démonstration, et à signaler comme tels.

| Quoi | Comment | Retrait |
|---|---|---|
| 47 événements du 3 déc. 16 h 39 au 4 déc. 8 h 15 pour l'équipe `PHANTOM.exe` | `node scripts/seed-night.mjs` (clé `SUPABASE_SERVICE_ROLE_KEY` avec droits sur `teams` et `activities`) | `node scripts/seed-night.mjs --undo` |
| Récits, posts, scénarios vidéo, commentaires, réactions liés à ces événements, fiche projet | *Settings → Demo data → Import night content* (propriétaire ou admin, hors production ; écrit avec la session connectée) | *Remove it* dans la même carte |

Le contenu du second import est dans `src/lib/seed/night-content.json`.

> Les projets Supabase récents ne donnent aucun droit sur les tables au rôle `service_role`. Si un script répond « permission denied », accorder les droits table par table, par exemple : `grant select, insert, update, delete on public.activities to service_role;`

Les statistiques de production ne contiennent jamais de données fictives.

## Déploiement Vercel

1. Pousser le dépôt sur GitHub, puis **Vercel → Add New Project** → importer le dépôt (preset Next.js détecté automatiquement).
2. **Settings → Environment Variables** : ajouter les variables ci-dessus (sauf `SUPABASE_SERVICE_ROLE_KEY`, inutile sur Vercel).
3. Déployer. Mettre l'URL Vercel dans *Site URL* / *Redirect URLs* de Supabase et dans `NEXT_PUBLIC_SITE_URL`.

Les médias sont envoyés **directement du navigateur vers Supabase Storage** (les politiques de stockage vérifient l'appartenance à l'équipe) : la limite de 4,5 Mo du corps des requêtes Vercel ne s'applique donc pas aux photos et vidéos.

## Rendu vidéo MP4 côté serveur

L'export intégré au Video Studio fonctionne partout (navigateur, en temps réel, MP4 ou WebM selon le navigateur). Pour un MP4 H.264 de qualité finale via **Remotion + FFmpeg** (FFmpeg est fourni par Remotion, aucune installation système requise) :

```bash
# .env.local doit contenir NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY
npm run render:video -- <id-de-la-video>            # → renders/<id>.mp4
npm run render:video -- <id-de-la-video> --upload   # + envoi dans Storage
```

L'identifiant de la vidéo est celui de la ligne `generated_videos`. Au premier lancement, Remotion télécharge un Chrome headless (~130 Mo).

Musique : `public/music/*.wav`, générée par `node scripts/generate-music.mjs` (synthèse procédurale, CC0).

## Architecture

```
src/
├─ app/
│  ├─ page.tsx                 Landing
│  ├─ login, signup, auth/callback
│  ├─ explore, teams/[slug]    Pages publiques
│  ├─ dashboard/…              10 sections de la sidebar
│  └─ actions/                 Server Actions (auth, team, activity, ai, video, community, settings, seed)
├─ components/                 ui/ (design system), dashboard/, activity/, ai/, content/, video/, timeline/, community/, …
│  ├─ category-icon.tsx        icône par catégorie et par réaction
│  ├─ theme-toggle.tsx         bascule clair / sombre
│  └─ activity/media-thumbs.tsx vignettes des médias d'un événement + substituts
├─ lib/
│  ├─ ai/                      provider (interface), providers/openai, prompts, grounding (fidélité, hash, quotas), service
│  ├─ supabase/                clients serveur / navigateur / proxy
│  ├─ automation*.ts           règles + pipeline événementiel
│  ├─ canvas-visual.ts         visuels PNG
│  ├─ canvas-video.ts          export vidéo navigateur
│  ├─ video.ts                 scènes, durées, WebVTT
│  ├─ seed/night-content.json  contenu fictif de démonstration
│  └─ stats.ts, validation.ts, context.ts, media.ts, community.ts, public-data.ts, …
├─ remotion/                   composition MakingOf + root (Player & renderer)
└─ proxy.ts                    rafraîchissement de session + garde /dashboard
supabase/migrations/0001_schema.sql, supabase/seed.sql
scripts/render-video.mjs, scripts/generate-music.mjs, scripts/check-db.mjs, scripts/seed-night.mjs
DEMARCHE.md, PUBLICATIONS.md   livrables du défi
tests/                         Vitest
```

## Sécurité

* Clés API uniquement côté serveur (`server-only`), jamais préfixées `NEXT_PUBLIC_` ; l'interface n'affiche que des booléens « configuré / non configuré ».
* RLS sur toutes les tables : brouillons privés à l'équipe ; contenu visible publiquement seulement si l'équipe est publique **et** que l'élément est public **et** (pour l'IA) approuvé.
* Code d'invitation masqué au niveau colonne, lisible uniquement par les admins via RPC.
* Bucket `media` privé ; URLs signées (1 h) générées selon les droits de l'utilisateur.
* Validation Zod de toutes les entrées serveur ; type et taille des fichiers contrôlés.
* Texte des événements neutralisé et présenté à l'IA comme donnée, jamais comme instruction.
* En-têtes de sécurité (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`).

## Tests

```bash
npm test       # Vitest : fidélité IA, sélection d'événements, anti-doublons, quotas, parsing,
               # statistiques, règles d'automatisation, validation, scènes vidéo, WebVTT
npm run lint   # tsc --noEmit
npm run build
```

## Limites connues

* Pas de publication directe sur les réseaux sociaux : c'est un choix (validation humaine + export). Le texte se copie, les visuels se téléchargent en PNG, les vidéos en MP4/WebM.
* L'export vidéo navigateur se fait en temps réel : garder l'onglet visible pendant l'enregistrement.
* Une équipe active par utilisateur.
* Sans crédit chez le fournisseur d'IA (erreur 429), récits et posts ne sont pas générés ; le Video Studio utilise alors son scénario déterministe.
* La clé `service_role` n'a pas de droits sur les tables par défaut : `npm run render:video` et `scripts/seed-night.mjs` en ont besoin (voir *Données de démonstration*).
* L'ajout de médias à un événement existant et l'import *Demo data* n'ont pas de tests automatiques.
* Le résumé périodique est déclenché à l'enregistrement d'un événement (pas de tâche cron) une fois l'intervalle écoulé.
