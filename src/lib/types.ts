export type SceneMode =
  | "chaos"
  | "text"
  | "image"
  | "orbit"
  | "rain"
  | "disperse";

export interface ParticleInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ParticleVisualConfig {
  spacing: number;
  sizeMin: number;
  sizeMax: number;
  opacityMin: number;
  opacityRange: number;
  displacementGlow: number;
  color: [number, number, number];
  background: string;
}

export interface ParticlePhysicsConfig {
  mouseRadius: number;
  repulseForce: number;
  returnSpring: number;
  friction: number;
  idleDrift: number;
}

export interface TextSceneConfig {
  text: string;
  fontFamily: string;
  fontWeight: number;
  scale: number;
  invert: boolean;
}

export interface ImageSceneConfig {
  source: string | null;
  threshold: number;
  invert: boolean;
  cropMode: "contain";
  fileName: string | null;
}

export interface ParticleStudioConfig {
  sceneMode: SceneMode;
  seed: number;
  particle: ParticleVisualConfig;
  physics: ParticlePhysicsConfig;
  textScene: TextSceneConfig;
  imageScene: ImageSceneConfig;
}

export interface TargetPoint {
  x: number;
  y: number;
  intensity: number;
}

export interface SceneBounds {
  width: number;
  height: number;
  insets: ParticleInsets;
}
