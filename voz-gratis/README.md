# Voz gratis con Chatterbox

Un portal que corre en tu computador. Subes o grabas unos segundos de **tu** voz, escribes un texto y el portal lo lee con esa voz. No pagas suscripción y no se sube nada a internet: solo la primera vez se descarga el modelo, unos 3 GB.

Usa **Chatterbox Multilingual**, un modelo abierto de Resemble AI con licencia MIT que habla español. Ojo: desde agosto de 2026 es investigación retirada. Sigue abierto y funciona, pero ya nadie lo actualiza.

## Qué necesitas

- Un computador con Mac (M1 o más nuevo), Windows o Linux. Con tarjeta gráfica NVIDIA va mucho más rápido.
- **Python entre el 3.10 y el 3.13** (el 3.11 es el más probado). Si no sabes instalarlo, abre esta carpeta con Claude Code y pídeselo.
- Unos 5 GB libres en el disco.

## Empezar

- **Mac o Linux:** abre una terminal en esta carpeta y escribe `./iniciar.sh`.
- **Windows:** doble clic en `iniciar.bat`.

La primera vez instala todo, y tarda varios minutos. Después se abre solo **http://localhost:7860**. Ahí sigues tres pasos:

1. **Tu voz de referencia:** sube un audio de 10 a 20 segundos, o grábalo ahí mismo. Que sea en un cuarto callado y hablando como hablas en tus videos.
2. **El texto:** escribe lo que quieres que diga. Los números, mejor en palabras.
3. **Generar:** escúchalo y descárgalo. Los audios quedan en la carpeta `audios/`.

### Ajustes

| Ajuste | Qué hace |
|---|---|
| **Emoción** (`exaggeration`) | Con 0,5 suena natural. Si lo subes a 0,7 o más, suena más expresivo y más rápido. |
| **Ritmo y parecido** (`cfg_weight`) | Con 0,5 sirve para casi todo. Si tu voz de referencia es rápida o quieres más drama, bájalo a 0,3. |

Si el audio de referencia está en otro idioma que el texto, pon «Ritmo y parecido» en 0 para que no copie el acento.

## Cuánto tarda

Depende de tu computador:
- En un Mac con chip M, varios minutos por cada minuto de audio.
- Con una tarjeta NVIDIA, mucho menos.

El portal lee frase por frase y te va mostrando el porcentaje y cuánto falta. El tiempo se afina cuando termina la primera frase; mientras tanto dice «calculando».

## Para que suene más a ti

- **Tu referencia es lo que más pesa.** El modelo toma el acento de los primeros 6 segundos y el timbre de los primeros 10. Graba en un cuarto callado, cerca del micrófono y hablando como en tus videos. El portal le quita los silencios y le empareja el volumen solo.
- **Al grabar en el portal** se apagan los filtros del navegador (supresión de ruido y control de volumen), porque dejan la voz robotizada y el clon copia ese sonido.
- **En Mac** el portal usa la CPU: en nuestras pruebas fue el doble de rápida que la aceleración MPS, con la misma calidad. Para probar MPS: `DISPOSITIVO=mps ./iniciar.sh`.
- **No es ElevenLabs.** Es un modelo básico: a la primera no suena cien por ciento como tú.

## Si algo falla

El portal revisa la instalación al abrirse y, si algo falla, te dice en palabras qué pasó y qué hacer. El detalle técnico queda en la ventana de la terminal. Lo más común:

| Mensaje | Qué hacer |
|---|---|
| «Hay un problema con la instalación» | Cierra el portal, borra la carpeta `.venv` y vuelve a abrir `iniciar.sh` (o `iniciar.bat`). |
| «No se pudo descargar el modelo» | La primera vez necesitas internet: son unos 3 GB. |
| «Tu computador se quedó sin memoria» | Cierra programas pesados o genera el texto por partes. |
| «El puerto 7860 ya está ocupado» | El portal ya está abierto en otra ventana. Ciérrala, o usa `PUERTO=7861 ./iniciar.sh`. |
| «El portal se cerró o se cayó» | Vuelve a abrir `iniciar.sh` y recarga la página. |

Si no se arregla, abre la carpeta con Claude Code y pégale el mensaje de la terminal.

## Úsalo bien

- **Clona solo tu propia voz.** Clonar la de otra persona sin su permiso puede ser ilegal y te puede costar el canal.
- Cada audio que genera Chatterbox lleva una **marca de agua invisible** (Perth, de Resemble AI). Así se puede comprobar que es voz sintética.
- Si subes videos con voz generada que parezca una persona real diciendo algo que no dijo, YouTube te pide marcarlo como contenido alterado.

## Créditos

Elaborado por **Skillruta** (https://www.youtube.com/@skillruta). El tutorial completo está en el canal.

Chatterbox © 2025 Resemble AI, licencia MIT: https://github.com/resemble-ai/chatterbox. El código de este portal también es MIT (ver `LICENSE`).
La tipografía Outfit va con su licencia OFL (`marca/OFL-Outfit.txt`). El logo de Skillruta y la caricatura de `marca/` son de Skillruta y **no** entran en la licencia MIT: si reutilizas el portal, cámbialos por los tuyos.
