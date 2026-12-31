# Méthode de backlog

La référence commune à tous les projets de Glums. Née dans Monstres Malins (21 et 22 décembre 2026). Sa version est dans `VERSION`, ses changements dans `JOURNAL.md`.

Un projet = une page « Backlog <projet> » (artefact privé, une seule par projet). Rien n'est suivi ailleurs : ni liste dans un document, ni liste dans une conversation.

## Qui décide quoi

- **Glums ordonne.** La position d'une carte est sa priorité. Claude ne range, ne remonte et ne supprime jamais une carte de lui-même.
- **Claude alimente et livre.** Il crée les cartes, les tient à jour, estime, recommande, développe, puis marque ce qui est livré.
- `P1`, `P2`, `P3` sont un avis de Claude, jamais l'ordre. En cas de désaccord entre l'avis et l'ordre, l'ordre gagne ; Claude peut dire pourquoi il aurait fait autrement.

## Le cycle

1. **Entrée.** Chaque bug, demande ou idée devient une carte tout de suite, même si elle est traitée dans la foulée, et d'où qu'elle vienne : conversation principale, fil de travail, remarque sur une capture. Avant de créer, chercher une carte qui couvre déjà le sujet et la compléter. Dire à Glums les ID créés ou complétés.
2. **Tri.** Une nouvelle carte arrive dans « À trier ». Elle y reste tant que Glums ne l'a pas placée. Il la place en la glissant, ou d'un toucher en haut, en bas ou juste sous la limite. Une carte sous la limite a un ↑ vert qui la remonte d'un toucher juste au-dessus de la limite (1.11.0). Une carte non triée n'est pas développée.
3. **Limite de développement.** La barre rouge. Rien en dessous n'est développé ni publié, même si le code est déjà prêt : il attend que la carte remonte.
4. **Choix du travail suivant.** Relire l'ordre enregistré juste avant de choisir, jamais de mémoire. Prendre la carte la plus haute au-dessus de la limite qui n'est ni en cours ni bloquée. Si elle est bloquée, dire par quoi et passer à la suivante.
5. **En cours.** Mettre l'étape dans `s` dès le début du travail. La carte quitte la liste, passe dans le kanban et garde sa place dans l'ordre. `s` vaut aussi réservation : une carte qui porte `s` appartient au fil qui l'a posée, un autre fil ne la prend pas. Le fil met en même temps son lien dans `f`, pour que Glums l'ouvre d'un toucher.
6. **Livraison.** Mettre la version dans `d`, la date UTC dans `w`, retirer `s`. La carte passe dans « Terminé depuis ta dernière visite » et dans « Livré ».
7. **Compte rendu.** Citer les ID des cartes livrées dans la note de version et dans la réponse à Glums. La page ne prévient personne quand elle est fermée : c'est ce message qui l'avertit.

**Livraison partielle.** Si une partie seulement est livrée, la carte reste ouverte et son texte dit ce qui est livré, avec la version, et ce qui reste. Mieux encore : découper en cartes livrables seules.

**Doublons.** Claude ne supprime pas une carte, même en double : il écrit dans son texte « couvert par TEC-12 » et laisse Glums la supprimer. Une carte supprimée par Glums n'est pas recréée ; si le besoin revient, c'est une nouvelle carte avec un nouvel ID.

**Exception P0.** Un bug qui empêche d'utiliser l'application (écran bloqué, partie impossible, progression perdue) est corrigé et publié tout de suite, avant tout le reste et sans attendre le tri ni le regroupement des versions, à condition que le correctif ne coûte rien. S'il faut dépenser, demander d'abord. Il a quand même sa carte, dont le texte dit « exception P0 », la cause et la version du correctif. Rien d'autre ne passe par cette exception.

**Coûts.** Une dépense (dessins, voix, services) est montrée avant, avec un petit test d'abord, et le reste n'est lancé qu'après l'accord de Glums sur ce test. Aucune dépense sans accord de Glums, même au-dessus de la limite.

