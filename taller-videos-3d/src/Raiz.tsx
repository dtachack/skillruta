import React from "react";
import { Registrar } from "./taller/video";
import { VIDEOS } from "./videos/lista";

// Cada vídeo de src/videos/lista.ts aparece en el estudio (npm run estudio).
export const Raiz: React.FC = () => (
  <>
    {VIDEOS.map((def) => (
      <Registrar key={def.id} def={def} />
    ))}
  </>
);
