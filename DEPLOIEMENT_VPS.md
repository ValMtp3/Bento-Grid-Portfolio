# Déploiement automatique sur le VPS

À chaque push sur `main`, GitHub Actions construit le site et l'installe sur le VPS.
Ce document est la référence ; la mise en place se fait **une seule fois**.

> **Règle : la CI d'abord.** Le déploiement normal passe toujours par GitHub
> Actions. Ce document sert à la mettre en place, puis de **solution de secours**
> quand la CI échoue ou est indisponible : voir « Si la CI échoue : déploiement
> manuel depuis le VPS ». Une seule exception à « CI d'abord » : `nginx.conf`,
> que la CI n'envoie pas (étape 7).

> **Confidentialité :** ce document ne contient aucune valeur réelle
> d'infrastructure (hôte, port SSH, compte administrateur). Ces valeurs vivent
> uniquement dans les secrets GitHub (`VPS_HOST`, `VPS_USER`, `VPS_SSH_PORT`,
> `VPS_KNOWN_HOSTS`, ...) et dans tes notes locales — jamais dans ce dépôt.

## L'infrastructure en place

```
Internet → conteneur npm (Nginx Proxy Manager, HTTPS)
             → conteneur static-site (nginx:alpine, port 8099)
                  monte /srv/www/valentin-fiess.fr en lecture seule
                  sous /usr/share/nginx/html
```

| Élément | Chemin |
|---|---|
| Dossier du site (hôte) | `/srv/www/valentin-fiess.fr` |
| Même dossier vu du conteneur | `/usr/share/nginx/html` |
| Config nginx du site | `/home/<user-vps>/static-site/nginx.conf` (source : `scripts/deploy/nginx.conf`, voir étape 7) |
| Fichier compose | `/home/<user-vps>/static-site/docker-compose.yml` |

## Comment le déploiement fonctionne

```
push sur main
  └─ GitHub Actions : pnpm install → pnpm test → pnpm build
       └─ tar.gz de dist/ envoyé par SSH
            └─ VPS : extraction dans releases/<horodatage>/
                 └─ bascule du lien "current" (instantanée)
                      └─ smoke test : le site répond-il en 200 ?
```

Structure cible sur le VPS :

```
/srv/www/valentin-fiess.fr/
├── releases/
│   ├── 0000-initial/          ← le site tel qu'il était avant la bascule
│   └── 20260912T140718Z-13891/
└── current -> releases/20260912T140718Z-13891
```

Quatre idées derrière ce montage :

1. **Le VPS ne construit rien.** Il reçoit un dossier fini. Aucune clé d'API de build
   (EmailJS, Turnstile) n'a besoin d'exister sur le serveur.
2. **La bascule est atomique.** Le site servi est le lien `current`. Le déploiement
   prépare la nouvelle version à côté, puis fait pointer le lien dessus en une seule
   opération. C'est un aiguillage de train : on prépare la voie, puis on bascule
   l'aiguille. Aucun visiteur ne tombe sur un site à moitié copié.
3. **La clé SSH donnée à GitHub ne peut rien faire d'autre.** Elle est verrouillée sur
   un script unique (`command="..."`). Même volée, elle ne donne pas de shell.
4. **L'archive est inspectée avant extraction.** Toute archive sans `index.html`, ou
   contenant un lien symbolique ou un fichier spécial, est rejetée — et le site en
   place continue d'être servi.

Place occupée : environ 22 Mo par version, 5 versions conservées, soit **~110 Mo**.

---

## Étape 1 — Utilisateur dédié et arborescence (sur le VPS)

```bash
# Utilisateur de déploiement. Son dossier personnel est volontairement SÉPARÉ
# du dossier servi : c'est là que vivra authorized_keys, et /srv/www est monté
# en entier dans le conteneur nginx.
#
# Le shell est /bin/sh et non nologin : SSH exécute la commande forcée
# (command="...") À TRAVERS le shell de l'utilisateur. Avec nologin, toute
# connexion échouerait. Ce n'est pas le shell qui verrouille ce compte, ce sont
# command=, no-pty et l'absence de mot de passe (étape 3).
sudo adduser --system --group --home /home/deploy --shell /bin/sh deploy

# La release initiale reçoit une copie du site actuellement en ligne : elle sert
# de filet si la bascule se passe mal.
sudo mkdir -p /srv/www/valentin-fiess.fr/releases/0000-initial
cd /srv/www/valentin-fiess.fr
sudo find . -mindepth 1 -maxdepth 1 ! -name releases ! -name current \
  -exec cp -a {} releases/0000-initial/ \;

sudo ln -sfn releases/0000-initial current

sudo chown -R deploy:deploy /srv/www/valentin-fiess.fr
sudo find /srv/www/valentin-fiess.fr -type d -exec chmod 755 {} \;
sudo find /srv/www/valentin-fiess.fr -type f -exec chmod 644 {} \;
```

