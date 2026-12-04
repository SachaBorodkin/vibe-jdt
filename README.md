# Journal de travail

App Vue 3 + Vite + Supabase pour tenir un journal de travail organisé par semaine (« dossiers »).

## Démarrage

1. Crée un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, exécute `supabase/schema.sql` (tables + Row Level Security).
   - Si tu utilisais déjà la version sans projets, exécute à la place `supabase/migration_projects.sql` : tes semaines existantes sont rattachées à un projet « Mon projet ».
   - Si tu veux committer le journal sur GitHub, exécute aussi `supabase/migration_github.sql` (colonnes `github_repo` / `github_branch` et table `github_tokens`).
   - Si ta base existe déjà, exécute aussi `supabase/migration_entry_kind.sql` (colonne « Type » des tâches).
   - Pour les jours fériés et la période du projet, exécute aussi `supabase/migration_holidays.sql` (colonnes `start_date` / `end_date` et table `holidays`).
   - Pour partager le journal avec un professeur (lien public en lecture seule), exécute aussi `supabase/migration_share.sql` (table `journal_shares` et fonction `public_journal`).
3. Dans **Authentication > Providers**, laisse Email activé (désactive « Confirm email » si tu veux te connecter directement après inscription).
4. Copie `.env.example` en `.env` et renseigne l'URL et la clé `anon` (Project Settings > API).
5. Lance :

```bash
npm install
npm run dev
```

## Fonctionnalités vs. critères du journal

| Critère | Dans l'app |
|---|---|
| Structure claire | Un dossier par semaine, tableau Date / Tâche / Statut / Durée |
| Artefact référencé | Colonne « Artefact » : lien vers le commit |
| Durée + [WIP] | Durée par tâche (`45`, `1h30`, `1:15`) ; statut « En cours » affiche `[WIP]` |
| Événements | Tableau dédié : activité ETML, absence, imprévu, autre (+ temps perdu) |
| Heures supplémentaires | Case « HS » par tâche, totalisées par jour / semaine / projet |
| Succès / échecs | Colonne « Résultat » (Succès / Échec) |
| Tâche ≥ 45 min commentée | Zone de commentaire affichée automatiquement, avertissement tant qu'elle est vide |
| Totaux | Par jour, par semaine et sur l'ensemble du projet |

**Export :** bouton « Exporter (Markdown) » (journal complet) ou « Imprimer / PDF ».

## Plusieurs projets

Chaque projet a son propre journal (semaines, tâches, événements, totaux). Le sélecteur en haut de la barre latérale permet de changer, créer, renommer ou supprimer un projet. Les exports (Markdown / PDF) portent le nom du projet.

### Type de tâche

La colonne **Type** classe chaque tâche en `Documentation`, `Analyse`, `Absent`, `Test` ou `Implémentation`, avec une couleur de fond par type. Le choix **Autre…** ouvre un champ libre : la couleur est alors dérivée du texte saisi, ce qui distingue chaque type personnalisé. Le type apparaît dans les exports Markdown et PDF (avec les mêmes couleurs dans le PDF).

## Commit sur GitHub

Chaque projet peut être rattaché à un dépôt GitHub. Dans la barre latérale, ouvre **Dépôt GitHub**, puis renseigne :

- le dépôt, au format `propriétaire/dépôt` (ex. `SachaBorodkin/vibe-jdt`) ;
- la branche (par défaut `main`) ;
- un jeton d'accès personnel GitHub avec le droit **Contents : Read and write** sur ce dépôt.

### Créer le jeton GitHub

