import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Cpu, Layers, Search, ShieldCheck, X } from "lucide-react";

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
}

const TUTORIAL_STEPS = [
  {
    id: "search",
    kicker: "Paso 01 · Navegación y Google Go",
    title: "Busca más rápido y ahorra hasta 40% de datos",
    description:
      "Usa la barra principal para buscar por texto o voz. Activa el modo Google Go (12 MB) en conexiones lentas, escucha cualquier respuesta palabra por palabra y alterna resultados entre dos idiomas.",
    highlights: [
      "Búsqueda por voz manos libres y resultados web verificados",
      "Modo ligero Google Go con ahorro real de datos móviles",
      "Lectura guiada en voz alta y tarjetas de felicitaciones",
    ],
    icon: Search,
  },
  {
    id: "ai-os",
    kicker: "Paso 02 · Modo IA y Agente AI OS",
    title: "Un sistema operativo impulsado por Inteligencia Artificial",
    description:
      "Desde Modo IA puedes conversar con un agente multimodal avanzado capaz de recordar tus preferencias, escuchar y responder por voz en tiempo real, y ejecutar acciones dentro de Sistemobile.",
    highlights: [
      "Núcleo de razonamiento que ejecuta tareas y abre apps por ti",
      "Memoria persistente para recordar tu contexto entre sesiones",
      "Explorador de arquitectura AI OS y herramientas actuales",
    ],
    icon: Cpu,
  },
  {
    id: "lens",
    kicker: "Paso 03 · Google Lens y Traductor",
    title: "Comprende tu entorno y 130+ idiomas al instante",
    description:
      "Apunta la cámara o sube una fotografía en Google Lens para identificar objetos, traducir menús o aplicar filtros en el estudio fotográfico. Traduce sitios web completos con un solo clic.",
    highlights: [
      "Análisis visual multimodal con cámara o muestras integradas",
      "Traducción instantánea de texto en imágenes y páginas web",
      "Estudio de retoque y descarga directa en tu dispositivo",
    ],
    icon: Camera,
  },
  {
    id: "sync",
    kicker: "Paso 04 · Sincronización y Seguridad",
    title: "Tus pestañas y navegación siempre protegidas",
    description:
      "Organiza grupos de pestañas sincronizados entre tu teléfono, tablet y computadora. Navega con Protección Mejorada, verificación de enlaces y acceso directo al Administrador oficial de Google.",
    highlights: [
      "Grupos de pestañas y dispositivos sincronizados en la nube",
      "Escáner de enlaces y Protección Mejorada en tiempo real",
      "Sin contraseñas, direcciones ni tarjetas guardadas en la app",
    ],
    icon: ShieldCheck,
  },
];

export function TutorialModal({ open, onClose }: TutorialModalProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const current = TUTORIAL_STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Top Progress Strip */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Guía rápida de Sistemobile
              </p>
              <p className="text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                {stepIndex + 1} de {TUTORIAL_STEPS.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tutorial"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Body */}
        <div className="p-6 md:p-8 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Icon className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {current.kicker}
              </p>
              <h2
                id="tutorial-modal-title"
                className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white leading-snug"
              >
                {current.title}
              </h2>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {current.description}
          </p>

          <ul className="space-y-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
            {current.highlights.map((item) => (
              <li
                key={item}
                className="text-xs md:text-sm text-slate-700 dark:text-slate-200 flex items-start gap-2.5"
              >
                <span className="text-blue-600 dark:text-blue-400 font-bold leading-5" aria-hidden="true">
                  •
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {/* Step Progress Bars */}
          <div className="grid grid-cols-4 gap-2 pt-1" aria-hidden="true">
            {TUTORIAL_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-colors ${
                  idx === stepIndex
                    ? "bg-blue-600"
                    : idx < stepIndex
                    ? "bg-blue-300 dark:bg-blue-800"
                    : "bg-slate-200 dark:bg-slate-800"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Omitir tutorial
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Anterior
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Comenzar a usar Sistemobile
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Siguiente
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
