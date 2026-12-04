#!/usr/bin/env node
// Borrador GRATIS con la voz de tu computadora: sirve para revisar el ritmo y la animación
// antes de gastar nada. Nunca se publica.
// Uso: npm run voz:borrador -- <video> [--voz Paulina] [--ritmo 1]
//   Mac: usa `say` (voces en Ajustes → Accesibilidad → Contenido leído).
//   Windows: usa la voz de Windows (System.Speech).
//   Linux: usa espeak-ng.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { RAIZ, argumentos, duracion, frases, guardar, hayFfmpeg, leerNarracion, palabrasConTiempo, preparar, salir, tiemposPorFrases } from './comun.mjs';

const { video, opcion } = argumentos();
if (!hayFfmpeg()) salir('Falta FFmpeg. Pídele a Claude que lo instale (o mira el README).');
const texto = leerNarracion(video);
const ritmo = Number(opcion('--ritmo', '1'));
const PAUSA = 0.25; // segundos entre frases

const prep = preparar(texto);
// «[pausa 6]» en la narración = seis segundos de silencio (por ejemplo, para que suene otro audio encima).
const MARCA = /\[pausa (\d+(?:[.,]\d+)?)\]/g;
const trozos = [];
let desde = 0;
for (const m of prep.hablado.matchAll(MARCA)) {
  trozos.push(...frases(prep.hablado.slice(desde, m.index)).map((t) => ({ ...t, a: t.a + desde, b: t.b + desde })));
  trozos.push({ texto: m[0], a: m.index, b: m.index + m[0].length, silencio: Number(m[1].replace(',', '.')) });
  desde = m.index + m[0].length;
}
trozos.push(...frases(prep.hablado.slice(desde)).map((t) => ({ ...t, a: t.a + desde, b: t.b + desde })));
const tmp = join(RAIZ, 'voz', 'tmp', `${video}-borrador`);
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

// Mac: la voz pedida con --voz o la primera voz en español instalada (Paulina, Mónica, Jorge…).
const vozMac = () => {
  if (opcion('--voz')) return opcion('--voz');
  const voces = execFileSync('say', ['-v', '?']).toString().split('\n');
  const es = voces.filter((l) => /\bes[_-]/.test(l)).map((l) => l.split(/\s{2,}/)[0].trim());
  if (!es.length) salir('No hay voces en español en este Mac. Añade una en Ajustes del Sistema → Accesibilidad → Contenido leído → Voz del sistema → Gestionar voces.');
  return es.find((n) => /Paulina/.test(n)) ?? es.find((n) => /Mónica|Monica|Juan|Jorge/.test(n)) ?? es[0];
};

// Windows: la voz pedida con --voz o la primera voz en español instalada (Sabina, Helena, Raúl…).
const comillas = (t) => `'${t.replace(/'/g, "''")}'`;
const vozWindows = opcion('--voz');

const decir = (frase, salida) => {
  if (process.platform === 'darwin') {
    execFileSync('say', ['-v', VOZ_MAC, '-o', salida + '.aiff', frase]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', salida + '.aiff', '-ar', '44100', '-ac', '1', salida]);
  } else if (process.platform === 'win32') {
    const txt = salida + '.txt';
    writeFileSync(txt, frase, 'utf8');
    const elegir = vozWindows
      ? `$s.SelectVoice(${comillas(vozWindows)});`
      : `$v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'es*' } | Select-Object -First 1; if (-not $v) { Write-Error 'SIN_VOZ_ES'; exit 3 }; $s.SelectVoice($v.VoiceInfo.Name);`;
    const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; ${elegir} $s.SetOutputToWaveFile(${comillas(salida + '.raw.wav')}); $s.Speak([IO.File]::ReadAllText(${comillas(txt)}, [Text.Encoding]::UTF8)); $s.Dispose()`;
    try {
      execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], { stdio: ['ignore', 'ignore', 'pipe'] });
    } catch (e) {
      if (String(e.stderr).includes('SIN_VOZ_ES')) {
        salir('No hay voces en español en Windows. Añade una en Configuración → Hora e idioma → Voz → Agregar voces (por ejemplo, Español (México)).');
      }
      throw e;
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', salida + '.raw.wav', '-ar', '44100', '-ac', '1', salida]);
  } else {
    execFileSync('espeak-ng', ['-v', 'es-419', '-w', salida + '.raw.wav', frase]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', salida + '.raw.wav', '-ar', '44100', '-ac', '1', salida]);
  }
};

const VOZ_MAC = process.platform === 'darwin' ? vozMac() : null;
if (VOZ_MAC) console.log(`Voz de borrador: ${VOZ_MAC}`);

// en la lista de FFmpeg, rutas con barras normales (en Windows también funcionan)
const ruta = (p) => p.replace(/\\/g, '/').replace(/'/g, "'\\''");

const silencio = join(tmp, 'pausa.wav');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `anullsrc=r=44100:cl=mono`, '-t', String(PAUSA), silencio]);

const lista = [];
const duraciones = [];
trozos.forEach((tr, k) => {
  const wav = join(tmp, `frase-${String(k).padStart(3, '0')}.wav`);
  if (tr.silencio) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(tr.silencio), wav]);
  } else {
    decir(tr.texto, wav);
  }
  duraciones.push(duracion(wav));
  lista.push(`file '${ruta(wav)}'`);
  if (k < trozos.length - 1) lista.push(`file '${ruta(silencio)}'`);
});
writeFileSync(join(tmp, 'lista.txt'), lista.join('\n'));
const unido = join(tmp, 'unido.wav');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'lista.txt'), '-c', 'copy', unido]);

const { inicios, fines } = tiemposPorFrases(prep.hablado, trozos, duraciones, PAUSA);
guardar({ video, entrada: unido, ritmo, palabras: palabrasConTiempo(prep, inicios, fines, ritmo), motor: `borrador (${process.platform})` });
rmSync(tmp, { recursive: true, force: true });
