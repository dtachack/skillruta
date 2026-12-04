// Escenarios del vídeo «El hombre que se robó la Mona Lisa», dibujados por código.
// Todo se arma con cajas, planos y texturas pintadas en canvas (madera, papel tapiz, piedra).
import React from "react";
import * as THREE from "three";
import { Pintura, Plano, V3, useDibujo } from "../../taller/lienzo";
import { pintarRetrato } from "../../taller/personaje";
import { azar } from "../../taller/tiempo";

// ---------- texturas ----------

const madera = (g: CanvasRenderingContext2D, base: string, veta: string) => {
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 8; k++) {
    const y = k * 32;
    g.fillStyle = k % 2 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.05)";
    g.fillRect(0, y, 256, 32);
    g.fillStyle = veta;
    g.fillRect(0, y, 256, 2);
    const corte = (azar(k + 3) * 200 + 28) | 0;
    g.fillRect(corte, y, 2, 32);
  }
};

const damasco = (g: CanvasRenderingContext2D, base: string, dibujo: string) => {
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = dibujo;
  const flor = (x: number, y: number) => {
    g.beginPath();
    g.moveTo(x, y - 22);
    g.quadraticCurveTo(x + 16, y, x, y + 22);
    g.quadraticCurveTo(x - 16, y, x, y - 22);
    g.fill();
    g.beginPath();
    g.arc(x, y, 5, 0, Math.PI * 2);
    g.fill();
  };
  flor(32, 32);
  flor(96, 96);
  flor(96, 32);
  flor(32, 96);
};

const piedra = (g: CanvasRenderingContext2D, base: string, junta: string) => {
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let f = 0; f < 4; f++) {
    for (let c = 0; c < 3; c++) {
      const x = c * 96 - (f % 2) * 48;
      g.fillStyle = `rgba(0,0,0,${0.03 + azar(f * 7 + c) * 0.06})`;
      g.fillRect(x, f * 64, 96, 64);
    }
    g.fillStyle = junta;
    g.fillRect(0, f * 64, 256, 3);
    for (let c = 0; c < 4; c++) g.fillRect(c * 96 - (f % 2) * 48, f * 64, 3, 64);
  }
};

