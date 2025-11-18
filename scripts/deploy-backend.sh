#!/bin/bash
# Script de déploiement backend Arena Live - VERSION CORRIGÉE
# Usage: ./scripts/deploy-backend.sh

set -e

echo "🚀 Arena Live - Déploiement Backend"
echo "===================================="

# Couleurs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Fonction d'erreur
error_exit() {
    echo -e "${RED}❌ Erreur: $1${NC}" >&2
    exit 1
}

# Fonction de succès
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# Fonction d'avertissement
warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# 1. Vérifier qu'on est dans le bon répertoire
if [ ! -f "package.json" ]; then
    error_exit "Pas de package.json trouvé. Lancez ce script depuis la racine du projet."
fi

success "Répertoire racine trouvé"

# 2. Vérifier que .env existe
if [ ! -f "backend/.env" ]; then
    error_exit "Fichier backend/.env manquant. Créez-le d'abord (voir DEPLOYMENT_QUICK_START.md)"
fi

success "Fichier .env trouvé"

# 3. Installer les dépendances
echo ""
echo "📦 Installation des dépendances..."
pnpm install || error_exit "Échec de pnpm install"
success "Dépendances installées"

# 4. Créer le dossier data
echo ""
echo "📁 Création du dossier data..."
mkdir -p backend/data
success "Dossier data créé"

# 5. Vérifier la connexion PostgreSQL
echo ""
echo "🔍 Vérification de la connexion PostgreSQL..."
cd backend
if ! pnpm exec tsx -e "import 'dotenv/config'; import { Pool } from 'pg'; const pool = new Pool({ connectionString: process.env.DATABASE_URL }); pool.query('SELECT 1').then(() => { console.log('OK'); process.exit(0); }).catch((e) => { console.error(e.message); process.exit(1); });" 2>/dev/null; then
    warning "Connexion PostgreSQL échouée. Vérifiez DATABASE_URL dans .env"
    warning "Le build continuera, mais les migrations échoueront"
else
    success "Connexion PostgreSQL OK"
fi
cd ..

# 6. Build du backend
echo ""
echo "🔨 Build du backend..."
pnpm --filter @arena/backend build || error_exit "Échec du build"
success "Backend compilé avec succès"

# 7. Vérifier que dist existe
if [ ! -d "backend/dist/backend/src" ]; then
    error_exit "Le dossier dist n'a pas été créé correctement"
fi

success "Fichiers dist générés : $(find backend/dist -name '*.js' | wc -l) fichiers JS"

# 8. Proposer de lancer les migrations
echo ""
read -p "Voulez-vous lancer les migrations PostgreSQL maintenant ? (o/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    echo "🔄 Lancement des migrations..."
    cd backend
    if [ -f "src/db/migrate-pg.ts" ]; then
        pnpm exec tsx src/db/migrate-pg.ts || warning "Migration échouée (normal si déjà exécutée)"
    else
        warning "Fichier migrate-pg.ts non trouvé, création..."
        cat > src/db/migrate-pg.ts <<'MIGRATE_EOF'
import 'dotenv/config';
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

async function migrate() {
  const DATABASE_URL = process.env.DATABASE_URL;
  if (!DATABASE_URL) {
    throw new Error('DATABASE_URL not set in .env');
  }

  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    console.log('📊 Running PostgreSQL migrations...');

    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error('schema.sql not found at ' + schemaPath);
    }

    const schema = fs.readFileSync(schemaPath, 'utf-8');

    await pool.query(schema);

    console.log('✅ PostgreSQL migrations completed!');
    await pool.end();
  } catch (error) {
    console.error('❌ Migration error:', error);
    await pool.end();
    process.exit(1);
  }
}

migrate();
MIGRATE_EOF
        pnpm exec tsx src/db/migrate-pg.ts || warning "Migration échouée"
    fi
    cd ..
fi

# 9. Proposer de lancer le seed
echo ""
read -p "Voulez-vous créer des utilisateurs de test ? (o/N) " -n 1 -r
echo
if [[ $REPLY =~ ^[Oo]$ ]]; then
    echo "🌱 Création des utilisateurs de test..."
    cd backend
    if [ -f "src/db/seed-simple.ts" ]; then
        pnpm exec tsx src/db/seed-simple.ts || warning "Seed échoué (normal si déjà exécuté)"
    else
        warning "Fichier seed-simple.ts non trouvé"
    fi
    cd ..
fi

# 10. Résumé final
echo ""
echo "======================================"
echo -e "${GREEN}🎉 Déploiement terminé avec succès !${NC}"
echo "======================================"
echo ""
echo "📝 Prochaines étapes :"
echo ""
echo "1. Démarrer le backend en dev :"
echo "   cd backend && pnpm exec tsx src/index.ts"
echo ""
echo "2. OU démarrer en production :"
echo "   cd backend && node dist/backend/src/index.js"
echo ""
echo "3. Tester l'API :"
echo "   curl http://localhost:3000/health"
echo ""
echo "4. Voir la documentation complète :"
echo "   cat DEPLOYMENT_QUICK_START.md"
echo ""
echo "======================================"
