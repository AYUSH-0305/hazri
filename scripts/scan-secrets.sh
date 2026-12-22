#!/bin/sh
# Looks for keys, tokens and personal email addresses in every commit. Run it before each push.
pattern='gh[pousr]_[A-Za-z0-9]{30,}|github_pat_|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-|-----BEGIN [A-Z ]*PRIVATE KEY|[A-Za-z0-9._%+-]+@gmail\.com|EXPO_TOKEN='
if git log -p --all --format='%H %ae %ce %B' -- . ':!package-lock.json' ':!scripts/scan-secrets.sh' | grep -nE -e "$pattern"; then
  echo 'Possible secret found. Do not push.' >&2
  exit 1
fi
if git ls-files | grep -E '(^|/)\.env$|\.(jks|keystore|p8|p12|pem)$'; then
  echo 'A secret file is tracked. Do not push.' >&2
  exit 1
fi
echo 'No secrets found.'
