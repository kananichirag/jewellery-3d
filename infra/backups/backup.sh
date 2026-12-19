#!/usr/bin/env bash
# Daily encrypted backup: MongoDB dump + encrypted file storage → second location (MASTER_PLAN §9.1).
# Cron (as the deploy user):  30 2 * * *  /srv/j3d/infra/backups/backup.sh >> /var/log/j3d-backup.log 2>&1
# Needs: mongodump (mongodb-database-tools), age (https://age-encryption.org), rclone with a remote named "backup".
# BACKUP_AGE_RECIPIENT = public key; keep the private key OFF the server.
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a; source .env; set +a
: "${BACKUP_AGE_RECIPIENT:?set BACKUP_AGE_RECIPIENT in .env}"
STAMP=$(date -u +%Y%m%d-%H%M)
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

mongodump --uri="$MONGODB_URI" --archive="$TMP/db.archive" --gzip
# Files are already AES-encrypted per file; this adds a second layer and packs them
docker run --rm -v j3d_storage:/data:ro -v "$TMP":/out alpine tar -C /data -czf /out/storage.tgz .

tar -C "$TMP" -cf - db.archive storage.tgz | age -r "$BACKUP_AGE_RECIPIENT" > "$TMP/j3d-$STAMP.tar.age"
rclone copy "$TMP/j3d-$STAMP.tar.age" backup:j3d-backups/
rclone delete backup:j3d-backups/ --min-age 30d
echo "✔ backup j3d-$STAMP done"
# NOTE: MASTER_KEY is NOT in this backup. Store it separately (password manager); without it the files can't be read.
