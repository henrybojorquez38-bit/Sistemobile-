import { useEffect, useState } from "react";
import {
  BarChart3,
  Bookmark,
  BookOpen,
  Box,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileText,
  FolderDown,
  GraduationCap,
  History,
  Loader2,
  Newspaper,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AiHubDownloadItem, AiHubItem, AiHubQueryMetric, NavSection } from "../types";
import { AiHubDashboard } from "./AiHubDashboard";
import { ArxivItView } from "./ArxivItView";

interface AiHubViewProps {
  onNavigate: (section: NavSection) => void;
}

type HubTab = "papers" | "arxivit" | "models" | "datasets" | "spaces" | "downloads" | "library" | "dashboard";

function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface RepoFileEntry {
  filename: string;
  sizeBytes: number;
  downloadUrl: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "Tamaño variable";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AiHubView({ onNavigate }: AiHubViewProps) {
  const [activeTab, setActiveTab] = useState<HubTab>("papers");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<AiHubItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Local-first Bookmarks, History, Download Manager, and Telemetry Metrics (stored strictly on device)
  const [bookmarks, setBookmarks] = useState<AiHubItem[]>(() => readLocalJson("sm_aihub_bookmarks", []));
  const [history, setHistory] = useState<AiHubItem[]>(() => readLocalJson("sm_aihub_history", []));
  const [downloads, setDownloads] = useState<AiHubDownloadItem[]>(() => readLocalJson("sm_aihub_downloads", []));
  const [queryMetrics, setQueryMetrics] = useState<AiHubQueryMetric[]>(() => readLocalJson("sm_aihub_metrics", []));
  const [catalogSnapshot, setCatalogSnapshot] = useState<AiHubItem[]>([]);

  // Native PDF Viewer State
  const [activePdfPaper, setActivePdfPaper] = useState<AiHubItem | null>(null);

  // Repo File Inspector Modal / Drawer
  const [inspectingItem, setInspectingItem] = useState<AiHubItem | null>(null);
  const [repoFiles, setRepoFiles] = useState<RepoFileEntry[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aihub_bookmarks", JSON.stringify(bookmarks));
    } catch {
      // Ignore quota
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aihub_history", JSON.stringify(history));
    } catch {
      // Ignore quota
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aihub_downloads", JSON.stringify(downloads));
    } catch {
      // Ignore quota
    }
  }, [downloads]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_aihub_metrics", JSON.stringify(queryMetrics));
    } catch {
      // Ignore quota
    }
  }, [queryMetrics]);

  const recordQueryMetric = (
    tab: AiHubQueryMetric["tab"],
    searchTerm: string,
    latencyMs: number,
    resultCount: number
  ) => {
    const metric: AiHubQueryMetric = {
      id: `qm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tab,
      query: searchTerm.trim(),
      latencyMs: Math.max(1, Math.round(latencyMs)),
      resultCount,
      cached: false,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      isoDate: getLocalIsoDate(),
    };
    setQueryMetrics((prev) => [metric, ...prev].slice(0, 50));
  };

  const mergeCatalogSnapshot = (fetchedItems: AiHubItem[]) => {
    if (fetchedItems.length === 0) return;
    setCatalogSnapshot((prev) => {
      const map = new Map<string, AiHubItem>();
      for (const item of [...fetchedItems, ...prev]) {
        if (!map.has(item.id)) map.set(item.id, item);
      }
      return Array.from(map.values()).slice(0, 120);
    });
  };

  const fetchExplore = async (
    tab: "papers" | "models" | "datasets" | "spaces",
    searchTerm = query,
    options?: { benchmarkOnly?: boolean }
  ) => {
    if (!options?.benchmarkOnly) {
      setLoading(true);
      setError(null);
    }
    const t0 = performance.now();
    try {
      const params = new URLSearchParams({ tab });
      if (searchTerm.trim()) params.set("q", searchTerm.trim());
      const res = await fetch(`/api/ai-hub/explore?${params.toString()}`);
      const data = await res.json();
      const elapsed = performance.now() - t0;
      if (!res.ok) throw new Error(data.error || "No se pudo consultar el catálogo abierto.");
      const nextItems = (data.items || []) as AiHubItem[];
      recordQueryMetric(tab, searchTerm, elapsed, nextItems.length);
      mergeCatalogSnapshot(nextItems);
      if (!options?.benchmarkOnly) {
        setItems(nextItems);
      }
    } catch (err) {
      if (!options?.benchmarkOnly) {
        setError(
          err instanceof Error
            ? err.message
            : "Sin conexión en este momento. Consulta tus marcadores o descargas guardadas."
        );
      }
    } finally {
      if (!options?.benchmarkOnly) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (activeTab === "papers" || activeTab === "models" || activeTab === "datasets" || activeTab === "spaces") {
      void fetchExplore(activeTab, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const pushHistory = (item: AiHubItem) => {
    setHistory((prev) => [item, ...prev.filter((h) => h.id !== item.id)].slice(0, 30));
  };

  const toggleBookmark = (item: AiHubItem) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === item.id);
      return exists ? prev.filter((b) => b.id !== item.id) : [item, ...prev];
    });
  };

  const openNativePdf = (item: AiHubItem) => {
    pushHistory(item);
    setActivePdfPaper(item);
  };

  const recordAndDownload = (
    title: string,
    filename: string,
    format: string,
    sizeLabel: string,
    sourceUrl: string,
    arxivId?: string,
    kind?: AiHubDownloadItem["kind"]
  ) => {
    const inferredKind: AiHubDownloadItem["kind"] =
      kind ||
      (format.toLowerCase() === ".pdf" || Boolean(arxivId)
        ? "paper"
        : format.toLowerCase() === ".parquet"
          ? "dataset"
          : format.toLowerCase() === ".safetensors"
            ? "model"
            : "space");

    const entry: AiHubDownloadItem = {
      id: `dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      filename,
      format,
      sizeLabel,
      sourceUrl,
      arxivId,
      kind: inferredKind,
      status: "completed",
      savedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isoDate: getLocalIsoDate(),
    };
    setDownloads((prev) => [entry, ...prev]);

    const link = document.createElement("a");
    link.href = sourceUrl;
    link.download = filename;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  };

  const inspectRepoFiles = async (item: AiHubItem) => {
    pushHistory(item);
    setInspectingItem(item);
    setRepoFiles([]);
    setLoadingFiles(true);
    const t0 = performance.now();
    try {
      const kind = item.kind === "dataset" ? "datasets" : item.kind === "space" ? "spaces" : "models";
      const repoId = item.repoId || item.id;
      const res = await fetch(`/api/ai-hub/files?kind=${kind}&repoId=${encodeURIComponent(repoId)}`);
      const data = await res.json();
      const elapsed = performance.now() - t0;
      if (res.ok) {
        const files = (data.files || []) as RepoFileEntry[];
        setRepoFiles(files);
        recordQueryMetric("files", repoId, elapsed, files.length);
      }
    } catch {
      setRepoFiles([]);
    } finally {
      setLoadingFiles(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Optimized Distraction-Free AI Hub Hero */}
      <section className="rounded-3xl border border-slate-200 dark:border-sky-400/35 bg-white dark:bg-slate-900 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-medium text-slate-500 dark:text-sky-300">
              Ecosistema Open-Source · Navegación optimizada sin distracciones · Caché local privada
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Lleva el mundo de la IA de código abierto a tu bolsillo
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Explora Daily Papers de ArXiv con lector de PDF nativo, modelos de tendencia (`.safetensors`), conjuntos de datos (`.parquet`) y Espacios desde una interfaz fluida y ligera.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("studio")}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-sky-400/40 text-xs font-semibold text-slate-700 dark:text-sky-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            Ir a Studio Apps
          </button>
        </div>

        {/* Native Search + Category Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {[
              { id: "papers", label: "Daily Papers", icon: Newspaper },
              { id: "arxivit", label: "ArXivIt", icon: GraduationCap },
              { id: "models", label: "Modelos IA", icon: Cpu },
              { id: "datasets", label: "Datasets", icon: Database },
              { id: "spaces", label: "Spaces", icon: Box },
              { id: "dashboard", label: "Panel de Control", icon: BarChart3 },
              { id: "downloads", label: `Descargas (${downloads.length})`, icon: FolderDown },
              { id: "library", label: `Marcadores (${bookmarks.length})`, icon: Bookmark },
            ].map((tabItem) => {
              const Icon = tabItem.icon;
              const active = activeTab === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setActiveTab(tabItem.id as HubTab)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? "bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tabItem.label}
                </button>
              );
            })}
          </div>

          {(activeTab === "papers" || activeTab === "models" || activeTab === "datasets" || activeTab === "spaces") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchExplore(activeTab, query);
              }}
              className="flex items-center gap-2 min-w-[260px]"
            >
              <div className="flex-1 flex items-center gap-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-h-[42px]">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar modelos, datasets o ArXiv..."
                  className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                Buscar
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Native Embedded PDF Viewer */}
      {activePdfPaper && (
        <section className="rounded-3xl border border-blue-500/40 dark:border-sky-400/50 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1 min-w-0 flex-1">
              <p className="text-xs text-blue-600 dark:text-sky-400 font-semibold">
                Visor de PDF Nativo · ArXiv {activePdfPaper.arxivId}
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                {activePdfPaper.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {activePdfPaper.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activePdfPaper.pdfUrl && (
                <button
                  type="button"
                  onClick={() =>
                    recordAndDownload(
                      activePdfPaper.title,
                      `${activePdfPaper.arxivId || "paper"}.pdf`,
                      ".pdf",
                      "PDF ArXiv",
                      activePdfPaper.pdfUrl || activePdfPaper.externalUrl,
                      activePdfPaper.arxivId,
                      "paper"
                    )
                  }
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Guardar PDF
                </button>
              )}
              <a
                href={activePdfPaper.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Fuente
              </a>
              <button
                type="button"
                onClick={() => setActivePdfPaper(null)}
                aria-label="Cerrar lector PDF"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {activePdfPaper.summary}
          </p>

          {activePdfPaper.pdfUrl ? (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
              <iframe
                title={`PDF nativo ${activePdfPaper.arxivId}`}
                src={activePdfPaper.pdfUrl}
                className="w-full h-[540px] bg-white"
              />
            </div>
          ) : (
            <p className="text-xs text-amber-600">Este artículo no tiene identificador PDF directo de ArXiv.</p>
          )}
        </section>
      )}

      {/* Main Feed: Papers / Models / Datasets / Spaces */}
      {(activeTab === "papers" || activeTab === "models" || activeTab === "datasets" || activeTab === "spaces") && (
        <section className="space-y-4">
          {error && (
            <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 flex items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600 dark:text-sky-400" />
              Cargando catálogo actualizado de código abierto...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No se encontraron resultados para «{query}». Prueba otro término de búsqueda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => {
                const isBookmarked = bookmarks.some((b) => b.id === item.id);
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <p className="text-xs text-slate-500 dark:text-sky-300/90 tabular-nums truncate">
                        {item.kind === "paper"
                          ? `Daily Paper · ${item.arxivId || "ArXiv"}`
                          : `${item.kind.toUpperCase()} · ${item.fileHint}`}{" "}
                        · {item.likes} votos
                        {item.downloads > 0 ? ` · ${item.downloads.toLocaleString()} descargas` : ""}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5">
                        {item.kind === "paper" && item.pdfUrl ? (
                          <button
                            type="button"
                            onClick={() => openNativePdf(item)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Leer PDF
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void inspectRepoFiles(item)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <FolderDown className="w-3.5 h-3.5" />
                            Archivos ({item.fileHint})
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            recordAndDownload(
                              item.title,
                              `${item.id.replace(/[^a-zA-Z0-9._-]+/g, "_")}${item.fileHint}`,
                              item.fileHint,
                              item.kind === "paper" ? "PDF ArXiv" : "Paquete HF",
                              item.pdfUrl || item.externalUrl,
                              item.arxivId,
                              item.kind
                            )
                          }
                          aria-label="Descargar al gestor"
                          title="Descargar al gestor"
                          className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(item)}
                        aria-label={isBookmarked ? "Quitar marcador" : "Guardar marcador local"}
                        className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-colors ${
                          isBookmarked
                            ? "border-blue-600 bg-blue-50 dark:bg-sky-950/60 text-blue-600 dark:text-sky-400"
                            : "border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Advanced Download Manager Tab */}
      {activeTab === "downloads" && (
        <section className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Gestor de descargas y almacenamiento local
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Controla archivos .pdf, conjuntos .parquet, pesos .safetensors y paquetes .zip descargados desde tu dispositivo.
              </p>
            </div>
            {downloads.length > 0 && (
              <button
                type="button"
                onClick={() => setDownloads([])}
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Limpiar registro
              </button>
            )}
          </div>

          {downloads.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Aún no has descargado archivos. Explora Daily Papers, Modelos o Datasets y pulsa el botón de descarga.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {downloads.map((dl) => (
                <div key={dl.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{dl.filename}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {dl.format} · {dl.sizeLabel} · Guardado {dl.savedAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {dl.arxivId && (
                      <button
                        type="button"
                        onClick={() =>
                          setActivePdfPaper({
                            id: dl.arxivId!,
                            kind: "paper",
                            title: dl.title,
                            subtitle: "Archivo en almacenamiento local",
                            summary: "Abierto desde el gestor de descargas de Sistemobile.",
                            arxivId: dl.arxivId,
                            pdfUrl: `/api/ai-hub/pdf/${encodeURIComponent(dl.arxivId!)}`,
                            externalUrl: dl.sourceUrl,
                            likes: 0,
                            downloads: 0,
                            publishedAt: dl.savedAt,
                            tags: ["PDF"],
                            fileHint: ".pdf",
                          })
                        }
                        className="min-h-[38px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Abrir PDF
                      </button>
                    )}
                    <a
                      href={dl.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Archivo
                    </a>
                    <button
                      type="button"
                      onClick={() => setDownloads((prev) => prev.filter((item) => item.id !== dl.id))}
                      aria-label="Eliminar del historial de descargas"
                      className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Local-Only Bookmarks & History Tab */}
      {activeTab === "library" && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              Marcadores locales ({bookmarks.length})
            </h2>
            {bookmarks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tus modelos y artículos favoritos se guardan localmente para proteger tu privacidad.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {bookmarks.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.kind} · {item.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.pdfUrl && (
                        <button
                          type="button"
                          onClick={() => openNativePdf(item)}
                          className="min-h-[36px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                        >
                          PDF
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleBookmark(item)}
                        aria-label="Quitar marcador"
                        className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                Historial en dispositivo ({history.length})
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600"
                >
                  Borrar
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aquí aparecerán tus últimos artículos PDF, modelos o datasets consultados en un solo toque.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (item.pdfUrl ? openNativePdf(item) : void inspectRepoFiles(item))}
                    className="w-full py-3 text-left flex items-center justify-between gap-3 hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.kind} · {item.subtitle}
                      </p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ArXivIt Academic Research Companion */}
      {activeTab === "arxivit" && (
        <ArxivItView
          onRecordMetric={(qLabel, latencyMs, count) => {
            recordQueryMetric("arxivit", qLabel, latencyMs, count);
          }}
          onDownloadPaper={(paper) => {
            recordAndDownload(
              paper.title,
              `${paper.arxivId}.pdf`,
              ".pdf",
              "PDF ArXivIt",
              paper.pdfUrl,
              paper.arxivId,
              "paper"
            );
          }}
        />
      )}

      {/* AI Hub Control Panel (Recharts Telemetry Dashboard) */}
      {activeTab === "dashboard" && (
        <AiHubDashboard
          downloads={downloads}
          history={history}
          bookmarks={bookmarks}
          queryMetrics={queryMetrics}
          loadedCatalogItems={catalogSnapshot}
          onRunBenchmarkQuery={async (tab, search) => {
            await fetchExplore(tab, search || "", { benchmarkOnly: true });
          }}
          onOpenTab={(tab) => setActiveTab(tab)}
          onClearMetrics={() => setQueryMetrics([])}
        />
      )}

      {/* Repository Files Modal (.safetensors / .parquet / .zip) */}
      {inspectingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-sky-400/40 bg-white dark:bg-slate-950 p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <p className="text-xs text-blue-600 dark:text-sky-400 font-semibold">
                  Explorador de archivos ({inspectingItem.kind})
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {inspectingItem.repoId || inspectingItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingItem(null)}
                aria-label="Cerrar archivos"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {loadingFiles ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Consultando archivos (.safetensors, .parquet, .zip, .pdf)...
                </div>
              ) : repoFiles.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  No se listaron archivos binarios directos; puedes abrir el repositorio en la fuente original.
                </p>
              ) : (
                repoFiles.map((file) => {
                  const ext = file.filename.includes(".")
                    ? `.${file.filename.split(".").pop()?.toLowerCase()}`
                    : inspectingItem.fileHint;
                  return (
                    <div key={file.filename} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold text-slate-900 dark:text-white truncate">
                          {file.filename}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {ext} · {formatBytes(file.sizeBytes)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          recordAndDownload(
                            inspectingItem.title,
                            file.filename,
                            ext,
                            formatBytes(file.sizeBytes),
                            file.downloadUrl,
                            inspectingItem.arxivId,
                            inspectingItem.kind
                          )
                        }
                        className="min-h-[38px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Descargar
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Aviso Legal & Ecosystem Info */}
      <section className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-slate-50 dark:bg-slate-950/80 p-5 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
        <p className="font-semibold text-slate-900 dark:text-sky-200">
          Aviso legal y transparencia del ecosistema Sistemobile
        </p>
        <p>
          Cliente desarrollado por §ç∆π£® · Titularidad y derechos de autor scaner Bojorquez · Proyecto de integración creado por skner18@gmail.com en AI Google Studio como plataforma experimental conectada con procesos reales y pruebas del ecosistema. Todas las marcas comerciales, repositorios de modelos, conjuntos de datos y artículos de ArXiv pertenecen a sus respectivos propietarios.
        </p>
      </section>
    </div>
  );
}
