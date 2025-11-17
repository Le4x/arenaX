# Arena Live - Documentation Technique

## Architecture Globale

### Vue d'ensemble

Arena Live est une application distribuée temps réel composée de :

1. **Backend API** (Node.js + Express)
2. **Serveur WebSocket** (Socket.io)
3. **Applications Frontend** (React + TypeScript)
4. **Application Desktop** (Tauri)
5. **Base de données** (PostgreSQL + SQLite)

### Stack Technologique Détaillée

#### Backend
- **Runtime** : Node.js 20+
- **Framework** : Express 4
- **WebSocket** : Socket.io 4
- **Database ORM** : Requêtes SQL natives (pg, better-sqlite3)
- **Validation** : Zod
- **Auth** : JWT (jsonwebtoken)
- **Hashing** : bcrypt
- **Payment** : Stripe SDK
- **Storage** : AWS S3 SDK
- **Logging** : Winston

#### Frontend
- **Framework** : React 18
- **Build Tool** : Vite 5
- **Language** : TypeScript 5
- **UI Library** : shadcn/ui + Radix UI
- **Styling** : Tailwind CSS 3
- **Animations** : Framer Motion
- **State Management** : React Context + useState/useReducer
- **WebSocket** : @arena/ws-client (custom)
- **Forms** : React Hook Form + Zod

#### Desktop (Tauri)
- **Backend** : Rust + Tauri 2
- **Frontend** : React + TypeScript
- **Audio** : Web Audio API
- **File System** : Tauri FS API
- **SQLite** : better-sqlite3

## Schéma de Base de Données

### Tables Principales

#### users
- Gestion des utilisateurs et authentification
- Stockage des informations de profil
- Lien avec Stripe (stripe_customer_id)

#### game_sessions
- Sessions de jeu en cours
- PIN unique pour rejoindre
- État actuel du jeu (lobby, question_active, etc.)

#### teams
- Équipes participantes
- Scores en temps réel
- Statut de connexion

#### questions
- Questions d'un quiz
- Différents types (MCQ, buzzer, text, blind_test)
- Médias associés (audio, image)

#### team_answers
- Réponses des équipes
- Temps de réponse
- Validation de la réponse

#### buzzer_presses
- Historique des buzzers
- Ordre de pression
- Premier buzzer marqué

#### marketplace_items
- Articles en vente
- Prix, description, catégorie
- Statistiques (downloads, reviews)

## WebSocket Protocol

### Types de Messages

Tous les messages suivent le format :
```typescript
interface WSMessage<T> {
  type: WSMessageType;
  payload: T;
  timestamp: number;
  gameSessionId?: string;
}
```

### Events Client → Serveur

#### Connexion
- `join_game` : Rejoindre une partie avec un PIN
- `leave_game` : Quitter une partie
- `presence_ping` : Heartbeat de présence

#### Host (Régie)
- `host_connect` : Connexion de l'hôte
- `start_question` : Démarrer une question
- `end_question` : Terminer une question
- `reveal_answer` : Révéler la réponse
- `update_score` : Mettre à jour le score d'une équipe
- `change_state` : Changer l'état du jeu
- `reset` : Reset buzzers/réponses

#### Team (Joueurs)
- `buzzer_press` : Presser le buzzer
- `submit_answer` : Soumettre une réponse

### Events Serveur → Client

#### Global
- `team_joined` : Une équipe a rejoint
- `team_left` : Une équipe est partie
- `host_connected` : L'hôte s'est connecté
- `host_disconnected` : L'hôte s'est déconnecté

#### Game State
- `game_state_update` : Changement d'état
- `question_start` : Question démarrée
- `question_end` : Question terminée
- `question_reveal` : Réponse révélée

#### Scoring
- `score_update` : Score mis à jour
- `leaderboard_update` : Classement mis à jour

