#!/usr/bin/env bash
# Backup diário do Postgres (VPS). Cron sugerido, 03:00:
#   0 3 * * * BACKUP_URL=postgresql://agrojem:SENHA@127.0.0.1:5432/agrojem /opt/agrojem/scripts/backup-banco.sh >> /var/log/agrojem-backup.log 2>&1
# Variáveis:
#   BACKUP_URL     (obrigatória) conexão do pg_dump
#   BACKUP_PASTA   onde guardar (padrão /var/backups/agrojem)
#   BACKUP_DIAS    quantos dias manter (padrão 7)
#   BACKUP_REMOTO  destino do rclone fora da VPS, ex.: "r2:agrojem-backups" (sem ele, o backup fica só no disco da VPS)
set -euo pipefail

: "${BACKUP_URL:?defina BACKUP_URL}"
PASTA="${BACKUP_PASTA:-/var/backups/agrojem}"
DIAS="${BACKUP_DIAS:-7}"
ARQUIVO="$PASTA/agrojem_$(date +%F_%H%M).dump"

mkdir -p "$PASTA"
chmod 700 "$PASTA" # tem dados pessoais (LGPD)
trap 'rm -f "$ARQUIVO.parcial"' EXIT # dump que falhou no meio não fica parecendo backup

# formato custom: comprimido e restaurável com pg_restore (testado em 28/12/2026)
pg_dump -Fc --no-owner --no-privileges -d "$BACKUP_URL" -f "$ARQUIVO.parcial"
mv "$ARQUIVO.parcial" "$ARQUIVO" # só vira backup "bom" depois do dump terminar
# confere se o arquivo abre (um dump cortado falha aqui, não no dia da restauração)
pg_restore --list "$ARQUIVO" > /dev/null
echo "$(date '+%F %T') backup ok: $ARQUIVO ($(du -h "$ARQUIVO" | cut -f1))"

if [ -n "${BACKUP_REMOTO:-}" ]; then
  rclone copy "$ARQUIVO" "$BACKUP_REMOTO" && echo "$(date '+%F %T') cópia externa ok: $BACKUP_REMOTO"
else
  echo "$(date '+%F %T') AVISO: BACKUP_REMOTO vazio, o backup está só nesta máquina" >&2
fi

find "$PASTA" -name 'agrojem_*.dump' -mtime +"$DIAS" -delete
