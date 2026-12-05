#!/usr/bin/env bash
# Mac y Linux: prepara todo la primera vez y abre el portal en el navegador.
cd "$(dirname "$0")"

# Busca un Python entre el 3.10 y el 3.13 (el 3.11 es el más probado).
PY=""
for v in python3.11 python3.12 python3.13 python3.10 python3; do
  if command -v "$v" >/dev/null 2>&1 && "$v" -c 'import sys; sys.exit(0 if (3,10) <= sys.version_info[:2] <= (3,13) else 1)' 2>/dev/null; then
    PY="$v"; break
  fi
done
if [ -z "$PY" ]; then
  echo "No encontré Python entre el 3.10 y el 3.13."
  echo "Instala Python 3.11 desde https://www.python.org/downloads/ y vuelve a abrir este archivo."
  echo "O abre la carpeta con Claude Code y escríbele: prepara esta carpeta para generar mi voz."
  exit 1
fi

if [ ! -x .venv/bin/python ]; then
  echo "Primera vez: preparo el entorno con $("$PY" --version). Puede tardar unos minutos…"
  if ! "$PY" -m venv .venv || ! .venv/bin/python -m pip install --upgrade pip >/dev/null || ! .venv/bin/pip install -r requisitos.txt; then
    rm -rf .venv
    echo
    echo "No se pudo instalar todo. Revisa tu conexión a internet y que tengas unos 5 GB libres, y vuelve a abrir iniciar.sh."
    echo "Si se repite, abre la carpeta con Claude Code y pégale el error de arriba."
    exit 1
  fi
fi
.venv/bin/python portal.py
