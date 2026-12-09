// Article de blog : chiffrement authentifie de fichiers en Go.
//
// Convention : String.raw, ${t} pour l'accent grave en ligne, ${fence} pour les
// blocs de code. Les faits viennent de la lecture du depot chiffremento-go-cli
// (outil v2.4.0, format de fichier v4) et du code de la dependance minio/sio
// v0.5.1, avec fichier:ligne verifies par un relecteur. Les tests n'ont pas pu
// etre relances pour cet article (dependance absente du cache) : ce qui est dit
// des tests vient de leur lecture. Les limites sont dites parce que le depot
// les dit deja dans son ROADMAP et son README.

const fence = '```';
const t = '`';

export const chiffrementFichiersGo = {
  heading: 'Chiffrer des fichiers en Go : ce que fait mon outil, et ce qu’il ne fait pas',
  body: String.raw`J'ai écrit un petit outil en ligne de commande pour chiffrer des fichiers avec un mot de
passe : Chiffremento. Il est public, en Go. En le relisant pour cet article, j'ai cherché ce
qu'il garantit vraiment et ce qu'il ne garantit pas. Voici le résultat, avec les décisions de
conception, le format du fichier, et trois limites que je préfère écrire moi-même.

Ce n'est pas un conseil de « faites-le vous-même ». Pour un vrai besoin, utilisez un outil
éprouvé comme age. Cet article explique pourquoi chaque pièce est là.

## Les trois briques

| Rôle | Ce que j'utilise | Pourquoi |
|---|---|---|
| Chiffrement authentifié du contenu | AES-256-GCM (défaut) ou ChaCha20-Poly1305, via la bibliothèque minio/sio v0.5.1 | un fichier modifié doit être refusé, pas déchiffré en bruit |
| Dérivation de la clé depuis le mot de passe | Argon2id : 3 passes, 256 Mio, 4 voies, sortie de 32 octets | rendre chaque essai de mot de passe coûteux en mémoire |
| Clé de fichier | 32 octets aléatoires par fichier, scellés par le mot de passe | changer de mot de passe sans re-chiffrer le fichier |

« Authentifié » est le mot clé. Un chiffrement sans authentification (AES-CBC, ou CTR seul)
protège la confidentialité mais laisse un attaquant modifier le fichier sans que personne le
voie. Un mode AEAD comme GCM ajoute une étiquette qui échoue si un seul octet change.

## La dérivation de clé : un mot de passe n'est pas une clé

Un mot de passe humain a peu d'entropie. On le transforme en clé avec une fonction volontairement
lente et gourmande en mémoire. Les paramètres par défaut de mon outil :

${fence}go
defaultArgonTime    = uint32(3)
defaultArgonMemory  = uint32(256 * 1024) // en Kio, soit 256 Mio
defaultArgonThreads = uint8(4)
argonKeyLen         = uint32(32)
${fence}

Le sel fait 16 octets, tirés de ${t}crypto/rand${t}, un nouveau par fichier. Mon commentaire de code
annonce environ 144 ms sur une machine de bureau : c'est une mesure déclarée par moi, que je
n'ai pas refaite pour cet article. La RFC 9106 recommande, en second choix, 3 passes, 64 Mio et
4 voies : mes valeurs sont plus gourmandes en mémoire.

Deux détails qui comptent plus que les chiffres :

- **Les paramètres sont écrits dans l'en-tête du fichier** (9 octets). Je peux les augmenter plus
  tard sans casser les anciens fichiers, qui portent leurs propres valeurs.
- **Ils sont bornés avant toute allocation.** Un fichier hostile pourrait annoncer 100 Gio de
  mémoire Argon2 et faire planter la machine qui l'ouvre. Mon code refuse au-delà de 2 Gio, de
  16 passes ou de 16 voies. C'est un déni de service local évité, pas supprimé : un fichier peut
  encore imposer jusqu'à ces bornes.

## Le format du fichier

Chaque fichier chiffré commence par un en-tête de 117 octets, puis le contenu :

${fence}text
magic "CHFRMT03" (8) | version (1) | flags (1) | algorithme (1)
Argon2 : passes (4), mémoire (4), voies (1) | compression (1)
sel (16) | engagement (32) | clé de fichier scellée (48 = clé 32 + étiquette 16)
${fence}

Trois idées à retenir :

1. **Une clé de fichier aléatoire (DEK), scellée par une clé dérivée du mot de passe (KEK).** Le
   contenu est chiffré avec la DEK. Changer de mot de passe revient à réécrire ces 117 octets, quelle
   que soit la taille du fichier. Contrepartie honnête : ${t}passwd${t} ne révoque rien. L'ancien mot
   de passe ouvre toute copie ancienne du fichier, car la DEK n'a pas changé. Mon README le dit.
2. **L'en-tête est authentifié.** Il sert de données associées (AAD) au scellement de la clé : modifier
   un seul octet de l'en-tête fait échouer l'ouverture. Des tests modifient chaque champ un par un.
3. **Un « engagement » de 32 octets permet de distinguer deux erreurs.** Il est dérivé de la clé par
   HKDF et comparé en temps constant avant tout déchiffrement. Résultat : « mauvais mot de
   passe » et « fichier abîmé » ne se confondent pas, et on ne déchiffre rien avec une mauvaise clé.

## Les gros fichiers : ne pas écrire son propre découpage

Le contenu est chiffré par flux, en paquets de 64 Kio, par la bibliothèque minio/sio (format
DARE). Je n'ai pas écrit ce découpage moi-même, et c'est volontaire :

- le **compteur de paquet** est mélangé au nonce : un paquet déplacé s'ouvre avec un mauvais
  nonce et son étiquette échoue (protection contre le réordonnancement) ;
- le **dernier paquet porte un drapeau « final »** : un flux qui s'arrête avant lui est refusé
  (protection contre la troncature) ;
- l'AAD de chaque paquet couvre la version, la suite de chiffrement et la longueur.

Les erreurs classiques d'un découpage maison se logent exactement là : réordonnancement,
troncature, réutilisation de nonce. Mon ROADMAP écarte d'ailleurs XChaCha20 et AES-GCM-SIV :
ils résolvent des problèmes de nonce que ce format n'a pas.

Pour les nonces : la clé du contenu est une DEK aléatoire par fichier, et chaque flux tire son
nonce de référence de ${t}crypto/rand${t}. Une même paire (clé, nonce) ne peut donc pas être réutilisée
d'un fichier à l'autre. Le compteur de paquets est sur 32 bits : au-delà de 2^32 paquets de 64 Kio
(256 Tio), il déborderait sans garde. Hors de portée pratique, mais je ne l'ai pas verrouillé.

## Déchiffrer sans jamais écrire un fichier non authentifié

L'ordre est important :

1. lire et valider l'en-tête ;
2. dériver la clé (Argon2), comparer l'engagement, ouvrir l'enveloppe ;
3. déchiffrer paquet par paquet, chacun étant vérifié avant d'être rendu ;
4. écrire dans un fichier temporaire du même dossier, en 0600 ;
5. seulement à la fin, après authentification complète : synchroniser sur disque, puis renommer.

Si quelque chose échoue, le temporaire est supprimé et la destination n'est jamais touchée.
Ce rename final est atomique : on obtient soit l'ancien fichier, soit le nouveau, jamais un
mélange.

Deux nuances que je dois à la précision :

- pendant le déchiffrement d'un fichier tronqué, du clair partiel existe sur le disque dans le
  temporaire, jusqu'à sa suppression. Cette suppression est un simple ${t}os.Remove${t}, sans effacement
  sécurisé ;
- l'option qui écrit vers un tube (${t}-out -${t}) émet le clair au fil de l'eau, avant de connaître
  l'authenticité de la fin du flux. C'est acceptable vers un pipe, jamais vers un fichier qu'on veut conserver.

## Trois limites que je connais

1. **Un fichier ordinaire coupé juste après l'en-tête se déchiffre en fichier vide, sans erreur.**
   La bibliothèque ne produit aucun paquet pour un clair vide, donc un fichier tronqué à cet endroit
   est indiscernable d'un fichier vide. Le dépôt le documente et l'épingle dans un test plutôt que de
   prétendre le détecter ; les dossiers, eux, sont protégés, parce qu'une archive a toujours une
   charge utile. Conséquence : ne prenez pas un fichier déchiffré de taille nulle pour une
   confirmation d'intégrité.
2. **L'effacement des clés en mémoire est partiel.** Mon code met à zéro les tranches d'octets
   qu'il possède (clé maître, DEK, mot de passe côté appelant). Mais les structures internes des
   chiffreurs gardent une copie de la clé, les blocs de mémoire d'Argon2 ne sont pas remis à zéro, et
   l'interface guidée manipule le mot de passe en ${t}string${t} Go, que le ramasse-miettes libère quand
   il veut. Zéroïser en Go est un effort, pas une garantie.
3. **Le mot de passe n'est pas normalisé.** Je n'ai trouvé aucune normalisation Unicode : un mot de
   passe accentué saisi sur deux systèmes qui n'encodent pas les accents de la même façon pourrait
   ne pas redonner la même clé. C'est une hypothèse que je n'ai pas testée.

Autres choix assumés : pas de suppression sécurisée des fichiers originaux, et en mode pipe
aucune confirmation du mot de passe à la création, donc une faute de frappe passe.

## Les preuves, et ce qu'elles ne prouvent pas

Ce qui est en place : des fichiers de référence figés pour que le format ne change pas en silence,
des tests qui modifient un octet de chaque champ de l'en-tête, des tests de falsification du corps,
du fuzzing, des tests de mutation dans le CI, et un fichier de spécification qui relie chaque règle
à ses tests. Ce qui manque : un test de troncature sur une frontière de paquet, de réordonnancement
de paquets, et des vecteurs de test Argon2 ou HKDF externes. Les garanties de troncature et de
réordonnancement reposent sur la bibliothèque, pas sur une preuve locale.

## Ce que je retiens

- **Déléguer le découpage authentifié** à une bibliothèque, mais tester les bords (flux vide).
- **Une clé de fichier aléatoire scellée par le mot de passe**, pour changer de mot de passe sans
  tout re-chiffrer, en sachant que cela ne révoque pas les anciennes copies.
- **Authentifier l'en-tête** et **borner tout paramètre lu dans un fichier** avant d'allouer.
- **Ne jamais mettre un fichier non authentifié sous son nom final** : temporaire, vérification, rename.
- **Savoir où se situe le risque quantique.** Un chiffrement par mot de passe n'a pas de clé publique à casser ; voir [l'article sur le chiffrement post-quantique](/blog/chiffrement-post-quantique).
- **Écrire ses limites.** Un outil de chiffrement honnête dit ce qu'il ne fait pas.

## Sources

- [Chiffremento CLI — dépôt GitHub](https://github.com/ValMtp3/chiffremento-go-cli)
- [RFC 9106 — Argon2](https://www.rfc-editor.org/rfc/rfc9106)
- [minio/sio — format DARE](https://github.com/minio/sio)
- [age — outil de chiffrement de fichiers](https://github.com/FiloSottile/age)`,
};
