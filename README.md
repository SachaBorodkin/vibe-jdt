# Rapport de projet

Application web de rédaction du rapport de projet ETML. Le document **est un fichier Markdown** :
il est édité dans un éditeur avec aperçu en direct, contrôlé par rapport au plan type officiel,
versionné et exportable (`.md`, impression / PDF), puis commité dans un dépôt GitHub.

Stack : Vue 3 (`<script setup>`) + Vite + Supabase (auth, base de données avec RLS). Aucun backend.

## Fonctionnalités

- **Markdown comme format principal** : titres, listes (imbriquées), tableaux, citations, blocs de
  code, liens, images, gras / italique / barré, cases à cocher. Rendu maison, sans dépendance,
  entièrement échappé.
- **Plan type ETML** : création d'un rapport avec le squelette complet (1 Spécifications → 8 Annexes,
  y compris 1.5.1 à 1.5.7) et les rappels de contenu de chaque section.
- **Aperçu en direct** (côte à côte ou plein écran), page de garde générée depuis les métadonnées
  (titre, auteur, classe, lieu, durée, période, chef de projet, mandant, image), sommaire cliquable.
- **Plan du document** : construit à partir des titres Markdown (`#`, `##`, `###`) du rapport, avec
  nombre de mots par section (sous-sections comprises), progression et temps de lecture. Le plan type
  ETML reste disponible comme squelette de départ, mais la vérification suit le document.
- **Enregistrement automatique** dans Supabase, avec état visible (`Enregistré à 14:32`).
- **Versions** : instantanés manuels du Markdown, restauration et suppression.
- **Import / export** : téléchargement du `.md` (page de garde en en-tête `---`), import d'un `.md`
  existant, copie du Markdown, impression ou PDF via la boîte de dialogue du navigateur.
- **Commit GitHub** : le rapport est écrit dans `doc/<titre>.md` du dépôt configuré.

## Installation

```bash
npm ci
cp .env.example .env      # puis renseigne les deux variables
npm run dev
```

Variables d'environnement (fichier `.env`, ou réglages du projet sur Vercel) :

```
VITE_SUPABASE_URL=https://<projet>.supabase.co
VITE_SUPABASE_ANON_KEY=<clé anon publique>
```

Puis, dans **Supabase → SQL Editor**, exécute [`supabase/schema.sql`](supabase/schema.sql).
Les tables `rapports` et `rapport_versions` peuvent cohabiter avec celles du journal de travail :
les comptes utilisateurs sont les mêmes.

> L'URL configurée identifie le projet Supabase : l'application l'utilise telle quelle et ne la
> remplace jamais. Si la clé anon vient d'un autre projet que l'URL, elle le signale dans
> l'interface : recopie l'URL et la clé anon de la même page **Settings → API**.

## Format du fichier Markdown

L'export et le commit produisent un fichier dont l'en-tête contient la page de garde :

```markdown
---
title: Application de gestion de stock
author: Prénom Nom
classe: Informaticien·ne CFC
lieu: Lausanne
duree: 8 semaines
chef_projet: Prénom Nom
mandant: Entreprise SA, Rue …
start_date: 2026-01-12
end_date: 2026-03-06
---

# 1 Spécifications

## 1.1 Titre

…
```

L'import relit cet en-tête (les clés françaises `titre`, `auteur`, `debut`, `fin` sont aussi
acceptées) ; sans en-tête, tout le fichier devient le contenu du rapport.

## Commit dans le dépôt

Onglet **Dépôt** : renseigne `propriétaire/dépôt`, la branche et un jeton GitHub, puis
« Committer le rapport ». Le fichier `doc/<titre>.md` est créé ou mis à jour.

Le jeton doit pouvoir écrire dans le dépôt :

- **fine-grained** : Repository access → *Only select repositories* → le dépôt, puis
  *Contents : Read and write* ;
- **classique** : scope `repo`.

Le jeton reste dans le stockage local du navigateur, il n'est jamais enregistré dans Supabase.

## Structure

```
src/
  App.vue                     éditeur, aperçu, plan, actions
  components/
    AuthForm.vue              connexion / inscription Supabase
    DateField.vue             saisie de date jj/mm/aaaa
    GitHubPanel.vue           commit du rapport
    Icon.vue                  icônes SVG
    MarkdownView.vue          page de garde + document rendu + sommaire
    MetaForm.vue              champs de la page de garde
    Modal.vue, ToastHost.vue  UI
    PlanPanel.vue             contrôle du plan type
    VersionsPanel.vue         historique
  composables/
    useRapports.js            état partagé + requêtes Supabase
    useToast.js
  lib/
    document.js               sérialisation / lecture du fichier .md
    format.js                 dates, slug, nombres
    github.js                 API Contents de GitHub
    markdown.js               rendu Markdown
    plan.js                   plan type ETML + analyse de rédaction
    rapportCommit.js          chemin et commit du rapport
supabase/schema.sql
```

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | build de production dans `dist/` |
| `npm run preview` | sert le build |
