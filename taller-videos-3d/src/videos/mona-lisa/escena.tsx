// «El hombre que se robó la Mona Lisa»: ejemplo del formato historia.
// 27 tomas de 1-3 segundos; cada una empieza en una frase de la voz (en("…")) y su cámara se mueve siempre.
import React from "react";
import { Personaje, Traje } from "../../taller/personaje";
import { Toma, Tomas, aleja, desliza, empuja, orbita } from "../../taller/tomas";
import { mezcla } from "../../taller/tiempo";
import { useVoz } from "../../taller/voz";
import { Bloque, Calle, Celda, Cuarto, Museo, Oficina, Servicio, Vitrina } from "./escenarios";

// ---------- reparto ----------
const VINCENZO: Traje = { ropa: "#7a5a3c", gorro: "gorra", colorGorro: "#4a3f35", bigote: true };
const VINCENZO_BATA: Traje = { ...VINCENZO, ropa: "#f4f2ec", bata: true };
const GUARDIA: Traje = { ropa: "#2f3e63", gorro: "policia", colorGorro: "#2f3e63" };
const EMPLEADO_1: Traje = { ropa: "#f4f2ec", bata: true, gorro: "calvo", gafas: "redondas" };
const EMPLEADO_2: Traje = { ropa: "#f4f2ec", bata: true, gorro: "peinado", colorGorro: "#8a5a2b" };
const PLOMERO: Traje = { ropa: "#3f72b8", gorro: "gorra", colorGorro: "#c0392b", bigote: true };
const PINTOR: Traje = { ropa: "#7a4b8c", gorro: "boina", colorGorro: "#22252b" };
const POLICIA: Traje = { ropa: "#24324f", gorro: "policia", colorGorro: "#24324f", bigote: true, gafas: "sol" };
const SOSPECHOSO: Traje = { ropa: "#ffffff", rayas: "#1f3b8a", gorro: "pelo", colorGorro: "#141414" };
const COMERCIANTE: Traje = { ropa: "#3b3b44", corbata: "#a8323a", gafas: "redondas", gorro: "peinado", colorGorro: "#9a9a9a" };
const EXPERTO: Traje = { ropa: "#5a4632", bigote: true, gorro: "calvo" };
const GENTE: Traje[] = [
  { ropa: "#c0563a", gorro: "pelo", colorGorro: "#5a3a1a" },
  { ropa: "#3a8c6b", gorro: "boina", colorGorro: "#2b2b2b" },
  { ropa: "#e0b13a", gorro: "peinado", colorGorro: "#1d1d1d", gafas: "redondas" },
  { ropa: "#6a5acd", gorro: "gorra", colorGorro: "#333" },
];

const DIA = "#a9d4f0";
const NOCHE = "#0b0f1f";

