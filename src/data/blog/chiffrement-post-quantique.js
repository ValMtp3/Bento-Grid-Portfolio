// Article de blog : chiffrement post-quantique, ce qu'il faut craindre.
//
// Convention : String.raw, ${t} pour l'accent grave en ligne.
//
// Regles : seules les phrases relues a la source brute le 2026-12-09 sont citees
// entre guillemets (NIST IR 8547 final et declaration commune ONCD/NSA/CISA du
// 2026-12-02 lues dans les PDF ; BSI TR-02102-1 et avis ANSSI de 2023 lus dans
// les PDF ; notes de version Go, OpenSSH, OpenSSL, blog Cloudflare, FAQ NIST,
// arXiv relus en texte brut). Aucune date d'arrivee d'un ordinateur quantique
// n'est avancee : les echeances 2030/2035 sont des echeances de politique
// publique. Non lus ou non recoupes, donc absents : pages ANSSI/NSA du site
// officiel, publications d'Anthropic et d'OpenAI de decembre 2026, nombre de
// qubits logiques des machines actuelles.

const t = '`';

export const chiffrementPostQuantique = {
  heading: 'Chiffrement post-quantique : ce qu’il faut vraiment craindre, et ce qui n’est pas cassé',
  body: String.raw`Le « post-quantique » est partout : Cloudflare en parle, les navigateurs l'activent, des
agences fixent des échéances. Une partie de la peur est justifiée, une autre vient d'un amalgame
entre deux familles de cryptographie très différentes. Voici ce que disent les sources primaires, à
la date du 9 décembre 2026. Ce n'est pas une prévision : personne ne sait quand un ordinateur
quantique capable de casser RSA existera, et je ne donne aucune date.

## La réponse courte

- **Le chiffrement symétrique (AES-256 par exemple) n'est pas cassé par les ordinateurs quantiques**,
  d'après le NIST, l'ANSSI et le BSI. Un fichier chiffré avec un mot de passe n'a pas de clé publique
  à casser.
- **Ce qui est exposé, c'est la cryptographie à clé publique** : RSA, Diffie-Hellman, courbes
  elliptiques (échange de clés, signatures).
- **La menace immédiate est « stocker maintenant, déchiffrer plus tard »** : enregistrer aujourd'hui du
  trafic chiffré pour le lire demain. Elle concerne les secrets à longue durée de vie.
- **La migration est en cours** et une grande partie passe par vos bibliothèques, pas par votre code.

## Deux familles, deux risques

| Famille | Exemples | Attaque quantique connue | Ce qu'en dit le NIST |
|---|---|---|---|
| Clé publique (échange de clés, signatures) | RSA, DH, ECDH, ECDSA, EdDSA | algorithme de Shor | « vulnerable to Shor's Algorithm on a cryptanalytically relevant quantum computer » |
| Symétrique et hachage | AES, SHA-2 | algorithme de Grover (gain quadratique) | « NIST does not expect to need to transition away from these standards » |

Sur AES, la FAQ du NIST écrit que « AES 128 will remain secure for decades to come » et que
« both AES 192 and AES 256 will still be safe for a very long time », sous l'hypothèse qu'aucune
nouvelle faiblesse ne soit découverte.

Il y a pourtant une nuance entre agences : le NIST juge AES-128 suffisant, tandis que l'ANSSI a écrit
en décembre 2023 encourager un niveau de sécurité au moins équivalent à AES-256, et note elle-même
que cet encouragement est « légèrement plus conservateur » que les recommandations du NIST et du BSI.
Pour une clé qu'on choisit soi-même, la prudence coûte peu : prenez 256 bits.

## « Stocker maintenant, déchiffrer plus tard »

Le NIST l'écrit ainsi dans son rapport IR 8547 d'octobre 2026 : « Encrypted data remains at risk
because of the "harvest now, decrypt later" threat in which adversaries collect encrypted data now
with the goal of decrypting it once quantum technology matures. » Le BSI écrit que la menace est « already relevant today », tout en notant que les signatures classiques restent fiables tant qu'aucun
ordinateur quantique utile n'existe : l'urgence pèse surtout sur l'**échange de clés**.

Question pratique : combien de temps vos données doivent-elles rester secrètes ? Pour un jeton de
session, quelques minutes : le risque est négligeable. Pour un dossier médical ou un secret
industriel, plusieurs décennies : le NIST dit que les systèmes avec des besoins de confidentialité
longue durée « warrant the earliest transitions ».

## Où en est la machine, vraiment ?

Les estimations de ressources sont des calculs, pas des machines. Craig Gidney écrit en mai
2025 qu'un entier RSA de 2048 bits pourrait être factorisé « in less than a week by a quantum computer
with less than a million noisy qubits », contre 20 millions de qubits bruités dans son estimation de 2019.
Cela suppose des hypothèses précises (taux d'erreur, cadence des portes) que personne ne sait
réaliser aujourd'hui. Je n'ai pas de source primaire fiable sur la taille des machines actuelles :
je ne compare donc pas les deux.

Ce qu'il faut retenir : les estimations baissent avec le temps, c'est pour cela que les agences
planifient d'avance. Les échéances 2030 et 2035 du NIST sont des échéances de politique publique, pas des
prédictions sur la date d'un ordinateur quantique. Le rapport dit que le NIST « will deprecate
quantum-vulnerable public-key cryptography after 2030 and disallow its use under NIST standards and
guidelines after 2035 », ce qui vise les normes du NIST et les agences américaines, pas Internet.

## Les nouveaux standards

Le NIST a finalisé trois normes le 13 août 2024 : FIPS 203 (ML-KEM, échange de clés), FIPS 204
(ML-DSA, signatures) et FIPS 205 (SLH-DSA, signatures). Dans l'IR 8547 d'octobre 2026, le NIST
recommande d'utiliser ML-KEM-768 comme jeu de paramètres par défaut, et indique qu'une signature
dérivée de FALCON et un autre mécanisme d'échange de clés (HQC) sont encore « under development ».

### Hybride ou pas ?

Les agences ne sont pas d'accord sur le principe, ce qui compte pour qui doit choisir :

- le **NIST** note que les solutions hybrides ajoutent de la complexité, et laisse la décision à
  chaque application ;
- l'**ANSSI** écrivait en décembre 2023 qu'elle « insiste toujours fortement sur la nécessité de
  l'hybridation partout où une protection post-quantique est nécessaire » ;
- le **BSI** recommande de n'utiliser les schémas post-quantiques qu'en combinaison avec des schémas
  classiques quand c'est possible.

Hybride veut dire : combiner un échange de clés classique (X25519) et un échange post-quantique
(ML-KEM-768). Pour casser le secret, il faut casser les deux. L'ANSSI motive sa position par la
maturité : même si ces algorithmes ont reçu beaucoup d'attention, ils « ne sont pas encore
suffisamment matures pour garantir à eux seuls la sécurité ».

## Ce qui est déjà déployé

- **Cloudflare** écrit, le 29 septembre 2026, qu'environ 70 % du trafic généré par des navigateurs
  vers son réseau est protégé par un ML-KEM hybride, mais que seulement environ 15 % des serveurs
  d'origine auxquels il se connecte l'utilisent. Ce sont des chiffres déclarés par Cloudflare sur son
  propre réseau, pas sur tout Internet.
- **Go** : depuis Go 1.24 (février 2025), le paquet ${t}crypto/mlkem${t} existe et l'échange hybride
  ${t}X25519MLKEM768${t} est activé par défaut dans ${t}crypto/tls${t}.
- **OpenSSH** : ${t}mlkem768x25519-sha256${t} est l'algorithme par défaut depuis OpenSSH 10.0 (avril 2025).
- **OpenSSL 3.5** (avril 2025, support long jusqu'au 8 avril 2030) intègre ML-KEM, ML-DSA et SLH-DSA.
- **TLS** : la RFC 10024 (août 2026, Proposed Standard) définit les échanges hybrides
  ${t}X25519MLKEM768${t}, ${t}SecP256r1MLKEM768${t} et ${t}SecP384r1MLKEM1024${t}.

Autrement dit, si votre site passe par un CDN récent et des clients récents, le trafic navigateur est
sans doute déjà protégé sans que vous ayez rien fait. Ce qui reste à faire est côté serveur d'origine,
vos connexions sortantes et tout ce qui n'est pas du TLS web.

## Les annonces de décembre 2026

Début décembre 2026, des annonces ont évoqué des faiblesses dans une partie de la cryptographie
actuelle. Je n'ai pas pu lire les publications d'origine : je ne les commente pas. Ce que j'ai lu à la
source, c'est la déclaration commune du 2 décembre du Bureau du directeur cyber national de la
Maison-Blanche, de la NSA et de la CISA, qui écrit que leur évaluation actuelle est que ces avancées
« do not present an immediate and widespread threat to that cryptography », et qui cite le décret
exécutif 14412 pour accélérer la transition post-quantique. À prendre comme une position officielle
américaine à cette date, pas comme une preuve technique.

La conclusion pratique ne change pas : continuer la migration, et rendre ses algorithmes
remplaçables.

## Et mon outil de chiffrement de fichiers ?

Mon outil Chiffremento (voir [l'article sur son fonctionnement](/blog/chiffrement-fichiers-go)) dérive
une clé à partir d'un mot de passe avec Argon2id, puis chiffre en AES-256-GCM ou ChaCha20-Poly1305.
Il n'y a **ni échange de clés publiques ni signature** : ce que l'algorithme de Shor attaque n'y
figure pas. Mais je ne dis pas « il est post-quantique », parce que ce serait un slogan : je dis qu'il
n'utilise pas les primitives que Shor menace. Pour ChaCha20, je n'ai trouvé aucune des sources lues
qui en parle : le raisonnement « clé de 256 bits, même situation qu'AES-256 » est le mien, pas une
citation. Dans ce scénario, le maillon faible reste le mot de passe, donc sa longueur et le coût du
dérivateur de clé.

Le risque apparaîtrait dès qu'un outil de ce type ajouterait le partage avec une clé publique.
Exemple concret : l'outil ${t}age${t} propose depuis la version 1.3.0 des destinataires post-quantiques
« based on HPKE with a hybrid ML-KEM-768 KEM ». Ajouter cela à Chiffremento est une idée de feuille de
route, pas une fonctionnalité existante.

## Que faire concrètement ?

1. **Faites l'inventaire** de la cryptographie que vous utilisez (TLS, SSH, signatures, stockage).
   Le NIST recommande de commencer par « cryptographic inventories ».
2. **Priorisez par durée de vie des données**, pas par effet de mode.
3. **Mettez à jour les bibliothèques** : Go 1.24 ou plus, OpenSSL 3.5, OpenSSH 10.0 ou plus.
4. **Vérifiez ce qui est négocié** : avec Go, le champ ${t}ConnectionState.CurveID${t} dit quel échange de
   clés a été retenu.
5. **Rendez les algorithmes remplaçables** : ne les écrivez pas en dur partout.
6. **N'inventez pas votre cryptographie** : utilisez les implémentations maintenues.
7. **Gardez 256 bits pour le symétrique** et un mot de passe long.

## Ce que je ne sais pas

- Quand (ou si) un ordinateur quantique capable de casser RSA-2048 existera. Personne ne le sait.
- Si les annonces de décembre 2026 changent le tableau : je n'ai pas lu les publications d'origine.
- Le nombre de qubits logiques des machines actuelles, faute de source primaire que je puisse citer.
- Si la position hybride de l'ANSSI a évolué depuis 2023 : le site officiel n'a pas pu être relu.

## Sources

- [NIST IR 8547 (final, octobre 2026) — Transition to post-quantum cryptography standards](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf)
- [NIST — FIPS 203 (ML-KEM), 13 août 2024](https://csrc.nist.gov/pubs/fips/203/final)
- [NIST — FAQ sur la cryptographie post-quantique](https://csrc.nist.gov/projects/post-quantum-cryptography/faqs)
- [BSI TR-02102-1 (version 2026-01)](https://www.bsi.bund.de/SharedDocs/Downloads/EN/BSI/Publications/TechGuidelines/TG02102/BSI-TR-02102-1.pdf)
- [ANSSI — Avis sur la migration vers la cryptographie post-quantique (21 décembre 2023)](https://messervices.cyber.gouv.fr/documents-guides/Avis%20de%20l'ANSSI%20sur%20la%20migration%20vers%20la%20cryptographie.pdf)
- [Déclaration commune ONCD, NSA et CISA, 2 décembre 2026](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf)
- [Gidney — How to factor 2048 bit RSA integers with less than a million noisy qubits (arXiv, mai 2025)](https://arxiv.org/abs/2505.15917)
- [Cloudflare — post-quantum visibility (29 septembre 2026)](https://blog.cloudflare.com/post-quantum-visibility/)
- [Go 1.24 — notes de version](https://go.dev/doc/go1.24)
- [OpenSSH — post-quantum](https://www.openssh.org/pq.html)
- [OpenSSL 3.5 — annonce](https://openssl-library.org/post/2025-04-08-openssl-35-final-release/)
- [RFC 10024 — échange de clés hybride pour TLS 1.3](https://www.rfc-editor.org/info/rfc10024)
- [age v1.3.0](https://github.com/FiloSottile/age/releases/tag/v1.3.0)`,
};
