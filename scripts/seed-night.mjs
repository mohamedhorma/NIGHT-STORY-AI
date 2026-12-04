#!/usr/bin/env node
/**
 * Seeds a FICTIONAL but coherent night log for team PHANTOM.exe
 * ("PHANTOM — Humanity Museum 2046"), 3 Dec 16:39 → 4 Dec 08:15 (UTC).
 * These events were written after the fact; they are not a real record.
 * The linked stories, posts, videos, comments and reactions are imported from
 * the app itself (Settings → Demo data), see src/app/actions/seed.ts.
 *
 *   node scripts/seed-night.mjs            insert what is missing (safe to re-run)
 *   node scripts/seed-night.mjs --undo     delete the events this script created
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY in .env.local, with grants on the tables it writes.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = {};
for (const line of fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && m[2]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const opts = { auth: { persistSession: false } };
const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opts);
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, opts);

const TEAM_NAME = "PHANTOM.exe";
const START = "2026-12-03T16:39:00Z";
const d3 = (hm) => `2026-12-03T${hm}:00Z`;
const d4 = (hm) => `2026-12-04T${hm}:00Z`;

// [when, author (display_name), category, importance, title, description]
export const EVENTS = [
  [d3("16:39"), "Elvaghih Ahmed", "milestone", 4, "Top départ de la Nuit de l'Info", "Le sujet est dévoilé. Toute l'équipe PHANTOM.exe est réunie dans la même salle, ordinateurs ouverts."],
  [d3("16:55"), "dellahi lhafeth", "task_done", 2, "Lecture du sujet et répartition des rôles", "Quatre pôles sont formés : design, front-end, back-end, contenu et tests. Un point d'équipe est prévu toutes les deux heures."],
  [d3("17:20"), "Elvaghih Ahmed", "idea", 4, "L'idée : un musée de l'humanité visité en 2046", "Le visiteur entre dans un musée virtuel en 2046 et découvre ce que l'humanité a choisi de garder. Un guide nommé PHANTOM l'accompagne de salle en salle."],
  [d3("17:45"), "isselmouselme", "tech_decision", 3, "Choix techniques : Next.js, TypeScript, Tailwind et Supabase", "Une seule application web, rendue côté serveur pour un premier affichage rapide. Les œuvres et les messages des visiteurs sont stockés dans Supabase."],
  [d3("18:00"), "isselmouselme", "task_done", 2, "Dépôt créé, premier commit", "Structure du projet, règles de formatage et branche principale protégée. Chacun travaille sur sa branche."],
  [d3("18:20"), "aicha boukah", "design_change", 3, "Direction artistique : un musée la nuit", "Fond sombre, halos lumineux et panneaux en verre. Chaque salle a sa couleur dominante."],
  [d3("18:45"), "mroum", "task_done", 3, "Maquettes du parcours de visite", "Hall d'entrée puis quatre salles : Les Origines, Les Machines, Les Voix et 2046. Le parcours est dessiné pour mobile d'abord."],
  [d3("19:10"), "welid abdelahi", "task_done", 3, "Modèle de données : salles, œuvres, visiteurs", "Tables créées avec leurs règles d'accès. Une œuvre appartient à une salle et porte un titre, une date, un texte et une image."],
  [d3("19:35"), "sidi zemzam", "feature", 3, "Le hall du musée est en ligne en local", "Page d'accueil avec le titre, l'entrée animée et le bouton « Commencer la visite »."],
  [d3("19:50"), "ahmed med lemin", "design_change", 2, "Logo PHANTOM et choix des typographies", "Un logo en forme de silhouette lumineuse. Une police d'affichage pour les titres, une police lisible pour les textes des cartels."],
  [d3("20:15"), "welid abdelahi", "feature", 3, "API des œuvres en service", "L'interface récupère les salles et leurs œuvres depuis la base. Les premières fiches de test s'affichent."],
  [d3("20:40"), "dellahi lhafeth", "fun_moment", 1, "Pause dîner", "Vingt minutes sans clavier. La discussion revient quand même au nom des salles."],
  [d3("21:10"), "sidi zemzam", "feature", 4, "Première salle visitable : « Les Origines »", "On peut entrer dans la salle, parcourir les œuvres et ouvrir une fiche. C'est le premier parcours complet de bout en bout."],
  [d3("21:30"), "med salem zein", "design_change", 2, "Cartels et fiches d'œuvres", "Mise en page des fiches : image, titre, date, texte court, puis « En savoir plus »."],
  [d3("21:55"), "med ejlal", "feature", 3, "Navigation entre les salles et plan du musée", "Un plan interactif montre où se trouve le visiteur et les salles déjà visitées."],
  [d3("22:20"), "sidi zemzam", "bug_found", 3, "Le plan du musée déborde sur mobile", "Sur un petit écran, le plan dépasse à droite et masque le bouton de fermeture."],
  [d3("22:45"), "sidi zemzam", "bug_fixed", 3, "Plan du musée corrigé sur mobile", "Le plan s'adapte à la largeur de l'écran et se ferme d'un geste."],
  [d3("23:05"), "mroum", "feature", 4, "Transitions animées entre les salles", "Le passage d'une salle à l'autre se fait par un fondu lumineux, comme si l'on franchissait une porte."],
  [d3("23:30"), "Elvaghih Ahmed", "idea", 3, "Donner une voix au guide PHANTOM", "Le visiteur pourra poser une question sur une œuvre et recevoir une réponse courte du guide."],
  [d3("23:50"), "med ejlal", "tech_decision", 3, "Le guide ne répond qu'à partir des fiches du musée", "Pour éviter les réponses inventées, le guide reçoit uniquement le texte des œuvres de la salle en cours."],
  [d4("00:21"), "ahmed med lemin", "fun_moment", 2, "Photo d'équipe à minuit", "Tout le monde devant les écrans pour la photo des coulisses."],
  [d4("00:40"), "med ejlal", "feature", 4, "Le guide PHANTOM répond pour la première fois", "Première question posée sur une œuvre de la salle des Origines, première réponse affichée dans la bulle du guide."],
  [d4("01:05"), "med ejlal", "bug_found", 4, "Le guide cite une œuvre qui n'existe pas", "Sur une question vague, le guide décrit une pièce absente du musée."],
  [d4("01:35"), "med ejlal", "bug_fixed", 4, "Guide corrigé : il s'en tient aux fiches", "Quand la réponse n'est pas dans les fiches, le guide le dit et propose une œuvre de la salle."],
  [d4("01:50"), "welid abdelahi", "feature", 3, "Livre d'or des visiteurs", "À la fin de la visite, chacun peut laisser un message. Les messages sont enregistrés et relus avant affichage."],
  [d4("02:10"), "isselmouselme", "difficulty", 3, "Les animations saccadent sur les téléphones modestes", "Les images sont trop lourdes et tout se charge d'un coup à l'entrée d'une salle."],
  [d4("02:40"), "isselmouselme", "task_done", 3, "Optimisation : images compressées et chargement différé", "Les images sont redimensionnées et chargées à l'approche. Les animations sont réduites pour les visiteurs qui le demandent."],
  [d4("03:00"), "sidi zemzam", "feature", 3, "Deux nouvelles salles : « Les Machines » et « Les Voix »", "Même structure que la première salle, avec leurs œuvres et leurs couleurs."],
  [d4("03:25"), "mroum", "design_change", 2, "Un halo lumineux propre à chaque salle", "La couleur d'ambiance change en entrant dans une salle et suit le visiteur sur le plan."],
  [d4("04:05"), "dadah med moukhtar", "difficulty", 2, "Coup de fatigue de 4 h", "Le rythme ralentit. Thé, café et quelques minutes dehors pour tenir jusqu'au matin."],
  [d4("04:30"), "med ejlal", "feature", 3, "Salle finale : « 2046 »", "Le visiteur écrit ce qu'il voudrait que l'on garde de notre époque. Son message rejoint le livre d'or."],
  [d4("04:55"), "vatimetou moustapha", "bug_found", 2, "Recette complète : six anomalies relevées", "Parcours testé du hall à la salle finale sur téléphone et ordinateur. Les anomalies sont listées par ordre de gravité."],
  [d4("05:20"), "welid abdelahi", "bug_fixed", 3, "Livre d'or : messages en double corrigés", "Un double appui sur « Envoyer » enregistrait deux fois le même message."],
  [d4("05:40"), "sidi zemzam", "bug_fixed", 2, "Corrections d'affichage des fiches", "Titres trop longs, images déformées et bouton retour décalé sont corrigés."],
  [d4("06:00"), "vatimetou moustapha", "task_done", 3, "Tests d'accessibilité", "Navigation au clavier et contrastes vérifiés sur tout le parcours."],
  [d4("06:25"), "welid abdelahi", "task_done", 2, "Règles d'accès vérifiées", "Un visiteur peut lire les œuvres et écrire dans le livre d'or, rien d'autre."],
  [d4("06:50"), "isselmouselme", "milestone", 4, "Le musée est en ligne", "Déploiement terminé. Le lien est partagé à toute l'équipe pour une dernière visite."],
  [d4("07:10"), "dadah med moukhtar", "task_done", 2, "Textes des fiches relus", "Fautes corrigées et textes raccourcis pour tenir sur un écran de téléphone."],
  [d4("07:30"), "dellahi lhafeth", "task_done", 3, "Scénario de la démonstration", "Trois minutes : l'entrée dans le musée, une salle, une question au guide, puis le message laissé en 2046."],
  [d4("07:50"), "Elvaghih Ahmed", "task_done", 2, "Répétition de la démonstration", "Deux passages chronométrés. La question posée au guide est choisie à l'avance."],
  [d4("08:15"), "Elvaghih Ahmed", "victory", 4, "Projet rendu", "PHANTOM — Humanity Museum 2046 est remis. Toute la nuit tient dans une visite de trois minutes."],
  // Design tasks of hind med
  [d3("18:35"), "hind med", "task_done", 2, "Palette de couleurs des quatre salles", "Une couleur dominante par salle, avec ses variantes claires et sombres, vérifiées pour le contraste du texte."],
  [d3("20:05"), "hind med", "task_done", 2, "Icônes du plan du musée", "Une icône par salle et des repères pour l'entrée, la sortie et la position du visiteur."],
  [d3("22:10"), "hind med", "task_done", 3, "Visuels des œuvres de la salle « Les Origines »", "Images recadrées au même format et exportées en deux tailles pour l'affichage en liste et en fiche."],
  [d4("00:10"), "hind med", "task_done", 3, "Avatar et bulle du guide PHANTOM", "Une silhouette lumineuse pour le guide et une bulle de réponse lisible sur fond sombre."],
  [d4("03:40"), "hind med", "task_done", 2, "Visuels des salles « Les Machines » et « Les Voix »", "Même gabarit que pour la première salle, aux couleurs de chaque salle."],
  [d4("07:20"), "hind med", "task_done", 2, "Diapositives de la démonstration", "Cinq diapositives : l'idée, le parcours, le guide, la salle 2046 et l'équipe."],
];

const die = (step, error) => { console.error(`✖ ${step}: ${error.message ?? error}`); process.exit(1); };

const { data: teams, error: te } = await admin.from("teams").select("id,name,started_at").eq("name", TEAM_NAME);
if (te) die("read teams", te);
if (teams.length !== 1) die("read teams", new Error(`expected exactly one team named ${TEAM_NAME}, found ${teams.length}`));
const team = teams[0];
const seeded = new Set(EVENTS.map((e) => e[4]));


if (process.argv.includes("--undo")) {
  const { data, error } = await admin.from("activities").delete().eq("team_id", team.id).is("created_by", null).in("title", [...seeded]).select("id");
  if (error) die("delete events", error);
  console.log(`events: ${data.length} deleted`);
  process.exit(0);
}

const { data: members, error: me } = await anon.from("team_members").select("id,display_name").eq("team_id", team.id);
if (me) die("read members", me);
const memberId = new Map(members.map((m) => [m.display_name, m.id]));
const unknown = [...new Set(EVENTS.map((e) => e[1]))].filter((a) => !memberId.has(a));
if (unknown.length) die("authors", new Error("not in the team: " + unknown.join(", ")));

const { data: projects } = await anon.from("projects").select("id").eq("team_id", team.id).limit(1);
const { data: existing, error: ee } = await admin.from("activities").select("title").eq("team_id", team.id);
if (ee) die("read activities", ee);
const have = new Set(existing.map((r) => r.title));
const rows = EVENTS.filter((e) => !have.has(e[4])).map(([occurred_at, author, category, importance, title, description]) => ({
  team_id: team.id, project_id: projects?.[0]?.id ?? null, author_member_id: memberId.get(author), title, description, category, importance, occurred_at, is_public: true,
}));
if (rows.length) {
  const { error } = await admin.from("activities").insert(rows);
  if (error) die("insert activities", error);
}
console.log(`events: ${rows.length} inserted, ${EVENTS.length - rows.length} already there`);
if (new Date(team.started_at).getTime() !== new Date(START).getTime()) {
  const { error } = await admin.from("teams").update({ started_at: START }).eq("id", team.id);
  if (error) die("update team start", error);
  console.log("team start set to 3 Dec 16:39");
}
