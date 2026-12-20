# Direction artistique du portfolio

Ce document guide les choix visuels et éditoriaux du portfolio de Valentin Fiess. Avant d’ajouter un élément, préciser ce qu’il aide à comprendre sur Valentin ou à faire sur le site.

## Intention

**Ce qu’on veut retenir : « Il expérimente. »** On doit pouvoir raconter un choix de Valentin après avoir fermé l’onglet. Par exemple : pour répondre à des questions sur son CV, il a commencé par le plus petit des deux modèles qu’il comparait. Son article explique pourquoi et ce qu’il lui reste à mesurer.

### Écrire comme dans le carnet de travail de Valentin

- Écrire à la première personne. Partir d’une question qu’on s’est vraiment posée, d’un essai ou d’un détail observé. Une décision suffit pour l’accueil ; le projet ou l’article accueille les nuances.
- Distinguer ce que j’ai essayé, ce que j’ai mesuré et ce que je suppose. Indiquer la source d’un chiffre et le contexte d’une comparaison. Éviter les promesses générales (« des outils concrets, fiables et faciles à utiliser »).
- Laisser l’humour venir des faits. « Que des achats ce mois-ci, plutôt le jeudi » fonctionne parce que la phrase dépend des données. Ne jamais figer cette observation dans l’interface.
- Garder les goûts personnels à leur place : l’OM, les films, Montpellier et le homard racontent le quotidien. Inutile de les transformer en métaphores sur l’IA.

**Test de relecture :** masquer le nom et le portrait. Quel détail permet encore de reconnaître Valentin ? Si la réponse tient à un effet graphique, chercher un exemple dans ses projets ou son blog.

### Pistes envisagées

Le carnet de travail est le fil conducteur choisi. Il donne plus de place au raisonnement et moins aux listes de technologies. Une entrée par les passions aurait rendu le site plus intime, au risque de retarder la découverte du métier. Une entrée pédagogique aurait facilité la compréhension de l’IA, mais laissé moins de place aux choix personnels. On garde le langage courant de cette dernière piste et les modules personnels de la première.

Le contenu doit rester comprehensible par trois publics :

- un recruteur ou RH qui cherche rapidement un profil, des competences et des resultats ;
- un visiteur non technique qui doit comprendre les projets sans jargon inutile ;
- un profil technique qui doit pouvoir identifier les technologies, methodes et choix d'implementation.

## Palette canonique

Les cinq couleurs suivantes proviennent de la palette de reference fournie. Elles constituent les couleurs de marque ; leurs nuances Tailwind servent uniquement a construire les etats, contrastes et profondeurs necessaires.

| Role | Nom | HEX | RGB | Usage principal |
| --- | --- | --- | --- | --- |
| Accent | Spicy Paprika | `#E65A28` | `230, 90, 40` | Actions principales, accents, etats actifs |
| Texte chaud | Rich Mahogany | `#2A130D` | `42, 19, 13` | Titres, texte fort, profondeur chaude |
| Accent technique | Regal Navy | `#123B7D` | `18, 59, 125` | Data, IA, liens et informations techniques |
| Fond sombre | Coffee Bean | `#120602` | `18, 6, 2` | Mode sombre et contrastes profonds |
| Fond clair | Seashell | `#FFF1EA` | `255, 241, 234` | Fond clair, surfaces et respiration |

### Regles de couleur

- Seashell et Coffee Bean construisent les fonds principaux clair et sombre.
- Rich Mahogany porte les textes principaux et remplace le noir neutre.
- Spicy Paprika est reserve aux actions et points d'attention ; il ne doit pas devenir une couleur de fond omnipresente.
- Regal Navy exprime la dimension tech, Data et IA sans concurrencer l'action principale paprika.
- Le vert est tolere uniquement pour un statut positif ou de disponibilite.
- Dans les compétences, le vert identifie les agents IA, le paprika les données et l’apprentissage, le bleu les outils de développement et de déploiement.
- Les gris neutres et couleurs exterieures a la palette doivent rester exceptionnels et justifies par la semantique ou l'accessibilite.

Dans l'interface, les roles sont stabilises ainsi :

- les titres de section et metadonnees techniques utilisent Regal Navy ;
- les actions principales et reperes prioritaires utilisent Spicy Paprika ;
- les titres de contenu et textes forts utilisent Rich Mahogany ou Coffee Bean ;
- les tags paprika partagent un fond `spicy-paprika-50/80`, une bordure gauche `spicy-paprika-400` et un texte `spicy-paprika-700` en mode clair.

## Typographie

Trois familles, chacune avec un role unique. Aucune ne doit empieter sur les
autres.

