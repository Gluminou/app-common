# Méthode de backlog

La référence commune à tous les projets de Glums. Née dans Monstres Malins (21 et 22 décembre 2026). Sa version est dans `VERSION`, ses changements dans `JOURNAL.md`.

Un projet = une page « Backlog <projet> » (artefact privé, une seule par projet). Rien n'est suivi ailleurs : ni liste dans un document, ni liste dans une conversation.

## Qui décide quoi

- **Glums ordonne.** La position d'une carte est sa priorité. Claude ne range, ne remonte et ne supprime jamais une carte de lui-même.
- **Claude alimente et livre.** Il crée les cartes, les tient à jour, estime, recommande, développe, puis marque ce qui est livré.
- `P1`, `P2`, `P3` sont un avis de Claude, jamais l'ordre. En cas de désaccord entre l'avis et l'ordre, l'ordre gagne ; Claude peut dire pourquoi il aurait fait autrement.

## Le cycle

1. **Entrée.** Chaque bug, demande ou idée devient une carte tout de suite, même si elle est traitée dans la foulée. Avant de créer, chercher une carte qui couvre déjà le sujet et la compléter.
2. **Tri.** Une nouvelle carte arrive dans « À trier ». Elle y reste tant que Glums ne l'a pas placée. Une carte non triée n'est pas développée.
3. **Limite de développement.** La barre rouge. Rien en dessous n'est développé ni publié, même si le code est déjà prêt : il attend que la carte remonte.
4. **Choix du travail suivant.** Relire l'ordre enregistré juste avant de choisir, jamais de mémoire. Prendre la carte la plus haute au-dessus de la limite qui n'est ni en cours ni bloquée. Si elle est bloquée, dire par quoi et passer à la suivante.
5. **En cours.** Mettre l'étape dans `s` dès le début du travail. La carte quitte la liste, passe dans le kanban et garde sa place dans l'ordre.
6. **Livraison.** Mettre la version dans `d`, la date UTC dans `w`, retirer `s`. La carte passe dans « Terminé depuis ta dernière visite » et dans « Livré ».
7. **Compte rendu.** Citer les ID des cartes livrées dans la note de version et dans la réponse à Glums.

**Exception P0.** Un bug qui empêche d'utiliser l'application est corrigé et publié tout de suite, sans attendre le tri. Il a quand même sa carte, dont le texte dit « exception P0 », la cause et la version du correctif. Rien d'autre ne passe par cette exception.

**Coûts.** Une dépense (dessins, voix, services) est montrée avant, avec un petit test d'abord. Aucune dépense sans accord de Glums, même au-dessus de la limite.

**Travail en parallèle.** Une branche par carte. Une carte dont le code est prêt porte « Code prêt » et attend la version suivante. On regroupe les cartes prêtes en une version plutôt que d'en publier plusieurs d'affilée.

## La carte

| Champ | Contenu |
| --- | --- |
| `id` | Trois lettres de catégorie et un numéro : `TEC-04`. Jamais réutilisé, même après une suppression |
| `c` | Catégorie, propre au projet |
| `t` | Le besoin en clair, compréhensible seul. Puis les choix de Glums avec leur date, les dépendances par ID, et le résultat une fois livré |
| `o` | Origine : `Bug signalé` (par Glums), `Ta demande`, `Bug connu` (vu par Claude), `Idée de Claude`. Rien si aucune ne convient |
| `e` | Effort : `S` une petite version, `M` quelques versions, `L` un gros chantier |
| `r` | Avis de Claude : `P1`, `P2`, `P3`. Les libellés sont propres au projet |
| `k` | Coût en argent : `0` gratuit, `1` moins de 1 $, `2` 1 à 5 $, `3` 5 à 8 $, `4` 8 à 15 $, `5` 15 à 25 $, `6` plus de 25 $ |
| `s` | Étape, seulement pendant le travail |
| `d`, `w` | Version ou nature de la livraison, et date UTC `2026-12-22T04:28Z` |

Étapes du kanban, déduites de `s` : Conception, Développement, Dessins et voix, Vérification, Attend ton accord, Prêt attend une version.

Un sujet trop gros se découpe en plusieurs cartes livrables seules. Pas de tiret cadratin, et le pinyin suit chaque caractère chinois.

## La page

Les cartes sont dans la page (bloc `data`, une par ligne), les réglages du projet dans le bloc `config`. L'ordre de Glums est dans la base de l'artefact :

| Document | Contenu | Claude |
| --- | --- | --- |
| `state/order` | `ids` dans l'ordre, avec `LIMITE` à la place de la barre | lit, n'écrit jamais sauf demande explicite |
| `state/removed` | cartes supprimées par Glums | lit, ne les recrée pas |
| `state/seen` | dernière livraison vue | ne touche pas |

Une carte absente de `order` et de `removed`, sans `d`, est « à trier ». Si `state/order` n'existe pas encore, Glums n'a jamais rangé ce tableau : lui demander de le faire avant de développer.

**Changer des cartes.** Lire la version en ligne, modifier seulement les lignes concernées avec cette version comme base. Si la version a changé entre-temps, un autre fil a écrit : relire et recommencer, ne jamais écraser. Puis `verifier`.

## Les commandes

```
node backlog/page.mjs nouveau config.json cartes.json sortie.html
node backlog/page.mjs maj ancienne.html sortie.html
node backlog/page.mjs verifier page.html
node backlog/page.mjs extraire page.html
```

`config.json` : `titre`, `description`, `polices`, `titres`, `texte`, `couleurs`, `reco`. Tout est facultatif sauf `titre`. Les couleurs reprennent celles du projet.

`maj` garde les cartes et les réglages, et reprend tout le reste du gabarit. Elle refuse d'écrire si une carte a changé.

## Faire évoluer la méthode

Quand Glums change le fonctionnement du backlog dans un projet, trois cas :

- **Contenu** (une carte, son texte, son étape) : la page du projet seulement.
- **Réglage du projet** (couleurs, catégories, libellés de P1) : le bloc `config` ou les cartes de ce projet seulement.
- **Méthode** (une règle, un champ, une fonction ou l'aspect de la page) : ici, donc pour tous les projets. C'est le cas par défaut.

Pour un changement de méthode :

1. Repartir de la dernière version de ce dossier. Modifier `page.html`, `page.mjs` ou ce fichier, jamais directement la page d'un projet : la mise à niveau suivante l'effacerait.
2. Si la demande contredit une règle écrite ici, ou n'a de sens que pour ce projet, le dire à Glums et lui demander avant.
3. Monter `VERSION` : correctif `1.0.1`, nouveauté `1.1.0`, champ ou règle incompatible `2.0.0`. Ajouter une ligne à `JOURNAL.md` : version, date, projet d'origine, ce qui change et pourquoi.
4. `node test/backlog.test.mjs`, puis pousser.
5. Mettre à niveau la page du projet en cours et la regarder avant de la publier.

Les autres projets se mettent à niveau à leur prochaine séance de backlog : la page porte sa version (`backlog-version`), et `maj` est lancée si elle est en retard. Sur demande (« mets tous mes backlogs à niveau »), on les fait tous d'un coup.
