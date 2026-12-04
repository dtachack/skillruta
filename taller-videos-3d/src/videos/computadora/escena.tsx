// Ejemplo: «Cómo se arma una computadora, pieza por pieza».
// Un solo escenario (un escritorio de noche) y la cámara viaja de pieza en pieza.
// Cada `en("…")` es el fotograma en que la voz dice esa frase: si cambias el guion, cambian los tiempos solos.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Caja, Montaje, Pieza, Sombra, armado, presencia } from "../../taller/piezas";
import { Clave, Encuadre, Lienzo, Pintura, Plano, recorrido, useDibujo } from "../../taller/lienzo";
import { Rotulo, Rotulos } from "../../taller/rotulos";
import { azar, rebote, suave } from "../../taller/tiempo";
import { useVoz } from "../../taller/voz";

const C = {
  cielo: "#1e2638",
  pared: "#2d3a55",
  mesa: "#b7794a",
  mesaBorde: "#8a5733",
  placa: "#2f8f5b",
  metal: "#c9d1dc",
  negro: "#1f2430",
  ram: "#3b7a3f",
  disco: "#2b4c9b",
  grafica: "#30343f",
  fuente: "#5b6170",
  ventilador: "#e9eef5",
  pantalla: "#0f172a",
  acento: "#facc15",
};

// ------------------------------------------------------------------ texturas pintadas
const usePlaca = (caminos: boolean) =>
  useDibujo(`placa-${caminos}`, 512, 384, (g) => {
    g.fillStyle = C.placa;
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = caminos ? "#fde68a" : "#4fb07c";
    g.lineWidth = 3;
    for (let k = 0; k < 26; k++) {
      const y = 20 + azar(k) * 340;
      const x = 20 + azar(k + 50) * 200;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 60 + azar(k + 9) * 160, y);
      g.lineTo(x + 90 + azar(k + 9) * 160, y + (azar(k + 3) - 0.5) * 120);
      g.stroke();
    }
  });

const useEscritorioPantalla = () =>
  useDibujo("pantalla", 640, 380, (g) => {
    const grad = g.createLinearGradient(0, 0, 640, 380);
    grad.addColorStop(0, "#7c3aed");
    grad.addColorStop(1, "#f97316");
    g.fillStyle = grad;
    g.fillRect(0, 0, 640, 380);
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.fillRect(70, 60, 300, 200);
    g.fillStyle = "#111827";
    g.fillRect(70, 60, 300, 26);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.fillRect(400, 120, 170, 140);
    g.fillStyle = "#111827";
    g.fillRect(0, 344, 640, 36);
    for (let k = 0; k < 5; k++) {
      g.fillStyle = ["#facc15", "#22c55e", "#38bdf8", "#f43f5e", "#a78bfa"][k];
      g.fillRect(220 + k * 44, 352, 30, 20);
    }
  });

// ------------------------------------------------------------------ piezas
const Ventilador: React.FC<{ radio: number; giro: number; color?: string }> = ({ radio, giro, color = C.ventilador }) => (
  <group rotation={[0, giro, 0]}>
    <mesh>
      <cylinderGeometry args={[radio, radio, 0.05, 32]} />
      <Pintura color={C.negro} />
    </mesh>
    {[0, 1, 2, 3, 4].map((k) => (
      <mesh key={k} position={[0, 0.03, 0]} rotation={[0, (k * Math.PI * 2) / 5, 0.35]}>
        <boxGeometry args={[radio * 1.7, 0.012, radio * 0.32]} />
        <Pintura color={color} />
      </mesh>
    ))}
  </group>
);

const Procesador: React.FC<{ giro: number }> = ({ giro }) => (
  <group>
    <Caja tam={[0.56, 0.07, 0.56]}>
      <Pintura color={C.metal} />
    </Caja>
    <Caja tam={[0.5, 0.16, 0.5]} pos={[0, 0.12, 0]}>
      <Pintura color="#9aa4b2" />
    </Caja>
    <group position={[0, 0.22, 0]}>
      <Ventilador radio={0.22} giro={giro} />
    </group>
  </group>
);

