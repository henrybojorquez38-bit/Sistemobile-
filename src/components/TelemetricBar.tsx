import {
  Bot,
  Brain,
  Cpu,
  ExternalLink,
  EyeOff,
  FileText,
  Film,
  History,
  Image as ImageIcon,
  Laugh,
  MapPin,
  Network,
  Palette,
  Search,
  Server,
  Smile,
  Sparkles,
  Terminal,
  Trash2,
  TrendingUp,
  Video,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { MatrixBackgroundId, SearchCategoryTab } from "../types";
import { MATRIX_BACKGROUNDS } from "./MatrixCloudBackdrop";
import {
  OptionPageHistoryEntry,
  RamPerformanceStats,
} from "../utils/brownWelftEngine";

export interface SearchTabMeta {
  id: SearchCategoryTab;
  label: string;
  subtitle?: string;
  placeholder: string;
  icon: typeof Search;
  defaultQuery: string;
  portals: Array<{ title: string; subtitle: string; uri: string }>;
}

export const TELEMETRIC_SEARCH_TABS: SearchTabMeta[] = [
  {
    id: "all",
    label: "Todo",
    placeholder: "Buscar en Google o escribir una consulta...",
    icon: Search,
    defaultQuery: "Últimas novedades tecnológicas y web hoy",
    portals: [
      { title: "Google Búsqueda", subtitle: "Resultados web completos", uri: "https://www.google.com" },
      { title: "Chrome / Web", subtitle: "Índice abierto global", uri: "https://www.google.com/search?udm=14" },
      { title: "Wikipedia", subtitle: "Enciclopedia abierta en tiempo real", uri: "https://es.wikipedia.org" },
    ],
  },
  {
    id: "ai_assistant",
    label: "Modo buscar con IA",
    subtitle: "Tu asistente virtual",
    placeholder: "Pregúntale a tu asistente virtual IA...",
    icon: Sparkles,
    defaultQuery: "Ayúdame a organizar mi proyecto y resolver dudas paso a paso",
    portals: [
      { title: "Asistente IA Sistemobile", subtitle: "Modo conversación inteligente", uri: "https://wwsmobile.ai.studio" },
      { title: "Wikipedia IA", subtitle: "Contexto enciclopédico verificado", uri: "https://es.wikipedia.org/wiki/Inteligencia_artificial" },
    ],
  },
  {
    id: "superagent",
    label: "Superagente",
    placeholder: "Indica un objetivo para el Superagente...",
    icon: Bot,
    defaultQuery: "Crea un plan paso a paso para lanzar una aplicación web",
    portals: [
      { title: "GitHub Repositories", subtitle: "Automatización y código abierto", uri: "https://github.com" },
      { title: "MDN Web Docs", subtitle: "Guías técnicas oficiales", uri: "https://developer.mozilla.org" },
    ],
  },
  {
    id: "private_search",
    label: "Buscador privado",
    placeholder: "Buscar en privado (sin historial ni memoria)...",
    icon: EyeOff,
    defaultQuery: "Mejores prácticas de privacidad en navegación web",
    portals: [
      { title: "DuckDuckGo", subtitle: "Búsqueda sin rastreo", uri: "https://duckduckgo.com" },
      { title: "Brave Search", subtitle: "Índice independiente privado", uri: "https://search.brave.com" },
    ],
  },
  {
    id: "images",
    label: "Imágenes",
    placeholder: "Buscar imágenes, fotos y galerías...",
    icon: ImageIcon,
    defaultQuery: "Fotografía arquitectónica moderna y arte digital",
    portals: [
      { title: "Google Imágenes", subtitle: "Galerías y referencias visuales", uri: "https://images.google.com" },
      { title: "Wikimedia Commons", subtitle: "Imágenes libres verificadas", uri: "https://commons.wikimedia.org" },
    ],
  },
  {
    id: "videos",
    label: "Videos",
    placeholder: "Buscar videos completos y tutoriales...",
    icon: Video,
    defaultQuery: "Documentales y tutoriales de tecnología",
    portals: [
      { title: "YouTube", subtitle: "Videos completos y canales", uri: "https://www.youtube.com" },
      { title: "Google Videos", subtitle: "Índice multimedia web", uri: "https://www.google.com/videohp" },
    ],
  },
  {
    id: "short_videos",
    label: "Videoclips",
    placeholder: "Buscar videoclips, Shorts y Reels...",
    icon: Film,
    defaultQuery: "Videoclips cortos virales de ciencia y diseño",
    portals: [
      { title: "YouTube Shorts", subtitle: "Clips verticales rápidos", uri: "https://www.youtube.com/shorts" },
      { title: "Vimeo Staff Picks", subtitle: "Cortos creativos destacados", uri: "https://vimeo.com/channels/staffpicks" },
    ],
  },
  {
    id: "location",
    label: "Ubicación",
    placeholder: "Buscar lugares, mapas, rutas o direcciones...",
    icon: MapPin,
    defaultQuery: "Lugares culturales y cafés cercanos en Ciudad de México",
    portals: [
      { title: "Google Maps", subtitle: "Rutas, tráfico y horarios", uri: "https://maps.google.com" },
      { title: "OpenStreetMap", subtitle: "Cartografía libre global", uri: "https://www.openstreetmap.org" },
    ],
  },
  {
    id: "files",
    label: "Archivos",
    placeholder: "Buscar PDFs, documentos y datasets...",
    icon: FileText,
    defaultQuery: "Guías PDF abiertas de programación e inteligencia artificial",
    portals: [
      { title: "arXiv.org", subtitle: "Papers y documentos PDF", uri: "https://arxiv.org" },
      { title: "Internet Archive", subtitle: "Biblioteca digital abierta", uri: "https://archive.org" },
    ],
  },
  {
    id: "nodes",
    label: "Nodos",
    placeholder: "Buscar nodos, servidores y APIs públicas...",
    icon: Network,
    defaultQuery: "APIs públicas y nodos del ecosistema Sistemobile",
    portals: [
      { title: "sxcaner.company", subtitle: "Nodo principal SXcaner", uri: "https://sxcaner.company" },
      { title: "WWsmobile", subtitle: "Compañero web móvil", uri: "https://wwsmobile.ai.studio" },
      { title: "MSN Correo Digital", subtitle: "Notificaciones y correo", uri: "https://msn-digital.ai.studio" },
    ],
  },
  {
    id: "finance",
    label: "Finanza",
    placeholder: "Buscar divisas, acciones, índices o mercados...",
    icon: TrendingUp,
    defaultQuery: "Mercados financieros tipo de cambio USD MXN y S&P 500 hoy",
    portals: [
      { title: "Google Finanzas", subtitle: "Cotizaciones, divisas e índices", uri: "https://www.google.com/finance" },
      { title: "Banxico / Mercados", subtitle: "Indicadores económicos oficiales", uri: "https://www.banxico.org.mx" },
    ],
  },
  {
    id: "commands",
    label: "Comandos",
    placeholder: "Escribe un comando (/ia, /agente, /privado, /fondo)...",
    icon: Terminal,
    defaultQuery: "Comandos rápidos de Sistemobile y navegador",
    portals: [
      { title: "Atajos de Chrome", subtitle: "Referencia de comandos útiles", uri: "https://support.google.com/chrome/answer/157179" },
      { title: "MDN HTTP Reference", subtitle: "Referencia técnica rápida", uri: "https://developer.mozilla.org/es/docs/Web/HTTP" },
    ],
  },
  {
    id: "memes",
    label: "Memes",
    placeholder: "Buscar memes, tendencias y humor viral...",
    icon: Laugh,
    defaultQuery: "Origen de los memes tecnológicos más populares hoy",
    portals: [
      { title: "Know Your Meme", subtitle: "Enciclopedia de memes y tendencias", uri: "https://knowyourmeme.com" },
      { title: "Imgflip Templates", subtitle: "Plantillas y cultura viral", uri: "https://imgflip.com/memetemplates" },
    ],
  },
  {
    id: "styles",
    label: "Estilos de fondo",
    placeholder: "Buscar paletas o seleccionar estilo de fondo abajo...",
    icon: Palette,
    defaultQuery: "Estilos visuales neón Matrix y diseño UI",
    portals: [
      { title: "Coolors Palettes", subtitle: "Inspiración de paletas", uri: "https://coolors.co" },
    ],
  },
];

export const QUICK_COMMANDS: Array<{ cmd: string; desc: string; targetTab: SearchCategoryTab }> = [
  { cmd: "/ia", desc: "Modo buscar con IA (Asistente virtual)", targetTab: "ai_assistant" },
  { cmd: "/agente", desc: "Superagente paso a paso", targetTab: "superagent" },
  { cmd: "/privado", desc: "Buscador privado (sin historial ni nube)", targetTab: "private_search" },
  { cmd: "/nodos", desc: "Nodos del ecosistema", targetTab: "nodes" },
  { cmd: "/archivos", desc: "Archivos y PDFs abiertos", targetTab: "files" },
  { cmd: "/finanza", desc: "Cotizaciones y divisas", targetTab: "finance" },
  { cmd: "/memes", desc: "Memes y cultura viral", targetTab: "memes" },
  { cmd: "/fondo", desc: "Abrir estilos de fondo", targetTab: "styles" },
];

export interface LiveTelemetryState {
  online: boolean;
  pingMs: number | null;
  networkType: string;
  cloudBrainEntries: number;
  serverRssMb: number | null;
  soulActive: boolean;
  engineLabel: "Online · En vivo" | "Brown/WELFT · Caché offline";
}

interface TelemetricBarProps {
  activeTab: SearchCategoryTab;
  onSelectTab: (tab: SearchCategoryTab) => void;
  showPanel: boolean;
  onClosePanel: () => void;
  onRunTabQuery: (tabMeta: SearchTabMeta) => void;
  onOpenPortal: (title: string, uri: string, tab: SearchTabMeta) => void;
  onApplyCommand: (cmd: string, targetTab: SearchCategoryTab) => void;
  optionHistory: OptionPageHistoryEntry[];
  onClearOptionHistory: () => void;
  onClearRam: () => void;
  ramStats: RamPerformanceStats;
  telemetry: LiveTelemetryState;
  brownOfflineForced: boolean;
  onToggleBrownOffline: () => void;
  matrixBg: MatrixBackgroundId;
  onChangeMatrixBg: (bg: MatrixBackgroundId) => void;
}

export function TelemetricBar({
  activeTab,
  onSelectTab,
  showPanel,
  onClosePanel,
  onRunTabQuery,
  onOpenPortal,
  onApplyCommand,
  optionHistory,
  onClearOptionHistory,
  onClearRam,
  ramStats,
  telemetry,
  brownOfflineForced,
  onToggleBrownOffline,
  matrixBg,
  onChangeMatrixBg,
}: TelemetricBarProps) {
  const currentTab = TELEMETRIC_SEARCH_TABS.find((t) => t.id === activeTab) || TELEMETRIC_SEARCH_TABS[0];
  const isOfflineMode = brownOfflineForced || !telemetry.online;

  return (
    <div className="space-y-2.5">
      {/* Synchronized Telemetric Status Strip (Connection + Brown/WELFT + RAM + Cloud Soul & Memory) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-sky-400/25 bg-slate-50/90 dark:bg-slate-950/75 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isOfflineMode ? "text-amber-600 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-400"
            }`}
          >
            {isOfflineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            <span>
              {isOfflineMode ? "Brown/WELFT Offline" : "Conectado"}
              {telemetry.pingMs !== null && !isOfflineMode ? ` · ${telemetry.pingMs} ms` : ""}
              {telemetry.networkType ? ` (${telemetry.networkType})` : ""}
            </span>
          </span>

          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-sky-200 font-mono tabular-nums">
            <Cpu className="w-3.5 h-3.5 text-sky-500" />
            <span>
              RAM {ramStats.ramEntries}/{ramStats.maxRamEntries} ({ramStats.hitRatePercent}% hit · {ramStats.lastLookupMs} ms
              {ramStats.heapUsedMb !== null ? ` · ${ramStats.heapUsedMb} MB` : ""})
            </span>
          </span>

          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-indigo-200">
            <Brain className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>
              Alma y Memoria Nube · {telemetry.cloudBrainEntries} regs
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleBrownOffline}
            aria-pressed={brownOfflineForced}
            className={`min-h-[28px] px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
              brownOfflineForced
                ? "border-amber-500 bg-amber-500 text-slate-950"
                : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            {brownOfflineForced ? "WELFT Offline activo" : "Modo Brown/WELFT"}
          </button>

          <button
            type="button"
            onClick={onClearRam}
            title="Liberar caché RAM"
            className="min-h-[28px] px-2 py-0.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Limpiar RAM
          </button>
        </div>
      </div>

      {/* 14 Synchronized Buttons below the Browser Bar */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Botones sincronizados de navegación y búsqueda"
      >
        {TELEMETRIC_SEARCH_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectTab(tab.id)}
              title={tab.subtitle ? `${tab.label} — ${tab.subtitle}` : tab.label}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isSelected
                  ? "border-blue-600 dark:border-sky-400 bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 shadow-sm"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50/95 dark:bg-slate-950/90 text-slate-700 dark:text-slate-200 hover:border-blue-400 dark:hover:border-sky-400"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.subtitle && (
                <span className={`text-[10px] hidden sm:inline ${isSelected ? "opacity-90" : "opacity-65"}`}>
                  · {tab.subtitle}
                </span>
              )}
              {isSelected && <span className="text-[10px] opacity-90">✓</span>}
            </button>
          );
        })}
      </div>
      <p className="sm:hidden text-[10px] text-center text-slate-500 dark:text-sky-300/75 select-none">
        ← Desliza la barra para ver las 14 opciones →
      </p>

      {/* Synchronized Option Pages, History, Commands & Background Styles Panel */}
      {showPanel && (
        <div className="rounded-2xl border border-slate-200 dark:border-sky-400/30 bg-slate-50/95 dark:bg-slate-950/85 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-800 dark:text-sky-200">
              <span>
                Opción activa: {currentTab.label}
                {currentTab.subtitle ? ` (${currentTab.subtitle})` : ""}
              </span>
              {currentTab.id === "private_search" && (
                <span className="text-[11px] font-medium text-purple-600 dark:text-purple-300">
                  · Sin historial ni memoria en nube
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {currentTab.id !== "styles" && (
                <button
                  type="button"
                  onClick={() => onRunTabQuery(currentTab)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  Ejecutar en {currentTab.label}
                </button>
              )}
              <button
                type="button"
                onClick={onClosePanel}
                aria-label="Cerrar panel de opciones"
                className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Inline Estilos de Fondo Selector */}
          {currentTab.id === "styles" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MATRIX_BACKGROUNDS.map((bg) => {
                const active = matrixBg === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onChangeMatrixBg(bg.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? "border-sky-400 bg-sky-500/15 text-slate-900 dark:text-white"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:border-sky-400/60"
                    }`}
                  >
                    <div className={`h-8 rounded-lg bg-gradient-to-br ${bg.previewClass} mb-2 border border-white/15`} />
                    <p className="text-xs font-semibold truncate">
                      {bg.number}. {bg.name}
                    </p>
                    <p className="text-[11px] opacity-75 line-clamp-1">{bg.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Inline Commands Picker */}
          {currentTab.id === "commands" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {QUICK_COMMANDS.map((item) => (
                <button
                  key={item.cmd}
                  type="button"
                  onClick={() => onApplyCommand(item.cmd, item.targetTab)}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-sky-400 text-left transition-colors"
                >
                  <p className="text-xs font-mono font-bold text-blue-600 dark:text-sky-400">{item.cmd}</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{item.desc}</p>
                </button>
              ))}
            </div>
          )}

          {/* Chrome/Google-Style Direct Option Pages */}
          {currentTab.portals.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {currentTab.portals.map((portal) => (
                <a
                  key={portal.uri}
                  href={portal.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onOpenPortal(portal.title, portal.uri, currentTab)}
                  className="min-h-[46px] p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-sky-400 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{portal.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{portal.subtitle}</p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                </a>
              ))}
            </div>
          )}

          {/* Honest Brown/WELFT Offline Notice */}
          {isOfflineMode && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-50 dark:bg-amber-950/35 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
              Brown Internet / WELFT activo: consulta primero la memoria RAM y el caché local ({ramStats.offlineEntries} entradas guardadas). La navegación en vivo requiere Wi-Fi o datos; este modo mantiene acceso local inmediato mientras vuelve la señal.
            </div>
          )}

          {/* Private Server Cloud Soul & Memory Summary */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>
                Nube privada interna activa (Alma y Memoria) · {telemetry.cloudBrainEntries} registros aprendidos
                {telemetry.serverRssMb !== null ? ` · Servidor ${telemetry.serverRssMb} MB` : ""}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <Smile className="w-3.5 h-3.5" />
              {telemetry.soulActive ? "Alma activa" : "Sin respuesta"}
            </span>
          </div>

          {/* Option-Page History */}
          <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                Historial de páginas de opción ({optionHistory.length})
              </span>
              {optionHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearOptionHistory}
                  className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Borrar
                </button>
              )}
            </div>

            {optionHistory.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Aún no hay enlaces guardados. Abre cualquier página de opción o realiza una búsqueda para acceder rápido después.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                {optionHistory.slice(0, 12).map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-sky-400 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">{item.title}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {item.tabLabel} · {item.visitedAt} · {item.source === "brown_welft" ? "WELFT" : "Online"}
                      </p>
                    </div>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
