// Article de blog : mon setup de developpement agentique.
//
// Convention : String.raw, ${t} pour l'accent grave en ligne, ${fence} pour les
// blocs de code.
//
// Sources des faits : les reponses du proprietaire (outils pro et perso, modeles,
// Orca, RTK, Context7, skills de Matt Pocock, regles et garde-fous qu'il a
// confirmes un par un) et ce qui s'est reellement passe en construisant ce site.
// Volontairement absent : le detail de ses bots et automatisations nocturnes
// (non decrit par le proprietaire), les budgets, les plugins OpenCode dont l'usage
// n'est pas confirme.

const fence = '```';
const t = '`';

export const setupDeveloppementAgentique = {
  heading: 'Mon setup de développement agentique : outils, règles et garde-fous',
  body: String.raw`Je ne code plus seul : une partie importante du code de ce site est produite par des agents
d'IA, sous ma direction. Cet article décrit comment je m'y prends, en décembre 2026 : quels outils,
quelles règles, et surtout quels garde-fous. Ce n'est pas un guide universel. C'est ce que j'utilise,
ce qui m'a coûté des erreurs, et ce que je ne sais pas encore.

## Mon rôle : orchestrateur, pas relecteur

Mon principe tient en une phrase : l'agent est un développeur senior qui exécute avec autonomie, et
je suis celui qui fixe le cap et décide. Je lui demande de faire ce que je demande, en entier, de
prendre des initiatives, et de me poser une question plutôt que de décider dans mon dos.

Pour que ça tienne, j'ai écrit mes règles dans un fichier d'instructions que l'agent lit à chaque
session. Il y a une échelle d'initiative en trois niveaux :

| Niveau | Exemple | Ce que fait l'agent |
|---|---|---|
| Petite : réversible, dans le périmètre | corriger une faute, ajouter un test, renommer une variable locale | il le fait et le signale en une ligne |
| Moyenne : hors demande, ou plusieurs fichiers | un refactoring voisin, un nouveau module | il propose avec sa recommandation et attend |
| Grosse | règle métier, nouvelle librairie, modèle de données, renommer ou supprimer des fichiers, git hors lecture, déploiement | il demande toujours |

## Les outils

| Outil | Usage | Cadre |
|---|---|---|
| Claude Code | agent de code principal | pro |
| Codex | second agent de code | pro |
| OpenCode | agent de code open source | perso |
| Vibe | l'agent de code de Mistral | perso |
| Orca | espaces de travail isolés, un par agent (git worktree) | — |
| ZED | éditeur | — |

Côté modèles : le dernier Opus avec un modèle plus fort en « advisor » (conseiller) dans Claude Code,
et Mistral Large 4 pour mes projets perso. J'ai aussi des automatisations
et des bots qui tournent en continu : je n'en détaille pas le contenu ici.

## Isoler chaque agent

Deux agents qui modifient le même dossier se marchent dessus. J'utilise Orca, qui crée un
**git worktree** par tâche : une copie de travail séparée du même dépôt, sur sa propre branche.
Résultat : je peux faire avancer plusieurs chantiers en parallèle, chacun dans son espace, et je
relis chaque branche séparément. C'est aussi un filet de sécurité : une erreur reste dans sa branche.

## Donner le bon contexte, sans le noyer

- **RTK** filtre la sortie des commandes shell avant qu'elle n'atteigne l'agent. Une longue
  sortie de commande devient un résumé lisible. Moins de bruit, moins de tokens.
- **Context7** (un serveur MCP) donne à l'agent la documentation à jour d'une bibliothèque. Sa
  mémoire peut être périmée ; la documentation, non. Mes règles lui demandent de la consulter avant
  d'écrire du code qui utilise une bibliothèque.
- **Des skills**, surtout ceux de Matt Pocock, que j'aime bien, plus quelques petits autres : des
  procédures réutilisables (diagnostiquer un bug, écrire en TDD, revoir du code) chargées au besoin.

## Les garde-fous

Quatre règles que j'ai confirmées une par une, parce qu'elles m'ont déjà évité des dégâts :

1. **Branches, jamais de ${t}--force${t}.** L'agent travaille sur une branche, jamais sur ${t}main${t}. Les
   commandes git qui modifient l'historique ou le dépôt distant (commit, push, rebase, reset) ne
   partent que sur ma demande. Pour annuler un push, il propose ${t}git revert${t}.
2. **Test d'abord (TDD), puis preuve.** L'agent écrit le test, le voit échouer, puis écrit le code.
   « C'est fini » se prouve : il lance les tests et le build, et me montre la sortie. S'il échoue,
   il lit l'erreur, cherche la cause racine et relance la même commande.
3. **Des questions à choix avant les gros changements.** Pas une question noyée dans un paragraphe :
   des options claires, chacune avec avantage et inconvénient, la recommandation en premier. Les
   questions sont groupées au début de la tâche.
4. **Deux revues avant une pull request** : une sur la sécurité et la qualité, une sur la conformité à
   ce que j'ai demandé. Elles tournent en parallèle.

Mon objectif numéro un est **zéro régression** : un changement ne dégrade jamais l'existant. Même un
risque faible doit être dit en une ligne (quoi, pourquoi, comment vérifier), et l'agent cherche
d'abord ce qui utilise le code qu'il touche.

## Un exemple réel : ce portfolio

Ce site a été construit avec ce montage, et la méthode a servi sur des choses concrètes :

- l'agent a analysé les logs serveur que je lui ai fournis et m'a signalé que mon site répondait 200 à toute adresse inconnue
  (un « soft 404 ») ; il a préparé le correctif nginx et l'a testé dans le même conteneur que celui
  du serveur avant que je le déploie ;
- il a étendu mon convertisseur Markdown en écrivant d'abord les tests (douze tests, écrits avant le code) ;
- il m'a posé des questions à choix sur la navigation, l'état de ma disponibilité et le contenu de
  chaque article, plutôt que de les trancher seul.

## Ce que j'ai appris à ne pas croire

Un agent rapporte avec aplomb, même quand il se trompe. Pendant la préparation de ces articles, j'ai
fait lire des pages web à des sous-agents. Dans un cas, deux pages différentes sont revenues avec
exactement le même contenu ; dans un autre, un résumé affirmait qu'une section était absente alors
que le texte brut la contenait. Mes règles actuelles :

- **Vérifier sur la source primaire** tout chiffre ou toute citation avant de l'écrire.
- **Ne jamais présenter une intention comme un comportement** : un README qui dit « isolation
  complète » n'est pas une preuve.
- **Lire le code, pas seulement la documentation**, et demander « non trouvé » plutôt qu'une
  supposition.
- **Un test qui n'a jamais échoué ne prouve rien.** C'est pour cela que je demande le rouge avant le vert.

## Ce que je ne sais pas encore

- Je n'ai pas mesuré de gain de productivité. Ce que je constate : je livre plus de petites
  vérifications (tests, revues) qu'avant, mais je n'ai pas de chiffre honnête à donner.
- Je ne sais pas encore quelle part du « conseiller » (le modèle plus fort) est vraiment utile, et
  quelle part n'est que de la latence supplémentaire.
- Mon cadre repose sur ma vigilance : si je valide sans lire, il ne protège de rien.

## Si vous voulez commencer

1. Écrivez un fichier d'instructions court : ce que l'agent peut faire seul, ce qu'il doit demander.
2. Une branche ou un worktree par tâche. Jamais le tronc.
3. Test d'abord, preuve avant « terminé ».
4. Branchez la documentation à jour (Context7 ou équivalent), et filtrez le bruit des commandes.
5. Relisez tout ce que vous déployez.

## Sources

- [Orca — espaces de travail pour agents](https://github.com/stablyai/orca)
- [Context7 — documentation à jour pour les agents](https://context7.com)
- [Matt Pocock — skills pour agents de code](https://github.com/mattpocock/skills)
- [Mistral à l'automne 2026 : Large 4 et Vibe 3.0 (article de ce blog)](/blog/mistral-automne-2026)`,
};
