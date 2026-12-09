// Article de blog : RAG multi-tenant, filtrer les permissions au retrieval.
//
// Convention : String.raw, ${t} pour l'accent grave en ligne, ${fence} pour les
// blocs de code.
//
// Decision du proprietaire (2026-12-09) : il autorise a parler de Raguia et de
// ses failles, projet abandonne, et a la premiere personne. Les faits sur Raguia
// ci-dessous ont ete relus dans le depot (dernier commit 2026-07-14) :
// rag_service.py:84, vectorstore_pg.py (_filter_clause + WHERE client_id),
// models.py:278 et :288-290. Les autres pieges (caches, conversation_id, jeton
// fige) sont des classes de bugs lues dans le code mais NON executees : l'article
// ne les attribue pas a Raguia. Citations OWASP, pgvector, PostgreSQL lues le
// 2026-12-09.

const fence = '```';
const t = '`';

export const ragMultiTenantPermissions = {
  heading: 'RAG multi-tenant : filtrer les permissions au moment de la recherche, pas après',
  body: String.raw`Un assistant RAG répond à partir de documents. Dès que plusieurs clients, ou plusieurs
services d'une même entreprise, partagent la même base, une question simple devient critique :
**qui a le droit de voir quel extrait ?** Une réponse fondée sur un document auquel
l'utilisateur n'a pas accès est une fuite de données, même si le modèle la formule poliment.

Cet article liste les endroits où cette garantie se perd, et comment l'écrire pour qu'elle tienne.
Je pars d'un cas réel : [Raguia](/projets/raguia), un RAG multi-tenant que j'ai construit et que je
n'ai plus maintenu depuis l'été 2026. En le relisant pour cet article, j'y ai trouvé un défaut de
filtrage dans mon propre code. Je le décris plus bas, parce que c'est l'exemple le plus utile que
je puisse donner. Les autres exemples de code sont inventés pour l'occasion.

## La règle en trois lignes

1. **Filtrer dans la requête de recherche**, pas sur ses résultats.
2. **Faire échouer vers le moins de droits**, jamais vers « tout voir ».
3. **Tirer l'identité d'un jeton signé côté serveur**, jamais du corps de la requête.

L'OWASP classe ce risque dans son Top 10 des applications LLM 2025 (« LLM08 : Vector and
Embedding Weaknesses »). Il décrit exactement le scénario : « In multi-tenant environments
where multiple classes of users or applications share the same vector database, there's a risk
of context leakage between users or queries. » Et recommande des « permission-aware vector and
embedding stores » (page sans date affichée, consultée le 9 décembre 2026).

## Pré-filtrer plutôt que post-filtrer

Deux façons de faire respecter une permission :

| Approche | Principe | Problème |
|---|---|---|
| **Post-filtrage** | chercher les 10 meilleurs extraits, puis retirer ceux qui sont interdits | il peut ne rester rien, ou presque : les 10 meilleurs étaient tous interdits ; et les extraits interdits ont déjà transité dans votre code |
| **Pré-filtrage** | ajouter la condition de permission à la requête de recherche elle-même | la base ne renvoie jamais un extrait interdit ; le top-k est pris parmi les autorisés |

Avec PostgreSQL et pgvector, la condition de permission va dans le même ${t}WHERE${t} que la
recherche par similarité :

${fence}sql
SELECT id, content, 1 - (embedding <=> :query_vec) AS score
FROM chunks
WHERE tenant_id = :tenant_id
  AND allowed_groups && :caller_groups
ORDER BY embedding <=> :query_vec
LIMIT :k;
${fence}

Ici, ${t}tenant_id${t} isole les clients entre eux et ${t}allowed_groups && :caller_groups${t} (chevauchement
de tableaux) isole les services au sein d'un client. Les deux sont évalués avant le tri et la
limite. La fusion de plusieurs recherches (par exemple vecteurs et mots-clés) ne doit mélanger que
des listes déjà filtrées.

## Le piège des index approximatifs

Tant que la requête fait un parcours exact des lignes autorisées, le filtre est correct. Avec un
index approximatif (HNSW, IVFFlat), c'est plus subtil. La documentation de pgvector prévient :
« For applications with multiple tenants, sharing an approximate index between tenants means
vectors from one tenant can affect recall (and speed) for other tenants. » Sa recommandation :
« For tenant isolation, use list partitioning or separate tables. »

Pour des filtres peu nombreux, elle suggère un index partiel (« If filtering by only a few
distinct values, consider partial indexing ») ; pour beaucoup de valeurs, le partitionnement
(« If filtering by many different values, consider partitioning »). Retenez le principe : **un
index partagé entre tenants fait dépendre la qualité de vos résultats d'un voisin.** Mesurez le
rappel avec le filtre actif, pas sans.

## Piège n°1 : la valeur par défaut qui ouvre tout

Le bug le plus courant ne se trouve pas dans la requête SQL, mais juste avant elle. Voici, simplifié,
ce que faisait Raguia (${t}backend/services/rag_service.py${t}, ligne 84) :

${fence}python
# Mauvais : sans sous-client, aucun filtre -> l'utilisateur voit tout le client
where_filter = {f"subclient_{subclient_id}": True} if subclient_id else None
${fence}

Et côté requête (${t}backend/rag/vectorstore_pg.py${t}, ${t}_filter_clause${t}), un filtre vide ne
rajoute rien à la clause ${t}WHERE${t}. Un utilisateur sans sous-client n'est pas « un utilisateur sans
restriction » : c'est un utilisateur dont on ignore les droits. Le défaut doit être le minimum :

${fence}python
# Bon : l'absence d'information donne le moins de droits, jamais « tout »
if group_id is None:
    where = {"group": PUBLIC_GROUP}
else:
    where = {"group": group_id}
${fence}

Autre garde-fou : rendre le filtre **obligatoire** dans la fonction de recherche (une erreur si
elle reçoit ${t}None${t}), pour qu'un appelant pressé ne puisse pas l'oublier. Une documentation qui
affirme que « toutes les requêtes incluent un filtre » ne vaut rien si le code accepte de ne pas
en recevoir.

Précision honnête sur la gravité : l'isolation **entre clients** de Raguia tient, car la requête
contient toujours ${t}WHERE client_id = :cid${t}. Le défaut concerne l'isolation **à l'intérieur d'un
client**, entre ses sous-clients. Et le modèle de données documente ce comportement : le commentaire
de la table des comptes dit « subclient_id=null → accès général ». C'est donc un choix de conception
que je jugeais pratique à l'époque, pas un oubli, mais un choix qui échoue vers « tout voir » dès qu'une
donnée manque.

## Piège n°2 : supprimer un groupe élargit les droits

Dans une base relationnelle, une clé étrangère ${t}ON DELETE SET NULL${t} est commode. Appliquée aux
groupes, elle est dangereuse : les utilisateurs du groupe supprimé passent à ${t}NULL${t}, donc au cas
du piège n°1. C'est exactement ce que fait Raguia : le compte utilisateur référence son sous-client
avec ${t}ondelete="SET NULL"${t} (${t}backend/models.py${t}). Supprimer un sous-client transforme donc ses
utilisateurs en comptes à « accès général ». Supprimer un groupe doit **retirer** des droits, pas en
donner. Préférez ${t}ON DELETE RESTRICT${t}, ou une suppression qui déplace d'abord ses utilisateurs vers
un groupe sans droits, et qui nettoie les étiquettes de permission des extraits.

## Piège n°3 : la permission copiée à deux endroits

Pour filtrer vite, on recopie souvent la liste des groupes autorisés dans les métadonnées de
chaque extrait. Cela crée deux sources de vérité : la table des permissions et les métadonnées des
vecteurs. Elles divergent dès qu'une mise à jour échoue sans bruit, par exemple parce que la clé
utilisée pour retrouver les extraits n'est pas la même à l'ingestion et à la mise à jour. Trois
règles :

- une seule écriture, dans une seule fonction, qui contrôle le nombre de lignes modifiées ;
- un test qui compare les deux sources après chaque opération de permission ;
- une tâche de réconciliation qui détecte les écarts.

## Piège n°4 : les caches et l'historique gardent les anciens droits

Un cache de résultats de recherche doit inclure dans sa clé le tenant **et** le filtre de
permission. Mais ce n'est pas suffisant : quand les permissions d'un document changent, il faut
purger les entrées concernées, pas attendre l'expiration. Même chose pour les extraits déjà
enregistrés dans l'historique d'une conversation : si un droit est retiré, ils restent lisibles
tant que personne ne les supprime.

## Piège n°5 : des droits figés dans le jeton, et des identifiants venus du client

- **Identité** : le tenant et le groupe viennent d'un jeton signé par le serveur, validé à chaque
  requête, avec un algorithme imposé côté serveur. Le corps de la requête ne contient que la
  question. Un jeton valide pour un tenant doit être refusé sur l'adresse d'un autre.
- **Fraîcheur** : si les droits sont copiés dans le jeton à la connexion, un changement de groupe
  ne s'applique qu'à son expiration. Soit on relit le groupe en base à chaque requête, soit on
  versionne le jeton pour pouvoir le révoquer.
- **Identifiants d'objets** : un ${t}conversation_id${t} fourni par le client doit toujours être vérifié
  contre son propriétaire. Une route de lecture qui le fait, mais une route d'écriture qui ne le
  fait pas, laisse un utilisateur écrire ou lire dans la conversation d'un autre.

## Une deuxième ceinture : la sécurité par ligne de PostgreSQL

PostgreSQL permet de faire appliquer des règles par la base elle-même : la « row security ». Un
détail important de la documentation : « If no policy exists for the table, a default-deny policy
is used, meaning that no rows are visible or can be modified. » C'est le comportement que vous
voulez pour votre propre code. Deux avertissements de la même page : le propriétaire de la table
n'est normalement pas soumis aux politiques (sauf avec ${t}FORCE ROW LEVEL SECURITY${t}), et les
superutilisateurs et les rôles ${t}BYPASSRLS${t} les contournent toujours. Une application qui se connecte
avec le rôle propriétaire n'a donc aucune protection de ce côté.

## Les tests qui comptent

Un seul test « l'utilisateur A ne voit pas le document de B » ne suffit pas. À écrire, sur le vrai
pipeline d'ingestion (pas sur des données fabriquées à la main) :

1. deux tenants, la même question : chacun ne reçoit que ses extraits ;
2. un utilisateur sans groupe : il ne reçoit que le contenu public ;
3. un groupe supprimé, puis la même question ;
4. un changement de groupe en cours de session ;
5. un changement de permission d'un document, puis la même question avec le cache actif ;
6. un test qui échoue au lieu de se désactiver en silence quand la base ou la clé d'API manque.

Le sixième est le plus sournois : un test d'isolation « ignoré » faute de configuration ne prouve
rien, et personne ne le remarque tant que l'intégration continue reste verte.

## Ce que j'ai vérifié, et ce que je n'ai pas vérifié

Sur Raguia, j'ai relu le code le 9 décembre 2026 (dernier commit du dépôt : 14 juillet 2026). Les
deux défauts des pièges n°1 et n°2 sont lus dans le code. Je ne les ai pas exécutés sur une
instance en fonctionnement. Les pièges suivants (copie des permissions, caches, historique, jeton
figé) sont des familles de bugs que j'ai cherchées en relisant ce type de système : je ne les
attribue pas à Raguia faute de les avoir testés. Je ne corrigerai pas Raguia, qui est abandonné ; si
vous construisez quelque chose de semblable, c'est à vous de les chercher dans votre code.

## À retenir

- Filtrer **dans** la requête, avec un tenant en colonne et la permission fine dans la même clause.
- **Fail closed** : l'inconnu reçoit le minimum.
- Une seule source de vérité pour les permissions, et des tests sur le vrai pipeline.
- Purger caches et historiques quand un droit change.
- Mesurer le rappel avec le filtre, surtout avec un index approximatif partagé.

## Sources

- [OWASP — LLM08:2025 Vector and Embedding Weaknesses](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/) (consulté le 9 décembre 2026)
- [pgvector — README, sections Filtering et Multitenancy](https://github.com/pgvector/pgvector) (consulté le 9 décembre 2026)
- [PostgreSQL — Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) (documentation « current », consultée le 9 décembre 2026)`,
};
