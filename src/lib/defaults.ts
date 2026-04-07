import type { ParticleInsets, ParticleStudioConfig, SceneMode } from "./types";

export const DEFAULT_INSETS: ParticleInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

export const SCENE_OPTIONS: Array<{ mode: SceneMode; label: string; detail: string }> = [
  { mode: "chaos", label: "Chaos", detail: "Random energy field" },
  { mode: "text", label: "Text", detail: "Compose glyph silhouettes" },
  { mode: "image", label: "Image", detail: "Sample a local photo" },
  { mode: "orbit", label: "Orbit", detail: "Kinetic radial loops" },
  { mode: "rain", label: "Rain", detail: "Falling vertical streams" },
  { mode: "disperse", label: "Disperse", detail: "Shockwave bloom" },
];

export function createDefaultConfig(): ParticleStudioConfig {
  return {
    sceneMode: "chaos",
    seed: 1,
    particle: {
      spacing: 16,
      sizeMin: 1.15,
      sizeMax: 3.6,
      opacityMin: 0.16,
      opacityRange: 0.5,
      displacementGlow: 0.012,
      color: [232, 244, 255],
      background:
        "linear-gradient(160deg, #02030a 0%, #07111f 48%, #02060f 100%)",
    },
    physics: {
      mouseRadius: 180,
      repulseForce: 18,
      returnSpring: 0.04,
      friction: 0.88,
      idleDrift: 0.65,
    },
    textScene: {
      text: "TAHOE",
      fontFamily: `"SF Pro Display", "Segoe UI", sans-serif`,
      fontWeight: 700,
      scale: 0.84,
      invert: false,
    },
    imageScene: {
      source: null,
      threshold: 0.42,
      invert: false,
      cropMode: "contain",
      fileName: null,
    },
  };
}
