#!/usr/bin/env bash
# Backup database Respectable Generation.
# Kebijakan retensi (D-12/P-13): 7 harian, 4 mingguan, 12 bulanan.
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL wajib diisi}"

BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAILY="${KEEP_DAILY:-7}"
KEEP_WEEKLY="${KEEP_WEEKLY:-4}"
KEEP_MONTHLY="${KEEP_MONTHLY:-12}"

command -v pg_dump >/dev/null 2>&1 || { echo "pg_dump tidak ditemukan di PATH" >&2; exit 1; }
mkdir -p "$BACKUP_DIR"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$BACKUP_DIR/respectable-${STAMP}.dump"

echo "Membuat backup: $FILE"
pg_dump "$DATABASE_URL" --format=custom --compress=9 --no-owner --no-acl --file="$FILE"

if [ ! -s "$FILE" ]; then
  echo "Backup gagal: berkas kosong" >&2
  rm -f "$FILE"
  exit 1
fi
printf '%s\n' "$FILE" > "$BACKUP_DIR/.latest"
echo "Backup berhasil: $FILE ($(du -h "$FILE" | cut -f1))"

# --- Retensi ---------------------------------------------------------------
# File diurutkan terbaru lebih dulu, sehingga yang dipertahankan selalu yang
# paling baru untuk setiap minggu/bulan.
now="$(date -u +%s)"
declare -A seen_week seen_month

while IFS= read -r file; do
  name="$(basename "$file")"
  stamp="${name#respectable-}"
  stamp="${stamp%.dump}"
  close="${stamp:0:4}-${stamp:4:2}-${stamp:6:2} ${stamp:9:2}:${stamp:11:2}:${stamp:13:2} UTC"
  epoch="$(date -u -d "$close" +%s)"
  age_days=$(( (now - epoch) / 86400 ))

  if [ "$age_days" -le "$KEEP_DAILY" ]; then
    continue
  fi

  week="$(date -u -d "@$epoch" +%G-W%V)"
  if [ "$age_days" -le $(( KEEP_DAILY + KEEP_WEEKLY * 7 )) ]; then
    if [ -n "${seen_week[$week]:-}" ]; then
      echo "Prune (mingguan): $name"
      rm -f "$file"
    else
      seen_week[$week]=1
    fi
    continue
  fi

  month="$(date -u -d "@$epoch" +%Y-%m)"
  if [ -n "${seen_month[$month]:-}" ]; then
    echo "Prune (bulanan): $name"
    rm -f "$file"
  else
    seen_month[$month]=1
  fi
done < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'respectable-*.dump' | sort -r)

echo "Retensi selesai."
