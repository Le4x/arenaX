# Installation Offline - Arena Live 1.0

Guide pour utiliser Arena en mode **100% offline**, sans connexion internet.

## 📦 Contenu du Package Offline

Le package offline d'Arena Live contient :
- Application Desktop Régie (Windows/Mac/Linux)
- Base de données SQLite intégrée
- Exemples de quiz au format .ARE
- Documentation PDF

## 💻 Installation par OS

### Windows

#### Prérequis
- Windows 10 ou supérieur
- 500 MB d'espace disque
- 4 GB RAM recommandé

#### Installation

1. Télécharger `Arena-Regie-Offline-Setup.exe`
2. Double-cliquer sur le fichier
3. Suivre l'assistant d'installation
4. Choisir le dossier d'installation (défaut : `C:\Program Files\Arena`)
5. Cliquer sur "Installer"
6. Lancer "Arena Régie" depuis le menu Démarrer

### macOS

#### Prérequis
- macOS 11 (Big Sur) ou supérieur
- 500 MB d'espace disque

#### Installation

1. Télécharger `Arena-Regie-Offline.dmg`
2. Double-cliquer sur le fichier DMG
3. Glisser "Arena Régie" dans le dossier Applications
4. Lors du premier lancement :
   - Clic droit → Ouvrir
   - Confirmer "Ouvrir" (app non signée)
5. Les prochains lancements : double-clic normal

### Linux

#### Prérequis
- Distribution basée sur Debian/Ubuntu ou Fedora/RHEL
- 500 MB d'espace disque

#### Installation Ubuntu/Debian

```bash
# Télécharger le .deb
wget https://arena.evoludream.com/downloads/arena-regie_1.0.0_amd64.deb

# Installer
sudo dpkg -i arena-regie_1.0.0_amd64.deb

# Si dépendances manquantes
sudo apt-get install -f

# Lancer
arena-regie
```

#### Installation via AppImage (toutes distros)

```bash
# Télécharger
wget https://arena.evoludream.com/downloads/arena-regie-1.0.0.AppImage

# Rendre exécutable
chmod +x arena-regie-1.0.0.AppImage

# Lancer
./arena-regie-1.0.0.AppImage
```

## 🎮 Configuration Réseau Local

### Scénario : Événement sans Internet

#### Option 1 : Un seul ordinateur (simple)

1. Installer l'app Régie
2. Importer le fichier .ARE
3. Créer une partie en mode **Offline**
4. Les joueurs se connectent directement à l'ordinateur

**Limites** :
- Pas d'interface joueurs sur téléphone
- Uniquement écran géant + régie

#### Option 2 : Réseau local Wi-Fi

**Matériel nécessaire** :
- 1 routeur Wi-Fi (ex: TP-Link TL-WR841N)
- 1 ordinateur pour la régie
- 1 ordinateur/tablette pour l'écran géant
- Téléphones des joueurs

**Configuration** :

1. **Configurer le routeur** :
   ```
   SSID: Arena_Event
   Password: arenapass123
   IP routeur: 192.168.1.1
   DHCP: 192.168.1.100 - 192.168.1.250
   ```

2. **Configurer l'ordinateur Régie** :
   - IP fixe : `192.168.1.10`
   - Masque : `255.255.255.0`
   - Passerelle : `192.168.1.1`

3. **Lancer Arena en mode serveur local** :

   **Windows** :
   ```cmd
   cd "C:\Program Files\Arena\resources"
   start /B node backend\dist\index.js
   start /B node backend\dist\ws-server.js
   ```

   **Mac/Linux** :
   ```bash
   cd /Applications/Arena\ Régie.app/Contents/Resources
   node backend/dist/index.js &
   node backend/dist/ws-server.js &
   ```