const adoquines = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#6e6a66";
  g.fillRect(0, 0, 256, 256);
  for (let f = 0; f < 8; f++) {
    for (let c = 0; c < 8; c++) {
      const x = c * 32 + (f % 2) * 16;
      g.fillStyle = `hsl(30, 6%, ${50 + azar(f * 9 + c) * 14}%)`;
      g.beginPath();
      g.ellipse(x + 16, f * 32 + 16, 13, 12, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
};

const liso = (g: CanvasRenderingContext2D, base: string) => {
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 400; k++) {
    g.fillStyle = `rgba(0,0,0,${azar(k) * 0.05})`;
    g.fillRect(azar(k * 3) * 256, azar(k * 5) * 256, 3, 3);
  }
};

// ---------- piezas básicas ----------

/** Caja de color (con material de dibujo). */
export const Bloque: React.FC<{ tam: V3; pos: V3; color: string; giro?: V3; textura?: THREE.Texture; brilla?: string; vidrio?: number }> = ({ tam, pos, color, giro, textura, brilla, vidrio }) => (
  <mesh position={pos} rotation={giro}>
    <boxGeometry args={tam} />
    <Pintura color={color} textura={textura} brilla={brilla} vidrio={vidrio} />
  </mesh>
);

/** Suelo de w × d centrado en pos. */
const Suelo: React.FC<{ w: number; d: number; pos?: V3; textura: THREE.Texture; color?: string }> = ({ w, d, pos = [0, 0, 0], textura, color = "#ffffff" }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={pos}>
    <planeGeometry args={[w, d]} />
    <Pintura color={color} textura={textura} />
  </mesh>
);

type Arte = "mona" | "paisaje" | "mar" | "retrato" | "flores";

const pintarArte = (g: CanvasRenderingContext2D, arte: Arte, semilla: number) => {
  const w = 256;
  const h = 256;
  if (arte === "mona") {
    pintarRetrato(g, 0, 0, w, h, false);
    return;
  }
  const tono = (azar(semilla) * 360) | 0;
  if (arte === "paisaje" || arte === "mar") {
    const cielo = g.createLinearGradient(0, 0, 0, h);
    cielo.addColorStop(0, `hsl(${200 + tono / 10}, 45%, 70%)`);
    cielo.addColorStop(1, "#f3dfb0");
    g.fillStyle = cielo;
    g.fillRect(0, 0, w, h);
    g.fillStyle = arte === "mar" ? "#2f6d8f" : `hsl(${90 + tono / 8}, 35%, 38%)`;
    g.beginPath();
    g.moveTo(0, h * 0.6);
    g.quadraticCurveTo(w * 0.3, h * (arte === "mar" ? 0.6 : 0.4), w * 0.6, h * 0.62);
    g.quadraticCurveTo(w * 0.8, h * 0.7, w, h * 0.55);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    if (arte === "mar") {
      g.fillStyle = "#f1ece0";
      g.beginPath();
      g.moveTo(w * 0.45, h * 0.58);
      g.lineTo(w * 0.55, h * 0.3);
      g.lineTo(w * 0.62, h * 0.58);
      g.fill();
    }
    return;
  }
  if (arte === "flores") {
    g.fillStyle = "#2b2320";
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = `hsl(${(tono + k * 40) % 360}, 65%, 55%)`;
      g.beginPath();
      g.arc(70 + azar(k + semilla) * 120, 60 + azar(k * 2 + semilla) * 90, 18, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#8a6a3a";
    g.fillRect(100, 170, 60, 70);
    return;
  }
  g.fillStyle = `hsl(${tono}, 30%, 25%)`;
  g.fillRect(0, 0, w, h);
  g.fillStyle = `hsl(${(tono + 180) % 360}, 30%, 35%)`;
  g.beginPath();
  g.ellipse(w / 2, h * 0.95, w * 0.4, h * 0.45, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = "#e2c39a";
  g.beginPath();
  g.ellipse(w / 2, h * 0.38, w * 0.17, h * 0.2, 0, 0, Math.PI * 2);
  g.fill();
};

/** Cuadro con marco dorado, colgado mirando hacia +z (gira con `giro`). */
export const Cuadro: React.FC<{ ancho: number; alto: number; pos: V3; giro?: V3; arte: Arte; semilla?: number; marco?: string }> = ({ ancho, alto, pos, giro, arte, semilla = 1, marco = "#c49a3a" }) => {
  const tex = useDibujo(`arte-${arte}-${semilla}`, 256, 256, (g) => pintarArte(g, arte, semilla));
  const b = Math.min(ancho, alto) * 0.12;
  return (
    <group position={pos} rotation={giro}>
      <Bloque tam={[ancho + b * 2, alto + b * 2, 0.08]} pos={[0, 0, 0]} color={marco} />
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[ancho, alto]} />
        <Plano color="#ffffff" textura={tex} />
      </mesh>
    </group>
  );
};

/** Los cuatro ganchos de hierro que quedaron en la pared. */
const Ganchos: React.FC<{ pos: V3; ancho: number; alto: number }> = ({ pos, ancho, alto }) => (
  <group position={pos}>
    {[
      [-ancho / 2, alto / 2],
      [ancho / 2, alto / 2],
      [-ancho / 2, -alto / 2],
      [ancho / 2, -alto / 2],
    ].map(([x, y], k) => (
      <Bloque key={k} tam={[0.06, 0.12, 0.08]} pos={[x, y, 0.04]} color="#2a2a2a" />
    ))}
  </group>
);

/** Vitrina de vidrio con marco fino. */
export const Vitrina: React.FC<{ tam: V3; pos: V3 }> = ({ tam, pos }) => (
  <group position={pos}>
    <Bloque tam={tam} pos={[0, 0, 0]} color="#cfeaf5" vidrio={0.28} />
    {[-1, 1].map((x) =>
      [-1, 1].map((y) => <Bloque key={`${x}${y}`} tam={[0.03, 0.03, tam[2]]} pos={[(x * tam[0]) / 2, (y * tam[1]) / 2, 0]} color="#8a8f96" />),
    )}
  </group>
);

const Banco: React.FC<{ pos: V3; giro?: number }> = ({ pos, giro = 0 }) => (
  <group position={pos} rotation={[0, giro, 0]}>
    <Bloque tam={[1.8, 0.12, 0.6]} pos={[0, 0.5, 0]} color="#6b3f2a" />
    {[-0.75, 0.75].map((x) => (
      <Bloque key={x} tam={[0.1, 0.5, 0.5]} pos={[x, 0.25, 0]} color="#4b2a1c" />
    ))}
  </group>
);

const Cordon: React.FC<{ pos: V3; ancho: number }> = ({ pos, ancho }) => (
  <group position={pos}>
    {[-ancho / 2, ancho / 2].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        <Bloque tam={[0.08, 1, 0.08]} pos={[0, 0.5, 0]} color="#c49a3a" />
        <Bloque tam={[0.3, 0.05, 0.3]} pos={[0, 0.025, 0]} color="#c49a3a" />
      </group>
    ))}
    <Bloque tam={[ancho, 0.06, 0.06]} pos={[0, 0.85, 0]} color="#9b1c24" />
  </group>
);

