// Article de blog : quel LLM choisir en France (souverain / RGPD).
//
// Convention : String.raw, ${t} pour l'accent grave en ligne, ${fence} pour les
// blocs de code.
//
// Regles de ce fichier, plus strictes qu'ailleurs parce que le sujet est
// juridique : aucun conseil juridique ; aucune offre n'est declaree « conforme
// RGPD » ; chaque ligne du tableau est une DECLARATION de l'editeur lue sur une
// page a la date indiquee ; aucun prix n'est donne (les pages lues etaient non
// datees et se contredisaient). Les citations des pages Mistral, CNIL, OpenAI,
// Anthropic, Google et Microsoft ont ete relues par une seconde lecture le
// 2026-12-09. Les lignes OVHcloud et Scaleway viennent d'une seule lecture : a
// revoir avant toute decision d'achat. Pages ANSSI, EUR-Lex et Scaleway (prix)
// non lisibles : aucune affirmation n'en est tiree.

const fence = '```';
const t = '`';

export const llmSouverainRgpdFrance = {
  heading: 'Quel LLM choisir en France quand on veut du souverain ou du conforme RGPD ?',
  body: String.raw`« Souverain » et « conforme RGPD » sont deux mots qu'on colle sur des offres de LLM sans
toujours savoir ce qu'ils couvrent. Ce guide est celui que j'aurais voulu avoir : des questions à
poser, ce que les éditeurs déclarent sur leurs propres pages à la date du 9 décembre 2026, et ce
que je n'ai pas pu vérifier. **Ce n'est pas un conseil juridique.** Pour un projet avec des données
personnelles réelles, la décision se prend avec un DPO ou un juriste.

## La réponse courte

- **Aucun modèle n'est « conforme RGPD » en soi.** La conformité dépend de l'usage : base légale,
  minimisation, durées de conservation, contrat avec le sous-traitant, transferts hors UE, analyse
  d'impact quand elle est nécessaire.
- **« Souverain » recouvre au moins quatre choses différentes** (voir plus bas). Il faut dire
  laquelle on veut.
- **Plus les données sont sensibles, plus on remonte vers le contrôle** : fournisseur européen avec
  point d'accès européen, puis modèle à poids ouverts hébergé chez soi.

## Quatre sens de « souverain »

1. **Où est le siège de l'éditeur ou de l'hébergeur ?** Une entreprise française n'a pas le même
   droit applicable qu'une filiale d'un groupe américain.
2. **Où les données sont-elles stockées, et où sont-elles traitées ?** Les deux sont distincts.
3. **Quel droit peut forcer la divulgation ?** Une loi américaine, le Cloud Act, dit que le
   prestataire doit communiquer les données qu'il détient « regardless of whether such
   communication, record, or other information is located within or outside of the United
   States » (18 U.S.C. § 2713). Savoir si cela s'applique à tel prestataire est une question
   juridique : je cite le texte, je ne conclus pas.
4. **Qui contrôle la technique ?** Des poids ouverts que l'on héberge soi-même ne dépendent de
   personne. Une API dépend de son fournisseur.

La liste des sous-traitants compte aussi. Mistral publie les siens dans son Trust Center et précise
que, selon la fonction, des données peuvent transiter hors de l'UE. Je n'ai pas vérifié le siège de
chaque sous-traitant : c'est une question à poser, pas une conclusion que je tire.

## Ce que dit la CNIL

La CNIL a publié le 18 juillet 2024 des questions-réponses sur l'usage d'un système d'IA générative.
Trois passages utiles à un développeur :

- sur l'hébergement, ces systèmes peuvent être fournis « sur site », sur une infrastructure cloud
  hébergée ou « à la requête via des API » ;
- dans le cas d'une API, « la maîtrise du système est alors quasi exclusivement dans les mains du
  fournisseur » ;
- il faut encadrer le transfert de données en dehors de l'Union européenne, vérifier si le
  fournisseur peut réutiliser les données selon ses conditions générales, et interroger le fournisseur
  sur la conformité de son système au RGPD.

Elle ajoute qu'une interdiction de réutilisation n'a pas besoin d'être négociée dans un
déploiement sur site, puisque le fournisseur ne peut rien réutiliser. Cette page date de 2024 et
traite de l'usage ; la plupart des autres fiches de la CNIL portent sur le développement de
systèmes d'IA, ce qui est un autre sujet.

## Ce que les offres déclarent, au 9 décembre 2026

Ce tableau ne compare pas la qualité des modèles. Il reprend ce que chaque page dit de la
localisation des données, et signale ce que la page ne dit pas. Aucune de ces lignes n'est une
vérification indépendante.

| Offre | Ce que la page déclare | Ce qu'il faut garder en tête | Source |
|---|---|---|---|
| Mistral (API) | « By default, your data is hosted in the European Union » ; en utilisant le point d'accès américain, données hébergées aux États-Unis | selon la fonction, les données peuvent être « temporarily transferred outside of the European Union », vers les lieux listés dans le Trust Center ; la page n'est pas datée | help.mistral.ai, non datée |
| Mistral, points d'accès régionaux | ${t}api.eu.mistral.ai${t} : inférence dans des centres de données de l'UE et de l'AELE, facturée 1,1 fois le tarif standard | ${t}api.mistral.ai${t} est global, sans engagement régional ; « Regional inference does not make the Mistral control plane regional » ; Agents, Batch et l'API Files ne sont pas disponibles en régional | docs.mistral.ai, non datée |
| OpenAI (API) | région Europe (EEE et Suisse) pour le stockage et le traitement, choisie à la création d'un projet | accès réservé aux organisations éligibles ; ne s'applique pas aux « system data » ; majoration de 10 % pour les modèles sortis à partir du 5 mars 2026 | developers.openai.com, non datée |
| Anthropic (API) | paramètre ${t}inference_geo${t} | la page que j'ai lue ne propose que ${t}"global"${t} (défaut) et ${t}"us"${t} ; aucune valeur européenne n'y figure ; on peut aussi passer par des clouds partenaires, que je n'ai pas lus | platform.claude.com, non datée |
| Google Vertex AI | point d'accès multi-région ${t}eu${t} : traitement dans des États membres de l'UE | le point d'accès ${t}global${t} « [doesn't] provide regional isolation or data residency guarantees » | docs.cloud.google.com, non datée |
| Azure OpenAI | déploiement « DataZone » UE : traitement dans un État membre de l'UE ; données au repos dans la géographie choisie | le déploiement « Global » peut traiter « in any geography where the relevant model […] is deployed » | learn.microsoft.com, métadonnée du 5 juin 2026 |
| OVHcloud AI Endpoints | page produit : modèles hébergés et exécutés dans l'UE, avec « zero data retention » déclarée | je n'ai pas lu les conditions contractuelles spécifiques ; page non datée | ovhcloud.com, non datée |
| Scaleway Generative APIs | FAQ de leur documentation : service hébergé dans un centre de données à Paris | je n'ai pas pu lire leur page de tarifs (accès refusé) ; FAQ non datée | dépôt de documentation Scaleway |
| Poids ouverts auto-hébergés (vLLM, Ollama…) | aucune donnée ne sort de votre serveur | vLLM envoie par défaut des statistiques d'usage anonymes, à désactiver ; vous gérez la sécurité, les mises à jour et le coût matériel | docs.vllm.ai, 17 oct. 2025 |

Deux lectures à ne pas faire :

- **« Hébergé en UE » ne veut pas dire « droit européen »** (voir le sens n°3).
- **Une qualification comme SecNumCloud** (délivrée par l'ANSSI) qualifie un service, pas une
  entreprise. Je n'ai pas pu lire les pages de l'ANSSI : je ne dis donc pas quelle offre de LLM
  couvre quoi. C'est à demander au fournisseur, avec le périmètre écrit.

## Les pièges concrets

- **Le « zero data retention » ne couvre pas tout.** La page de Mistral liste ce qu'il exclut :
  agents, fichiers de traitement par lots, conversations, bibliothèques, l'API de fichiers et les traces
  d'observabilité. Chez OpenAI, ce contrôle est « subject to prior approval ». À vérifier fonction par
  fonction.
- **« UE » dépend du point d'accès.** Le même fournisseur peut avoir un point d'accès global par
  défaut et un point d'accès européen en option, payant, avec moins de fonctions.
- **Votre outil de traçage est un sous-traitant de plus.** Il voit vos prompts. Langfuse, par exemple,
  propose une région européenne hébergée en Irlande (AWS eu-west-1) : à choisir consciemment.
- **Les embeddings et la base vectorielle sont aussi des traitements.** Où sont-ils stockés ?
- **Le fine-tuning augmente le risque de mémorisation** quand il contient des données personnelles,
  selon la CNIL.
- **Les prix bougent et se contredisent.** Les pages que j'ai lues étaient non datées, et deux pages
  de Mistral ne donnaient pas le même tarif pour Large. Je n'en cite donc aucun : regardez la page
  le jour de la décision.

## L'AI Act

L'AI Act évolue : un paquet de simplification a modifié des échéances en 2026. Je n'ai pas pu lire
le texte officiel (la page de suivi du Parlement européen ne se lit pas sans JavaScript), donc je ne
donne aucune date. Si votre projet est concerné, lisez le texte en vigueur.

## Mon propre cas

J'utilise Mistral Large 4 pour mes projets personnels, et mon chatbot appelle l'API de Mistral. En
relisant mon code pour cet article, je constate qu'il appelle le point d'accès global, qui n'a pas
d'engagement régional. Passer au point d'accès européen est possible, avec la majoration et les
limites de fonctions décrites plus haut : c'est un choix que je dois encore faire, en connaissance
de ces compromis.

Si vous voulez suivre l'actualité des modèles français, j'ai deux articles sur ce blog :
[Olala mini 7A1B, le premier LLM souverain d'OVHcloud](/blog/olala-ovh) et
[Mistral à l'automne 2026](/blog/mistral-automne-2026).

## Les questions à poser à un fournisseur

1. Où sont stockées mes données, et où sont-elles traitées ? Sur quel point d'accès ?
2. Qui sont vos sous-traitants, avec quel siège, et quels transferts hors UE ?
3. Mes données servent-elles à l'entraînement ? Par défaut, ou sur option ?
4. Combien de temps conservez-vous les requêtes et les réponses ? Le « zero data retention »
   est-il disponible, pour quelles fonctions ?
5. Quel contrat de sous-traitance (DPA) m'est proposé ?
6. Quelle qualification de sécurité, pour quel périmètre exact ?
7. Quelles fonctions disparaissent avec le point d'accès régional ?
8. Que se passe-t-il à la fin de vie d'un modèle (préavis de retrait) ?

## Ce que cet article n'est pas

Ce n'est pas un classement de modèles, pas une analyse juridique, et pas un avis de conformité. Les
tableaux de ce type vieillissent vite : toutes les pages citées étaient lues le 9 décembre 2026 et
beaucoup ne portent pas de date. Revérifiez avant de décider.

## Sources

- [CNIL — Questions-réponses sur l'utilisation d'un système d'IA générative](https://www.cnil.fr/fr/les-questions-reponses-de-la-cnil-sur-lutilisation-dun-systeme-dia-generative) (18 juillet 2024)
- [Mistral — Where do you store my data](https://help.mistral.ai/en/articles/347629-where-do-you-store-my-data-or-my-organization-s-data) (non datée)
- [Mistral — Regional inference](https://docs.mistral.ai/inference/regional-inference.md) (non datée)
- [OpenAI — Data residency](https://developers.openai.com/api/docs/guides/data-residency) (non datée)
- [Anthropic — Data residency](https://platform.claude.com/docs/en/manage-claude/data-residency) (non datée)
- [Google Cloud — Vertex AI data residency](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/data-residency) (non datée)
- [Microsoft — Data privacy for Azure OpenAI](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/openai/data-privacy) (métadonnée du 5 juin 2026)
- [18 U.S.C. § 2713 — Cornell LII](https://www.law.cornell.edu/uscode/text/18/2713) (non daté)
- [Mistral — Zero Data Retention](https://docs.mistral.ai/admin/monitor-comply/zero-data-retention) (non datée)
- [OpenAI — Your data](https://developers.openai.com/api/docs/guides/your-data) (non datée)
- [Langfuse — régions de données](https://langfuse.com/security/data-regions) (non datée)
- [vLLM — usage stats](https://docs.vllm.ai/en/latest/usage/usage_stats.html) (17 octobre 2025)`,
};
