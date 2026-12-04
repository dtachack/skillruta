// Pantallas: el formato «tutorial» (horizontal). Terminal, navegador, cursor, tarjetas, títulos que entran
// palabra a palabra con la voz y la ruta. Nada es una captura: todo se dibuja con el estilo del canal,
// así se puede cambiar cualquier texto y el vídeo se vuelve a generar igual.
import React from "react";
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, continueRender, delayRender, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { azar, mezcla, suave } from "./tiempo";
import { fichas, useVoz } from "./voz";

const COMUN = {
  marca: "#FF6A2B",
  verde: "#2FB37A",
  rojo: "#E5484D",
  azul: "#4C8DF6",
  amarillo: "#F2B23A",
  letra: "Outfit, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
};

/** Dos temas: oscuro (cálido) y claro (blanco). Cámbialos aquí para tu propia marca. */
export const TEMAS = {
  oscuro: {
    ...COMUN,
    fondo: ["#5A524A", "#34312E", "#0F1114"],
    luz: "rgba(255,214,170,0.16)",
    texto: "#F3EEE7",
    suave: "#A39C93",
    tarjeta: "#1D2126",
    tarjeta2: "#262B31",
    linea: "rgba(243,238,231,0.1)",
    puntos: "rgba(243,238,231,0.08)",
    sombra: "rgba(0,0,0,0.5)",
    barra: "#22262C",
    panel: "#181B1F",
  },
  claro: {
    ...COMUN,
    fondo: ["#FFFFFF", "#FCFAF7", "#F4EFE8"],
    luz: "rgba(255,190,140,0.18)",
    texto: "#1B1E22",
    suave: "#857D74",
    tarjeta: "#FFFFFF",
    tarjeta2: "#F2EDE6",
    linea: "rgba(27,30,34,0.09)",
    puntos: "rgba(27,30,34,0.09)",
    sombra: "rgba(60,45,30,0.16)",
    barra: "#F2EDE6",
    panel: "#F7F3EE",
  },
};

/** El tema en uso. Un vídeo lo elige al principio de su escena con usarTema("claro"). */
export const TEMA = { ...TEMAS.oscuro };
export const usarTema = (nombre: keyof typeof TEMAS) => Object.assign(TEMA, TEMAS[nombre]);

// La terminal siempre es oscura, en los dos temas.
const TERM = { fondo: "#121518", barra: "#22262C", texto: "#F3EEE7", suave: "#A39C93", linea: "rgba(243,238,231,0.22)" };

// Fuente Outfit (licencia OFL, en public/fuentes): el render espera a que cargue.
if (typeof document !== "undefined" && typeof FontFace !== "undefined") {
  const espera = delayRender("Fuente Outfit");
  new FontFace("Outfit", `url(${staticFile("fuentes/Outfit-Variable.ttf")})`, { weight: "100 900" })
    .load()
    .then((f) => {
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(f);
      continueRender(espera);
    })
    .catch(() => continueRender(espera));
}

/** Entrada con muelle: 0 antes de `desde`, 1 cuando llega (con un pequeño rebote). */
export const entra = (f: number, desde: number, fps = 30) =>
  f < desde ? 0 : spring({ frame: f - desde, fps, config: { damping: 15, mass: 0.7, stiffness: 150 } });

