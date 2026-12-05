@echo off
rem Windows: prepara todo la primera vez y abre el portal en el navegador.
cd /d "%~dp0"
if exist .venv\Scripts\python.exe goto abrir

set "PY="
for %%v in (3.11 3.12 3.13 3.10) do (
  if not defined PY (
    py -%%v -c "import sys" >nul 2>&1 && set "PY=py -%%v"
  )
)
if not defined PY (
  python -c "import sys; sys.exit(0 if (3,10) <= sys.version_info[:2] <= (3,13) else 1)" >nul 2>&1 && set "PY=python"
)
if not defined PY (
  echo No encontre Python entre el 3.10 y el 3.13.
  echo Instala Python 3.11 desde https://www.python.org/downloads/ y vuelve a abrir este archivo.
  pause
  exit /b 1
)

echo Primera vez: preparo el entorno ^(puede tardar unos minutos^)...
%PY% -m venv .venv || goto fallo
.venv\Scripts\python -m pip install --upgrade pip >nul || goto fallo
.venv\Scripts\pip install -r requisitos.txt || goto fallo

:abrir
.venv\Scripts\python portal.py
pause
exit /b 0

:fallo
rmdir /s /q .venv
echo.
echo No se pudo instalar todo. Revisa tu conexion a internet y que tengas unos 5 GB libres, y vuelve a abrir iniciar.bat.
pause
exit /b 1