### Nordwand Mono

Police du texte courant, servie depuis `src/assets/fonts/nordwand/` (quatre
graisses : 400, 500, 600 et 700 ; licence OFL 1.1). Elle remplace Space Grotesk.

- paragraphes et contenus longs ;
- navigation ;
- explications et libelles courants.

Sa chasse fixe donne au texte courant une lecture d'atelier, proche du terminal.
Elle est plus large que l'ancienne Space Grotesk : les blocs de texte prennent
plus de hauteur, donc on ne serre ni les interlignes ni les largeurs de colonne.

### 0xProto

Police des titres, servie depuis `src/assets/fonts/0xproto/` (deux graisses :
400 et 700).

- titres de section et titres de carte ;
- accroches courtes qui portent la hierarchie.

### Intel One Mono

Police technique et fonctionnelle :

- dates et periodes ;
- technologies et tags ;
- statuts et metadonnees ;
- boutons courts et micro-informations techniques.

Intel One Mono doit apporter une touche geek et Data, sans etre utilisee pour de longs paragraphes.

## Style actuel a preserver

- Angles droits, filets de `1px` et ombres décalées discrètes. Le relief distingue les grandes surfaces. À l’intérieur, une marge ou un alignement suffit souvent.
- Composition modulaire fondee sur une grille Bento rectiligne et structuree.
- En clair, garder le papier Seashell et le dégradé chaud existant, avec une présence discrète du bleu technique.
- En sombre, décliner Coffee Bean en deux surfaces opaques : fond café désaturé `#171412` et cartes `#2B2522`. Un filet Seashell à 25 % et une ombre noire décalée de `3px` donnent l’épaisseur du papier. La carte reste lisible sur toute la hauteur de la page.
- Utiliser l’ivoire pour les titres, le beige clair pour le texte et les nuances plus sourdes pour les légendes. Réserver le paprika aux actions. Les articles et le chat suivent le thème choisi dans le site, même s’il diffère de celui de l’appareil.
- Iconographie technique simple et majoritairement monochrome.
- Images venues de l'exterieur (logos partenaires, affiches TMDB) desaturees au repos et restituees en couleur au survol : leurs teintes ne sont pas negociables, la palette du portfolio si. Classes `brand-logo` et `poster-art`.
- Le homard signe le portrait et incarne le chatbot. Dans la navigation, le nom seul suffit. Garder la surprise au clic sur le homard et son accès au clavier.
- Contenu direct : parcours, disponibilite, competences, projets et contact.
- Pages secondaires (404, Stack, Politique, Contact) alignees sur la palette : pas de degrade bleu ni de gris/bleus Tailwind par defaut (exception : `JusticeView.vue`, page de pieces justificatives `noindex`).

## Langage visuel Bento

La grille Bento est le socle de la direction artistique, pas seulement une methode de mise en page. Elle doit evoquer a la fois un tableau de bord personnel, un espace de travail technique et une fiche de profil facile a parcourir.

### Geometrie

- Les compositions sont construites avec des rectangles et des carres clairement alignes sur une grille.
- Les cartes et modules assument une silhouette franchement carree a angles droits (`rounded-none`), renforcee par une bordure `1px` nette et une ombre dure decalee.
- Les grands blocs servent a la narration et aux contenus prioritaires ; les petits blocs portent les statuts, chiffres, liens et metadonnees.
- Les espacements entre cartes sont reguliers (`gap-4`), tandis que l'ecart entre sections editoriales est plus genereux afin de structurer la lecture.
- Les elements internes respectent les axes et alignements de leur carte plutot que de flotter librement.

Les ombres dures decalees remplacent les ombres floues et les halos colores : elles donnent du relief facon affiche imprimee ou atelier technique, sans tomber dans le style lisse des templates IA.

### Lecture de la grille

- Chaque carte doit pouvoir etre comprise comme un module autonome.
- Une carte repond a une seule question principale : qui, quoi, quand, avec quelle technologie ou avec quel resultat.
- Les variations de taille expriment une priorite reelle et non une simple decoration.
- La grille doit rester lisible comme un tableau de bord sur desktop et devenir une suite logique de modules sur mobile.

## Marqueurs tech, geek, Data et IA

L'identite technique repose sur des details sobres inspires du terminal, du code et des interfaces de monitoring. Ces marqueurs doivent rester comprehensibles pour un visiteur non technique.

### Intel One Mono pour les repères

Garder les dates, les unités et les sources près de ce qu’elles précisent. Réserver les signes de terminal aux endroits où ils ont un sens, par exemple une vraie commande. Les index des grandes sections servent à se repérer dans la page.

