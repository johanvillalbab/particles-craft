import { useEffect, useRef, useState } from "react";
import { ParticleField } from "./components/ParticleField";
import { createDefaultConfig, SCENE_OPTIONS } from "./lib/defaults";
import type { ParticleStudioConfig, SceneMode } from "./lib/types";

const BACKGROUNDS = [
  {
    id: "midnight",
    label: "Midnight",
    value:
      "radial-gradient(circle at 15% 20%, rgba(80, 126, 255, 0.28), transparent 28%), radial-gradient(circle at 82% 16%, rgba(150, 120, 255, 0.18), transparent 24%), linear-gradient(160deg, #02030a 0%, #07111f 48%, #02060f 100%)",
  },
  {
    id: "aurora",
    label: "Aurora",
    value:
      "radial-gradient(circle at 20% 18%, rgba(70, 255, 204, 0.2), transparent 24%), radial-gradient(circle at 78% 22%, rgba(102, 162, 255, 0.2), transparent 26%), linear-gradient(180deg, #02111a 0%, #051724 42%, #030913 100%)",
  },
  {
    id: "graphite",
    label: "Graphite",
    value:
      "radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.12), transparent 18%), radial-gradient(circle at 80% 14%, rgba(145, 186, 255, 0.12), transparent 24%), linear-gradient(155deg, #06070c 0%, #0f141c 44%, #040507 100%)",
  },
];

function randomSeed() {
  return Math.floor(Math.random() * 1_000_000_000);
}

