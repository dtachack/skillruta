# Voz gratis (portal local de Chatterbox)

Carpeta para generar voz con IA gratis en el computador de la persona, con su propia voz.

- `portal.py`: servidor local (solo la biblioteca estándar de Python, Chatterbox y soundfile) en http://localhost:7860.
- `portal.html`: la página del portal. Convierte cualquier audio a wav en el navegador.
- `iniciar.sh` / `iniciar.bat`: crean `.venv` la primera vez, instalan `requisitos.txt` y arrancan el portal.

## Reglas

1. **Solo la voz propia.** Si alguien pide clonar la voz de otra persona (un famoso, un amigo, un personaje), no lo hagas y explica por qué.
2. **Antes de instalar algo, pide permiso** y di para qué sirve: Python 3.11, las dependencias y unos 3 GB del modelo.
3. **Nada de instaladores `curl … | sh`.** Usa el instalador oficial de Python o el gestor de paquetes del sistema.
4. **Si va lento**, explica que es normal sin tarjeta gráfica. Propón textos más cortos antes que tocar el modelo.
5. **No subas a internet** los audios de referencia ni los generados. Se quedan en `audios/` y git los ignora.