const BarraRam: React.FC = () => (
  <group>
    <Caja tam={[0.06, 0.34, 1.0]} pos={[0, 0.17, 0]}>
      <Pintura color={C.ram} />
    </Caja>
    {[0, 1, 2, 3].map((k) => (
      <Caja key={k} tam={[0.075, 0.12, 0.17]} pos={[0, 0.2, -0.36 + k * 0.24]}>
        <Pintura color={C.negro} />
      </Caja>
    ))}
  </group>
);

const Disco: React.FC = () => (
  <group>
    <Caja tam={[0.62, 0.07, 0.4]} pos={[0, 0.035, 0]}>
      <Pintura color={C.disco} />
    </Caja>
    <Caja tam={[0.3, 0.01, 0.2]} pos={[0.05, 0.075, 0]}>
      <Plano color="#e2e8f0" />
    </Caja>
  </group>
);

const TarjetaGrafica: React.FC<{ giro: number }> = ({ giro }) => (
  <group>
    <Caja tam={[1.7, 0.2, 0.5]} pos={[0, 0.1, 0]}>
      <Pintura color={C.grafica} />
    </Caja>
    <Caja tam={[1.7, 0.02, 0.04]} pos={[0, 0.21, 0.23]}>
      <Pintura color={C.acento} brilla={C.acento} />
    </Caja>
    {[-0.42, 0.42].map((x) => (
      <group key={x} position={[x, 0.22, 0]}>
        <Ventilador radio={0.2} giro={giro} />
      </group>
    ))}
  </group>
);

const Fuente: React.FC<{ giro: number }> = ({ giro }) => (
  <group>
    <Caja tam={[1.0, 0.62, 0.82]} pos={[0, 0.31, 0]}>
      <Pintura color={C.fuente} />
    </Caja>
    <group position={[0, 0.63, 0]}>
      <Ventilador radio={0.3} giro={giro} color="#cbd5e1" />
    </group>
    {/* cable hasta la placa */}
    <mesh position={[-0.85, 0.12, -0.1]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.04, 0.04, 0.8, 12]} />
      <Pintura color={C.negro} />
    </mesh>
  </group>
);

const CajaVidrio: React.FC<{ giro: number }> = ({ giro }) => {
  const forma = new THREE.BoxGeometry(5.0, 2.3, 3.0);
  return (
    <group position={[0.3, 1.15, 0]}>
      <mesh>
        <primitive object={forma} attach="geometry" />
        <Pintura color="#a5f3fc" vidrio={0.13} />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[forma]} />
        <lineBasicMaterial color="#e2e8f0" />
      </lineSegments>
      {[-1.3, 0.2].map((x) => (
        <group key={x} position={[x, 0.35, -1.48]} rotation={[Math.PI / 2, 0, 0]}>
          <Ventilador radio={0.42} giro={giro} />
        </group>
      ))}
    </group>
  );
};