#### Buzzer
- `buzzer_first` : Premier buzzer
- `buzzer_pressed` : Buzzer pressé (confirmation à l'équipe)

## Format Fichier .ARE

### Structure ZIP
```
quiz-name.are
├── manifest.json
├── checksums.json
├── db/
│   └── arena.sqlite
└── media/
    ├── audio/
    │   ├── question-1.mp3
    │   └── question-2.mp3
    ├── images/
    │   ├── cover.jpg
    │   └── question-1.jpg
    └── jingles/
        └── intro.mp3
```

### manifest.json
```json
{
  "version": "1.0.0",
  "name": "Quiz Name",
  "description": "Quiz description",
  "author": "Author Name",
  "createdAt": "2024-01-15T10:00:00Z",
  "updatedAt": "2024-01-15T10:00:00Z",
  "quizId": "uuid",
  "questionCount": 20,
  "totalDuration": 1200,
  "hasAudio": true,
  "hasImages": true,
  "tags": ["music", "2000s"],
  "metadata": {
    "coverImage": "cover.jpg",
    "category": "music",
    "difficulty": "medium",
    "language": "fr"
  }
}
```

### checksums.json
```json
{
  "manifest": "sha256_hash",
  "database": "sha256_hash",
  "media": {
    "question-1.mp3": "sha256_hash",
    "cover.jpg": "sha256_hash"
  }
}
```

## API REST Endpoints

### Authentication
- `POST /api/auth/register` : Créer un compte
- `POST /api/auth/login` : Se connecter
- `GET /api/auth/me` : Profil utilisateur

### Games
- `POST /api/games` : Créer une session
- `GET /api/games/:id` : Récupérer une session
- `GET /api/games/pin/:pin` : Récupérer par PIN
- `GET /api/games/:id/teams` : Liste des équipes
- `DELETE /api/games/:id` : Supprimer une session

### Quizzes
- `GET /api/quizzes` : Liste des quiz
- `POST /api/quizzes` : Créer un quiz
- `GET /api/quizzes/:id` : Détails d'un quiz
- `PUT /api/quizzes/:id` : Modifier un quiz
- `DELETE /api/quizzes/:id` : Supprimer un quiz

### Subscriptions
- `POST /api/subscriptions/create-checkout-session` : Créer session Stripe
- `POST /api/subscriptions/webhook` : Webhook Stripe
- `GET /api/subscriptions/portal` : Portail client

### Marketplace
- `GET /api/marketplace/items` : Liste des articles
- `POST /api/marketplace/items` : Publier un article
- `POST /api/marketplace/purchase` : Acheter un article
- `GET /api/marketplace/download/:id` : Télécharger

## Sécurité

### Authentication
- JWT avec expiration 7 jours
- Refresh tokens (à implémenter)
- Bcrypt pour hash des passwords (10 rounds)

### API Protection
- Helmet pour headers HTTP
- Rate limiting : 100 req/15min par IP
- CORS configuré par domaine
- Validation Zod sur tous les endpoints

### WebSocket Security
- Authentification par token JWT
- Validation de chaque message
- Limite de taille des messages
- Timeout sur inactivité

## Performance

### Optimisations Backend
- Connection pooling PostgreSQL (max 20)
- Indexation DB sur colonnes critiques
- Compression gzip des réponses API
- Cache Redis (à implémenter)

### Optimisations Frontend
- Code splitting avec Vite
- Lazy loading des composants
- Memoization React (useMemo, memo)
- Debounce sur inputs utilisateur

### WebSocket
- Ping/Pong keepalive (30s)
- Reconnexion automatique avec backoff
- Queue de messages en cas de déconnexion
- Broadcast optimisé par room

## Monitoring

### Logs
- Winston avec niveaux : error, warn, info, debug
- Rotation quotidienne
- Logs structurés (JSON)

### Métriques (à implémenter)
- Nombre de parties actives
- Nombre d'équipes connectées
- Latence WebSocket moyenne
- Taux d'erreur API

## Déploiement

### Production Checklist
- [ ] Variables d'environnement configurées
- [ ] Base de données PostgreSQL provisionnée
- [ ] Certificats SSL (Let's Encrypt)
- [ ] Nginx configuré
- [ ] Stripe en mode live
- [ ] S3 bucket créé
- [ ] Logs configurés
- [ ] Monitoring activé
- [ ] Backups DB automatiques
- [ ] Rate limiting activé

### CI/CD (à implémenter)
- GitHub Actions
- Tests automatiques
- Build Docker
- Déploiement AWS EC2

## Troubleshooting

### WebSocket déconnecté
1. Vérifier les logs serveur
2. Vérifier le firewall (port 3001)
3. Tester avec wscat
4. Vérifier nginx proxy config

### Latence élevée
1. Vérifier la charge serveur
2. Analyser les requêtes DB
3. Vérifier la bande passante
4. Activer le cache Redis

### Paiements Stripe
1. Vérifier les webhooks
2. Tester avec Stripe CLI
3. Vérifier les logs Stripe Dashboard
4. Valider les signatures webhook

---

Pour plus d'informations, consulter le code source ou contacter l'équipe technique.
