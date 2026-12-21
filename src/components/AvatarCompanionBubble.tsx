import { useEffect, useRef, useState } from "react";
import { ImagePlus, Laptop, Move, Play, RotateCcw, Sparkles, UserCheck, X } from "lucide-react";

export type AvatarSceneId = "idle" | "typing_laptop" | "searching" | "presenting";

export interface AvatarPreset {
  id: string;
  name: string;
  role: string;
  src: string;
  accentClass: string;
  clipTitle: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "minomus-ghost",
    name: "Minomus Ghost",
    role: "Operador táctico Studio Minomus",
    src: "/assets/aistudio/Meta_AI_939738989_2976308032737782_7670932685189296309_n_20261216_165945_1b6b6db2.webp",
    accentClass: "border-amber-400/75 shadow-[0_0_24px_rgba(251,191,36,0.45)]",
    clipTitle: "Escena táctica & Laptop Matrix (01:45)",
  },
  {
    id: "scaner-muse",
    name: "Scaner AI Muse",
    role: "Asistente Matrix multimedia",
    src: "/assets/aistudio/Meta_AI_939720142_2453089068560669_4002105937247169953_n_20261218_035410_f196013c.webp",
    accentClass: "border-sky-400/80 shadow-[0_0_24px_rgba(56,189,248,0.5)]",
    clipTitle: "Escena estudio & Síntesis IA (01:50)",
  },
  {
    id: "devil-ai",
    name: "Devil AI",
    role: "Motor Ígneo SXcaner",
    src: "/assets/aistudio/devil_ai_cutout.webp",
    accentClass: "border-rose-500/80 shadow-[0_0_24px_rgba(244,63,94,0.5)]",
    clipTitle: "Escena fuego & Consola rápida (01:35)",
  },
  {
    id: "leo-bot",
    name: "Leo AI Bot",
    role: "Cronista de noticias y web",
    src: "/assets/aistudio/leo_ai_cutout.webp",
    accentClass: "border-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.45)]",
    clipTitle: "Escena lectura & Redacción laptop (01:55)",
  },
  {
    id: "tactical-gif",
    name: "Operador En Vivo",
    role: "Avatar táctico animado",
    src: "/assets/aistudio/cod_avatar_anim.webp",
    accentClass: "border-cyan-400/80 shadow-[0_0_24px_rgba(34,211,238,0.5)]",
    clipTitle: "Escena operativa continua (01:40)",
  },
];

const CLIP_DURATION_SEC = 120; // 2:00 (< 10 min loop across 4 interactive scenes)

