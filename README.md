# Emina

Site de gestion de collection d'anime inspiré de [Myutaku](https://www.myutaku.com/), avec une direction artistique jaune et bleu, connexion Google, et système de recommandations entre abonnés mutuels.

## Fonctionnalités

- **Connexion Google** via NextAuth
- **Collection d'anime** par catégories (En cours, Terminé, À voir, etc.)
- **Système de follow** entre utilisateurs
- **Recommandations** : les abonnés mutuels peuvent ajouter des animés dans la catégorie "Recommandation" de l'autre
- **Affichage des recommandations** : image de l'animé, titre, et nom du recommandeur
- **Menu déroulant** sur chaque page animé pour ajouter à sa liste ou recommander à un ami (avec recherche)
- **Recherche d'animés** via l'API TMDB (titres et synopsis en français)

## Prérequis

- [Node.js](https://nodejs.org/) 18+
- Un projet Google OAuth ([Google Cloud Console](https://console.cloud.google.com/apis/credentials))
- Une clé API TMDB ([The Movie Database](https://www.themoviedb.org/settings/api))

## Installation

```bash
npm install
cp .env.example .env
```

Configurez `.env` :

```env
NEXTAUTH_SECRET=un_secret_aleatoire
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=votre_client_id
GOOGLE_CLIENT_SECRET=votre_client_secret
DATABASE_URL="file:./dev.db"
TMDB_API_KEY=votre_cle_api_tmdb
```

### Configuration Google OAuth

1. Créez un projet sur [Google Cloud Console](https://console.cloud.google.com/)
2. Activez l'API Google+ / People
3. Créez des identifiants OAuth 2.0 (type "Application Web")
4. URI de redirection autorisée : `http://localhost:3000/api/auth/callback/google`

```bash
npx prisma db push
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

## Structure

- `/` — Page de connexion
- `/home` — Accueil avec animés de la saison
- `/search` — Recherche d'animés
- `/anime/[id]` — Détail d'un animé + menu d'ajout
- `/profile/[id]` — Profil et listes d'un utilisateur

## Thème

Direction artistique jaune (`#FBBF24`) et bleu (`#0C1E4A` / `#38BDF8`), distincte du style Myutaku.
