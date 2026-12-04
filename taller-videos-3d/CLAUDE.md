# Taller de vídeos 3D

Plantilla para hacer Shorts animados en 3D con la voz de quien la usa. Claude Code hace el trabajo; la persona decide y aprueba.

Dos formatos (pregunta cuál quiere antes de escribir el guion):

- **Historia con personaje** (ejemplo `mona-lisa`). Se cuenta una historia real con personajes de dibujo dentro de mundos 3D:
  - tomas de 1-3 segundos;
  - cámara siempre en movimiento: se acerca, se aleja, gira o pasa de una toma a otra con un latigazo;
  - subtítulos quemados palabra a palabra.
- **Pieza por pieza** (ejemplo `computadora`): un objeto que se arma pieza a pieza mientras la voz lo explica, en bucle.

**La voz:** el vídeo entero se hace y se revisa con la voz gratis del computador (Mac o Windows). Solo cuando la persona lo apruebe se pasa a su voz principal, con ElevenLabs o con Chatterbox. Ella elige cuál y cuándo.

- Habla siempre en español, con palabras sencillas: quien usa esta carpeta puede no saber programar. Antes de usar un término técnico, explícalo en una frase.
- El código y los nombres de archivo pueden estar en español, como el resto de la plantilla.

## Cómo está organizada

| Carpeta | Qué hay |
|---|---|
| `guiones/<video>.md` | Un guion por vídeo: `## Narración` (lo que lee la voz) y `## Lista de planos` |
| `src/taller/` | El motor: voz y tiempos (`voz.tsx`), lienzo 3D (`lienzo.tsx`), tomas y movimientos de cámara (`tomas.tsx`: `empuja`, `aleja`, `orbita`, `desliza`, `mueve`, entrada `latigo`), personajes de dibujo (`personaje.tsx`: traje, gesto, brazos, camina, sentado, habla, lleva), subtítulos (`subtitulos.tsx`), piezas que se arman (`piezas.tsx`), rótulos y registro del vídeo |
| `src/videos/<video>/escena.tsx` | La escena de cada vídeo; se registra en `src/videos/lista.ts` |
| `voz/` | Las tres voces: `borrador.mjs` (gratis), `elevenlabs.mjs` (de pago) y `chatterbox.mjs` (gratis, en tu computador); `pronunciacion.json` |
| `public/voces/<video>/` | `narracion.mp3` y `palabras.json` (el tiempo de cada palabra). Los escriben las herramientas de voz |
| `prompts/` | Los mensajes para pedirle cada paso a Claude |

## Flujo de un vídeo (no te saltes pasos)

1. **Idea:** un tema concreto que termine en algo grande y visible. Una cadena problema → solución en la que cada pieza resuelve lo que dejó la anterior.
2. **Guion** en `guiones/<video>.md`:
   - unos 40-60 segundos;
   - frases cortas;
   - **los números en palabras** («dos mil», no «2.000»), porque la voz lee mal las cifras;
   - el primer fotograma enseña todo armado y la última frase empalma con el título (bucle).
   - **Enséñaselo a la persona y espera su visto bueno.**
3. **Borrador de voz gratis:** `npm run voz:borrador -- <video>`.
4. **Escena** en `src/videos/<video>/escena.tsx`, con todo sincronizado con `en("frase del guion")`, nunca con números de fotograma a mano.
   - **Historia:**
     - una lista de tomas (`<Tomas lista={…}>`), una por frase o media frase;
     - cada toma con su movimiento de cámara y latigazos al cambiar de escenario;
     - los escenarios van en `escenarios.tsx` del propio vídeo, dibujados con cajas y texturas pintadas;
     - personajes con trajes distintos para que se reconozcan;
     - el protagonista siempre con el mismo traje.
   - **Pieza por pieza:** un solo escenario y cámara con `recorrido()`.
5. **Revisión:** saca fotogramas sueltos (`npx remotion still src/index.ts <video> out/prueba.jpg --frame=N`) y míralos antes de renderizar entero. Después `npm run render -- <video>` y que la persona lo vea con la voz de borrador.
6. **Voz final**, solo cuando la persona apruebe el borrador:
   - **ElevenLabs:** primero sin `--confirmo` para ver cuántos caracteres gasta. Pregúntale y solo entonces ejecútalo con `--confirmo`.
   - **Chatterbox:** gratis, pero lento en computadores sin tarjeta gráfica. Avísale cuánto puede tardar.
7. **Render final** y revisión otra vez.

## Reglas

- **Pide permiso antes de:**
  - instalar cualquier programa;
  - gastar créditos de un servicio de pago;
  - borrar archivos;
  - publicar algo.
- **Secretos** (claves de ElevenLabs) solo en `.env`. Nunca en el código ni en un mensaje.
- **Solo la voz de la propia persona.** No clones ni imites la voz de nadie más, aunque te lo pida.
- **Nada de contenido de plantilla repetida.** YouTube puede quitar la monetización de **todo el canal** si los vídeos parecen hechos en serie. Cada vídeo necesita:
  - un tema nuevo;
  - un escenario nuevo (no reutilices el de otro vídeo);
  - colores y rótulos propios;
  - algo que aporte la persona (su explicación, su ejemplo, su humor).
- **Datos verdaderos.** Si el guion dice un dato, anota de dónde sale (enlace) al final del guion. No inventes cifras.
- **Sin marcas ni logotipos de otros** en las escenas, salvo que la persona tenga permiso.
- Los audios del borrador nunca se publican.

## Cosas que fallan a menudo

- **«No encuentro "…" en la narración»:** la frase de `en()` no está en el guion tal cual, o el guion cambió. Se ignoran mayúsculas, tildes y signos.
- **Falta la voz:** genera primero `npm run voz:borrador -- <video>`.
- **En vertical** el encuadre es estrecho. Usa `fov` de 45-50 y deja unos 4 metros entre la cámara y el personaje. Si un personaje sale cortado, aleja la cámara o centra la mirada (`mira`) entre él y lo que tiene al lado.
- **Revisa todas las tomas de una vez:** renderiza a media resolución (`npx remotion render src/index.ts <video> out/prueba.mp4 --scale=0.5`) y haz una hoja de fotogramas (`ffmpeg -i out/prueba.mp4 -vf "fps=0.5,scale=180:320,tile=10x3" -frames:v 1 out/hoja.jpg`). Mírala antes de enseñársela a la persona.
- **No copies a otro canal:** no uses sus personajes, escenarios ni guiones. Aprender su forma de contar (ritmo, cámara, subtítulos) está bien; copiar su vídeo no.