/** Fondo del canal: degradado cálido y una cuadrícula de puntos muy suave. */
export const Fondo: React.FC = () => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${TEMA.fondo[0]} 0%, ${TEMA.fondo[1]} 45%, ${TEMA.fondo[2]} 100%)` }}>
    <AbsoluteFill style={{ background: `radial-gradient(1300px 760px at 16% -4%, ${TEMA.luz}, transparent 70%)` }} />
  </AbsoluteFill>
);

const Puntos: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: -400,
      backgroundImage: `radial-gradient(${TEMA.puntos} 1.7px, transparent 1.7px)`,
      backgroundSize: "44px 44px",
    }}
  />
);

export type Plano = {
  /** fotograma en que empieza (normalmente en("frase")) */
  desde: number;
  /** cómo entra: corte seco, latigazo de lado o subiendo */
  entrada?: "corte" | "latigo" | "sube";
  /** cuánto se acerca la cámara durante el plano (0,04 = 4 %); negativo para alejarse */
  acerca?: number;
  /** hacia dónde se acerca, en CSS («50% 50%», «20% 60%»…) */
  origen?: string;
  /** el contenido; f es el fotograma del vídeo (el mismo que da en()), hasta = cuándo empieza el plano siguiente */
  escena: (f: number, hasta: number) => React.ReactNode;
};

/** Planos que se cortan con la voz. La cámara nunca se queda quieta: cada plano se acerca un poco. */
export const Planos: React.FC<{ lista: Plano[] }> = ({ lista }) => {
  const f = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();
  const orden = [...lista].sort((a, b) => a.desde - b.desde);
  let k = orden.findIndex((p, i) => f >= p.desde && (i === orden.length - 1 || f < orden[i + 1].desde));
  if (k < 0) k = 0;
  const p = orden[k];
  const hasta = k < orden.length - 1 ? orden[k + 1].desde : durationInFrames;
  const local = Math.max(0, f - p.desde);
  const t = local / Math.max(1, hasta - p.desde);
  const zoom = 1 + (p.acerca ?? 0.04) * Easing.inOut(Easing.quad)(t);
  let dx = 0;
  let dy = 0;
  let borroso = 0;
  if (p.entrada === "latigo" && local < 10) {
    const e = 1 - Easing.out(Easing.cubic)(local / 10);
    dx = e * width * 0.42 * (k % 2 ? -1 : 1);
    borroso = e * 26;
  }
  if (p.entrada === "sube" && local < 12) {
    const e = 1 - Easing.out(Easing.cubic)(local / 12);
    dy = e * 260;
    borroso = e * 14;
  }
  return (
    <AbsoluteFill>
      <Fondo />
      <AbsoluteFill
        style={{
          transform: `translate(${dx}px, ${dy}px) scale(${zoom})`,
          transformOrigin: p.origen ?? "50% 50%",
          filter: borroso > 0.5 ? `blur(${borroso}px)` : undefined,
        }}
      >
        <Puntos />
        {p.escena(f, hasta)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Título que entra palabra a palabra (de borroso a nítido) justo cuando la voz dice cada palabra.
 * `frase` es el trozo de la narración que se lee; `texto` lo que se ve (si es igual, se puede omitir).
 */
export const Titulo: React.FC<{
  f: number;
  frase?: string;
  vez?: number;
  texto?: string;
  desde?: number;
  resalta?: string[];
  tam?: number;
  x?: number;
  y?: number;
  ancho?: number;
  alinea?: "center" | "left";
  color?: string;
  peso?: number;
}> = ({ f, frase, vez = 0, texto, desde, resalta = [], tam = 96, x = 960, y = 540, ancho = 1500, alinea = "center", color = TEMA.texto, peso = 800 }) => {
  const voz = useVoz();
  const palabras = (texto ?? frase ?? "").split(/\s+/).filter(Boolean);
  let tiempos: number[];
  if (frase) {
    const t = voz.palabrasDe(frase, vez);
    tiempos =
      t.length === palabras.length
        ? t
        : palabras.map((_, i) => Math.round(mezcla(t[0], t[t.length - 1], palabras.length > 1 ? i / (palabras.length - 1) : 0)));
  } else {
    tiempos = palabras.map((_, i) => (desde ?? 0) + i * 3);
  }
  const marcadas = new Set(resalta.flatMap(fichas));
  return (
    <div
      style={{
        position: "absolute",
        left: alinea === "center" ? x - ancho / 2 : x,
        top: y,
        width: ancho,
        transform: "translateY(-50%)",
        textAlign: alinea,
        fontFamily: TEMA.letra,
        fontWeight: peso,
        fontSize: tam,
        lineHeight: 1.12,
        letterSpacing: -1,
        color,
      }}
    >
      {palabras.map((p, i) => {
        const e = suave(f, tiempos[i] - 2, tiempos[i] + 7, Easing.out(Easing.cubic));
        const naranja = fichas(p).some((t) => marcadas.has(t));
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: tam * 0.26,
              opacity: e,
              filter: e < 0.98 ? `blur(${(1 - e) * 14}px)` : undefined,
              transform: `translateY(${(1 - e) * 24}px)`,
              color: naranja ? TEMA.marca : undefined,
            }}
          >
            {p}
          </span>
        );
      })}
    </div>
  );
};

/** Pastilla de texto (etiquetas, pasos, datos cortos). */
export const Chip: React.FC<{ texto: React.ReactNode; x: number; y: number; e: number; color?: string; fondo?: string; tam?: number; centro?: boolean }> = ({
  texto,
  x,
  y,
  e,
  color = TEMA.texto,
  fondo = TEMA.tarjeta,
  tam = 34,
  centro = true,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(${centro ? "-50%" : "0"}, -50%) scale(${0.6 + 0.4 * e})`,
      opacity: Math.min(1, e * 1.6),
      padding: `${tam * 0.42}px ${tam * 0.8}px`,
      borderRadius: 999,
      background: fondo,
      color,
      fontFamily: TEMA.letra,
      fontWeight: 700,
      fontSize: tam,
      whiteSpace: "nowrap",
      boxShadow: `0 14px 40px ${TEMA.sombra}, 0 0 0 1px ${TEMA.linea}`,
    }}
  >
    {texto}
  </div>
);