// ---------- escenarios ----------

export type EstadoMona = "vitrina" | "sin-vitrina" | "vacio" | "nada";

/**
 * Sala del museo. La Mona Lisa cuelga en la pared del fondo (x = 0, z = -10), a 1,9 de altura.
 * `mona`: con su vitrina, sin ella, la pared vacía con los cuatro ganchos o nada (cuando la lleva alguien).
 */
export const Museo: React.FC<{ mona?: EstadoMona }> = ({ mona = "vitrina" }) => {
  const suelo = useDibujo("parquet", 256, 256, (g) => madera(g, "#a5683a", "#6d3f1f"), [6, 12]);
  const pared = useDibujo("damasco-rojo", 128, 128, (g) => damasco(g, "#8c2f33", "#a5434a"), [8, 4]);
  const fondo = useDibujo("damasco-rojo-fondo", 128, 128, (g) => damasco(g, "#8c2f33", "#a5434a"), [8, 5]);
  const techo = useDibujo("techo-crema", 256, 256, (g) => liso(g, "#efe2c4"), [2, 4]);
  return (
    <group>
      <Suelo w={8} d={20} pos={[0, 0, -4]} textura={suelo} />
      <Bloque tam={[0.2, 6, 20]} pos={[-4, 3, -4]} color="#ffffff" textura={pared} />
      <Bloque tam={[0.2, 6, 20]} pos={[4, 3, -4]} color="#ffffff" textura={pared} />
      <Bloque tam={[8.2, 6, 0.2]} pos={[0, 3, -10.1]} color="#ffffff" textura={fondo} />
      <Bloque tam={[8.2, 6, 0.2]} pos={[0, 3, 6]} color="#ffffff" textura={fondo} />
      {/* zócalo y moldura dorada */}
      {[-3.88, 3.88].map((x) => (
        <group key={x}>
          <Bloque tam={[0.06, 0.4, 20]} pos={[x, 0.2, -4]} color="#3a1a14" />
          <Bloque tam={[0.08, 0.12, 20]} pos={[x, 4.6, -4]} color="#c49a3a" />
        </group>
      ))}
      <Bloque tam={[8, 0.4, 0.06]} pos={[0, 0.2, -9.98]} color="#3a1a14" />
      <Bloque tam={[8, 0.12, 0.08]} pos={[0, 4.6, -9.96]} color="#c49a3a" />
      {/* techo con claraboya */}
      <Bloque tam={[8.2, 0.2, 20]} pos={[0, 6, -4]} color="#ffffff" textura={techo} />
      <Bloque tam={[3, 0.05, 14]} pos={[0, 5.88, -4]} color="#fff6dc" brilla="#fff1c8" />
      {/* cuadros de las paredes laterales */}
      {[-7, -3, 1, 4].map((z, k) => (
        <React.Fragment key={z}>
          <Cuadro ancho={1.5} alto={1.1} pos={[-3.86, 2.3, z]} giro={[0, Math.PI / 2, 0]} arte={(["paisaje", "retrato", "mar", "flores"] as Arte[])[k]} semilla={k + 2} />
          <Cuadro ancho={1.1} alto={1.5} pos={[3.86, 2.3, z]} giro={[0, -Math.PI / 2, 0]} arte={(["retrato", "flores", "paisaje", "mar"] as Arte[])[k]} semilla={k + 9} />
        </React.Fragment>
      ))}
      {/* la pared de la Mona Lisa */}
      {mona === "vitrina" || mona === "sin-vitrina" ? <Cuadro ancho={0.7} alto={1.02} pos={[0, 1.9, -9.94]} arte="mona" /> : null}
      {mona === "vitrina" ? <Vitrina tam={[1.05, 1.38, 0.22]} pos={[0, 1.9, -9.84]} /> : null}
      {mona === "vacio" ? <Ganchos pos={[0, 1.9, -9.98]} ancho={0.8} alto={1.1} /> : null}
      <Cordon pos={[0, 0, -8.3]} ancho={2.2} />
      <Banco pos={[0, 0, -4]} />
      <Banco pos={[0, 0, 1.5]} />
    </group>
  );
};

