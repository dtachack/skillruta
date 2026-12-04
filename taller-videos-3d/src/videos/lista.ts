import { DefVideo } from "../taller/video";
import { Computadora } from "./computadora/escena";
import { MonaLisa } from "./mona-lisa/escena";

// Para añadir un vídeo: crea src/videos/<id>/escena.tsx, su guion en guiones/<id>.md,
// genera la voz (npm run voz:borrador -- <id>) y añádelo aquí.
export const VIDEOS: DefVideo[] = [
  // formato «pieza por pieza»
  { id: "computadora", Escena: Computadora },
  // formato «historia con personaje» (subtítulos quemados palabra a palabra)
  { id: "mona-lisa", Escena: MonaLisa, subtitulos: true, cola: 0.8 },
];
