// Tomas: el formato «historia». El vídeo se corta en tomas cortas (1-3 segundos); cada una empieza en una
// frase de la voz, tiene su escenario y su movimiento de cámara. La cámara nunca se queda quieta.
import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from "remotion";
import { Encuadre, Lienzo, V3 } from "./lienzo";
import { mezcla, suave } from "./tiempo";

/** Movimiento de cámara: dónde está en cada momento t de la toma (t va de 0 a 1). */
export type Movimiento = (t: number) => Encuadre;

export type Toma = {
  /** fotograma en que empieza (normalmente en("frase")) */
  desde: number;
  /** color de fondo del mundo (cielo o negro) */
  cielo?: string;
  /** luz general: 1 normal, menos para noche */
  luz?: number;
  camara: Movimiento;
  /** cómo entra: corte seco o barrido rápido (latigazo) desde un lado */
  entrada?: "corte" | "latigo";
  /** el escenario y los personajes; f = fotograma dentro de la toma, dura = duración de la toma */
  escena: (f: number, dura: number) => React.ReactNode;
};

const mezclaV = (a: V3, b: V3, t: number): V3 => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];
const curva = Easing.out(Easing.cubic);

/** De un encuadre a otro (con una curva que frena al final). */
export const mueve = (a: Encuadre, b: Encuadre): Movimiento => (t) => {
  const k = curva(t);
  return { pos: mezclaV(a.pos, b.pos, k), mira: mezclaV(a.mira, b.mira, k), fov: mezcla(a.fov ?? 40, b.fov ?? 40, k) };
};

/** Se acerca a `mira` desde `desde`: recorre la fracción `cuanto` de la distancia. */
export const empuja = (desde: V3, mira: V3, cuanto = 0.3, fov = 40): Movimiento =>
  mueve({ pos: desde, mira, fov }, { pos: mezclaV(desde, mira, cuanto), mira, fov });

/** Se aleja de `mira` hasta `hasta`, empezando cerca. */
export const aleja = (hasta: V3, mira: V3, cuanto = 0.35, fov = 40): Movimiento =>
  mueve({ pos: mezclaV(hasta, mira, cuanto), mira, fov }, { pos: hasta, mira, fov });

/** Gira alrededor de `mira` a una distancia y altura fijas, del ángulo a0 al a1 (grados; 0 = de frente, desde +z). */
export const orbita = (mira: V3, distancia: number, altura: number, a0: number, a1: number, fov = 40): Movimiento => (t) => {
  const a = ((a0 + (a1 - a0) * curva(t)) * Math.PI) / 180;
  return { pos: [mira[0] + Math.sin(a) * distancia, altura, mira[2] + Math.cos(a) * distancia], mira, fov };
};

/** Desliza la cámara de lado (travelling) mirando siempre en la misma dirección. */
export const desliza = (desde: V3, hasta: V3, direccion: V3, fov = 40): Movimiento =>
  mueve(
    { pos: desde, mira: [desde[0] + direccion[0], desde[1] + direccion[1], desde[2] + direccion[2]], fov },
    { pos: hasta, mira: [hasta[0] + direccion[0], hasta[1] + direccion[1], hasta[2] + direccion[2]], fov },
  );

const LATIGO = 8;

/** Pinta la toma que toca en cada fotograma, con un solo lienzo 3D. */
export const Tomas: React.FC<{ lista: Toma[] }> = ({ lista }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const orden = [...lista].sort((a, b) => a.desde - b.desde);
  let k = orden.findIndex((t, i) => f >= t.desde && (i === orden.length - 1 || f < orden[i + 1].desde));
  if (k < 0) k = 0;
  const toma = orden[k];
  const dura = (k < orden.length - 1 ? orden[k + 1].desde : durationInFrames) - toma.desde;
  const local = Math.max(0, f - toma.desde);
  let encuadre = toma.camara(Math.min(1, local / Math.max(1, dura)));

  // latigazo: los primeros fotogramas la cámara llega girando desde un lado, con desenfoque
  let desenfoque = 0;
  if (toma.entrada === "latigo" && local < LATIGO) {
    const e = 1 - suave(local, 0, LATIGO, Easing.out(Easing.cubic));
    const [px, , pz] = encuadre.pos;
    const [mx, my, mz] = encuadre.mira;
    const a = e * 0.9;
    const dx = mx - px;
    const dz = mz - pz;
    encuadre = { ...encuadre, mira: [px + dx * Math.cos(a) - dz * Math.sin(a), my, pz + dx * Math.sin(a) + dz * Math.cos(a)] };
    desenfoque = e * 14;
  }

  return (
    <AbsoluteFill style={{ filter: desenfoque > 0.3 ? `blur(${desenfoque}px)` : undefined }}>
      <Lienzo encuadre={encuadre} cielo={toma.cielo ?? "#9fc9e8"} luz={toma.luz}>
        <group key={k}>{toma.escena(local, dura)}</group>
      </Lienzo>
    </AbsoluteFill>
  );
};