function rgbToHex([red, green, blue]: [number, number, number]) {
  return `#${[red, green, blue]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  const safe = normalized.length === 3
    ? normalized
        .split("")
        .map((value) => `${value}${value}`)
        .join("")
    : normalized;

  return [
    Number.parseInt(safe.slice(0, 2), 16),
    Number.parseInt(safe.slice(2, 4), 16),
    Number.parseInt(safe.slice(4, 6), 16),
  ];
}

function applyScenePreset(config: ParticleStudioConfig, mode: SceneMode): ParticleStudioConfig {
  const next = { ...config, sceneMode: mode };

  switch (mode) {
    case "text":
      return {
        ...next,
        physics: {
          ...next.physics,
          returnSpring: 0.05,
          friction: 0.86,
          idleDrift: 0.12,
          repulseForce: 14,
        },
      };
    case "image":
      return {
        ...next,
        physics: {
          ...next.physics,
          returnSpring: 0.048,
          friction: 0.87,
          idleDrift: 0.09,
          repulseForce: 12,
        },
      };
    case "orbit":
      return {
        ...next,
        physics: {
          ...next.physics,
          returnSpring: 0.034,
          friction: 0.9,
          idleDrift: 0.54,
          repulseForce: 16,
        },
      };
    case "rain":
      return {
        ...next,
        physics: {
          ...next.physics,
          returnSpring: 0.028,
          friction: 0.91,
          idleDrift: 0.2,
          repulseForce: 18,
        },
      };
    case "disperse":
      return {
        ...next,
        physics: {
          ...next.physics,
          returnSpring: 0.036,
          friction: 0.88,
          idleDrift: 0.58,
          repulseForce: 20,
        },
      };
    case "chaos":
    default:
      return {
        ...next,
        physics: {
          ...next.physics,
          returnSpring: 0.032,
          friction: 0.89,
          idleDrift: 0.72,
          repulseForce: 18,
        },
      };
  }
}

function App() {
  const [config, setConfig] = useState<ParticleStudioConfig>(() => createDefaultConfig());
  const [isCompact, setIsCompact] = useState(() => window.innerWidth < 980);
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth >= 980);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const handleResize = () => {
      const compact = window.innerWidth < 980;
      setIsCompact(compact);
      if (!compact) setPanelOpen(true);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const activeScene = SCENE_OPTIONS.find((scene) => scene.mode === config.sceneMode);
  const particleColor = rgbToHex(config.particle.color);
  const leftInset = !isCompact && panelOpen ? 404 : 0;

  const particleEstimate = Math.max(
    100,
    Math.floor((window.innerWidth * window.innerHeight) / (config.particle.spacing ** 2)),
  );

  function updateConfig(updater: (current: ParticleStudioConfig) => ParticleStudioConfig) {
    setConfig((current) => updater(current));
  }

  function handleSceneChange(mode: SceneMode) {
    updateConfig((current) => ({
      ...applyScenePreset(current, mode),
      seed: randomSeed(),
    }));
  }

  function handleRandomize() {
    updateConfig((current) => ({
      ...current,
      seed: randomSeed(),
      physics: {
        ...current.physics,
        idleDrift: Number((0.08 + Math.random() * 0.92).toFixed(2)),
      },
    }));
  }

  function handleReset() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setConfig(createDefaultConfig());
  }

  function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;

    updateConfig((current) =>
      applyScenePreset(
        {
          ...current,
          imageScene: {
            ...current.imageScene,
            source: objectUrl,
            fileName: file.name,
          },
          seed: randomSeed(),
        },
        "image",
      ),
    );
  }

  return (
    <main className="app-shell" style={{ backgroundImage: config.particle.background }}>
      <ParticleField
        config={config}
        insets={{ left: leftInset, top: 0, right: 0, bottom: 0 }}
      />

      <header className="floating-bar glass">
        <button
          className="icon-button"
          type="button"
          onClick={() => setPanelOpen((current) => !current)}
          aria-label={panelOpen ? "Close controls" : "Open controls"}
        >
          <span />
          <span />
        </button>

        <div className="floating-copy">
          <p className="eyebrow">Particle Studio</p>
          <h1>Glass control deck for live particle scenes</h1>
        </div>

        <div className="floating-stats">
          <div>
            <span>Scene</span>
            <strong>{activeScene?.label ?? "Chaos"}</strong>
          </div>
          <div>
            <span>Particles</span>
            <strong>{particleEstimate.toLocaleString()}</strong>
          </div>
        </div>
      </header>

      <aside
        className={`control-panel glass ${panelOpen ? "is-open" : ""} ${
          isCompact ? "is-compact" : ""
        }`}
      >
        <div className="panel-header">
          <div>
            <p className="eyebrow">Tahoe Glass UI</p>
            <h2>Scene Builder</h2>
          </div>
          <button className="ghost-button" type="button" onClick={() => setPanelOpen(false)}>
            Hide
          </button>
        </div>

        <section className="glass-section">
          <div className="section-title-row">
            <div>
              <span className="section-title">Scenes</span>
              <p className="section-copy">
                Generate chaos, text silhouettes or image-driven fields.
              </p>
            </div>
            <button className="pill-button" type="button" onClick={handleRandomize}>
              Randomize
            </button>
          </div>

          <div className="scene-grid">
            {SCENE_OPTIONS.map((scene) => (
              <button
                key={scene.mode}
                type="button"
                className={`scene-chip ${config.sceneMode === scene.mode ? "is-active" : ""}`}
                onClick={() => handleSceneChange(scene.mode)}
              >
                <strong>{scene.label}</strong>
                <span>{scene.detail}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="glass-section">
          <span className="section-title">Content</span>
          {config.sceneMode === "text" ? (
            <>
              <label className="field">
                <span>Phrase</span>
                <textarea
                  value={config.textScene.text}
                  rows={4}
                  onChange={(event) =>
                    updateConfig((current) => ({
                      ...current,
                      textScene: {
                        ...current.textScene,
                        text: event.target.value,
                      },
                    }))
                  }
                />
              </label>
              <SliderField
                label="Scale"
                value={config.textScene.scale}
                min={0.45}
                max={1}
                step={0.01}
                onChange={(value) =>
                  updateConfig((current) => ({
                    ...current,
                    textScene: {
                      ...current.textScene,
                      scale: value,
                    },
                  }))
                }
              />
              <SliderField
                label="Weight"
                value={config.textScene.fontWeight}
                min={500}
                max={900}
                step={50}
                format={(value) => `${value}`}
                onChange={(value) =>
                  updateConfig((current) => ({
                    ...current,
                    textScene: {
                      ...current.textScene,
                      fontWeight: value,
                    },
                  }))
                }
              />
              <ToggleField
                label="Invert silhouette"
                checked={config.textScene.invert}
                onChange={(checked) =>
                  updateConfig((current) => ({
                    ...current,
                    textScene: {
                      ...current.textScene,
                      invert: checked,
                    },
                  }))
                }
              />
            </>
          ) : null}

          {config.sceneMode === "image" ? (
            <>
              <button
                type="button"
                className="upload-surface"
                onClick={() => fileInputRef.current?.click()}
              >
                <span>{config.imageScene.fileName ?? "Upload a photo"}</span>
                <small>Local image, silhouette + density sampling</small>
              </button>
              <input
                ref={fileInputRef}
                hidden
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
              />
              <SliderField
                label="Threshold"
                value={config.imageScene.threshold}
                min={0.12}
                max={0.9}
                step={0.01}
                onChange={(value) =>
                  updateConfig((current) => ({
                    ...current,
                    imageScene: {
                      ...current.imageScene,
                      threshold: value,
                    },
                  }))
                }
              />
              <ToggleField
                label="Invert luminance"
                checked={config.imageScene.invert}
                onChange={(checked) =>
                  updateConfig((current) => ({
                    ...current,
                    imageScene: {
                      ...current.imageScene,
                      invert: checked,
                    },
                  }))
                }
              />
            </>
          ) : null}

          {config.sceneMode !== "image" && config.sceneMode !== "text" ? (
            <p className="section-copy">
              This preset is procedural. Use the controls below to tune motion, density and
              interaction.
            </p>
          ) : null}
        </section>

        <section className="glass-section">
          <span className="section-title">Physics</span>
          <SliderField
            label="Mouse Radius"
            value={config.physics.mouseRadius}
            min={60}
            max={320}
            step={2}
            format={(value) => `${value}px`}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                physics: {
                  ...current.physics,
                  mouseRadius: value,
                },
              }))
            }
          />
          <SliderField
            label="Repulse"
            value={config.physics.repulseForce}
            min={4}
            max={28}
            step={0.5}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                physics: {
                  ...current.physics,
                  repulseForce: value,
                },
              }))
            }
          />
          <SliderField
            label="Return Spring"
            value={config.physics.returnSpring}
            min={0.015}
            max={0.08}
            step={0.001}
            format={(value) => value.toFixed(3)}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                physics: {
                  ...current.physics,
                  returnSpring: value,
                },
              }))
            }
          />
          <SliderField
            label="Friction"
            value={config.physics.friction}
            min={0.78}
            max={0.96}
            step={0.001}
            format={(value) => value.toFixed(3)}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                physics: {
                  ...current.physics,
                  friction: value,
                },
              }))
            }
          />
          <SliderField
            label="Idle Drift"
            value={config.physics.idleDrift}
            min={0}
            max={1}
            step={0.01}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                physics: {
                  ...current.physics,
                  idleDrift: value,
                },
              }))
            }
          />
        </section>

        <section className="glass-section">
          <span className="section-title">Particles</span>
          <SliderField
            label="Spacing"
            value={config.particle.spacing}
            min={10}
            max={28}
            step={1}
            format={(value) => `${value}px`}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                particle: {
                  ...current.particle,
                  spacing: value,
                },
              }))
            }
          />
          <SliderField
            label="Min Size"
            value={config.particle.sizeMin}
            min={0.8}
            max={3}
            step={0.05}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                particle: {
                  ...current.particle,
                  sizeMin: value,
                },
              }))
            }
          />
          <SliderField
            label="Max Size"
            value={config.particle.sizeMax}
            min={1.6}
            max={5.5}
            step={0.05}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                particle: {
                  ...current.particle,
                  sizeMax: value,
                },
              }))
            }
          />
          <SliderField
            label="Base Opacity"
            value={config.particle.opacityMin}
            min={0.05}
            max={0.5}
            step={0.01}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                particle: {
                  ...current.particle,
                  opacityMin: value,
                },
              }))
            }
          />
          <SliderField
            label="Glow"
            value={config.particle.displacementGlow}
            min={0.002}
            max={0.03}
            step={0.001}
            format={(value) => value.toFixed(3)}
            onChange={(value) =>
              updateConfig((current) => ({
                ...current,
                particle: {
                  ...current.particle,
                  displacementGlow: value,
                },
              }))
            }
          />

          <label className="field field-inline">
            <span>Tint</span>
            <input
              type="color"
              value={particleColor}
              onChange={(event) =>
                updateConfig((current) => ({
                  ...current,
                  particle: {
                    ...current.particle,
                    color: hexToRgb(event.target.value),
                  },
                }))
              }
            />
          </label>

          <div className="theme-row">
            {BACKGROUNDS.map((background) => (
              <button
                key={background.id}
                type="button"
                className={`theme-chip ${
                  config.particle.background === background.value ? "is-active" : ""
                }`}
                onClick={() =>
                  updateConfig((current) => ({
                    ...current,
                    particle: {
                      ...current.particle,
                      background: background.value,
                    },
                  }))
                }
              >
                {background.label}
              </button>
            ))}
          </div>
        </section>

        <div className="panel-actions">
          <button className="primary-button" type="button" onClick={handleRandomize}>
            Generate variation
          </button>
          <button className="ghost-button" type="button" onClick={handleReset}>
            Reset studio
          </button>
        </div>
      </aside>
    </main>
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: SliderFieldProps) {
  return (
    <label className="slider-field">
      <span className="slider-row">
        <strong>{label}</strong>
        <output>{format ? format(value) : value.toFixed(2)}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

interface ToggleFieldProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

function ToggleField({ label, checked, onChange }: ToggleFieldProps) {
  return (
    <label className="toggle-field">
      <span>{label}</span>
      <button
        className={`toggle-pill ${checked ? "is-active" : ""}`}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </label>
  );
}

export default App;
