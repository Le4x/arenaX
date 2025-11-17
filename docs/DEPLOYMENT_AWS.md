# Déploiement AWS - Arena Live 1.0

Guide complet pour déployer Arena Live sur AWS.

## Prérequis

- Compte AWS actif
- AWS CLI installé et configuré
- Terraform 1.0+ installé
- Nom de domaine (ex: arena.evoludream.com)
- Clé SSH générée

## Architecture AWS

### Services Utilisés

- **EC2** : Serveur d'application (t3.medium recommandé)
- **RDS PostgreSQL** : Base de données (db.t4g.micro pour démarrer)
- **S3** : Stockage des médias et fichiers .ARE
- **Route 53** : DNS (optionnel)
- **Certificate Manager** : Certificats SSL
- **CloudWatch** : Monitoring et logs

### Schéma d'Architecture

```
Internet
    ↓
Cloudflare (optionnel)
    ↓
Elastic IP
    ↓
EC2 Instance (Nginx)
    ├→ Node.js API :3000
    ├→ Node.js WebSocket :3001
    └→ Frontend static files
    ↓
RDS PostgreSQL
S3 Bucket
```

## Étape 1 : Configuration Terraform

### 1.1 Créer terraform.tfvars

```bash
cd infrastructure/aws/terraform
cp terraform.tfvars.example terraform.tfvars
```

Éditer `terraform.tfvars` :
```hcl
aws_region         = "eu-west-1"
environment        = "prod"
instance_type      = "t3.medium"
key_name           = "arena-prod-key"
admin_cidr         = "VOTRE_IP/32"  # Remplacer par votre IP
db_username        = "arena"
db_password        = "CHANGEZ_MOI_SECURISE!"
```

### 1.2 Générer une paire de clés SSH

```bash
# Générer localement
ssh-keygen -t ed25519 -f ~/.ssh/arena-prod-key

# Importer dans AWS
aws ec2 import-key-pair \
  --key-name arena-prod-key \
  --public-key-material fileb://~/.ssh/arena-prod-key.pub \
  --region eu-west-1
```

### 1.3 Déployer l'infrastructure

```bash
terraform init
terraform plan
terraform apply

# Noter les outputs :
# - ec2_public_ip
# - rds_endpoint
# - s3_bucket_name
```

## Étape 2 : Configuration DNS

### 2.1 Avec Route 53

```bash
# Créer une hosted zone
aws route53 create-hosted-zone \
  --name arena.evoludream.com \
  --caller-reference $(date +%s)

# Créer les enregistrements A
# arena.evoludream.com → EC2 Elastic IP
# api.arena.evoludream.com → EC2 Elastic IP
# ws.arena.evoludream.com → EC2 Elastic IP
```

### 2.2 Avec votre registrar

Créer les enregistrements DNS :
```
A     arena.evoludream.com     →  ELASTIC_IP
A     api.arena.evoludream.com →  ELASTIC_IP
A     ws.arena.evoludream.com  →  ELASTIC_IP
```