/** Tarjeta oscura que entra con muelle. */
export const Tarjeta: React.FC<{ x: number; y: number; w: number; h: number; e: number; children?: React.ReactNode; borde?: string; fondo?: string }> = ({
  x,
  y,
  w,
  h,
  e,
  children,
  borde,
  fondo = TEMA.tarjeta,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 28,
      background: fondo,
      boxShadow: `0 30px 80px ${TEMA.sombra}, 0 0 0 ${borde ? 3 : 1}px ${borde ?? TEMA.linea}`,
      opacity: Math.min(1, e * 1.6),
      transform: `translateY(${(1 - e) * 70}px) scale(${0.85 + 0.15 * e})`,
      overflow: "hidden",
    }}
  >
    {children}
  </div>
);

/** Raya que tacha algo (p de 0 a 1). */
export const Tacha: React.FC<{ p: number; color?: string; grueso?: number }> = ({ p, color = TEMA.marca, grueso = 12 }) => (
  <div
    style={{
      position: "absolute",
      left: "8%",
      top: "50%",
      width: `${84 * p}%`,
      height: grueso,
      marginTop: -grueso / 2,
      borderRadius: grueso,
      background: color,
      transform: "rotate(-14deg)",
      transformOrigin: "left center",
    }}
  />
);

/** Ventana dibujada: terminal o navegador (con su barra de dirección). */
export const Ventana: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  e?: number;
  tipo?: "terminal" | "navegador" | "archivos";
  titulo?: string;
  url?: string;
  children?: React.ReactNode;
}> = ({ x, y, w, h, e = 1, tipo = "terminal", titulo, url, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 22,
      background: tipo === "terminal" ? TERM.fondo : TEMA.tarjeta,
      boxShadow: `0 50px 110px ${TEMA.sombra}, 0 0 0 1px ${TEMA.linea}`,
      overflow: "hidden",
      opacity: Math.min(1, e * 1.6),
      transform: `translateY(${(1 - e) * 90}px) scale(${0.9 + 0.1 * e})`,
    }}
  >
    <div style={{ height: 54, display: "flex", alignItems: "center", gap: 11, padding: "0 22px", background: tipo === "terminal" ? TERM.barra : TEMA.barra, borderBottom: `1px solid ${TEMA.linea}` }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 15, height: 15, borderRadius: 8, background: tipo === "terminal" ? "#454B53" : "#D4CCC2" }} />
      ))}
      {tipo === "navegador" ? (
        <div
          style={{
            marginLeft: 22,
            flex: 1,
            height: 34,
            borderRadius: 17,
            background: TEMA.tarjeta,
            color: TEMA.suave,
            fontFamily: TEMA.mono,
            fontSize: 20,
            display: "flex",
            alignItems: "center",
            padding: "0 20px",
          }}
        >
          {url}
        </div>
      ) : (
        <div style={{ flex: 1, textAlign: "center", color: tipo === "terminal" ? TERM.suave : TEMA.suave, fontFamily: TEMA.letra, fontWeight: 500, fontSize: 21, marginRight: 70 }}>{titulo}</div>
      )}
    </div>
    <div style={{ position: "absolute", top: 54, left: 0, right: 0, bottom: 0 }}>{children}</div>
  </div>
);

