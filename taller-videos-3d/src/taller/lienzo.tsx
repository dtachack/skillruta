// El escenario 3D: lienzo, luces, cámara y materiales de dibujo animado (tres tonos de luz).
import React, { useMemo } from "react";
import { useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mezcla, suave } from "./tiempo";

export type V3 = [number, number, number];
/** Un encuadre: dónde está la cámara, a qué mira y cuánto abre (grados). */
export type Encuadre = { pos: V3; mira: V3; fov?: number };
/** Un punto del recorrido de la cámara: en el fotograma f, el encuadre e. */
export type Clave = { f: number; e: Encuadre };

const mezclaV = (a: V3, b: V3, t: number): V3 => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];

/** Encuadre en el fotograma f, pasando suavemente de una clave a la siguiente. */
export const recorrido = (claves: Clave[], f: number): Encuadre => {
  if (f <= claves[0].f) return claves[0].e;
  for (let k = 0; k < claves.length - 1; k++) {
    const a = claves[k];
    const b = claves[k + 1];
    if (f < b.f) {
      const t = suave(f, a.f, b.f);
      return { pos: mezclaV(a.e.pos, b.e.pos, t), mira: mezclaV(a.e.mira, b.e.mira, t), fov: mezcla(a.e.fov ?? 35, b.e.fov ?? 35, t) };
    }
  }
  return claves[claves.length - 1].e;
};

/** Coloca la cámara de la escena en el encuadre dado (se llama en cada fotograma). */
const Camara: React.FC<{ e: Encuadre }> = ({ e }) => {
  const camara = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camara.position.set(...e.pos);
  camara.fov = e.fov ?? 35;
  camara.near = 0.05;
  camara.far = 200;
  camara.lookAt(...e.mira);
  camara.updateProjectionMatrix();
  return null;
};

/** Lienzo 3D a pantalla completa. `luz` baja o sube todas las luces (apagones, noche). */
export const Lienzo: React.FC<{ encuadre: Encuadre; cielo: string; luz?: number; children: React.ReactNode }> = ({ encuadre, cielo, luz = 1, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.NoToneMapping }}>
      <color attach="background" args={[cielo]} />
      <Camara e={encuadre} />
      <ambientLight intensity={0.9 * luz} />
      <hemisphereLight args={["#fffaf0", "#5a6070", 0.5 * luz]} />
      <directionalLight position={[4, 8, 6]} intensity={1.4 * luz} />
      <directionalLight position={[-5, 4, -4]} intensity={0.3 * luz} color="#c8dcff" />
      {children}
    </ThreeCanvas>
  );
};

// Rampa de tres tonos: oscuro, medio y claro, sin degradados (aspecto de dibujo).
const rampa = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

/** Material de dibujo. `vidrio` < 1 lo vuelve transparente; `brilla` lo ilumina por dentro (pantallas, luces). */
export const Pintura: React.FC<{ color: string; vidrio?: number; brilla?: string; textura?: THREE.Texture | null }> = ({ color, vidrio = 1, brilla, textura }) => (
  <meshToonMaterial
    // three.js no recompila el material si cambia `transparent`: la key lo vuelve a crear
    key={vidrio < 1 ? "vidrio" : "opaco"}
    color={color}
    gradientMap={rampa}
    transparent={vidrio < 1}
    opacity={vidrio}
    depthWrite={vidrio >= 1}
    emissive={brilla ?? "#000000"}
    emissiveIntensity={brilla ? 0.9 : 0}
    map={textura ?? null}
  />
);

/** Material plano, sin luces: el color exacto (letreros, sombras, pantallas). */
export const Plano: React.FC<{ color: string; vidrio?: number; textura?: THREE.Texture | null }> = ({ color, vidrio = 1, textura }) => (
  <meshBasicMaterial key={vidrio < 1 ? "vidrio" : "opaco"} color={color} transparent={vidrio < 1} opacity={vidrio} depthWrite={vidrio >= 1} map={textura ?? null} toneMapped={false} />
);

/**
 * Textura pintada con el canvas 2D del navegador (letreros, pantallas, papel tapiz, madera). Se pinta una sola vez.
 * `repetir` = cuántas veces se repite a lo ancho y a lo alto (suelos, paredes).
 */
export const useDibujo = (clave: string, ancho: number, alto: number, pintar: (g: CanvasRenderingContext2D) => void, repetir?: [number, number]) =>
  useMemo(() => {
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    pintar(lienzo.getContext("2d")!);
    const t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repetir) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repetir[0], repetir[1]);
    }
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
