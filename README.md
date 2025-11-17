# Arena Live 1.0 🎮

**Plateforme de quiz et blind test multijoueur professionnelle**

Arena Live est une application complète de quiz et blind test en temps réel, inspirée de Kahoot et This Is BlindTest, conçue pour animer des événements avec jusqu'à 60 équipes simultanément.

## 🎯 Fonctionnalités

### Mode Multijoueur
- **Jusqu'à 60 équipes** en simultané (mode Premium)
- **Temps réel** avec WebSocket (latence < 60ms en LAN)
- **3 interfaces distinctes** : Régie, Joueurs, Écran Géant
- **Synchronisation parfaite** entre tous les clients

### Types de Questions
- **QCM** : Questions à choix multiples
- **Buzzer** : Premier à buzzer gagne
- **Blind Test** : Reconnaissance musicale
- **Texte libre** : Réponses ouvertes
- **Mode Finale** : Questions avec mise de points

### Application Régie (Desktop)
- **Tauri App** pour Windows/Mac/Linux
- **Lecture audio locale** (pas de latence réseau)
- **Deck audio** avec fade in/out, volume par piste
- **Contrôle total** : start/stop, reveal, next question
- **Import/Export** de fichiers .ARE

### Écran Géant Public
- **Animations premium** (transitions or/violet EvoluDream)
- **Waveform audio** en temps réel
- **Classement live** avec animations
- **Design TV show** professionnel

### Monétisation Intégrée
- **Freemium** : 10 joueurs max, 1 partie/jour
- **Premium** (Stripe) : Parties illimitées, 60 équipes, médias custom
- **Marketplace** : Achat/vente de quiz (.ARE)
- **Commission configurable** sur les ventes

## 🏗️ Architecture Technique

### Stack
- **Frontend** : React + Vite + TypeScript + shadcn/ui + Tailwind
- **Desktop** : Tauri (Rust + TS)
- **Backend** : Node.js + Express + Socket.io + TypeScript
- **Database** : PostgreSQL (online) + SQLite (offline)
- **Paiements** : Stripe
- **Storage** : AWS S3
- **Hébergement** : AWS EC2 + RDS + Nginx

### Monorepo
```
arenaX/
├── apps/
│   ├── desktop-regie/     # Application Tauri
│   ├── web-player/        # Client joueur web
│   ├── web-screen/        # Écran géant
│   └── web-admin/         # Admin + marketplace
├── packages/
│   ├── shared/            # Types & utils partagés
│   ├── ui/                # Composants shadcn/ui
│   ├── ws-client/         # Client WebSocket
│   └── are-format/        # Gestion fichiers .ARE
├── backend/               # API + WebSocket server
├── infrastructure/        # AWS + Nginx + Docker
└── docs/                  # Documentation
```

## 🚀 Installation Rapide

### Prérequis
- Node.js 18+
- pnpm 8+
- PostgreSQL 15+ (pour mode online)

### Installation

```bash
# Cloner le repository
git clone https://github.com/your-org/arenaX.git
cd arenaX

# Installer les dépendances
pnpm install

# Configurer l'environnement
cp backend/.env.example backend/.env
# Éditer backend/.env avec vos variables

# Créer la base de données
cd backend
pnpm migrate
pnpm seed

# Lancer en mode développement
cd ..
pnpm dev
```

Les services seront disponibles sur :
- API : http://localhost:3000
- WebSocket : http://localhost:3001
- Web Player : http://localhost:5173
- Web Screen : http://localhost:5174
- Desktop Régie : Tauri dev window

## 📦 Format .ARE

Les fichiers .ARE (Arena Runtime Environment) contiennent :
- **Base SQLite** avec questions et métadonnées
- **Médias** (MP3, images, jingles)
- **Manifest** JSON avec infos du quiz
- **Checksums** SHA-256 pour l'intégrité

## 🎨 Design System

Thème **EvoluDream** :
- Violet : `#9D4EDD`
- Or : `#FFD700`
- Animations premium avec Framer Motion
- Composants shadcn/ui personnalisés

## 📚 Documentation

- [Guide Utilisateur](docs/USER_GUIDE.md)
- [Documentation Technique](docs/TECHNICAL.md)
- [Déploiement AWS](docs/DEPLOYMENT_AWS.md)
- [Installation Offline](docs/OFFLINE_INSTALL.md)

## 🧪 Tests

```bash
# Tests unitaires
pnpm test

# Tests E2E
pnpm test:e2e

# Coverage
pnpm test:coverage
```

## 📊 Performance

- **< 60ms** latence en LAN
- **250 clients** WebSocket simultanés
- **Auto-save** toutes les 5 secondes
- **Reprise instantanée** après crash

## 🔒 Sécurité

- **JWT** pour authentification
- **Helmet** pour headers HTTP
- **Rate limiting** sur API
- **CORS** configuré
- **HTTPS** obligatoire en production

## 🚢 Déploiement

### AWS (recommandé)

```bash
cd infrastructure/aws/terraform
terraform init
terraform plan
terraform apply
```

### Docker

```bash
cd infrastructure/docker
docker-compose up -d
```

## 🛠️ Scripts de Build

```bash
# Build tout le projet
pnpm build

# Build backend uniquement
cd backend && pnpm build

# Build applications frontend
cd apps/web-player && pnpm build
cd apps/web-screen && pnpm build
cd apps/desktop-regie && pnpm tauri build
```

## 📅 Roadmap

- [x] Backend temps réel
- [x] Gestion fichiers .ARE
- [x] Intégration Stripe
- [x] Infrastructure AWS
- [ ] Application mobile (React Native)
- [ ] Mode IA pour génération de questions
- [ ] Analytics avancés
- [ ] Support multi-langues

## 🤝 Contribution

Ce projet est propriétaire. Pour toute question, contactez [EvoluDream](mailto:contact@evoludream.com).

## 📄 Licence

Copyright © 2024 EvoluDream. Tous droits réservés.

## 🎉 Événement MusicArena #1

**Date** : 21 février 2026
**Lieu** : Assevent, France
**Objectif** : 60 équipes en live !

---

Développé avec ❤️ par EvoluDream pour MusicArena