export type LineaTerminal = {
  /** fotograma en que aparece (o empieza a escribirse) */
  f: number;
  texto: string;
  /**
   * yo: lo que tú le escribes a Claude (se teclea en la caja de abajo y sube al enviarlo)
   * comando: un comando de la terminal ($ …), tecleado
   * claude: lo que responde Claude · herramienta: lo que hace (lee, escribe, ejecuta)
   * mas / menos: líneas de código añadidas o quitadas · ok: terminado · suave: texto gris
   * permiso: Claude pide permiso antes de ejecutar algo
   */
  tipo?: "yo" | "comando" | "claude" | "herramienta" | "mas" | "menos" | "ok" | "suave" | "permiso";
  /** letras por fotograma al teclear (yo y comando) */
  cps?: number;
};

const tecleado = (l: LineaTerminal, f: number) => Math.floor((f - l.f) * (l.cps ?? 1.6));

/** Contenido de una terminal con Claude Code: lo tecleado, las respuestas y la caja para escribir. */
export const Terminal: React.FC<{ f: number; lineas: LineaTerminal[]; tam?: number; alto: number; caja?: boolean }> = ({ f, lineas, tam = 26, alto, caja = true }) => {
  const lh = tam * 1.6;
  // lo que se está tecleando ahora en la caja de Claude
  const escribiendo = lineas.find((l) => l.tipo === "yo" && f >= l.f && tecleado(l, f) < l.texto.length);
  const historia = lineas.filter((l) => {
    if (f < l.f) return false;
    if (l.tipo === "yo") return tecleado(l, f) >= l.texto.length;
    return true;
  });
  const cajaAlto = caja ? lh + 34 : 0;
  const caben = Math.max(1, Math.floor((alto - cajaAlto - 40) / lh));
  const vistas = historia.slice(-caben);
  const parpadeo = Math.floor(f / 15) % 2 === 0;
  const estilo = (l: LineaTerminal): React.CSSProperties => {
    switch (l.tipo) {
      case "yo":
        return { background: "rgba(243,238,231,0.08)", color: TERM.texto, borderRadius: 8 };
      case "herramienta":
        return { color: TERM.texto, fontWeight: 700 };
      case "mas":
        return { color: "#9BE3B9", background: "rgba(47,179,122,0.14)" };
      case "menos":
        return { color: "#F2A0A3", background: "rgba(229,72,77,0.14)" };
      case "ok":
        return { color: TEMA.verde };
      case "suave":
        return { color: TERM.suave };
      default:
        return { color: TERM.texto };
    }
  };
  const prefijo = (l: LineaTerminal) => {
    switch (l.tipo) {
      case "yo":
        return <span style={{ color: TERM.suave }}>{"› "}</span>;
      case "comando":
        return <span style={{ color: TEMA.verde }}>{"$ "}</span>;
      case "claude":
        return <span style={{ color: TEMA.marca }}>{"● "}</span>;
      case "herramienta":
        return <span style={{ color: TEMA.verde }}>{"● "}</span>;
      case "mas":
        return <span>{"  + "}</span>;
      case "menos":
        return <span>{"  − "}</span>;
      case "ok":
        return <span>{"  ✓ "}</span>;
      default:
        return <span>{"  "}</span>;
    }
  };
  return (
    <div style={{ position: "absolute", inset: 0, padding: "22px 28px", fontFamily: TEMA.mono, fontSize: tam }}>
      {vistas.map((l, i) => {
        if (l.tipo === "permiso") {
          const opciones = ["Sí", "Sí, y no volver a preguntar", "No"];
          return (
            <div key={i} style={{ border: `2px solid ${TEMA.marca}`, borderRadius: 12, padding: "12px 18px", margin: "6px 0", color: TERM.texto }}>
              <div style={{ fontWeight: 700 }}>{l.texto}</div>
              {opciones.map((o, j) => (
                <div key={j} style={{ color: j === 0 ? TEMA.marca : TERM.suave, lineHeight: `${lh}px` }}>
                  {j === 0 ? "❯ " : "  "}
                  {j + 1}. {o}
                </div>
              ))}
            </div>
          );
        }
        const texto = l.tipo === "comando" ? l.texto.slice(0, Math.max(0, tecleado(l, f))) : l.texto;
        return (
          <div key={i} style={{ ...estilo(l), lineHeight: `${lh}px`, whiteSpace: "pre", overflow: "hidden", textOverflow: "ellipsis", padding: "0 8px" }}>
            {prefijo(l)}
            {texto}
            {l.tipo === "comando" && tecleado(l, f) < l.texto.length && parpadeo ? "▌" : null}
          </div>
        );
      })}
      {caja ? (
        <div
          style={{
            position: "absolute",
            left: 24,
            right: 24,
            bottom: 20,
            height: lh + 18,
            border: `2px solid ${TERM.linea}`,
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
            color: TERM.texto,
            whiteSpace: "pre",
            overflow: "hidden",
          }}
        >
          <span style={{ color: TERM.suave }}>{"› "}</span>
          {escribiendo ? escribiendo.texto.slice(0, tecleado(escribiendo, f)) : ""}
          <span style={{ opacity: parpadeo ? 1 : 0, color: TERM.texto }}>▌</span>
        </div>
      ) : null}
    </div>
  );
};