4. **Variables d'environnement** :
   Créer `backend/.env` :
   ```env
   NODE_ENV=production
   PORT=3000
   WS_PORT=3001
   SQLITE_PATH=./data/arena.db
   JWT_SECRET=offline-secret-key
   CORS_ORIGIN=*
   ```

5. **Connecter les appareils** :
   - Tous se connectent au Wi-Fi `Arena_Event`
   - Joueurs : http://192.168.1.10:3000/play
   - Écran : http://192.168.1.10:3000/screen

#### Option 3 : Point d'accès sur PC

**Windows 10/11** :

1. Paramètres → Réseau et Internet → Point d'accès mobile
2. Activer "Partager ma connexion Internet"
3. Configurer :
   - Nom : `Arena_Hotspot`
   - Mot de passe : `arena2024`
4. Lancer Arena
5. Noter l'IP du PC (ex: 192.168.137.1)
6. Les joueurs se connectent au hotspot
7. URL : http://192.168.137.1:3000

**macOS** :

1. Préférences Système → Partage
2. Activer "Partage Internet"
3. Partager depuis : Ethernet
4. Vers : Wi-Fi
5. Options Wi-Fi :
   - Nom : `Arena_Mac`
   - Sécurité : WPA2
   - Mot de passe : `arena2024`
6. Lancer Arena
7. Trouver l'IP : `ifconfig | grep inet`
8. URL : http://[IP]:3000

**Linux** :

```bash
# Créer un hotspot avec NetworkManager
nmcli dev wifi hotspot ifname wlan0 ssid Arena_Linux password "arena2024"

# Trouver l'IP
ip addr show wlan0

# Lancer Arena
./arena-regie.AppImage --server-mode

# URL : http://[IP]:3000
```

## 📂 Gestion des Fichiers .ARE

### Structure des Dossiers

```
Documents/
└── Arena/
    ├── Quizzes/        # Vos fichiers .ARE
    ├── Database/       # SQLite local
    └── Media/          # Médias extraits
```

### Importer un Quiz

1. Fichier → Importer .ARE
2. Sélectionner le fichier
3. L'app vérifie :
   - ✅ Checksums valides
   - ✅ Base de données OK
   - ✅ Médias présents
4. Import automatique

### Exporter un Quiz

1. Créer ou éditer un quiz
2. Fichier → Exporter .ARE
3. Choisir les options :
   - ☑️ Inclure audio
   - ☑️ Inclure images
   - ☑️ Compresser
4. Enregistrer

### Partager un Quiz

1. Copier le fichier .ARE sur clé USB
2. Donner à un ami
3. Il importe dans son Arena
4. Pas de DRM, partage libre !

## 🎵 Audio en Mode Offline

### Formats Supportés

- MP3 (recommandé)
- WAV (qualité max, fichiers lourds)
- OGG
- M4A

### Optimisation

Pour de meilleures performances :

1. **Bitrate** : 192 kbps (compromis qualité/taille)
2. **Sample Rate** : 44100 Hz
3. **Mono** : Si pas de stéréo nécessaire (divise taille par 2)

### Conversion avec FFmpeg

```bash
# Convertir en MP3 192k
ffmpeg -i input.wav -b:a 192k -ar 44100 output.mp3

# Réduire la taille (mono)
ffmpeg -i input.mp3 -ac 1 -b:a 128k output_mono.mp3

# Couper un extrait (10-40 secondes)
ffmpeg -i input.mp3 -ss 00:00:10 -t 00:00:30 -c copy output_extract.mp3
```

## 🔧 Dépannage

### L'app ne démarre pas

