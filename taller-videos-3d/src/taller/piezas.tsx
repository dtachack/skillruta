// Piezas que se arman: el formato «pieza por pieza».
// El vídeo empieza con todo armado, en `desarma` se queda solo la pieza base, cada pieza vuelve
// en la palabra que la nombra y en `rearma` aparece todo otra vez (el final empalma con el principio: bucle).
import React from "react";
import { Easing } from "remotion";
import { Plano, V3 } from "./lienzo";
import { rebote, suave } from "./tiempo";

export type Montaje = { desarma: number; rearma: number };

/**
 * Cuánto se ve una pieza (0 = nada, 1 = entera; puede pasarse un poco al rebotar).
 * `llega` es el fotograma en que la nombra la voz. Si llega antes de `desarma`, es la pieza base y está siempre.
 */
export const presencia = (f: number, llega: number, m: Montaje, dura = 14) => {
  if (llega <= m.desarma) return 1;
  if (f < m.desarma) return 1 - suave(f, m.desarma - 10, m.desarma, Easing.in(Easing.cubic));
  return Math.max(rebote(f, llega, dura), rebote(f, m.rearma, dura));
};

/** ¿Se ve el sistema completo? (al principio y al final) */
export const armado = (f: number, m: Montaje) => f < m.desarma || f >= m.rearma;

/** Grupo que entra cayendo desde arriba y creciendo según `s` (lo que devuelve presencia). */
export const Pieza: React.FC<{ s: number; pos?: V3; giro?: V3; caida?: number; children: React.ReactNode }> = ({ s, pos = [0, 0, 0], giro = [0, 0, 0], caida = 0.6, children }) => {
  if (s <= 0.001) return null;
  const k = Math.min(1, s);
  return (
    <group position={[pos[0], pos[1] + (1 - k) * caida, pos[2]]} rotation={giro} scale={s}>
      {children}
    </group>
  );
};

/** Sombra redonda en el suelo, para que las piezas no floten. */
export const Sombra: React.FC<{ radio: number; pos?: V3; fuerza?: number; estira?: [number, number] }> = ({ radio, pos = [0, 0, 0], fuerza = 0.2, estira = [1, 1] }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pos[0], pos[1] + 0.004, pos[2]]} scale={[estira[0], estira[1], 1]}>
    <circleGeometry args={[radio, 40]} />
    <Plano color="#000000" vidrio={fuerza} />
  </mesh>
);

/** Caja con esquinas rectas: la pieza más útil. */
export const Caja: React.FC<{ tam: V3; pos?: V3; giro?: V3; children: React.ReactNode }> = ({ tam, pos = [0, 0, 0], giro = [0, 0, 0], children }) => (
  <mesh position={pos} rotation={giro}>
    <boxGeometry args={tam} />
    {children}
  </mesh>
);
