import type {
  ParticleStudioConfig,
  SceneBounds,
  SceneMode,
  TargetPoint,
} from "./types";

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function effectiveRect(bounds: SceneBounds) {
  const width = Math.max(80, bounds.width - bounds.insets.left - bounds.insets.right);
  const height = Math.max(80, bounds.height - bounds.insets.top - bounds.insets.bottom);

  return {
    left: bounds.insets.left,
    top: bounds.insets.top,
    width,
    height,
    centerX: bounds.insets.left + width / 2,
    centerY: bounds.insets.top + height / 2,
  };
}

function normalizeTargets(
  input: TargetPoint[],
  count: number,
  bounds: SceneBounds,
  seed: number,
): TargetPoint[] {
  const rect = effectiveRect(bounds);
  const fallback = buildChaosTargets(count, bounds, seed);
  if (input.length === 0) return fallback;

  const targets = [...input];
  const rng = createRng(seed ^ 0x9e3779b9);

  for (let index = targets.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [targets[index], targets[swapIndex]] = [targets[swapIndex], targets[index]];
  }

  if (targets.length > count) {
    const stride = targets.length / count;
    const reduced: TargetPoint[] = [];
    for (let index = 0; index < count; index += 1) {
      reduced.push(targets[Math.floor(index * stride)]);
    }
    return reduced;
  }

  while (targets.length < count) {
    const angle = rng() * TAU;
    const radius = (0.18 + rng() * 0.34) * Math.min(rect.width, rect.height);
    targets.push({
      x: rect.centerX + Math.cos(angle) * radius,
      y: rect.centerY + Math.sin(angle) * radius,
      intensity: 0.18 + rng() * 0.28,
    });
  }

  return targets;
}

function buildChaosTargets(count: number, bounds: SceneBounds, seed: number): TargetPoint[] {
  const rect = effectiveRect(bounds);
  const rng = createRng(seed + 17);

  return Array.from({ length: count }, () => ({
    x: rect.left + rng() * rect.width,
    y: rect.top + rng() * rect.height,
    intensity: 0.22 + rng() * 0.78,
  }));
}

function buildOrbitTargets(count: number, bounds: SceneBounds, seed: number): TargetPoint[] {
  const rect = effectiveRect(bounds);
  const rng = createRng(seed + 73);
  const radiusMax = Math.min(rect.width, rect.height) * 0.44;

  return Array.from({ length: count }, (_, index) => {
    const ring = (index % 11) / 10;
    const radius = 40 + ring * radiusMax * (0.44 + rng() * 0.56);
    const angle = index * GOLDEN_ANGLE;
    return {
      x: rect.centerX + Math.cos(angle) * radius,
      y: rect.centerY + Math.sin(angle) * radius,
      intensity: 0.3 + ring * 0.7,
    };
  });
}

function buildRainTargets(count: number, bounds: SceneBounds, seed: number): TargetPoint[] {
  const rect = effectiveRect(bounds);
  const rng = createRng(seed + 121);

  return Array.from({ length: count }, (_, index) => {
    const lane = index % Math.max(14, Math.floor(rect.width / 42));
    const x = rect.left + (lane / Math.max(1, Math.floor(rect.width / 42))) * rect.width;
    return {
      x: x + (rng() - 0.5) * 24,
      y: rect.top + rng() * rect.height,
      intensity: 0.25 + rng() * 0.65,
    };
  });
}

function buildDisperseTargets(count: number, bounds: SceneBounds, seed: number): TargetPoint[] {
  const rect = effectiveRect(bounds);
  const rng = createRng(seed + 211);
  const radiusMax = Math.min(rect.width, rect.height) * 0.5;

  return Array.from({ length: count }, (_, index) => {
    const angle = index * GOLDEN_ANGLE;
    const radius = Math.sqrt(index / Math.max(1, count - 1)) * radiusMax;
    return {
      x: rect.centerX + Math.cos(angle) * radius + (rng() - 0.5) * 18,
      y: rect.centerY + Math.sin(angle) * radius + (rng() - 0.5) * 18,
      intensity: 0.18 + radius / radiusMax,
    };
  });
}

