import { useState } from "react";
import {
  Bookmark,
  Bot,
  Check,
  Clock,
  Cookie,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  HelpCircle,
  History,
  Layers,
  Loader2,
  Lock,
  Minus,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  ZoomIn,
} from "lucide-react";
import { User } from "firebase/auth";
import { usePWAInstall } from "../hooks/usePWAInstall";
import {
  BrowsingHistoryEntry,
  FavoriteBookmark,
  MatrixBackgroundId,
  NavSection,
  StudioMinomusSession,
  SystemEvolutionReport,
  UniversalDownloadRecord,
} from "../types";
import { MATRIX_BACKGROUNDS } from "./MatrixCloudBackdrop";
import { StudioMinomusConfirmPayload, StudioMinomusSettingsCard } from "./StudioMinomusModals";

export type SettingsToolId =
  | "reload_evolve"
  | "engines"
  | "history"
  | "site_cookies"
  | "downloads"
  | "favorites"
  | "recent_tabs"
  | "preview"
  | "install_shortcut"
  | "help_feedback"
  | "config"
  | "backgrounds";

const UNIVERSAL_FORMATS: Array<{
  ext: string;
  label: string;
  mime: string;
  template: string;
}> = [
  { ext: "png", label: "Imagen PNG (.png)", mime: "image/png", template: "Sistemobile Blue INC · Captura PNG" },
  { ext: "wap", label: "Audio / Web WAP (.wap)", mime: "application/octet-stream", template: "WAP-Sistemobile-Export" },
  { ext: "mp3", label: "Audio MP3 (.mp3)", mime: "audio/mpeg", template: "ID3-Sistemobile-Audio" },
  { ext: "json", label: "JSON (.json)", mime: "application/json", template: '{\n  "platform": "Sistemobile Blue INC",\n  "engine": "Skaner INC-cr"\n}' },
  { ext: "py", label: "Python (.py)", mime: "text/x-python", template: '# Sistemobile Blue INC\nprint("Listo en Skaner INC-cr")\n' },
  { ext: "js", label: "JavaScript (.js)", mime: "application/javascript", template: '// Sistemobile Blue INC\nconsole.log("Skaner INC-cr activo");\n' },
  { ext: "txt", label: "Texto (.txt)", mime: "text/plain", template: "Nota exportada desde Sistemobile Blue INC." },
  { ext: "html", label: "HTML (.html)", mime: "text/html", template: "<!doctype html><html><body><h1>Sistemobile Blue INC</h1></body></html>" },
  { ext: "html5", label: "HTML5 (.html5)", mime: "text/html", template: "<!DOCTYPE html><html lang='es'><head><meta charset='UTF-8'><title>Sistemobile</title></head><body><main>HTML5</main></body></html>" },
  { ext: "dev", label: "Config Dev (.dev)", mime: "text/plain", template: "PLATFORM=sistemobile_blue_inc\nMODE=skaner_inc_cr\n" },
  { ext: "dc", label: "Documento DC (.dc)", mime: "text/plain", template: "[Sistemobile DC]\nstatus=active\n" },
];

export const BROWSER_ENGINES_AI = [
  {
    id: "auto_google_gemini",
    name: "Google + Gemini IA (Automático)",
    desc: "Cambia entre búsqueda web, Google Go e investigación profunda automáticamente.",
  },
  {
    id: "google_go_lite",
    name: "Google Go (-40% datos) + Flash",
    desc: "Motor ligero en conexiones lentas con resúmenes ultra rápidos.",
  },
  {
    id: "wiki_chrome_ai",
    name: "Chrome + Wikipedia + Modo IA 🔍💻",
    desc: "Contrasta fuentes web en tiempo real con referencia enciclopédica.",
  },
  {
    id: "skaner_inc_cr",
    name: "Skaner INC-cr (Incógnito-Cloud Run)",
    desc: "Búsqueda privada independiente sin dejar registros en el dispositivo.",
  },
];