/** Puntero del ratón que va de un punto a otro y hace clic donde se le pide. */
export const Cursor: React.FC<{ f: number; puntos: { f: number; x: number; y: number; clic?: boolean }[] }> = ({ f, puntos }) => {
  if (!puntos.length || f < puntos[0].f) return null;
  let x = puntos[puntos.length - 1].x;
  let y = puntos[puntos.length - 1].y;
  for (let i = 0; i < puntos.length - 1; i++) {
    const a = puntos[i];
    const b = puntos[i + 1];
    if (f < b.f) {
      const t = suave(f, a.f, b.f);
      x = mezcla(a.x, b.x, t);
      y = mezcla(a.y, b.y, t);
      break;
    }
  }
  const clic = puntos.find((p) => p.clic && f >= p.f && f < p.f + 12);
  const c = clic ? (f - clic.f) / 12 : 1;
  return (
    <>
      {clic ? (
        <div
          style={{
            position: "absolute",
            left: clic.x - 10 - c * 40,
            top: clic.y - 10 - c * 40,
            width: 20 + c * 80,
            height: 20 + c * 80,
            borderRadius: "50%",
            border: `4px solid ${TEMA.marca}`,
            opacity: 1 - c,
          }}
        />
      ) : null}
      <svg
        width={44}
        height={60}
        viewBox="0 0 22 30"
        style={{ position: "absolute", left: x - 2, top: y - 2, transform: `scale(${clic && c < 0.5 ? 0.85 : 1})`, transformOrigin: "0 0", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))" }}
      >
        <path d="M1 1 L1 24 L7 18.5 L11 28 L15 26.3 L11 17 L19 17 Z" fill="#fff" stroke="#111" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </>
  );
};

