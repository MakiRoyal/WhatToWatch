# 🎬 WhatToWatch

> Finis les disputes pour choisir un film. Swipe, matche, regarde.

Application mobile React Native (Expo) de recommandation de films/séries en groupe, style Tinder-like.

---

## 📋 Fonctionnalités

- **Swipe Tinder-like** : chaque membre swipe sur son téléphone
- **Détection de match en temps réel** via Firebase
- **Mode "Je ne veux pas savoir"** : effet surprise
- **Mode Négociation** : algorithme de compromis si aucun match
- **Mode Date Night** : optimisé pour les couples
- **Chat de groupe** avant la session
- **Historique & badges** avec statistiques
- **Where to Watch** via TMDB

---

## 🚀 Installation

### Prérequis
- Node.js ≥ 18
- Expo CLI : `npm install -g expo-cli`
- Compte [TMDB](https://www.themoviedb.org/) (gratuit)
- Compte [Firebase](https://console.firebase.google.com/) (gratuit)

### 1. Cloner et installer

```bash
cd WTW
npm install
```

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env
```

Éditer `.env` et remplir les valeurs.

### 3. Configurer TMDB

1. Créer un compte sur [themoviedb.org](https://www.themoviedb.org/)
2. Aller dans **Settings > API**
3. Demander une clé API (instantané, gratuit)
4. Copier la clé dans `.env` : `EXPO_PUBLIC_TMDB_API_KEY=votre_clé`

### 4. Configurer Firebase

1. Créer un projet sur [console.firebase.google.com](https://console.firebase.google.com/)
2. Activer les services suivants :
   - **Authentication** → activer le provider **Anonymous**
   - **Firestore Database** → créer en mode production
   - **Realtime Database** → créer une base (région europe-west1)
3. Dans **Project Settings > General**, copier la config Web App
4. Remplir les variables `EXPO_PUBLIC_FIREBASE_*` dans `.env`

#### Déployer les règles Firestore

```bash
# Installer Firebase CLI
npm install -g firebase-tools

# Se connecter
firebase login

# Initialiser (sélectionner Firestore + Realtime Database)
firebase init

# Déployer les règles
firebase deploy --only firestore:rules
firebase deploy --only database
```

#### Règle Realtime Database

Aller dans **Realtime Database > Rules** et coller le contenu de `database.rules.json`.

### 5. Lancer l'application

```bash
# Démarrer Expo
npx expo start

# iOS
npx expo start --ios

# Android
npx expo start --android
```

Scanner le QR code avec **Expo Go** (iOS/Android).

---

## 🏗️ Architecture

```
src/
├── config/
│   └── firebase.ts          # Init Firebase
├── services/
│   ├── tmdbApi.ts           # Tous les appels TMDB + cache AsyncStorage
│   └── firebaseService.ts   # Firestore + Realtime DB
├── store/
│   ├── useAuthStore.ts      # Auth anonyme Zustand
│   ├── useGroupStore.ts     # Gestion groupe/session
│   ├── useSwipeStore.ts     # Swipes + détection match
│   └── useHistoryStore.ts   # Historique + stats
├── screens/
│   ├── WelcomeScreen.tsx
│   ├── CreateGroupScreen.tsx
│   ├── JoinGroupScreen.tsx
│   ├── WaitingScreen.tsx    # Salle d'attente + chat
│   ├── SwipeScreen.tsx      # ⭐ Cœur de l'app
│   ├── MatchDetectedScreen.tsx
│   ├── NegotiationScreen.tsx
│   ├── ResultScreen.tsx
│   ├── HistoryScreen.tsx
│   ├── DateNightScreen.tsx
│   ├── ProfileScreen.tsx
│   └── MovieDetailScreen.tsx
├── components/
│   ├── SwipeCard.tsx        # Carte Tinder avec gestures
│   ├── MemberAvatar.tsx
│   ├── MatchAnimation.tsx   # Confettis + animation
│   └── LoadingSkeleton.tsx
├── navigation/
│   └── AppNavigator.tsx
├── types/
│   └── index.ts             # Types TypeScript complets
└── theme/
    └── index.ts             # Thème sombre style Netflix
```

---

## 🗄️ Structure Firebase

### Firestore

```
groups/{groupId}
  ├── code: "123456"
  ├── name: "Soirée pizza"
  ├── adminId: "uid..."
  ├── contentType: "movie" | "tv" | "both"
  ├── platforms: ["netflix", "disney"]
  ├── members: [{ id, pseudo, avatarColor }]
  ├── status: "waiting" | "swiping" | "negotiating" | "finished"
  ├── hideMatchMode: false
  ├── createdAt: timestamp
  └── matches/{matchId}
        ├── movieId: 123
        ├── movie: { ...Movie }
        ├── timestamp: ...
        └── likedBy: ["uid1", "uid2"]

users/{userId}
  ├── history/{groupId_movieId}
  │     ├── groupId
  │     ├── movie
  │     └── watchedAt
  └── stats/global
        ├── totalSwipes
        ├── totalMatches
        ├── totalSessions
        └── genrePreferences: { genreId: count }
```

### Realtime Database

```
sessions/{groupId}
  ├── status: "waiting" | "swiping" | ...
  ├── movies: [{ ...Movie }]  // 20 films de la session
  ├── swipes/
  │     └── {userId}
  │           ├── likes: [movieId, ...]
  │           ├── dislikes: [movieId, ...]
  │           ├── swipeCount: 0-20
  │           └── finished: false
  ├── latestMatch: { ...Match }
  └── chat/
        └── {messageId}
              ├── userId
              ├── pseudo
              ├── text
              └── timestamp
```

---

## 🎮 Flux d'utilisation

```
1. Alice ouvre l'app → Créer un groupe
   ↓
2. Groupe "Soirée pizza" créé → Code: 847291
   ↓
3. Bob + Charlie rejoignent avec le code
   ↓
4. Alice lance la session (admin)
   ↓
5. Les 3 swipent indépendamment sur 20 films
   ↓
6a. Tous ont liké Inception → MATCH ! 🎉
   → Voir où regarder
6b. Aucun match → Mode Négociation
   → Vote pour le meilleur compromis
   ↓
7. Résultat + liens streaming
```

---

## 🔧 Variables d'environnement

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_TMDB_API_KEY` | Clé API The Movie Database |
| `EXPO_PUBLIC_TMDB_BASE_URL` | URL base TMDB (défaut: https://api.themoviedb.org/3) |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Clé API Firebase |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Domaine auth Firebase |
| `EXPO_PUBLIC_FIREBASE_DATABASE_URL` | URL Realtime Database |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | ID du projet Firebase |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Bucket storage |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Sender ID FCM |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | App ID Firebase |

---

## 🧪 Tests manuels

### Test 1 : Match immédiat
1. Créer groupe avec 2 membres
2. Les deux swipent à droite sur le même film
3. → Animation de match + confettis

### Test 2 : Mode surprise
1. Activer "Je ne veux pas savoir" à la création
2. Swiper 20 films
3. → Film révélé seulement à la fin

### Test 3 : Mode négociation
1. Les membres swipent des films différents (pas de consensus)
2. Après 20 swipes → écran Négociation
3. → 3 compromis proposés avec % compatibilité
4. → Vote et résultat final

### Test 4 : Chat de groupe
1. Plusieurs membres dans la salle d'attente
2. Envoyer des messages
3. → Messages synchronisés en temps réel

---

## 📦 Dépendances principales

| Package | Usage |
|---------|-------|
| `expo` ~51 | Framework mobile |
| `firebase` ^10 | Auth, Firestore, RTDB |
| `react-native-reanimated` | Animations 60fps |
| `react-native-gesture-handler` | Swipe gestures |
| `zustand` | État global |
| `expo-image` | Images avec cache |
| `react-native-paper` | UI components |
| `expo-haptics` | Retour haptique |
| `react-native-confetti-cannon` | Animation confettis |

---

## ⚡ Optimisations performances

- **Cache TMDB** : `AsyncStorage` avec TTL 1h
- **Prefetch images** : `expo-image` avec `cachePolicy="memory-disk"`
- **Animations** : `useSharedValue` + `useAnimatedStyle` (thread UI séparé)
- **Realtime DB** : swipes sur RTDB (latence < 100ms vs Firestore)
- **Pagination** : films chargés par page de 10, 20 max par session

---

## 🚢 Déploiement (EAS Build)

```bash
# Installer EAS CLI
npm install -g eas-cli

# Login
eas login

# Build iOS
eas build --platform ios

# Build Android
eas build --platform android

# Submit sur les stores
eas submit
```

---

Made with ❤️ — Powered by React Native + Firebase + TMDB
