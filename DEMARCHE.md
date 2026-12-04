# Notre démarche — défi CAPCOD « Making-of automatisé »

Équipe **PHANTOM.exe** · Nuit de l'Info, 3–4 décembre 2026

Ce document explique ce que nous avons fait pour le défi, ce que nous avons dû ajuster en cours de route et ce qui reste imparfait. Le détail technique (installation, architecture, sécurité) est dans le [README](README.md).

> Les passages marqués **[à compléter]** sont à remplir par l'équipe : ils portent sur des faits que seuls ses membres connaissent.

---

## 1. Notre réponse au défi

Le défi demande de partager l'avancée, les échecs et les réussites de la nuit, en automatisant au maximum pour garder du temps pour l'humain.

Plutôt que de rédiger chaque publication à la main, nous avons construit un outil qui le fait à partir d'un journal de bord : **NIGHT STORY AI**.

1. Un membre note ce qui vient de se passer : une idée, un bug, une correction, une victoire, un moment drôle, avec une photo si possible. Cela prend quelques secondes, y compris depuis un téléphone.
2. L'outil en tire un récit, des posts pour Instagram, TikTok, LinkedIn et X, et le scénario d'une vidéo récapitulative.
3. Un humain relit, corrige, approuve ou rejette. Rien ne sort sans cette validation.
4. Ce qui est approuvé alimente une page publique que tout le monde peut suivre, avec réactions et commentaires.

## 2. Ce qui est automatisé, et ce qui ne l'est pas

| Étape | Automatique | Reste humain |
|---|---|---|
| Chronologie de la nuit | Mise à jour en direct à chaque événement | Saisir l'événement |
| Récit d'un événement important | Brouillon créé dès l'enregistrement | Relire et approuver |
| Posts par réseau | Texte, hashtags, appel à l'action, visuel | Choisir, corriger, publier |
| Vidéo récapitulative | Scènes, sous-titres et durées à partir des événements choisis | Choisir les événements, ajuster l'ordre |
| Statistiques | Recalculées à chaque lecture | — |
| Publication sur les réseaux | Non : export du texte, de l'image et de la vidéo | Publier soi-même |

Nous avons choisi de ne pas publier automatiquement sur les réseaux : une publication faite au nom de l'équipe doit avoir été lue par quelqu'un de l'équipe.

## 3. Le choix qui a guidé le reste : l'IA ne raconte que des faits enregistrés

Un making-of qui invente perd tout intérêt. Chaque texte généré doit citer les identifiants des événements qu'il utilise ; s'il cite un événement qui n'existe pas, il est rejeté. Le texte saisi par les membres est transmis à l'IA comme une donnée, jamais comme une consigne.

Deux garde-fous complètent cette règle : une limite d'appels à l'IA par équipe et par heure, et un anti-doublon qui réutilise un résultat déjà produit pour la même demande.

## 4. Déroulé du travail

Repères tirés des dates des fichiers et de la base de données :

| Heure | Étape |
|---|---|
| 3 déc., 16 h 39 | Début de la Nuit de l'Info. **[à compléter : choix du sujet, répartition des rôles]** |
| 3 déc., vers 23 h 40 | Premiers fichiers de l'application |
| 4 déc., 0 h 21 | Photos de l'équipe au travail |
| 4 déc., vers 1 h | Schéma de base de données, stockage des médias, données de démonstration |
| 4 déc., 1 h 46 | Création de l'équipe PHANTOM.exe dans l'application |
| 4 déc., 2 h 40 – 5 h | Itérations décrites ci-dessous |