/** Celular con un vídeo vertical dentro (por ejemplo, un Short que ya hiciste con este motor). */
export const Telefono: React.FC<{ x: number; y: number; alto: number; src: string; desde: number; inicio?: number; e?: number; giro?: number }> = ({
  x,
  y,
  alto,
  src,
  desde,
  inicio = 0,
  e = 1,
  giro = 0,
}) => {
  const borde = 16;
  const ancho = ((alto - borde * 2) * 9) / 16 + borde * 2;
  return (
    <div
      style={{
        position: "absolute",
        left: x - ancho / 2,
        top: y - alto / 2,
        width: ancho,
        height: alto,
        borderRadius: 56,
        background: "#0B0C0E",
        padding: borde,
        boxShadow: "0 60px 120px rgba(0,0,0,0.6), 0 0 0 3px #3A3F46",
        opacity: Math.min(1, e * 1.6),
        transform: `translateY(${(1 - e) * 300}px) rotate(${giro * (1 - e) + giro * 0.2}deg)`,
      }}
    >
      <div style={{ width: "100%", height: "100%", borderRadius: 42, overflow: "hidden", background: "#000", position: "relative" }}>
        <Sequence from={desde} layout="none">
          <OffthreadVideo src={staticFile(src)} muted trimBefore={Math.round(inicio * 30)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </Sequence>
      </div>
    </div>
  );
};

/** Carpeta que se abre (abre de 0 a 1). */
export const Carpeta: React.FC<{ x: number; y: number; ancho: number; abre: number; e?: number; nombre?: string }> = ({ x, y, ancho, abre, e = 1, nombre }) => {
  const alto = ancho * 0.8;
  return (
    <div style={{ position: "absolute", left: x - ancho / 2, top: y - alto / 2, width: ancho, height: alto, opacity: Math.min(1, e * 1.6), transform: `scale(${0.7 + 0.3 * e})` }}>
      <svg width={ancho} height={alto} viewBox="0 0 200 160" style={{ overflow: "visible" }}>
        <path d="M10 30 Q10 18 22 18 H74 Q80 18 84 23 L92 32 H178 Q190 32 190 44 V140 Q190 152 178 152 H22 Q10 152 10 140 Z" fill="#B8781F" />
        <rect x={28} y={40 - abre * 26} width={144} height={100} rx={6} fill="#F3EEE7" />
        <rect x={42} y={56 - abre * 26} width={90} height={7} rx={3} fill="#C9C2B8" />
        <rect x={42} y={70 - abre * 26} width={110} height={7} rx={3} fill="#C9C2B8" />
        <g style={{ transform: `skewX(${-abre * 14}deg) scaleY(${1 - abre * 0.22})`, transformOrigin: "100px 152px" }}>
          <path d="M10 58 Q10 48 22 48 H178 Q190 48 190 58 V140 Q190 152 178 152 H22 Q10 152 10 140 Z" fill={TEMA.amarillo} />
        </g>
      </svg>
      {nombre ? (
        <div style={{ position: "absolute", top: alto + 18, left: -200, right: -200, textAlign: "center", fontFamily: TEMA.mono, fontSize: ancho * 0.1, color: TEMA.texto }}>{nombre}</div>
      ) : null}
    </div>
  );
};

/** Onda de voz (barras). Si `suena`, las barras se mueven. */
export const Onda: React.FC<{ f: number; ancho: number; alto: number; barras?: number; color?: string; suena?: boolean; semilla?: number; p?: number }> = ({
  f,
  ancho,
  alto,
  barras = 42,
  color = TEMA.texto,
  suena = false,
  semilla = 1,
  p = 1,
}) => (
  <div style={{ display: "flex", alignItems: "center", gap: ancho / barras / 3, width: ancho, height: alto }}>
    {Array.from({ length: barras }, (_, i) => {
      const base = 0.25 + 0.75 * azar(semilla * 100 + i) * Math.sin((Math.PI * (i + 0.5)) / barras);
      const vivo = suena ? 0.55 + 0.45 * Math.abs(Math.sin(f * 0.35 + i * 1.7)) : 1;
      const visible = i / barras <= p ? 1 : 0.15;
      return <div key={i} style={{ flex: 1, height: `${Math.max(8, base * vivo * 100)}%`, borderRadius: 99, background: color, opacity: visible }} />;
    })}
  </div>
);

/** Iconos sencillos dibujados con trazos. */
export const Icono: React.FC<{ tipo: "compu" | "terminal" | "micro" | "lapiz" | "editor" | "dolar" | "candado"; tam?: number; color?: string }> = ({
  tipo,
  tam = 120,
  color = TEMA.texto,
}) => {
  const t = { fill: "none", stroke: color, strokeWidth: 6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={tam} height={tam} viewBox="0 0 100 100">
      {tipo === "compu" && (
        <>
          <rect x={18} y={22} width={64} height={44} rx={5} {...t} />
          <path d="M8 76 H92 L86 84 H14 Z" {...t} />
        </>
      )}
      {tipo === "terminal" && (
        <>
          <rect x={10} y={18} width={80} height={64} rx={9} {...t} />
          <path d="M26 40 L38 50 L26 60" {...t} />
          <path d="M46 62 H66" {...t} />
        </>
      )}
      {tipo === "micro" && (
        <>
          <rect x={36} y={12} width={28} height={46} rx={14} {...t} />
          <path d="M24 46 Q24 72 50 72 Q76 72 76 46" {...t} />
          <path d="M50 72 V88 M36 88 H64" {...t} />
        </>
      )}
      {tipo === "lapiz" && (
        <>
          <path d="M22 78 L28 58 L66 20 L80 34 L42 72 Z" {...t} />
          <path d="M58 28 L72 42" {...t} />
        </>
      )}
      {tipo === "editor" && (
        <>
          <rect x={10} y={16} width={80} height={68} rx={8} {...t} />
          <path d="M20 58 H50 M56 58 H80 M20 70 H38 M44 70 H72" {...t} />
          <path d="M60 50 V78" stroke={TEMA.marca} strokeWidth={5} strokeLinecap="round" />
          <rect x={28} y={26} width={44} height={22} rx={3} {...t} />
        </>
      )}
      {tipo === "dolar" && (
        <>
          <circle cx={50} cy={50} r={38} {...t} />
          <path d="M62 36 Q58 30 50 30 Q38 30 38 40 Q38 48 50 50 Q62 52 62 60 Q62 70 50 70 Q42 70 38 64 M50 22 V30 M50 70 V78" {...t} />
        </>
      )}
      {tipo === "candado" && (
        <>
          <rect x={22} y={44} width={56} height={42} rx={7} {...t} />
          <path d="M34 44 V32 Q34 16 50 16 Q66 16 66 32 V44" {...t} />
        </>
      )}
    </svg>
  );
};

/** La ruta del canal: una línea naranja que se dibuja y se ilumina parada a parada. */
export const Ruta: React.FC<{ f: number; paradas: { texto: string; f: number }[]; y?: number; desde: number }> = ({ f, paradas, y = 560, desde }) => {
  const n = paradas.length;
  const xs = paradas.map((_, i) => 230 + (i * (1920 - 460)) / (n - 1));
  const ys = paradas.map((_, i) => y + (i % 2 ? -70 : 70));
  const puntos = [{ x: 60, y: y + 140 }, ...xs.map((x, i) => ({ x, y: ys[i] })), { x: 1880, y: y - 120 }];
  const largos = puntos.slice(1).map((p, i) => Math.hypot(p.x - puntos[i].x, p.y - puntos[i].y));
  const total = largos.reduce((a, b) => a + b, 0);
  // hasta dónde llega la línea: a cada parada en su palabra
  const llegada = (i: number) => largos.slice(0, i + 1).reduce((a, b) => a + b, 0);
  let largo = 0;
  if (f >= desde) {
    largo = llegada(0) * suave(f, desde, paradas[0].f);
    for (let i = 1; i < n; i++) if (f >= paradas[i - 1].f) largo = mezcla(llegada(i - 1), llegada(i), suave(f, paradas[i - 1].f, paradas[i].f));
    if (f >= paradas[n - 1].f) largo = mezcla(llegada(n - 1), total, suave(f, paradas[n - 1].f, paradas[n - 1].f + 20));
  }
  const d = puntos.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={d} fill="none" stroke={TEMA.linea} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 26" />
        <path d={d} fill="none" stroke={TEMA.marca} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${largo} ${total}`} />
      </svg>
      {paradas.map((p, i) => {
        const e = entra(f, p.f);
        const encendida = f >= p.f;
        const arriba = i % 2 === 1;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: xs[i] - 34,
                top: ys[i] - 34,
                width: 68,
                height: 68,
                borderRadius: 34,
                background: encendida ? TEMA.marca : TEMA.tarjeta,
                border: `5px solid ${encendida ? TEMA.tarjeta : TEMA.suave}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: TEMA.letra,
                fontWeight: 800,
                fontSize: 32,
                color: encendida ? "#FFFFFF" : TEMA.texto,
                transform: `scale(${1 + 0.25 * Math.max(0, 1 - Math.abs(f - p.f - 6) / 8)})`,
              }}
            >
              {i + 1}
            </div>
            <div
              style={{
                position: "absolute",
                left: xs[i] - 180,
                width: 360,
                top: arriba ? ys[i] - 150 : ys[i] + 60,
                textAlign: "center",
                fontFamily: TEMA.letra,
                fontWeight: 700,
                fontSize: 38,
                lineHeight: 1.1,
                color: encendida ? TEMA.texto : TEMA.suave,
                opacity: 0.35 + 0.65 * e,
                transform: `translateY(${(1 - e) * (arriba ? -20 : 20)}px)`,
              }}
            >
              {p.texto}
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};