À ce stade le site en ligne n'a pas bougé : nginx sert toujours l'ancien chemin, qui
existe encore. `current` attend à côté.

---

## Étape 2 — Installer le script de réception

Copier `scripts/deploy/vps-receive-release.sh` (présent dans ce dépôt) sur le VPS, puis :

```bash
sudo install -o root -g root -m 755 vps-receive-release.sh /usr/local/bin/deploy-portfolio
```

**Propriétaire root, pas deploy** : l'utilisateur de déploiement ne doit pas pouvoir
modifier le script qui le contraint, sinon le verrou se déverrouillerait lui-même.

---

## Étape 3 — Clé SSH verrouillée

Sur ton Mac :

```bash
ssh-keygen -t ed25519 -C 'github-actions-deploy' -f ~/.ssh/portfolio_deploy -N ''
```

- `~/.ssh/portfolio_deploy` → **clé privée**, ira dans les secrets GitHub.
- `~/.ssh/portfolio_deploy.pub` → **clé publique**, ira sur le VPS.

La clé privée ne doit jamais être déposée sur le VPS ni commitée.

Sur le VPS :

```bash
sudo mkdir -p /home/deploy/.ssh
sudo chmod 700 /home/deploy/.ssh

# Remplacer "ssh-ed25519 AAAA..." par le contenu de portfolio_deploy.pub
sudo tee /home/deploy/.ssh/authorized_keys > /dev/null <<'EOF'
command="/usr/local/bin/deploy-portfolio",no-agent-forwarding,no-port-forwarding,no-pty,no-user-rc,no-X11-forwarding ssh-ed25519 AAAA...REMPLACE_MOI... github-actions-deploy
EOF

sudo chown -R deploy:deploy /home/deploy/.ssh
sudo chmod 600 /home/deploy/.ssh/authorized_keys
sudo chown deploy:deploy /home/deploy
sudo chmod 750 /home/deploy
```

| Option | Ce qu'elle bloque |
|---|---|
| `command="..."` | Toute commande autre que le script de déploiement |
| `no-pty` | L'ouverture d'un terminal interactif |
| `no-port-forwarding` | L'usage du VPS comme tunnel vers ton réseau interne |
| `no-agent-forwarding` | La réutilisation de la clé pour rebondir ailleurs |

Le shell `/bin/sh` de l'utilisateur ne rouvre aucune porte : `command="..."` remplace
toute commande demandée par le client, y compris une demande de session interactive.
Le shell ne sert qu'à lancer le script de déploiement.

---

## Étape 4 — Secrets GitHub

`Settings → Secrets and variables → Actions → New repository secret` :

| Secret | Valeur |
|---|---|
| `VPS_HOST` | IP ou nom d'hôte du VPS |
| `VPS_USER` | `deploy` |
| `VPS_SSH_PORT` | `<port-ssh>` — le SSH de ce VPS n'ecoute pas sur le port 22 |
| `VPS_SSH_KEY` | Contenu complet de `~/.ssh/portfolio_deploy` (`pbcopy < ~/.ssh/portfolio_deploy`) |
| `VPS_KNOWN_HOSTS` | Empreinte du VPS, voir ci-dessous |
| `VITE_EMAILJS_SERVICE_ID` | Depuis ton `.env` local |
| `VITE_EMAILJS_TEMPLATE_ID` | Depuis ton `.env` local |
| `VITE_EMAILJS_API` | Depuis ton `.env` local |
| `VITE_TURNSTILE_SITE_KEY` | Depuis ton `.env` local |