**[à compléter : qui a fait quoi, et ce qui s'est passé avant 23 h 40]**

## 5. Ajustements et itérations

### « permission denied » sur toutes les tables
Les règles d'accès par ligne étaient en place, mais l'application ne lisait rien : les projets Supabase récents ne donnent plus automatiquement de droits sur les tables aux rôles de l'API. Nous avons ajouté une seconde migration qui accorde ces droits, et un script (`npm run check:db`) qui vérifie la connexion, les tables et les droits. Les règles par ligne continuent de filtrer ce que chacun voit.

Le même problème est revenu plus tard pour la clé serveur, qui n'avait reçu aucun droit. Plutôt que d'élargir ses accès, l'import de contenu de démonstration passe par la session de l'utilisateur connecté et reste soumis aux mêmes règles que lui.

### Quota de l'IA épuisé
En cours de nuit, le fournisseur d'IA a répondu que le compte n'avait plus de crédit. Les récits et les posts automatiques se sont arrêtés. Le Video Studio, lui, a continué à fonctionner grâce à un scénario de secours construit sans IA, uniquement à partir des champs des événements. Leçon retenue : chaque fonction qui dépend d'un service externe doit avoir un état clair quand ce service manque, et si possible un mode dégradé.

### Des photos codées en dur aux photos reliées aux événements
La première version de la page d'accueil affichait six photos rangées dans le code. Ce n'était pas cohérent avec l'idée du projet. La galerie lit maintenant les photos dans la base : chacune appartient à un événement, affiche son titre et son heure, et renvoie vers lui. La chronologie et le journal affichent toutes les images d'un événement et, s'il n'y en a pas, l'icône de sa catégorie plutôt qu'une image générique.

En faisant ce changement, nous avons constaté qu'on ne pouvait joindre une photo qu'à la création d'un événement. Nous avons ajouté un bouton pour en joindre à un événement existant.

### Une interface moins « générée »
Les catégories, les réactions et les écrans vides utilisaient des emojis. Nous les avons remplacés par un jeu d'icônes au trait, une par catégorie, à la couleur de la catégorie.

### Mode clair et mode sombre
L'interface n'existait qu'en sombre. Plutôt que de réécrire chaque composant, le thème clair redéfinit les couleurs de base ; un blanc fixe est réservé aux textes posés sur une photo ou un bouton coloré. Le choix est mémorisé et suit le réglage du système à la première visite.

### Une page Communauté qui restait vide
La page n'affichait que les posts approuvés. Tant qu'il n'y en avait aucun, elle était vide, alors que la nuit était déjà bien documentée. Elle met maintenant en avant les moments clés (les événements marqués « critiques ») avec leurs photos, et garde une section à part pour les publications.

## 6. Ce qui ne marche pas encore

Nous préférons le dire clairement.

- **Génération par IA à l'arrêt** tant que le compte du fournisseur n'a pas de crédit.
- **Aucun post approuvé dans l'application** au moment d'écrire ces lignes : la section « Publications » est vide. Les textes prêts à publier sont dans [PUBLICATIONS.md](PUBLICATIONS.md), rédigés à la main à partir des faits de ce document.
- **La chronologie visible dans l'application est une reconstitution.** Les événements ont été rédigés après coup pour illustrer le fonctionnement de l'outil et ne sont pas le relevé exact de notre nuit. Les photos, elles, sont réelles. **[à compléter : remplacer par les vrais événements, ou garder cette mention]**
- **Peu d'interactions** : un seul membre de l'équipe a un compte dans l'application.
- **Mise en ligne** : **[à compléter : adresse publique, ou « démonstration en local »]**
- **Export vidéo dans le navigateur** : il se fait en temps réel et l'onglet doit rester visible.

## 7. Outils

- Next.js, React, TypeScript et Tailwind pour l'interface ; Supabase pour la base, l'authentification, le stockage et le temps réel.
- OpenAI pour les textes ; Remotion pour l'aperçu et le rendu des vidéos.
- Un assistant de programmation par IA (Claude Code) a été utilisé pour écrire et modifier une partie du code. **[à compléter : part du travail faite par l'équipe et part confiée à l'assistant]**
- 35 tests automatiques couvrent la fidélité de l'IA, l'anti-doublon, les quotas, les statistiques et la construction des vidéos.

## 8. Ce que nous ferions ensuite

1. Saisir les événements au fil de l'eau dès le coup d'envoi, plutôt que d'y revenir après.
2. Prévoir un second fournisseur d'IA : l'interface du projet le permet, il manque seulement l'implémentation.
3. Donner un compte à chaque membre, pour que les réactions et les commentaires viennent de toute l'équipe.
4. Travailler l'accroche : proposer plusieurs premières lignes pour chaque post et laisser l'humain choisir.