const SCENE_META: Record<AvatarSceneId, { label: string; badge: string; hint: string }> = {
  idle: {
    label: "En guardia",
    badge: "Listo",
    hint: "Arrastra la burbuja con tu dedo para moverla por la pantalla.",
  },
  typing_laptop: {
    label: "Sentado con laptop",
    badge: "💻 Escribiendo...",
    hint: "El avatar se sienta frente a su laptop al pegar o escribir tu búsqueda.",
  },
  searching: {
    label: "Consultando en tiempo real",
    badge: "🔍💻 Buscando",
    hint: "Recopilando información detallada de Google, Chrome y Wikipedia.",
  },
  presenting: {
    label: "Resultados listos",
    badge: "✓ Listo",
    hint: "Información preparada en pantalla.",
  },
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface AvatarCompanionBubbleProps {
  activeAvatarId: string;
  customAvatarSrc: string | null;
  onSelectAvatar: (id: string) => void;
  onUploadCustomAvatar: (dataUrl: string) => void;
  scene: AvatarSceneId;
  onChangeScene: (scene: AvatarSceneId) => void;
  pickerOpen: boolean;
  onClosePicker: () => void;
  onOpenPicker: () => void;
}

export function AvatarCompanionBubble({
  activeAvatarId,
  customAvatarSrc,
  onSelectAvatar,
  onUploadCustomAvatar,
  scene,
  onChangeScene,
  pickerOpen,
  onClosePicker,
  onOpenPicker,
}: AvatarCompanionBubbleProps) {
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; baseX: number; baseY: number; moved: boolean } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [sceneCardOpen, setSceneCardOpen] = useState(false);
  const [clipSec, setClipSec] = useState(0);
  const [clipPlaying, setClipPlaying] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const currentAvatar =
    activeAvatarId === "custom-gallery" && customAvatarSrc
      ? {
          id: "custom-gallery",
          name: "Mi Avatar",
          role: "Desde tu galería",
          src: customAvatarSrc,
          accentClass: "border-sky-400/85 shadow-[0_0_24px_rgba(56,189,248,0.5)]",
          clipTitle: "Escena personalizada (02:00)",
        }
      : AVATAR_PRESETS.find((a) => a.id === activeAvatarId) || AVATAR_PRESETS[0];

  // Auto-advance the <10 min scene clip timeline
  useEffect(() => {
    if (!clipPlaying) return;
    const timer = window.setInterval(() => {
      setClipSec((prev) => (prev + 1) % CLIP_DURATION_SEC);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [clipPlaying]);

  useEffect(() => {
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${Math.round(((clipSec + 1) / CLIP_DURATION_SEC) * 100)}%`;
    }
  }, [clipSec]);

  // Apply persisted drag offset cleanly via DOM ref without JSX inline styles
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sm_avatar_bubble_pos_v1");
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: number; y?: number };
        if (typeof parsed.x === "number" && typeof parsed.y === "number" && bubbleRef.current) {
          dragOffsetRef.current = { x: parsed.x, y: parsed.y };
          bubbleRef.current.style.transform = `translate3d(${parsed.x}px, ${parsed.y}px, 0)`;
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      baseX: dragOffsetRef.current.x,
      baseY: dragOffsetRef.current.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || !bubbleRef.current) return;
    const dx = e.clientX - start.pointerX;
    const dy = e.clientY - start.pointerY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      start.moved = true;
    }
    const nextX = start.baseX + dx;
    const nextY = start.baseY + dy;
    dragOffsetRef.current = { x: nextX, y: nextY };
    bubbleRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
  };

  const handlePointerUp = () => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    if (start.moved) {
      try {
        window.localStorage.setItem("sm_avatar_bubble_pos_v1", JSON.stringify(dragOffsetRef.current));
      } catch {
        // Ignore storage errors
      }
    } else {
      setSceneCardOpen((prev) => !prev);
    }
  };

  const handleResetPosition = () => {
    dragOffsetRef.current = { x: 0, y: 0 };
    if (bubbleRef.current) {
      bubbleRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
    try {
      window.localStorage.removeItem("sm_avatar_bubble_pos_v1");
    } catch {
      // Ignore storage errors
    }
  };

  const handleGalleryFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Selecciona un archivo de imagen válido.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/webp", 0.86);
        onUploadCustomAvatar(compressed);
        onSelectAvatar("custom-gallery");
        onClosePicker();
      };
      img.onerror = () => setUploadError("No se pudo procesar la imagen.");
      img.src = String(reader.result || "");
    };
    reader.onerror = () => setUploadError("No se pudo leer la imagen.");
    reader.readAsDataURL(file);
  };

  const isSeatedWithLaptop = scene === "typing_laptop" || scene === "searching";
  const activeMeta = SCENE_META[scene];

  return (
    <>
      {/* Large Draggable Floating Avatar Bubble (Movable with finger or pointer anywhere) */}
      <div
        ref={bubbleRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSceneCardOpen((prev) => !prev);
          }
        }}
        aria-label={`Avatar ${currentAvatar.name} · ${activeMeta.label}. Arrastra para mover o toca para ver escenas.`}
        title="Arrastra con el dedo para mover de lugar o toca para ver escenas"
        className={`fixed bottom-6 right-5 z-40 touch-none select-none cursor-grab active:cursor-grabbing group flex flex-col items-center gap-1`}
      >
        <div
          className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 bg-slate-950/90 backdrop-blur-md overflow-hidden transition-transform duration-200 ${
            currentAvatar.accentClass
          } ${isSeatedWithLaptop ? "scale-105" : "hover:scale-105"}`}
        >
          {/* Animated Scene Avatar Image */}
          <img
            src={currentAvatar.src}
            alt={currentAvatar.name}
            draggable={false}
            className={`w-full h-full object-cover transition-transform duration-300 pointer-events-none ${
              isSeatedWithLaptop ? "scale-95 -translate-y-2" : "scale-105"
            }`}
          />

          {/* Scene Overlay: Avatar Seated Typing at Neon Matrix Laptop */}
          {isSeatedWithLaptop && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent flex flex-col items-center justify-end pb-1.5"
            >
              <div className="w-12 h-6 rounded-t-md border border-sky-400/90 bg-slate-900 shadow-[0_0_12px_rgba(56,189,248,0.85)] flex flex-col items-center justify-center gap-0.5 px-1">
                <div className="w-full h-1 rounded-full bg-sky-400/85 animate-pulse" />
                <div className="w-3/4 h-0.5 rounded-full bg-emerald-400/85" />
              </div>
              <div className="w-14 h-1.5 rounded-b-md bg-sky-400/90 shadow-[0_0_10px_rgba(56,189,248,0.9)]" />
            </div>
          )}

          {/* Subtle Drag Indicator */}
          <span className="absolute top-1 right-1.5 w-5 h-5 rounded-full bg-slate-950/80 border border-sky-400/40 flex items-center justify-center text-sky-300 opacity-80">
            <Move className="w-2.5 h-2.5" />
          </span>
        </div>

        {/* Live Scene Status Chip */}
        <span className="px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-sky-400/50 text-[10px] font-bold text-sky-200 shadow-md whitespace-nowrap">
          {activeMeta.badge}
        </span>
      </div>

      {/* Interactive Clip & Scene Inspector Card (when tapping the bubble) */}
      {sceneCardOpen && (
        <div className="fixed bottom-32 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-3xl border border-sky-400/50 bg-slate-950/95 backdrop-blur-xl text-white p-4 shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{currentAvatar.name}</p>
              <p className="text-[11px] text-sky-300 truncate">{currentAvatar.clipTitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setSceneCardOpen(false)}
              aria-label="Cerrar escenas del avatar"
              className="min-h-[32px] min-w-[32px] rounded-lg border border-slate-800 flex items-center justify-center text-slate-300 hover:bg-slate-800 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mini Scene Stage Preview */}
          <div className="relative h-32 rounded-2xl border border-sky-400/35 bg-slate-900 overflow-hidden flex items-center justify-center">
            <img
              src={currentAvatar.src}
              alt={currentAvatar.name}
              className={`h-28 w-28 object-contain transition-transform duration-300 ${
                isSeatedWithLaptop ? "-translate-y-2 scale-95" : "scale-105"
              }`}
            />
            {isSeatedWithLaptop && (
              <div className="absolute bottom-2 inset-x-6 h-8 rounded-xl border border-sky-400/80 bg-slate-950/95 px-3 flex items-center justify-between shadow-[0_0_16px_rgba(56,189,248,0.45)]">
                <span className="text-[11px] font-mono text-sky-300 flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-emerald-400" />
                  Escribiendo en laptop...
                </span>
                <span className="text-[10px] font-mono text-emerald-400 animate-pulse">LIVE</span>
              </div>
            )}
          </div>

          {/* Clip Timeline Bar (< 10 min loop) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <button
                type="button"
                onClick={() => setClipPlaying((p) => !p)}
                className="text-sky-300 font-semibold flex items-center gap-1 hover:underline"
              >
                <Play className="w-3 h-3" />
                {clipPlaying ? "Clip activo" : "Pausado"}
              </button>
              <span>
                {formatTime(clipSec)} / {formatTime(CLIP_DURATION_SEC)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
              />
            </div>
          </div>

          {/* Scene Selector Buttons */}
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(SCENE_META) as AvatarSceneId[]).map((sKey) => (
              <button
                key={sKey}
                type="button"
                onClick={() => onChangeScene(sKey)}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition-colors truncate ${
                  scene === sKey
                    ? "border-sky-400 bg-sky-500 text-slate-950"
                    : "border-slate-800 bg-slate-900 text-slate-300 hover:border-sky-400/50"
                }`}
              >
                {SCENE_META[sKey].label}
              </button>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 leading-snug">{activeMeta.hint}</p>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setSceneCardOpen(false);
                onOpenPicker();
              }}
              className="min-h-[36px] px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Cambiar avatar
            </button>
            <button
              type="button"
              onClick={handleResetPosition}
              className="min-h-[36px] px-2.5 rounded-xl border border-slate-700 text-xs text-slate-300 hover:bg-slate-800 flex items-center gap-1"
              title="Restablecer posición de la burbuja"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Centrar
            </button>
          </div>
        </div>
      )}

      {/* Avatar Picker Modal (5 Attached Avatars + Device Gallery Upload) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Seleccionar avatar de búsqueda"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-sky-400/45 bg-slate-950 text-white p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-sky-400" />
                  Elige tu Avatar y Clip de Escenas
                </h2>
                <p className="text-xs text-slate-400">
                  Cada avatar incluye escenas animadas (&lt; 10 min) y se sienta en su laptop al pegar texto.
                </p>
              </div>
              <button
                type="button"
                onClick={onClosePicker}
                aria-label="Cerrar selector de avatar"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-800 flex items-center justify-center text-slate-300 hover:bg-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {AVATAR_PRESETS.map((preset) => {
                const selected = activeAvatarId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectAvatar(preset.id);
                      onClosePicker();
                    }}
                    className={`rounded-2xl border p-3 text-left transition-colors flex flex-col gap-2.5 ${
                      selected
                        ? "border-sky-400 bg-sky-950/60 shadow-[0_0_20px_rgba(56,189,248,0.28)]"
                        : "border-slate-800 bg-slate-900/90 hover:border-sky-400/50"
                    }`}
                  >
                    <div className="relative h-28 w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                      <img src={preset.src} alt={preset.name} className="h-full w-full object-contain" />
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-sky-500 text-slate-950 text-[10px] font-bold flex items-center gap-0.5">
                          <UserCheck className="w-3 h-3" /> Activo
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{preset.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{preset.role}</p>
                      <p className="text-[10px] text-sky-300 truncate mt-0.5">{preset.clipTitle}</p>
                    </div>
                  </button>
                );
              })}

              {/* 6th Tile: Upload Custom Avatar from Device Gallery */}
              <div className="rounded-2xl border border-dashed border-sky-400/50 bg-slate-900/60 p-3 flex flex-col justify-between gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryFileChange}
                  className="hidden"
                />
                {customAvatarSrc ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAvatar("custom-gallery");
                      onClosePicker();
                    }}
                    className="h-28 w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center relative"
                  >
                    <img src={customAvatarSrc} alt="Avatar de galería" className="h-full w-full object-cover" />
                    {activeAvatarId === "custom-gallery" && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-sky-500 text-slate-950 text-[10px] font-bold">
                        Activo
                      </span>
                    )}
                  </button>
                ) : (
                  <div className="h-28 w-full rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col items-center justify-center text-sky-300 gap-1">
                    <ImagePlus className="w-7 h-7" />
                    <span className="text-[11px] font-medium">Tu Galería</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {customAvatarSrc ? "Cambiar foto" : "Subir de galería"}
                </button>
              </div>
            </div>

            {uploadError && <p className="text-xs text-rose-400">{uploadError}</p>}
          </div>
        </div>
      )}
    </>
  );
}
