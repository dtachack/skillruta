#!/usr/bin/env node
// Tu voz GRATIS y en tu computadora, con Chatterbox (Resemble AI, licencia MIT).
// Clona tu voz a partir de una grabación corta tuya (voz/mi-voz.wav: 10-20 segundos, sala callada).
// Solo tu propia voz: nunca la de otra persona.
// Uso: npm run voz:chatterbox -- <video> [--ref voz/mi-voz.wav] [--ritmo 1] [--exageracion 0.5] [--cfg 0.5] [--pausa 0.3]
// Antes, una sola vez: python3 -m venv .venv-voz && .venv-voz/bin/pip install -r voz/chatterbox/requisitos.txt
// En Windows el Python del entorno está en .venv-voz\Scripts\python.exe
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { RAIZ, argumentos, frases, guardar, hayFfmpeg, leerNarracion, palabrasConTiempo, preparar, salir, tiemposPorFrases } from './comun.mjs';

const { video, opcion } = argumentos();
if (!hayFfmpeg()) salir('Falta FFmpeg. Pídele a Claude que lo instale (o mira el README).');
const texto = leerNarracion(video);
const ritmo = Number(opcion('--ritmo', '1'));
const pausa = Number(opcion('--pausa', '0.3'));
const ref = join(RAIZ, opcion('--ref', 'voz/mi-voz.wav'));
if (!existsSync(ref)) salir(`No encuentro tu grabación de referencia: ${ref}`);

const python = join(RAIZ, '.venv-voz', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
if (!existsSync(python)) salir('Falta el entorno de Python de Chatterbox. Mira el paso «Voz gratis» del README.');

const prep = preparar(texto);
const trozos = frases(prep.hablado);
const tmp = join(RAIZ, 'voz', 'tmp');
mkdirSync(tmp, { recursive: true });
const pedido = join(tmp, `${video}-chatterbox.json`);
const wav = join(tmp, `${video}-chatterbox.wav`);
writeFileSync(
  pedido,
  JSON.stringify({
    frases: trozos.map((t) => t.texto),
    ref,
    salida: wav,
    pausa,
    exageracion: Number(opcion('--exageracion', '0.5')),
    cfg: Number(opcion('--cfg', '0.5')),
  }),
);
console.log(`Generando ${trozos.length} frases con Chatterbox (en un Mac puede tardar varios minutos)…`);
execFileSync(python, [join(RAIZ, 'voz', 'chatterbox', 'generar.py'), pedido], { stdio: 'inherit' });

const { duraciones } = JSON.parse(readFileSync(wav + '.json', 'utf8'));
const { inicios, fines } = tiemposPorFrases(prep.hablado, trozos, duraciones, pausa);
guardar({ video, entrada: wav, ritmo, palabras: palabrasConTiempo(prep, inicios, fines, ritmo), motor: 'chatterbox' });
