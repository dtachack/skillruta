// Curvas de tiempo. Todo en el vídeo se calcula a partir del fotograma actual:
// nada se anima solo, así el render siempre sale igual.
import { Easing, interpolate } from "remotion";

export const fijo = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Va de 0 a 1 entre los fotogramas a y b, con una curva suave. */
export const suave = (f: number, a: number, b: number, curva = Easing.inOut(Easing.cubic)) =>
  b <= a ? (f >= b ? 1 : 0) : interpolate(f, [a, b], [0, 1], { ...fijo, easing: curva });

/** Entrada con rebote: 0 antes de `desde`, llega a 1 en `dura` fotogramas pasándose un poco. */
export const rebote = (f: number, desde: number, dura = 14) =>
  f < desde ? 0 : Easing.out(Easing.back(1.6))(Math.min(1, (f - desde) / dura));

/** ¿Está el fotograma entre a (incluido) y b (excluido)? */
export const entre = (f: number, a: number, b: number) => f >= a && f < b;

/** Mezcla dos números. */
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;

/** Número pseudoaleatorio fijo entre 0 y 1 (el mismo en cada render). */
export const azar = (semilla: number) => {
  const x = Math.sin(semilla * 91.17 + 13.3) * 24634.6345;
  return x - Math.floor(x);
};
