// Subtítulos quemados palabra a palabra, sacados del tiempo de cada palabra de la voz.
// Se juntan de a una o dos palabras cortas; cada grupo entra con un pequeño salto.
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { fijo } from "./tiempo";
import { Palabra, useVoz } from "./voz";

type Grupo = { texto: string; desde: number; hasta: number };

/** Agrupa palabras: hasta `maxPalabras` y `maxLetras`, y corta siempre después de un punto o una coma. */
export const agrupar = (palabras: Palabra[], fps: number, maxPalabras = 2, maxLetras = 13): Grupo[] => {
  const grupos: Grupo[] = [];
  let actual: Palabra[] = [];
  const cerrar = () => {
    if (!actual.length) return;
    grupos.push({ texto: actual.map((p) => p.t).join(" "), desde: Math.round(actual[0].i * fps), hasta: 0 });
    actual = [];
  };
  for (const p of palabras) {
    const largo = actual.map((x) => x.t).join(" ").length + p.t.length + 1;
    if (actual.length >= maxPalabras || (actual.length && largo > maxLetras)) cerrar();
    actual.push(p);
    if (/[.,;:!?…]$/.test(p.t)) cerrar();
  }
  cerrar();
  // cada grupo se queda hasta que llega el siguiente (o un segundo después de la última palabra)
  grupos.forEach((g, k) => {
    g.hasta = k < grupos.length - 1 ? grupos[k + 1].desde : g.desde + fps * 1.5;
  });
  return grupos;
};

export const Subtitulos: React.FC<{ alto?: number; tamano?: number; color?: string }> = ({ alto = 0.62, tamano = 124, color = "#ffffff" }) => {
  const f = useCurrentFrame();
  const { narracion, fps } = useVoz();
  const grupos = useMemo(() => agrupar(narracion.palabras, fps), [narracion, fps]);
  const g = grupos.find((x) => f >= x.desde && f < x.hasta);
  if (!g) return null;
  const e = interpolate(f, [g.desde, g.desde + 4], [0.7, 1], { ...fijo, easing: Easing.out(Easing.back(2)) });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: `${alto * 100}%`,
          left: 60,
          right: 60,
          textAlign: "center",
          transform: `translateY(-50%) scale(${e})`,
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          fontWeight: 900,
          fontSize: tamano,
          lineHeight: 1.05,
          color,
          WebkitTextStroke: `${Math.round(tamano * 0.17)}px #000`,
          paintOrder: "stroke fill",
          textShadow: "0 8px 0 rgba(0,0,0,0.45)",
          letterSpacing: -1,
        }}
      >
        {g.texto}
      </div>
    </AbsoluteFill>
  );
};
