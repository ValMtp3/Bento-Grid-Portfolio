# Mistral 5 Nano et Flash : lequel mettre derrière un chatbot ?

> Mistral 5 Nano et Flash comparés : paramètres, tarifs API, benchmarks d’Artificial Analysis et évaluations publiées par Mistral, puis choix de Nano pour un chatbot de portfolio.

- URL canonique : https://valentin-fiess.fr/blog/mistral-5-nano-flash
- Dernière mise à jour : 2026-12-19
- Auteur : Valentin Fiess

Le 17 décembre 2026, Mistral a ouvert l’aperçu public de **Mistral 5 Nano** et **Mistral 5 Flash**. Deux modèles aux poids téléchargeables, préentraînés avec NVIDIA dans le cadre de la Nemotron Coalition, puis affinés par Mistral. La fiche de Flash est plus ambitieuse. Pourtant, c’est Nano que j’ai mis en premier derrière [le chatbot de mon portfolio](/chatbot).

La raison tient en une question : pourquoi payer plus cher pour chaque réponse quand la difficulté, la plupart du temps, est de retrouver la bonne ligne du CV ?

## Nano et Flash, en chiffres

| | Mistral 5 Nano | Mistral 5 Flash |
| --- | ---: | ---: |
| Paramètres totaux | 95 milliards | 422 milliards |
| Paramètres actifs par token | 6,7 milliards | 24,1 milliards |
| Fenêtre de contexte annoncée | 1 million de tokens | 1 million de tokens |
| Entrée API / million de tokens | 0,105 $ | 0,21 $ |
| Entrée en cache / million de tokens | 0,0125 $ | 0,025 $ |
| Sortie API / million de tokens | 0,30 $ | 0,60 $ |

Un **token** est un morceau de texte lu ou produit par le modèle, souvent plus court qu’un mot. Ici, à volume de tokens identique, Flash coûte deux fois le prix de Nano. Ça ne veut pas dire qu’une tâche réelle coûtera exactement deux fois plus cher : les deux modèles peuvent produire des réponses de longueur différente et la part d’entrée servie depuis le cache varie.

Les deux utilisent un **mélange d’experts** (MoE) : le modèle ne mobilise qu’une partie de ses paramètres pour traiter chaque token. C’est comme un atelier où chaque pièce passe par quelques postes spécialisés ; il faut quand même loger tous les postes. Les paramètres actifs donnent un ordre de grandeur du calcul, **pas** de la mémoire nécessaire pour charger tous les poids.

Les deux acceptent du texte et des images, produisent du texte et annoncent un million de tokens de contexte. Leurs poids sont distribués sous la **Mistral Ecosystem Open-Weight License** (une licence MIT modifiée) : l’usage est libre, sauf pour revendre le modèle comme service ou pour une entreprise dépassant un milliard de dollars de chiffre d’affaires annuel, qui doivent négocier un accord séparé avec Mistral. Dans mon cas, c’est l’API Mistral qui fait tourner le modèle ; le chatbot du portfolio ne fait que lui transmettre la question et les passages utiles du CV.

## Ce que disent les benchmarks

Comparer les annonces de Mistral aux mesures indépendantes d’Artificial Analysis donne une image plus complète qu’un seul chiffre. À lire avec les mêmes précautions dans les deux cas : ces modèles restent des aperçus publics, et un score global ne dit rien de la tâche précise qu’on veut leur confier.

### Artificial Analysis

Artificial Analysis teste les modèles sur des tâches de travail réel et publie un **Intelligence Index** composite. Au 19 décembre 2026, en version v5.1 de l’indice et au niveau de raisonnement maximal, les deux modèles se placent dans le haut des modèles à poids ouverts :

| | Mistral 5 Nano (max) | Mistral 5 Flash (max) |
| --- | ---: | ---: |
| Intelligence Index v5.1 | 33 | 37 |
| Coût par tâche | 0,56 $ | 0,99 $ |
| Temps par tâche | 6,3 min | 10,6 min |
| Vitesse de sortie | 353 tokens/s | 213 tokens/s |
| Premier token | 1,04 s | 1,27 s |
| Premier token de réponse | 21,56 s | 36,21 s |