L'empreinte du serveur (`VPS_KNOWN_HOSTS`) est sa carte d'identité : sans elle, GitHub
se connecterait à n'importe quel serveur répondant à cette adresse. **Sur le VPS** :

```bash
# -4 est indispensable : sans lui, ifconfig.me renvoie l'adresse IPv6, que les
# runners GitHub ne savent pas joindre.
echo "[$(curl -s -4 ifconfig.me)]:<port-ssh> $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"
```

Le format `[adresse]:port` est obligatoire dès que SSH n'écoute pas sur le port 22 :
sans les crochets, OpenSSH ne retrouve pas l'entrée et refuse la connexion.

L'utilisateur `deploy` doit aussi figurer dans `AllowUsers`
(`/etc/ssh/sshd_config.d/00-hardening.conf`), sans quoi la clé est rejetée quoi qu'il
arrive.

> Ne pas utiliser `ssh-keyscan` depuis ton Mac : cette commande fait confiance à ce
> qu'elle reçoit, ce qui annule l'intérêt de la vérification.

---

## Étape 5 — Pointer nginx sur `current`

Une seule ligne change dans `/home/<user-vps>/static-site/nginx.conf` :

```diff
 server {
     listen 8099;
-    root /usr/share/nginx/html;
+    root /usr/share/nginx/html/current;
     index index.html;
```

🔴 **Modifier ce fichier en place, jamais avec `sed -i`.** Docker ne monte pas un
chemin mais le fichier lui-même. `sed -i` écrit un nouveau fichier et remplace
l'ancien : le conteneur reste attaché à l'exemplaire d'origine et ne voit aucun
changement — nginx continue alors de servir l'ancienne racine sans la moindre erreur.
Utiliser un éditeur, ou `tee` qui réécrit le fichier existant :

```bash
sudo cp /home/<user-vps>/static-site/nginx.conf /tmp/ng.conf
sed 's#root /usr/share/nginx/html;#root /usr/share/nginx/html/current;#' /tmp/ng.conf \
  | sudo tee /home/<user-vps>/static-site/nginx.conf > /dev/null
```

Puis :

```bash
docker exec static-site nginx -t          # valider AVANT d'appliquer
docker exec static-site nginx -s reload   # rechargement sans coupure

# Verification indispensable : ce que voit le CONTENEUR, pas l'hote
docker exec static-site grep -n 'root ' /etc/nginx/conf.d/default.conf
curl -s http://localhost:8099/ | head -1
```

Si le conteneur affiche encore l'ancienne racine, c'est que le fichier a été remplacé
et non modifié : `docker restart static-site` rétablit le lien.

Le lien `current` est **relatif** (`releases/xxx`), ce qui lui permet de se résoudre
aussi bien sur l'hôte que dans le conteneur, où le dossier porte un autre chemin.

Une fois le site vérifié en ligne, supprimer les anciens fichiers restés à la racine :

```bash
cd /srv/www/valentin-fiess.fr
sudo find . -mindepth 1 -maxdepth 1 ! -name releases ! -name current -exec rm -rf {} +
```

> ⚠️ **Ne pas ajouter `disable_symlinks on;`.** `current` **est** un lien symbolique :
> nginx renverrait 403 sur tout le site. La seule forme correcte serait
> `disable_symlinks on from=/usr/share/nginx/html/current;`, et ce n'est pas
> nécessaire : le script rejette déjà toute archive contenant un lien symbolique.

---

## Étape 6 — Premier déploiement

Onglet **Actions → Deploy to VPS → Run workflow** (sans rien pousser).

À vérifier dans les logs :
1. `Run tests` au vert.
2. `Verify build output` annonce un nombre de fichiers cohérent.
3. `Deploy to VPS` affiche `[deploy] Release en ligne : ...`.
4. `Smoke test` affiche `Site en ligne (HTTP 200)`.

---

## Étape 7 — Appliquer la config nginx du dépôt

`scripts/deploy/nginx.conf` porte les en-têtes de sécurité, la négociation
Markdown pour les agents, les 404 (JSON pour les chemins de machines, vrai 404
pour toute adresse inconnue), le cache et le format des logs. Le déploiement
GitHub n'envoie que `dist/` : **ce fichier se recopie à la main**, à refaire à
chaque modification. C'est la seule exception à la règle « on passe d'abord par
la CI » : la CI ne peut pas le déployer. Ordre conseillé : site d'abord (CI),
nginx ensuite. Le tester d'abord en local (`AGENTS.md`, « Tester la config
nginx en local »).

