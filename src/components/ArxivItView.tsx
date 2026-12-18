import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  FolderOpen,
  HardDriveDownload,
  Loader2,
  Moon,
  Search,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { ArxivItPaper } from "../types";

interface ArxivItViewProps {
  onRecordMetric?: (queryLabel: string, latencyMs: number, resultCount: number) => void;
  onDownloadPaper?: (paper: ArxivItPaper) => void;
}

type ArxivTab = "foryou" | "categories" | "search" | "library";
type ReaderTheme = "comfort" | "night" | "day";
type ReaderViewMode = "pdf" | "abstract";

interface CategoryDomain {
  group: string;
  items: Array<{ code: string; label: string; desc: string }>;
}

const ARXIV_DOMAINS: CategoryDomain[] = [
  {
    group: "Ciencias de la Computación e IA",
    items: [
      { code: "cs.AI", label: "Inteligencia Artificial", desc: "Agentes, razonamiento y sistemas autónomos" },
      { code: "cs.LG", label: "Aprendizaje Automático (ML)", desc: "Modelos fundacionales, optimización y RL" },
      { code: "cs.CL", label: "Procesamiento de Lenguaje (PLN)", desc: "LLMs, traducción y comprensión semántica" },
      { code: "cs.CV", label: "Visión por Computadora", desc: "Multimodalidad, segmentación y 3D" },
      { code: "cs.RO", label: "Robótica", desc: "Control motor, VLA y percepción espacial" },
    ],
  },
  {
    group: "Física",
    items: [
      { code: "quant-ph", label: "Física Cuántica", desc: "Computación cuántica y entrelazamiento" },
      { code: "hep-th", label: "Altas Energías", desc: "Física teórica y campos cuánticos" },
      { code: "astro-ph", label: "Astrofísica", desc: "Cosmología, exoplanetas y relatividad" },
    ],
  },
  {
    group: "Matemáticas, Estadística y Ciencias Cuantitativas",
    items: [
      { code: "math.OC", label: "Matemáticas y Optimización", desc: "Teoría de optimización y análisis" },
      { code: "stat.ML", label: "Estadística (ML)", desc: "Inferencia estadística y aprendizaje bayesiano" },
      { code: "q-bio", label: "Biología Cuantitativa", desc: "Genómica, neurociencia computacional y proteínas" },
      { code: "econ.EM", label: "Economía", desc: "Econometría y modelos macroeconómicos" },
      { code: "q-fin", label: "Finanzas Cuantitativas", desc: "Riesgo, series temporales y mercados" },
    ],
  },
];