/** La calle frente al museo, de mañana. La puerta (cerrada, con cartel FERMÉ) está en x = 0, z = -5. */
export const Calle: React.FC = () => {
  const suelo = useDibujo("adoquines", 256, 256, adoquines, [10, 10]);
  const muro = useDibujo("piedra-clara", 256, 256, (g) => piedra(g, "#e3d3b1", "#bfae8a"), [8, 3]);
  const acera = useDibujo("acera", 256, 256, (g) => liso(g, "#c9c2b6"), [10, 1]);
  const cartel = useDibujo("cartel-ferme", 256, 128, (g) => {
    g.fillStyle = "#f4ecd8";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#3b2a1a";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 118);
    g.fillStyle = "#8c1c1c";
    g.font = "bold 70px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("FERMÉ", 128, 68);
  });
  return (
    <group>
      <Suelo w={40} d={40} pos={[0, 0, 5]} textura={suelo} />
      <Bloque tam={[30, 0.18, 2.4]} pos={[0, 0.09, -3.8]} color="#ffffff" textura={acera} />
      {/* fachada */}
      <Bloque tam={[26, 9, 1]} pos={[0, 4.5, -5.5]} color="#ffffff" textura={muro} />
      <Bloque tam={[27, 0.6, 1.6]} pos={[0, 9.2, -5.4]} color="#cdb98e" />
      <Bloque tam={[27, 1.4, 0.6]} pos={[0, 10.1, -5.7]} color="#3d4a5c" />
      {[-9, -6, -3, 3, 6, 9].map((x) => (
        <group key={x}>
          <Bloque tam={[0.7, 8.6, 0.5]} pos={[x, 4.3, -4.9]} color="#efe3c6" />
          <Bloque tam={[1.6, 2.4, 0.1]} pos={[x + 1.5, 6, -4.98]} color="#2c3b4f" brilla="#1d2b3a" />
          <Bloque tam={[1.6, 2.4, 0.1]} pos={[x + 1.5, 2.6, -4.98]} color="#2c3b4f" brilla="#1d2b3a" />
        </group>
      ))}
      {/* puerta grande con arco y cartel */}
      <Bloque tam={[3.4, 4.6, 0.3]} pos={[0, 2.3, -4.95]} color="#cdb98e" />
      <Bloque tam={[2.6, 3.8, 0.2]} pos={[0, 2.0, -4.8]} color="#5a2f1a" />
      <Bloque tam={[0.06, 3.8, 0.22]} pos={[0, 2.0, -4.78]} color="#2e170c" />
      <mesh position={[0, 2.3, -4.66]}>
        <planeGeometry args={[1.3, 0.65]} />
        <Plano color="#ffffff" textura={cartel} />
      </mesh>
      {/* faroles y árboles */}
      {[-4.5, 4.5].map((x) => (
        <group key={x} position={[x, 0, -2.4]}>
          <Bloque tam={[0.14, 3.6, 0.14]} pos={[0, 1.8, 0]} color="#22262c" />
          <Bloque tam={[0.4, 0.5, 0.4]} pos={[0, 3.8, 0]} color="#f5e3a8" brilla="#e9c45a" />
          <Bloque tam={[0.5, 0.1, 0.5]} pos={[0, 4.1, 0]} color="#22262c" />
        </group>
      ))}
      {[-11, 11].map((x) => (
        <group key={x} position={[x, 0, -2]}>
          <Bloque tam={[0.3, 2.6, 0.3]} pos={[0, 1.3, 0]} color="#5a3b22" />
          <mesh position={[0, 3.4, 0]}>
            <sphereGeometry args={[1.5, 16, 12]} />
            <Pintura color="#5f8f3e" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Pasillo de servicio: escalera de piedra a la izquierda y la puerta de salida al fondo (x = 1.3, z = -5).
 * `puerta` abierta deja entrar la luz de la calle.
 */
export const Servicio: React.FC<{ puerta?: "cerrada" | "abierta" }> = ({ puerta = "cerrada" }) => {
  const pared = useDibujo("yeso-verde", 256, 256, (g) => liso(g, "#b9c4a5"), [3, 2]);
  const suelo = useDibujo("baldosa", 256, 256, (g) => piedra(g, "#9a9184", "#6f675c"), [4, 5]);
  const abierta = puerta === "abierta";
  return (
    <group>
      <Suelo w={7} d={10} pos={[0, 0, -1]} textura={suelo} />
      <Bloque tam={[7, 5, 0.2]} pos={[0, 2.5, -5.1]} color="#ffffff" textura={pared} />
      <Bloque tam={[0.2, 5, 10]} pos={[-3.5, 2.5, -1]} color="#ffffff" textura={pared} />
      <Bloque tam={[0.2, 5, 10]} pos={[3.5, 2.5, -1]} color="#ffffff" textura={pared} />
      <Bloque tam={[7, 0.2, 10]} pos={[0, 5, -1]} color="#d9d4c2" />
      <Bloque tam={[7, 1.2, 0.05]} pos={[0, 0.6, -4.98]} color="#6f7d5e" />
      {/* escalera */}
      {Array.from({ length: 12 }).map((_, k) => (
        <Bloque key={k} tam={[1.8, 0.25 * (k + 1), 0.42]} pos={[-2.5, (0.25 * (k + 1)) / 2, 1.2 - k * 0.42]} color={k % 2 ? "#c9c1b2" : "#bdb5a6"} />
      ))}
      <Bloque tam={[0.06, 0.06, 5.4]} pos={[-1.55, 2.0, -1.2]} giro={[-0.53, 0, 0]} color="#3b2f25" />
      {/* puerta */}
      <Bloque tam={[1.5, 2.7, 0.1]} pos={[1.3, 1.35, -5.02]} color={abierta ? "#fff3cf" : "#3b2f25"} brilla={abierta ? "#fff0bf" : undefined} />
      {abierta ? (
        <Bloque tam={[1.4, 2.6, 0.08]} pos={[0.6, 1.3, -4.3]} giro={[0, -1.2, 0]} color="#6b4a2f" />
      ) : (
        <>
          <Bloque tam={[1.4, 2.6, 0.08]} pos={[1.3, 1.3, -4.95]} color="#6b4a2f" />
          <Bloque tam={[0.12, 0.2, 0.1]} pos={[1.85, 1.2, -4.88]} color="#c49a3a" />
        </>
      )}
      {/* bombillo */}
      <Bloque tam={[0.02, 0.8, 0.02]} pos={[0.5, 4.6, -2]} color="#222" />
      <mesh position={[0.5, 4.1, -2]}>
        <sphereGeometry args={[0.14, 16, 12]} />
        <Pintura color="#fff4c4" brilla="#ffe48a" />
      </mesh>
    </group>
  );
};

/** Oficina de policía con escritorio (en z = -1.2), lámpara, archivador y carteles. */
export const Oficina: React.FC = () => {
  const pared = useDibujo("yeso-verde-oscuro", 256, 256, (g) => liso(g, "#5f7a68"), [3, 2]);
  const suelo = useDibujo("tablas-oficina", 256, 256, (g) => madera(g, "#7b5436", "#4d321f"), [4, 4]);
  const carteles = useDibujo("carteles", 512, 256, (g) => {
    g.fillStyle = "#2c3a2f";
    g.fillRect(0, 0, 512, 256);
    for (let k = 0; k < 4; k++) {
      const x = 16 + k * 124;
      g.fillStyle = "#efe6cf";
      g.fillRect(x, 30 + (k % 2) * 16, 108, 150);
      g.fillStyle = "#3a332a";
      g.beginPath();
      g.arc(x + 54, 90 + (k % 2) * 16, 30, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x + 20, 140 + (k % 2) * 16, 68, 10);
      g.fillStyle = "#b03a2e";
      g.font = "bold 40px Georgia, serif";
      g.textAlign = "center";
      g.fillText("?", x + 54, 104 + (k % 2) * 16);
    }
  });
  return (
    <group>
      <Suelo w={8} d={8} textura={suelo} />
      <Bloque tam={[8, 4.5, 0.2]} pos={[0, 2.25, -4]} color="#ffffff" textura={pared} />
      <Bloque tam={[0.2, 4.5, 8]} pos={[-4, 2.25, 0]} color="#ffffff" textura={pared} />
      <Bloque tam={[0.2, 4.5, 8]} pos={[4, 2.25, 0]} color="#ffffff" textura={pared} />
      <Bloque tam={[8, 1.1, 0.05]} pos={[0, 0.55, -3.88]} color="#3e3226" />
      {/* ventana con persianas */}
      <Bloque tam={[1.8, 1.6, 0.05]} pos={[2.1, 2.5, -3.88]} color="#f2e2b0" brilla="#e9d08e" />
      {Array.from({ length: 7 }).map((_, k) => (
        <Bloque key={k} tam={[1.8, 0.08, 0.06]} pos={[2.1, 1.8 + k * 0.22, -3.84]} color="#8a7353" />
      ))}
      <mesh position={[-1.3, 2.6, -3.88]}>
        <planeGeometry args={[2.4, 1.2]} />
        <Plano color="#ffffff" textura={carteles} />
      </mesh>
      {/* escritorio */}
      <Bloque tam={[2.6, 0.12, 1.2]} pos={[0, 1.0, -1.2]} color="#6b4226" />
      <Bloque tam={[2.5, 0.9, 1.1]} pos={[0, 0.5, -1.25]} color="#55331c" />
      <Bloque tam={[0.5, 0.04, 0.35]} pos={[-0.5, 1.08, -1.0]} color="#f3efe4" />
      <Bloque tam={[0.45, 0.04, 0.3]} pos={[-0.45, 1.11, -0.95]} giro={[0, 0.3, 0]} color="#e8e1cc" />
      <Bloque tam={[0.06, 0.5, 0.06]} pos={[0.8, 1.31, -1.4]} color="#1f4a2c" />
      <mesh position={[0.8, 1.6, -1.3]} rotation={[0.5, 0, 0]}>
        <coneGeometry args={[0.24, 0.3, 20, 1, true]} />
        <Pintura color="#2f6b40" brilla="#1d3d26" />
      </mesh>
      {/* archivador */}
      <Bloque tam={[0.8, 1.8, 0.7]} pos={[-3.3, 0.9, -3.2]} color="#7a8088" />
      {[0.4, 0.9, 1.4].map((y) => (
        <Bloque key={y} tam={[0.3, 0.06, 0.05]} pos={[-3.3, y, -2.84]} color="#c9ccd1" />
      ))}
    </group>
  );
};

/**
 * Cuarto con cama, baúl (en x = 1.2, z = -1.2) y ventana al fondo.
 * `vista`: los tejados de París con su torre, o Florencia con su cúpula.
 */
export const Cuarto: React.FC<{ vista: "paris" | "florencia"; baul?: "cerrado" | "abierto" | "nada"; mesaConCuadro?: boolean }> = ({ vista, baul = "nada", mesaConCuadro = false }) => {
  const paris = vista === "paris";
  const papel = useDibujo(`papel-${vista}`, 128, 128, (g) => (paris ? damasco(g, "#4d5c78", "#5d6e8c") : damasco(g, "#c9b37a", "#b79f63")), [6, 3]);
  const suelo = useDibujo(`tablas-${vista}`, 256, 256, (g) => madera(g, paris ? "#6a4a33" : "#9a6a42", "#3f2a1c"), [3, 3]);
  const exterior = useDibujo(`vista-${vista}`, 256, 256, (g) => {
    const cielo = g.createLinearGradient(0, 0, 0, 256);
    if (paris) {
      cielo.addColorStop(0, "#0f1733");
      cielo.addColorStop(1, "#3a3f6a");
    } else {
      cielo.addColorStop(0, "#7fb5e0");
      cielo.addColorStop(1, "#f5dcae");
    }
    g.fillStyle = cielo;
    g.fillRect(0, 0, 256, 256);
    if (paris) {
      g.fillStyle = "#f5f0c8";
      for (let k = 0; k < 30; k++) g.fillRect(azar(k) * 256, azar(k * 3) * 140, 2, 2);
      g.fillStyle = "#0b0e1c";
      g.beginPath();
      g.moveTo(170, 230);
      g.lineTo(190, 60);
      g.lineTo(210, 230);
      g.fill();
      g.fillRect(160, 160, 60, 8);
    } else {
      g.fillStyle = "#b5532e";
      g.beginPath();
      g.ellipse(128, 190, 60, 70, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = "#f2ead6";
      g.fillRect(122, 100, 12, 22);
    }
    g.fillStyle = paris ? "#1a1d2e" : "#c5875a";
    for (let k = 0; k < 6; k++) g.fillRect(k * 46, 200 - azar(k + 5) * 40, 44, 60);
  });
  return (
    <group>
      <Suelo w={7} d={7} textura={suelo} />
      <Bloque tam={[7, 4, 0.2]} pos={[0, 2, -3.5]} color="#ffffff" textura={papel} />
      <Bloque tam={[0.2, 4, 7]} pos={[-3.5, 2, 0]} color="#ffffff" textura={papel} />
      <Bloque tam={[0.2, 4, 7]} pos={[3.5, 2, 0]} color="#ffffff" textura={papel} />
      <Bloque tam={[7, 0.2, 7]} pos={[0, 4, 0]} color={paris ? "#2a2f42" : "#e8dcc0"} />
      {/* ventana */}
      <mesh position={[-0.6, 2.3, -3.38]}>
        <planeGeometry args={[1.6, 1.8]} />
        <Plano color="#ffffff" textura={exterior} />
      </mesh>
      <Bloque tam={[1.8, 0.12, 0.2]} pos={[-0.6, 1.36, -3.32]} color="#e8e1d0" />
      <Bloque tam={[0.08, 1.8, 0.1]} pos={[-0.6, 2.3, -3.34]} color="#e8e1d0" />
      <Bloque tam={[1.6, 0.08, 0.1]} pos={[-0.6, 2.3, -3.34]} color="#e8e1d0" />
      {/* cama */}
      <group position={[-2.2, 0, -1.2]}>
        <Bloque tam={[1.4, 0.5, 2.4]} pos={[0, 0.35, 0]} color="#7a5132" />
        <Bloque tam={[1.3, 0.18, 2.3]} pos={[0, 0.68, 0]} color="#e9e4d8" />
        <Bloque tam={[1.32, 0.12, 1.4]} pos={[0, 0.8, 0.45]} color={paris ? "#a33b3b" : "#3b6aa3"} />
        <Bloque tam={[0.9, 0.16, 0.45]} pos={[0, 0.85, -0.85]} color="#ffffff" />
        <Bloque tam={[1.4, 1.2, 0.1]} pos={[0, 0.6, -1.2]} color="#5a3a22" />
      </group>
      {/* baúl */}
      {baul !== "nada" ? (
        <group position={[1.2, 0, -1.2]}>
          <Bloque tam={[1.3, 0.7, 0.75]} pos={[0, 0.35, 0]} color="#6b3f22" />
          {[-0.4, 0.4].map((x) => (
            <Bloque key={x} tam={[0.1, 0.72, 0.77]} pos={[x, 0.35, 0]} color="#c49a3a" />
          ))}
          {baul === "cerrado" ? (
            <Bloque tam={[1.32, 0.18, 0.77]} pos={[0, 0.79, 0]} color="#7a4a28" />
          ) : (
            <>
              <Bloque tam={[1.32, 0.77, 0.1]} pos={[0, 1.08, -0.42]} giro={[-0.25, 0, 0]} color="#7a4a28" />
              <Cuadro ancho={0.42} alto={0.6} pos={[0, 0.62, 0.02]} giro={[-1.15, 0, 0]} arte="mona" />
            </>
          )}
        </group>
      ) : null}
      {/* mesa y lámpara */}
      <group position={[2.3, 0, 1.0]}>
        <Bloque tam={[1.4, 0.08, 0.9]} pos={[0, 0.85, 0]} color="#6b4226" />
        {[-0.6, 0.6].map((x) =>
          [-0.35, 0.35].map((z) => <Bloque key={`${x}${z}`} tam={[0.07, 0.85, 0.07]} pos={[x, 0.42, z]} color="#4d2f1a" />),
        )}
        <Bloque tam={[0.12, 0.3, 0.12]} pos={[0.4, 1.04, 0]} color="#c49a3a" />
        <mesh position={[0.4, 1.3, 0]}>
          <sphereGeometry args={[0.13, 14, 10]} />
          <Pintura color="#fff2c2" brilla="#ffd36b" />
        </mesh>
        {mesaConCuadro ? <Cuadro ancho={0.42} alto={0.6} pos={[-0.2, 1.24, 0]} giro={[-0.15, 0, 0]} arte="mona" /> : null}
      </group>
    </group>
  );
};

/** Celda: muros de piedra, cama de tabla, ventanita alta y barrotes al frente (z = 2.2). */
export const Celda: React.FC = () => {
  const muro = useDibujo("piedra-gris", 256, 256, (g) => piedra(g, "#8a8580", "#5f5a55"), [3, 2]);
  return (
    <group>
      <Bloque tam={[6, 0.1, 6]} pos={[0, -0.05, 0]} color="#77716a" />
      <Bloque tam={[6, 4, 0.3]} pos={[0, 2, -2.5]} color="#ffffff" textura={muro} />
      <Bloque tam={[0.3, 4, 6]} pos={[-2.5, 2, 0]} color="#ffffff" textura={muro} />
      <Bloque tam={[0.3, 4, 6]} pos={[2.5, 2, 0]} color="#ffffff" textura={muro} />
      <Bloque tam={[6, 0.3, 6]} pos={[0, 4, 0]} color="#5f5a55" />
      <Bloque tam={[0.8, 0.5, 0.1]} pos={[0.8, 3.2, -2.34]} color="#cfe4f2" brilla="#b9d6ea" />
      {[-0.2, 0, 0.2].map((x) => (
        <Bloque key={x} tam={[0.04, 0.5, 0.06]} pos={[0.8 + x, 3.2, -2.3]} color="#2a2a2a" />
      ))}
      {/* cama de tabla con cadenas */}
      <Bloque tam={[2.2, 0.12, 0.9]} pos={[-0.9, 0.7, -1.9]} color="#6b4a2f" />
      <Bloque tam={[2.1, 0.1, 0.8]} pos={[-0.9, 0.8, -1.9]} color="#b7ad97" />
      {/* barrotes */}
      {Array.from({ length: 13 }).map((_, k) => (
        <Bloque key={k} tam={[0.06, 4, 0.06]} pos={[-2.4 + k * 0.4, 2, 2.2]} color="#2c2f33" />
      ))}
      <Bloque tam={[5, 0.1, 0.08]} pos={[0, 3.6, 2.2]} color="#2c2f33" />
      <Bloque tam={[5, 0.1, 0.08]} pos={[0, 0.4, 2.2]} color="#2c2f33" />
    </group>
  );
};
