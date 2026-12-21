import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Download,
  ImagePlus,
  Languages,
  Loader2,
  ScanSearch,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { ASSETS, SUPPORTED_LANGUAGES } from "../data/sistemobileData";
import { ReadAloudBar } from "./ReadAloudBar";

interface LensViewProps {
  defaultLanguage: string;
  onClose?: () => void;
}

type LensMode = "identify" | "translate" | "creative";

interface PhotoFilterPreset {
  id: string;
  label: string;
  cssFilter: string;
  tint?: string;
}

const FILTER_PRESETS: PhotoFilterPreset[] = [
  { id: "original", label: "Original", cssFilter: "none" },
  { id: "editorial", label: "Editorial 35mm", cssFilter: "contrast(1.12) saturate(0.88) brightness(1.02)" },
  { id: "golden", label: "Luz Dorada", cssFilter: "sepia(0.24) saturate(1.22) brightness(1.05)" },
  { id: "cobalt", label: "Cobalto Frío", cssFilter: "contrast(1.14) hue-rotate(-10deg) saturate(1.1)", tint: "rgba(37, 99, 235, 0.08)" },
  { id: "mono", label: "Monocromo", cssFilter: "grayscale(1) contrast(1.2)" },
];

export function LensView({ defaultLanguage, onClose }: LensViewProps) {
  const [selectedImage, setSelectedImage] = useState<string>(ASSETS.lensPlant);
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [mode, setMode] = useState<LensMode>("identify");
  const [targetLanguage, setTargetLanguage] = useState<string>(defaultLanguage);
  const [customPrompt, setCustomPrompt] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // Camera state (always OFF by default; asks confirmation before browser prompt)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraConsentOpen, setCameraConsentOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Creative studio filter state
  const [activeFilter, setActiveFilter] = useState<PhotoFilterPreset>(FILTER_PRESETS[0]);
  const [overlayCaption, setOverlayCaption] = useState<string>("");

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("La cámara del dispositivo no está disponible en este navegador.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setCameraError("Permiso de cámara denegado o sin cámara conectada. Puedes subir una foto o usar las muestras.");
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setSelectedImage(dataUrl);
    setImageMime("image/jpeg");
    setAnalysis("");
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelectedImage(reader.result);
        setImageMime(file.type || "image/jpeg");
        setAnalysis("");
      }
    };
    reader.readAsDataURL(file);
  };

  const resolveImageAsBase64 = async (src: string): Promise<{ base64: string; mime: string }> => {
    if (src.startsWith("data:")) {
      const match = src.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return { mime: match[1], base64: match[2] };
      }
    }
    const resp = await fetch(src);
    const blob = await resp.blob();
    const mime = blob.type || "image/jpeg";
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve({ mime, base64: result.split(",")[1] || "" });
      };
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.readAsDataURL(blob);
    });
  };

  const runLensAnalysis = async (chosenMode = mode) => {
    setLoading(true);
    setError(null);
    try {
      const { base64, mime } = await resolveImageAsBase64(selectedImage);
      const res = await fetch("/api/lens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: mime || imageMime,
          mode: chosenMode,
          targetLanguage,
          customPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Google Lens no pudo analizar la foto.");
      setAnalysis(data.analysis || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al analizar imagen.");
    } finally {
      setLoading(false);
    }
  };

  const downloadTransformedPhoto = () => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 1200;
      canvas.height = img.naturalHeight || 900;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.filter = activeFilter.cssFilter;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.filter = "none";

      if (activeFilter.tint) {
        ctx.fillStyle = activeFilter.tint;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      if (overlayCaption.trim()) {
        const barHeight = Math.max(76, Math.round(canvas.height * 0.12));
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fillRect(0, canvas.height - barHeight, canvas.width, barHeight);
        ctx.fillStyle = "#ffffff";
        ctx.font = `600 ${Math.round(barHeight * 0.36)}px sans-serif`;
        ctx.textBaseline = "middle";
        ctx.fillText(overlayCaption.trim(), 32, canvas.height - barHeight / 2);
      }

      const link = document.createElement("a");
      link.download = `sistemobile-lens-${activeFilter.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = selectedImage;
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cámara visual · Traducción en imagen · Estudio de transformación
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
              Google Lens en Sistemobile Blue
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (cameraOpen) {
                  stopCamera();
                } else {
                  setCameraError(null);
                  setCameraConsentOpen((prev) => !prev);
                }
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {cameraOpen ? <X className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              {cameraOpen ? "Cerrar cámara" : "Usar cámara"}
            </button>

            <label className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0">
              <Upload className="w-4 h-4" />
              Subir foto
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>

            {onClose && (
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onClose();
                }}
                aria-label="Cerrar Google Lens"
                className="min-h-[44px] px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <X className="w-4 h-4" />
                <span>Cerrar</span>
              </button>
            )}
          </div>
        </div>

        {cameraConsentOpen && !cameraOpen && (
          <div className="rounded-2xl border border-blue-500/40 bg-blue-50 dark:bg-slate-950 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-slate-700 dark:text-slate-200 leading-relaxed max-w-2xl">
              <strong>¿Permitir acceso a la cámara?</strong> Se usará únicamente para capturar una foto ahora en Google Lens (identificar objetos o traducir texto). La cámara está apagada por defecto y puedes cerrarla en cualquier momento.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCameraConsentOpen(false)}
                className="min-h-[38px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setCameraConsentOpen(false);
                  void openCamera();
                }}
                className="min-h-[38px] px-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
              >
                Permitir y abrir cámara
              </button>
            </div>
          </div>
        )}
        {cameraError && (
          <p className="text-xs text-amber-700 dark:text-amber-400">{cameraError}</p>
        )}
        {!cameraOpen && !cameraError && !cameraConsentOpen && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Cámara apagada por defecto. Solo solicita permiso si tocas «Usar cámara» y confirmas para escanear o traducir texto.
          </p>
        )}

        {/* Mode Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode("identify")}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                mode === "identify"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <ScanSearch className="w-3.5 h-3.5" />
              Buscar y detectar
            </button>
            <button
              type="button"
              onClick={() => setMode("translate")}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                mode === "translate"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              Traducir texto
            </button>
            <button
              type="button"
              onClick={() => setMode("creative")}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                mode === "creative"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Transformar foto
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Idioma de salida:</span>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              {SUPPORTED_LANGUAGES.slice(0, 35).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main 2-column Lens Viewport & Results */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Viewfinder / Photo Canvas */}
          <div className="lg:col-span-6 space-y-4 flex flex-col">
            {cameraOpen ? (
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[4/3]">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                <div className="absolute bottom-4 inset-x-0 flex justify-center">
                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="min-h-[48px] px-6 py-2.5 rounded-full bg-white text-slate-900 text-xs font-bold shadow-lg hover:bg-slate-100 transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capturar ahora
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 aspect-[4/3]">
                <img
                  src={selectedImage}
                  alt="Imagen seleccionada en Google Lens"
                  referrerPolicy="no-referrer"
                  style={{
                    filter: mode === "creative" ? activeFilter.cssFilter : "none",
                  }}
                  className="w-full h-full object-cover transition-all duration-200"
                />
                {mode === "creative" && activeFilter.tint && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ backgroundColor: activeFilter.tint }}
                  />
                )}
                {mode === "creative" && overlayCaption.trim() && (
                  <div className="absolute bottom-0 inset-x-0 bg-slate-950/75 px-4 py-3 text-white text-sm font-semibold">
                    {overlayCaption}
                  </div>
                )}
              </div>
            )}

            {/* Quick Sample Photos */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Muestras rápidas:</span>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setSelectedImage(ASSETS.lensPlant);
                    setMode("identify");
                    setAnalysis("");
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Planta y escritorio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setSelectedImage(ASSETS.lensMenu);
                    setMode("translate");
                    setAnalysis("");
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Menú japonés
                </button>
              </div>
            </div>

            {/* Creative Photo Transform Controls */}
            {mode === "creative" && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Estudio de transformación en el dispositivo
                  </p>
                  <button
                    type="button"
                    onClick={downloadTransformedPhoto}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1.5 hover:opacity-90"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar PNG
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setActiveFilter(preset)}
                      className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                        activeFilter.id === preset.id
                          ? "bg-blue-600 text-white"
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={overlayCaption}
                  onChange={(e) => setOverlayCaption(e.target.value)}
                  placeholder="Añadir pie de foto editorial opcional..."
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
            )}
          </div>

          {/* Right: Prompt & Analysis Panel */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 p-5 space-y-5">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Pregunta opcional sobre lo que ves
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder={
                      mode === "translate"
                        ? "Ej. ¿Cuánto cuesta el té verde del menú?"
                        : "Ej. ¿Cómo cuidar esta planta en interiores?"
                    }
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void runLensAnalysis(mode)}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
                    Analizar
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-200">
                  {error}
                </div>
              )}

              {analysis ? (
                <div className="space-y-4">
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 text-sm leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-200 max-h-80 overflow-y-auto">
                    {analysis}
                  </div>
                  <ReadAloudBar text={analysis} language={targetLanguage} compact />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Listo para escanear con Google Lens
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Elige una muestra, sube una foto o abre la cámara y pulsa «Analizar» para identificar objetos o traducir letreros al instante.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
