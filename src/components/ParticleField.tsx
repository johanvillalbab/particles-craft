import { useEffect, useRef } from "react";
import { DEFAULT_INSETS } from "../lib/defaults";
import { buildSceneTargets, getDynamicTarget } from "../lib/sceneTargets";
import type {
  ParticleInsets,
  ParticleStudioConfig,
  SceneBounds,
  TargetPoint,
} from "../lib/types";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  seed: number;
}

export interface ParticleFieldProps {
  config: ParticleStudioConfig;
  insets?: Partial<ParticleInsets>;
  className?: string;
}

function mergeInsets(insets?: Partial<ParticleInsets>): ParticleInsets {
  return {
    top: insets?.top ?? DEFAULT_INSETS.top,
    right: insets?.right ?? DEFAULT_INSETS.right,
    bottom: insets?.bottom ?? DEFAULT_INSETS.bottom,
    left: insets?.left ?? DEFAULT_INSETS.left,
  };
}

export function ParticleField({ config, insets, className }: ParticleFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const targetsRef = useRef<TargetPoint[]>([]);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const boundsRef = useRef<SceneBounds>({
    width: 0,
    height: 0,
    insets: mergeInsets(insets),
  });
  const rafRef = useRef(0);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dprRef = useRef(1);
  const configRef = useRef(config);
  const insetsRef = useRef(mergeInsets(insets));

  configRef.current = config;
  insetsRef.current = mergeInsets(insets);

  function createParticles(bounds: SceneBounds) {
    const { spacing, sizeMin, sizeMax, opacityMin, opacityRange } = configRef.current.particle;
    const nextParticles: Particle[] = [];
    const columns = Math.ceil(bounds.width / spacing);
    const rows = Math.ceil(bounds.height / spacing);

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = column * spacing + spacing / 2;
        const y = row * spacing + spacing / 2;
        nextParticles.push({
          x,
          y,
          vx: 0,
          vy: 0,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          opacity: opacityMin + Math.random() * opacityRange,
          seed: Math.random() * 1000,
        });
      }
    }

    particlesRef.current = nextParticles;
  }

  function rebuildTargets() {
    const bounds = boundsRef.current;
    if (!bounds.width || !bounds.height || particlesRef.current.length === 0) return;
    targetsRef.current = buildSceneTargets(
      particlesRef.current.length,
      bounds,
      configRef.current,
      imageRef.current,
    );
  }

  function refreshLayout() {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const width = container.clientWidth;
    const height = container.clientHeight;
    const bounds: SceneBounds = {
      width,
      height,
      insets: insetsRef.current,
    };

    boundsRef.current = bounds;
    dprRef.current = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dprRef.current;
    canvas.height = height * dprRef.current;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    createParticles(bounds);
    rebuildTargets();
  }

  useEffect(() => {
    refreshLayout();
  }, [
    config.particle.spacing,
    config.particle.sizeMin,
    config.particle.sizeMax,
    config.particle.opacityMin,
    config.particle.opacityRange,
    insets?.left,
    insets?.right,
    insets?.top,
    insets?.bottom,
  ]);

  useEffect(() => {
    rebuildTargets();
  }, [
    config.sceneMode,
    config.seed,
    config.textScene.text,
    config.textScene.fontFamily,
    config.textScene.fontWeight,
    config.textScene.scale,
    config.textScene.invert,
    config.imageScene.source,
    config.imageScene.threshold,
    config.imageScene.invert,
  ]);

  useEffect(() => {
    if (!config.imageScene.source) {
      imageRef.current = null;
      if (config.sceneMode === "image") rebuildTargets();
      return;
    }

    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      rebuildTargets();
    };
    image.src = config.imageScene.source;
  }, [config.imageScene.source, config.sceneMode]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeObserver = new ResizeObserver(() => {
      refreshLayout();
    });
    resizeObserver.observe(container);

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current.x = clientX - rect.left;
      pointerRef.current.y = clientY - rect.top;
      pointerRef.current.active = true;
    };

    const handleMouseMove = (event: MouseEvent) => {
      updatePointer(event.clientX, event.clientY);
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      updatePointer(touch.clientX, touch.clientY);
    };

    const handleLeave = () => {
      pointerRef.current.x = -9999;
      pointerRef.current.y = -9999;
      pointerRef.current.active = false;
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleLeave);
    container.addEventListener("touchmove", handleTouchMove, { passive: true });
    container.addEventListener("touchend", handleLeave);
    container.addEventListener("touchcancel", handleLeave);

    const render = (time: number) => {
      const context = canvas.getContext("2d");
      if (!context) return;

      const particles = particlesRef.current;
      const targets = targetsRef.current;
      const bounds = boundsRef.current;
      const {
        color,
        displacementGlow,
      } = configRef.current.particle;
      const {
        mouseRadius,
        repulseForce,
        returnSpring,
        friction,
        idleDrift,
      } = configRef.current.physics;
      const dpr = dprRef.current;

      context.clearRect(0, 0, canvas.width, canvas.height);

      const mouseX = pointerRef.current.x;
      const mouseY = pointerRef.current.y;
      const mouseRadiusSquared = mouseRadius * mouseRadius;

      for (let index = 0; index < particles.length; index += 1) {
        const particle = particles[index];
        const baseTarget = targets[index] ?? {
          x: bounds.width / 2,
          y: bounds.height / 2,
          intensity: 0.2,
        };
        const target = getDynamicTarget(configRef.current.sceneMode, baseTarget, index, bounds, time);
        const targetX = target.x + Math.sin(time * 0.001 + particle.seed) * idleDrift * 6;
        const targetY = target.y + Math.cos(time * 0.0012 + particle.seed * 0.7) * idleDrift * 6;

        if (pointerRef.current.active) {
          const dx = particle.x - mouseX;
          const dy = particle.y - mouseY;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < mouseRadiusSquared && distanceSquared > 0.0001) {
            const distance = Math.sqrt(distanceSquared);
            const force = (1 - distance / mouseRadius) * repulseForce;
            particle.vx += (dx / distance) * force;
            particle.vy += (dy / distance) * force;
          }
        }

        particle.vx += (targetX - particle.x) * returnSpring;
        particle.vy += (targetY - particle.y) * returnSpring;
        particle.vx *= friction;
        particle.vy *= friction;
        particle.x += particle.vx;
        particle.y += particle.vy;

        const displacement = Math.hypot(targetX - particle.x, targetY - particle.y);
        const alpha = Math.min(
          particle.opacity + target.intensity * 0.25 + displacement * displacementGlow,
          1,
        );
        const size = particle.size * (0.84 + target.intensity * 0.36);

        context.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
        context.fillRect(
          (particle.x - size / 2) * dpr,
          (particle.y - size / 2) * dpr,
          size * dpr,
          size * dpr,
        );
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafRef.current);
      resizeObserver.disconnect();
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleLeave);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleLeave);
      container.removeEventListener("touchcancel", handleLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        zIndex: 0,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
        }}
      />
    </div>
  );
}
