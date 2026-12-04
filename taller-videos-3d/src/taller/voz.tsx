// La narración manda: cada pieza aparece en la palabra que la nombra.
// Las herramientas de voz/ (borrador, ElevenLabs o Chatterbox) dejan en public/voces/<video>/
// narracion.mp3 y palabras.json con el inicio y el fin de cada palabra del guion.
import React, { createContext, useContext, useMemo } from "react";
import { staticFile, useVideoConfig } from "remotion";

export type Palabra = { t: string; i: number; f: number };
export type Narracion = { video: string; duracion: number; palabras: Palabra[] };

export const cargarNarracion = async (video: string): Promise<Narracion> => {
  const res = await fetch(staticFile(`voces/${video}/palabras.json`));
  if (!res.ok) {
    throw new Error(`Falta la voz de «${video}». Genérala primero: npm run voz:borrador -- ${video}`);
  }
  return res.json();
};

/** Minúsculas, sin tildes ni signos: «¿Computadora?» → ["computadora"]. */
export const fichas = (texto: string) =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);

const Contexto = createContext<Narracion | null>(null);

export const ConVoz: React.FC<{ narracion: Narracion; children: React.ReactNode }> = ({ narracion, children }) => (
  <Contexto.Provider value={narracion}>{children}</Contexto.Provider>
);

export const useVoz = () => {
  const narracion = useContext(Contexto);
  const { fps } = useVideoConfig();
  if (!narracion) throw new Error("useVoz() tiene que ir dentro de <VideoTaller>");

  // todas las fichas seguidas, recordando de qué palabra viene cada una
  const plano = useMemo(
    () => narracion.palabras.flatMap((p, w) => fichas(p.t).map((t) => ({ t, w }))),
    [narracion],
  );

  // posición de la frase (la vez número `vez`, contando desde 0) dentro de las fichas
  const buscar = (frase: string, vez: number) => {
    const objetivo = fichas(frase);
    let vistas = 0;
    for (let k = 0; k + objetivo.length <= plano.length; k++) {
      if (objetivo.every((t, j) => plano[k + j].t === t)) {
        if (vistas === vez) return { desde: plano[k].w, hasta: plano[k + objetivo.length - 1].w };
        vistas++;
      }
    }
    throw new Error(`No encuentro «${frase}» (vez ${vez}) en la narración de «${narracion.video}»`);
  };

  /** Fotograma en que empieza la frase. */
  const en = (frase: string, vez = 0) => Math.round(narracion.palabras[buscar(frase, vez).desde].i * fps);

  /** Fotograma en que termina la frase. */
  const fin = (frase: string, vez = 0) => Math.round(narracion.palabras[buscar(frase, vez).hasta].f * fps);

  /** Fotograma en que empieza cada palabra de la frase (para que un título entre palabra a palabra con la voz). */
  const palabrasDe = (frase: string, vez = 0) => {
    const { desde, hasta } = buscar(frase, vez);
    return narracion.palabras.slice(desde, hasta + 1).map((p) => Math.round(p.i * fps));
  };

  /** ¿Está sonando una palabra en el fotograma f? Abre y cierra la boca: abierta en la primera parte de cada palabra. */
  const boca = (f: number) => {
    const s = f / fps;
    const p = narracion.palabras.find((w) => s >= w.i && s < w.f);
    if (!p) return false;
    return (s - p.i) / Math.max(0.05, p.f - p.i) < 0.65;
  };

  return { en, fin, palabrasDe, boca, fps, narracion, total: Math.round(narracion.duracion * fps) };
};