Pour situer ces scores, voici où tombent les deux modèles face à quelques références connues, au même indice v5.1 et à leur réglage maximal :

| Modèle (réglage) | Intelligence Index v5.1 |
| --- | ---: |
| Claude Fable 5.2 (max) | 62 |
| GPT-6.3 Astra (max) | 61 |
| Gemini 4 Neon (xhigh) | 59 |
| Claude Opus 5.5 (max) | 55 |
| Kimi K3.1 Pro (poids ouverts, usage commercial restreint) | 43 |
| DeepSeek V4.1 Flash 1214 (max) | 38 |
| **Mistral 5 Flash (max)** | **37** |
| Amazon Ergo | 35 |
| Claude Haiku 5.5 (max) | 34 |
| **Mistral 5 Nano (max)** | **33** |

Autrement dit, **Nano se situe au niveau de Claude Haiku 5.5** (33 contre 34) et **Flash juste derrière DeepSeek V4.1 Flash 1214** (37 contre 38), devant Amazon Ergo (35) et Claude Haiku 5.5 (34). À la sortie, Artificial Analysis calculait pour Nano un coût par tâche environ quatre fois moindre que Claude Haiku 5.5 (0,48 $ contre 1,87 $) et pour Flash un coût légèrement inférieur à DeepSeek V4.1 Flash 1214 (0,83 $ contre 0,86 $).

Quelques points que le tableau ne montre pas :

- Le 17 décembre, jour de la sortie, l’article d’Artificial Analysis annonçait **40 pour Flash et 36 pour Nano**. Le 18, l’indice est passé en v5.1 (FrontierPhysics remplace CritPt, AutomationBench et GDP.pdf changent de version) et les scores ont baissé d’environ trois points en moyenne. Les deux séries ne se comparent pas entre elles : je retiens les chiffres v5.1 ci-dessus.
- Artificial Analysis décrit Flash comme le modèle à poids ouverts le plus intelligent développé hors de Chine, les deux modèles figurant dans son top 5 des modèles ouverts.
- Le **coût par tâche** n’est pas le prix par million de tokens : il dépend aussi du nombre de tokens que le modèle consomme pour finir la tâche. Nano est ainsi décrit comme particulièrement bavard, ce qui réduit l’avantage de son tarif moins cher.
- Sur l’**AA Cyber Index**, Flash obtient 65 et Nano 64, à égalité avec Kimi K3.1 Pro. Sur l’**AA Coding Agent Index** (dans Mistral Vibe), Flash marque 43 contre 41 pour Mistral Large 4, pour moitié moins cher par tâche (0,67 $ contre 1,34 $), et Nano 31, comparable à Claude Haiku 5.5 (30) pour environ un sixième du coût par tâche.

### Les analyses publiées par Mistral

Mistral accompagne sa sortie de ses propres évaluations. Elles sont utiles pour voir ce que l’entreprise vise — le code, les agents, la cyberdéfense — mais ce sont des mesures d’entreprise, sur des tâches et des protocoles choisis par elle :

- Sur **200 pull requests fusionnées** de son monorepo, mises de côté de l’entraînement : Devstral 2 en réussissait 6 %, Mistral Large 4 60 % en octobre, et Mistral 5 Flash 77 %. Mistral ajoute que Nano, avec ses 95 milliards de paramètres, dépasse Large 4 tout en tournant plus de 15 fois plus vite.
- Sur un **banc interne de 301 tâches multi-tours** de travail courant, notées par un juge : Large 4 27,6 %, Nano 66,7 %, Flash 72,1 %. Pour situer, DeepSeek V4.1 Flash 1214 est à 59,3 %, Kimi K3.1 Pro à 69,7 %, Gemini 4 Neon à 74,3 %, Claude Opus 5.5 à 75,5 % et GPT-6.1 Sol à 82,9 %. Flash fait donc 45 points de plus que Large 4.
- Dans une **évaluation à l’aveugle de Surge AI** citée par Mistral, Flash gagne 68 % des comparaisons contre Kimi K3.1 Pro et 64 % contre DeepSeek V4.1 Flash 1214.
- Sur la **cyberdéfense**, Mistral cite l’AA Cyber Index ci-dessus et ses taux de refus sur CyberSecEval 4 : 82,3 % pour Flash et 81,8 % pour Nano, contre 54,5 % pour DeepSeek V4.1 Flash 1214. Mistral positionne aussi ses modèles comme autonomes sur une seule GPU pour Nano, ce qui compte pour des équipes qui veulent garder leurs données chez elles.