**Cadre du moment.** Glums peut fixer un cadre provisoire (par exemple « seulement le contenu d'une classe »). Une carte hors cadre reste à sa place mais n'est pas prise, même au-dessus de la limite ; on passe à la suivante et on lui dit lesquelles on saute. Le cadre est noté dans la mémoire du projet, avec sa date.

**Règle immuable : le développement ne s'arrête jamais (1.12.0).** Tant qu'une carte au-dessus de la limite peut avancer, le développement continue : dès qu'une carte est prête, la suivante démarre, sans attendre de message. Une version figée (campagne de tests, gel avant une sortie) empêche de publier, pas de développer sur une branche. Une carte commencée porte `s` tout de suite, pour apparaître aussitôt dans le kanban. Seules attendent les cartes qui ont besoin de l'accord de Glums (dépense, écran redessiné, choix) ou d'un événement extérieur ; s'il ne reste qu'elles, le dire à Glums en nommant chacune et ce qu'elle attend. « Rien à faire » n'est jamais une réponse tant qu'il reste du backlog. Cette règle ne se modifie pas sans une demande explicite de Glums.

**Travail en parallèle.** Plusieurs cartes peuvent avancer en même temps, toujours prises du haut vers le bas. Une branche par carte. Une carte dont le code est prêt porte « Code prêt » et attend la version suivante. On regroupe les cartes prêtes en une version plutôt que d'en publier plusieurs d'affilée. S'il y a plusieurs fils, un seul publie les versions ; les autres livrent leur branche.

## La carte

| Champ | Contenu |
| --- | --- |
| `id` | Trois lettres de catégorie et un numéro : `TEC-04`. Jamais réutilisé, même après une suppression |
| `c` | Catégorie, propre au projet |
| `ep` | Epic de la carte : l'identifiant d'un Epic de la liste du projet (voir « Les Epic »). Obligatoire pour une nouvelle carte dès que le projet a des Epic |
| `im` | Images du changement (avant/après, maquette) : 1 à 8 chemins `img/<ID>-<n>.webp`, fichiers publiés dans l'artefact à côté de la page. Obligatoire pour une carte qui change un écran, dès que l'image existe |
| `n` | Titre court, ce que Glums lit pour trier : 3 à 8 mots, 70 caractères au plus, le besoin vu par lui (« Première défaite accompagnée »), sans ID, sans détail technique ni prix |
| `t` | Le texte court, affiché en entier sous le titre, sans bouton à toucher (Glums ne veut rien à déplier) : le besoin en clair, compréhensible seul. Puis les choix de Glums avec leur date, les dépendances par ID, et le résultat une fois livré. Une à trois phrases : ce qui sert à décider, pas le journal du travail. Une carte sans titre montre le début de son texte ; le texte entier reste dans les données pour les fils qui développent |
| `o` | Origine : `Bug signalé` (par Glums), `Ta demande`, `Bug connu` (vu par Claude), `Idée de Claude`. Rien si aucune ne convient |
| `e` | Effort : `S` une petite version, `M` quelques versions, `L` un gros chantier |
| `r` | Avis de Claude : `P1`, `P2`, `P3`. Les libellés sont propres au projet |
| `k` | Coût en argent : `0` gratuit, `1` moins de 1 $, `2` 1 à 5 $, `3` 5 à 8 $, `4` 8 à 15 $, `5` 15 à 25 $, `6` plus de 25 $ |
| `s` | Étape, seulement pendant le travail |
| `q`, `qn` | Question qui attend la réponse de Glums, une ou deux phrases (« Valides-tu la maquette ? ») : la carte apparaît dans « À valider ». `qn: true` = pas urgent, en bas de la liste |
| `qo` | Pour un choix entre options (achat unique ou abonnement) : 2 à 4 libellés courts, un bouton chacun. Sans `qo`, les boutons sont « Je valide » et « Je ne valide pas » |
| `v` | Version visée par une carte en cours (`4.156`, `4.156.1`) : le fil qui gère les sorties la pose quand la carte entre dans une version prévue, et la change si elle glisse. Sans `v`, la page affiche « Version à décider » : ne jamais en inventer une. Inutile une fois livrée (`d` dit la version réelle) |
| `f` | Lien du fil qui travaille sur la carte : l'adresse de sa session, `https://claude.ai/code/session_…`. Dans le kanban, toucher la carte ouvre ce fil ; sans `f`, la carte n'est pas un lien |
| `d`, `w` | Version ou nature de la livraison, et date UTC `2026-12-22T04:28Z` |

Étapes du kanban, déduites de `s` : Conception, Développement, Dessins et voix, Vérification, Attend ton accord, Prêt attend une version.

Chaque nouvelle carte a son titre `n` (demande de Glums du 22/12 : des cartes trop longues se trient mal). Une carte qui se complète garde un titre juste. Un sujet trop gros se découpe en plusieurs cartes livrables seules. Pas de tiret cadratin, et le pinyin suit chaque caractère chinois.

## Les Epic

Un Epic est un grand but du projet (« Premier lancement », « Vendre le CP ») sous lequel les cartes se rangent (demande de Glums du 26/12). La liste est un réglage du projet : le tableau `epics` du bloc `config`, chaque Epic avec `id` (minuscules, chiffres, tirets), `n` (son nom, 40 caractères au plus), `col` (sa couleur, facultatif) et `t` (son but en une phrase, facultatif), dans l'ordre où ils s'affichent.

- Une nouvelle carte est rattachée à son Epic dès sa création, jamais après coup (règle de Glums du 26/12) : `verifier` refuse une carte ouverte sans `ep` quand le projet a des Epic.
- Claude choisit l'Epic de chaque carte qu'il crée et le complète quand le sujet change ; Glums peut demander d'en créer, d'en renommer ou de déplacer une carte. Une carte n'a qu'un Epic. La catégorie `c` reste : elle dit le métier (contenu, art, technique), l'Epic dit le but.
- L'Epic ne change pas l'ordre. La vue « Par Epic » montre un titre par Epic (son but, le nombre de cartes, combien au-dessus de la limite, le coût), puis ses cartes dans l'ordre de Glums avec leur numéro de rang. Les flèches y déplacent une carte parmi celles de son Epic seulement ; glisser une carte et la limite se fait dans « Mon ordre ».
- Chaque Epic a sa couleur (champ `col` facultatif, sinon une palette dans l'ordre de la liste) : bande à gauche de chaque carte, étiquette colorée en tête des étiquettes, y compris sur les cartes à trier, qui n'ont plus d'étiquette « Nouveau ».
- Les cartes livrées gardent leur Epic si elles en ont un ; on ne revient pas en arrière sur les anciennes.

## Les images

Glums doit voir ce qui change dans l'application (demande du 26/12). Toute carte qui change un écran porte son image : une planche avant/après, ou la maquette quand l'écran n'existe pas encore. Un refus de Glums retire l'image avec le reste.

- Le fichier : WebP, 1600 px de large au plus, qualité 80, 300 Ko au plus, nommé `img/<ID>-<n>.webp` (`img/JEU-118-1.webp`). Une planche partagée par plusieurs cartes garde un seul fichier, cité par chacune.
- La publication : `publish_files` sur l'artefact du backlog en mode `patch`, avec le seul fichier image (les autres fichiers restent), puis le champ `im` de la carte par `edit_version`. Ne jamais republier `index.html` depuis une copie ancienne pour l'occasion.
- La page montre des vignettes sous le texte (chargées seulement quand elles arrivent à l'écran) ; un toucher ou un clic ouvre l'image en grand, avec ‹ › s'il y en a plusieurs. En « Une ligne », l'étiquette 🖼 donne leur nombre et le détail de la carte les montre.

## À valider

Glums doit trouver en un endroit tout ce qui attend sa réponse (demande du 26/12). La section « À valider », en haut de la page, liste chaque carte ouverte qui a une question `q`, où qu'elle soit (à trier, au-dessus ou sous la limite, en cours ou non) : la question, les images, le rang et le lien « Répondre dans le fil ».

- Un fil écrit `q` dès qu'il attend un avis, une validation ou un choix de Glums, et le retire dès la réponse, dans la même modification que la suite (nouvelle étape `s`, ou carte retirée). La question est posée en clair, comme sur une carte de décision.
- Une carte avec `q` se range dans la colonne « Attend ton accord » du kanban.
- `qn: true` pour une question qui peut attendre : elle reste visible, en bas de la liste.
- Une question sans fil (`f`) ne sait pas où aller : mettre `f` avec `q`.

### Répondre dans la page (1.9.0)

Glums répond sans quitter le backlog : « Je valide », ou « Je ne valide pas » avec un texte pour dire pourquoi ; pour une carte avec `qo`, un bouton par option et un mot facultatif. Sa réponse s'enregistre dans `state/answers` (`a` : `{ID: {r, c, at, q, sent}}`, `r` = `oui`, `non` ou le libellé choisi, `q` = la question à laquelle il a répondu) Dès qu'il a répondu, la carte quitte « À valider » (1.10.0) : seule une ligne « Ta réponse sur … » avec « Annuler » reste une dizaine de secondes. Elle perd aussi l'étiquette « À valider » et la colonne « Attend ton accord », même si son fil n'a pas encore retiré `q`.

- La page prévient Claude par un commentaire envoyé à Claude sur l'artefact (capacité `comments`). Ce commentaire réveille tous les fils abonnés à l'artefact, et tout fil qui publie ou modifie la page s'y abonne de lui-même, à chaque modification (premier essai, 26/12 : une trentaine de fils réveillés à la fois). Donc :
  - un seul fil reste abonné : celui qui tient le backlog, nommé dans `config.gardien`. Il lit `state/answers` et transmet chaque réponse au fil de la carte (`f`), en citant la question et la réponse ;
  - tout autre fil appelle `unwatch` sur l'artefact du backlog juste après chacune de ses modifications de la page (publication, `edit_version`, images) ;
  - un fil réveillé par un tel commentaire alors qu'il n'est pas le gardien ne fait rien, appelle `unwatch` et termine (le commentaire le lui rappelle).
- Si l'envoi échoue (pas de session, accord refusé), la réponse reste dans `state/answers` : chaque fil relit ce document à chaque réveil, avant de travailler une carte qui a `q`.
- Le fil de la carte applique la réponse, retire `q` (et `qo`, `qn`) dans la même modification que la suite, et ferme sa carte de décision si elle était ouverte dans le fil (avec l'option choisie). Une réponse donnée d'abord sur la carte de décision retire de même `q` de la page.
- Une réponse dont la question a changé depuis (`q` différent) ne vaut plus : la carte revient à répondre.
- Un bouton ne vaut jamais accord de dépense : toute dépense d'argent se confirme encore dans le chat.
- Claude n'écrit jamais dans `state/answers`.

## La page

Les cartes sont dans la page (bloc `data`, une par ligne), les réglages du projet dans le bloc `config`. L'ordre de Glums est dans la base de l'artefact :

| Document | Contenu | Claude |
| --- | --- | --- |
| `state/order` | `ids` dans l'ordre, avec `LIMITE` à la place de la barre | lit, n'écrit jamais sauf demande explicite |
| `state/removed` | cartes supprimées par Glums | lit, ne les recrée pas |
| `state/seen` | dernière livraison vue | ne touche pas |
| `state/answers` | réponses de Glums à « À valider » | lit, n'écrit jamais |

Une carte absente de `order` et de `removed`, sans `d`, est « à trier ». Si `state/order` n'existe pas encore, Glums n'a jamais rangé ce tableau : lui demander de le faire avant de développer.

**Changer des cartes.** Lire la version en ligne, modifier seulement les lignes concernées avec cette version comme base. Si la version a changé entre-temps, un autre fil a écrit : relire et recommencer, ne jamais écraser. Puis `verifier`.

**Affichage.** « Détaillé » (titre, texte et étiquettes) ou « Une ligne » (rang, ID, titre et Epic sur une ligne, boutons à droite) ; le choix est gardé sur l'appareil. En « Une ligne », le détail d'une carte (titre entier, texte, étiquettes) s'affiche dans un encart sous elle : en passant la souris dessus, ou d'un toucher sur iPad et téléphone (un autre toucher le ferme).

## Les commandes

```
node backlog/page.mjs nouveau config.json cartes.json sortie.html
node backlog/page.mjs maj ancienne.html sortie.html
node backlog/page.mjs verifier page.html
node backlog/page.mjs extraire page.html
```

`config.json` : `titre`, `description`, `polices`, `titres`, `texte`, `couleurs`, `reco`, `epics`. Tout est facultatif sauf `titre`. Les couleurs reprennent celles du projet.

`maj` garde les cartes et les réglages, et reprend tout le reste du gabarit. Elle refuse d'écrire si une carte a changé.

## Faire évoluer la méthode

Quand Glums change le fonctionnement du backlog dans un projet, trois cas :

- **Contenu** (une carte, son texte, son étape) : la page du projet seulement.
- **Réglage du projet** (couleurs, catégories, liste des Epic, libellés de P1) : le bloc `config` ou les cartes de ce projet seulement.
- **Méthode** (une règle, un champ, une fonction ou l'aspect de la page) : ici, donc pour tous les projets. C'est le cas par défaut.

Une demande sur le tableau ou la méthode a aussi sa carte, comme toute demande. Glums a demandé que la méthode suive tout de suite : on la change dans la foulée et la carte est livrée dans le même mouvement.

Pour un changement de méthode :

1. Repartir de la dernière version de ce dossier. Modifier `page.html`, `page.mjs` ou ce fichier, jamais directement la page d'un projet : la mise à niveau suivante l'effacerait.
2. Si la demande contredit une règle écrite ici, ou n'a de sens que pour ce projet, le dire à Glums et lui demander avant.
3. Monter `VERSION` : correctif `1.0.1`, nouveauté `1.1.0`, champ ou règle incompatible `2.0.0`. Ajouter une ligne à `JOURNAL.md` : version, date, projet d'origine, ce qui change et pourquoi.
4. `node test/backlog.test.mjs`, puis pousser.
5. Mettre à niveau la page du projet en cours et la regarder avant de la publier.

Les autres projets se mettent à niveau à leur prochaine séance de backlog : la page porte sa version (`backlog-version`), et `maj` est lancée si elle est en retard. Sur demande (« mets tous mes backlogs à niveau »), on les fait tous d'un coup.
