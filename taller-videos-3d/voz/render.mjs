#!/usr/bin/env node
// Renderiza un vídeo vertical a out/<video>.mp4
// Uso: npm run render -- <video>
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, argumentos, salir } from './comun.mjs';

const { video } = argumentos();
if (!video) salir('Uso: npm run render -- <video>');
if (!existsSync(join(RAIZ, 'public', 'voces', video, 'palabras.json'))) salir(`Primero genera la voz: npm run voz:borrador -- ${video}`);
execFileSync('npx', ['remotion', 'render', 'src/index.ts', video, `out/${video}.mp4`, '--concurrency=2'], { cwd: RAIZ, stdio: 'inherit', shell: process.platform === 'win32' });
console.log(`Listo: out/${video}.mp4`);
