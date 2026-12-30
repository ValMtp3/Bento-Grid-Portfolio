# Chatbot du portfolio sur Cloudflare

Le navigateur appelle `POST /api/chat`. Le Worker vérifie Turnstile, sélectionne
les sections du CV, modère la question puis transmet la réponse de Workers AI au
fur et à mesure. Le CV est embarqué dans le programme, sans opération KV,
sans stockage des conversations par le Worker et sans service sur le VPS.

## Préparer le Worker

1. Compte Cloudflare : vérifier que Workers est sur **Free**, que Workers AI est
   accessible et qu'il reste de la marge dans **Workers Requests** et **Workers
   AI**. Le quota KV est séparé. Vérifier également **Workers Routes** pour les
   routes CrowdSec : la route exacte `valentin-fiess.fr/api/chat` l'emporte sur
   une route générique. Ce chemin est protégé par Turnstile et par la limite
   du Worker ; il ne passera pas automatiquement par le Worker CrowdSec.
   Vérifier que l'identifiant de limite `48731` n'est pas déjà utilisé sur le compte.
2. Depuis le portfolio, générer le corpus depuis le dossier local du Space.
   Relire les données avant publication. Le fichier généré est ignoré par Git ;
   il n'est pas inclus dans le site Vite. Après une mise à jour du CV, régénérer le
   fichier puis redéployer le Worker.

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
   Variables and Secrets**, ajouter `TURNSTILE_SECRET_KEY` de type **Secret**.
   Utiliser la clé privée du widget dont la clé publique est déjà utilisée
   dans `VITE_TURNSTILE_SITE_KEY`. Ne pas mettre cette clé privée dans une
   variable Vite ni dans le fichier TOML.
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
   n'y a pas de retour automatique vers Hugging Face quand le quota IA est épuisé.
3. Tester le widget et `/chatbot` : deux questions successives, une relance qui
   utilise l'historique, une interruption, le formulaire de contact et quelques
   réponses sur les expériences et les projets. Mesurer aussi la consommation
   réelle de Workers AI : la modération et la génération utilisent son quota.
4. Après validation, désactiver la tâche GitHub **Keep Chatbot Alive** et
   mettre en pause le Space, sinon son URL publique restera accessible.
   Avant cette mise en pause, retirer la variable de build et reconstruire suffit
   à revenir à la version précédente.

### Écarts à valider avant la bascule

- Le nouveau chemin n'envoie pas de trace à Langfuse et utilise un instantané
  du CV au lieu de sa lecture distante. Le fournisseur IA et le modèle de
  modération changent.
- Le Worker sans stockage ne reprend pas les compteurs métier de l'ancien
  Space (20 messages par discussion, répétitions, fenêtres horaires, seuil
  global). Il garde la vérification à chaque envoi, le plafond par IP, les
  limites de taille et les plafonds Cloudflare.

Sources : [Workers KV](https://developers.cloudflare.com/kv/platform/pricing/),
[Workers](https://developers.cloudflare.com/workers/platform/limits/),
[Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/),
[Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/),
[limitation de débit](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