function buildTextTargets(
  count: number,
  bounds: SceneBounds,
  config: ParticleStudioConfig,
): TargetPoint[] {
  const rect = effectiveRect(bounds);
  const canvas = document.createElement("canvas");
  const width = Math.max(360, Math.floor(rect.width * 0.95));
  const height = Math.max(220, Math.floor(rect.height * 0.85));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return buildChaosTargets(count, bounds, config.seed);

  const lines = config.textScene.text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return buildChaosTargets(count, bounds, config.seed);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = config.textScene.invert ? "#000" : "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let fontSize = Math.floor((height / Math.max(lines.length, 1)) * config.textScene.scale);
  fontSize = clamp(fontSize, 40, Math.floor(height * 0.78));
  ctx.font = `${config.textScene.fontWeight} ${fontSize}px ${config.textScene.fontFamily}`;

  const maxWidth = width * 0.9;
  let widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  while (widest > maxWidth && fontSize > 28) {
    fontSize -= 4;
    ctx.font = `${config.textScene.fontWeight} ${fontSize}px ${config.textScene.fontFamily}`;
    widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  }

  const lineHeight = fontSize * 0.96;
  const blockHeight = lines.length * lineHeight;
  const startY = height / 2 - blockHeight / 2 + lineHeight / 2;
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, startY + index * lineHeight);
  });

  const imageData = ctx.getImageData(0, 0, width, height);
  const points: TargetPoint[] = [];
  const step = Math.max(3, Math.floor(config.particle.spacing * 0.42));

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = imageData.data[(y * width + x) * 4 + 3] / 255;
      if (alpha < 0.14) continue;
      points.push({
        x: rect.left + (x / width) * rect.width,
        y: rect.top + (y / height) * rect.height,
        intensity: 0.24 + alpha * 0.76,
      });
    }
  }

  return normalizeTargets(points, count, bounds, config.seed + 31);
}

function buildImageTargets(
  count: number,
  bounds: SceneBounds,
  config: ParticleStudioConfig,
  image: HTMLImageElement | null,
): TargetPoint[] {
  if (!image) return buildChaosTargets(count, bounds, config.seed);

  const rect = effectiveRect(bounds);
  const width = 360;
  const height = 360;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return buildChaosTargets(count, bounds, config.seed);

  ctx.clearRect(0, 0, width, height);

  const scale = Math.min(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const offsetX = (width - drawWidth) / 2;
  const offsetY = (height - drawHeight) / 2;
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);

  const { data } = ctx.getImageData(0, 0, width, height);
  const points: TargetPoint[] = [];
  const threshold = config.imageScene.threshold;
  const step = Math.max(2, Math.floor(config.particle.spacing * 0.35));
  const rng = createRng(config.seed + 97);

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const offset = (y * width + x) * 4;
      const alpha = data[offset + 3] / 255;
      if (alpha < 0.08) continue;

      const red = data[offset] / 255;
      const green = data[offset + 1] / 255;
      const blue = data[offset + 2] / 255;
      const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
      const weight = config.imageScene.invert ? luminance : 1 - luminance;

      if (weight < threshold) continue;
      if (rng() > weight * 0.92) continue;

      points.push({
        x: rect.left + (x / width) * rect.width,
        y: rect.top + (y / height) * rect.height,
        intensity: clamp(weight * 1.2, 0.2, 1),
      });
    }
  }

  return normalizeTargets(points, count, bounds, config.seed + 129);
}

export function buildSceneTargets(
  count: number,
  bounds: SceneBounds,
  config: ParticleStudioConfig,
  image: HTMLImageElement | null,
): TargetPoint[] {
  switch (config.sceneMode) {
    case "text":
      return buildTextTargets(count, bounds, config);
    case "image":
      return buildImageTargets(count, bounds, config, image);
    case "orbit":
      return buildOrbitTargets(count, bounds, config.seed);
    case "rain":
      return buildRainTargets(count, bounds, config.seed);
    case "disperse":
      return buildDisperseTargets(count, bounds, config.seed);
    case "chaos":
    default:
      return buildChaosTargets(count, bounds, config.seed);
  }
}

export function getDynamicTarget(
  mode: SceneMode,
  target: TargetPoint,
  index: number,
  bounds: SceneBounds,
  time: number,
): TargetPoint {
  const rect = effectiveRect(bounds);

  switch (mode) {
    case "chaos": {
      const radius = 18 + target.intensity * 38;
      return {
        x: target.x + Math.sin(time * 0.0011 + index * 0.19) * radius,
        y: target.y + Math.cos(time * 0.0013 + index * 0.17) * radius,
        intensity: target.intensity,
      };
    }
    case "orbit": {
      const dx = target.x - rect.centerX;
      const dy = target.y - rect.centerY;
      const radius = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) + time * 0.00042 * (0.45 + target.intensity);
      return {
        x: rect.centerX + Math.cos(angle) * radius,
        y: rect.centerY + Math.sin(angle) * radius,
        intensity: target.intensity,
      };
    }
    case "rain": {
      const speed = 0.12 + target.intensity * 0.2;
      const nextY = rect.top + ((target.y - rect.top + time * speed + index * 3) % rect.height);
      return {
        x: target.x + Math.sin(time * 0.0009 + index * 0.5) * 8,
        y: nextY,
        intensity: target.intensity,
      };
    }
    case "disperse": {
      const angle = Math.atan2(target.y - rect.centerY, target.x - rect.centerX);
      const baseRadius = Math.hypot(target.x - rect.centerX, target.y - rect.centerY);
      const pulse = 18 + Math.sin(time * 0.0014 + index * 0.07) * 42;
      const radius = clamp(baseRadius + pulse, 28, Math.min(rect.width, rect.height) * 0.54);
      return {
        x: rect.centerX + Math.cos(angle) * radius,
        y: rect.centerY + Math.sin(angle) * radius,
        intensity: target.intensity,
      };
    }
    case "text":
    case "image":
    default:
      return target;
  }
}