export const MonaLisa: React.FC = () => {
  const { en } = useVoz();
  // ola: un brazo que saluda; golpe: un brazo que martilla
  const ola = (f: number) => 140 + Math.sin(f * 0.5) * 22;
  const golpe = (f: number) => 105 + Math.abs(Math.sin(f * 0.45)) * 45;

  const tomas: Toma[] = [
    {
      desde: 0,
      camara: empuja([0.1, 1.7, -2.4], [-0.5, 1.5, -8.6], 0.25, 50),
      escena: () => (
        <>
          <Museo mona="vitrina" />
          <Personaje traje={VINCENZO} gesto="picaro" pos={[-0.9, 0, -7.4]} brazos={[12, 30]} semilla={1} />
        </>
      ),
    },
    {
      desde: en("se robó la Mona Lisa"),
      camara: aleja([0.4, 1.7, -1.6], [0, 1.4, -6.5], 0.4, 42),
      escena: (f, d) => (
        <>
          <Museo mona="vacio" />
          <Personaje traje={VINCENZO} gesto="picaro" pos={[0, 0, mezcla(-7.6, -5.6, f / d)]} camina lleva="cuadro" brazos={[12, 20]} semilla={1} />
        </>
      ),
    },
    {
      desde: en("Y nadie se dio"),
      camara: orbita([0, 1.2, -3.9], 3.2, 1.6, -35, 5, 42),
      escena: () => (
        <>
          <Museo mona="vacio" />
          <Personaje traje={GUARDIA} gesto="dormido" pos={[0, 0.02, -3.75]} sentado semilla={4} />
        </>
      ),
    },
    {
      desde: en("Se llamaba"),
      entrada: "latigo",
      camara: empuja([-1.4, 1.6, -1.4], [-2.2, 1.4, -5.4], 0.2, 48),
      escena: (f) => (
        <>
          <Museo mona="vitrina" />
          <Personaje traje={VINCENZO} gesto="feliz" pos={[-2.2, 0, -5.4]} brazos={[12, ola(f)]} semilla={1} />
        </>
      ),
    },
    {
      desde: en("haciendo vitrinas"),
      camara: orbita([1.4, 1.1, -6], 4.6, 1.7, 30, -10, 48),
      escena: (f) => (
        <>
          <Museo mona="vitrina" />
          <Bloque tam={[1.6, 0.1, 0.9]} pos={[1.9, 0.9, -6.1]} color="#6b4226" />
          <Bloque tam={[1.5, 0.85, 0.8]} pos={[1.9, 0.43, -6.1]} color="#4d2f1a" />
          <Vitrina tam={[0.8, 0.9, 0.5]} pos={[1.9, 1.4, -6.1]} />
          <Personaje traje={VINCENZO} gesto="normal" pos={[0.9, 0, -5.8]} brazos={[20, golpe(f)]} lleva="martillo" semilla={1} />
        </>
      ),
    },
    {
      desde: en("Incluida la de"),
      camara: empuja([0.3, 1.7, -4.4], [0.45, 1.6, -9.4], 0.3, 48),
      escena: () => (
        <>
          <Museo mona="vitrina" />
          <Personaje traje={VINCENZO} gesto="feliz" pos={[0.95, 0, -8.9]} brazos={[12, 95]} mira={-1} semilla={1} />
        </>
      ),
    },
    {
      desde: en("Un lunes"),
      entrada: "latigo",
      cielo: DIA,
      camara: aleja([0, 3.0, 9.5], [0, 3.6, -5], 0.4, 55),
      escena: () => <Calle />,
    },
    {
      desde: en("entró a las siete"),
      cielo: DIA,
      camara: (t) => ({ pos: [mezcla(3.6, 0.9, t) + 1.4, 1.7, 3.0], mira: [mezcla(3.6, 0.9, t) - 0.2, 1.3, -2.4], fov: 46 }),
      escena: (f, d) => (
        <>
          <Calle />
          <Personaje traje={VINCENZO_BATA} gesto="picaro" pos={[mezcla(3.6, 0.9, f / d), 0.18, -2.4]} camina mira={-1} semilla={1} />
        </>
      ),
    },
    {
      desde: en("con la bata blanca"),
      entrada: "latigo",
      camara: orbita([0, 1.3, -2.2], 5.4, 1.6, 32, -18, 50),
      escena: () => (
        <>
          <Museo mona="vitrina" />
          <Personaje traje={VINCENZO_BATA} gesto="normal" pos={[-1.1, 0, -2.0]} semilla={1} />
          <Personaje traje={EMPLEADO_1} gesto="normal" pos={[0, 0, -2.5]} semilla={2} />
          <Personaje traje={EMPLEADO_2} gesto="normal" pos={[1.1, 0, -2.0]} semilla={3} />
        </>
      ),
    },
    {
      desde: en("Parecía uno más"),
      camara: empuja([0, 1.6, 2.6], [0, 1.4, -2.2], 0.22, 48),
      escena: () => (
        <>
          <Museo mona="vitrina" />
          <Personaje traje={EMPLEADO_1} gesto="normal" pos={[-1.1, 0, -2.2]} semilla={2} />
          <Personaje traje={VINCENZO_BATA} gesto="picaro" pos={[0, 0, -2.0]} semilla={1} />
          <Personaje traje={EMPLEADO_2} gesto="normal" pos={[1.1, 0, -2.2]} semilla={3} />
        </>
      ),
    },
    {
      desde: en("Descolgó el cuadro"),
      entrada: "latigo",
      camara: empuja([0.3, 0.8, -5.0], [0, 1.8, -9.3], 0.3, 45),
      escena: () => (
        <>
          <Museo mona="vacio" />
          <Personaje traje={VINCENZO_BATA} gesto="picaro" pos={[0.1, 0, -8.9]} brazos={[55, 55]} lleva="cuadro-frente" semilla={1} />
        </>
      ),
    },
    {
      desde: en("en una escalera"),
      camara: aleja([1.6, 1.9, 4.6], [-2.1, 1.0, 0.4], 0.42, 45),
      escena: () => (
        <>
          <Servicio puerta="cerrada" />
          <Personaje traje={VINCENZO_BATA} gesto="picaro" pos={[-2.4, 0.2, 0.55]} sentado lleva="cuadro-frente" brazos={[55, 55]} semilla={1} />
          {/* el marco dorado y la vitrina, en el suelo */}
          <group position={[-0.9, 0.03, 1.2]} rotation={[0, 0.4, 0]}>
            <Bloque tam={[0.95, 0.06, 0.12]} pos={[0, 0, -0.6]} color="#c49a3a" />
            <Bloque tam={[0.95, 0.06, 0.12]} pos={[0, 0, 0.6]} color="#c49a3a" />
            <Bloque tam={[0.12, 0.06, 1.3]} pos={[-0.42, 0, 0]} color="#c49a3a" />
            <Bloque tam={[0.12, 0.06, 1.3]} pos={[0.42, 0, 0]} color="#c49a3a" />
          </group>
          <Vitrina tam={[1.0, 1.3, 0.2]} pos={[0.2, 0.66, 0.1]} />
        </>
      ),
    },
    {
      desde: en("Pero la puerta"),
      entrada: "latigo",
      camara: empuja([0.0, 1.6, -0.4], [1.3, 1.4, -4.6], 0.3, 42),
      escena: () => (
        <>
          <Servicio puerta="cerrada" />
          <Personaje traje={VINCENZO_BATA} gesto="preocupado" pos={[1.1, 0, -4.1]} brazos={[75, 20]} lleva="cuadro" semilla={1} />
        </>
      ),
    },
    {
      desde: en("pasó un plomero"),
      camara: desliza([-1.6, 1.6, 0.6], [0, 1.6, 0.6], [0.25, 0, -1], 42),
      escena: (f, d) => (
        <>
          <Servicio puerta="cerrada" />
          <Personaje traje={PLOMERO} gesto="feliz" pos={[mezcla(-1.2, 0.2, f / d), 0, -3.4]} camina lleva="llave" brazos={[12, 40]} semilla={5} />
          <Personaje traje={VINCENZO_BATA} gesto="preocupado" pos={[1.6, 0, -4.2]} lleva="cuadro" semilla={1} />
        </>
      ),
    },
    {
      desde: en("se la abrió"),
      camara: empuja([1.0, 1.6, 0.2], [1.0, 1.4, -4.8], 0.32, 42),
      escena: (f, d) => (
        <>
          <Servicio puerta="abierta" />
          <Personaje traje={PLOMERO} gesto="feliz" pos={[0.1, 0, -3.9]} brazos={[12, 100]} lleva="llave" semilla={5} />
          <Personaje traje={VINCENZO_BATA} gesto="feliz" pos={[mezcla(1.6, 1.3, f / d), 0, mezcla(-3.8, -4.6, f / d)]} camina lleva="cuadro" semilla={1} />
        </>
      ),
    },
    {
      desde: en("Al día siguiente"),
      entrada: "latigo",
      camara: orbita([0.4, 1.5, -8.2], 4.6, 1.7, -38, 0, 48),
      escena: () => (
        <>
          <Museo mona="vacio" />
          <Personaje traje={PINTOR} gesto="susto" pos={[0.6, 0, -7.6]} brazos={[45, 20]} lleva="paleta" semilla={6} />
        </>
      ),
    },
    {
      desde: en("La policía sospechó"),
      entrada: "latigo",
      camara: empuja([0.3, 1.7, 2.6], [0, 1.4, -1.8], 0.36, 42),
      escena: () => (
        <>
          <Oficina />
          <Personaje traje={POLICIA} gesto="enojado" pos={[0, 0, -2.0]} brazos={[60, 60]} habla semilla={7} />
        </>
      ),
    },
    {
      desde: en("Hasta de Pablo"),
      camara: orbita([0.2, 1.1, -0.6], 3.6, 1.7, 42, 14, 42),
      escena: () => (
        <>
          <Oficina />
          <Personaje traje={POLICIA} gesto="enojado" pos={[0, 0, -2.0]} brazos={[12, 90]} semilla={7} />
          <Bloque tam={[0.6, 0.08, 0.6]} pos={[0.3, 0.5, 0.25]} color="#55331c" />
          <Bloque tam={[0.6, 0.8, 0.08]} pos={[0.3, 0.9, 0.55]} color="#55331c" />
          <Personaje traje={SOSPECHOSO} gesto="preocupado" pos={[0.3, 0, 0.15]} sentado semilla={8} />
        </>
      ),
    },
    {
      desde: en("Y la Mona Lisa"),
      entrada: "latigo",
      cielo: NOCHE,
      luz: 0.6,
      camara: empuja([2.6, 1.7, 2.8], [1.2, 0.6, -1.2], 0.35, 42),
      escena: () => <Cuarto vista="paris" baul="cerrado" />,
    },
    {
      desde: en("Escondida en un baúl"),
      cielo: NOCHE,
      luz: 0.6,
      camara: orbita([0.7, 0.9, -1.0], 3.6, 1.7, -34, -6, 46),
      escena: () => (
        <>
          <Cuarto vista="paris" baul="abierto" />
          <Personaje traje={VINCENZO} gesto="feliz" pos={[0.1, 0, -1.2]} brazos={[40, 40]} semilla={1} />
        </>
      ),
    },
    {
      desde: en("Durante dos años"),
      cielo: NOCHE,
      luz: 0.5,
      camara: aleja([0.6, 2.0, 3.2], [-1.8, 1.1, -0.8], 0.4, 48),
      escena: () => (
        <>
          <Cuarto vista="paris" baul="cerrado" />
          <Personaje traje={VINCENZO} gesto="dormido" pos={[-2.2, 0.31, -0.6]} sentado semilla={1} />
        </>
      ),
    },
    {
      desde: en("En mil novecientos trece"),
      entrada: "latigo",
      cielo: DIA,
      camara: orbita([0.8, 1.3, -0.6], 3.7, 1.6, -22, 10, 42),
      escena: () => (
        <>
          <Cuarto vista="florencia" />
          <Personaje traje={VINCENZO} gesto="feliz" pos={[1.4, 0, -0.4]} brazos={[55, 55]} lleva="cuadro-frente" semilla={1} />
          <Personaje traje={COMERCIANTE} gesto="normal" pos={[0.1, 0, -0.9]} semilla={9} />
        </>
      ),
    },
    {
      desde: en("llamó a un experto"),
      cielo: DIA,
      camara: empuja([0.9, 1.6, 4.0], [1.6, 1.3, 0.7], 0.25, 48),
      escena: () => (
        <>
          <Cuarto vista="florencia" mesaConCuadro />
          <Personaje traje={EXPERTO} gesto="normal" pos={[1.4, 0, 0.6]} brazos={[12, 80]} lleva="lupa" semilla={10} />
        </>
      ),
    },
    {
      desde: en("Era la verdadera"),
      cielo: DIA,
      camara: empuja([0.9, 1.65, 3.2], [1.45, 1.55, 0.6], 0.28, 42),
      escena: () => (
        <>
          <Cuarto vista="florencia" mesaConCuadro />
          <Personaje traje={EXPERTO} gesto="susto" pos={[1.4, 0, 0.6]} brazos={[50, 80]} lleva="lupa" semilla={10} />
        </>
      ),
    },
    {
      desde: en("Y llamaron a la policía"),
      cielo: DIA,
      camara: aleja([0.3, 1.9, 4.2], [0.2, 1.3, -0.3], 0.4, 45),
      escena: () => (
        <>
          <Cuarto vista="florencia" />
          <Personaje traje={COMERCIANTE} gesto="normal" pos={[0.1, 0, -1.3]} semilla={9} />
          <Personaje traje={VINCENZO} gesto="susto" pos={[1.1, 0, -0.3]} brazos={[70, 70]} semilla={1} />
          <Personaje traje={POLICIA} gesto="enojado" pos={[-1.0, 0, 0.6]} brazos={[12, 90]} semilla={7} />
        </>
      ),
    },
    {
      desde: en("Cumplió siete meses"),
      entrada: "latigo",
      cielo: NOCHE,
      luz: 0.75,
      camara: empuja([1.5, 1.7, 1.7], [-0.8, 1.2, -1.8], 0.3, 48),
      escena: () => (
        <>
          <Celda />
          <Personaje traje={VINCENZO} gesto="preocupado" pos={[-0.9, 0.3, -1.75]} sentado semilla={1} />
        </>
      ),
    },
    {
      desde: en("la Mona Lisa volvió"),
      entrada: "latigo",
      camara: aleja([0.4, 2.3, -0.8], [0, 1.7, -9.5], 0.55, 45),
      escena: () => (
        <>
          <Museo mona="vitrina" />
          {GENTE.map((t, k) => (
            <Personaje key={k} traje={t} gesto={k % 2 ? "susto" : "feliz"} pos={[-1.8 + k * 1.2, 0, -7.0 + (k % 2) * 0.4]} semilla={11 + k} />
          ))}
        </>
      ),
    },
  ];

  return <Tomas lista={tomas} />;
};
