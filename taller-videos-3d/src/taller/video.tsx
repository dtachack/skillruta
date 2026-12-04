// Cómo se registra un vídeo: formato vertical, voz y duración sacada de la propia narración.
import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { ConVoz, Narracion, cargarNarracion } from "./voz";
import { Subtitulos } from "./subtitulos";

export const FPS = 30;
export const ANCHO = 1080;
export const ALTO = 1920;

export type PropsVideo = { video: string; cola: number; narracion?: Narracion };

/** Envuelve la escena: pone la voz y deja que la escena lea los tiempos con useVoz(). */
export const VideoTaller: React.FC<{ narracion: Narracion; subtitulos?: boolean; children: React.ReactNode }> = ({ narracion, subtitulos, children }) => (
  <ConVoz narracion={narracion}>
    <AbsoluteFill style={{ background: "#000" }}>
      {children}
      {subtitulos ? <Subtitulos /> : null}
      <Audio src={staticFile(`voces/${narracion.video}/narracion.mp3`)} />
    </AbsoluteFill>
  </ConVoz>
);

// La duración es la de la voz más una cola corta, para que el bucle respire.
const medir: CalculateMetadataFunction<PropsVideo> = async ({ props }) => {
  const narracion = await cargarNarracion(props.video);
  return { durationInFrames: Math.ceil((narracion.duracion + props.cola) * FPS), props: { ...props, narracion } };
};

export type DefVideo = {
  /** id de la composición, el mismo que el nombre de la carpeta de la voz */
  id: string;
  Escena: React.FC;
  /** segundos extra después de la última palabra */
  cola?: number;
  /** subtítulos quemados, una o dos palabras a la vez (como en los Shorts de historias). Por defecto, no. */
  subtitulos?: boolean;
  /** vertical (1080×1920, Shorts) o horizontal (1920×1080, vídeos largos). Por defecto, vertical. */
  formato?: "vertical" | "horizontal";
};

/** Registra un vídeo en el estudio de Remotion. */
export const Registrar: React.FC<{ def: DefVideo }> = ({ def }) => {
  const Componente: React.FC<PropsVideo> = ({ narracion }) =>
    narracion ? (
      <VideoTaller narracion={narracion} subtitulos={def.subtitulos}>
        <def.Escena />
      </VideoTaller>
    ) : null;
  return (
    <Composition
      id={def.id}
      component={Componente}
      width={def.formato === "horizontal" ? ALTO : ANCHO}
      height={def.formato === "horizontal" ? ANCHO : ALTO}
      fps={FPS}
      durationInFrames={FPS * 10}
      defaultProps={{ video: def.id, cola: def.cola ?? 0.4 }}
      calculateMetadata={medir}
    />
  );
};
