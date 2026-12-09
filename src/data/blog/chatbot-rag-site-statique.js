// Article de blog : brancher un chatbot RAG sur un site statique.
//
// Meme convention que site-vue-agents-ia.js : String.raw, ${t} pour l'accent
// grave en ligne, ${fence} pour les blocs de code.
//
// Les faits viennent de la lecture du code du Space et du front (fichier:ligne
// verifies), de la memoire projet sur le piege session_hash (reproduit en
// production le 2026-09-20) et de rien d'autre. Ce qui n'est pas mesure est dit.
// Volontairement absents : l'etat de la verification du captcha cote serveur, les
// limites de debit et la longueur maximale d'entree, qui ne regardent que moi.

const fence = '```';
const t = '`';

export const chatbotRagSiteStatique = {
  heading: 'Brancher un chatbot RAG sur un site statique : sans base vectorielle, avec quelques pièges',
  body: String.raw`Mon portfolio est un site statique : pas de serveur à moi, pas d'API. Pourtant il embarque un
chatbot qui répond à des questions sur mon parcours. Le modèle tourne dans un Space Hugging
Face (Gradio), le site Vue l'appelle depuis le navigateur. Cet article décrit ce montage tel
qu'il est dans mon code, les choix que je referais, et les trois endroits où il a failli
casser.

## L'architecture en une ligne

${fence}text
navigateur (Vue + deep-chat) -- POST puis lecture SSE --> Space Hugging Face (Gradio 6.14) --> API Mistral
${fence}

- **Le front** est un widget de chat (la bibliothèque deep-chat) branché sur un petit client
  ${t}fetch${t}. Il n'y a ni iframe, ni WebSocket, ni client Gradio officiel.
- **Le Space** expose une interface Gradio ${t}ChatInterface${t} et fait appel à l'API de Mistral en HTTP.
- **Le site statique** n'héberge rien d'autre que le widget. Ajouter un chatbot ne demande pas
  de serveur : seulement une adresse à appeler et une politique de sécurité qui l'autorise.

## Un « RAG » sans base vectorielle

Mon corpus est un seul fichier JSON écrit à la main, d'environ 150 lignes, rangé par
sujet (expériences, projets, formations, compétences, contact). Il fait quelques milliers de
tokens en entier. Dans ces conditions, une base vectorielle et des embeddings seraient de
l'outillage pour un problème que je n'ai pas.

Ce que fait mon code à la place :

1. **Un noyau fixe** part à chaque requête : nom, titre, disponibilité, localisation, contact.
2. **Deux sections maximum** s'y ajoutent, choisies par comptage de mots-clés. Chaque section
   a une liste de mots (« stage », « alternance », « stack »…), comparée à la question une fois
   mise en minuscules et privée de ses accents.
3. **Sans intention claire**, le CV complet est envoyé : mieux vaut trop de contexte qu'une
   réponse bancale.

Le commentaire de tête de mon code estime environ 2 200 tokens pour le CV entier contre environ
1 000 pour une question ciblée. C'est une estimation écrite par moi, pas une mesure.

Limites assumées : un synonyme absent de la liste (« boulot » pour « emploi ») ne déclenche
aucune section et renvoie donc le CV complet. C'est un surcoût, pas une erreur. À l'inverse, un
mot ambigu peut déclencher une section dont la question ne parlait pas.

Le jour où le corpus dépasse ce qui tient confortablement dans un prompt, il faudra de vrais
embeddings. Tant qu'il tient, la solution la plus simple est aussi la plus facile à tester : mes
tests Python de sélection tournent avec la bibliothèque standard, sans réseau ni clé.

## Le prompt : dire « je ne sais pas » plutôt qu'inventer

Le prompt système a cinq blocs : le rôle, la longueur (deux à quatre phrases, « la règle la plus
importante »), le ton, la mise en forme et la vérité. Celui-ci tient en une consigne :

« Les infos ci-dessous sont ta seule source. Info absente ? Dis-le franchement et renvoie vers
l'email ou le formulaire de contact. N'invente rien. »

Pour un chatbot de recrutement, une réponse fausse coûte plus cher qu'une réponse qui renvoie
vers moi. Le modèle est appelé avec une température de 0,5 et une réponse plafonnée à 600
tokens. Une chaîne de repli passe à un autre modèle Mistral quand le premier est saturé, et un
modèle de modération filtre les messages avant la génération.

## Le piège n°1 : l'API Gradio en deux temps

Gradio expose les fonctions d'un Space par une API en deux requêtes : un POST soumet la
question et rend un identifiant, puis un GET lit un flux d'événements (SSE) sur cet identifiant.
Version simplifiée de mon client :

${fence}js
const submit = await fetch(apiUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ data: [message, history, conversationId] }),
});
const { event_id } = await submit.json();
const stream = await fetch(apiUrl + '/' + event_id);
const reader = stream.body.getReader();
${fence}

Trois détails qui m'ont coûté du temps :

- **Chaque événement contient la réponse complète à cet instant, pas le morceau qui vient de
  s'ajouter.** Il faut donc remplacer le texte affiché, pas le concaténer. Ma bibliothèque de
  chat, elle, ajoute ce qu'on lui envoie : mon pont recalcule la différence entre deux états.
- **Un paquet réseau peut couper un événement en deux.** Je garde le dernier morceau dans un
  tampon jusqu'au paquet suivant. Un test le vérifie : « supporte un événement coupé en deux
  paquets réseau ».
- **Le délai d'attente est glissant.** Il repart de zéro à chaque paquet reçu : il protège du
  silence, pas de la durée totale. Je l'ai fixé à 90 secondes parce que mon code suppose qu'un
  Space endormi met environ une minute à se réveiller. Je ne l'ai pas chronométré.

## Le piège n°2 : l'identifiant de session qui casse tout

Je voulais relier les messages d'une même discussion pour les suivre dans mon outil de traçage.
L'idée naturelle : envoyer un champ ${t}session_hash${t} dans le POST. Sur la version de Gradio du
Space (6.14), cela fait échouer la lecture du flux : le POST réussit, puis le flux répond
${t}event: error${t} et ${t}404: Not Found${t}. Je l'ai constaté en production le 20 septembre 2026, après
avoir livré cette version, et j'ai dû l'annuler.

Le piège était plus vicieux qu'un simple bug :

- **Mes tests ne pouvaient pas l'attraper.** Ils utilisent un ${t}fetch${t} simulé, qui ne parle jamais
  au vrai Space.
- **Le code que je lisais pour comprendre était d'une autre version.** L'environnement Python
  local avait Gradio 6.25, dont le code gère ce cas. La production tournait en 6.14.

La parade : passer l'identifiant comme une donnée ordinaire dans ${t}data[]${t}, reçue côté Space par
${t}additional_inputs${t}. Un Space qui n'attend que deux valeurs ignore la troisième, ce qui permet de
déployer le front et le Space l'un après l'autre. La leçon générale : **tout changement du contrat
d'appel d'un service tiers se valide par une vraie requête avant de pousser**, pas seulement
par des tests qui simulent la réponse.

## Le piège n°3 : une politique de sécurité qui échoue sans bruit

Mon site envoie une Content-Security-Policy bloquante. Pour que le chatbot fonctionne, elle doit
autoriser le domaine du Space dans ${t}connect-src${t} (les deux ${t}fetch${t}) et celui du captcha
Cloudflare Turnstile dans ${t}script-src${t}, ${t}frame-src${t} et ${t}connect-src${t}.

Quand un domaine manque, **rien n'indique la cause au visiteur** :

- un ${t}fetch${t} bloqué par la CSP échoue avec une erreur réseau générique, sans code HTTP : mon
  front affiche « une erreur est survenue lors de la connexion » ;
- le captcha qui ne se charge pas laisse le champ de saisie verrouillé, avec « vérification de
  sécurité en cours » indéfiniment.

La seule trace précise est une ligne dans la console du navigateur. Ma méthode : faire tourner
la politique en mode ${t}Content-Security-Policy-Report-Only${t} d'abord, vérifier la page du chatbot
sans aucune violation, puis la rendre bloquante. Et ne pas supposer que mes tests la couvrent :
aucun ne vérifie la présence de ces domaines dans la politique.

## Traiter la réponse du modèle comme un contenu non fiable

Le modèle produit du Markdown, que le widget transforme en HTML. Or la bibliothèque de chat
remplace sa propre validation d'URL par une fonction qui accepte tout. J'ai donc ajouté une
étape : tout lien dont le schéma n'est pas connu comme sûr est remplacé par son libellé seul,
y compris quand le schéma est caché par des entités HTML (${t}java&#115;cript:${t}) ou des caractères de
contrôle. Le HTML brut reste échappé. Le principe : **on n'autorise que ce qu'on sait sûr, on ne
devine pas ce qui est dangereux.**

## Ce que je referais, ce que je ne sais pas

- **Je referais** : le corpus simple et testable, le message « je ne sais pas », la validation
  par requête réelle avant tout changement de protocole, la politique de sécurité d'abord en
  mode rapport.
- **Je ne sais pas encore** : la latence et le coût réels (je n'ai pas de mesures, seulement
  des commentaires qualitatifs dans le code), et comment le montage se comporte sous une
  charge importante.
- **Je ne le présente pas comme un modèle de production.** C'est un chatbot de portfolio : un
  seul fichier de données, un trafic faible. Un vrai produit demanderait de vrais embeddings, des
  évaluations de qualité de réponse et un suivi des coûts.

## Sources

- [MDN — Content-Security-Policy](https://developer.mozilla.org/fr/docs/Web/HTTP/Headers/Content-Security-Policy)
- [Cloudflare Turnstile — documentation](https://developers.cloudflare.com/turnstile/)`,
};