`public/.htaccess` n'a aucun effet ici : nginx ne le lit pas.

Sur ton Mac, envoyer le fichier :

```bash
scp -P <port-ssh> scripts/deploy/nginx.conf <user-vps>@<adresse-du-vps>:/tmp/nginx.conf.new
```

Sur le VPS :

```bash
# 1. Sauvegarde, pour revenir en arrière. Le nom ne finit pas par .conf.
sudo cp /home/<user-vps>/static-site/nginx.conf /home/<user-vps>/static-site/nginx.conf.bak-$(date +%Y%m%d)

# 2. Tester le nouveau fichier dans un conteneur jetable, sans toucher au site.
docker run --rm -v /tmp/nginx.conf.new:/etc/nginx/conf.d/default.conf:ro nginx:alpine nginx -t

# 3. Réécrire le fichier en place (tee, jamais sed -i ni mv : voir étape 5).
sudo tee /home/<user-vps>/static-site/nginx.conf < /tmp/nginx.conf.new > /dev/null

# 4. Valider dans le vrai conteneur, puis recharger sans coupure.
docker exec static-site nginx -t && docker exec static-site nginx -s reload

# 5. Ce que voit le CONTENEUR : doit afficher 1.
docker exec static-site grep -c 'add_header Content-Security-Policy ' /etc/nginx/conf.d/default.conf
```

Vérifier depuis n'importe où :

```bash
curl -sI https://valentin-fiess.fr/ | grep -iE 'content-security|x-content-type|permissions'
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' -H 'Accept: text/markdown' https://valentin-fiess.fr/about
# Attendu : 200 text/markdown; charset=utf-8
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' https://valentin-fiess.fr/.well-known/nexiste-pas
# Attendu : 404 application/json; charset=utf-8
curl -s -o /dev/null -w '%{http_code}\n' https://valentin-fiess.fr/wp-login.php
# Attendu : 404 (une adresse inconnue ne renvoie plus 200 avec l'accueil)
curl -s -o /dev/null -w '%{http_code}\n' https://valentin-fiess.fr/justice
# Attendu : 200 (route sans page pré-rendue, listée dans le map $spa_only_route)
```

**Routes sans page pré-rendue.** Une route Vue qui n'a pas de dossier dans
`dist/` doit figurer dans le `map $spa_only_route` de `nginx.conf` (aujourd'hui
`/justice`), sinon nginx répond 404. Les routes de `src/data/seo.js` sont
pré-rendues : rien à faire pour elles.

**Lire les logs.** Chaque ligne se termine par deux champs ajoutés : le type
servi (`text/markdown` ou `text/html`) et l'en-tête `Accept` demandé. Les
champs d'avant ne bougent pas (`awk -F'"'` : requête `$2`, statut `$3`,
user-agent `$6`, type servi `$8`, Accept `$10`). Les logs sont ceux du
conteneur : ils repartent de zéro à chaque recréation, donc à chaque
déploiement de l'image. Compter les jours réels avant d'annoncer un chiffre.

```bash
# Réponses Markdown servies, par user-agent
docker logs static-site 2>&1 | awk -F'"' '$8 ~ /text\/markdown/ { print substr($6,1,60) }' | sort | uniq -c | sort -rn | head
```

Retour arrière si quelque chose casse :

```bash
sudo tee /home/<user-vps>/static-site/nginx.conf < /home/<user-vps>/static-site/nginx.conf.bak-AAAAMMJJ > /dev/null
docker exec static-site nginx -t && docker exec static-site nginx -s reload
```

**La CSP est bloquante.** Si une fonction du site cesse de marcher après un
changement (icônes, météo, chatbot, formulaire), ouvrir la console du
navigateur : une ligne `violates the following Content Security Policy
directive` donne le domaine à ajouter. Pour tester un nouveau domaine sans
risque, renommer temporairement `Content-Security-Policy` en
`Content-Security-Policy-Report-Only` : le navigateur signale alors sans
bloquer.

---

## Si la CI échoue : déploiement manuel depuis le VPS

