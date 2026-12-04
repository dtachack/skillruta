// Personaje de dibujo 2D que vive dentro del mundo 3D: se pinta en un canvas en cada fotograma
// (pose, cara, boca que habla con la voz) y siempre gira para mirar a la cámara, como un recortable.
// Diseño propio: cabeza cuadrada con esquinas redondas, cuerpo de campana, brazos y piernas de línea.
import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3 } from "./lienzo";
import { azar } from "./tiempo";
import { useVoz } from "./voz";

export type Traje = {
  /** color de la ropa */
  ropa: string;
  /** color de la cara (por defecto, papel claro) */
  piel?: string;
  /** rayas horizontales en la ropa */
  rayas?: string;
  /** bata larga hasta las rodillas, con botones */
  bata?: boolean;
  gorro?: "gorra" | "boina" | "policia" | "pelo" | "peinado" | "calvo";
  colorGorro?: string;
  bigote?: boolean;
  gafas?: "sol" | "redondas";
  corbata?: string;
};

export type Gesto = "normal" | "feliz" | "picaro" | "susto" | "preocupado" | "dormido" | "enojado";
export type Objeto = "cuadro" | "cuadro-frente" | "martillo" | "llave" | "lupa" | "paleta" | "nada";

export type PropsPersonaje = {
  traje: Traje;
  gesto?: Gesto;
  pos?: V3;
  /** altura en unidades del mundo (2,2 ≈ una persona junto a una puerta de 3) */
  alto?: number;
  /** ángulo de cada brazo en grados: 0 = colgando, 90 = horizontal, 160 = arriba */
  brazos?: [number, number];
  /** camina en el sitio (mueve las piernas y rebota) */
  camina?: boolean;
  /** sentado: piernas dobladas hacia delante */
  sentado?: boolean;
  /** mueve la boca con la voz */
  habla?: boolean;
  /** lo que lleva en la mano derecha */
  lleva?: Objeto;
  /** -1 lo voltea (mira a la izquierda) */
  mira?: 1 | -1;
  /** semilla para que cada personaje parpadee a su ritmo */
  semilla?: number;
};

const ANCHO = 512;
const ALTO = 1024;
const TINTA = "#1b1717";
const LINEA = 11;

const rad = (g: number) => (g * Math.PI) / 180;

// Rectángulo de esquinas redondas
const redondo = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

const trazo = (g: CanvasRenderingContext2D, relleno: string, grosor = LINEA) => {
  g.fillStyle = relleno;
  g.fill();
  g.lineWidth = grosor;
  g.strokeStyle = TINTA;
  g.lineJoin = "round";
  g.stroke();
};

const linea = (g: CanvasRenderingContext2D, pts: [number, number][], grosor = LINEA) => {
  g.beginPath();
  g.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => g.lineTo(...p));
  g.lineWidth = grosor;
  g.strokeStyle = TINTA;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.stroke();
};

