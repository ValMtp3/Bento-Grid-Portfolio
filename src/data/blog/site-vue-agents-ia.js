// Article de blog : rendre un site Vue lisible par les agents IA.
//
// Le corps est ecrit avec String.raw : les antislashs des regex nginx restent
// tels quels. Le code en ligne utilise ${t} et les blocs ${fence}, parce qu'un
// accent grave ne peut pas figurer tel quel dans un gabarit JavaScript (et \`
// laisserait l'antislash dans le texte avec String.raw).
//
// Regle de ce fichier : chaque chiffre vient d'une mesure faite sur ce site ou
// d'une page lue et citee avec sa date. Ce qui n'a pas pu etre verifie est dit.

const fence = '```';
const t = '`';

export const siteVueAgentsIa = {
  heading: 'Rendre un site Vue lisible par les agents IA : ce qui marche, ce qui est spéculatif',
  body: String.raw`Mon portfolio est une application Vue 3, donc une page vide tant que le JavaScript
n'a pas tourné. Pour qu'un robot d'IA y trouve du texte, j'ai ajouté un prérendu, un
${t}robots.txt${t} explicite, des jumeaux Markdown et plusieurs fichiers « pour les agents ».
Douze jours de logs nginx plus tard, voici ce qui sert, ce qui ne sert à rien de prouvé, et
ce que j'ai cassé en route.

## La réponse courte

- **Ce qui a une base solide** : du contenu dans le HTML initial, un ${t}robots.txt${t} qui distingue
  les robots d'entraînement, de recherche et d'action utilisateur, un sitemap, du JSON-LD
  valide, des erreurs 404 qui répondent 404.
- **Ce qui est un pari à faible coût** : les jumeaux Markdown négociés par l'en-tête
  ${t}Accept${t}. Des agents les lisent, mais rien ne prouve que cela change leurs réponses.
- **Ce qui est spéculatif** : ${t}llms.txt${t}, ${t}ai-catalog.json${t}, ${t}ard.json${t}, ${t}schemamap.xml${t}.
  Je les publie parce qu'ils sont générés et ne coûtent presque rien, pas parce que j'ai
  mesuré un effet.

Google le dit lui-même dans son guide d'optimisation pour l'IA générative : « optimizing for
generative AI search is optimizing for the search experience, and thus still SEO. » Et sur les
fichiers dédiés : « You don't need to create new machine readable files, AI text files, markup,
or Markdown to appear in Google Search » (page consultée le 9 décembre 2026, sans date
affichée).

## Le problème d'une application Vue

Le fichier ${t}index.html${t} d'un projet Vue de départ ne contient presque aucun texte. Sur mon
dépôt, sa source compte 7 mots. Tout le reste est construit dans le navigateur par le
JavaScript. Googlebot sait exécuter du JavaScript. Je ne sais pas, pour chaque robot d'IA, s'il
le fait, et je n'ai pas trouvé de documentation qui le garantisse. Ma position est donc de ne
dépendre d'aucun rendu : le texte doit être dans la réponse HTTP.

Je n'ai pas migré vers Nuxt. Un script, ${t}scripts/prerender.mjs${t}, écrit après le build une
coquille HTML par route dans ${t}dist/${t}, avec ses balises ${t}<title>${t} et ${t}<meta>${t}, son JSON-LD et le
texte de la page. Le résultat sur le build du 9 décembre 2026 : 669 mots lisibles sans
JavaScript pour l'article sur Olala, 491 pour la page « À propos ».

Deux limites, que je préfère écrire que découvrir plus tard :

- Vue efface ce bloc quand il monte l'application. Il n'y a pas d'hydratation : le texte
  prérendu est une version « pour les clients sans JavaScript », pas le rendu final. Les deux
  doivent rester cohérents, sinon un agent lit autre chose que ce que voit un humain.
- Chaque nouvelle route doit être déclarée dans la source de contenu. Une route oubliée fait
  échouer mon build avec une erreur explicite, plutôt que de publier une coquille vide.

## robots.txt : trois familles de robots, pas une

Les éditeurs séparent maintenant l'entraînement, la recherche et les actions déclenchées par un
utilisateur. Autoriser ou bloquer « OpenAI » en bloc n'a plus de sens.

| Robot | Rôle déclaré | robots.txt | Source (date) |
|---|---|---|---|
| OAI-SearchBot | recherche ChatGPT | OpenAI recommande de l'autoriser | OpenAI, non datée |
| GPTBot | entraînement des modèles | le bloquer signifie « pas d'entraînement » | OpenAI, non datée |
| ChatGPT-User | visite à la demande d'un utilisateur | « robots.txt rules may not apply » | OpenAI, non datée |
| ClaudeBot | entraînement | Anthropic dit respecter robots.txt | Anthropic, 4 nov. 2026 |
| Claude-User | agit pour un utilisateur de Claude | pas de règle propre sur la page | Anthropic, 4 nov. 2026 |
| Claude-SearchBot | qualité des résultats de recherche | règle générale de la page | Anthropic, 4 nov. 2026 |
| PerplexityBot | liens dans les résultats Perplexity | contrôlable par robots.txt | Perplexity, non datée |
| Perplexity-User | récupération à la demande | « generally ignores robots.txt rules » | Perplexity, non datée |

Conséquence pratique : un robot lancé par un utilisateur peut ne pas écouter votre
${t}robots.txt${t}. Pour l'empêcher d'accéder à une page, il faut un contrôle côté serveur, pas une
ligne dans un fichier texte.

Je n'ai pas trouvé de page de documentation pour ${t}MistralAI-User${t} dans l'aide et la documentation
Mistral que j'ai parcourues, alors qu'il apparaît dans mes logs. Je l'ai autorisé dans ${t}robots.txt${t} sans pouvoir citer de source sur son comportement.

Mon ${t}robots.txt${t} autorise tous ces robots, y compris l'entraînement. C'est un choix éditorial,
cohérent avec un portfolio fait pour être trouvé. Il se défend moins pour un site qui vit de
son contenu.

## Les jumeaux Markdown négociés

Chaque page a un jumeau ${t}/<page>.md${t}. nginx le sert quand le client envoie
${t}Accept: text/markdown${t} ou ajoute ${t}?mode=agent${t}. Sinon, la page HTML reste servie. Un jumeau
absent ne provoque jamais de 404.

Cloudflare a documenté la même idée le 12 février 2026 sous le nom « Markdown for Agents »,
en bêta : l'en-tête ${t}Accept: text/markdown${t} déclenche la conversion, et la page du blog
annonce, pour son propre article, 16 180 tokens en HTML contre 3 150 en Markdown. Cloudflare
affirme aussi que des outils comme Claude Code et OpenCode envoient cet en-tête. C'est une
déclaration de l'éditeur, que je n'ai pas vérifiée moi-même.

Le cœur de ma configuration nginx :

${fence}nginx
# Un agent demande le Markdown par l'en-tête Accept ou par ?mode=agent.
map $http_accept $accepts_markdown {
    "~*(^|,)\s*text/markdown([;,]|$)"  1;
    default  0;
}

map $arg_mode $agent_mode {
    ~*^agent$  1;
    default  0;
}

map "$accepts_markdown$agent_mode" $serve_markdown {
    ~1  1;
    default  0;
}
${fence}

Puis, dans le bloc ${t}server${t}, un ${t}rewrite${t} vers le jumeau uniquement si le fichier existe.
Les en-têtes ${t}Vary: Accept${t} sont posés pour que les caches ne mélangent pas les deux versions.

Mesure sur le build du 9 décembre 2026 : le jumeau Markdown fait 28 % du poids de la page
HTML pour l'article Olala (5 025 octets contre 17 975) et 24 % pour « À propos ». La
comparaison est partielle : le HTML contient aussi les balises ${t}<head>${t} et le JSON-LD. C'est un
ordre de grandeur, pas un gain de tokens mesuré.

## Ce que disent douze jours de logs

Mes logs nginx remontent au 27 novembre 2026 : le conteneur repart de zéro à chaque
déploiement, donc la fenêtre est courte. Échantillon petit, lecture prudente.

| User-agent | Ce que j'ai relevé |
|---|---|
| ClaudeBot | robots.txt (5), sitemap.xml (5), 9 jumeaux ${t}.md${t} différents, une requête chacun |
| GPTBot | sitemap.xml (13), accueil (7), llms.txt (2), index.md (1) |
| PerplexityBot | robots.txt (4), l'article Olala (4), un autre article (1), sitemap.xml (1) |
| Claude-User | robots.txt (3), accueil (3), projets.md (1) |
| MistralAI-User | 5 URL HTML (deux fois chacune, dont deux qui n'existent pas), 11 jumeaux ${t}.md${t}, llms.txt (1) |

Ce que j'en tire :

- **Des agents connus lisent bien les jumeaux Markdown.** Je ne sais pas comment ils les
  trouvent : en-tête ${t}Link${t}, sitemap ou ${t}llms.txt${t}. Rien ne dit non plus qu'ils les
  utilisent ensuite dans une réponse.
- **${t}llms.txt${t} est lu surtout par d'autres choses que les grands assistants.** ExaSearchBot
  (7 requêtes), GPTBot (2) et des outils SEO ou de sécurité. Aucune ligne avec ClaudeBot,
  OAI-SearchBot ou PerplexityBot dans ce que j'ai extrait. C'est cohérent avec l'expérience
  d'OtterlyAI (page mise à jour le 5 février 2026) : sur un site de test, 84 requêtes visaient
  ${t}/llms.txt${t} sur plus de 62 100 visites de robots d'IA en 90 jours.
- **Un nom de robot dans un user-agent ne prouve rien.** Dans mes logs, de prétendus
  « OAI-SearchBot » demandaient ${t}/zxz.php${t} ou ${t}/wp_blog.php${t} : des scanners qui usurpent le nom
  pour passer. Un vrai robot de recherche ne cherche pas ça. Je n'utilise donc plus le compte
  brut par user-agent comme mesure.
- **Un user-agent MistralAI-User a demandé ${t}/cv${t} et ${t}/a-propos${t}.** Ces deux pages n'existent pas.
  Quelqu'un ou quelque chose a deviné des URL, et c'est ce qui m'a fait remarquer le problème suivant.

## L'erreur que j'ai repérée : un 200 pour tout

Dans une application monopage, nginx renvoie ${t}index.html${t} pour toute adresse inconnue, pour
que le routeur Vue prenne la main. Résultat : ${t}/wp-login.php${t}, ${t}/author-sitemap.xml${t} ou
${t}/vite.config.ts${t} répondaient ${t}200${t} avec ma page d'accueil. Pour un moteur, c'est un « soft
404 ». Pour un scanner, c'est la preuve que le fichier existe.

Le correctif garde le corps (le routeur affiche ma page 404 au visiteur) mais change le statut :

${fence}nginx
location / {
    try_files $uri $uri/index.html @spa_fallback;
}

location @spa_fallback {
    if ($spa_only_route) {
        rewrite ^ /index.html last;
    }
    error_page 404 /index.html;
    return 404;
}
${fence}

Le prérendu produit un dossier pour chaque route connue, donc ${t}try_files${t} les trouve avant le
repli. Une route Vue sans coquille prérendue doit être listée dans le ${t}map $spa_only_route${t}.
Je l'ai testé en local avec l'image ${t}nginx:alpine${t}, la même que sur le serveur : les pages
réelles répondent ${t}200${t}, les adresses inconnues ${t}404${t}, la négociation Markdown fonctionne
toujours. Au 9 décembre 2026, ce correctif est écrit et testé, mais pas encore recopié sur le
serveur : vérifiez avec ${t}curl -I${t} sur une adresse inventée avant de lire cet article comme un
état de ma production.

Un piège nginx à connaître : un ${t}add_header${t} placé dans un bloc ${t}location${t} efface tous ceux du
bloc ${t}server${t}. Les en-têtes de sécurité restent donc au niveau ${t}server${t}.

## Par quoi commencer

1. **Vérifier ce que reçoit un robot sans JavaScript** : ${t}curl -s https://votre-site/ | grep -c "<h1"${t}. Zéro veut dire que le contenu n'est pas dans le HTML.
2. **Prérendre ou rendre côté serveur.** Un script de prérendu suffit pour un site statique.
3. **Écrire un ${t}robots.txt${t} qui distingue entraînement, recherche et action utilisateur**, en
   sachant que ce dernier peut l'ignorer.
4. **Publier un sitemap et du JSON-LD valides**, et faire répondre 404 aux pages absentes.
5. **Mesurer avant d'ajouter des fichiers « pour l'IA »** : lire vos propres logs, avec un
   user-agent comme indice et jamais comme preuve.
6. **N'ajouter ${t}llms.txt${t} ou un jumeau Markdown que si leur coût est nul**, et sans leur
   attribuer d'effet.

## Ce que cet article ne démontre pas

Je n'ai mesuré aucune citation de mon site dans une réponse d'assistant, ni aucun effet sur un
classement. Douze jours de logs sur un site personnel ne permettent pas de généraliser. Les
chiffres de tokens de Cloudflare sont ceux de leur page, pas les miens. Je les revérifierai
dans quelques semaines, avec un champ de log qui note le type de contenu réellement servi.

## Sources

- [Google — Guide d'optimisation pour la recherche générative](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (consulté le 9 décembre 2026)
- [OpenAI — Overview of OpenAI Crawlers](https://developers.openai.com/api/docs/bots) (non datée)
- [Anthropic — Does Anthropic crawl data from the web](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) (4 novembre 2026)
- [Perplexity — Bots](https://docs.perplexity.ai/guides/bots) (non datée)
- [Cloudflare — Introducing Markdown for Agents](https://blog.cloudflare.com/markdown-for-agents/) (12 février 2026)
- [OtterlyAI — The llms.txt experiment](https://otterly.ai/blog/the-llms-txt-experiment/) (mise à jour le 5 février 2026)
- [llmstxt.org — la proposition llms.txt](https://llmstxt.org/) (publiée le 3 septembre 2024)`,
};
