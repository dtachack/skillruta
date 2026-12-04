# Taller de vídeos 3D

Haz Shorts animados en 3D con tu propia voz, con Claude Code como ayudante.

> Estado: primera versión (diciembre de 2026). Trae dos ejemplos:
> - **`mona-lisa`** (historia con personaje): «El hombre que se robó la Mona Lisa». Tiene personajes de dibujo en mundos 3D, cámara en movimiento y subtítulos palabra a palabra.
> - **`computadora`** (pieza por pieza): «Cómo se arma un computador».

Todo se hace primero con la voz gratis de tu computador (Mac o Windows). Cuando el vídeo te guste, lo pasas a tu voz con ElevenLabs o con Chatterbox: tú eliges.

## Qué necesitas

- **Claude Code**, con tu propia cuenta.
- **Node.js 22 o más nuevo.**
- **FFmpeg.**
- **Opcional para tu voz:**
  - una cuenta de ElevenLabs (de pago);
  - Python 3.11 para Chatterbox (gratis).

Si no sabes instalar algo, ábrelo con Claude Code y pídeselo: te explica cada paso y te pide permiso antes.

## Empezar

Descarga la carpeta: en GitHub, botón **Code → Download ZIP**, o con git:

```bash
git clone https://github.com/dtachack/skillruta.git
cd skillruta/taller-videos-3d
```

Luego ábrela con Claude Code, o en la terminal:

```bash
npm install
npm run voz:borrador -- mona-lisa    # voz gratis de tu computador
npm run estudio                      # abre el estudio para ver el vídeo
npm run render -- mona-lisa          # crea out/mona-lisa.mp4
```

Para hacer tu propio vídeo, abre la carpeta con Claude Code y usa los mensajes de `prompts/` en orden.

## Tu voz

| Opción | Cuesta | Cómo |
|---|---|---|
| Borrador | Gratis | `npm run voz:borrador -- <video>`. Usa la voz en español de tu Mac o de Windows. Para revisar, no para publicar. |
| ElevenLabs | De pago (caracteres de tu plan) | Clona tu voz en ElevenLabs y pon tu clave y el ID de tu voz en `.env` (copia `.env.example`). Primero `npm run voz:elevenlabs -- <video>` te dice cuánto gasta; luego añade `--confirmo`. |
| Chatterbox | Gratis, en tu computador | Graba 10-20 segundos de tu voz en una sala callada y guárdalos como `voz/mi-voz.wav`. Después, ver los comandos de abajo. |

Comandos de Chatterbox:

```bash
python3 -m venv .venv-voz
.venv-voz/bin/pip install -r voz/chatterbox/requisitos.txt
npm run voz:chatterbox -- <video>
```

En un computador sin tarjeta gráfica tarda varios minutos por cada minuto de audio.

**Pronunciación:** si la voz dice mal una palabra («IA», «RAM»…), añádela a `voz/pronunciacion.json`. Para ElevenLabs hay un diccionario aparte, `voz/pronunciacion-elevenlabs.json`, porque tu voz clonada ya dice bien casi todos los nombres en inglés.

**Guiones largos con ElevenLabs:** la voz se genera por partes y se une sola. Con `--velocidad 0.92` habla un poco más despacio.

**Silencios:** escribe `[pausa 3]` en la narración para dejar tres segundos de silencio (por ahora, solo en el borrador).

**Si no hay voz en español:**
- en Mac, Ajustes del Sistema → Accesibilidad → Contenido leído;
- en Windows, Configuración → Hora e idioma → Voz → Agregar voces.

**Ritmo:** con `--ritmo 1.2` la voz va un 20 % más rápida sin cambiar el tono.

**Importante:** clona solo tu propia voz.

## Cómo funciona

- Las herramientas de voz guardan el audio y el tiempo de cada palabra en `public/voces/<video>/`.
- En la escena, `en("frase")` devuelve el momento exacto en que la voz dice esa frase. Así cada pieza llega con su palabra, y si cambias el guion los tiempos se ajustan solos.

## Licencias

- Esta plantilla: MIT (ver `LICENSE`).
- Usa Remotion, que es gratis para particulares y empresas de hasta 3 personas. Si tu empresa es más grande, revisa https://remotion.dev/license.
- Three.js y React Three Fiber: MIT.
- Chatterbox: MIT.
- ElevenLabs: sus propias condiciones (no permiten usar sus audios para entrenar otros modelos).

Esta plantilla no es un producto de Anthropic ni de ElevenLabs.