interface SettingsToolsPanelProps {
  activeSection: NavSection;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  matrixBg: MatrixBackgroundId;
  onChangeMatrixBg: (bg: MatrixBackgroundId) => void;
  enhancedProtection: boolean;
  onToggleEnhancedProtection: (next: boolean) => void;
  goMode: boolean;
  onToggleGoMode: (next: boolean) => void;
  incognitoMode: boolean;
  lockIncognitoOnLeave: boolean;
  onToggleLockIncognitoOnLeave: (next: boolean) => void;
  blockThirdPartyCookiesIncognito: boolean;
  onToggleBlockThirdPartyCookiesIncognito: () => void;
  onOpenIncognitoTab: () => void;
  onCloseAllIncognito: () => void;
  onOpenTabsDrawer: () => void;
  autoEngineAi: boolean;
  onToggleAutoEngineAi: (next: boolean) => void;
  selectedEngineId: string;
  onSelectEngineId: (id: string) => void;
  historyEnabled: boolean;
  onToggleHistoryEnabled: (next: boolean) => void;
  historyDayKey: string;
  historyEntries: BrowsingHistoryEntry[];
  onClearHistory: () => void;
  favorites: FavoriteBookmark[];
  onAddCurrentFavorite: () => void;
  onDeleteFavorite: (id: string) => void;
  recentTabs: BrowsingHistoryEntry[];
  downloads: UniversalDownloadRecord[];
  onTriggerUniversalDownload: (filename: string, ext: string, content: string, mime: string) => void;
  onDeleteDownload: (id: string) => void;
  platformZoom: number;
  onChangeZoom: (nextZoom: number) => void;
  previewOpen: boolean;
  onTogglePreview: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenMoreInfo: () => void;
  onSendFeedback: (message: string) => Promise<void>;
  user: User | null;
  authLoading: boolean;
  onSignInGoogle: () => void;
  studioMinomusSession: StudioMinomusSession | null;
  onConfirmStudioMinomusSettings: (payload: StudioMinomusConfirmPayload) => Promise<void>;
  autoOpenStudioSettings?: boolean;
}