Attendre la propagation DNS (jusqu'à 24h).

## Étape 3 : Configuration du Serveur EC2

### 3.1 Connexion SSH

```bash
ssh -i ~/.ssh/arena-prod-key ubuntu@ELASTIC_IP
```

### 3.2 Mise à jour et installation

Le script `user_data.sh` a déjà installé :
- Node.js 20
- pnpm
- Nginx
- PostgreSQL client
- Certbot
- Docker

Vérifier :
```bash
node --version  # v20.x.x
pnpm --version  # 8.x.x
nginx -v        # nginx/1.x.x
```

### 3.3 Cloner le code

```bash
sudo su - arena
cd /var/www/arena

# Cloner votre repository
git clone https://github.com/your-org/arenaX.git .

# Installer les dépendances
pnpm install

# Build
pnpm build
```

### 3.4 Configurer l'environnement

```bash
cp backend/.env.example backend/.env
nano backend/.env
```

Éditer avec les vraies valeurs :
```env
NODE_ENV=production
PORT=3000
WS_PORT=3001

# RDS Endpoint (depuis Terraform output)
DATABASE_URL=postgresql://arena:PASSWORD@RDS_ENDPOINT:5432/arena

# Générer un secret fort
JWT_SECRET=GENERER_UN_SECRET_SECURISE_64_CHARS

# Stripe (clés live)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PREMIUM_MONTHLY_PRICE_ID=price_...
STRIPE_PREMIUM_YEARLY_PRICE_ID=price_...

# AWS S3 (depuis Terraform output)
AWS_REGION=eu-west-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=arena-media-prod

# CORS
CORS_ORIGIN=https://arena.evoludream.com,https://api.arena.evoludream.com

# Frontend URL
FRONTEND_URL=https://arena.evoludream.com
```

### 3.5 Initialiser la base de données

```bash
cd backend
pnpm migrate
pnpm seed  # Optionnel : créer des utilisateurs de test
```

## Étape 4 : Certificats SSL avec Let's Encrypt

```bash
sudo certbot --nginx \
  -d arena.evoludream.com \
  -d api.arena.evoludream.com \
  -d ws.arena.evoludream.com \
  --email contact@evoludream.com \
  --agree-tos \
  --non-interactive

# Auto-renewal (déjà configuré par certbot)
sudo certbot renew --dry-run
```

## Étape 5 : Configuration Nginx

```bash
sudo cp infrastructure/nginx/arena.conf /etc/nginx/sites-available/arena
sudo ln -s /etc/nginx/sites-available/arena /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Tester la config
sudo nginx -t

# Recharger
sudo systemctl reload nginx
```

## Étape 6 : Services Systemd

```bash
# Les services sont déjà créés par user_data.sh
# Les activer et démarrer

sudo systemctl enable arena-api arena-ws
sudo systemctl start arena-api arena-ws

# Vérifier le statut
sudo systemctl status arena-api
sudo systemctl status arena-ws

# Logs
sudo journalctl -u arena-api -f
sudo journalctl -u arena-ws -f
```

## Étape 7 : Vérification

### 7.1 Health Check

```bash
curl https://api.arena.evoludream.com/health
# → {"status":"ok","timestamp":"..."}
```

### 7.2 WebSocket Test

```bash
# Installer wscat
npm install -g wscat

# Tester
wscat -c wss://ws.arena.evoludream.com
# Envoyer : {"type":"ping","payload":{},"timestamp":1234567890}
# Attendre : {"type":"pong",...}
```

### 7.3 Frontend

Ouvrir dans le navigateur : https://arena.evoludream.com

## Étape 8 : Monitoring et Backups

### 8.1 CloudWatch Logs

```bash
# Installer CloudWatch Agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
sudo dpkg -i amazon-cloudwatch-agent.deb

# Configurer (fichier JSON à créer)
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config \
  -m ec2 \
  -s \
  -c file:/opt/aws/amazon-cloudwatch-agent/config.json
```

### 8.2 Backups RDS

```bash
# Configurer les backups automatiques
aws rds modify-db-instance \
  --db-instance-identifier arena-db \
  --backup-retention-period 7 \
  --preferred-backup-window "03:00-04:00"
```

### 8.3 Backups S3

S3 versioning est déjà activé par Terraform.

## Étape 9 : Configuration Stripe Webhooks

1. Aller sur https://dashboard.stripe.com/webhooks
2. Créer un endpoint : `https://api.arena.evoludream.com/api/subscriptions/webhook`
3. Sélectionner les événements :
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Copier le signing secret dans `.env`

## Étape 10 : Cloudflare (Optionnel)

Pour une protection DDoS et CDN :

1. Ajouter le domaine à Cloudflare
2. Configurer les DNS A records
3. Activer le proxy orange
4. SSL/TLS : Full (strict)
5. Page Rules :
   - `api.arena.evoludream.com/*` → Cache Level: Bypass
   - `ws.arena.evoludream.com/*` → Cache Level: Bypass
   - `arena.evoludream.com/*` → Cache Everything, Edge TTL: 2 hours

## Maintenance

### Mise à jour du code

```bash
sudo su - arena
cd /var/www/arena

git pull origin main
pnpm install
pnpm build

sudo systemctl restart arena-api arena-ws
```

### Logs

```bash
# Application logs
sudo journalctl -u arena-api -n 100
sudo journalctl -u arena-ws -n 100

# Nginx logs
sudo tail -f /var/log/nginx/arena-*-access.log
sudo tail -f /var/log/nginx/arena-*-error.log

# PostgreSQL logs (sur RDS)
aws rds download-db-log-file-portion \
  --db-instance-identifier arena-db \
  --log-file-name error/postgresql.log.2024-01-15-12
```

### Redémarrage

```bash
# Services Node.js
sudo systemctl restart arena-api arena-ws

# Nginx
sudo systemctl reload nginx

# Serveur complet
sudo reboot
```

## Troubleshooting

### EC2 ne répond pas
```bash
# Vérifier Security Group
aws ec2 describe-security-groups --group-ids sg-xxx

# Vérifier que les ports 80, 443 sont ouverts
```

### Database connection failed
```bash
# Tester la connexion depuis EC2
psql -h RDS_ENDPOINT -U arena -d arena

# Vérifier le Security Group RDS
# Doit autoriser EC2 Security Group sur port 5432
```

### SSL certificate error
```bash
# Renouveler manuellement
sudo certbot renew

# Vérifier les certificats
sudo certbot certificates
```

## Coûts Estimés (par mois)

- **EC2 t3.medium** : ~$30
- **RDS db.t4g.micro** : ~$15
- **EBS 30GB** : ~$3
- **S3 (100GB)** : ~$2
- **Data transfer** : ~$10
- **Total** : ~$60/mois

Pour réduire les coûts :
- Utiliser Reserved Instances (économie 30-50%)
- Stopper l'instance en dehors des heures d'utilisation (dev)
- Utiliser t4g.micro au lieu de t3.medium (performances réduites)

---

**Félicitations !** Arena Live est maintenant déployé sur AWS 🎉

Pour toute question, contacter : support@evoludream.com
