# Chatbot du portfolio sur Cloudflare

Le navigateur appelle `POST /api/chat`. Le Worker vérifie Turnstile et la limite
par IP, lit le Google Sheet avec repli sur le CV embarqué, puis utilise les mêmes
options de modération et de génération Mistral que le Space. Le Durable Object
SQLite conserve seulement un horaire pour espacer les appels Mistral de 350 ms.
Le chat n'utilise ni Workers AI, ni KV, ni le VPS.

## Préparer le Worker

1. Compte Cloudflare : vérifier que Workers est sur **Free** et qu'il reste de la
   marge dans les quotas Workers et Durable Objects. Vérifier les conditions et
   les quotas du compte Mistral séparément. Vérifier **Workers Routes** pour les
   routes CrowdSec : la route exacte `valentin-fiess.fr/api/chat` l'emporte sur
   une route générique. Ce chemin est protégé par Turnstile et par la limite
   du Worker ; il ne passera pas automatiquement par le Worker CrowdSec.
   Vérifier que l'identifiant de limite `48731` n'est pas déjà utilisé sur le compte.
2. Depuis le portfolio, générer le corpus depuis le dossier local du Space.
   Le script extrait le prompt exact, les paramètres Mistral et les mots-clés
   avec le CV de secours. Le fichier généré est ignoré par Git et n'est pas
   inclus dans Vite. Mettre à jour le Google Sheet normalement ; régénérer le
   fichier et redéployer seulement pour modifier la copie de secours ou le
   réglage du moteur.

   ```sh
   python3 scripts/cloudflare-chat/prepare-corpus.py "../chatbot ia CV"
   pnpm test
   ```

3. Après accord pour déployer le Worker, utiliser un exécutable Wrangler de
   confiance. Laisser `workers.dev` et les adresses de prévisualisation
   désactivés.

   ```sh
   cd scripts/cloudflare-chat
   wrangler login
   wrangler deploy --dry-run
   wrangler deploy
   ```

   Dans **Workers & Pages → portfolio-chatbot → Settings →
   Variables and Secrets**, conserver `TURNSTILE_SECRET_KEY` et configurer
   `MISTRAL_API_KEY` à partir de `mistral_key`, `DATA_URL` à partir du Sheet,
   et `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_BASE_URL` ainsi que
   les valeurs facultatives `LANGFUSE_RELEASE` et `LANGFUSE_TRACING_ENVIRONMENT`
   du Space. Les clés privées restent des **Secrets** du Worker.
   Si aucune règle gratuite de limitation du WAF n'est déjà utilisée, on peut
   aussi en cibler une sur `POST /api/chat` pour filtrer avant l'exécution du
   Worker. Sa limite intégrée par IP (30 par minute et par emplacement Cloudflare)
   est indépendante de KV.

## Vérifier et basculer le site

1. Avant d'activer le widget : un `GET /api/chat` doit répondre `405`, un `POST`
   sans jeton `400` et un jeton invalide `403`. Vérifier les autres routes du site
   ainsi que les règles CrowdSec. La réponse IA ne doit partir qu'avec un vrai
   jeton `chat` délivré pour `valentin-fiess.fr`. Vérifier qu'un jeton déjà
   utilisé est ensuite refusé.
2. Dans GitHub, définir la **variable** du dépôt `VITE_CHATBOT_BACKEND` à
   `cloudflare`, puis reconstruire le site. Le navigateur appellera la route du
   même domaine. Sans cette variable, l'ancien chemin reste sélectionné ; il
    n'y a pas de retour automatique vers Hugging Face quand le quota Mistral est épuisé.
3. Tester le widget et `/chatbot` : deux questions successives, une relance qui
   utilise l'historique, une interruption, le formulaire de contact et quelques
    réponses sur les expériences et les projets. Vérifier dans Langfuse
    que le modèle utilisé, ses jetons et le regroupement par conversation remontent.
4. Après validation, désactiver la tâche GitHub **Keep Chatbot Alive** et
   mettre en pause le Space, sinon son URL publique restera accessible.
   Avant cette mise en pause, retirer la variable de build et reconstruire suffit
   à revenir à la version précédente.

### Écarts à valider avant la bascule

- Le dernier CV Google Sheet connu est mémorisé par instance du Worker, comme
  il l'était en mémoire dans le processus du Space.
- Le Worker ne reprend pas les compteurs métier de l'ancien
  Space (20 messages par discussion, répétitions, fenêtres horaires, seuil
  global). Il garde la vérification à chaque envoi, le plafond par IP, les
  limites de taille et les plafonds Cloudflare.

Sources : [Workers KV](https://developers.cloudflare.com/kv/platform/pricing/),
[Workers](https://developers.cloudflare.com/workers/platform/limits/),
[Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/),
[Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/),
[limitation de débit](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