À n'utiliser que si la CI ne peut pas être réparée vite (GitHub indisponible,
étape Tailscale ou SSH en échec, runner bloqué). **D'abord** lire les logs de
l'exécution dans l'onglet Actions et le tableau « En cas de problème » plus bas :
la plupart des pannes se corrigent et se relancent avec **Run workflow**.

Le VPS ne construit rien (voir « Quatre idées »). On construit donc sur ton Mac,
puis on donne au script de réception, `/usr/local/bin/deploy-portfolio`, la même
archive que la CI lui aurait envoyée. Il fait les mêmes contrôles (pas de lien
symbolique, `index.html` présent) et la même bascule atomique.

Sur ton Mac, depuis la racine du dépôt, sur la branche à publier :

```bash
pnpm install --frozen-lockfile
pnpm test                                  # la CI s'arrête sur un test rouge, toi aussi
pnpm build                                 # le .env local fournit les 4 clés VITE_*
find dist ! -type f ! -type d              # doit n'afficher RIEN (liens symboliques interdits)
tar -czf /tmp/dist.tar.gz -C dist .
scp -P <port-ssh> /tmp/dist.tar.gz <user-vps>@<adresse-du-vps>:/tmp/dist.tar.gz
```

Sur le VPS, avec ton compte administrateur (celui qui sert à l'étape 7) :

```bash
sudo -u deploy /usr/local/bin/deploy-portfolio < /tmp/dist.tar.gz
# Attendu : "[deploy] Release en ligne : <horodatage>"
rm /tmp/dist.tar.gz
```

Vérifier ensuite depuis n'importe où :

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://valentin-fiess.fr/
# Attendu : 200
```

Notes :

- Sans les clés `VITE_*` dans le `.env`, le build passe mais le formulaire de
  contact et l'anti-spam sont inertes : la CI refuse ce cas, pas cette procédure.
  Vérifier le `.env` avant de lancer `pnpm build`.
- Une release manuelle compte parmi les 5 conservées et se retire avec le
  rollback ci-dessous.
- Le prochain push sur `main` redéploie normalement. Corriger la cause de
  l'échec de la CI avant de pousser, sinon le même échec reviendra.
- Cette procédure repose sur les mêmes éléments que la CI (script de réception,
  utilisateur `deploy`). Si le script lui-même est absent ou cassé, reprendre
  l'étape 2.

---

## Revenir en arrière (rollback)

```bash
ls -1t /srv/www/valentin-fiess.fr/releases      # la plus récente en premier
cd /srv/www/valentin-fiess.fr
sudo -u deploy ln -sfn releases/<VERSION_PRECEDENTE> current.new
sudo -u deploy mv -T current.new current
```

Effet immédiat, aucun redémarrage nginx. `0000-initial` reste le filet de secours vers
la version d'avant l'automatisation. Le prochain push sur `main` remettra en ligne la
version du dépôt : corriger la cause avant de repousser.

---

## En cas de problème

| Symptôme | Cause probable | Correctif |
|---|---|---|
| `Host key verification failed` | `VPS_KNOWN_HOSTS` absent ou mal formé | Refaire l'étape 4 |
| `Permission denied (publickey)` | Mauvaise clé ou `authorized_keys` mal placé | Vérifier l'étape 3 |
| `This account is currently not available` | Le shell de `deploy` est `nologin` | `sudo chsh -s /bin/sh deploy` |
| `[deploy] ERREUR : index.html absent` | Le build a produit un `dist/` vide | Voir l'étape `Build site` dans les logs |
| `[deploy] ERREUR : archive rejetée` | Un lien symbolique dans `dist/` | `find dist ! -type f ! -type d` en local |
| 403 sur tout le site | `root` ne pointe pas sur `current`, ou droits | `docker exec static-site ls -l /usr/share/nginx/html/` |
| Le site ne change pas | nginx sert encore l'ancien chemin | Étape 5, puis `nginx -s reload` |
| Le fichier est bon sur le disque mais pas servi | Le conteneur est resté sur l'ancien exemplaire du fichier de config | `docker restart static-site` |
| `not listed in AllowUsers` | `deploy` absent de la liste blanche SSH | L'ajouter dans `sshd_config.d/00-hardening.conf` |
