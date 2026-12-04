// Rótulos en 2D encima del 3D. Cada vídeo puede traer su propio estilo; aquí va uno sencillo por defecto.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { fijo } from "./tiempo";

export type Rotulo = { texto: string; desde: number; hasta: number; grande?: boolean };
/** e = entrada (0→1), s = salida (0→1) */
export type EstiloRotulo = React.FC<{ r: Rotulo; e: number; s: number }>;

/** Achica la letra si el texto es largo, para que quepa en el ancho. */
export const tamano = (texto: string, base: number, maxLetras: number) =>
  texto.length > maxLetras ? Math.round((base * maxLetras) / texto.length) : base;

export const EtiquetaSimple: EstiloRotulo = ({ r, e, s }) => {
  const grande = r.grande ?? false;
  return (
    <div
      style={{
        position: "absolute",
        top: grande ? 150 : 190,
        left: 70,
        right: 70,
        display: "flex",
        justifyContent: "center",
        opacity: 1 - s,
        transform: `translateY(${(1 - e) * -40}px) scale(${0.85 + 0.15 * e})`,
      }}
    >
      <div
        style={{
          background: "#111827",
          color: "#fefce8",
          borderRadius: 28,
          padding: grande ? "26px 40px" : "18px 34px",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          fontWeight: 800,
          fontSize: tamano(r.texto, grande ? 76 : 60, grande ? 44 : 30),
          lineHeight: 1.1,
          textAlign: "center",
          boxShadow: "0 14px 0 #facc15",
        }}
      >
        {r.texto}
      </div>
    </div>
  );
};

/**
 * Pinta el rótulo que toca en cada fotograma.
 * `yaPuesto`: los rótulos que empiezan antes de ese fotograma aparecen ya enteros (el del primer fotograma, por el bucle).
 */
export const Rotulos: React.FC<{ lista: Rotulo[]; Estilo?: EstiloRotulo; yaPuesto?: number }> = ({ lista, Estilo = EtiquetaSimple, yaPuesto = 1 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {lista.map((r, k) => {
        if (f < r.desde || f >= r.hasta) return null;
        const e = r.desde < yaPuesto ? 1 : interpolate(f, [r.desde, r.desde + 8], [0, 1], { ...fijo, easing: Easing.out(Easing.back(1.5)) });
        const s = interpolate(f, [r.hasta - 6, r.hasta], [0, 1], fijo);
        return <Estilo key={k} r={r} e={e} s={s} />;
      })}
    </AbsoluteFill>
  );
};