**Windows** :
1. Vérifier que .NET Framework 4.8 est installé
2. Désactiver l'antivirus temporairement
3. Lancer en admin (clic droit → Exécuter en tant qu'administrateur)

**macOS** :
1. Supprimer la quarantaine :
   ```bash
   xattr -cr /Applications/Arena\ Régie.app
   ```
2. Relancer

**Linux** :
1. Vérifier les dépendances :
   ```bash
   ldd arena-regie.AppImage
   ```
2. Installer les librairies manquantes

### Pas de son

1. Vérifier les paramètres audio du système
2. Tester un autre fichier MP3
3. Réimporter le quiz .ARE
4. Mettre à jour les drivers audio

### Les joueurs ne peuvent pas rejoindre

1. Vérifier que tous sont sur le même réseau
2. Ping l'IP de la régie :
   ```bash
   ping 192.168.1.10
   ```
3. Désactiver le firewall temporairement
4. Vérifier le port 3000 et 3001 :
   ```bash
   netstat -an | grep 3000
   ```

### Base de données corrompue

1. Fermer Arena
2. Sauvegarder `Documents/Arena/Database/arena.db`
3. Supprimer le fichier
4. Relancer Arena (créera une nouvelle DB)
5. Réimporter les quiz

### Fichier .ARE invalide

1. Vérifier la taille (max 500 MB recommandé)
2. Décompresser manuellement (avec 7zip/WinRAR)
3. Vérifier la présence de :
   - `manifest.json`
   - `checksums.json`
   - `db/arena.sqlite`
4. Recompresser en .zip et renommer en .are

## 💾 Sauvegarde et Restauration

### Sauvegarder vos données

**Ce qu'il faut sauvegarder** :
```
Documents/Arena/Quizzes/       # Tous les .ARE
Documents/Arena/Database/      # Base locale
```

**Script de sauvegarde** :

**Windows** :
```batch
@echo off
set backup_dir=D:\Backups\Arena_%date:~-4,4%%date:~-7,2%%date:~-10,2%
xcopy "%USERPROFILE%\Documents\Arena" "%backup_dir%" /E /I /Y
echo Sauvegarde terminée dans %backup_dir%
```

**Mac/Linux** :
```bash
#!/bin/bash
backup_dir=~/Backups/Arena_$(date +%Y%m%d)
mkdir -p "$backup_dir"
cp -r ~/Documents/Arena/* "$backup_dir"
echo "Sauvegarde terminée dans $backup_dir"
```

### Restaurer

1. Fermer Arena
2. Copier le dossier de sauvegarde vers `Documents/Arena/`
3. Relancer Arena

## 📊 Performances en Offline

### Configuration Recommandée

**Minimum** :
- CPU : Intel i3 / AMD Ryzen 3
- RAM : 4 GB
- Stockage : 500 MB disponible
- Équipes : 10 max

**Recommandé** :
- CPU : Intel i5 / AMD Ryzen 5
- RAM : 8 GB
- Stockage : 2 GB disponible
- SSD pour meilleure réactivité
- Équipes : 60 max

**Réseau** :
- Routeur 802.11n (300 Mbps) minimum
- 802.11ac (1300 Mbps) recommandé
- Latence < 10 ms sur LAN

### Optimisations

1. **Fermer les apps inutiles**
2. **Désactiver les mises à jour auto**
3. **Mode Performance** (Windows)
4. **Vider le cache** avant l'événement
5. **Tester 1 semaine avant** l'événement réel

## 🎯 Checklist Événement Offline

**1 semaine avant** :
- [ ] Télécharger et installer Arena
- [ ] Importer les quiz
- [ ] Tester en solo
- [ ] Vérifier l'audio

**1 jour avant** :
- [ ] Configurer le réseau local
- [ ] Tester avec 2-3 appareils
- [ ] Préparer les QR codes (URL locale)
- [ ] Sauvegarder tout

**Jour J** :
- [ ] Arriver 1h avant
- [ ] Installer matériel (projecteur, enceintes)
- [ ] Lancer Arena
- [ ] Créer la partie
- [ ] Tester 1 device joueur
- [ ] Tester écran géant
- [ ] Noter le code PIN
- [ ] GO ! 🎉

---

**Support Offline** : offline-support@evoludream.com

**Bon événement ! 🚀**