Deux réserves avant d’en tirer une conclusion pour un usage précis. D’abord, **Artificial Analysis mesure au niveau de raisonnement maximal (max)** des deux modèles, alors que leur réglage par défaut est high : un chatbot qui tourne en low, comme le mien, n’aura ni ces scores ni ces temps de réponse. Ensuite, les chiffres de Mistral ne sont pas indépendants : ils disent surtout que la famille 5 a beaucoup progressé sur le code agentique et les tâches longues, pas qu’elle convient mieux qu’une autre à chaque projet.

## Le choix pour mon chatbot : Nano d’abord

Dans [l’article sur le chatbot statique](/blog/chatbot-rag-site-statique), j’expliquais pourquoi je sélectionne des passages du CV à partir de la question. Ce choix compte toujours. Même avec un million de tokens de contexte annoncé, lui donner tout à relire à chaque tour serait comme imprimer un classeur entier pour retrouver un numéro de téléphone.

Concrètement, j’essaie **Nano → Flash → Mistral Small 4**. Pour Nano et Flash, je règle le raisonnement sur `low` : le chatbot doit surtout reformuler des faits connus. Flash est le deuxième essai si le premier modèle est indisponible pour une erreur qui permet de basculer. Il n’y a pas de juge qui lit chaque réponse de Nano avant de décider si elle mérite Flash.

Petit retour d’expérience : au premier test, une réponse a contredit le tour précédent. Le modèle n’était pas en cause, l’historique de la conversation n’était pas transmis. Une fois le trajet corrigé, Nano a suivi le fil. Avant de changer de modèle, mieux vaut donc vérifier ce qu’on lui envoie vraiment.

Ce que les benchmarks ci-dessus apportent à ce choix : à effort maximal, Flash gagne 4 points sur Nano et se montre meilleur sur le code, les tâches agentiques et la cyberdéfense ; Nano reste plus rapide par tâche et moins cher, malgré une verbosité supérieure. Pour du code avec beaucoup de fichiers ou un agent qui doit enchaîner des décisions difficiles, je partirais de Flash ou de benchs sur mes propres tâches. Pour un chatbot qui reformule quelques faits d’un CV, l’écart ne justifie pas de payer deux fois le prix par token.

Les trois modèles ont répondu aux requêtes de vérification. Je n’ai pas fait de benchmark de latence ou de qualité à effort faible, et ces deux nouveautés restent en aperçu public. Le choix de Nano est donc un point de départ pour ce chatbot, pas un classement général.

## Sources

Relues le **19 décembre 2026**. Les prix sont ceux de l’API affichés à cette date, en dollars hors taxes éventuelles.

- [Mistral — annonce de Mistral 5 Nano et Flash](https://mistral.ai/news/mistral-5/)
- [Mistral — note de sortie de l’aperçu public](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview/)
- [Mistral — tarifs de l’API](https://docs.mistral.ai/inference/pricing)
- [Artificial Analysis — Mistral 5 Flash scores 40 on the Intelligence Index](https://artificialanalysis.ai/articles/mistral-5-flash-and-nano)
- [Artificial Analysis — annonce de l’Intelligence Index v5.1](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5-1)
- [Artificial Analysis — comparatif Mistral 5 Flash et Mistral 5 Nano](https://artificialanalysis.ai/models/comparisons/mistral-5-0-flash-vs-mistral-5-0-nano)
- [Artificial Analysis — fiches de Mistral 5 Nano](https://artificialanalysis.ai/models/mistral-5-0-nano) et [Mistral 5 Flash](https://artificialanalysis.ai/models/mistral-5-0-flash)
- [Hugging Face — poids et licence de Nano](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) et [de Flash](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview)

---

Index du site : https://valentin-fiess.fr/llms.txt · Toutes les pages sont disponibles en Markdown en ajoutant `.md` à leur URL.