const ALL_CATEGORY_OPTIONS = ARXIV_DOMAINS.flatMap((d) => d.items);

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ArxivItView({ onRecordMetric, onDownloadPaper }: ArxivItViewProps) {
  const [subTab, setSubTab] = useState<ArxivTab>("foryou");
  const [favoriteCats, setFavoriteCats] = useState<string[]>(() =>
    readLocal<string[]>("sm_arxivit_fav_cats", ["cs.AI", "cs.LG", "cs.CL", "cs.CV", "quant-ph"])
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("cs.AI");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyLast7Days, setOnlyLast7Days] = useState(true);

  const [papers, setPapers] = useState<ArxivItPaper[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Offline Bookmarks Library
  const [bookmarks, setBookmarks] = useState<ArxivItPaper[]>(() =>
    readLocal<ArxivItPaper[]>("sm_arxivit_bookmarks", [])
  );
  const [cachingOfflineId, setCachingOfflineId] = useState<string | null>(null);

  // Concentrated Reader State (Noche / Confort / Día)
  const [readerPaper, setReaderPaper] = useState<ArxivItPaper | null>(null);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() =>
    readLocal<ReaderTheme>("sm_arxivit_reader_theme", "comfort")
  );
  const [readerView, setReaderView] = useState<ReaderViewMode>("pdf");
  const [fontSizePx, setFontSizePx] = useState<number>(15);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_arxivit_fav_cats", JSON.stringify(favoriteCats));
    } catch {
      // Ignore quota
    }
  }, [favoriteCats]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_arxivit_bookmarks", JSON.stringify(bookmarks));
    } catch {
      // Ignore quota
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sm_arxivit_reader_theme", JSON.stringify(readerTheme));
    } catch {
      // Ignore quota
    }
  }, [readerTheme]);

  const fetchArxivPapers = async (mode: "foryou" | "category" | "search", cats: string[], qText = "") => {
    setLoading(true);
    setError(null);
    const t0 = performance.now();
    try {
      const params = new URLSearchParams({ mode });
      if (cats.length > 0) params.set("cats", cats.join(","));
      if (qText.trim()) params.set("q", qText.trim());
      params.set("limit", "24");

      const res = await fetch(`/api/arxivit/papers?${params.toString()}`);
      const data = await res.json();
      const elapsed = performance.now() - t0;
      if (!res.ok) throw new Error(data.error || "No se pudieron cargar los artículos de ArXiv.");
      const fetched = (data.papers || []) as ArxivItPaper[];
      setPapers(fetched);
      onRecordMetric?.(
        mode === "search" ? qText.trim() || "Búsqueda ArXivIt" : cats.join(","),
        elapsed,
        fetched.length
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sin conexión en este momento. Abre tu Biblioteca para leer artículos guardados sin conexión."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (subTab === "foryou") {
      void fetchArxivPapers("foryou", favoriteCats);
    } else if (subTab === "categories") {
      void fetchArxivPapers("category", [selectedCategory]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab, selectedCategory]);

  const displayedPapers = useMemo(() => {
    if (subTab === "library") return bookmarks;
    if (subTab === "foryou" && onlyLast7Days) {
      const recent = papers.filter((p) => p.isLast7Days);
      return recent.length > 0 ? recent : papers;
    }
    return papers;
  }, [subTab, bookmarks, papers, onlyLast7Days]);

  const toggleFavoriteField = (code: string) => {
    setFavoriteCats((prev) => {
      if (prev.includes(code)) {
        return prev.length > 1 ? prev.filter((c) => c !== code) : prev;
      }
      return [...prev, code];
    });
  };

  const toggleBookmarkAndCacheOffline = async (paper: ArxivItPaper) => {
    const exists = bookmarks.some((b) => b.arxivId === paper.arxivId);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.arxivId !== paper.arxivId));
      return;
    }

    setCachingOfflineId(paper.arxivId);
    let pdfCached = false;
    try {
      if (typeof caches !== "undefined" && paper.pdfUrl) {
        const cache = await caches.open("arxivit-offline-pdfs-v1");
        await cache.add(paper.pdfUrl);
        pdfCached = true;
      }
    } catch {
      pdfCached = false;
    } finally {
      setCachingOfflineId(null);
    }

    setBookmarks((prev) => [{ ...paper, offlinePdfCached: pdfCached }, ...prev]);
  };

  const getReaderSurfaceClasses = () => {
    if (readerTheme === "night") {
      return "bg-[#0B1120] text-slate-200 border-slate-800";
    }
    if (readerTheme === "comfort") {
      return "bg-[#F7F1E3] text-[#2D261E] border-[#E4D8C1]";
    }
    return "bg-white text-slate-900 border-slate-200";
  };

  const getPdfFilterStyle = (): React.CSSProperties => {
    if (readerTheme === "night") {
      return { filter: "invert(0.9) hue-rotate(180deg) contrast(0.95)" };
    }
    if (readerTheme === "comfort") {
      return { filter: "sepia(0.28) brightness(0.96) contrast(0.98)" };
    }
    return {};
  };

  return (
    <div className="space-y-6">
      {/* Concentrated Distraction-Free Reader Overlay */}
      {readerPaper && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/80 backdrop-blur-sm p-2 md:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Lector ArXivIt: ${readerPaper.title}`}
        >
          <div
            className={`flex-1 w-full max-w-5xl mx-auto rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-colors ${getReaderSurfaceClasses()}`}
          >
            {/* Minimal Concentrated Reader Toolbar */}
            <div className="px-4 md:px-6 py-3 border-b border-current/10 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-mono opacity-75 truncate">
                  ArXivIt · {readerPaper.arxivId} · {readerPaper.primaryCategory} · {readerPaper.publishedAt}
                </p>
                <h2 className="text-sm md:text-base font-bold truncate">{readerPaper.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {/* Reading Modes: Confort / Noche / Día */}
                <div className="flex items-center p-0.5 rounded-xl border border-current/15">
                  <button
                    type="button"
                    onClick={() => setReaderTheme("comfort")}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                      readerTheme === "comfort" ? "bg-amber-600 text-white" : "opacity-75 hover:opacity-100"
                    }`}
                    title="Modo Confort cálido para sesiones largas"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Confort
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderTheme("night")}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                      readerTheme === "night" ? "bg-sky-500 text-slate-950" : "opacity-75 hover:opacity-100"
                    }`}
                    title="Modo Noche oscuro"
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Noche
                  </button>
                  <button
                    type="button"
                    onClick={() => setReaderTheme("day")}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                      readerTheme === "day" ? "bg-blue-600 text-white" : "opacity-75 hover:opacity-100"
                    }`}
                    title="Modo Día claro"
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Día
                  </button>
                </div>

                {/* PDF vs Abstract Concentrated Reading Mode */}
                <button
                  type="button"
                  onClick={() => setReaderView((v) => (v === "pdf" ? "abstract" : "pdf"))}
                  className="min-h-[36px] px-3 rounded-xl border border-current/20 text-xs font-semibold whitespace-nowrap"
                >
                  {readerView === "pdf" ? "Vista Resumen" : "Ver PDF completo"}
                </button>

                {onDownloadPaper && (
                  <button
                    type="button"
                    onClick={() => onDownloadPaper(readerPaper)}
                    aria-label="Descargar PDF"
                    className="min-h-[36px] px-3 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setReaderPaper(null)}
                  aria-label="Cerrar lector ArXivIt"
                  className="min-h-[36px] min-w-[36px] rounded-xl border border-current/20 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Reader Body */}
            {readerView === "pdf" ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <iframe
                  title={`ArXivIt PDF ${readerPaper.arxivId}`}
                  src={readerPaper.pdfUrl}
                  style={getPdfFilterStyle()}
                  className="w-full flex-1 bg-white"
                />
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6 md:p-10 max-w-3xl mx-auto w-full space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono opacity-75">
                    {readerPaper.categories.join(" · ")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFontSizePx((s) => Math.max(13, s - 1))}
                      className="min-h-[34px] px-2.5 rounded-lg border border-current/20 text-xs font-semibold"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontSizePx((s) => Math.min(22, s + 1))}
                      className="min-h-[34px] px-2.5 rounded-lg border border-current/20 text-xs font-semibold"
                    >
                      A+
                    </button>
                  </div>
                </div>

                <h1 className="text-xl md:text-2xl font-bold leading-snug">{readerPaper.title}</h1>
                <p className="text-xs opacity-80">{readerPaper.authors.join(", ")}</p>

                <div
                  style={{ fontSize: `${fontSizePx}px` }}
                  className="leading-relaxed whitespace-pre-line opacity-95"
                >
                  {readerPaper.summary}
                </div>

                <div className="pt-4 border-t border-current/15 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setReaderView("pdf")}
                    className="min-h-[42px] px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    Abrir PDF completo
                  </button>
                  <a
                    href={readerPaper.absUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 rounded-xl border border-current/25 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Ver en arxiv.org
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ArXivIt Minimalist Header & Sub-Navigation */}
      <section className="rounded-3xl border border-slate-200 dark:border-sky-400/30 bg-white dark:bg-slate-900 p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-medium text-blue-600 dark:text-sky-400">
              ArXivIt · Compañero móvil para la investigación académica
            </p>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white text-balance">
              Explora y lee artículos de ArXiv sin distracciones
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Preprints de Aprendizaje Automático, IA, PLN, Física Cuántica, Robótica, Visión Artificial, Matemáticas y Finanzas Cuantitativas con lector PDF en modos Noche y Confort y marcadores sin conexión.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {[
              { id: "foryou", label: "Para ti", icon: Sparkles },
              { id: "categories", label: "Categorías", icon: FolderOpen },
              { id: "search", label: "Búsqueda", icon: Search },
              { id: "library", label: `Biblioteca (${bookmarks.length})`, icon: BookMarked },
            ].map((item) => {
              const Icon = item.icon;
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubTab(item.id as ArxivTab)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? "bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-Tab Controls */}
        {subTab === "foryou" && (
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-sky-200">
                Tus campos favoritos (últimos 7 días):
              </p>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyLast7Days}
                    onChange={(e) => setOnlyLast7Days(e.target.checked)}
                    className="rounded"
                  />
                  Priorizar últimos 7 días
                </label>
                <button
                  type="button"
                  onClick={() => void fetchArxivPapers("foryou", favoriteCats)}
                  className="min-h-[36px] px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 whitespace-nowrap"
                >
                  Actualizar Para ti
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORY_OPTIONS.map((cat) => {
                const active = favoriteCats.includes(cat.code);
                return (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => toggleFavoriteField(cat.code)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? "border-blue-600 dark:border-sky-400 bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-200"
                        : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {cat.label} ({cat.code})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {subTab === "categories" && (
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            {ARXIV_DOMAINS.map((domain) => (
              <div key={domain.group} className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-sky-300">{domain.group}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {domain.items.map((cat) => {
                    const active = selectedCategory === cat.code;
                    return (
                      <button
                        key={cat.code}
                        type="button"
                        onClick={() => setSelectedCategory(cat.code)}
                        className={`min-h-[58px] p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? "border-blue-600 dark:border-sky-400 bg-blue-50/50 dark:bg-sky-950/40"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 hover:border-slate-300"
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {cat.label} · <span className="font-mono text-blue-600 dark:text-sky-400">{cat.code}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{cat.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {subTab === "search" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchArxivPapers("search", [], searchQuery);
            }}
            className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
          >
            <div className="flex-1 flex items-center gap-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 min-h-[44px]">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar tema, autor o ID ArXiv (ej. attention, quantum, 2402.17764)..."
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !searchQuery.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              Búsqueda universal
            </button>
          </form>
        )}
      </section>

      {/* Papers Feed or Offline Library */}
      {error && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 flex items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600 dark:text-sky-400" />
          Consultando preprints recientes en ArXiv...
        </div>
      ) : displayedPapers.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800 dark:text-white">
            {subTab === "library"
              ? "Tu biblioteca personal sin conexión está vacía"
              : "No se encontraron artículos para esta selección"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {subTab === "library"
              ? "Guarda marcadores en Para ti, Categorías o Búsqueda para leer resúmenes y PDFs en caché offline."
              : "Prueba otra categoría académica o un término diferente."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedPapers.map((paper) => {
            const isBookmarked = bookmarks.some((b) => b.arxivId === paper.arxivId);
            const isCaching = cachingOfflineId === paper.arxivId;
            return (
              <article
                key={paper.arxivId}
                className="rounded-2xl border border-slate-200 dark:border-sky-400/25 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-sky-300 font-mono tabular-nums truncate">
                    {paper.primaryCategory} · {paper.arxivId} · {paper.publishedAt}
                    {paper.isLast7Days ? " · Reciente (7d)" : ""}
                    {paper.offlinePdfCached ? " · Caché offline" : ""}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                    {paper.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {paper.authors.join(", ")}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {paper.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setReaderView("pdf");
                        setReaderPaper(paper);
                      }}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Leer PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReaderView("abstract");
                        setReaderPaper(paper);
                      }}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Resumen
                    </button>
                    {onDownloadPaper && (
                      <button
                        type="button"
                        onClick={() => onDownloadPaper(paper)}
                        aria-label="Descargar PDF al gestor"
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isCaching}
                    onClick={() => void toggleBookmarkAndCacheOffline(paper)}
                    aria-label={isBookmarked ? "Quitar de biblioteca offline" : "Guardar sin conexión"}
                    title={isBookmarked ? "Guardado en biblioteca sin conexión" : "Guardar marcador y PDF offline"}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isBookmarked
                        ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {isCaching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isBookmarked ? (
                      subTab === "library" ? (
                        <Trash2 className="w-3.5 h-3.5" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )
                    ) : (
                      <HardDriveDownload className="w-3.5 h-3.5" />
                    )}
                    {isBookmarked ? (subTab === "library" ? "Quitar" : "Sin conexión") : "Guardar"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