1. Ouvre [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) (Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → *Generate new token*).
2. **Resource owner** : ton compte (ou l'organisation propriétaire du dépôt).
3. **Repository access** → *Only select repositories* → le dépôt concerné (ex. `vibe-jdt`).
4. **Permissions** → *Repository permissions* → **Contents : Read and write**. Laisse tout le reste sur « No access » (*Metadata* passe seul en lecture).
5. **Expiration** : 90 jours par exemple — à renouveler dans le panneau une fois expiré.
6. *Generate token*, copie le `github_pat_…` (affiché une seule fois) et colle-le dans le champ **Jeton GitHub**, puis clique sur **Enregistrer**.

Un token classique marche aussi : [github.com/settings/tokens/new](https://github.com/settings/tokens/new) avec le seul scope `repo` (`ghp_…`).
Les mêmes étapes sont rappelées dans l'app, sous **Dépôt GitHub → Comment créer le jeton ?**.

Dès qu'un dépôt et un jeton sont enregistrés pour le projet, un bouton **Commit JDT dans le repo sous doc/** apparaît directement dans la barre latérale, sous les exports PDF : plus besoin d'ouvrir le panneau pour commiter. Le même bouton reste disponible dans le panneau.

Il écrit le journal du projet dans `doc/jdt-<projet>.md` (fichier stable, mis à jour à chaque commit) avec le message :

```
docs(doc): Rédaction du JDT (fichier généré à partir de https://vibe-jdt.vercel.app/)
```

Le dépôt et la branche sont enregistrés sur le projet ; le jeton est enregistré **une seule fois par compte** (table `github_tokens`, une ligne par utilisateur, protégée par Row Level Security) et réutilisé pour tous les projets. Il est aussi copié dans le navigateur (`localStorage`, clé `jdt:githubToken`) pour fonctionner même sans la migration.

> Le jeton est stocké en clair dans la base : utilise un jeton *fine-grained* limité à ce seul dépôt, avec la seule permission **Contents : Read and write** et une date d'expiration. Toute personne qui obtient ta session (ou un script injecté dans la page) peut le lire.

## Partager le journal (lien public)

Le bouton **Partager (lien public)**, dans la barre latérale, crée un lien
`https://…/#/p/<jeton>` qui ouvre le journal **sans compte**, en lecture seule : semaines, tâches,
commentaires, événements et totaux du projet. **Révoquer le lien** coupe l'accès immédiatement.

Le jeton est aléatoire (32 caractères hexadécimaux) et la lecture passe par la fonction
`public_journal(token)` (`security definer`) : elle ne renvoie que le projet correspondant au jeton,
les tables restent protégées par Row Level Security et la clé anon ne donne accès à aucun journal.

## Variables d'environnement / Vercel

Les variables s'appellent `JDT_SUPABASE_URL` et `JDT_SUPABASE_ANON_KEY` (préfixe réglé par `envPrefix` dans `vite.config.js`). Sur Vercel : Project Settings > Environment Variables, ajoute ces deux variables puis redéploie. N'utilise jamais la clé `service_role` côté front.

## Manuel d'utilisation

Mode d'emploi complet, écran par écran : du premier projet jusqu'au commit GitHub. Chaque chapitre est court (une notion ou une procédure) ; lis-les dans l'ordre la première fois, puis sers-toi de la table des matières.

<!-- toc -->
- 1. Comment lire ce manuel
- 2. Prérequis et installation locale
- 3. Créer son compte et se connecter
- 4. Le sélecteur de projet
- 5. Créer un projet
- 6. Renommer un projet
- 7. Supprimer un projet
- 8. Anatomie de la barre latérale
- 9. Créer une semaine
- 10. Numérotation et titre des semaines
- 11. Naviguer entre les semaines
- 12. Supprimer une semaine
- 13. Le tableau des tâches : les colonnes
- 14. Ajouter une tâche
- 15. Choisir la date d'une tâche
- 16. Écrire la tâche
- 17. La colonne Type : les cinq types
- 18. Un type personnalisé (« Autre… »)
- 19. La colonne État : [WIP] et [DONE]
- 20. Le commentaire obligatoire au-delà de 45 minutes
- 21. Saisir une durée
- 22. La colonne Artefact (lien du commit)
- 23. La colonne Résultat
- 24. La case HS (heures supplémentaires)
- 25. Supprimer une tâche
- 26. Le tableau des événements
- 27. Les types d'événement
- 28. Le temps perdu sur un événement
- 29. Les totaux par jour
- 30. Les totaux de semaine et de projet
- 31. Exporter en Markdown
- 32. Télécharger un PDF
- 33. Ce que contient le PDF
- 34. Imprimer la page du navigateur
- 35. Commit JDT sur GitHub : le principe
- 36. Configurer le dépôt et la branche
- 37. Créer et coller le jeton GitHub
- 38. Le jeton n'est saisi qu'une seule fois
- 39. Committer en un clic
- 40. Résoudre les erreurs de commit
- 41. Sécurité du jeton GitHub
- 42. Le schéma de la base
- 43. Exécuter les migrations dans le bon ordre
- 44. Déployer sur Vercel
- 45. Dépannage et questions fréquentes
<!-- /toc -->

### 1. Comment lire ce manuel

Le manuel suit l'ordre réel d'utilisation : on crée d'abord un projet, puis une semaine, puis on remplit les tâches, puis on exporte ou on commite.

- **Barre latérale** (à gauche) : projets, semaines, exports et réglages GitHub.
- **Zone principale** (à droite) : le tableau de la semaine sélectionnée.
- **Les boutons en pointillés ou discrets** (Renommer, Supprimer, + Ajouter) modifient des données : rien n'est automatique, tout est enregistré dans Supabase au moment du changement.

Deux conventions de vocabulaire sont utilisées partout : une **semaine** est un « dossier » (une ligne de la barre latérale), une **tâche** est une ligne du tableau principal. Les **événements** sont les activités qui font perdre du temps sans être des tâches.

### 2. Prérequis et installation locale

Avant de lancer l'app, il faut trois choses : **Node.js 18 ou plus**, un **projet Supabase** et un fichier **`.env`** à la racine.

1. `npm install` installe Vue, Vite et le client Supabase (rien d'autre, l'app n'a pas d'autre dépendance).
2. Copie `.env.example` en `.env`.
3. Renseigne `JDT_SUPABASE_URL` et `JDT_SUPABASE_ANON_KEY` (Supabase → *Project Settings → API*).
4. Lance `npm run dev` et ouvre l'adresse affichée (par défaut `http://localhost:5173`).

Si ces deux variables manquent, l'app n'affiche pas d'erreur technique mais un écran **« Configuration requise »** avec le rappel des deux lignes à créer : c'est le signe que le `.env` est absent, mal nommé ou lu avant redémarrage du serveur.

Après toute modification du `.env`, il faut **redémarrer `npm run dev`** : Vite ne relit pas ce fichier à chaud.

### 3. Créer son compte et se connecter

Le premier écran demande une adresse e-mail et un mot de passe (6 caractères minimum). Deux modes, sur la même carte :

- **Se connecter** : pour un compte existant.
- **S'inscrire** : crée le compte, puis connecte directement. Si la confirmation par e-mail est activée dans Supabase (*Authentication → Providers → Email → Confirm email*), l'app affiche « Compte créé. Vérifie tes e-mails pour confirmer, puis connecte-toi. » : il faut cliquer le lien reçu avant de pouvoir entrer.

Une fois connecté, chaque compte ne voit que ses propres données : les tables sont protégées par Row Level Security et filtrées sur `user_id`. Deux personnes sur la même instance Supabase ont donc deux journaux totalement séparés.

Pour quitter, utilise **Déconnexion** en bas de la barre latérale. La session est conservée par Supabase dans le navigateur : on reste connecté après un rechargement, jusqu'à la déconnexion ou l'expiration du jeton.

### 4. Le sélecteur de projet

En haut de la barre latérale, le menu **Projet** liste tous tes projets avec, à droite de chaque nom, le temps total qui leur est consacré. C'est le seul endroit d'où l'on change de journal : le tableau de droite affiche toujours les données du projet sélectionné.

- Le projet choisi est mémorisé dans le navigateur (`localStorage`, clé `jdt:lastProject`) : au rechargement, c'est celui-là qui s'ouvre.
- Si ce projet a été supprimé entre-temps, l'app retombe sur le premier de la liste.
- Un projet sans semaine affiche « Aucune semaine pour l'instant. » et un tableau vide : c'est normal, il faut d'abord créer un dossier.

Le projet détermine aussi le nom des fichiers exportés et le titre du PDF : `jdt-<nom-du-projet>-….md` ou `.pdf`. Une faute de frappe dans le nom se retrouve donc dans les noms de fichiers.

### 5. Créer un projet

Deux situations :

1. **Aucun projet** : le formulaire de création est déjà affiché sous le menu Projet — saisis un nom et valide avec **OK**. Le premier projet devient immédiatement le projet courant.
2. **Des projets existent** : clique sur **+ Nouveau projet**, saisis le nom, puis **OK**. Le nouveau projet est sélectionné à la suite de l'enregistrement.

Quelques règles utiles :

- Un nom vide est refusé (le navigateur bloque l'envoi du formulaire).
- Deux projets peuvent porter le même nom : les noms ne sont pas uniques, seule la sélection courante distingue les données. Donne plutôt des noms explicites (« JDT 2026 », « Stage ETML », …).
- Le nouveau projet est vide : il faut lui créer une semaine avant de pouvoir saisir des tâches.
- Le nom peut être corrigé plus tard (voir le chapitre **Renommer un projet**) : inutile de tout recommencer pour une faute de frappe.

L'ajout se fait directement dans Supabase, dans la table `projects`, avec `user_id` rempli automatiquement par `auth.uid()`.

### 6. Renommer un projet

Le bouton crayon, à droite du menu Projet, ouvre une boîte de dialogue pré-remplie avec le nom actuel.

- Valide avec **OK** pour enregistrer, **Annuler** pour ne rien changer.
- Un nom vide est ignoré : on ne peut pas laisser un projet sans nom.
- Le renommage ne touche ni les semaines, ni les tâches, ni les événements : seul `projects.name` change.
- En revanche, le renommage change le **nom des fichiers futurs** : l'export Markdown ou PDF suivant portera le nouveau nom, et le prochain commit JDT écrira dans `doc/jdt-<nouveau-slug>.md` — l'ancien fichier du dépôt n'est pas renommé ni supprimé pour autant.

Le plus simple, si un nom doit changer durablement, est donc de le faire au début du projet plutôt qu'après plusieurs commits.

### 7. Supprimer un projet

La corbeille, à droite du menu Projet, demande confirmation avec un message explicite : « Supprimer le projet « … » avec TOUTES ses semaines, tâches et événements ? Cette action est irréversible. »

Ce qui se passe ensuite :

- la ligne du projet est supprimée (`projects`), et Supabase supprime en cascade ses semaines (`weeks`), donc les tâches (`entries`) et les événements (`events`) rattachés ;
- l'app bascule automatiquement sur le premier projet restant, ou sur l'écran « Crée ton premier projet pour commencer. » s'il n'en reste aucun ;
- les fichiers déjà commités sur GitHub ne sont **pas** supprimés : ce qui est parti dans le dépôt reste dans l'historique Git.

Avant une suppression, le réflexe utile est d'exporter le journal en Markdown ou en PDF : c'est la seule sauvegarde locale rapide.

### 8. Anatomie de la barre latérale

De haut en bas, toujours dans le même ordre :

1. **Journal de travail** — le titre de l'app.
2. **Projet** — menu de sélection, crayon, corbeille, et bouton *+ Nouveau projet*.
3. **Nouvelle semaine** — un champ date (n'importe quel jour de la semaine à créer), un champ « Titre (optionnel) » et le bouton *+ Créer le dossier*.
4. **Liste des dossiers** — une ligne par semaine, avec une icône dossier, le numéro, le titre éventuel et le total de la semaine. La semaine ouverte est surlignée.
5. **Bas de barre** — le total du projet, les trois exports (Markdown, PDF de la semaine, PDF de tout le projet), le bouton de commit GitHub quand il est disponible, le panneau *Dépôt GitHub* et la déconnexion.

Le bloc du bas est le seul qui ne défile pas avec la liste : sur un projet de plusieurs mois, on garde toujours les exports sous la main.

Tout ce qui est marqué `no-print` (cette barre entière, les boutons d'ajout et les colonnes d'action) disparaît à l'impression et dans le PDF généré par le navigateur.

### 9. Créer une semaine

Le formulaire **Nouvelle semaine** de la barre latérale crée un dossier.

1. Choisis une date : n'importe quel jour de la semaine voulue. L'app prend automatiquement le **lundi** de cette semaine comme date de début (`start_date`), donc le lundi 09.11.2026 si tu saisis le mercredi 11.11.2026.
2. Ajoute éventuellement un titre (« Semaine de stage », « Sprint 4 », …) : il s'affiche après le numéro de semaine.
3. Clique sur **+ Créer le dossier**. La nouvelle semaine s'ouvre tout de suite dans la zone principale.

Si la semaine existe déjà, rien n'est créé : l'app affiche « La semaine du 09.11.2026 existe déjà. » et sélectionne le dossier existant. Le contrôle se fait sur la date du lundi, pas sur le titre.

Un projet peut donc contenir au maximum une semaine par lundi : impossible de créer deux « semaines du 09.11.2026 ».

### 10. Numérotation et titre des semaines

Chaque dossier affiche un numéro calculé, jamais saisi : **la semaine la plus ancienne du projet est la semaine 1**, la suivante la 2, etc. Le calcul se fait à chaque affichage, à partir des dates de début (`start_date`) triées.

Conséquences pratiques :

- Ajouter une semaine plus ancienne que la première **décale tous les numéros** d'un cran. Ce n'est pas un bug : la numérotation suit la chronologie.
- Supprimer une semaine au milieu renumérote les suivantes.
- Le numéro n'est pas le numéro de semaine ISO de l'année : c'est un compteur propre au projet, plus lisible pour un stage ou un suivi.

Le **titre** (« Renommer », dans l'en-tête de la semaine) est libre et optionnel. Il s'affiche collé au numéro, séparé par un point médian : `Semaine 3 · Sprint 4`. Un titre vide efface le complément et ne garde que `Semaine 3`.

Le même libellé sert partout : barre latérale, titre de la semaine, export Markdown et PDF.

### 11. Naviguer entre les semaines

La liste des dossiers est triée de la **plus récente à la plus ancienne** : la semaine en cours reste en haut, sans avoir à faire défiler. Un clic sur une ligne ouvre la semaine dans la zone principale ; la ligne active est surlignée.

- Chaque ligne affiche, à droite, le total de la semaine (`0 min` pour une semaine vide).
- À l'ouverture d'un projet, la semaine la plus récente est sélectionnée automatiquement. C'est le comportement à connaître après un changement de projet : on ne revient pas sur la semaine qu'on consultait avant.
- L'en-tête rappelle de quelle semaine il s'agit : `Semaine 5 · Sprint 2` et, en dessous, `Semaine du 09.11.2026`.
- S'il n'y a aucune semaine, la zone principale affiche « Crée ou sélectionne une semaine. ».

Le numéro affiché et l'ordre de la liste ne dépendent que des dates : renommer une semaine ne la déplace pas.

### 12. Supprimer une semaine

Le bouton **Supprimer** de l'en-tête de la semaine (à droite du titre) demande confirmation : « Supprimer « Semaine 3 » et toutes ses entrées ? ». Le libellé de la confirmation reprend le titre réel, pour éviter de supprimer la mauvaise semaine.

- La suppression retire la semaine (`weeks`) et, en cascade, ses tâches (`entries`) et ses événements (`events`).
- La zone principale affiche alors « Crée ou sélectionne une semaine. » : il faut choisir un autre dossier dans la liste.
- Le total du projet et les numéros des semaines suivantes sont recalculés immédiatement.
- Comme pour les projets, rien n'est supprimé côté GitHub : un fichier déjà commité reste dans le dépôt.

Ce bouton est aussi masqué à l'impression : une impression ne peut pas déclencher de suppression.

### 13. Le tableau des tâches : les colonnes

Le tableau principal a dix colonnes, toutes éditables sur place (pas de formulaire d'édition séparé) :

| # | Colonne | Contenu |
|---|---|---|
| 1 | **Date** | Jour de la tâche, au format `jj/mm/aaaa` |
| 2 | **Tâche** | Ce qui a été fait (champ qui grandit avec le texte) |
| 3 | **Type** | Documentation / Analyse / Absent / Test / Implémentation, ou un type libre |
| 4 | **État** | `[WIP]` (en cours) ou `[DONE]` (terminé) |
| 5 | **Commentaire** | Explication, obligatoire au-delà de 45 min |
| 6 | **Durée** | Minutes travaillées (`45`, `1h30`, `1:15`) |
| 7 | **Artefact (commit)** | Lien vers le commit, avec une flèche d'ouverture |
| 8 | **Résultat** | `Succès`, `Échec` ou `—` |
| 9 | **HS** | Case « heures supplémentaires » |
| 10 | *(action)* | Croix de suppression, masquée à l'impression |

Chaque modification est envoyée à Supabase **au moment où le champ perd le focus** (ou après Entrée) : il n'y a pas de bouton « Enregistrer ». La ligne d'ajout de total apparaît sous le dernier jour saisi, et les lignes vides de fin de semaine sont simplement absentes du tableau.

### 14. Ajouter une tâche

Le bouton **+ Ajouter une tâche**, sous le tableau, crée une ligne vide et la place à la bonne date.

La ligne créée contient des valeurs par défaut :

- **Date** : voir le chapitre suivant (souvent aujourd'hui) ;
- **Tâche** : vide, à remplir ;
- **Type** : `Implémentation` ;
- **État** : `[WIP]` — une tâche commence toujours en cours ;
- **Durée** : `0 min` ; **Résultat** : `—` ; **HS** : décochée.

Il n'y a pas de brouillon : la ligne existe en base dès le clic. Si elle a été créée par erreur, supprime-la avec la croix de la dernière colonne — c'est aussi simple que de la remplir.

On peut ajouter autant de lignes que nécessaire sur la même journée : elles sont ordonnées par date, puis par ordre de création. Le total du jour se met à jour après chaque modification de durée.

### 15. Choisir la date d'une tâche

La colonne Date affiche toujours `jj/mm/aaaa`, quelle que soit la langue du navigateur. Deux façons de saisir :

- **Au clavier** : tape `25/11/2026`, puis Tab ou Entrée. Les points et les tirets sont acceptés (`25.11.2026`, `25-11-2026`), ainsi que l'année en tête (`2026-11-25`).
- **Au calendrier** : le bouton calendrier à droite du champ ouvre le sélecteur du navigateur ; la date choisie s'écrit dans le champ.

Une date impossible (`31/02/2026`, `32/01/2026`) est refusée et le champ revient à la valeur précédente : rien n'est enregistré.

À la création d'une ligne, la date proposée suit une règle simple :

- si la semaine affichée est **la semaine en cours**, la nouvelle ligne est datée d'**aujourd'hui** ;
- sinon (semaine passée ou future), elle reprend **la dernière date utilisée** dans cette semaine, ou le lundi si la semaine est vide.

Changer la date d'une tâche la déplace dans le tableau (les lignes sont triées par date) et dans le total du jour.

### 16. Écrire la tâche

La colonne **Tâche** est un champ multiligne qui **grandit avec le texte** : dès qu'une description dépasse une ligne, la ligne du tableau s'agrandit au lieu de couper le texte. Le redimensionnement est instantané, sans barre de défilement interne.

Bonnes pratiques pour un journal lisible :

- Commence par un verbe à l'infinitif : « Corriger le calcul des totaux », « Ajouter la colonne Type ».
- Reste sur une action par ligne : c'est l'unité de durée et de résultat, pas un paragraphe de journée.
- Mets les détails dans le **Commentaire**, pas dans la tâche : le commentaire est ce qui prouve le travail, la tâche est ce qui se lit d'un coup d'œil dans l'export.
- Entrée valide la saisie et enregistre ; Maj+Entrée permet d'aller à la ligne dans le même champ si besoin (selon le navigateur).

Le texte accepté est libre (accents, ponctuation, liens). Dans l'export Markdown, les barres verticales `|` sont échappées pour ne pas casser les tableaux, et les retours à la ligne sont transformés en espaces.

### 17. La colonne Type : les cinq types

Le menu **Type** propose les cinq catégories attendues dans le journal :

| Type | Couleur de fond | Usage typique |
|---|---|---|
| **Documentation** | bleu | Rédaction de docs, compte rendu, README |
| **Analyse** | violet | Lecture de code, recherche, conception |
| **Absent** | gris | Journée ou demi-journée non travaillée |
| **Test** | turquoise | Essais, vérifications, recette |
| **Implémentation** | vert | Développement, correction |

La couleur est portée par la cellule (classe CSS `t-doc`, `t-analyse`, `t-absent`, `t-test`, `t-impl`) et reprise dans le PDF avec des teintes équivalentes. Elle sert uniquement à la lecture : le type n'entre dans aucun total.

Un nouveau type choisi en cours de saisie ne change pas les autres lignes : la valeur est stockée ligne par ligne. Toute ligne créée sans choix démarre en `Implémentation`, la valeur par défaut du schéma.

### 18. Un type personnalisé (« Autre… »)

Le menu Type contient une dernière entrée, **Autre…**. Elle affiche un second champ, sous le menu, où saisir le libellé voulu (« Réunion », « Veille », « Support », …).

- La valeur enregistrée est exactement le texte saisi (`entries.kind`).
- La couleur de fond est alors calculée à partir du texte : deux libellés différents obtiennent des teintes différentes, le **même** libellé garde toujours la même couleur, projet après projet.
- Un libellé vide est accepté en base (chaîne vide) : tant que le champ reste vide, la cellule n'a pas de couleur propre.
- Les libellés saisis prennent la couleur du type connu le plus proche s'ils commencent pareil : `doc` → bleu, `ana` → violet, `abs` → gris, `test` → turquoise, `impl` → vert. « Doc API » est donc bleu sans configuration.
- Pour revenir à un type prédéfini, rouvre le menu et choisis-le : le champ libre disparaît et le type redevient standard.

Le type personnalisé suit la ligne dans les exports Markdown et PDF.

### 19. La colonne État : [WIP] et [DONE]

Deux valeurs seulement, choisies dans le menu de la colonne **État** :

- **`[WIP]`** (work in progress) : la tâche est commencée mais pas finie. La ligne est légèrement teintée et une étiquette `[WIP]` apparaît sous le libellé de la tâche.
- **`[DONE]`** : la tâche est terminée.

Cette valeur est enregistrée dans `entries.status` (`wip` ou `done`, contrainte de base) et se retrouve dans tous les exports : le Markdown écrit « En cours » ou « Terminé » et ajoute `[WIP]` après le libellé, le PDF affiche `[WIP]` ou `[DONE]` dans sa propre colonne.

Une tâche neuve est en `[WIP]` : c'est volontaire, on n'oublie pas de la passer en `[DONE]`. L'état ne dépend pas du résultat : une tâche terminée peut avoir échoué (`Échec`), et une tâche en cours peut avoir un résultat partiel en `Succès`.

### 20. Le commentaire obligatoire au-delà de 45 minutes

Règle du journal : **toute tâche de 45 minutes ou plus doit être commentée**. L'app la vérifie en direct, sans bloquer la saisie.

- Dès qu'une durée atteint 45 min, la bordure du champ Commentaire passe en rouge et son texte d'aide devient « Commentaire requis (≥ 45 min) ».
- Un bandeau au-dessus du tableau compte les lignes concernées : « 2 tâche(s) de 45 min ou plus sans commentaire : un commentaire est requis. » Il disparaît dès que tout est rempli.
- Si la durée redescend sous 45 min, l'exigence disparaît : un commentaire déjà écrit n'est pas effacé.

Le commentaire est libre et multiligne (comme le champ Tâche, il grandit avec le texte). Dans l'export Markdown, il apparaît en note sous le tableau du jour : `- **Tâche** (1h30) : explication`. C'est cette ligne qui justifie le temps passé lors d'un contrôle.

Un commentaire vide est envoyé en base comme `null`, pas comme chaîne vide.

### 21. Saisir une durée

Le champ **Durée** accepte plusieurs écritures, converties en minutes :

| Saisie | Résultat | Remarque |
|---|---|---|
| `45` | 45 min | minutes seules |
| `45m` / `45 min` | 45 min | suffixe toléré |
| `1h` | 60 min | heures pleines |
| `1h30` | 90 min | heures et minutes |
| `1:30` | 90 min | deux-points au lieu du `h` |
| `1.5h` | 90 min | décimales, virgule acceptée (`1,5h`) |

Après validation, le champ réaffiche toujours la forme normalisée `X min`. Une saisie incompréhensible (`abc`, `1h3x`) est annulée et l'ancienne valeur revient : la durée n'est jamais corrompue.

La colonne affiche les **minutes brutes**, pas des heures : c'est le total du jour qui propose les deux lectures (`190 min (3h10)`). Une durée vide vaut `0 min`, et la base refuse toute valeur négative (`check (minutes >= 0)`).

### 22. La colonne Artefact (lien du commit)

Chaque tâche peut pointer vers sa preuve : l'URL d'un commit, d'une pull request ou d'une page publiée. Le champ s'intitule **Lien du commit** et accepte n'importe quelle adresse `http://` ou `https://`.

- Tant que l'adresse ne commence pas par `http`, aucune flèche n'apparaît : on peut coller un texte en cours de rédaction sans casser l'affichage.
- Une adresse valide affiche une flèche qui ouvre le lien dans un nouvel onglet (`rel="noopener"`).
- Un champ vidé enregistre `null` : la cellule redevient neutre.
- Le lien n'est jamais visité automatiquement : aucun appel réseau n'est fait vers GitHub ou ailleurs.

Dans les exports, l'artefact devient un lien cliquable : `[commit](https://…)` en Markdown, et un mot « commit » cliquable dans le PDF. C'est ce qui relie une ligne du journal au diff correspondant.

### 23. La colonne Résultat

Trois choix dans le menu **Résultat** :

- **`—`** : pas encore de résultat (valeur par défaut, `outcome = null`).
- **`Succès`** : la tâche a atteint son but. La cellule est colorée en vert.
- **`Échec`** : tentative non aboutie. La cellule est colorée en rouge.

Un échec documenté vaut mieux qu'une ligne effacée : il montre le travail réel et évite de refaire deux fois la même impasse. La base n'accepte que `success`, `failure` ou l'absence de valeur (contrainte `check`).

Le résultat est purement déclaratif : il n'entre dans aucun total et ne modifie pas l'état (`[WIP]` / `[DONE]`). C'est une information de lecture, reprise telle quelle dans les exports — « Succès » / « Échec » en Markdown, mêmes mots dans le PDF.

### 24. La case HS (heures supplémentaires)

La colonne **HS** est une simple case à cocher. Cochée, elle marque la tâche comme effectuée en dehors de l'horaire normal ; la durée de la ligne est alors aussi comptée comme heure supplémentaire.

- La coche est enregistrée dans `entries.overtime` (booléen, `false` par défaut).
- Les totaux affichent le complément : `dont 1h30 d'heures supplémentaires` sous le total du jour, `dont 1h30 HS` sous les totaux de semaine et de projet.
- L'export Markdown ajoute une colonne `HS` (`oui` ou vide) et précise `(dont 1h30 HS)` au total de semaine ; le PDF a la même colonne.
- Une tâche peut être en HS quel que soit son type : une permanence le samedi compte comme les autres.

Le total HS n'est pas un total séparé : il est toujours inclus dans le total général, puis rappelé à part. Décocher la case retire immédiatement la ligne du total HS.

### 25. Supprimer une tâche

La croix rouge de la dernière colonne supprime la ligne immédiatement, sans confirmation. C'est volontaire : une ligne se recrée en dix secondes, contrairement à un projet ou une semaine.

- La suppression et le rafraîchissement du tableau sont instantanés ; les totaux du jour, de la semaine et du projet sont recalculés.
- La ligne disparaît de la base (`delete` sur `entries`), pas seulement de l'écran : aucun retour possible depuis l'interface.
- La colonne d'action n'existe pas à l'impression ni dans le PDF : une feuille imprimée ne peut pas supprimer de données.

Si une ligne doit être conservée mais ne compte plus, mieux vaut mettre sa durée à `0 min` et un commentaire explicatif : l'historique reste lisible, le total reste juste.

### 26. Le tableau des événements

Sous le tableau des tâches, un second tableau, **Événements impactant le temps de travail**, note ce qui n'est pas une tâche : activités ETML planifiées, absences, imprévus. Sa raison d'être est de justifier les heures qui manquent dans la semaine.

Cinq colonnes :

| Colonne | Contenu |
|---|---|
| **Date** | Jour de l'événement, au format `jj/mm/aaaa` |
| **Type** | Activité ETML, Absence, Imprévu, Autre |
| **Description** | Texte libre qui grandit avec le contenu |
| **Temps perdu** | Minutes non travaillées, mêmes formats que la durée (`1h30`) |
| ***(action)*** | Croix de suppression |

Le bouton **+ Ajouter un événement** crée une ligne datée comme une tâche (aujourd'hui dans la semaine en cours). Un événement ne compte **jamais** dans les totaux de travail : il explique le temps perdu, il ne l'ajoute pas.

### 27. Les types d'événement

Quatre valeurs, définies par le schéma (`check (kind in (…))`) :

| Valeur en base | Libellé affiché | Quand l'utiliser |
|---|---|---|
| `etml` | **Activité ETML** | Cours, permanence, réunion planifiée à l'école |
| `absence` | **Absence** | Maladie, congé, rendez-vous : journée ou bloc non travaillé |
| `imprevu` | **Imprévu** | Panne, urgence, intervention non prévue — la valeur par défaut |
| `autre` | **Autre** | Tout ce qui ne rentre pas ailleurs |

Une nouvelle ligne de événement arrive en `imprévu` avec `0 min` de temps perdu : c'est le cas le plus fréquent, à toi de choisir un autre type si besoin.

Le type est écrit tel quel dans l'export Markdown (`**Événements :**` puis `- Absence : description (−1h30)`) et dans le PDF. Il n'y a pas de type personnalisé pour les événements : la liste est fermée par la contrainte de base.

### 28. Le temps perdu sur un événement

La colonne **Temps perdu** mesure ce que l'événement a coûté en temps travaillable. Elle est stockée dans `events.minutes_lost` (entier ≥ 0) et se saisit exactement comme une durée de tâche : `45`, `1h30`, `0:30`, `1.5h`.

- Une absence d'une journée complète se note en minutes réelles de travail prévues (par exemple `480` pour 8 h) ou en durée symbolique, selon la convention que tu veux tenir — l'important est de rester cohérent toute l'année.
- Laisser `0 min` est valable : l'événement documente alors un fait sans impact chiffré.
- Le temps perdu n'est **pas** déduit des totaux : il est affiché à côté de la description (`−1h30` en Markdown). À toi de comparer avec la semaine type.
- Une saisie invalide est annulée, comme pour les durées de tâche.

Les événements sont triés par date puis par ordre de création, indépendamment des tâches : les deux tableaux ne se mélangent jamais.

### 29. Les totaux par jour

Après la dernière tâche de chaque journée, une ligne de total grisée apparaît automatiquement : `Total Lundi 09.11.2026` à droite, la somme du jour au centre.

- Le total additionne uniquement les durées des tâches de ce jour, pas les événements.
- Si des tâches du jour sont en HS, la cellule de droite précise `dont 1h30 d'heures supplémentaires`.
- La ligne n'est pas éditable et n'existe pas en base : elle est recalculée à l'affichage. Supprimer la dernière tâche d'un jour fait donc disparaître sa ligne de total.
- Le format est double quand c'est utile : `190 min (3h10)`, pour ne pas obliger à convertir mentalement.

Changer la date d'une tâche déplace la ligne et recalcule les deux totaux concernés (l'ancien jour et le nouveau), sans autre action.

### 30. Les totaux de semaine et de projet

Sous le tableau, deux lignes de pied de page :

- **Total semaine** — la somme des tâches de la semaine ouverte, avec `dont X HS` si des heures supplémentaires sont cochées. Le même chiffre apparaît à droite du dossier dans la barre latérale, ce qui permet de comparer les semaines sans les ouvrir.
- **Total projet** — la somme de toutes les semaines du projet courant. Il est aussi affiché dans le bloc du bas de la barre latérale (`Total « nom du projet »`) et repris en tête du PDF.

Les trois niveaux (jour, semaine, projet) sont calculés à partir de la même fonction : ils sont donc toujours cohérents entre eux. Les événements n'y entrent pas, et une tâche en `[WIP]` compte comme une tâche `[DONE]` : ce qui est totalisé, c'est le temps passé, pas l'avancement.

Un projet sans aucune tâche affiche `0 min` partout, sans erreur.

### 31. Exporter en Markdown

Le bouton **Exporter (Markdown)**, dans le bloc du bas de la barre latérale, télécharge tout le projet courant dans un fichier `jdt-<projet>-<date>.md` (par exemple `jdt-jdt-2026-2026-11-30.md`).

Structure du fichier :

```markdown
# Journal de travail – Mon projet

## Semaine 1 · Stage

### Lundi 09.11.2026

| Tâche | Type | Statut | Durée | Artefact | Résultat | HS |
|---|---|---|---|---|---|---|
| Corriger les totaux [WIP] | Implémentation | En cours | 1h30 | [commit](…) | Succès | oui |

- **Corriger les totaux** (1h30) : explication du commentaire

**Événements :**
- Activité ETML : cours du matin (−2h)

**Total du jour : 1h30** dont 1h30 d'heures supplémentaires

**Total de la semaine : 1h30** (dont 1h30 HS)

---

## Total du projet : 1h30
```

Points à connaître : les semaines sont triées chronologiquement, les jours sans entrée sont omis, les tubes `|` d'un libellé sont échappés (`\|`) et les retours à la ligne remplacés par des espaces pour ne pas casser les tableaux.

### 32. Télécharger un PDF

Deux boutons, générés par l'app (pas par l'imprimante du navigateur) :

- **Télécharger PDF (semaine)** — seulement la semaine ouverte. Fichier `jdt-<projet>-semaine-<date>.pdf`. Le bouton est désactivé si aucune semaine n'est sélectionnée.
- **Télécharger PDF (tout le projet)** — toutes les semaines, dans l'ordre chronologique. Fichier `jdt-<projet>-<date>.pdf`.

Le document est en **A4 paysage**, avec une marge de 14 mm. Chaque semaine a son en-tête, son tableau de tâches et, s'il y en a, son tableau d'événements ; les sauts de page se font proprement entre les semaines (une semaine ne commence jamais en bas de page).

Les deux boutons produisent un vrai fichier PDF, indépendant du navigateur : même résultat sur Chrome, Firefox ou Safari, contrairement à « Imprimer → Enregistrer en PDF » qui applique les réglages de la machine.

### 33. Ce que contient le PDF

En-tête : `Journal de travail – <projet>` puis le **total du projet** et, s'il y en a, les heures supplémentaires, en gris.

Pour chaque semaine :

- le titre (`Semaine 3 · Sprint 4`) et un filet horizontal ;
- le tableau **Date / Tâche / Type / État / Commentaire / Durée / Artefact / Résultat / HS**, avec les types colorés comme à l'écran (fond clair, texte foncé) ;
- la ligne `Total <jour>` après chaque journée, en gras sur fond gris, et `Total semaine` en bleu accent ;
- s'il y a des événements, un second tableau **Date / Type / Description / Temps perdu** ;
- `Aucune tâche.` centré sur toute la largeur quand la semaine est vide.

En bas de chaque page : `Journal de travail – <projet> - généré le 30.11.2026` à gauche et `1 / 7` à droite. Le lien d'un artefact est cliquable dans le PDF.

### 34. Imprimer la page du navigateur

En plus des PDF générés par l'app, la page elle-même s'imprime proprement avec **Ctrl+P** (Cmd+P sur macOS). Il n'y a pas de bouton dédié : c'est l'impression habituelle du navigateur.

La feuille de style prévoit trois choses pour l'impression :

- tout ce qui est marqué `no-print` disparaît : barre latérale entière, boutons d'ajout, boutons Renommer / Supprimer, croix de suppression et sélecteur de calendrier ;
- la largeur minimale du tableau (`min-width: 1300px`, utile pour ne pas écraser les colonnes à l'écran) est neutralisée, sinon le tableau serait rogné à droite ;
- les champs gardent leurs valeurs : un `textarea` imprimé montre son texte, pas un cadre vide.

Conseil : choisis **Paysage** et une échelle de 80 à 90 % dans la boîte de dialogue, sinon les dix colonnes sont tassées. Pour un document à envoyer, préfère les boutons PDF : ils sont plus réguliers que l'impression du navigateur.

### 35. Commit JDT sur GitHub : le principe

Le commit JDT envoie le journal complet du projet courant dans le dépôt GitHub configuré, sous forme d'un fichier Markdown généré :

```
doc/jdt-<projet>.md          (ex. doc/jdt-jdt-2026.md)
```

Le chemin est stable : chaque commit **remplace** le même fichier au lieu d'en créer un nouveau, ce qui garde un historique lisible dans Git (un commit par mise à jour du journal, pas cinquante fichiers datés).

Le message de commit est fixe, sans saisie :

```
docs(doc): Rédaction du JDT (fichier généré à partir de https://vibe-jdt.vercel.app/)
```

Techniquement, l'app appelle l'API REST GitHub **Contents** : elle lit le `sha` du fichier existant, puis l'envoie en `PUT` avec le contenu encodé en base64 (UTF-8, donc les accents sont conservés). Il n'y a ni `git clone`, ni serveur intermédiaire : tout part du navigateur, avec ton jeton.

### 36. Configurer le dépôt et la branche

Ouvre **Dépôt GitHub** en bas de la barre latérale. Le panneau contient trois champs et un bouton **Enregistrer**.

**Dépôt** accepte trois écritures, toutes ramenées au format `propriétaire/dépôt` :

- `SachaBorodkin/vibe-jdt`
- `https://github.com/SachaBorodkin/vibe-jdt`
- `https://github.com/SachaBorodkin/vibe-jdt.git`

**Branche** vaut `main` par défaut. Si tu laisses le champ vide, `main` est utilisé. Une faute de frappe dans le nom de branche donne une erreur 404 au moment du commit, pas à l'enregistrement — vérifie l'orthographe exacte (sensible à la casse).

Le dépôt et la branche sont enregistrés **par projet** (`projects.github_repo`, `projects.github_branch`) : deux projets peuvent viser deux dépôts différents. Un dépôt vide fonctionne : le premier commit crée le fichier.

### 37. Créer et coller le jeton GitHub

Le jeton se crée une fois, sur GitHub, puis se colle dans le champ **Jeton GitHub** du panneau (bouton **Enregistrer**).

Procédure conseillée, en **jeton fine-grained** :

1. [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) → *Generate new token*.
2. **Resource owner** : ton compte, ou l'organisation propriétaire du dépôt.
3. **Repository access** → *Only select repositories* → le dépôt visé uniquement.
4. **Permissions → Repository permissions → Contents : Read and write**. Tout le reste en « No access » (*Metadata* passe seul en lecture).
5. **Expiration** : 90 jours par exemple, à renouveler dans le panneau une fois expiré.
6. *Generate token*, copie le `github_pat_…` (affiché une seule fois) et colle-le.

Un jeton classique fonctionne aussi : [github.com/settings/tokens/new](https://github.com/settings/tokens/new) avec le seul scope `repo` (`ghp_…`). Les scopes `admin`, `delete_repo` ou `workflow` sont inutiles ici.

**Dépôt privé** : un jeton fine-grained créé avec l'accès *Public repositories* ne voit pas les dépôts privés et le commit échoue en 404. Il faut *Only select repositories* → le dépôt privé (ou *All repositories*), avec **Contents : Read and write**. Un jeton classique doit avoir le scope `repo` (le scope `public_repo` ne suffit pas). Le commit vérifie d'abord l'accès au dépôt et affiche un message dédié si le jeton ne le voit pas.

Le jeton n'a pas besoin d'être ressaisi pour chaque projet : il est enregistré une seule fois par compte (voir le chapitre suivant).

### 38. Le jeton n'est saisi qu'une seule fois

Le jeton est un réglage **de compte**, pas de projet. Deux mécanismes le conservent :

1. **En base** — table `github_tokens`, une seule ligne par utilisateur (`user_id` en clé primaire). L'enregistrement fait un `upsert` : un nouveau jeton remplace l'ancien, il n'y a jamais de doublons. Le champ du panneau est pré-rempli au chargement, pour tous les projets.
2. **Dans le navigateur** — `localStorage`, clé `jdt:githubToken`. Cette copie sert de secours quand la migration `migration_github.sql` n'a pas encore été exécutée : le commit fonctionne quand même, mais seulement sur ce navigateur.

Conséquences pratiques :

- Créer un deuxième projet ne demande pas de recoller le jeton.
- Changer de navigateur redemande le jeton une fois, sauf si la table existe (il est alors relu depuis Supabase).
- Vider les données du site efface la copie locale ; le jeton revient à la prochaine connexion s'il est en base.
- Un token expiré doit être remplacé dans le panneau : c'est le même champ, il suffit de le sélectionner, coller le nouveau et cliquer **Enregistrer**.

### 39. Committer en un clic

Dès qu'un dépôt valide et un jeton sont enregistrés, le bouton **Commit JDT dans le repo sous doc/** apparaît directement dans la barre latérale, sous les PDF. Il n'est pas nécessaire d'ouvrir le panneau.

Déroulement :

1. Le bouton passe en **Commit en cours…** (désactivé pour éviter un double envoi).
2. Le journal complet du projet est généré et envoyé à GitHub.
3. En cas de succès : « Journal commité dans doc/jdt-<projet>.md. » suivi du lien **voir le commit ↗**, qui ouvre le commit sur GitHub dans un nouvel onglet.
4. En cas d'échec : un message rouge explicite remplace le succès (voir le chapitre suivant).

Les messages sont remis à zéro quand tu changes de projet, pour ne pas confondre le résultat d'un projet avec celui d'un autre. Le même bouton existe aussi dans le panneau **Dépôt GitHub**, avec le même comportement.

Le commit contient **tout** le projet (toutes ses semaines), pas seulement la semaine ouverte.

### 40. Résoudre les erreurs de commit

Les messages sont écrits pour être lus tels quels. Les cas courants :

| Message | Cause | Solution |
|---|---|---|
| « Dépôt invalide : format « propriétaire/dépôt » attendu » | champ vide, espace en trop, URL d'un autre domaine | écrire `proprietaire/depot` |
| « Renseigne un jeton GitHub… » | jeton vide | coller le jeton puis **Enregistrer** |
| « Jeton GitHub invalide ou expiré (401) » | jeton révoqué, mal copié ou expiré | régénérer un jeton et le remplacer |
| « Accès refusé (403) : le jeton n'a pas le droit « Contents : Read and write » » | permission manquante, dépôt non sélectionné, ou limite d'API atteinte | corriger les permissions du jeton, ou attendre une heure |
| « Dépôt introuvable ou inaccessible avec ce jeton… (404) » | dépôt privé non sélectionné dans le jeton, ou nom erroné | jeton fine-grained : *Only select repositories* → ce dépôt, **Contents : Read and write** ; jeton classique : scope `repo`. Vérifier aussi l'orthographe et la casse du dépôt |
| « Dépôt ou branche introuvable (404) » | nom de dépôt/branche erroné, ou jeton sans accès à ce dépôt privé | vérifier l'orthographe exacte, y compris la casse, et l'accès du jeton |
| « GitHub a refusé l'écriture (409/422) : … » | le fichier a changé entre la lecture et l'écriture | relancer le commit |
| erreur réseau / `Failed to fetch` | coupure, bloqueur de publicité ou proxy | désactiver le bloqueur pour `api.github.com` et réessayer |

Un 404 à la **lecture** du fichier est normal : il signifie que `doc/jdt-<projet>.md` n'existe pas encore, et le premier commit le crée.

### 41. Sécurité du jeton GitHub

Le jeton est stocké **en clair**, à deux endroits : la table `github_tokens` (protégée par Row Level Security, donc lisible seulement par ton compte) et le `localStorage` du navigateur (lisible par n'importe quel script exécuté sur la page).

Ce que cela implique, et comment limiter les dégâts :

- utilise un **jeton fine-grained limité à un seul dépôt** avec la seule permission *Contents : Read and write* : même volé, il ne peut toucher que ce dépôt et ne peut pas lire ton profil ni tes autres projets ;
- mets une **date d'expiration** (90 jours) et renouvelle-la ;
- en cas de doute, **révoque** le jeton sur GitHub (Settings → Developer settings → Tokens) : la révocation est immédiate, le commit suivant renverra 401 ;
- ne partage pas ta session ni ton navigateur avec le mode développeur ouvert ;
- n'utilise jamais un jeton `admin` ou `delete_repo` : l'app n'en a pas besoin.

Pour remplacer un jeton : même champ, coller le nouveau, **Enregistrer** (upsert dans `github_tokens`, écrasement dans `localStorage`).

### 42. Le schéma de la base

Cinq tables, toutes dans le schéma `public`, toutes protégées par Row Level Security sur `user_id` :

**`projects`** — un projet par ligne : `name`, `github_repo`, `github_branch` (`main` par défaut), `created_at`.

**`weeks`** — `project_id` (cascade), `start_date` (le lundi), `label` (titre optionnel).

**`entries`** — les tâches : `week_id` (cascade), `date`, `task`, `kind` (défaut `Implémentation`), `status` (`done`/`wip`), `minutes` (≥ 0), `commit_url`, `comment`, `outcome` (`success`/`failure`/null), `overtime` (booléen, défaut `false`).

**`events`** — `week_id` (cascade), `date`, `kind` (`etml`/`absence`/`imprevu`/`autre`), `description`, `minutes_lost` (≥ 0).

**`github_tokens`** — `user_id` en clé primaire (une ligne par compte), `token`, `updated_at`.

Trois index accélèrent les lectures par parent (`weeks_project_idx`, `entries_week_idx`, `events_week_idx`). Les suppressions en cascade font qu'un projet supprimé ne laisse aucune ligne orpheline, et la politique RLS `for all using (auth.uid() = user_id) with check (…)` interdit de lire ou d'écrire les données d'un autre compte.

### 43. Exécuter les migrations dans le bon ordre

Tout se passe dans Supabase → **SQL Editor** → coller le fichier → *Run*.

| Situation | Fichier à exécuter |
|---|---|
| Installation neuve | `supabase/schema.sql` (tout d'un coup) |
| Base créée avant les projets | `supabase/migration_projects.sql` |
| Base sans la « Type » des tâches | `supabase/migration_entry_kind.sql` |
| Base sans le support GitHub | `supabase/migration_github.sql` |

Ordre conseillé sur une base ancienne : `migration_projects.sql`, puis `migration_entry_kind.sql`, puis `migration_github.sql`. Chaque migration est écrite pour être **rejouable** (`if not exists`, `add column if not exists`) : la relancer ne casse rien.

Après une migration, **recharge la page** : l'app garde en mémoire la liste des colonnes au chargement. Si une migration manque, l'app le dit explicitement dans le message d'erreur et nomme le fichier à exécuter.

Les semaines qui n'auraient pas de projet (bases très anciennes) sont rattachées automatiquement à un projet « Mon projet » au premier chargement.

### 44. Déployer sur Vercel

Le build est un projet Vite classique : `npm run build` produit `dist/`, servi tel quel.

1. Importe le dépôt dans Vercel ; si l'app n'est pas à la racine, renseigne le *Root Directory*.
2. **Framework Preset** : Vite (détecté automatiquement). *Build Command* `npm run build`, *Output Directory* `dist`.
3. **Project Settings → Environment Variables** : ajoute `JDT_SUPABASE_URL` et `JDT_SUPABASE_ANON_KEY` pour *Production* (et *Preview* si tu veux tester les branches), puis **redéploie** : un changement de variable n'est pas pris en compte par un déploiement déjà en ligne.
4. Dans Supabase → *Authentication → URL Configuration*, ajoute l'URL de production (et l'URL de preview) : sans cela, la confirmation d'e-mail renvoie vers `localhost`.

Le préfixe `JDT_` est imposé par `envPrefix` dans `vite.config.js` : une variable nommée `VITE_SUPABASE_URL` ne serait pas lue. N'expose jamais la clé `service_role` : seule la clé `anon` doit être dans le navigateur.

### 45. Dépannage et questions fréquentes

**« Configuration requise » au lieu de l'écran de connexion.** Le `.env` est absent, mal nommé ou le serveur n'a pas été redémarré. Vérifie `JDT_SUPABASE_URL` et `JDT_SUPABASE_ANON_KEY`, puis relance `npm run dev`.

**La page reste sur « Chargement… ».** La session Supabase est en cours de lecture, ou l'URL Supabase est injoignable. Regarde la console du navigateur : une erreur réseau indique un projet Supabase en pause (les projets gratuits se mettent en pause après inactivité).

**Mes données ne sont pas enregistrées.** Chaque champ s'enregistre quand il perd le focus : clique ailleurs (ou Tab) avant de fermer l'onglet. Le message d'erreur rouge en haut du tableau indique la cause exacte.

**« relation … does not exist » / « column … does not exist ».** Migration non exécutée : le message nomme le fichier `supabase/migration_….sql` à passer dans le SQL Editor, puis recharge la page.

**Je vois les données d'un autre projet.** Le sélecteur **Projet** de la barre latérale commande tout l'écran ; vérifie le nom affiché dans le menu et dans le titre de la page.

**Les numéros de semaine ont changé.** La numérotation suit la chronologie : ajouter ou supprimer une semaine renumérote les suivantes.

**Le bouton de commit n'apparaît pas.** Il faut un dépôt valide **et** un jeton enregistrés pour le projet courant ; ouvre **Dépôt GitHub** pour compléter.

**Où sont mes données ?** Dans ton projet Supabase (tables `projects`, `weeks`, `entries`, `events`, `github_tokens`). L'export Markdown et le PDF sont les deux sauvegardes locales ; les commits GitHub conservent l'historique du journal.

**Puis-je utiliser l'app sur plusieurs appareils ?** Oui : la même adresse et le même compte donnent les mêmes données, car tout est en base. Le dernier projet ouvert, lui, est mémorisé par navigateur.

**Est-ce que ça marche sur mobile ?** L'affichage est utilisable, mais le tableau de dix colonnes est prévu pour un écran large : le défilement horizontal est nécessaire en dessous de 1300 px.