Dans la première grille, un titre suffit quand il donne déjà le sujet. « Ingénieur IA & Data » se comprend sans « $ profil IA / Data ». Pour le graphique, « Contributions GitHub » suffit avec le compte et le calendrier. Les légendes doivent rester lisibles sur téléphone.

### Motifs et informations techniques

- Les graphiques d'activite, grilles de donnees, compteurs et lignes de statut renforcent l'image Data/IA lorsqu'ils transmettent une information reelle.
- Les technologies sont presentees comme des metadonnees courtes, jamais comme une accumulation de badges decoratifs.
- Regal Navy identifie les informations techniques ; Spicy Paprika signale l'action ou le point important.
- Les bordures fines, separateurs, index de section et petits labels monospace donnent l'impression d'un systeme construit et mesurable.
- Les icones restent simples, monochromes et alignees ; les illustrations generiques de robot ou de cerveau IA sont a eviter.

### Equilibre humain et technique

- Nordwand Mono raconte : elle porte les phrases, explications et benefices concrets.
- Intel One Mono structure : elle porte les donnees, statuts, dates et reperes techniques.
- Le portrait ouvre la lecture. Les mots de Valentin et ses décisions donnent ensuite son caractère au site.
- Les references geek restent un second niveau de lecture : elles enrichissent l'experience d'un profil technique sans empecher un RH de comprendre le contenu principal.

## Formes

Le systeme privilegie l'angle droit (`rounded-none`) et l'ombre dure decalee :

1. Cartes, surfaces principales et modales/chatbot : `rounded-none`, bordure `1px` nette et ombre dure decalee (`shadow-[3px_3px_0_0_...]`).
2. Boutons, champs, cadres internes, barres de donnees, portrait et tags : `rounded-none` (`.btn-primary`, `.btn-secondary`, `.form-field`, `.tag`).
3. Cercle (`rounded-full`) : reserve aux elements intrinsèquement circulaires (ex. avatar photo en sticker sur `/about`).

Les boutons n'utilisent jamais de halo ou d'ombre floue coloree : leur relief repose sur une bordure franche et une ombre dure decalee au survol. Les grands rayons decoratifs (`rounded-md`, `rounded-xl`, `rounded-2xl` et plus) sont evites pour conserver le caractere brut, carre et humain du site.

Les tags ne doivent pas ressembler a des boutons : ils sont plus petits (`11px`), en Intel One Mono, sans ombre, avec une bordure gauche `border-l-2` et un fond discret.

Dans **Compétences**, présenter d’abord le travail sur les agents IA, puis les données et l’apprentissage, enfin le développement et le déploiement. Chaque fiche se termine par un exemple vécu, à la première personne. Pour actualiser cette sélection, relire les rubriques `skills` et `experiences` du CV qui alimente le chatbot.

