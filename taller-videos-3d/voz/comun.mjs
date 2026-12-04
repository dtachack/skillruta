// Lo que comparten las tres voces (borrador, ElevenLabs y Chatterbox):
// leer la narración del guion, aplicar el diccionario de pronunciación sin perder la pista
// de cada palabra, y dejar en public/voces/<video>/ el audio y el tiempo de cada palabra.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));

export const argumentos = () => {
  const a = process.argv.slice(2);
  const opcion = (nombre, porDefecto = null) => (a.includes(nombre) ? a[a.indexOf(nombre) + 1] : porDefecto);
  const conValor = new Set(['--voz', '--ritmo', '--velocidad', '--ref', '--pausa', '--exageracion', '--cfg']);
  const sueltos = a.filter((x, i) => !x.startsWith('--') && !conValor.has(a[i - 1]));
  return { video: sueltos[0], opcion, tiene: (n) => a.includes(n) };
};

export const salir = (mensaje) => {
  console.error(mensaje);
  process.exit(1);
};

/** Texto de la sección «## Narración» de guiones/<video>.md, en una sola línea. */
export const leerNarracion = (video) => {
  if (!video) salir('Falta el nombre del vídeo. Ejemplo: npm run voz:borrador -- computadora');
  const ruta = join(RAIZ, 'guiones', `${video}.md`);
  if (!existsSync(ruta)) salir(`No existe ${ruta}`);
  const md = readFileSync(ruta, 'utf8');
  const m = md.match(/^## Narración[^\n]*\n([\s\S]*?)(?=\n## |(?![\s\S]))/m);
  if (!m || !m[1].trim()) salir(`El guion ${ruta} no tiene una sección «## Narración» con texto.`);
  return m[1].replace(/\s+/g, ' ').trim();
};

export const leerEnv = () => {
  const ruta = join(RAIZ, '.env');
  if (!existsSync(ruta)) return {};
  return Object.fromEntries(
    readFileSync(ruta, 'utf8')
      .split('\n')
      .filter((l) => /^[A-Z0-9_]+=/.test(l))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')]),
  );
};

const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Aplica voz/pronunciacion.json palabra por palabra.
 * Devuelve el texto que se le manda a la voz y, para cada palabra del guion, en qué caracteres de ese texto quedó.
 */
export const preparar = (texto, archivo = 'pronunciacion.json') => {
  const dic = JSON.parse(readFileSync(join(RAIZ, 'voz', archivo), 'utf8'));
  const reglas = Object.entries(dic).filter(([k]) => !k.startsWith('_'));
  const palabras = texto.split(' ');
  let hablado = '';
  const rangos = [];
  for (const p of palabras) {
    const dicha = reglas.reduce((acc, [de, a]) => acc.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapar(de)}(?![\\p{L}\\p{N}])`, 'gu'), a), p);
    if (hablado) hablado += ' ';
    rangos.push([hablado.length, hablado.length + dicha.length]);
    hablado += dicha;
  }
  return { palabras, rangos, hablado };
};

/** Frases del texto hablado (para generar y medir la voz frase a frase), con su posición. */
export const frases = (hablado, maximo = 220) => {
  const trozos = [];
  const re = /[^.!?…:]+[.!?…:]*\s*/g;
  let m;
  while ((m = re.exec(hablado))) {
    const texto = m[0].trim();
    if (!texto) continue;
    const a = m.index + m[0].indexOf(texto);
    const ultimo = trozos.at(-1);
    // junta frases muy cortas con la anterior
    if (ultimo && ultimo.texto.length < 40 && ultimo.texto.length + texto.length + 1 <= maximo) {
      ultimo.texto = hablado.slice(ultimo.a, a + texto.length);
      ultimo.b = a + texto.length;
    } else {
      trozos.push({ texto, a, b: a + texto.length });
    }
  }
  return trozos;
};

// Peso de cada carácter dentro de una frase: los signos de pausa cuentan más que una letra.
const peso = (c) => (/[.:;?!…]/.test(c) ? 5 : c === ',' ? 3 : 1);

/**
 * Tiempo de inicio y fin de cada carácter del texto hablado cuando se conoce la duración de cada frase
 * (borrador y Chatterbox). Dentro de una frase se reparte según el peso de cada carácter.
 */
export const tiemposPorFrases = (hablado, trozos, duraciones, pausa) => {
  const inicios = new Array(hablado.length).fill(0);
  const fines = new Array(hablado.length).fill(0);
  let t = 0;
  let ultimo = 0;
  trozos.forEach((tr, k) => {
    for (let c = ultimo; c < tr.a; c++) {
      inicios[c] = t;
      fines[c] = t;
    }
    const letras = [...hablado.slice(tr.a, tr.b)];
    const total = letras.reduce((s, c) => s + peso(c), 0);
    let x = t;
    let c = tr.a;
    for (const letra of letras) {
      const d = (peso(letra) / total) * duraciones[k];
      for (let u = 0; u < letra.length; u++) {
        inicios[c] = x;
        fines[c] = x + d;
        c++;
      }
      x += d;
    }
    t += duraciones[k] + (k < trozos.length - 1 ? pausa : 0);
    ultimo = tr.b;
  });
  return { inicios, fines };
};

/** De tiempos por carácter (del texto hablado) a tiempos por palabra (del guion). */
export const palabrasConTiempo = ({ palabras, rangos }, inicios, fines, ritmo = 1) =>
  palabras.map((t, k) => {
    const [a, b] = rangos[k];
    const i = inicios[Math.min(a, inicios.length - 1)] ?? 0;
    const f = fines[Math.max(a, Math.min(b - 1, fines.length - 1))] ?? i;
    return { t, i: +(i / ritmo).toFixed(3), f: +(f / ritmo).toFixed(3) };
  });

export const duracion = (archivo) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', archivo]).toString());

export const hayFfmpeg = () => {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

/** Convierte a mp3 (y acelera si ritmo ≠ 1, sin cambiar el tono) y guarda las palabras. */
export const guardar = ({ video, entrada, ritmo, palabras, motor }) => {
  const carpeta = join(RAIZ, 'public', 'voces', video);
  mkdirSync(carpeta, { recursive: true });
  const mp3 = join(carpeta, 'narracion.mp3');
  const filtro = ritmo !== 1 ? ['-filter:a', `atempo=${ritmo}`] : [];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', entrada, ...filtro, '-ar', '44100', '-b:a', '192k', mp3]);
  const segundos = duracion(mp3);
  writeFileSync(join(carpeta, 'palabras.json'), JSON.stringify({ video, motor, ritmo, duracion: +segundos.toFixed(3), palabras }, null, 1));
  console.log(`Listo: public/voces/${video}/ · ${segundos.toFixed(1)} s · ${palabras.length} palabras · ${motor}`);
};
