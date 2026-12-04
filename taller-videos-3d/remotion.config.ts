import { Config } from "@remotion/cli/config";

// El lienzo 3D necesita WebGL dentro del Chrome que usa Remotion.
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