const Pantalla: React.FC<{ encendida: number }> = ({ encendida }) => {
  const imagen = useEscritorioPantalla();
  return (
    <group position={[0.3, 0, -2.7]}>
      <Caja tam={[0.3, 1.3, 0.2]} pos={[0, 0.65, 0]}>
        <Pintura color={C.negro} />
      </Caja>
      <Caja tam={[1.2, 0.06, 0.7]} pos={[0, 0.03, 0]}>
        <Pintura color={C.negro} />
      </Caja>
      <Caja tam={[3.6, 2.2, 0.12]} pos={[0, 2.2, 0]}>
        <Pintura color={C.negro} />
      </Caja>
      <mesh position={[0, 2.2, 0.065]}>
        <planeGeometry args={[3.4, 2.0]} />
        <Plano color="#ffffff" textura={imagen} vidrio={Math.max(0.001, encendida)} />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ escena
export const Computadora: React.FC = () => {
  const f = useCurrentFrame();
  const { en, total } = useVoz();

  const t = {
    empieza: en("Empieza con"),
    sola: en("Sola no hace nada"),
    procesador: en("Le pones el procesador"),
    ram: en("memoria RAM"),
    guarda: en("guarda lo que estás usando"),
    apagar: en("Al apagar"),
    borra: en("se borra"),
    disco: en("en el disco"),
    grafica: en("la tarjeta gráfica"),
    energia: en("necesita energía"),
    fuente: en("la fuente"),
    caja: en("La caja"),
    ventiladores: en("los ventiladores"),
    pantalla: en("Conectas la pantalla"),
    final: en("pieza por pieza", 1),
  };
  const m: Montaje = { desarma: t.empieza, rearma: t.pantalla };

  const s = {
    placa: 1,
    procesador: presencia(f, t.procesador, m),
    ram: presencia(f, t.ram, m),
    disco: presencia(f, t.disco, m),
    grafica: presencia(f, t.grafica, m),
    fuente: presencia(f, t.fuente, m),
    caja: presencia(f, t.caja, m),
  };
  const completo = armado(f, m);

  // la luz baja al «apagar» y vuelve cuando aparece el disco
  const luz = 1 - 0.6 * suave(f, t.apagar, t.apagar + 8) + 0.6 * suave(f, t.disco - 8, t.disco);
  // los caminos de la placa se encienden con el procesador
  const caminos = s.procesador > 0.5;
  const placa = usePlaca(caminos);
  // ventiladores: giran cuando la caja está puesta (y siempre en el plano completo)
  const vueltas = f * 0.35;
  const giro = completo || f >= t.ventiladores ? vueltas : f * 0.05;

  // archivos (cubitos): aparecen sobre la RAM, se borran al apagar y otros entran en el disco
  const enRam = completo ? 0 : rebote(f, t.guarda) * (1 - suave(f, t.borra, t.borra + 6));
  const alDisco = completo ? 0 : suave(f, t.disco + 6, t.disco + 26);

  const pantalla = completo ? 1 : 0;

  // ---------------------------------------------------------------- cámara
  // en vertical conviene un ángulo de cámara abierto (fov 50) y planos no tan pegados
  const general: Encuadre = { pos: [5.2, 6.8, 9.8], mira: [0.4, 0.9, -0.4], fov: 50 };
  const placaCerca: Encuadre = { pos: [1.6, 4.4, 4.4], mira: [0, 0, 0], fov: 50 };
  const claves: Clave[] = [
    { f: 0, e: general },
    { f: t.empieza - 4, e: general },
    { f: t.empieza + 16, e: placaCerca },
    { f: t.procesador - 4, e: placaCerca },
    { f: t.procesador + 14, e: { pos: [0.5, 2.2, 1.9], mira: [-0.3, 0.25, -0.35], fov: 50 } },
    { f: t.ram + 12, e: { pos: [1.8, 2.0, 1.9], mira: [0.46, 0.45, -0.35], fov: 50 } },
    { f: t.borra + 12, e: { pos: [2.0, 2.1, 2.0], mira: [0.46, 0.45, -0.35], fov: 50 } },
    { f: t.disco + 12, e: { pos: [-0.4, 2.2, 2.7], mira: [-1.05, 0.2, 0.55], fov: 50 } },
    { f: t.grafica + 12, e: { pos: [1.1, 2.6, 3.6], mira: [0.25, 0.3, 0.45], fov: 50 } },
    { f: t.fuente + 12, e: { pos: [3.7, 2.8, 3.4], mira: [2.2, 0.45, 0.3], fov: 50 } },
    { f: t.caja + 14, e: { pos: [4.4, 5.2, 8.2], mira: [0.3, 1.0, 0], fov: 50 } },
    { f: t.pantalla + 16, e: general },
  ];
  const encuadre = recorrido(claves, f);

  // ---------------------------------------------------------------- rótulos
  const rotulos: Rotulo[] = [
    { texto: "Cómo se arma una computadora, pieza por pieza", desde: 0, hasta: t.empieza, grande: true },
    { texto: "Tarjeta madre", desde: t.empieza, hasta: t.procesador },
    { texto: "Procesador: hace las cuentas", desde: t.procesador, hasta: t.ram },
    { texto: "Memoria RAM: lo que usas ahora", desde: t.ram, hasta: t.apagar },
    { texto: "Al apagar, la RAM se borra", desde: t.apagar, hasta: t.disco },
    { texto: "Disco: guarda tus archivos", desde: t.disco, hasta: t.grafica },
    { texto: "Tarjeta gráfica: dibuja la imagen", desde: t.grafica, hasta: t.energia },
    { texto: "Fuente: energía para todo", desde: t.fuente, hasta: t.caja },
    { texto: "Caja y ventiladores", desde: t.caja, hasta: t.pantalla },
    { texto: "Cómo se arma una computadora, pieza por pieza", desde: t.final, hasta: total + 60, grande: true },
  ];

  return (
    <AbsoluteFill>
      <Lienzo encuadre={encuadre} cielo={C.cielo} luz={luz}>
        {/* pared y mesa */}
        <mesh position={[0, 3, -4.2]}>
          <planeGeometry args={[30, 14]} />
          <Pintura color={C.pared} />
        </mesh>
        <Caja tam={[10, 0.3, 7]} pos={[0.5, -0.15, -0.6]}>
          <Pintura color={C.mesa} />
        </Caja>
        <Caja tam={[10, 0.08, 0.1]} pos={[0.5, -0.02, 2.9]}>
          <Pintura color={C.mesaBorde} />
        </Caja>

        {/* tarjeta madre: la pieza base */}
        <group position={[0, 0.04, 0]}>
          <Caja tam={[3.0, 0.08, 2.2]}>
            <Pintura color="#ffffff" textura={placa} brilla={caminos ? "#1f6b44" : undefined} />
          </Caja>
          <Sombra radio={1.9} pos={[0, -0.05, 0]} estira={[1, 0.75]} />
        </group>

        <Pieza s={s.procesador} pos={[-0.3, 0.12, -0.35]}>
          <Procesador giro={vueltas} />
        </Pieza>
        <Pieza s={s.ram} pos={[0.38, 0.08, -0.35]}>
          <BarraRam />
        </Pieza>
        <Pieza s={s.ram} pos={[0.55, 0.08, -0.35]}>
          <BarraRam />
        </Pieza>
        {/* archivos en la RAM */}
        {[0, 1, 2, 3, 4].map((k) => (
          <Pieza key={k} s={enRam} pos={[0.46 + (azar(k) - 0.5) * 0.4, 0.75 + azar(k + 7) * 0.25, -0.35 + (k - 2) * 0.2]}>
            <Caja tam={[0.1, 0.1, 0.1]} giro={[f * 0.03 + k, f * 0.02, 0]}>
              <Pintura color={["#f43f5e", "#38bdf8", "#facc15", "#a78bfa", "#22c55e"][k]} brilla={["#f43f5e", "#38bdf8", "#facc15", "#a78bfa", "#22c55e"][k]} />
            </Caja>
          </Pieza>
        ))}
        <Pieza s={s.disco} pos={[-1.05, 0.08, 0.55]}>
          <Disco />
        </Pieza>
        {/* archivos que entran en el disco */}
        {[0, 1, 2].map((k) =>
          alDisco > 0 && alDisco < 1 ? (
            <Caja key={k} tam={[0.09, 0.09, 0.09]} pos={[-1.05 + (k - 1) * 0.15, 0.9 - alDisco * 0.75, 0.55]}>
              <Pintura color={["#f43f5e", "#38bdf8", "#facc15"][k]} brilla={["#f43f5e", "#38bdf8", "#facc15"][k]} />
            </Caja>
          ) : null,
        )}
        <Pieza s={s.grafica} pos={[0.25, 0.08, 0.45]}>
          <TarjetaGrafica giro={vueltas} />
        </Pieza>
        <Pieza s={s.fuente} pos={[2.2, 0, 0.3]}>
          <Fuente giro={giro} />
        </Pieza>
        <Pieza s={s.caja} pos={[0, 0, 0]} caida={1.2}>
          <CajaVidrio giro={giro} />
        </Pieza>
        <Pantalla encendida={pantalla} />
      </Lienzo>
      <Rotulos lista={rotulos} />
    </AbsoluteFill>
  );
};