/** Un cuadro pequeño (para llevar bajo el brazo o colgar): retrato oscuro con marco dorado. */
export const pintarRetrato = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, marco = true) => {
  if (marco) {
    g.fillStyle = "#b8862b";
    g.fillRect(x - w * 0.1, y - w * 0.1, w * 1.2, h + w * 0.2);
    g.strokeStyle = TINTA;
    g.lineWidth = 6;
    g.strokeRect(x - w * 0.1, y - w * 0.1, w * 1.2, h + w * 0.2);
  }
  const fondo = g.createLinearGradient(x, y, x, y + h);
  fondo.addColorStop(0, "#6f7a4c");
  fondo.addColorStop(0.55, "#4c5636");
  fondo.addColorStop(1, "#2c2a1c");
  g.fillStyle = fondo;
  g.fillRect(x, y, w, h);
  // figura: vestido, cara, pelo y manos cruzadas
  g.fillStyle = "#2a2117";
  g.beginPath();
  g.ellipse(x + w * 0.5, y + h * 0.95, w * 0.42, h * 0.45, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = "#1c150f";
  g.beginPath();
  g.ellipse(x + w * 0.5, y + h * 0.36, w * 0.24, h * 0.24, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#d9b27a";
  g.beginPath();
  g.ellipse(x + w * 0.5, y + h * 0.36, w * 0.15, h * 0.16, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#d9b27a";
  g.beginPath();
  g.ellipse(x + w * 0.5, y + h * 0.78, w * 0.18, h * 0.05, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#3a2a1a";
  g.lineWidth = Math.max(1.5, w * 0.012);
  g.beginPath();
  g.arc(x + w * 0.5, y + h * 0.4, w * 0.05, 0.2, Math.PI - 0.2);
  g.stroke();
};

const pintarObjeto = (g: CanvasRenderingContext2D, objeto: Objeto, x: number, y: number) => {
  g.save();
  g.translate(x, y);
  if (objeto === "cuadro") {
    pintarRetrato(g, -150, -95, 120, 170);
  } else if (objeto === "martillo") {
    linea(g, [[0, 0], [0, -120]], 14);
    redondo(g, -40, -150, 80, 36, 8);
    trazo(g, "#7d8794", 7);
  } else if (objeto === "llave") {
    linea(g, [[0, 0], [10, -130]], 18);
    g.beginPath();
    g.arc(12, -150, 30, 0.6, Math.PI * 2 - 0.6);
    g.lineWidth = 18;
    g.strokeStyle = "#8e98a4";
    g.stroke();
  } else if (objeto === "lupa") {
    linea(g, [[0, 0], [-10, -80]], 16);
    g.beginPath();
    g.arc(-16, -125, 44, 0, Math.PI * 2);
    trazo(g, "rgba(190,230,255,0.55)", 12);
  } else if (objeto === "paleta") {
    g.beginPath();
    g.ellipse(-30, -10, 80, 55, -0.3, 0, Math.PI * 2);
    trazo(g, "#c99a5b", 8);
    ["#e74c3c", "#f1c40f", "#3498db", "#2ecc71", "#ffffff"].forEach((c, k) => {
      g.beginPath();
      g.arc(-80 + k * 26, -26 + (k % 2) * 20, 11, 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    });
  }
  g.restore();
};

const pintarCara = (g: CanvasRenderingContext2D, gesto: Gesto, cx: number, cy: number, parpadea: boolean, boca: boolean, traje: Traje) => {
  const ojoY = cy - 10;
  const sep = 62;
  const ojos = (dibujar: (x: number) => void) => [-sep, sep].forEach((d) => dibujar(cx + d));

  // ojos
  if (gesto === "dormido" || parpadea) {
    ojos((x) => {
      g.beginPath();
      g.arc(x, ojoY, 20, 0.15 * Math.PI, 0.85 * Math.PI);
      g.lineWidth = 9;
      g.strokeStyle = TINTA;
      g.stroke();
    });
  } else if (gesto === "feliz") {
    ojos((x) => {
      g.beginPath();
      g.arc(x, ojoY + 8, 22, 1.15 * Math.PI, 1.85 * Math.PI);
      g.lineWidth = 10;
      g.strokeStyle = TINTA;
      g.stroke();
    });
  } else if (gesto === "susto") {
    ojos((x) => {
      g.beginPath();
      g.arc(x, ojoY, 34, 0, Math.PI * 2);
      trazo(g, "#ffffff", 8);
      g.beginPath();
      g.arc(x, ojoY + 4, 9, 0, Math.PI * 2);
      g.fillStyle = TINTA;
      g.fill();
    });
  } else {
    ojos((x) => {
      g.beginPath();
      g.ellipse(x, ojoY, 15, 22, 0, 0, Math.PI * 2);
      g.fillStyle = TINTA;
      g.fill();
      g.beginPath();
      g.arc(x - 4, ojoY - 8, 5, 0, Math.PI * 2);
      g.fillStyle = "#ffffff";
      g.fill();
    });
    if (gesto === "picaro") {
      // párpados a media asta
      ojos((x) => {
        g.fillStyle = traje.piel ?? "#f7f2e8";
        g.fillRect(x - 24, ojoY - 30, 48, 24);
        linea(g, [[x - 24, ojoY - 6], [x + 24, ojoY - 6]], 8);
      });
    }
  }

  // cejas
  const ceja = (x: number, lado: number, inclina: number, alto = 0) =>
    linea(g, [[x - 26, ojoY - 46 - alto + inclina * lado], [x + 26, ojoY - 46 - alto - inclina * lado]], 10);
  if (gesto === "enojado") ojos((x) => ceja(x, x < cx ? -1 : 1, 12));
  else if (gesto === "preocupado") ojos((x) => ceja(x, x < cx ? 1 : -1, 10));
  else if (gesto === "susto") ojos((x) => ceja(x, 0, 0, 22));
  else if (gesto === "picaro") {
    ceja(cx - sep, 0, 0, -4);
    ceja(cx + sep, -1, 8, 14);
  } else if (gesto !== "dormido") ojos((x) => ceja(x, 0, 0, 0));

  // gafas
  if (traje.gafas === "sol") {
    ojos((x) => {
      redondo(g, x - 44, ojoY - 30, 88, 56, 18);
      trazo(g, "#1e2430", 8);
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(x - 30, ojoY - 20, 14, 8);
    });
    linea(g, [[cx - sep + 44, ojoY - 8], [cx + sep - 44, ojoY - 8]], 8);
  } else if (traje.gafas === "redondas") {
    ojos((x) => {
      g.beginPath();
      g.arc(x, ojoY, 36, 0, Math.PI * 2);
      g.lineWidth = 7;
      g.strokeStyle = TINTA;
      g.stroke();
    });
    linea(g, [[cx - sep + 36, ojoY], [cx + sep - 36, ojoY]], 7);
  }

  // bigote
  const bocaY = cy + 70;
  if (traje.bigote) {
    g.beginPath();
    g.moveTo(cx, bocaY - 26);
    g.bezierCurveTo(cx - 40, bocaY - 50, cx - 90, bocaY - 30, cx - 95, bocaY - 8);
    g.bezierCurveTo(cx - 60, bocaY - 20, cx - 30, bocaY - 12, cx, bocaY - 16);
    g.bezierCurveTo(cx + 30, bocaY - 12, cx + 60, bocaY - 20, cx + 95, bocaY - 8);
    g.bezierCurveTo(cx + 90, bocaY - 30, cx + 40, bocaY - 50, cx, bocaY - 26);
    g.fillStyle = TINTA;
    g.fill();
  }

  // boca
  if (boca && gesto !== "dormido") {
    g.beginPath();
    g.ellipse(cx, bocaY + 6, 30, 22, 0, 0, Math.PI * 2);
    trazo(g, "#5b1d1d", 8);
    g.beginPath();
    g.ellipse(cx, bocaY + 16, 16, 8, 0, 0, Math.PI * 2);
    g.fillStyle = "#e0707a";
    g.fill();
    return;
  }
  g.lineWidth = 9;
  g.strokeStyle = TINTA;
  g.lineCap = "round";
  g.beginPath();
  if (gesto === "feliz") {
    g.arc(cx, bocaY - 14, 46, 0.12 * Math.PI, 0.88 * Math.PI);
    g.closePath();
    g.fillStyle = "#5b1d1d";
    g.fill();
  } else if (gesto === "picaro") {
    g.moveTo(cx - 34, bocaY + 2);
    g.quadraticCurveTo(cx + 6, bocaY + 18, cx + 40, bocaY - 14);
  } else if (gesto === "susto") {
    g.ellipse(cx, bocaY + 8, 18, 26, 0, 0, Math.PI * 2);
    g.fillStyle = "#5b1d1d";
    g.fill();
  } else if (gesto === "preocupado") {
    g.moveTo(cx - 36, bocaY + 8);
    g.quadraticCurveTo(cx - 18, bocaY - 6, cx, bocaY + 6);
    g.quadraticCurveTo(cx + 18, bocaY + 18, cx + 36, bocaY + 2);
  } else if (gesto === "enojado") {
    g.moveTo(cx - 32, bocaY + 12);
    g.quadraticCurveTo(cx, bocaY - 10, cx + 32, bocaY + 12);
  } else if (gesto === "dormido") {
    g.ellipse(cx, bocaY + 6, 10, 8, 0, 0, Math.PI * 2);
  } else {
    g.moveTo(cx - 30, bocaY);
    g.quadraticCurveTo(cx, bocaY + 18, cx + 30, bocaY);
  }
  g.stroke();
};

const pintarGorro = (g: CanvasRenderingContext2D, traje: Traje, cx: number, arriba: number) => {
  const c = traje.colorGorro ?? "#3a3f4a";
  if (traje.gorro === "gorra") {
    g.beginPath();
    g.ellipse(cx - 6, arriba + 24, 178, 64, -0.05, Math.PI, 0);
    g.closePath();
    trazo(g, c);
    redondo(g, cx + 60, arriba + 10, 150, 32, 14);
    trazo(g, c);
  } else if (traje.gorro === "boina") {
    g.beginPath();
    g.ellipse(cx + 10, arriba + 10, 190, 52, -0.12, 0, Math.PI * 2);
    trazo(g, c);
    linea(g, [[cx + 20, arriba - 40], [cx + 26, arriba - 66]], 12);
  } else if (traje.gorro === "policia") {
    g.beginPath();
    g.moveTo(cx - 150, arriba + 30);
    g.lineTo(cx - 175, arriba - 70);
    g.quadraticCurveTo(cx, arriba - 120, cx + 175, arriba - 70);
    g.lineTo(cx + 150, arriba + 30);
    g.closePath();
    trazo(g, c);
    redondo(g, cx - 165, arriba + 18, 330, 36, 16);
    trazo(g, "#15171c");
    g.beginPath();
    g.arc(cx, arriba - 34, 22, 0, Math.PI * 2);
    trazo(g, "#e8b931", 7);
  } else if (traje.gorro === "pelo") {
    g.beginPath();
    g.moveTo(cx - 170, arriba + 70);
    g.quadraticCurveTo(cx - 190, arriba - 40, cx - 40, arriba - 30);
    g.quadraticCurveTo(cx + 40, arriba - 70, cx + 120, arriba - 20);
    g.quadraticCurveTo(cx + 190, arriba + 10, cx + 172, arriba + 74);
    g.quadraticCurveTo(cx + 120, arriba + 20, cx, arriba + 34);
    g.quadraticCurveTo(cx - 110, arriba + 30, cx - 170, arriba + 70);
    g.closePath();
    trazo(g, traje.colorGorro ?? "#2a2018");
  } else if (traje.gorro === "peinado") {
    g.beginPath();
    g.moveTo(cx - 168, arriba + 60);
    g.quadraticCurveTo(cx - 150, arriba - 50, cx + 40, arriba - 36);
    g.quadraticCurveTo(cx + 180, arriba - 20, cx + 168, arriba + 60);
    g.quadraticCurveTo(cx + 40, arriba - 4, cx - 40, arriba + 40);
    g.quadraticCurveTo(cx - 120, arriba + 6, cx - 168, arriba + 60);
    g.closePath();
    trazo(g, traje.colorGorro ?? "#6b4a2b");
  } else if (traje.gorro === "calvo") {
    [-30, 0, 30].forEach((d) => linea(g, [[cx + d, arriba + 4], [cx + d + 10, arriba - 30]], 6));
  }
};

/** Pinta el personaje entero en el canvas, en el fotograma f. */
const pintar = (g: CanvasRenderingContext2D, p: PropsPersonaje, f: number, boca: boolean) => {
  const { traje, gesto = "normal", brazos = [12, 12], camina = false, sentado = false, lleva = "nada", semilla = 1 } = p;
  g.clearRect(0, 0, ANCHO, ALTO);
  const cx = ANCHO / 2;
  const paso = camina ? Math.sin(f * 0.42) : 0;
  const respira = Math.sin(f * 0.11 + semilla) * 4;
  const rebote = camina ? -Math.abs(Math.sin(f * 0.42)) * 16 : respira;

  const cadera = 770 + rebote * 0.5;
  const pie = 1000;
  // piernas
  if (sentado) {
    linea(g, [[cx - 40, cadera], [cx - 70, cadera + 30], [cx - 70, pie - 20]]);
    linea(g, [[cx + 40, cadera], [cx + 10, cadera + 30], [cx + 10, pie - 20]]);
  } else {
    linea(g, [[cx - 40, cadera], [cx - 40 + paso * 60, pie - 18]]);
    linea(g, [[cx + 40, cadera], [cx + 40 - paso * 60, pie - 18]]);
  }
  const pies: [number, number][] = sentado
    ? [[cx - 82, pie - 14], [cx - 2, pie - 14]]
    : [[cx - 52 + paso * 60, pie - 12], [cx + 52 - paso * 60, pie - 12]];
  pies.forEach(([x, y]) => {
    g.beginPath();
    g.ellipse(x, y, 30, 15, 0, 0, Math.PI * 2);
    g.fillStyle = TINTA;
    g.fill();
  });

  // cuerpo de campana
  const hombro = 470 + rebote;
  const bajo = traje.bata ? 880 : 790;
  const cuerpo = () => {
    g.beginPath();
    g.moveTo(cx - 92, hombro + 20);
    g.quadraticCurveTo(cx - 100, hombro - 6, cx - 50, hombro - 10);
    g.lineTo(cx + 50, hombro - 10);
    g.quadraticCurveTo(cx + 100, hombro - 6, cx + 92, hombro + 20);
    g.quadraticCurveTo(cx + 150, bajo - 80, cx + 140, bajo);
    g.quadraticCurveTo(cx, bajo + 26, cx - 140, bajo);
    g.quadraticCurveTo(cx - 150, bajo - 80, cx - 92, hombro + 20);
    g.closePath();
  };
  cuerpo();
  g.fillStyle = traje.ropa;
  g.fill();
  if (traje.rayas) {
    g.save();
    cuerpo();
    g.clip();
    g.fillStyle = traje.rayas;
    for (let y = hombro + 10; y < bajo + 30; y += 46) g.fillRect(cx - 160, y, 320, 20);
    g.restore();
  }
  // sombra del lado derecho, para dar volumen
  g.save();
  cuerpo();
  g.clip();
  g.fillStyle = "rgba(0,0,0,0.12)";
  g.beginPath();
  g.ellipse(cx + 150, (hombro + bajo) / 2, 80, 260, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  cuerpo();
  g.lineWidth = LINEA;
  g.strokeStyle = TINTA;
  g.stroke();
  if (traje.bata) {
    linea(g, [[cx, hombro + 10], [cx, bajo + 10]], 6);
    [0, 1, 2, 3].forEach((k) => {
      g.beginPath();
      g.arc(cx - 18, hombro + 70 + k * 85, 8, 0, Math.PI * 2);
      g.fillStyle = TINTA;
      g.fill();
    });
  }
  if (traje.corbata) {
    g.beginPath();
    g.moveTo(cx, hombro - 4);
    g.lineTo(cx - 20, hombro + 20);
    g.lineTo(cx, hombro + 150);
    g.lineTo(cx + 20, hombro + 20);
    g.closePath();
    trazo(g, traje.corbata, 6);
  }

  // brazos (ángulo desde abajo, hacia fuera) con un codo suave
  const largo = 230;
  const brazo = (lado: -1 | 1, grados: number) => {
    const hx = cx + lado * 88;
    const hy = hombro + 26;
    const a = rad(grados);
    const ex = hx + lado * Math.sin(a) * largo;
    const ey = hy + Math.cos(a) * largo;
    const mx = hx + lado * Math.sin(a * 0.8) * largo * 0.55 + lado * 10;
    const my = hy + Math.cos(a * 0.8) * largo * 0.55;
    linea(g, [[hx, hy], [mx, my], [ex, ey]]);
    g.beginPath();
    g.arc(ex, ey, 17, 0, Math.PI * 2);
    g.fillStyle = TINTA;
    g.fill();
    return [ex, ey] as [number, number];
  };
  brazo(-1, brazos[0] + (camina ? paso * 14 : 0));
  const mano = brazo(1, brazos[1] - (camina ? paso * 14 : 0));
  if (lleva === "cuadro-frente") {
    // el cuadro sujeto con las dos manos delante del cuerpo
    pintarRetrato(g, cx - 80, hombro + 70, 160, 230);
    [-1, 1].forEach((l) => {
      g.beginPath();
      g.arc(cx + l * 96, hombro + 200, 17, 0, Math.PI * 2);
      g.fillStyle = TINTA;
      g.fill();
    });
  } else if (lleva !== "nada") pintarObjeto(g, lleva, mano[0], mano[1]);

  // cabeza
  const cy = 280 + rebote;
  redondo(g, cx - 168, cy - 170, 336, 320, 110);
  trazo(g, traje.piel ?? "#f7f2e8", 12);
  // mejillas
  g.fillStyle = "rgba(240,120,110,0.28)";
  [-1, 1].forEach((l) => {
    g.beginPath();
    g.ellipse(cx + l * 110, cy + 46, 26, 16, 0, 0, Math.PI * 2);
    g.fill();
  });
  const parpadea = (f + Math.floor(azar(semilla) * 80)) % 96 < 4;
  pintarCara(g, gesto, cx, cy, parpadea, boca, traje);
  pintarGorro(g, traje, cx, cy - 170);
};

/** El personaje en la escena. */
export const Personaje: React.FC<PropsPersonaje> = (props) => {
  const f = useCurrentFrame();
  const voz = useVoz();
  const camara = useThree((s) => s.camera);
  const { pos = [0, 0, 0], alto = 2.2, mira = 1 } = props;

  const { lienzo, textura } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = ANCHO;
    c.height = ALTO;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { lienzo: c, textura: t };
  }, []);

  pintar(lienzo.getContext("2d")!, props, f, Boolean(props.habla) && voz.boca(f));
  textura.needsUpdate = true;

  // gira solo en vertical para mirar a la cámara (como un recortable de cartón)
  const giro = Math.atan2(camara.position.x - pos[0], camara.position.z - pos[2]);
  const ancho = alto / 2;
  return (
    <group position={pos} rotation={[0, giro, 0]}>
      <mesh position={[0, alto / 2, 0]} scale={[mira * ancho, alto, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={textura} transparent alphaTest={0.45} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={[1, 0.55, 1]}>
        <circleGeometry args={[alto * 0.2, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
};
