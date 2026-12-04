#!/usr/bin/env node
// Tu voz clonada en ElevenLabs (de pago). Gasta caracteres de tu plan, así que primero te dice cuántos
// y solo genera si vuelves a ejecutarlo con --confirmo.
// Uso: npm run voz:elevenlabs -- <video> [--ritmo 1] [--velocidad 1] [--confirmo]
// Necesita en .env: ELEVENLABS_API_KEY y ELEVENLABS_VOICE_ID (opcionales: ELEVENLABS_MODEL y ELEVENLABS_SPEED).
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { RAIZ, argumentos, duracion, frases, guardar, hayFfmpeg, leerEnv, leerNarracion, palabrasConTiempo, preparar, salir } from './comun.mjs';

const { video, opcion, tiene } = argumentos();
if (!hayFfmpeg()) salir('Falta FFmpeg. Pídele a Claude que lo instale (o mira el README).');
const texto = leerNarracion(video);
const ritmo = Number(opcion('--ritmo', '1'));
// Si hay un diccionario propio para ElevenLabs, se usa ese (tu voz clonada suele decir bien los nombres en inglés).
const prep = preparar(texto, existsSync(join(RAIZ, 'voz', 'pronunciacion-elevenlabs.json')) ? 'pronunciacion-elevenlabs.json' : 'pronunciacion.json');

console.log(`«${video}»: ${prep.hablado.length} caracteres de ElevenLabs.`);
if (!tiene('--confirmo')) {
  console.log('No se ha generado nada. Si estás de acuerdo con el gasto, vuelve a ejecutarlo con --confirmo');
  process.exit(0);
}

const env = { ...leerEnv(), ...process.env };
const clave = env.ELEVENLABS_API_KEY;
const vozId = env.ELEVENLABS_VOICE_ID;
if (!clave || !vozId) salir('Faltan ELEVENLABS_API_KEY o ELEVENLABS_VOICE_ID en el archivo .env (copia .env.example).');

// Los guiones largos se generan por partes (ElevenLabs limita el texto de cada petición).
// Cada parte lleva el final de la anterior y el principio de la siguiente, para que la entonación siga igual.
const velocidad = Number(opcion('--velocidad', env.ELEVENLABS_SPEED || '1'));
const partes = [];
for (const tr of frases(prep.hablado)) {
  const ultima = partes.at(-1);
  if (ultima && tr.b - ultima.a <= 1800) ultima.b = tr.b;
  else partes.push({ a: tr.a, b: tr.b });
}
const tmp = join(RAIZ, 'voz', 'tmp', `${video}-elevenlabs`);
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const PAUSA = 0.2;
const silencio = join(tmp, 'pausa.wav');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(PAUSA), silencio]);

const n = prep.hablado.length;
const inicios = new Array(n).fill(0);
const fines = new Array(n).fill(0);
const lista = [];
let t = 0;
for (const [k, parte] of partes.entries()) {
  const texto = prep.hablado.slice(parte.a, parte.b);
  const cuerpo = {
    text: texto,
    model_id: env.ELEVENLABS_MODEL || 'eleven_multilingual_v2',
    language_code: 'es',
    voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed: velocidad },
    previous_text: k > 0 ? prep.hablado.slice(Math.max(0, parte.a - 300), parte.a) : undefined,
    next_text: k < partes.length - 1 ? prep.hablado.slice(parte.b, parte.b + 300) : undefined,
  };
  const pedir = () =>
    fetch(`https://api.elevenlabs.io/v1/text-to-speech/${vozId}/with-timestamps?output_format=mp3_44100_192`, {
      method: 'POST',
      headers: { 'xi-api-key': clave, 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  let res = await pedir();
  if (res.status === 400) {
    // algunos modelos no aceptan el texto de contexto: se reintenta sin él
    delete cuerpo.previous_text;
    delete cuerpo.next_text;
    res = await pedir();
  }
  if (!res.ok) salir(`ElevenLabs respondió ${res.status} en la parte ${k + 1}: ${(await res.text()).slice(0, 300)}`);
  const datos = await res.json();
  const al = datos.alignment ?? datos.normalized_alignment;
  if (!al) salir('ElevenLabs no devolvió los tiempos de cada letra.');
  const mp3 = join(tmp, `parte-${String(k).padStart(2, '0')}.mp3`);
  const wav = mp3.replace('.mp3', '.wav');
  writeFileSync(mp3, Buffer.from(datos.audio_base64, 'base64'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3, '-ar', '44100', '-ac', '1', wav]);
  // Si ElevenLabs cambió algún carácter, se reparte en proporción para no desalinear las palabras.
  const largo = parte.b - parte.a;
  const escala = al.characters.length / largo;
  for (let c = 0; c < largo; c++) {
    const j = Math.min(al.characters.length - 1, Math.floor(c * escala));
    inicios[parte.a + c] = t + al.character_start_times_seconds[j];
    fines[parte.a + c] = t + al.character_end_times_seconds[j];
  }
  // los espacios entre partes toman el tiempo del final de la parte anterior
  for (let c = parte.b; c < (partes[k + 1]?.a ?? n); c++) {
    inicios[c] = fines[parte.b - 1];
    fines[c] = fines[parte.b - 1];
  }
  t += duracion(wav) + PAUSA;
  lista.push(`file '${wav.replace(/\\/g, '/')}'`, `file '${silencio.replace(/\\/g, '/')}'`);
  console.log(`Parte ${k + 1}/${partes.length} lista (${largo} caracteres)`);
}
writeFileSync(join(tmp, 'lista.txt'), lista.join('\n'));
const unido = join(tmp, 'unido.wav');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'lista.txt'), '-c', 'copy', unido]);
guardar({ video, entrada: unido, ritmo, palabras: palabrasConTiempo(prep, inicios, fines, ritmo), motor: 'elevenlabs' });
rmSync(tmp, { recursive: true, force: true });