Sur téléphone, les fiches se lisent l’une après l’autre. Chaque compétence a sa case à angles droits, son icône monochrome de `32px` et son nom en dessous. Garder les silhouettes des logos [Simple Icons](https://simpleicons.org/). Pour les pratiques et outils sans logo, utiliser les pictogrammes géométriques [IBM Carbon](https://carbondesignsystem.com/elements/icons/library/) via Iconify. Le nom reste lisible sans icône. Au survol à la souris, la case se soulève de `2px` avec une ombre franche et l’accent de son domaine sur l’icône et le bord. Si les mouvements sont réduits, seuls l’ombre et l’accent changent. La case reste informative.

## Mouvement et interaction

- Les animations doivent rester seches, lisibles et utiles, jamais decoratives.
- Réserver le déplacement au survol aux éléments cliquables et aux petites cases de compétences. Les grandes cartes informatives restent fixes ; si elles contiennent un lien, c’est le lien qui réagit. Au clavier, le contour de focus indique la cible.
- Les boutons utilisent une transition ciblee (`150 ms` sur fond, ombre et transformation) — pas de `transition-all` ni de `hover:scale` decoratif.
- Les animations en boucle (`animate-ping`) sur des indicateurs statiques (disponibilite, chatbot) et les transformations lourdes sont a eviter.
- `prefers-reduced-motion` doit etre respecte pour tout mouvement non essentiel.

## Principes UX

- Le message principal et les actions essentielles doivent etre compris en quelques secondes.
- Chaque section doit posseder un objectif clair et un ordre de lecture evident.
- Le jargon technique doit etre accompagne d'un resultat ou d'une explication concrete.
- Les interactions clavier, les contrastes et les tailles tactiles font partie de la direction artistique.
- La version mobile n'est pas une reduction du desktop : la hierarchie doit rester claire sur petit ecran.

## Feuille de route validee et sequentielle

Chaque etape est implementee puis soumise a validation avant de commencer la suivante.

1. Unifier les formes.
2. Creer une vraie hierarchie Bento.
3. Simplifier les couleurs.
4. Repenser les titres de section.
5. Renforcer la premiere impression.
6. Uniformiser les interactions.
7. Alleger les competences.
8. Mieux presenter les experiences.
9. Ameliorer les projets.
10. Corriger les derniers points UX.

### Garanties UX finales

- Tous les liens, boutons et champs possedent un focus clavier visible en Spicy Paprika.
- Les ancres compensent la hauteur de la navigation fixe et le defilement fluide respecte `prefers-reduced-motion`.
- Les animations non essentielles sont neutralisees lorsque l'utilisateur demande moins de mouvement.
- Les zones tactiles prioritaires mesurent au moins `44 px`, notamment le menu mobile, les fermetures et le consentement.
- Les erreurs de formulaire sont reliees a leur champ, annoncees aux technologies d'assistance et le premier champ invalide recoit le focus.
- Les chargements et actions indisponibles exposent un etat explicite, visible et semantique.
- Les dialogues gerent le focus, proposent une fermeture au clavier avec `Echap` et annoncent leur role.
- Les carrousels interactifs restent utilisables au clavier ; les defilements automatiques sont coupes en mouvement reduit.

### Systeme de titres de section

Les sections editoriales utilisent toutes une structure a deux niveaux :

- un index et une categorie en Intel One Mono, par exemple `02 / PARCOURS` ;
- un titre principal francais en 0xProto, par exemple `Experience professionnelle`.

Les index suivent l'ordre de lecture de la page, de `01` a `06`. Le repere est en Spicy Paprika et le titre en Regal Navy afin de conserver les roles de couleur etablis a l'etape 3.

### Premiere impression

**Périmètre de la première passe :** navigation, présentation, dernier poste, calendrier GitHub et place du bandeau de consentement. Conserver la grille, les polices, la palette, les liens, l’ordre des autres sections et le fonctionnement du consentement.

1. **Portrait, Valentin Fiess, Ingénieur IA & Data.** Le nom se lit immédiatement. Sur téléphone, rapprocher le portrait du nom pour garder le CV à portée de main.
2. **Le métier d’abord, puis un exemple.** « Je développe des assistants qui répondent à partir de documents. Ici, le document, c’est mon CV. » Le lien [Mon chatbot : pourquoi Nano ?](src/data/blog/mistral-5-nano-flash.js) donne accès à l’expérience. Le modèle en service peut changer ; l’article conserve le contexte du choix.
3. **Disponibilité et CV.** Une seule ligne de disponibilité, pilotée par `AVAILABILITY`, disparaît quand la recherche est fermée. Donner la priorité à « Télécharger mon CV », conserver « Voir mon CV » et l’accès au contact. Les technologies sont détaillées dans les compétences et les projets.
4. **Dernier poste.** Shaarp, Montpellier, dates et poste. À la place du tableau qui répète le contrat et la disponibilité : « À chaque changement de modèle ou de consigne, je rejouais les mêmes cas réels pour voir ce qui changeait dans les réponses. » [Source : parcours](src/data/agent-content.js).
5. **Activité GitHub.** Le graphique, la période et le compte suffisent. Éviter les étiquettes qui répètent le titre. Laisser les contributions accessibles via le lien existant.

**À vérifier avant validation :** à 390 × 844 et 1280 × 800, en clair et en sombre, le métier et l’accès au CV se voient dès la première visite, même avec le bandeau cookies. Accepter et refuser restent aussi faciles. Vérifier aussi les petits écrans, la navigation au clavier, la réduction des animations et l’absence de doublon lorsque la disponibilité change.

### Presentation des experiences

Les experiences conservent quatre cartes de dimensions uniformes. Chaque carte se lit dans le meme ordre : periode, poste, entreprise, contribution concrete puis technologies ou domaines mobilises. Les descriptions restent factuelles et les metadonnees techniques distinguent visuellement le parcours professionnel de la formation.

### Presentation des projets

Le carrousel d'accueil et la page complete partagent la meme hierarchie : image cadree, nom, probleme traite, technologies, date et destination explicite. Le projet principal garde la meme taille que les autres et se distingue uniquement par un libelle monospace. Les liens indiquent leur nature : depot, demonstration ou produit accessible.

## Regle de contribution

Avant toute modification visuelle, verifier la palette, la typographie, le niveau de forme et la lisibilite pour les trois publics cibles. Ne pas anticiper une etape de la feuille de route qui n'a pas encore ete validee.