export function SettingsToolsPanel({
  activeSection,
  darkMode,
  onToggleDarkMode,
  matrixBg,
  onChangeMatrixBg,
  enhancedProtection,
  onToggleEnhancedProtection,
  goMode,
  onToggleGoMode,
  incognitoMode,
  lockIncognitoOnLeave,
  onToggleLockIncognitoOnLeave,
  blockThirdPartyCookiesIncognito,
  onToggleBlockThirdPartyCookiesIncognito,
  onOpenIncognitoTab,
  onCloseAllIncognito,
  onOpenTabsDrawer,
  autoEngineAi,
  onToggleAutoEngineAi,
  selectedEngineId,
  onSelectEngineId,
  historyEnabled,
  onToggleHistoryEnabled,
  historyDayKey,
  historyEntries,
  onClearHistory,
  favorites,
  onAddCurrentFavorite,
  onDeleteFavorite,
  recentTabs,
  downloads,
  onTriggerUniversalDownload,
  onDeleteDownload,
  platformZoom,
  onChangeZoom,
  previewOpen,
  onTogglePreview,
  onNavigate,
  onOpenMoreInfo,
  onSendFeedback,
  user,
  authLoading,
  onSignInGoogle,
  studioMinomusSession,
  onConfirmStudioMinomusSettings,
  autoOpenStudioSettings = false,
}: SettingsToolsPanelProps) {
  const [activeTool, setActiveTool] = useState<SettingsToolId | null>(null);
  const [evolving, setEvolving] = useState(false);
  const [evolutionReport, setEvolutionReport] = useState<SystemEvolutionReport | null>(null);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);

  // Site data / cookies
  const [siteDataCleanedNotice, setSiteDataCleanedNotice] = useState<string | null>(null);
  const [tempAllowCookies, setTempAllowCookies] = useState(false);

  // Downloads builder
  const [dlFormat, setDlFormat] = useState("json");
  const [dlFilename, setDlFilename] = useState("sistemobile-export");
  const [dlContent, setDlContent] = useState(UNIVERSAL_FORMATS[3].template);

  // Share status
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  // Help & Feedback
  const [feedbackText, setFeedbackText] = useState("");
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackSentNotice, setFeedbackSentNotice] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const toggleTool = (tool: SettingsToolId) => {
    setActiveTool((prev) => (prev === tool ? null : tool));
  };

  const handleDeepReloadAndEvolve = async () => {
    setActiveTool("reload_evolve");
    setEvolving(true);
    setCleanupNotice(null);

    let cleanedCount = 0;
    try {
      const transientKeys = Object.keys(window.sessionStorage);
      cleanedCount += transientKeys.length;
      window.sessionStorage.clear();

      if ("caches" in window) {
        const names = await window.caches.keys();
        for (const n of names) {
          if (n.includes("temp") || n.includes("runtime")) {
            await window.caches.delete(n);
            cleanedCount += 1;
          }
        }
      }
    } catch {
      // Safe fallback if storage/cache access restricted
    }

    setCleanupNotice(
      `Limpieza profunda ejecutada (${cleanedCount} elementos temporales liberados). Datos principales conservados.`
    );

    try {
      const res = await fetch("/api/system/evolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: "Español",
          activeSection,
          incognitoActive: incognitoMode,
          goMode,
          matrixBg,
          cleanedItemsCount: cleanedCount,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as SystemEvolutionReport;
        setEvolutionReport(data);
      }
    } catch {
      setEvolutionReport({
        summary: "Sistema optimizado localmente tras limpieza profunda.",
        competitiveEdge: "Cambio instantáneo entre Google Go, Modo IA y Skaner INC-cr.",
        architectureIdeas: [
          "Priorizar precarga de pestañas activas con mínimo uso de memoria.",
          "Mantener historial diario auto-purgable en sistemobile blue INC.",
          "Compresión de recursos en redes móviles lentas.",
        ],
        learningCuriosities: [
          "El modo Incógnito Cloud Run aísla cookies de terceros por defecto.",
        ],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    } finally {
      setEvolving(false);
    }
  };

  const handleClearCookiesAndSiteData = async () => {
    try {
      const cookies = document.cookie.split(";");
      for (const c of cookies) {
        const eqIdx = c.indexOf("=");
        const name = (eqIdx > -1 ? c.slice(0, eqIdx) : c).trim();
        if (name) {
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
        }
      }
      window.sessionStorage.clear();
      if ("caches" in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      setSiteDataCleanedNotice("Cookies del sitio y caché temporal eliminadas correctamente.");
    } catch {
      setSiteDataCleanedNotice("Cookies y sesión temporal restablecidas.");
    }
  };

  const handleSharePlatform = async () => {
    const shareUrl = window.location.href;
    const payload = {
      title: "Sistemobile Blue INC · Skaner INC-cr",
      text: "Navegador rápido con IA, Google Go y modo incógnito Skaner INC-cr.",
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        setShareStatus("Compartido");
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setShareStatus("Enlace copiado");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareStatus("Enlace copiado");
      } catch {
        setShareStatus("Listo para copiar");
      }
    }
    window.setTimeout(() => setShareStatus(null), 2200);
  };

  const handleDownloadDesktopShortcut = () => {
    const url = window.location.href;
    const shortcutContent = `[InternetShortcut]\nURL=${url}\nIconIndex=0\n`;
    onTriggerUniversalDownload("Sistemobile-Blue-INC.url", "url", shortcutContent, "text/plain");
  };

  const cookieCount = typeof document !== "undefined" && document.cookie ? document.cookie.split(";").filter(Boolean).length : 0;
  let storageKb = 0;
  try {
    storageKb = Math.max(1, Math.round(JSON.stringify(window.localStorage).length / 1024));
  } catch {
    storageKb = 1;
  }

  return (
    <div className="space-y-3">
      {/* 1. Primer botón: Recargar y Evolucionar Sistema con IA Autónoma */}
      <button
        type="button"
        onClick={() => void handleDeepReloadAndEvolve()}
        className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-sky-500/50 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-bold text-slate-900 dark:text-sky-200 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          {evolving ? (
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-sky-400 shrink-0" />
          ) : (
            <RefreshCw className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          )}
          <span className="truncate">Recargar, limpiar y evolucionar IA</span>
        </span>
        <span className="text-[11px] font-semibold text-blue-600 dark:text-sky-400 shrink-0">
          {evolving ? "Optimizando..." : "Ejecutar"}
        </span>
      </button>

      {activeTool === "reload_evolve" && (
        <div className="rounded-2xl border border-sky-400/40 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-3 text-xs">
          {cleanupNotice && <p className="text-emerald-700 dark:text-emerald-300 font-medium">{cleanupNotice}</p>}
          {evolutionReport && (
            <div className="space-y-2">
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                Asistente Autónomo · {evolutionReport.timestamp}
              </p>
              <p className="text-slate-700 dark:text-slate-300">{evolutionReport.summary}</p>
              <p className="text-blue-700 dark:text-sky-300 font-medium">{evolutionReport.competitiveEdge}</p>
              {evolutionReport.architectureIdeas.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">Ideas de evolución de arquitectura:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                    {evolutionReport.architectureIdeas.map((idea, idx) => (
                      <li key={idx}>{idea}</li>
                    ))}
                  </ul>
                </div>
              )}
              {evolutionReport.learningCuriosities.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white">Curiosidades de aprendizaje en tiempo real:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                    {evolutionReport.learningCuriosities.map((cur, idx) => (
                      <li key={idx}>{cur}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Recargar página completa
            </button>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold"
            >
              Cerrar vista
            </button>
          </div>
        </div>
      )}

      {/* 2. Motores de navegador en automático con IA */}
      <button
        type="button"
        onClick={() => toggleTool("engines")}
        aria-expanded={activeTool === "engines"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Cpu className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Motores de navegador IA</span>
        </span>
        <span className="text-[11px] text-blue-600 dark:text-sky-400 shrink-0">
          {autoEngineAi ? "Automático" : "Manual"}
        </span>
      </button>

      {activeTool === "engines" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900 dark:text-white">Conmutación IA automática</span>
            <button
              type="button"
              onClick={() => onToggleAutoEngineAi(!autoEngineAi)}
              className={`min-h-[32px] px-3 rounded-lg font-semibold ${
                autoEngineAi
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
            >
              {autoEngineAi ? "Activado" : "Desactivado"}
            </button>
          </div>
          <div className="space-y-1.5">
            {BROWSER_ENGINES_AI.map((eng) => {
              const selected = selectedEngineId === eng.id;
              return (
                <button
                  key={eng.id}
                  type="button"
                  onClick={() => {
                    onSelectEngineId(eng.id);
                    if (eng.id === "google_go_lite") onToggleGoMode(true);
                    if (eng.id === "auto_google_gemini") onToggleGoMode(false);
                    if (eng.id === "skaner_inc_cr") onOpenIncognitoTab();
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left transition-colors ${
                    selected
                      ? "border-blue-600 dark:border-sky-400 bg-blue-50 dark:bg-sky-950/50"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                  }`}
                >
                  <p className="font-bold text-slate-900 dark:text-white">{eng.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{eng.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Más pestañas + Skaner INC-cr Incógnito */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenTabsDrawer}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 truncate">
            <Layers className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="truncate">Más pestañas</span>
          </span>
          <span className="text-[11px] text-blue-600 dark:text-sky-400">Abrir</span>
        </button>

        <button
          type="button"
          onClick={() => (incognitoMode ? onCloseAllIncognito() : onOpenIncognitoTab())}
          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
            incognitoMode
              ? "border-purple-500 bg-purple-600 text-white"
              : "border-purple-500/40 bg-slate-950 text-purple-200 hover:bg-purple-950/70"
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <EyeOff className="w-4 h-4 shrink-0" />
            <span className="truncate">Skaner INC-cr</span>
          </span>
          <span className="text-[11px] shrink-0">{incognitoMode ? "Cerrar" : "Incógnito"}</span>
        </button>
      </div>

      {/* 4. Historial ON/OFF con borrado automático diario (sistemobile blue INC) */}
      <button
        type="button"
        onClick={() => toggleTool("history")}
        aria-expanded={activeTool === "history"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <History className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Historial (sistemobile blue INC)</span>
        </span>
        <span className={`text-[11px] font-bold shrink-0 ${historyEnabled ? "text-emerald-600 dark:text-emerald-400" : "text-purple-500 dark:text-purple-300"}`}>
          {historyEnabled ? "Encendido · Auto 24h" : "Apagado (Incógnito)"}
        </span>
      </button>

      {activeTool === "history" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">Guardar historial de navegación</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Se borra automáticamente cada día ({historyDayKey}) en sistemobile blue INC.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleHistoryEnabled(!historyEnabled)}
              className={`min-h-[34px] px-3 rounded-lg font-semibold shrink-0 ${
                historyEnabled
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-800 text-slate-200"
              }`}
            >
              {historyEnabled ? "Encendido" : "Apagado"}
            </button>
          </div>

          {historyEntries.length === 0 ? (
            <p className="text-slate-500 dark:text-slate-400 py-1">
              Sin historial registrado hoy.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {historyEntries.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-left flex items-center justify-between gap-2"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">{item.title}</span>
                  <span className="text-[10px] text-slate-400 shrink-0">{item.timestamp}</span>
                </button>
              ))}
            </div>
          )}

          {historyEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="min-h-[34px] px-3 rounded-lg border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-300 font-semibold"
            >
              Vaciar historial de hoy
            </button>
          )}
        </div>
      )}

      {/* 5. Control de sitio, Datos y Cookies */}
      <button
        type="button"
        onClick={() => toggleTool("site_cookies")}
        aria-expanded={activeTool === "site_cookies"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Cookie className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Control de sitio, datos y cookies</span>
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{storageKb} KB</span>
      </button>

      {activeTool === "site_cookies" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          <p className="text-slate-700 dark:text-slate-300 tabular-nums">
            Cookies activas: <strong>{cookieCount}</strong> · Almacenamiento local: <strong>{storageKb} KB</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleBlockThirdPartyCookiesIncognito}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg border font-semibold ${
                blockThirdPartyCookiesIncognito
                  ? "border-purple-500/50 bg-purple-500/15 text-purple-700 dark:text-purple-200"
                  : "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-200"
              }`}
            >
              {blockThirdPartyCookiesIncognito
                ? "Cookies 3.os en incógnito: Bloqueadas"
                : "Cookies 3.os en incógnito: Permitidas"}
            </button>
            <button
              type="button"
              onClick={() => setTempAllowCookies((prev) => !prev)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-800 dark:text-slate-200"
            >
              {tempAllowCookies ? "Sitio actual permitido temporalmente" : "Permitir cookies en este sitio"}
            </button>
            <button
              type="button"
              onClick={() => void handleClearCookiesAndSiteData()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700"
            >
              Limpiar cookies y caché de sitio
            </button>
          </div>
          {siteDataCleanedNotice && (
            <p className="text-emerald-600 dark:text-emerald-400 font-medium">{siteDataCleanedNotice}</p>
          )}
        </div>
      )}

      {/* 6. Descargas de todo tipo de archivo */}
      <button
        type="button"
        onClick={() => toggleTool("downloads")}
        aria-expanded={activeTool === "downloads"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Download className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Descargas (todos los formatos)</span>
        </span>
        <span className="text-[11px] text-blue-600 dark:text-sky-400 shrink-0">{downloads.length}</span>
      </button>

      {activeTool === "downloads" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-3 text-xs">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Exporta y descarga archivos reales en formato .png, .wap, .mp3, .json, .py, .js, .txt, .html, .html5, .dev, .dc y más.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              aria-label="Seleccionar formato de descarga"
              value={dlFormat}
              onChange={(e) => {
                const nextExt = e.target.value;
                setDlFormat(nextExt);
                const preset = UNIVERSAL_FORMATS.find((f) => f.ext === nextExt);
                if (preset) setDlContent(preset.template);
              }}
              className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            >
              {UNIVERSAL_FORMATS.map((f) => (
                <option key={f.ext} value={f.ext}>
                  {f.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={dlFilename}
              onChange={(e) => setDlFilename(e.target.value)}
              placeholder="Nombre del archivo"
              className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <textarea
            rows={2}
            value={dlContent}
            onChange={(e) => setDlContent(e.target.value)}
            aria-label="Contenido a descargar"
            className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => {
              const preset = UNIVERSAL_FORMATS.find((f) => f.ext === dlFormat) || UNIVERSAL_FORMATS[6];
              const cleanName = (dlFilename.trim() || "archivo").replace(/[^a-zA-Z0-9._-]+/g, "-");
              const finalName = cleanName.endsWith(`.${dlFormat}`) ? cleanName : `${cleanName}.${dlFormat}`;
              onTriggerUniversalDownload(finalName, dlFormat, dlContent, preset.mime);
            }}
            className="w-full min-h-[38px] px-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center justify-center gap-1.5"
          >
            <FileCode2 className="w-4 h-4" />
            Descargar archivo .{dlFormat}
          </button>

          {downloads.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1 border-t border-slate-200 dark:border-slate-800">
              {downloads.map((d) => (
                <div
                  key={d.id}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{d.filename}</p>
                    <p className="text-[10px] text-slate-500">.{d.format} · {d.sizeLabel} · {d.savedAt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDownload(d.id)}
                    aria-label={`Borrar ${d.filename}`}
                    className="p-1.5 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 7. Favoritos & 8. Pestañas recientes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => toggleTool("favorites")}
          aria-expanded={activeTool === "favorites"}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 truncate">
            <Bookmark className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="truncate">Favoritos</span>
          </span>
          <span className="text-[11px] text-blue-600 dark:text-sky-400">{favorites.length}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleTool("recent_tabs")}
          aria-expanded={activeTool === "recent_tabs"}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 truncate">
            <Clock className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
            <span className="truncate">Pestañas recientes</span>
          </span>
          <span className="text-[11px] text-blue-600 dark:text-sky-400">{recentTabs.length}</span>
        </button>
      </div>

      {activeTool === "favorites" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              Favoritos (disponibles en sesión normal)
            </span>
            <button
              type="button"
              onClick={onAddCurrentFavorite}
              className="min-h-[32px] px-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
            >
              + Guardar vista actual
            </button>
          </div>
          {favorites.length === 0 ? (
            <p className="text-slate-500">Aún no tienes favoritos guardados.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {favorites.map((fav) => (
                <div
                  key={fav.id}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(fav.section)}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{fav.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">{fav.url}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFavorite(fav.id)}
                    aria-label="Eliminar favorito"
                    className="p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTool === "recent_tabs" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2 text-xs">
          <p className="font-semibold text-slate-900 dark:text-white">Pestañas recientes</p>
          {recentTabs.length === 0 ? (
            <p className="text-slate-500">No hay pestañas recientes todavía.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {recentTabs.map((rt) => (
                <button
                  key={rt.id}
                  type="button"
                  onClick={() => onNavigate(rt.section)}
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-left flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-slate-900 dark:text-white truncate">{rt.title}</span>
                  <span className="text-[10px] text-slate-400 shrink-0">{rt.timestamp}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 9. Compartir & 10. Vista previa */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void handleSharePlatform()}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 truncate">
            {shareStatus ? <Check className="w-4 h-4 text-emerald-500 shrink-0" /> : <Share2 className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />}
            <span className="truncate">{shareStatus || "Compartir"}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onTogglePreview}
          aria-pressed={previewOpen}
          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
            previewOpen
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-sky-400/50"
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <Eye className="w-4 h-4 shrink-0" />
            <span className="truncate">Vista previa</span>
          </span>
          <span className="text-[11px]">{previewOpen ? "Activa" : "Ver"}</span>
        </button>
      </div>

      {/* 11. Zoom (- Zoom +) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <ZoomIn className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span>Zoom</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(75, platformZoom - 10))}
            aria-label="Disminuir zoom"
            className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeZoom(100)}
            title="Restablecer zoom al 100%"
            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-mono font-bold text-slate-900 dark:text-sky-300 tabular-nums"
          >
            {platformZoom}%
          </button>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(150, platformZoom + 10))}
            aria-label="Aumentar zoom"
            className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 12. Instalar y crear acceso directo */}
      <button
        type="button"
        onClick={() => toggleTool("install_shortcut")}
        aria-expanded={activeTool === "install_shortcut"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Smartphone className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Instalar y crear acceso directo</span>
        </span>
        <span className="text-[11px] text-blue-600 dark:text-sky-400 shrink-0">
          {isInstalled ? "Instalada" : "Crear"}
        </span>
      </button>

      {activeTool === "install_shortcut" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          {isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="w-full min-h-[38px] px-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
            >
              Instalar App Sistemobile PWA
            </button>
          )}
          {isIOS && (
            <p className="text-slate-600 dark:text-slate-300">
              En iOS/Safari: toca Compartir y selecciona «Añadir a pantalla de inicio».
            </p>
          )}
          <button
            type="button"
            onClick={handleDownloadDesktopShortcut}
            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-800 dark:text-white flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            Descargar acceso directo (.url)
          </button>
        </div>
      )}

      {/* 13. Ayuda y comentarios */}
      <button
        type="button"
        onClick={() => toggleTool("help_feedback")}
        aria-expanded={activeTool === "help_feedback"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <HelpCircle className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Ayuda y comentarios</span>
        </span>
        <span className="text-[11px] text-blue-600 dark:text-sky-400 shrink-0">Abrir</span>
      </button>

      {activeTool === "help_feedback" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          <p className="font-bold text-slate-900 dark:text-white">Guía rápida Skaner INC-cr y Soporte</p>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Usa Más ⋮ → «Abrir en una nueva ventana de incógnito» para navegar sin guardar historial. En Configuración puedes activar el bloqueo al salir de Skaner INC-cr.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!feedbackText.trim() || sendingFeedback) return;
              setSendingFeedback(true);
              try {
                await onSendFeedback(feedbackText.trim());
                setFeedbackText("");
                setFeedbackSentNotice(true);
              } finally {
                setSendingFeedback(false);
              }
            }}
            className="space-y-2"
          >
            <textarea
              rows={2}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Escribe un comentario o reporta una mejora..."
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={sendingFeedback || !feedbackText.trim()}
              className="w-full min-h-[36px] px-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              {sendingFeedback ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Enviar comentario
            </button>
          </form>
          {feedbackSentNotice && (
            <p className="text-emerald-600 dark:text-emerald-400 font-medium">
              Comentario recibido en soporte digital.
            </p>
          )}
        </div>
      )}

      {/* 14. Configuración (Privacidad y Seguridad Skaner INC-cr + Apariencia + Fondos) */}
      <button
        type="button"
        onClick={() => toggleTool("config")}
        aria-expanded={activeTool === "config"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-sky-400/50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Sliders className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Configuración</span>
        </span>
        <span className="text-[11px] text-blue-600 dark:text-sky-400 shrink-0">Privacidad y tema</span>
      </button>

      {activeTool === "config" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-2.5 text-xs">
          <button
            type="button"
            onClick={() => onToggleLockIncognitoOnLeave(!lockIncognitoOnLeave)}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-purple-500/40 bg-white dark:bg-slate-950 flex items-center justify-between gap-2 text-left"
          >
            <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
              <Lock className="w-3.5 h-3.5 text-purple-500 shrink-0" />
              <span>Bloquear incógnito al abandonar Skaner INC-cr</span>
            </span>
            <span className="text-[11px] font-bold text-purple-600 dark:text-purple-300 shrink-0">
              {lockIncognitoOnLeave ? "Activo" : "Inactivo"}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
          >
            <span>Tema visual</span>
            <span className="text-blue-600 dark:text-sky-400">{darkMode ? "Oscuro Matrix" : "Claro"}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleEnhancedProtection(!enhancedProtection)}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
          >
            <span>Protección Mejorada</span>
            <span className="text-blue-600 dark:text-sky-400">{enhancedProtection ? "Estándar reforzado" : "Estándar"}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("seguridad")}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>Abrir Verificación de Seguridad</span>
            </span>
            <span className="text-blue-600 dark:text-sky-400">Ir</span>
          </button>
        </div>
      )}

      {/* 15. Cambiar fondo Matrix Neón (8 fondos) */}
      <button
        type="button"
        onClick={() => toggleTool("backgrounds")}
        aria-expanded={activeTool === "backgrounds"}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-sky-500/40 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-2"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Palette className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
          <span className="truncate">Cambiar fondo Matrix Neón</span>
        </span>
        <span className="text-[11px] text-blue-600 dark:text-sky-400 shrink-0">
          {MATRIX_BACKGROUNDS.find((b) => b.id === matrixBg)?.number || "0"} · Abrir
        </span>
      </button>

      {activeTool === "backgrounds" && (
        <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-600 dark:text-sky-300">
            8 Fondos Estilo Matrix Neón + Clásico
          </p>
          <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
            {MATRIX_BACKGROUNDS.map((bg) => {
              const active = matrixBg === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => onChangeMatrixBg(bg.id)}
                  className={`w-full p-2.5 rounded-xl border text-left transition-colors flex items-center gap-2.5 ${
                    active
                      ? "border-sky-400 bg-sky-500/15 shadow-[0_0_12px_rgba(56,189,248,0.28)]"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-sky-400/50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-9 h-9 rounded-lg bg-gradient-to-br ${bg.previewClass} border border-sky-400/40 flex items-center justify-center text-xs font-mono font-bold text-white shrink-0`}
                  >
                    {bg.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{bg.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                      {bg.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 15b. Cuenta Studio Minomus ★: Confirmar contraseña, teléfono y bienvenida a WWsmobile */}
      <StudioMinomusSettingsCard
        user={user}
        authLoading={authLoading}
        onSignInGoogle={onSignInGoogle}
        session={studioMinomusSession}
        onConfirmSettings={onConfirmStudioMinomusSettings}
        defaultExpanded={autoOpenStudioSettings}
      />

      {/* 16. max información... */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3.5 space-y-1.5">
        <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
          <span>Información de la plataforma</span>
        </p>
        <button
          type="button"
          onClick={onOpenMoreInfo}
          className="min-h-[36px] text-sm font-semibold text-blue-600 dark:text-sky-400 hover:text-blue-700 dark:hover:text-sky-300 hover:underline transition-colors cursor-pointer text-left"
        >
          max información...
        </button>
      </div>
    </div>
  );
}
