#!/usr/bin/env bash
# Restore database Respectable Generation dari dump pg_dump (format custom).
# Set ALLOW_PROD_RESTORE=1 hanya jika target memang produksi dan backup telah
# diverifikasi. Selalu jalankan restore drill sebelum rilis.
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL wajib diisi}"

BACKUP_DIR="${BACKUP_DIR:-./backups}"
FILE="${1:-}"
if [ -z "$FILE" ]; then
  FILE="$(cat "$BACKUP_DIR/.latest" 2>/dev/null || true)"
fi
if [ -z "$FILE" ] || [ ! -s "$FILE" ]; then
  echo "Berkas backup tidak ditemukan atau kosong: ${FILE:-<tidak ada>}" >&2
  exit 1
fi

command -v pg_restore >/dev/null 2>&1 || { echo "pg_restore tidak ditemukan di PATH" >&2; exit 1; }

case "$DATABASE_URL" in
  *production*|*prod.*|*@prod:*)
    if [ "${ALLOW_PROD_RESTORE:-}" != "1" ]; then
      echo "Target tampak produksi. Set ALLOW_PROD_RESTORE=1 untuk melanjutkan." >&2
      exit 1
    fi
    ;;
esac

echo "Target : $DATABASE_URL"
echo "Backup : $FILE"
if [ "${FORCE:-}" != "1" ]; then
  read -r -p "Restore akan MENIMPA data pada target. Lanjutkan? [ya/TIDAK] " answer
  case "$answer" in
    ya|YA|Y|y) ;;
    *) echo "Dibatalkan."; exit 1 ;;
  esac
fi

pg_restore --clean --if-exists --no-owner --no-acl --dbname="$DATABASE_URL" "$FILE"

echo "Restore selesai. Jalankan verifikasi:
  psql \"$DATABASE_URL\" -c 'SELECT count(*) FROM websites;'
  curl -fsS http://localhost:4000/health"
